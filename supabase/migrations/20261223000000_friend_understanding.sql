begin;
-- Penny Proto comparison for Detroit date 2026-12-23.
insert into app_private.comparison_goals(slug,content)
select entry->>'slug',entry from jsonb_array_elements($catalog$
[
  {
    "slug": "help-a-friend-feel-understood",
    "title": "Help a friend feel understood today",
    "category": "relationships",
    "question": "After a friend shares a problem, which reply helps them feel understood? Sum up their concern or offer a next step?",
    "measure": "Right after your reply, ask once, “How understood did you feel, from 0 (not at all) to 10 (completely)?” Ask for a whole number. Report only Met for 8 to 10 or Missed for 0 to 7. Leave blank if you skip the chat or get no clear rating. Keep the conversation private.",
    "deadline": "Right after your one-sentence reply today",
    "days": 0,
    "shared": {
      "slug": "listen-for-four-minutes",
      "title": "Listen for four minutes",
      "steps": "Meet privately in person today with a friend. You must both be adults. Check that your friend welcomes either reply and agrees to give a rating. Listen without interrupting as they describe a small everyday problem for four minutes. Then reply in one warm sentence."
    },
    "arms": [
      {
        "slug": "sum-up-their-main-concern",
        "title": "Sum up their main concern",
        "steps": "In your own words, say what seems to matter most to your friend. Leave out advice. For example, “It sounds like the last-minute changes make it hard to plan your day.”",
        "result": "Hearing their concern in your words may show your friend you caught what matters to them.",
        "prior": null
      },
      {
        "slug": "suggest-one-practical-step",
        "title": "Suggest one practical next step",
        "steps": "Offer one specific idea that fits what your friend told you. Skip the recap. For example, “You could ask the team to confirm any schedule changes by noon.”",
        "result": "A suggestion that fits their situation may show your friend you understand the problem well enough to help.",
        "prior": null
      }
    ],
    "source": {
      "title": "The Relative Effectiveness of Active Listening in Initial Interactions",
      "authors": "Weger, Castle Bell, Minei and Robinson (2014)",
      "url": "https://fellow.app/wp-content/uploads/2022/01/The-Relative-Effectiveness-of-Active-Listening-in-Initial-Interactions-1.pdf",
      "locator": "Tables 1 and 3, response examples and perceived understanding"
    },
    "context": "In a study of 115 students meeting for the first time, active listening beat advice on feeling understood. Listeners could also ask questions. A separate study of 180 students found no clear advantage for a recap over a simple acknowledgment. Neither tested these single replies between friends or the 8-point cutoff."
  }
]
$catalog$::jsonb) entry;

do $publish$
declare goal jsonb; block jsonb; pid uuid;
begin
 for goal in select content from app_private.comparison_goals where slug='help-a-friend-feel-understood' loop
  for block in select value from jsonb_array_elements(jsonb_build_array(goal->'shared') || (goal->'arms')) loop
   insert into public.protocols(id,slug) values(gen_random_uuid(),block->>'slug') returning id into pid;
   insert into public.protocol_versions(protocol_id,version,title,summary,overview,steps,cautions,reference_links,published_at)
   values(pid,1,block->>'title',block->>'steps',goal->>'question',
    jsonb_build_array(jsonb_build_object('position',1,'title',block->>'title','description',block->>'steps')),
    jsonb_build_array(goal->>'context'),jsonb_build_array(jsonb_build_object('label',goal->'source'->>'title','url',goal->'source'->>'url'),
    jsonb_build_object('label','Weger et al. (2010), peer interviews, abstract','url','https://eric.ed.gov/?id=EJ910765')),now());
  end loop;
 end loop;
end $publish$;
commit;
