# Supabase / PostgreSQL rollout

## Current status

- Supabase project created in `eu-central-1` on the Free plan.
- Initial PostgreSQL schema provisioned by migration `20261212000000_initial_schema`.
- Schema currently contains 24 application tables; RLS is enabled on all 24.
- A repeatable, transaction-protected runner is available as `npm run db:migrate:postgres`; it records its own applied version and serializes concurrent runs.
- No SQLite records have been copied.
- A PostgreSQL pool/query/transaction adapter and parameter-binding tests are in place.
- Inquiry, volunteer, organization, content, campaign, program, and project services now use the asynchronous cross-backend access layer.
- Authentication, beneficiary/media, donation/payment/webhook, reports, and audit services still contain direct SQLite access. **The app is not connected to Supabase yet.** Do not set `DATABASE_URL` in production until the remaining services, startup/migrations, and integration tests are ported.

## Security model

The intended first cut is server-side database access only. No browser-facing Supabase client or `service_role` key should be introduced. RLS is enabled with no client policies, so the Data API does not expose application records. When the app is ported, use a server-only PostgreSQL connection, least-privilege database credentials, and keep secrets in the host's secret store. Do not commit credentials or put them in `NEXT_PUBLIC_*` variables.

## Rollout sequence

1. Port the database access layer to an asynchronous PostgreSQL client and update every service and caller. The existing API is synchronous SQLite and cannot be redirected by changing an environment variable.
2. Add repeatable PostgreSQL migrations and run tests against PostgreSQL, including RBAC, transaction boundaries, webhook idempotency, and refund reconciliation.
3. Build a one-time, restartable SQLite-to-PostgreSQL data migration. Preserve IDs, foreign keys, payment references, timestamps, and audit history; validate row counts and financial aggregates before cutover.
4. Configure `DATABASE_URL` only in local ignored environment files and the production host secret store after the application supports it. Use the provider's connection mode appropriate to the long-running Node host.
5. Deploy to a staging environment first. Verify read/write workflows, webhook retries, backups, and restoration before moving production traffic.

The initial schema intentionally keeps SQLite-compatible integer flags and text timestamps so the first migration does not silently change application semantics. A later migration may normalize these to PostgreSQL-native types after the runtime adapter and tests explicitly handle the conversion.
