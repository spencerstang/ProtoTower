begin;
-- Penny Proto comparison for Detroit date 2026-12-25.
insert into app_private.comparison_goals(slug,content)
select entry->>'slug',entry from jsonb_array_elements($catalog$
[
  {
    "slug": "find-a-monthly-subscription-you-missed",
    "title": "Find a monthly subscription you missed",
    "category": "money",
    "question": "Which makes a missed subscription easier to spot on a card statement, matching names or matching prices?",
    "measure": "When the 15 minutes end, count paid subscriptions missing from your list that you confirmed still renew monthly on that card. Report only Met for at least one or Missed for zero. Leave blank if you skipped the review, stopped early or can’t tell. Keep your records private.",
    "deadline": "At the end of today’s 15-minute review",
    "days": 0,
    "shared": {
      "slug": "review-one-card-for-monthly-charges",
      "title": "Review one card for monthly charges",
      "steps": "Adults, pick a card you use for subscriptions. Before looking, list every monthly plan you recall on it. Open 90 days of sortable charges privately. Take 15 minutes to scan for monthly repeats and confirm active renewals on the provider’s billing page. No cancellation needed."
    },
    "arms": [
      {
        "slug": "sort-card-charges-by-merchant",
        "title": "Sort by merchant name",
        "steps": "Sort the charges by merchant name from A to Z. Read down the list in that order. Check dates about a month apart and verify any likely match.",
        "result": "Putting the same seller’s charges together may reveal a plan even if its price changed.",
        "prior": null
      },
      {
        "slug": "sort-card-charges-by-amount",
        "title": "Sort by charge amount",
        "steps": "Sort the charges by amount from smallest to largest. Read down the list in that order. Check dates about a month apart and verify any likely match.",
        "result": "Putting equal prices together may reveal a plan even if the seller’s name looks different each month.",
        "prior": null
      }
    ],
    "source": {
      "title": "Crowdsourcing as a tool for creating effective nudges: An example for financial oversubscription",
      "authors": "Anna Paley and Niels van de Ven (2023)",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10622905/",
      "locator": "Figure 2, studies 1a and 2a"
    },
    "context": "Dutch and US survey participants listed more subscriptions by category than they first estimated. A separate study of ten services found more cancellations when cards were replaced. Neither study compared these sorting methods or measured success in 15 minutes."
  }
]
$catalog$::jsonb) entry;

do $publish$
declare goal jsonb; block jsonb; pid uuid;
begin
 for goal in select content from app_private.comparison_goals where slug='find-a-monthly-subscription-you-missed' loop
  for block in select value from jsonb_array_elements(jsonb_build_array(goal->'shared') || (goal->'arms')) loop
   insert into public.protocols(id,slug) values(gen_random_uuid(),block->>'slug') returning id into pid;
   insert into public.protocol_versions(protocol_id,version,title,summary,overview,steps,cautions,reference_links,published_at)
   values(pid,1,block->>'title',block->>'steps',goal->>'question',
    jsonb_build_array(jsonb_build_object('position',1,'title',block->>'title','description',block->>'steps')),
    jsonb_build_array(goal->>'context'),jsonb_build_array(jsonb_build_object('label',goal->'source'->>'title','url',goal->'source'->>'url'),
    jsonb_build_object('label','Einav, Klopack and Mahoney, Selling Subscriptions, abstract and section I.A','url','https://fass.nus.edu.sg/ecs/wp-content/uploads/sites/4/2025/03/Selling-Subscriptions-Professor-Liran-Einav.pdf')),now());
  end loop;
 end loop;
end $publish$;
commit;
