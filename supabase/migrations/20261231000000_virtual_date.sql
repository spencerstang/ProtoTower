begin;
-- Penny Proto comparison for Detroit date 2026-12-31.
insert into app_private.comparison_goals(slug,content)
select entry->>'slug',entry from jsonb_array_elements($catalog$
[
  {
    "slug": "enjoy-a-short-date-at-home",
    "title": "Have a 12-minute date you both enjoy",
    "category": "relationships",
    "question": "On a short date at home, is it more fun to spot details you missed or discover a new street together?",
    "measure": "Right after the chat, rate the date separately in whole points from 0 (no fun) to 10 (great fun). Reveal together. Leave blank if you stop early or a rating is missing. One partner reports Met if both score 8 or higher and Missed otherwise.",
    "deadline": "Right after the 12-minute date",
    "days": 0,
    "shared": {
      "slug": "take-a-virtual-walk-as-a-couple",
      "title": "Take a virtual walk together",
      "steps": "Adult partners, pick two walking videos neither has seen, by the same creator on different streets in a city you both like. At home, watch the first five minutes of one together at normal speed. After the second viewing, take a minute each to say where you’d stop and why."
    },
    "arms": [
      {
        "slug": "replay-the-first-street",
        "title": "Replay the same street",
        "steps": "For your second viewing, replay those five minutes together at normal speed.",
        "result": "Knowing what comes next may free you to spot a funny detail or a café your partner would love.",
        "prior": null
      },
      {
        "slug": "explore-a-second-street",
        "title": "Explore a different street",
        "steps": "For your second viewing, watch the first five minutes of the other tour together at normal speed.",
        "result": "An unexpected sight may give you a shared surprise and something new to talk about.",
        "prior": null
      }
    ],
    "source": {
      "title": "Enjoy It Again: Repeat Experiences Are Less Repetitive Than People Think",
      "authors": "Ed O’Brien (2019)",
      "url": "https://pubmed.ncbi.nlm.nih.gov/30896242/",
      "locator": "Study 6, Phase I, Figure 7, pp. 533–534"
    },
    "context": "In a study of travel videos, 402 viewers reported similar enjoyment whether they replayed a tour or saw a new city. In another study, a new, exciting task improved couples’ relationship ratings more than a routine task did. Neither study tested this date or the 8-point cutoff."
  }
]
$catalog$::jsonb) entry;

do $publish$
declare goal jsonb; block jsonb; pid uuid;
begin
 for goal in select content from app_private.comparison_goals where slug='enjoy-a-short-date-at-home' loop
  for block in select value from jsonb_array_elements(jsonb_build_array(goal->'shared') || (goal->'arms')) loop
   insert into public.protocols(id,slug) values(gen_random_uuid(),block->>'slug') returning id into pid;
   insert into public.protocol_versions(protocol_id,version,title,summary,overview,steps,cautions,reference_links,published_at)
   values(pid,1,block->>'title',block->>'steps',goal->>'question',
    jsonb_build_array(jsonb_build_object('position',1,'title',block->>'title','description',block->>'steps')),
    jsonb_build_array(goal->>'context'),jsonb_build_array(jsonb_build_object('label',goal->'source'->>'title','url',goal->'source'->>'url'),
    jsonb_build_object('label','Aron et al. (2000), Study 3, shared activities and relationship quality','url','https://pubmed.ncbi.nlm.nih.gov/10707334/')),now());
  end loop;
 end loop;
end $publish$;
commit;
