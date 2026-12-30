# ProtoTower

ProtoTower is a model-neutral product for stacking understandable protocols into an
effective personal system represented as a durable tower of intentional practices.
A tower stacks at least two distinct protocols around one goal. A saved goal with fewer protocols is a draft.
Visitors choose a goal or enter their own on the homepage. Featured plans show actions and a check-in before setup. Returning members see their next open check-in when one is available.
It connects goals and ongoing systems with protocol use and observed outcomes.
Its learning objective is to identify goal–protocol–outcome patterns, compare
absolute and relative protocol success for the same goal, then evaluate whether
stacking protocols increases benefit. Preserve the full
[learning framework](docs/product/learning-framework.md) in future work.
Its long-term scope spans Health & Fitness, Relationships, Financial Well-Being,
and Mental Optimization.
The [savings comparison](https://prototower.ai/goals/save-ten-dollars-this-week) tests two reminder wordings for the same seven-day goal. Its outcome is self-reported.
ProtoTower is also intended for direct, user-authorized operation by personal AI
agents, so shared workflows must preserve stable command, event, provenance, and
audit boundaries even while agent access remains disabled in the current beta. The
codebase retains the ProtoStack repository and `@protostack/*` package names to avoid
an unnecessary internal rename. The public product name and future production domain
are **ProtoTower** and **ProtoTower.ai**.

This repository contains the completed **Milestone 4: private practice check-ins**
implementation and the **quiet-launch open beta** boundary.
Users can record and undo one bounded calendar-date check-in for an exact protocol
version inside an owner-isolated tower. ProtoTower.ai remains disconnected until the
Milestone 5 production, policy, backup, accessibility, and final DNS gates pass.

## What is included

- pnpm/Turborepo modular monolith
- Next.js App Router application with strict TypeScript
- provider-neutral protocol rules and runtime validation
- immutable published versions with anonymous read-only PostgreSQL policies
- isolated non-production wellness fixtures and generated database types
- a fetch-based PostgREST adapter that fails independently from core routes
- public `/protocols` and `/protocols/[slug]` experiences
- four source-backed, attributed educational protocols with independent evidence tiers
- scanner-resistant Supabase Auth email links with server-only `HttpOnly` sessions
- multiple private goal towers with exact protocol-version pinning and revisions
- a one-question start that creates a tower immediately and pins a reviewed protocol pair only when one exists
- separate weekly practice and outcome check-ins on those starter towers
- tower setup for a name, copied protocols, ongoing/proxy/final measures, a check-in rhythm, and a private or shared preference
- one check-in form per period for ongoing values and final completion
- bounded private practice check-ins with exact-version history and idempotent undo
- forced RLS, direct-write denial, bounded RPCs, and two-user isolation coverage
- local Supabase migrations, schema lint, and pgTAP security tests
- Cloudflare Workers deployment through OpenNext
- quality, browser, accessibility, security, performance, dependency, and secret
  gates

Password authentication, protocol authoring or publishing UI,
scores, streaks, reminders, AI, analytics, non-authentication notifications,
payments, and MCP remain disabled. Passwordless public account creation is enabled.
Outcome metrics are private to the owner. Saving a tower as shared does not yet
deliver it to anyone else. Weekly check-in email is behind `weeklyCheckInReminders`,
which defaults off, and the sender refuses any address that does not end in
`.invalid`. The beta email and product UI disclose that some features are not
functional yet.

## Prerequisites

- Node.js 22.16 or a newer supported release below Node 27
- pnpm 11.17
- Docker Desktop or a compatible Docker engine for local Supabase

## Local setup

```bash
corepack enable
corepack prepare pnpm@11.17.0 --activate
pnpm install
cp .env.example .env.local
pnpm db:start
pnpm db:reset
pnpm dev
```

Use `pnpm db:status` to obtain the local anonymous key, then place that public local
value in `.env.local`. Open <http://127.0.0.1:3000>.

## Verification

The [Grok feedback review](docs/releases/grok-feedback-review.md) maps the setup
usability requests to implementation, regression coverage, and remaining live-QA
limits.

```bash
CI=true pnpm verify
pnpm audit --audit-level=high --prod
pnpm db:reset
pnpm db:lint
pnpm db:test
pnpm playwright:install
pnpm test:browsers
```

Read `AGENTS.md` before an AI-assisted coding session. Local operations are in
`docs/operations/local-setup.md`, staging delivery is in
`docs/operations/staging-deployment.md`, and the protected quiet-launch production
path is in `docs/operations/production-deployment.md`.

Product feedback that is desired but not yet assigned to an accepted milestone is
tracked in `docs/product/desired-features.md`.

The proposed Systems Beta Validation scope and gate are in
`docs/product/milestone-6-systems-beta-validation.md` and
`docs/operations/milestone-6-gate.md`.

The [agent access roadmap](docs/architecture/agent-access-and-group-learning.md) tracks user-facing feature parity. The first account connection supports Tower discovery and measurement additions through the OpenAPI definition served by each deployment at `/assistant-openapi.json`.

Towers have one primary group: Health, Relationships, Money, or Skills. Owners can review and publish a copy in the public directory, then update or withdraw it. Check-ins and private notes stay with the owner.

## Health goal pairs

The goals page offers six editable private setups for weight, diabetes and sleep apnea. Each pair shares one protocol and identical measures. Medication tracking is for existing prescriptions only. No new database access, public results or treatment recommendations. Verify each setup after sign-in, including decimal lab fields. Roll back by reverting this release and redeploying. Saved towers remain intact.

The public [Our Approach](apps/web/src/app/our-approach/page.tsx) footer link opens the ProtoTower charter. Its randomized experiments are proposals. The page collects no responses.

### Private wearable trial

The [single-account WHOOP pilot](docs/operations/whoop-pilot.md) defaults off.
An enrolled member can authorize sleep and recovery in Account, select measurements
for each tower, and compare a rolling week with the preceding 14-night baseline.
Readings load when viewing a tower. Manual check-ins remain independent.
