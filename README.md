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
                     # (development only; refuses to run in production)
npm run dev          # http://localhost:3000
```

The site redirects `/` to `/ar` or `/en` based on the `emdad_locale` cookie, then `Accept-Language`, defaulting to Arabic.

### Demo accounts (development and isolated demonstrations only)

`npm run db:seed` creates fictional content and a set of demo logins. The
specific passwords are deliberately **not reproduced in this document**, because
a public repository is the first place anyone looks for credentials. They are
defined once, at the top of `db/seed.mjs`, and all accounts use the reserved
`.example` domain (`admin@emdad.example`, `finance@emdad.example`, and so on).

Three guards apply:

- the seed **refuses to run** when `NODE_ENV=production` unless `SEED_DEMO=1` is
  explicitly set, so a production deploy can never acquire these accounts by
  accident;
- demo addresses use the reserved `.example` TLD, which cannot receive or send
  mail, so a stray seed cannot create a working login on a real mail domain;
- the organisation contact address is read from the `organizations` record and
  is never substituted with a plausible-looking fallback.

To review role-based access locally:

```bash
npm run db:reset
# then read the account list at the top of db/seed.mjs
```

Sign in at `/admin/login`. Different roles see different navigation: the finance
manager cannot open Projects, and the content editor cannot approve content.

### Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run db:migrate` | Apply `db/schema.sql` |
| `npm run db:seed` | Load demo content (idempotent; wipes business tables) |
| `npm run db:reset` | Delete the database, then migrate and seed |
| `npm test` | Vitest unit + integration suite (67 tests, node + jsdom) |
| `npm run test:webhook` | End-to-end payment/webhook check against a running server |

---

## Visual identity

The interface follows the foundation's visual identity sheet.

**Palette.** Royal Oasis Blue (`brand-600`, `#1B3A63`) is the primary action and artwork colour, Premium Navy
(`brand-800`, `#0B1E36`) the dark surface for the hero, footer and dark sections, and Light Sky Blue (`sky-100`,
`#D9E6F4`) the supporting tint. Neutrals are warm paper (`paper #F6F5F1`, `sand #EDEAE2`, `rule #DCD8CE`):
institutional documents sit on paper stock, and a warm ground stops the navy reading as generic corporate blue.

**Type.** IBM Plex Sans Arabic for both languages (the Arabic face carries a competent Latin companion), with
Montserrat reserved for the Latin signature line in the masthead and footer. There are three weights in use
(400/500/600); nothing on the site is set above 3.5rem.

**Figures.** All money and count figures are set in Latin digits with tabular numerals in both languages. A donor
comparing a total on this site against a receipt or an audit line needs the same glyphs on both.
Text/background pairs in use clear WCAG AA at their smallest size.

The sheet prints the swatches as `#C27D47`, `#0B25KS` and `#DECAF7`. Those codes are not the colours they
render — the first two are not valid blues, the last is a magenta-family value, and `#0B25KS` is not valid
hexadecimal. The palette therefore uses the measured swatch colours; if the identity sheet is ever revised,
update `tailwind.config.ts` and this note together.

**Typography.** IBM Plex Sans Arabic for both languages (the website is Arabic-first in RTL and English in LTR),
with IBM Plex Sans Variable for Latin glyph coverage and Montserrat for the Latin signature, wordmark
transliteration and small caps. All faces are self-hosted through `@fontsource`; no external font requests.

**Logo.** The mark — two open hands cradling two doves — lives in `src/lib/logo.ts` as a single traced vector
path and renders through `src/components/logo.tsx` (`LogoMark`, `LogoLockup`). It scales from the 36px header to
print without a raster dependency, renders in `currentColor`, and keeps its 620:570 ratio. Approved treatments
are navy artwork on light surfaces and white artwork on navy.

Files for offline and print use are in `public/brand/`: `emdad-mark.svg`, `emdad-mark-white.svg`,
`emdad-logo-lockup.svg` (stacked wordmark, Arabic above the Latin transliteration) and the white lockup. The
browser icon is `src/app/icon.svg`. Do not stretch the mark, recolour it outside the palette, or place it on a
mid-tone background where the silhouette loses contrast.

---

## Motion and interaction

Movement is layered on top of the accessibility work, never underneath it.

**Scroll reveal** (`src/components/motion.tsx` → `Reveal`). Sections fade and rise 22px as they enter the
viewport, staggered by 70–90ms. The hidden state is armed only after hydration and only when the element is
actually below the fold, so the first paint is never invisible and a JS failure cannot strand copy. A 2s failsafe
reveals everything even if the observer never fires.

**Scroll progress** (`ScrollProgress`). A 3px bar under the top edge of the viewport shows reading position. It is
rAF-throttled and hidden from assistive tech.

**Scroll controls** (`ScrollButtons`). A floating pair — back to top and jump to end of page — appears after 420px
of scrolling and fades out again at the top. Both scroll smoothly and carry localized `aria-label`s.

**Hero carousel** (`src/components/carousel.tsx` → `HeroCarousel`). Leads with the live campaign, then the newest
programme, then the latest article. Autoplay is off under `prefers-reduced-motion`, pauses on hover, on focus, and
when the tab is hidden, and stops permanently once the visitor uses a control. Slides are a labelled
`aria-roledescription="carousel"` region with previous/next buttons, tabs, arrow-key support (direction-aware for
RTL) and inactive slides removed from the tab order.

**Card rails** (`CardRail`). Programme, campaign and news lists scroll horizontally with snap on small screens and
become grids from the `sm`/`lg` breakpoints. Native scrolling is preserved; the paddle buttons only nudge
`scrollBy`, and their enabled state follows the real scroll offset in both LTR and RTL.

**Hover.** Cards use `.hover-lift` (4px rise, deepened shadow, border tint) with a 500ms image scale, and the hover
state is mirrored on `:focus-within` so keyboard users see it too.

All of the above is covered by `tests/carousel.test.tsx` and `tests/motion.test.tsx` (16 jsdom tests) — in
particular that content is never left hidden, that autoplay respects reduced motion, and that wrap-around,
tab jumps and RTL arrow keys land on the right slide.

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
APP_URL="https://your-public-host.example"
```

`APP_URL` is the authoritative origin used in Checkout success and cancel URLs. The donation API creates a
hosted Stripe Checkout session from the server-validated amount; card data never touches this application.
A stable idempotency key prevents repeated submissions from creating duplicate donations or Checkout sessions.

Point a Stripe webhook endpoint at `/api/webhooks/stripe` and enable:

- `checkout.session.completed`
- `checkout.session.async_payment_failed`
- `checkout.session.expired`
- `payment_intent.succeeded`
- `payment_intent.payment_failed`
- `charge.refunded`

Payment success is accepted only when the provider amount and currency match the stored donation. Payment
states move forward rather than regressing on delayed events. Refunds are cumulative, may be partial, are
recorded against provider event IDs, and reduce project/campaign/public raised totals by the net retained amount.

**Production prerequisite:** Stripe account eligibility for the organization's jurisdiction and entity type must
be confirmed before go-live. This has not been verified here and cannot be verified from code.

Receipt delivery uses the notification adapter and is tracked separately from payment state. A confirmed donation
records `receipt_sent_at` only after the adapter reports delivery; failures set `receipt_attempted_at` while leaving
`receipt_sent = 0`, and the admin donation table shows the result as Sent, Queued, Failed — retry, or No address.
A later `checkout.session.completed` event retries an undelivered receipt without touching the money record.
Configure a production email adapter before relying on receipts; the default adapter only logs.

---

## Imagery and attribution

Only cleared, freely licensed photographs are published from `public/media/gaza/`. The current set uses
Jaber Jehad Badwan's CC BY-SA 4.0 photographs; sources, changes, and license links are recorded in
`src/lib/image-credits.ts` and shown publicly at `/{locale}/image-credits`, linked from the footer. Images are
illustrative and must not be presented as evidence that a particular programme activity occurred. Legacy
editorial/agency images without reuse permission were removed rather than published.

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
- Colour pairings clear WCAG 2.2 AA. Body copy is `#111A26`-on-`#F6F5F1`; secondary text `#5D6875` on paper
  measures 5.2:1, and light text on the navy bands is held at ≥70% opacity (5.5:1 on `#0B1E36`). The admin rail
  declares `data-surface="dark"` so focus rings switch to the light outline there.
- `<html lang>` and `dir` are resolved by the middleware from the URL segment and emitted by the root layout, so
  English pages are not served inside an Arabic document. The admin area is always English and LTR.
- Wide record tables scroll inside their own container rather than the page; every table has a caption and
  `scope="col"` headers.
- `prefers-reduced-motion` disables transitions and smooth scrolling; the carousel never autostarts under it.
- Images carry explicit aspect ratios and lazy loading to protect CLS/LCP; public pages render on the server
  with no blocking client data fetches, and shared JS is 103 kB.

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
- **Admin create/edit screens** cover projects, programmes and campaigns. Reports, partners, media metadata and
  user administration are list views; those records are created through the API or the seed.
- **Without a payment provider** the donation is recorded as pending and the donor is taken to the status page
  with its reference. Nothing is ever shown as confirmed on a redirect alone.
- The public beneficiary application portal is deliberately out of scope, but `beneficiaries` is a normal domain
  module with no admin-only coupling, so a portal can be layered on it.

## Deployment notes

1. Install with `npm ci`, build with `npm run build`, then run `npm start` behind a TLS-terminating reverse proxy.
   The start command applies the idempotent SQLite schema before launching Next.js.
2. Set `NOTIFICATIONS_EMAIL` for operational notices and `NEXT_PUBLIC_SITE_URL` to the public origin —
   without it `metadataBase` stays unset (Next falls back to the request host for social previews) rather than
   publishing a placeholder domain. Stripe is optional: set `STRIPE_SECRET_KEY` and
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

The Blueprint requests a `starter` instance with a 1 GB disk at `/var/data` and
`DATABASE_PATH=/var/data/emdad.db`. The free plan cannot attach a disk, so it is only suitable for a demonstration:
its filesystem is ephemeral and SQLite data disappears on the next deploy or restart. Keep exactly one instance —
two containers writing the same SQLite file will corrupt it — and back the file up on a schedule.

The app creates the schema on startup but intentionally does not seed production with demo records. The
`npm run db:seed` command creates demo content and demo logins; it **refuses to run** when `NODE_ENV=production`
unless `SEED_DEMO=1` is set, and should only ever be used on an isolated demonstration instance. Configure real
payment keys in Render only if Stripe is being enabled. Render's free plan can also spin down an idle service; a slow first response after
inactivity is expected and is different from a failed deployment.

---

## Persistent disk

SQLite lives on disk, so `data/emdad.db` must sit on storage that survives a
deploy. Render's default filesystem does **not**: a container is rebuilt from the
image and any writes made at runtime disappear. `render.yaml` therefore mounts a
1 GB disk at `/var/data` and sets `DATABASE_PATH=/var/data/emdad.db`; the free
plan cannot attach a disk, which makes it suitable only for demonstration.

Before going live, confirm all three:

1. the service has a disk attached at the mount path in `render.yaml`;
2. `DATABASE_PATH` points inside that mount, not at the build directory;
3. backups exist. A single SQLite file has no point-in-time recovery — copy the
   file on a schedule (Render disk snapshots or a cron job) and test a restore.

## Photography

The repository ships two photographs in `public/media/gaza/`, both real
documentary images from the Gaza Strip under CC BY-SA 4.0, with full attribution
recorded in `src/lib/image-credits.ts` and published at `/ar/image-credits`:

| File | Subject | Photographer |
|---|---|---|
| `displacement-khan-younis.jpg` | A father and children travelling a displacement road | Jaber Jehad Badwan |
| `food-access-rubble.jpg` | A child crossing a street between rubble and debris | Jaber Jehad Badwan |

**These are illustrative, not documentary evidence of EMDAD operations.** Every
page that shows one says so in the caption, and the credits page states the same
in both languages. Do not present them as photographs of this organisation's
work.

**Before production**, replace them with the organisation's own photography, or
with agency images accompanied by a written licence. Documentary photographs of
identifiable people carry dignity-and-consent obligations that a freely licensed
asset does not satisfy: the licence permits republication, it does not consent
for the person pictured. Where a photograph does show EMDAD's own operations, it
must be labelled as such — the interface has a caption slot for exactly that.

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
