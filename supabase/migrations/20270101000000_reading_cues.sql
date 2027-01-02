begin;
-- Penny Proto comparison for Detroit date 2027-01-01.
insert into app_private.comparison_goals(slug,content)
select entry->>'slug',entry from jsonb_array_elements($catalog$
[
  {
    "slug": "read-on-five-days-this-week",
    "title": "Read for 10 minutes on five of the next seven days",
    "category": "skills",
    "question": "What helps you open a book more often, a set time or a routine you already follow?",
    "measure": "Each night mark Yes if you read for at least 10 minutes in one sitting within your window, even if you started late. Otherwise mark No. Count each day once. After day 7, report Met for 5 to 7 days or Missed for 0 to 4. Leave blank if any day is unknown.",
    "deadline": "After the seventh evening",
    "days": 7,
    "shared": {
      "slug": "plan-seven-evenings-of-reading",
      "title": "Set aside 10 minutes to read",
      "steps": "Adults, choose one book with enough left for the week and one seat at home. For seven evenings starting tomorrow, use the same two-hour window when either plan fits. Write your plan once. Skip start alerts. Read for 10 minutes in one sitting. Use a timer to mark the end."
    },
    "arms": [
      {
        "slug": "read-at-a-fixed-time",
        "title": "Start at a set time",
        "steps": "Choose a clock time in your window. Fill in “When it’s ___, I’ll start reading.” Start at that time each evening.",
        "result": "A clear time may protect space for reading before other plans fill the evening.",
        "prior": null
      },
      {
        "slug": "read-after-a-daily-routine",
        "title": "Start after a daily routine",
        "steps": "Choose a daily routine that ends in your window. Fill in “When I finish ___, I’ll start reading.” Start right after it each evening.",
        "result": "Finishing something familiar may remind you to read even when your evening runs late.",
        "prior": null
      }
    ],
    "source": {
      "title": "Habit formation following routine-based versus time-based cue planning: A randomized controlled trial",
      "authors": "Jan Keller, Dominika Kwasnicka, Patrick Klaiber, Lena Sichert, Phillippa Lally and Lena Fleig (2021)",
      "url": "https://pubmed.ncbi.nlm.nih.gov/33405284/",
      "locator": "Results, group-level plan enactment over 84 days, Table 1"
    },
    "context": "A nutrition trial assigned 192 adults to a routine or a set time. Researchers found no clear difference in follow-through. In two memory experiments, which cue worked better depended on the task. Neither study tested this reading goal."
  }
]
$catalog$::jsonb) entry;

do $publish$
declare goal jsonb; block jsonb; pid uuid;
begin
 for goal in select content from app_private.comparison_goals where slug='read-on-five-days-this-week' loop
  for block in select value from jsonb_array_elements(jsonb_build_array(goal->'shared') || (goal->'arms')) loop
   insert into public.protocols(id,slug) values(gen_random_uuid(),block->>'slug') returning id into pid;
   insert into public.protocol_versions(protocol_id,version,title,summary,overview,steps,cautions,reference_links,published_at)
   values(pid,1,block->>'title',block->>'steps',goal->>'question',
    jsonb_build_array(jsonb_build_object('position',1,'title',block->>'title','description',block->>'steps')),
    jsonb_build_array(goal->>'context'),jsonb_build_array(jsonb_build_object('label',goal->'source'->>'title','url',goal->'source'->>'url'),
    jsonb_build_object('label','Loft et al. (2026), Experiments 1 and 2, remembering household tasks','url','https://doi.org/10.1007/s00426-026-02338-x')),now());
  end loop;
 end loop;
end $publish$;
commit;
