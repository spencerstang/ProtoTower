begin;
-- Penny Proto comparison for Detroit date 2026-12-11.
insert into app_private.comparison_goals(slug,content)
select entry->>'slug',entry from jsonb_array_elements($catalog$
[
  {
    "slug": "help-your-partner-feel-appreciated",
    "title": "Help your partner feel appreciated today",
    "category": "relationships",
    "question": "When you thank your partner, which lands better: naming what you admire about their action or explaining how it helped you?",
    "measure": "Immediately after the thank-you, ask once, “Did that thank-you make you feel appreciated?” Record only your partner’s answer. Yes meets the goal and no misses it. An unclear answer, a pass or a missed check stays blank.",
    "deadline": "Right after the thank-you today",
    "days": 0,
    "shared": {
      "slug": "thank-your-partner-for-one-specific-favor",
      "title": "Thank your partner for one specific favor",
      "steps": "Try this with a willing adult partner. In private today, name one recent thing they did that you genuinely appreciate: “Thank you for picking me up yesterday.” Finish with one honest sentence from your chosen plan."
    },
    "arms": [
      {
        "slug": "name-what-you-admired",
        "title": "Name what you admired",
        "steps": "Use your final sentence to say what you admired in their action. For example, “You were thoughtful to come out in the rain.”",
        "result": "Naming a quality your partner showed may help them feel seen.",
        "prior": null
      },
      {
        "slug": "name-how-it-helped-you",
        "title": "Name how it helped you",
        "steps": "Use your final sentence to say what their action made possible for you. For example, “I got home in time to have dinner with the kids.”",
        "result": "A concrete consequence may show your partner that their help made a real difference.",
        "prior": null
      }
    ],
    "source": {
      "title": "Putting the “You” in “Thank You”",
      "authors": "Sara B. Algoe, Laura E. Kurtz and Nicole M. Hilaire (2016)",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC4988174/",
      "locator": "Studies 1 and 2, Tables 2 and 3"
    },
    "context": "Across two observational samples, partners who heard more praise tended to feel more understood and cared for. Describing benefits showed no clear association with that rating. Couples chose their own words and could use both styles. The researchers did not assign these scripts or measure this yes/no goal. The two predictions are hypotheses."
  }
]
$catalog$::jsonb) entry;

do $publish$
declare goal jsonb; block jsonb; pid uuid;
begin
 for goal in select content from app_private.comparison_goals where slug='help-your-partner-feel-appreciated' loop
  for block in select value from jsonb_array_elements(jsonb_build_array(goal->'shared') || (goal->'arms')) loop
   insert into public.protocols(id,slug) values(gen_random_uuid(),block->>'slug') returning id into pid;
   insert into public.protocol_versions(protocol_id,version,title,summary,overview,steps,cautions,reference_links,published_at)
   values(pid,1,block->>'title',block->>'steps',goal->>'question',
    jsonb_build_array(jsonb_build_object('position',1,'title',block->>'title','description',block->>'steps')),
    jsonb_build_array(goal->>'context'),jsonb_build_array(jsonb_build_object('label',goal->'source'->>'title','url',goal->'source'->>'url')),now());
  end loop;
 end loop;
end $publish$;
commit;
