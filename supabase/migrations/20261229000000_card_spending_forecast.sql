begin;
-- Penny Proto comparison for Detroit date 2026-12-29.
insert into app_private.comparison_goals(slug,content)
select entry->>'slug',entry from jsonb_array_elements($catalog$
[
  {
    "slug": "predict-a-week-of-card-spending",
    "title": "Predict a week of card spending within $25",
    "category": "money",
    "question": "Will you get closer by thinking about what usually happens or what might be different this week?",
    "measure": "After day 7, total card purchases by posting date for those seven days. Exclude refunds, fees, cash and pending items. Find the gap from your forecast in dollars and cents, high or low. Report only Met for $25 or less or Missed for more. Leave blank if unsure or missing a total.",
    "deadline": "After seven full days starting tomorrow",
    "days": 7,
    "shared": {
      "slug": "make-a-seven-day-card-forecast",
      "title": "Make one forecast for one card",
      "steps": "Adults, pick a personal debit card you use most days. Today, try the two-minute prompt. Privately write one US dollar estimate for all purchases that will post on it over the next seven calendar days, starting tomorrow. Keep the estimate fixed. Spend as usual."
    },
    "arms": [
      {
        "slug": "forecast-from-a-typical-week",
        "title": "Think about what will stay the same",
        "steps": "Take two minutes to list three reasons why spending on this card might be like a typical week. Then make your forecast.",
        "result": "Regular costs may give you a steady starting point and help you avoid counting unlikely purchases.",
        "prior": null
      },
      {
        "slug": "forecast-from-weekly-exceptions",
        "title": "Think about what might change",
        "steps": "Take two minutes to list three reasons why spending on this card might differ from a typical week. Then make your forecast.",
        "result": "Thinking about changes may bring a one-time bill or a skipped trip to mind before you settle on a number.",
        "prior": null
      }
    ],
    "source": {
      "title": "Understanding and Neutralizing the Expense Prediction Bias: The Role of Accessibility, Typicality, and Skewness",
      "authors": "Ray Charles Howard, David J. Hardisty, Abigail B. Sussman and Marcel F. Lukas (2022)",
      "url": "https://doi.org/10.1177/00222437211068025",
      "locator": "Study 2, Method and Results, predicted versus recalled expenses"
    },
    "context": "In a study of 1,048 people, those asked about differences predicted higher spending than those asked about similarities. Researchers compared forecasts with last week’s recalled costs. Other studies found people often guessed low. Neither tested this $25 target."
  }
]
$catalog$::jsonb) entry;

do $publish$
declare goal jsonb; block jsonb; pid uuid;
begin
 for goal in select content from app_private.comparison_goals where slug='predict-a-week-of-card-spending' loop
  for block in select value from jsonb_array_elements(jsonb_build_array(goal->'shared') || (goal->'arms')) loop
   insert into public.protocols(id,slug) values(gen_random_uuid(),block->>'slug') returning id into pid;
   insert into public.protocol_versions(protocol_id,version,title,summary,overview,steps,cautions,reference_links,published_at)
   values(pid,1,block->>'title',block->>'steps',goal->>'question',
    jsonb_build_array(jsonb_build_object('position',1,'title',block->>'title','description',block->>'steps')),
    jsonb_build_array(goal->>'context'),jsonb_build_array(jsonb_build_object('label',goal->'source'->>'title','url',goal->'source'->>'url'),
    jsonb_build_object('label','Peetz and Buehler (2009), Is There a Budget Fallacy? Studies 1–4','url','https://pubmed.ncbi.nlm.nih.gov/19713568/')),now());
  end loop;
 end loop;
end $publish$;
commit;
