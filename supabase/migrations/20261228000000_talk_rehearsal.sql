begin;
-- Penny Proto comparison for Detroit date 2026-12-28.
insert into app_private.comparison_goals(slug,content)
select entry->>'slug',entry from jsonb_array_elements($catalog$
[
  {
    "slug": "give-a-short-talk-without-notes",
    "title": "Give a two-minute talk without notes",
    "category": "skills",
    "question": "To remember all five points tomorrow, should you keep your notes in sight or cover them while you rehearse?",
    "measure": "After 24 hours, privately record your first two-minute talk without notes or prompts. Replay it against your list. Count each point stated accurately in your own words once. Report only Met for all five or Missed for 0 to 4. Leave blank if skipped or unsure.",
    "deadline": "24 hours after practice",
    "days": 1,
    "shared": {
      "slug": "rehearse-five-points-twice",
      "title": "Rehearse the same five points twice",
      "steps": "Adults preparing a short talk, write down five distinct points you need to make. Keep that list fixed. Do two rounds now. Speak aloud for two minutes in your own words, then check the list for one minute after each round. Put it away and skip further practice until tomorrow."
    },
    "arms": [
      {
        "slug": "rehearse-with-notes-visible",
        "title": "Keep your notes in sight",
        "steps": "During both speaking rounds, keep the list face up and look at it as needed.",
        "result": "Seeing the list may help you say every point correctly twice, so none gets left out tomorrow.",
        "prior": null
      },
      {
        "slug": "rehearse-with-notes-covered",
        "title": "Cover your notes",
        "steps": "During both speaking rounds, keep the list face down and speak from memory.",
        "result": "Finding the next point on your own may make it easier to bring it to mind tomorrow without a cue.",
        "prior": null
      }
    ],
    "source": {
      "title": "Examining the Testing Effect with Open- and Closed-Book Tests",
      "authors": "Pooja K. Agarwal, Jeffrey D. Karpicke, Sean H. K. Kang, Henry L. Roediger III and Kathleen B. McDermott (2008)",
      "url": "https://learninglab.psych.purdue.edu/downloads/2008/2008_Agarwal_etal_ACP.pdf",
      "locator": "Experiment 1, Table 2, p. 866"
    },
    "context": "In a study of 36 students, open-book practice helped right away. A week later, scores were similar for open-book practice and closed-book practice with feedback. A separate study found that recall beat rereading after two days. Both tested written answers. Neither tested this talk."
  }
]
$catalog$::jsonb) entry;

do $publish$
declare goal jsonb; block jsonb; pid uuid;
begin
 for goal in select content from app_private.comparison_goals where slug='give-a-short-talk-without-notes' loop
  for block in select value from jsonb_array_elements(jsonb_build_array(goal->'shared') || (goal->'arms')) loop
   insert into public.protocols(id,slug) values(gen_random_uuid(),block->>'slug') returning id into pid;
   insert into public.protocol_versions(protocol_id,version,title,summary,overview,steps,cautions,reference_links,published_at)
   values(pid,1,block->>'title',block->>'steps',goal->>'question',
    jsonb_build_array(jsonb_build_object('position',1,'title',block->>'title','description',block->>'steps')),
    jsonb_build_array(goal->>'context'),jsonb_build_array(jsonb_build_object('label',goal->'source'->>'title','url',goal->'source'->>'url'),
    jsonb_build_object('label','Roediger and Karpicke (2006), Experiment 1, Figure 1','url','https://pubmed.ncbi.nlm.nih.gov/16507066/')),now());
  end loop;
 end loop;
end $publish$;
commit;
