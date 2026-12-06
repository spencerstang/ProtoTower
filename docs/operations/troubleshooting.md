# Troubleshooting

- **pnpm version mismatch**: run Corepack with the version in `package.json`.
- **Supabase will not start**: confirm Docker is running, then use `supabase stop --no-backup` and `pnpm db:start`.
- **Port collision**: inspect ports 3000 and 54320–54324 or adjust `supabase/config.toml` locally without committing environment-specific changes.
- **Environment validation error**: compare `.env.local` with `.env.example`; staging
  and production require `PUBLIC_APP_URL` and `ADMIN_DIAGNOSTICS_TOKEN`. Production
  also requires the exact `https://prototower.ai` origin and a public
  `@prototower.ai` support address.
- **Catalog is resting**: confirm `SUPABASE_URL` and `SUPABASE_ANON_KEY` are both
  present, run `pnpm db:status`, and verify `/rest/v1/published_protocol_catalog`
  returns only synthetic published records with the anonymous key.
- **Catalog is empty after staging migration**: rerun the protected workflow with
  `deploy_database` enabled; it uses `supabase db push --include-all --include-seed`.
- **Draft or retired record is visible**: stop deployment, preserve the response,
  run `pnpm db:test`, and review RLS policies before any corrective forward
  migration.
- **OpenNext preview failure**: run `pnpm --filter @protostack/web build` first, then `pnpm --filter @protostack/web preview`.
- **Browser tests fail locally**: run `pnpm playwright:install` and confirm ports
  3000 and 54329 are available.
- **Health is OK but the deployed commit is unclear**: public `/api/health` reports
  availability only. Inspect the accepted production workflow's build-identity
  verification and its expected SHA. A successful historical run is evidence for
  that deployment time; use authenticated build diagnostics for a fresh version
  check. Never put diagnostic credentials in URLs, screenshots, or chat.
- **Production Worker passes but the domain does not**: keep invitations disabled,
  verify `DEPLOYMENT_HEALTH_URL`, confirm the custom-domain route and TLS status, and
  remove the route if the accepted build cannot be proven. Never point production at
  staging as a shortcut.

If a custom goal is blank after sign-in, check whether the email link opened in the browser that started the draft and within one hour. A featured goal uses a public template identifier and can resume in another browser. For a missing homepage check-in, check that its current UTC period is open and its outcome has not already been recorded.
