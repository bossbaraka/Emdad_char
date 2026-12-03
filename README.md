# Emdad · إمداد

A bilingual (Arabic / English) humanitarian platform for a multi-sector organization operating in Gaza, Palestine.
It combines a public institutional website with a secure internal management platform on one modular-monolith
backend, one database and one authorization system.

Built to the accompanying Software Requirements Specification (v1.0).

---

## Quick start

```bash
npm install
npm run db:reset     # create the schema and load demo content
npm run dev          # http://localhost:3000
```

The site redirects `/` to `/ar` or `/en` based on the `emdad_locale` cookie, then `Accept-Language`, defaulting to Arabic.

### Demo accounts

| Role | Email | Password |
|---|---|---|
| Super Administrator | `admin@emdad.org` | `Admin123!` |
| Administrator | `ops@emdad.org` | `Admin123!` |
| Project Manager | `projects@emdad.org` | `Project123!` |
| Finance Manager | `finance@emdad.org` | `Finance123!` |
| Media Manager | `media@emdad.org` | `Media123!` |
| Content Editor | `editor@emdad.org` | `Editor123!` |

Sign in at `/admin/login`. Sign in as different roles to see the navigation and permissions change — the
finance manager cannot open Projects, and the content editor cannot create programs.

### Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run db:migrate` | Apply `db/schema.sql` |
| `npm run db:seed` | Load demo content (idempotent; wipes business tables) |
| `npm run db:reset` | Delete the database, then migrate and seed |
| `npm test` | Vitest unit + integration suite (36 tests) |
| `npm run test:webhook` | End-to-end payment/webhook check against a running server |

---

## Architecture

Modular monolith. Each module owns its tables; modules talk through service functions, never by reaching into
another module's data.

```
src/
  app/
    [locale]/            Public site (ar | en), RTL/LTR aware
    admin/               Internal platform (English UI, separate shell)
    api/
      donations/         Public donation intent + status
      webhooks/stripe/   The only path that confirms money
      admin/             Authenticated, permission-checked mutations
      auth/              Login, logout
  components/            Shared UI primitives, cards, forms
  lib/                   Database, i18n dictionaries, money, validation, rate limiting
  modules/
    identity/            Users, roles, permissions, sessions, guards
    organization/        Organization profile, sectors, partners
    programs/  projects/  campaigns/
    donations/ payments/   Two separate records, deliberately
    beneficiaries/ volunteers/
    content/  media/  reports/
    notifications/        Adapter port (log adapter by default)
    inquiries/  audit/
db/schema.sql            The single source of truth for the schema
```

### Why SQLite

The schema is plain SQL in `db/schema.sql`, accessed through `better-sqlite3` with typed service functions.
This keeps the whole data layer visible and dependency-light, and the module boundaries are what make a later
move to Postgres mechanical: swap the driver, keep the services.

### Bilingual content

Content entities store paired columns (`title_en`, `title_ar`, `body_en`, `body_ar`, …). The public layer picks
the column for the active locale with `pick(record, "title", locale)` and falls back to the other language
rather than showing an empty page. Interface strings live in `src/lib/i18n.ts` as two complete dictionaries, so
adding a third language means adding a dictionary and a locale tag — not editing components.

`<html lang dir>` is set per locale, and layouts are built with logical properties (`ms-`, `me-`, `start-`,
`end-`) so RTL mirrors automatically.

---

## Security model

The guarantees the spec asks for, and where they live:

**Server-side authorization.** `requireUser()` and `requirePermission(key)` in `src/modules/identity/guard.ts`
are called at the top of every admin page and mutation route. Nothing is authorized in the browser — the UI
hides what a role cannot use, and the server independently refuses it. Verified: a `FORBIDDEN` 403 comes back
even with a valid session when the permission is missing.

**Sessions.** Opaque random session IDs in an `HttpOnly`, `SameSite=Lax` cookie, `Secure` in production, backed
by a `sessions` table with an 8-hour expiry that is checked on every read. Password hashes use bcrypt (cost 12).
Login is rate limited per IP, and failed attempts are audited. The authenticator performs the same work whether
or not the account exists, to blunt user enumeration.

**Payments.** A donation and a payment are different rows.

- A donation is created `PENDING` by the public API. Its amount is validated by Zod, and the project/campaign is
  re-read server-side — the client's numbers are a request, never a fact.
- Only `POST /api/webhooks/stripe` can move a donation to `SUCCEEDED`. The redirect URL never does.
- The signature is verified over the **raw body** before parsing, using an explicit implementation of Stripe's
  `t=…,v1=…` HMAC scheme with a 5-minute tolerance and timing-safe comparison
  (`src/modules/payments/signature.ts`). Verification depends only on the webhook secret, never the API key.
- Every event ID is claimed against a `UNIQUE` constraint. A redelivered event is acknowledged and ignored, so
  the project's raised total is incremented exactly once.
- `applyPaymentSucceeded` is itself idempotent: a donation already `SUCCEEDED` is not re-credited.

**Beneficiary privacy.** Identifiable records require `beneficiaries.view`, and opening the section writes an
audit entry. Free-text case notes additionally require `beneficiaries.update`; without it the column renders as
`•••• restricted`. Only anonymous aggregates reach the public site.

**Audit trail.** `audit_logs` is append-only and records actor, action, entity, before/after detail and IP for
logins, content approval, projects, programs, campaigns, donations and beneficiary access.

**Input handling.** All public and admin input passes through Zod schemas in `src/lib/validation.ts`; errors
return `422` with the first issue. Money is stored as integer minor units, so no float drift can reach a ledger.

**Uploads.** `src/modules/media/service.ts` defines the allow-list (JPEG, PNG, WebP, AVIF, PDF) and a 5 MB
ceiling with a `validateUpload` gate that any storage adapter must call first.

### Tested security properties

`npm test` covers: signature acceptance/rejection/tamper/replay, event-claim uniqueness, single-credit payment
application, donation/payment separation, RBAC defaults per role, session expiry, password hashing, and input
validation. `npm run test:webhook` drives the live HTTP path end to end.

```
1. donation created: 201 DN-… deferred
2. webhook first:     200 { received: true }
3. webhook duplicate: 200 { received: true, duplicate: true }
4. bad signature:     400 { error: 'Invalid signature' }
5. donation status:   SUCCEEDED
6. project raised:    74500 -> 99500  ✓ counted once
```

---

## Donations and Stripe

`STRIPE_SECRET_KEY` empty means **deferred mode**: donations are recorded and left `PENDING` with a clear
on-screen explanation, and the rest of the platform works normally. That is the state of this checkout.

To enable live processing, set in `.env`:

```
STRIPE_SECRET_KEY="sk_test_…"
STRIPE_WEBHOOK_SECRET="whsec_…"
```

then point a webhook endpoint at `/api/webhooks/stripe` for `payment_intent.succeeded`,
`payment_intent.payment_failed` and `charge.refunded`. PaymentIntents are created server-side from our own
stored amount with an idempotency key derived from the donation ID.

**Production prerequisite:** Stripe account eligibility for the organization's jurisdiction and entity type must
be confirmed before go-live. This has not been verified here and cannot be verified from code.

The client-side card form is intentionally not shipped: without a publishable key the correct integration is
Stripe Checkout or Stripe Elements with the intent's client secret, which the API already returns.

---

## Transparency rules

The public impact page distinguishes the money states the spec requires:

| Figure | Source | Public display |
|---|---|---|
| Budget | Program/finance entry | Shown |
| Raised | `SUM(donations)` where `status = 'SUCCEEDED'` | Shown, computed — never hand-edited |
| Spent | Finance entry, only when `verified_spent = 1` | Shown; otherwise "Awaiting verification" |
| Beneficiaries | Aggregate of `family_size` for assessed/assisted cases | Shown |

Unverified spend is never summed into the confirmed total. Project `raised` is recomputed from confirmed
donations on every webhook, so the headline number cannot drift from the ledger.

---

## Accessibility and performance

- Semantic landmarks, a skip link, visible focus rings, `aria-current` on navigation, labelled form controls,
  `aria-pressed` on amount presets, `role="progressbar"` with `aria-valuenow` on funding bars, and `aria-live`
  messaging on form results.
- Colour pairings chosen to clear WCAG 2.2 AA contrast; body copy is `#374151` on `#faf8f4`.
- `prefers-reduced-motion` disables transitions and smooth scrolling.
- Images carry explicit aspect ratios and lazy loading to protect CLS/LCP; public pages render on the server
  with no blocking client data fetches, and shared JS is 87 kB.

---

## Known limitations

- **Email** is delivered by a logging adapter (`src/modules/notifications/service.ts`). Wire an SMTP or
  transactional provider through `setNotificationAdapter` — no caller changes needed.
- **Recurring donations** are specified as optional; the form states clearly that giving is one-time and the
  schema keeps a `type` column ready for it.
- **Media uploads** are validated but no binary storage adapter is wired; assets are referenced by URL.
- **MFA** for privileged accounts is specified for production and is not implemented here; sessions, rate
  limiting and audit logging are in place to build on.
- **Content authoring UI** is read/approve oriented; article bodies are seeded through `db/seed.mjs`. Approval
  gating (`content.approve`) is enforced.
- The public beneficiary application portal is deliberately out of scope, but `beneficiaries` is a normal domain
  module with no admin-only coupling, so a portal can be layered on it.

## Deployment notes

1. Install with `npm ci`, build with `npm run build`, then run `npm start` behind a TLS-terminating reverse proxy.
   The start command applies the idempotent SQLite schema before launching Next.js.
2. Set `NOTIFICATIONS_EMAIL` for operational notices. Stripe is optional: set `STRIPE_SECRET_KEY` and
   `STRIPE_WEBHOOK_SECRET` only when enabling live payments. Never commit `.env`. `AUTH_SECRET` remains in the
   example env file but is not currently read by the application.
3. Put `data/emdad.db` on a persistent volume and back up nightly with `sqlite3 data/emdad.db ".backup …"`
   (WAL mode is enabled; use `.backup`, not a file copy).
4. Restrict `/admin` at the proxy to known networks if possible, and keep the audit log exported off-host.
5. Rotate `STRIPE_WEBHOOK_SECRET` with the endpoint when rotating the signing secret, so in-flight retries fail
   closed rather than open.

### Deploying to Render

The included `render.yaml` describes a **Node.js Web Service**, not a Static Site. Use it as a Blueprint (or copy
its settings into a Web Service): build with `npm ci && npm run build`, start with `npm start`, and health-check
`/ar`. Render assigns `PORT` at runtime; the start script reads it, so do not hardcode a port in the dashboard.
The app needs Node 22 for `better-sqlite3` 13; `.nvmrc` pins 22.22.3 and `package.json` restricts the runtime to the 22.x line.

The default Blueprint uses Render's free plan and `./data/emdad.db`. Free instances have ephemeral storage and can
sleep while idle: the first request after a sleep may take a while, and **SQLite data can be lost on a redeploy or
restart**. For durable production data, use a plan that supports a persistent disk, mount it (for example) at
`/var/data`, and set `DATABASE_PATH=/var/data/emdad.db` in the Render dashboard. Keep a single instance when using
SQLite and back up the database regularly.

The app creates the schema on startup but intentionally does not seed production with demo records. The
`npm run db:seed` command creates demo content and the well-known `admin@emdad.org` / `Admin123!` account; use it
only in an isolated demo environment, never on a public production service. Configure real payment keys in Render
only if Stripe is being enabled. Render's free plan can also spin down an idle service; a slow first response after
inactivity is expected and is different from a failed deployment.

---

## Photography

All photographs in `public/media/gaza/` are real documentary images from the Gaza Strip, sourced during
development and stored locally (no hotlinking, no stock or AI-generated imagery). They are used to illustrate
the kinds of programmes the platform manages.

| File | Subject |
|---|---|
| `community-kitchen.webp` | Volunteers serving from a community kitchen pot |
| `food-bowls.jpg` | Children holding bowls for a food distribution |
| `tent-camp-khan-younis.jpg` | Aerial view of a tent camp, Khan Younis |
| `tent-camp-unrwa.jpg` | Tent camp beside a residential block |
| `mobile-clinic-infant.webp` | Health worker and infant inside a clinic tent |
| `mobile-clinic-mother.webp` | Mother and child at a clinic visit |
| `water-trucking.jpg` | Families filling containers at a water truck |
| `water-jerrycans.jpg` | Jerrycans queued at a tanker in a damaged street |
| `tent-classroom.jpg` | A class in session inside a tent classroom |
| `tent-school-deir-al-balah.jpg` | Children in a tent school, Deir al-Balah |
| `food-bowls.jpg`, `bread-ration.jpg`, `food-rafah.jpg` | Food distribution scenes |

**Before production**, replace these with the organisation's own photography or properly licensed agency
images, and record the credit and licence for each file. Documentary photographs of identifiable people carry
dignity-and-consent obligations that a demo asset does not satisfy.

---

## Behind a proxy (preview / reverse proxy)

The app binds `0.0.0.0` and is served behind a TLS-terminating proxy. `request.nextUrl` therefore contains the
**internal** listen address, so building a redirect from it emits `http://127.0.0.1:3000/...` — a URL the
browser cannot follow, which presents as a broken preview.

`src/middleware.ts` resolves the public origin from `x-forwarded-host` / `x-forwarded-proto` (falling back to
`host`) and uses that for every redirect:

- locale prefixing (`/` → `/ar`), preserving the query string
- the admin guard (`/admin/*` → `/admin/login`), enforced at the edge rather than in a Server Component,
  because a Server Component redirect is also built against the internal address

All in-app links are relative, and no absolute internal URL is emitted into HTML.
