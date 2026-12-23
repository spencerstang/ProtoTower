begin;
-- Penny Proto comparison for Detroit date 2026-12-22.
insert into app_private.comparison_goals(slug,content)
select entry->>'slug',entry from jsonb_array_elements($catalog$
[
  {
    "slug": "wait-a-day-before-an-impulse-buy",
    "title": "Wait 24 hours before an impulse buy",
    "category": "money",
    "question": "When you’re tempted to buy something online, is it better to weigh the purchase or take your mind off it?",
    "measure": "After 24 hours, check whether you ordered or bought the item from any seller during that window. Record Met for no purchase or Missed for any purchase, even if you later canceled or returned it. Leave blank if you can’t tell or miss the check.",
    "deadline": "24 hours after starting the pause",
    "days": 1,
    "shared": {
      "slug": "pause-online-shopping-for-three-minutes",
      "title": "Take a three-minute shopping break",
      "steps": "Adults, start with one unplanned, nonessential item you’re about to buy online. Note the item and time privately. Close the store and start a three-minute timer. Use a blank note for your chosen list. When time is up, decide freely whether to buy."
    },
    "arms": [
      {
        "slug": "weigh-reasons-to-buy-or-wait",
        "title": "List reasons to buy or wait",
        "steps": "For the full three minutes, alternate between one reason to buy the item and one reason to wait. Keep adding specific reasons.",
        "result": "Weighing both sides may reveal a cost or drawback that the sales pitch left out.",
        "prior": null
      },
      {
        "slug": "list-places-from-a-to-z",
        "title": "List places from A to Z",
        "steps": "For the full three minutes, list towns or cities in alphabetical order. Skip letters if stuck. Start again with new places if you reach Z.",
        "result": "An unrelated task may give the urge time to fade without keeping the item in mind.",
        "prior": null
      }
    ],
    "source": {
      "title": "Impulse Buying: Designing for Self-Control with E-commerce",
      "authors": "Carol Moser (2020)",
      "url": "https://deepblue.lib.umich.edu/bitstream/handle/2027.42/155212/moserc_1.pdf",
      "locator": "Study 5, pp. 107–108 and 118"
    },
    "context": "Moser found no clear difference in the urge to buy between weighing reasons and doing a counting task. Han and colleagues (2021) found a larger drop with more detailed reflection. Both compared the strategies directly. Neither tested this alphabet exercise or whether shoppers skipped the purchase for 24 hours."
  }
]
$catalog$::jsonb) entry;

do $publish$
declare goal jsonb; block jsonb; pid uuid;
begin
 for goal in select content from app_private.comparison_goals where slug='wait-a-day-before-an-impulse-buy' loop
  for block in select value from jsonb_array_elements(jsonb_build_array(goal->'shared') || (goal->'arms')) loop
   insert into public.protocols(id,slug) values(gen_random_uuid(),block->>'slug') returning id into pid;
   insert into public.protocol_versions(protocol_id,version,title,summary,overview,steps,cautions,reference_links,published_at)
   values(pid,1,block->>'title',block->>'steps',goal->>'question',
    jsonb_build_array(jsonb_build_object('position',1,'title',block->>'title','description',block->>'steps')),
    jsonb_build_array(goal->>'context'),jsonb_build_array(jsonb_build_object('label',goal->'source'->>'title','url',goal->'source'->>'url'),
    jsonb_build_object('label','Han et al. (2021), Table 3, reflection and distraction','url','https://www.bckwon.com/pdf/purchase.pdf')),now());
  end loop;
 end loop;
end $publish$;
commit;
