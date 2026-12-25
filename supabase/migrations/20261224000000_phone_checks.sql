begin;
-- Penny Proto comparison for Detroit date 2026-12-24.
insert into app_private.comparison_goals(slug,content)
select entry->>'slug',entry from jsonb_array_elements($catalog$
[
  {
    "slug": "work-thirty-minutes-without-checking-your-phone",
    "title": "Work for 30 minutes without checking your phone",
    "category": "skills",
    "question": "When app sounds are off, does a buzz tempt you to check your phone or reassure you that you won’t miss a message?",
    "measure": "At 30 minutes, count deliberate phone checks. Looking at the screen even for the time counts, as does using the phone. Report only Met for zero checks or Missed for one or more. Leave blank if the session was cut short or you’re unsure. Restore your settings.",
    "deadline": "At the end of today’s 30-minute session",
    "days": 0,
    "shared": {
      "slug": "set-up-one-desk-work-session",
      "title": "Set up one 30-minute work session",
      "steps": "Adults, choose a desk task that needs no phone and a time when app messages can wait. Keep calls and urgent alerts on. Mute routine app sounds but allow notifications. Set vibration as shown below. Put the phone face down within reach. Work for 30 minutes with a separate timer."
    },
    "arms": [
      {
        "slug": "silence-routine-app-vibrations",
        "title": "Turn app vibration off",
        "steps": "Before starting the timer, turn vibration off for routine app alerts. Keep all other settings the same.",
        "result": "Without a buzz to interrupt you, it may be easier to stay with your task and leave the phone alone.",
        "prior": null
      },
      {
        "slug": "allow-routine-app-vibrations",
        "title": "Turn app vibration on",
        "steps": "Before starting the timer, turn vibration on for routine app alerts. Keep all other settings the same.",
        "result": "Knowing the phone will buzz if a message arrives may make you less likely to check just in case.",
        "prior": null
      }
    ],
    "source": {
      "title": "Sound of silence: Does Muting Notifications Reduce Phone Use?",
      "authors": "Mengqi Liao and S. Shyam Sundar (2022)",
      "url": "https://doi.org/10.1016/j.chb.2022.107338",
      "locator": "Abstract and highlights, article 107338"
    },
    "context": "Among 138 iPhone users, people who chose silent mode checked more often than those using vibration. That comparison cannot tell us why. In a separate trial of 205 people, disabling notifications for a week had no clear effect on checking. Neither study tested these 30-minute sessions."
  }
]
$catalog$::jsonb) entry;

do $publish$
declare goal jsonb; block jsonb; pid uuid;
begin
 for goal in select content from app_private.comparison_goals where slug='work-thirty-minutes-without-checking-your-phone' loop
  for block in select value from jsonb_array_elements(jsonb_build_array(goal->'shared') || (goal->'arms')) loop
   insert into public.protocols(id,slug) values(gen_random_uuid(),block->>'slug') returning id into pid;
   insert into public.protocol_versions(protocol_id,version,title,summary,overview,steps,cautions,reference_links,published_at)
   values(pid,1,block->>'title',block->>'steps',goal->>'question',
    jsonb_build_array(jsonb_build_object('position',1,'title',block->>'title','description',block->>'steps')),
    jsonb_build_array(goal->>'context'),jsonb_build_array(jsonb_build_object('label',goal->'source'->>'title','url',goal->'source'->>'url'),
    jsonb_build_object('label','Dekker et al., Beyond the Buzz, abstract','url','https://doi.org/10.1080/15213269.2024.2334025')),now());
  end loop;
 end loop;
end $publish$;
commit;
