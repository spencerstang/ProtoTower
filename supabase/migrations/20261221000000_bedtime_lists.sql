begin;
-- Penny Proto comparison for Detroit date 2026-12-21.
insert into app_private.comparison_goals(slug,content)
select entry->>'slug',entry from jsonb_array_elements($catalog$
[
  {
    "slug": "fall-asleep-within-twenty-minutes",
    "title": "Fall asleep within 20 minutes tonight",
    "category": "health",
    "question": "At bedtime, does it help more to get tomorrow’s tasks on paper or to look back at what you finished?",
    "measure": "Tomorrow morning, estimate the minutes from when you first tried to sleep until you fell asleep. Report only Met for 20 minutes or less. Choose Missed for more than 20. Leave blank if you skipped the check or can’t estimate. No baseline needed.",
    "deadline": "Tomorrow morning when you wake up",
    "days": 1,
    "shared": {
      "slug": "write-for-five-minutes-at-bedtime",
      "title": "Write for five minutes before lights out",
      "steps": "At your usual bedtime tonight, use a pencil and paper to list specific tasks for five minutes, one per line. Put the list away, turn out the light and try to sleep. Keep the rest of your routine unchanged. No need to watch the clock."
    },
    "arms": [
      {
        "slug": "list-tasks-still-to-do",
        "title": "List tasks still to do",
        "steps": "Write only tasks you need to do over the next few days, such as returning a library book.",
        "result": "Writing down what’s next may let you stop rehearsing it in your head.",
        "prior": null
      },
      {
        "slug": "list-tasks-already-done",
        "title": "List tasks already done",
        "steps": "Write only tasks you finished over the past few days, such as returning a library book.",
        "result": "Reviewing finished tasks may help you end the day without starting another round of planning.",
        "prior": null
      }
    ],
    "source": {
      "title": "The Effects of Bedtime Writing on Difficulty Falling Asleep",
      "authors": "Michael K. Scullin and colleagues (2018)",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC5758411/",
      "locator": "Procedure and Table 1, sleep onset latency"
    },
    "context": "In a randomized lab study of 57 healthy adults aged 18–30, the to-do group took 15.8 minutes on average to fall asleep and the completed-list group took 25.1. The researchers used sleep monitors. These averages can’t tell us how often either group met a 20-minute goal at home. This one-night activity is for adults curious about their bedtime routine."
  }
]
$catalog$::jsonb) entry;

do $publish$
declare goal jsonb; block jsonb; pid uuid;
begin
 for goal in select content from app_private.comparison_goals where slug='fall-asleep-within-twenty-minutes' loop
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
