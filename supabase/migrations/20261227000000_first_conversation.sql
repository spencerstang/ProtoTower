begin;
-- Penny Proto comparison for Detroit date 2026-12-27.
insert into app_private.comparison_goals(slug,content)
select entry->>'slug',entry from jsonb_array_elements($catalog$
[
  {
    "slug": "meet-someone-you-would-talk-to-again",
    "title": "Meet someone you’d like to talk to again",
    "category": "relationships",
    "question": "In a first conversation, is it easier to connect by asking about the details of a hobby or what it means to the person?",
    "measure": "Right after the chat, privately rate how much you want to talk to this person again, from 0 (not at all) to 10 (very much). Use whole points. Report only Met for 8 to 10 or Missed for 0 to 7. Leave blank if you stop early, skip the chat or miss the rating.",
    "deadline": "Immediately after today’s 10-minute conversation",
    "days": 0,
    "shared": {
      "slug": "take-turns-sharing-a-favorite-activity",
      "title": "Take turns sharing a favorite activity",
      "steps": "At a social event, find another adult you just met who welcomes either question. Chat in person for 10 minutes. Take five minutes each. Ask what they enjoy doing in their free time, then ask the chosen follow-up and listen. Switch roles. Either person can stop."
    },
    "arms": [
      {
        "slug": "ask-about-activity-details",
        "title": "Ask what the activity involves",
        "steps": "When it’s your turn to listen, follow up by asking “What does a typical day doing that look like?”",
        "result": "A concrete story may put you at ease and reveal something you’d enjoy doing together.",
        "prior": null
      },
      {
        "slug": "ask-about-personal-meaning",
        "title": "Ask why the activity matters",
        "steps": "When it’s your turn to listen, follow up by asking “What makes that activity meaningful to you?”",
        "result": "Hearing what matters to someone may reveal a shared value even if your hobbies differ.",
        "prior": null
      }
    ],
    "source": {
      "title": "Overly Shallow? Miscalibrated Expectations Create a Barrier to Deeper Conversation",
      "authors": "Michael Kardas, Amit Kumar and Nicholas Epley",
      "url": "https://www.apa.org/pubs/journals/releases/psp-pspa0000281.pdf",
      "locator": "Experiment 6b, friendship interest and connectedness"
    },
    "context": "In one study, 120 people reported more interest in friendship after deeper talks than after small talk. Another study found greater closeness after 45 minutes of increasingly personal questions. Both compared conversation styles. Neither tested these two hobby questions or the 8-point target."
  }
]
$catalog$::jsonb) entry;

do $publish$
declare goal jsonb; block jsonb; pid uuid;
begin
 for goal in select content from app_private.comparison_goals where slug='meet-someone-you-would-talk-to-again' loop
  for block in select value from jsonb_array_elements(jsonb_build_array(goal->'shared') || (goal->'arms')) loop
   insert into public.protocols(id,slug) values(gen_random_uuid(),block->>'slug') returning id into pid;
   insert into public.protocol_versions(protocol_id,version,title,summary,overview,steps,cautions,reference_links,published_at)
   values(pid,1,block->>'title',block->>'steps',goal->>'question',
    jsonb_build_array(jsonb_build_object('position',1,'title',block->>'title','description',block->>'steps')),
    jsonb_build_array(goal->>'context'),jsonb_build_array(jsonb_build_object('label',goal->'source'->>'title','url',goal->'source'->>'url'),
    jsonb_build_object('label','Aron et al. (1997), Study 1, interpersonal closeness','url','https://doi.org/10.1177/0146167297234003')),now());
  end loop;
 end loop;
end $publish$;
commit;
