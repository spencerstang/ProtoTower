begin;
-- Penny Proto comparison for Detroit date 2026-12-16.
insert into app_private.comparison_goals(slug,content)
select entry->>'slug',entry from jsonb_array_elements($catalog$
[
  {
    "slug": "stay-within-your-grocery-budget",
    "title": "Keep today’s online grocery cart within budget",
    "category": "money",
    "question": "Before you shop, is it more useful to list what you need or predict what you’ll spend?",
    "measure": "Compare the first full cart’s item subtotal in US dollars after discounts, before taxes, tips and fees, with your original limit. Record only Met if it’s at or below the limit or Missed if it’s over. Leave blank if you didn’t finish or missed the check.",
    "deadline": "Today, before trimming the cart",
    "days": 0,
    "shared": {
      "slug": "set-one-grocery-cart-limit",
      "title": "Set a limit before you shop",
      "steps": "For adults planning groceries online today, start with an empty cart at your usual store. Write down a realistic dollar limit for the food you need before choosing a plan. Keep it fixed. Take two minutes for your plan, then fill the cart as usual. Check once when all needs are covered. No purchase required."
    },
    "arms": [
      {
        "slug": "list-the-groceries-you-need",
        "title": "Write an itemized list",
        "steps": "Write down the foods and quantities you need. Skip prices and a total estimate. Keep the list beside your limit as you shop.",
        "result": "One possibility is that a list makes it easier to spot tempting extras before they reach the cart.",
        "prior": null
      },
      {
        "slug": "predict-the-grocery-total",
        "title": "Predict one dollar total",
        "steps": "Think through what you need and write down one expected subtotal, even if it differs from your limit. Skip the item list. Keep the estimate beside your limit as you shop.",
        "result": "One possibility is that a forecast flags a tight budget early, giving you time to choose less expensive options.",
        "prior": null
      }
    ],
    "source": {
      "title": "Shopping less with shopping lists",
      "authors": "Mariya Davydenko and Johanna Peetz (2020)",
      "url": "https://doi.org/10.1002/cb.1812",
      "locator": "Study 2, virtual grocery shopping task"
    },
    "context": "Study 2 directly compared these planning methods on a virtual grocery trip. List makers chose fewer items than the control group. Shoppers who predicted one total did not clearly differ from controls. Fewer items can still cost more. Whether either plan helps more people meet a preset dollar limit is an open question."
  }
]
$catalog$::jsonb) entry;

do $publish$
declare goal jsonb; block jsonb; pid uuid;
begin
 for goal in select content from app_private.comparison_goals where slug='stay-within-your-grocery-budget' loop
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
