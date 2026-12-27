begin;
-- Penny Proto comparison for Detroit date 2026-12-26.
insert into app_private.comparison_goals(slug,content)
select entry->>'slug',entry from jsonb_array_elements($catalog$
[
  {
    "slug": "feel-less-tense-after-a-short-walk",
    "title": "Feel less tense after a 15-minute walk",
    "category": "health",
    "question": "When you feel tense, does a walk among trees or a walk past neighborhood buildings help you unwind more?",
    "measure": "Just before walking and again when you finish, rate your tension in whole points from 0 (none) to 10 (extreme). Report only Met for a drop of 2 or more points or Missed for a smaller drop, no change or a rise. Leave blank if you start below 2, miss a rating or stop early.",
    "deadline": "Immediately after today’s 15-minute walk",
    "days": 0,
    "shared": {
      "slug": "take-one-easy-fifteen-minute-walk",
      "title": "Take one easy 15-minute walk",
      "steps": "Adults who can walk comfortably, pick a time when both routes are safe and familiar. Start with tension of at least 2 out of 10. Walk alone in daylight on a level path for 15 minutes at an easy pace. Skip music and calls. Stop if you feel unwell."
    },
    "arms": [
      {
        "slug": "walk-on-a-tree-lined-park-path",
        "title": "Walk through a leafy park",
        "steps": "Use a path through a park where trees and plants fill most of your view. Stay on that route for the full walk.",
        "result": "Watching leaves and branches move may help you let go of a worry without much effort.",
        "prior": null
      },
      {
        "slug": "walk-on-a-neighborhood-sidewalk",
        "title": "Walk along a neighborhood street",
        "steps": "Use a sidewalk on a quiet street where buildings fill most of your view. Stay on that route for the full walk.",
        "result": "Changing sights along a row of homes or shops may draw your attention away from a worry.",
        "prior": null
      }
    ],
    "source": {
      "title": "Physiological and psychological responses of young males during spring-time walks in urban parks",
      "authors": "Chorong Song and colleagues (2014)",
      "url": "https://pubmed.ncbi.nlm.nih.gov/24887352/",
      "locator": "Figure 6, tension and anxiety after 15-minute walks"
    },
    "context": "In a study of 17 young men, tension and anxiety scores were lower after a 15-minute park walk than after a city walk. In a separate trial, mothers reported less stress after 45 minutes on either route with no clear difference between settings. Neither study tested our two-point goal."
  }
]
$catalog$::jsonb) entry;

do $publish$
declare goal jsonb; block jsonb; pid uuid;
begin
 for goal in select content from app_private.comparison_goals where slug='feel-less-tense-after-a-short-walk' loop
  for block in select value from jsonb_array_elements(jsonb_build_array(goal->'shared') || (goal->'arms')) loop
   insert into public.protocols(id,slug) values(gen_random_uuid(),block->>'slug') returning id into pid;
   insert into public.protocol_versions(protocol_id,version,title,summary,overview,steps,cautions,reference_links,published_at)
   values(pid,1,block->>'title',block->>'steps',goal->>'question',
    jsonb_build_array(jsonb_build_object('position',1,'title',block->>'title','description',block->>'steps')),
    jsonb_build_array(goal->>'context'),jsonb_build_array(jsonb_build_object('label',goal->'source'->>'title','url',goal->'source'->>'url'),
    jsonb_build_object('label','Sudimac et al. (2026), Figure 3, stress before and after both walks','url','https://pubmed.ncbi.nlm.nih.gov/42361874/')),now());
  end loop;
 end loop;
end $publish$;
commit;
