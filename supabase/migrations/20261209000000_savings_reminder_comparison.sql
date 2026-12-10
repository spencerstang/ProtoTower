-- Penny Proto comparison for Detroit date 2026-12-09.
begin;
insert into app_private.comparison_goals(slug,content)
select entry->>'slug',entry from jsonb_array_elements($catalog$
[
  {
    "slug": "save-ten-dollars-this-week",
    "title": "Set aside $10 for a future expense this week",
    "category": "money",
    "question": "Does a reminder work better when it names what you’re saving for?",
    "measure": "At the end of day 7, check the envelope once. Record whether it contains at least $10 in new savings (yes or no). It starts empty. Leave the result blank if you did not check.",
    "deadline": "At the end of day 7",
    "days": 7,
    "shared": {
      "slug": "start-an-empty-savings-envelope",
      "title": "Start with an empty envelope",
      "steps": "Try this if you use US dollars and can spare $10 after essentials. Pick one future expense and an empty envelope. Set one phone reminder for noon on day 3. During the week, put spare cash toward that expense in the envelope. Count only money you newly set aside from spending money."
    },
    "arms": [
      {
        "slug": "name-the-expense-in-the-reminder",
        "title": "Name the expense in your reminder",
        "steps": "Use this reminder text, filling in your expense: “Put $10 in the envelope for [expense].”",
        "result": "Prediction: naming the expense could bring its benefit to mind when it is time to save.",
        "prior": null
      },
      {
        "slug": "keep-the-savings-reminder-general",
        "title": "Keep your reminder general",
        "steps": "Use this reminder text: “Put $10 in the envelope for later.”",
        "result": "Prediction: a simple cue to act could be enough when the amount and next step are already clear.",
        "prior": null
      }
    ],
    "source": {
      "title": "Getting to the Top of Mind: How Reminders Increase Saving",
      "authors": "Dean Karlan, Margaret McConnell, Sendhil Mullainathan and Jonathan Zinman (working paper, 2010)",
      "url": "https://www.netspar.nl/wp-content/uploads/022_karlan.pdf",
      "locator": "Peru field experiment, Table 4, Panel A"
    },
    "context": "Peruvian bank clients were randomly assigned mailed reminders. Naming the expense increased the amount saved relative to general wording. The researchers found no clear difference between the two reminders in how often clients reached their savings target. They did not test this seven-day envelope goal or a self-set phone reminder."
  }
]
$catalog$::jsonb) entry;

do $publish$
declare goal jsonb; block jsonb; pid uuid;
begin
 for goal in select content from app_private.comparison_goals where slug='save-ten-dollars-this-week' loop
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
