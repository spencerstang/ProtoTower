# Single-account WHOOP pilot

## Before enabling

1. Review the [WHOOP terms](https://developer.whoop.com/api-terms-of-use/),
   the [privacy controls](../security/whoop-pilot.md), consent wording, health
   data obligations and incident contact. Verify the support mailbox and privacy
   URL. Keep the feature off until review and approval are recorded.
2. Use the protected staging and production workflows with migrations enabled.
   Check the pending migration list for unrelated changes first. Confirm staging
   before deploying the identical main SHA to production. Migration
   `20261230000000_private_wearable_trial.sql` enrolls nobody.
3. The owner registers the app in the [WHOOP Developer Dashboard](https://developer.whoop.com/).
   Request read access for sleep and recovery. Use the exact HTTPS public origin
   with `/account/whoop/callback`, including
   `https://prototower.ai/account/whoop/callback` for production. Use separate
   test and production credentials. Use synthetic records only during testing.
4. With owner authorization, set server-only Worker secrets for each environment
   using the Cloudflare dashboard. Set `WHOOP_CLIENT_ID`, `WHOOP_CLIENT_SECRET`
   and an independent `WHOOP_ENCRYPTION_KEY` (32 random bytes, 64 hex characters,
   generated in a secure secret manager). Never put values in source, chat,
   command arguments or client-side variables. Verify callback query strings,
   request bodies, cookies and provider traffic are excluded from all logging.
5. In the protected database console, an authorized administrator verifies the
   intended Auth account and inserts its UUID into the sole `owner_id` column
   required by `app_private.wearable_trial`. All other fields use defaults.
   Never enroll by first login, pseudonym or a client-supplied ID. No service
   credential is needed by the web app. Set the Worker secret
   `WHOOP_PILOT_ENABLED` to `true` last. Confirm other accounts see no control.
6. The member opens Account, selects Connect WHOOP, grants access on WHOOP,
   selects readings and links a tower. Open Review progress. Verify wake dates,
   sample counts, missing days and refresh after edits. Test disconnect and
   reconnection with synthetic data before live use. Do not copy private
   readings to tickets or screenshots.

## Failure and rollback

- A missing link or 404 indicates absent enrollment, invalid configuration,
  an expired session, inaccessible database or an unreadable encrypted record.
  Check settings by name. Do not dump secrets or the envelope.
- Retry a stale or interrupted save after 30 seconds and a fresh page load.
  If refresh was interrupted after token rotation, disconnect and reconnect.
  Rate limits, unscored sleep and outages never imply a failed protocol.
- At day 30, review the results, disconnect in Account and confirm revocation
  in WHOOP. The application stops reading after the window. Have the operator
  remove the enrollment row at closeout. If the account was deleted or the
  encryption key lost, revoke in WHOOP directly. Confirm deletion of the row.
- To stop immediately set the enable secret to false. Revoke in WHOOP, then
  remove the enrollment with owner approval. Roll back the Worker through
  the normal protected release path. Leave schema changes in place and use
  a reviewed forward migration for corrections.
