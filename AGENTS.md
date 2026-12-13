# ProtoStack permanent AI coding rules

These rules are authoritative for every future AI coding session in this repository.

## Scope and architecture

- Build a production application, never a mockup.
- Preserve the modular monolith: one deployable application with domain rules in packages.
- Do not introduce microservices, Kubernetes, distributed queues, or provider-specific domain logic without an approved ADR.
- Keep Next.js route and React components thin. Important business logic belongs in domain packages.
- Maintain a credible path to standard Node.js or Docker hosting.
- The core application must continue to start and serve basic routes when AI, analytics, email, or optional integrations are unavailable.
- Do not begin work outside the active milestone.

## TypeScript and validation

- Keep TypeScript strict mode enabled.
- Do not use `any`. External and untrusted data begins as `unknown`.
- Validate environment variables, request input, provider responses, file content, and serialized payloads before use.
- Prefer explicit immutable types and narrow unions over broad objects.
- Do not weaken compiler or lint rules to make a change pass.

## Data, privacy, and security

- Use synthetic development and test data only.
- Never copy production records, personal identifiers, health data, credentials, tokens, or customer content into the repository, logs, fixtures, screenshots, prompts, or chat.
- Do not invent secrets. Add placeholder names to examples and document where a human must configure the real value.
- Log only operational metadata. Redact credentials and sensitive fields by default.
- Authorization is deny-by-default. Administrative endpoints must be hidden or authenticated outside local development.
- All database changes use reviewed, forward-only migrations. Seeds contain data only.
- Never claim a deployment, migration, backup, restore, or external verification succeeded unless it was actually run and observed.

## Dependencies and provider boundaries

- Explain every new dependency in the pull request or adjacent ADR.
- Prefer standard platform APIs and small internal abstractions when they are sufficient.
- Keep Cloudflare, Supabase, AI, analytics, notification, and payment code behind interfaces.
- Do not let domain packages import provider SDKs.
- Do not add AI, analytics, email, payment, or authentication SDKs before the milestone that owns them.

## Testing and completion

- Add unit tests for domain logic, validation, feature flags, redaction, and security decisions.
- Add browser tests for user-visible flows, accessibility, security headers, and critical performance budgets.
- Add pgTAP or equivalent tests for database behavior.
- Run formatting, linting, strict type checking, unit tests, build validation, migration checks, dependency scanning, and secret scanning before declaring work complete.
- Record exact commands and truthful results in the handoff.
- If an external tool is unavailable, state the limitation and run every check that is available locally.

## Documentation

- Update the README, operations docs, security docs, release notes, and ADRs when behavior or architecture changes.
- Keep rollback and troubleshooting steps current.
- Leave clear human steps for external accounts, DNS, secrets, and environment protection rules.

## Product context

Read `docs/product/learning-framework.md` before product, schema, analytics, ranking, or agent-workflow changes. Its core objective is learning goal–protocol–outcome patterns: prioritize observed all-success/all-failure signals with visible sample sizes and uncertainty, compare absolute and relative protocol success for the same goal, then evaluate whether protocol stacks add benefit. Preserve the distinction between product objectives and features that have actually shipped.

## Default delivery for ProtoTower implementation requests

- Unless the owner specifies a smaller scope, carry requested changes through testing, pull request, merge, staging, production and live verification. Questions, reviews and planning alone do not trigger releases.
- Check access and relevant approvals early. Group foreseeable decisions and request narrowly scoped reusable permissions where supported. Honor platform reviews, branch protection and environment gates.
- Verify the tested revision, check for unrelated changes, and confirm staging before deploying the same revision to production. Skip database deployment for code-only changes. Report the verified revision and any outstanding checks.
- Retry recoverable failures after checking whether the previous action succeeded. Continue independent work when blocked. Pause for destructive database work, new costs, credential changes, other consequential decisions outside the request, or required human approvals.
- Finish each release by checking related open pull requests. Verify superseded changes against main before closing them. Record the replacement or blocker and a specific next step for work that remains. Follow [the release checklist](docs/operations/pull-request-cleanup.md).
