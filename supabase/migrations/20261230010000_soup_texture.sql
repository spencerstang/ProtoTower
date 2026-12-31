begin;
-- Penny Proto comparison for Detroit date 2026-12-30.
insert into app_private.comparison_goals(slug,content)
select entry->>'slug',entry from jsonb_array_elements($catalog$
[
  {
    "slug": "ease-lunchtime-hunger-with-soup",
    "title": "Feel less hungry after a bowl of soup",
    "category": "health",
    "question": "Which takes the edge off hunger better at lunch, chewing the vegetables or blending them into a thick soup?",
    "measure": "Rate hunger from 0 (none) to 10 (extreme) in whole points just before the first spoonful and 15 minutes later. Report only Met for a drop of 2 or more points or Missed otherwise. Leave blank for a start below 4, a missing rating, an unfinished bowl or extra food before the check.",
    "deadline": "15 minutes after the first spoonful",
    "days": 0,
    "shared": {
      "slug": "start-lunch-with-vegetable-soup",
      "title": "Start lunch with 300 g of vegetable soup",
      "steps": "Adults who can eat either texture, choose a usual lunch when hunger is at least 4 out of 10. Weigh 300 g of cold ready-to-serve chunky vegetable soup. Prepare as below. Heat as directed and serve warm. Eat it alone over 12 minutes. Stop if full and eat more whenever needed."
    },
    "arms": [
      {
        "slug": "leave-the-vegetables-in-pieces",
        "title": "Keep the vegetables in pieces",
        "steps": "Before heating, leave the pieces intact. Keep all the broth and add nothing.",
        "result": "Chewing the pieces may make each bite feel more substantial and ease hunger.",
        "prior": null
      },
      {
        "slug": "blend-the-vegetables-and-broth",
        "title": "Blend the soup until smooth",
        "steps": "Before heating, blend the cold soup until smooth. Keep all the broth and add nothing.",
        "result": "A thicker soup may feel more filling because the vegetables are spread through every spoonful.",
        "prior": null
      }
    ],
    "source": {
      "title": "Soup preloads in a variety of forms reduce meal energy intake",
      "authors": "Julie E. Flood and Barbara J. Rolls (2007)",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC2128765/",
      "locator": "Results, hunger and fullness ratings before the test meal"
    },
    "context": "In a direct comparison, 60 adults reported similar hunger across soup textures. In a study of 12 people, smooth soup increased fullness compared with a solid meal. That finding does not settle the choice between soups. Neither study reports how many met this target."
  }
]
$catalog$::jsonb) entry;

do $publish$
declare goal jsonb; block jsonb; pid uuid;
begin
 for goal in select content from app_private.comparison_goals where slug='ease-lunchtime-hunger-with-soup' loop
  for block in select value from jsonb_array_elements(jsonb_build_array(goal->'shared') || (goal->'arms')) loop
   insert into public.protocols(id,slug) values(gen_random_uuid(),block->>'slug') returning id into pid;
   insert into public.protocol_versions(protocol_id,version,title,summary,overview,steps,cautions,reference_links,published_at)
   values(pid,1,block->>'title',block->>'steps',goal->>'question',
    jsonb_build_array(jsonb_build_object('position',1,'title',block->>'title','description',block->>'steps')),
    jsonb_build_array(goal->>'context'),jsonb_build_array(jsonb_build_object('label',goal->'source'->>'title','url',goal->'source'->>'url'),
    jsonb_build_object('label','Clegg et al. (2013), soup texture and fullness, abstract','url','https://pubmed.ncbi.nlm.nih.gov/23093339/')),now());
  end loop;
 end loop;
end $publish$;
commit;
