# 17. Private wearable review

The owner approved a single-account WHOOP pilot for Milestone 6. The application
uses the existing web process and a provider-neutral daily observation interface
in the outcomes engine. The web adapter requests only sleep, recovery and token
renewal. Zod 4.6.6 is already pinned in the workspace. The web app now depends on
it directly to validate provider payloads, runtime settings and encrypted records.

A tower gets a private companion review. The review can be refreshed from WHOOP
and cannot overwrite an observation, fill a subjective rating or mark a protocol
done. The pilot deliberately excludes stored biometric history, scheduled imports,
public comparison, agent access, coaching and webhook delivery. Provider outages
can leave the review unavailable. The rest of the tower remains usable.

The 30 UTC dates begin at authorization. Each tower starts when linked, with a
14-date baseline immediately before linking and up to seven recent review dates.
Sleep dates use the reported wake offset. The adapter requests two additional
days at the boundary for overnight records, then filters to the review window.
Count the longest scored non-nap per wake date. Sum light, slow-wave and REM
minutes. Join scored recovery by sleep UUID and omit calibration. Display sample
counts and missing dates. A change across revisions is descriptive only.
