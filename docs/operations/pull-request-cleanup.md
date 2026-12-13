# Pull request cleanup

At release handoff, compare open requests with the merged code and the deployed revision.

1. Review overlaps file by file. Preserve unique work or identify its replacement before closing superseded requests. Leave branches intact.
2. Check dependency proposals against the runtime, peer ranges and lockfile. Group compatible updates, keep the stricter checks, and test the resulting set together.
3. Record any deferred change, its blocker, and the event that makes it worth retrying. Review these items at the next relevant upgrade.
4. Verify staging and production. Report the deployed revision, replaced requests and any changes still pending.

## December 2026 decisions

- Keep Node types on 22 for the Node 22.16 runtime. Reconsider #7 with a runtime upgrade.
- Keep TypeScript 6 until the lint toolchain supports 7. The current peer range ends below 6.1 (#9).
- Keep Vitest and its coverage provider together on 4.1.10. Upgrade them as a pair. Keep the newer OpenNext and Next lint configuration already on main instead of downgrading them to the versions in #30.
- The November handoff in #38 describes an older release. Use the current learning framework and delivery rules in AGENTS.md and check GitHub for the latest release.
