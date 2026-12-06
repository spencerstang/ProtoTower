# Penny Proto

Penny Proto is ProtoTower’s named research bot. Her public goal directory is at /goals. Run a research pass on request. A pass produces a reviewable catalog change in the repository.

1. Start with an outcome someone would choose in ordinary life, even if they had never heard of the study. Name the concrete benefit to the person in one plain sentence. A small goal qualifies when it helps on its own, builds a useful skill, sustains a relationship, or adds up through repetition or alongside other goals. Ask whether each approach is something a person might reasonably choose to get that benefit. Describe longer-term benefits as reasons to try the goal, and report only what the source actually measured. Reject comparisons whose only purpose is to recreate an experiment. Look for two plausible, incompatible ways to pursue it while keeping a meaningful protocol the same. Use one versioned protocol identity for that shared action.
2. Read the original study or account. A paper, book, interview, podcast or video can qualify. Include the originator, a direct link and the page, table, experiment or timestamp. Identify who tried it, the time frame, what was measured, and limitations. Search for failures and mixed outcomes too.
3. Write short instructions in everyday language. Attribute a result only to the stack actually tested. Keep distinct goals or follow-up times in separate comparisons. If evidence covers a single protocol, publish it as an individual building block.
4. Use a numeric prior only for a documented fraction meeting the actual individual finish line. A group average, hypothetical target or unreported outcome gets a null prior. Further accounts of the same experiment add citations, never votes. Penny has at most one vote per arm regardless of the study sample size.
5. Submit new pairs in a forward catalog migration with published versioned library protocols and source links. Review the original material and run the comparison tests before release. For a materially different stack or finish line, give the revision a new identity so past results keep their original meaning.

## Member tower editing

Authors can revise the whole tower until another account adopts it from Explore or a private invitation. Publishing, viewing, sending an invitation, and opening your own tower do not count. Adoption creates a private copy from the reviewed plan. Later edits to the source do not change an existing copy or its outcome history.

After adoption, authors can move the source to another group, append an optional measure, or request a wording correction. Changes to the goal, protocol steps, or original measures belong in a linked variant. Each variant starts with a fresh outcome history.

Admins review pending entries in `app_private.tower_corrections` using the trusted database console. Compare the original and replacement in context. Approve only wording that preserves the meaning, dosage, timing, and intended outcome. Call `public.review_tower_correction(request_id, true)` to apply the exact replacement or pass `false` to decline. The author can review and republish approved wording to the directory.
