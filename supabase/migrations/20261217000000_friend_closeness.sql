begin;
-- Penny Proto comparison for Detroit date 2026-12-17.
insert into app_private.comparison_goals(slug,content)
select entry->>'slug',entry from jsonb_array_elements($catalog$
[
  {
    "slug": "feel-closer-to-a-friend",
    "title": "Feel closer to a friend in five minutes",
    "category": "relationships",
    "question": "When you both have five minutes, does a voice call or a live text chat help you feel closer?",
    "measure": "Just before and immediately after the chat, privately rate how close you feel to this friend from 0 (not at all) to 10 (as close as possible) in whole points. Report only Met for a rise of at least 1 point or Missed for no rise. If you start at 10, miss a rating or skip the chat, leave it blank.",
    "deadline": "Immediately after today’s five-minute chat",
    "days": 0,
    "shared": {
      "slug": "share-one-good-moment-each",
      "title": "Share one good moment each",
      "steps": "Choose a close adult friend who, like you, is comfortable with either format. Agree on five minutes today. Rate your closeness before starting. Take turns sharing one good moment from this week and asking one follow-up question each. Rate again when the timer ends."
    },
    "arms": [
      {
        "slug": "catch-up-by-voice-only",
        "title": "Talk by voice",
        "steps": "Use a private audio call for the full five minutes. Keep cameras off and the text window closed.",
        "result": "Prediction: hearing a laugh or a change of tone may make your friend’s enthusiasm easier to feel.",
        "prior": null
      },
      {
        "slug": "catch-up-by-live-text",
        "title": "Text in real time",
        "steps": "Use a private text chat for the full five minutes. Both stay online and type back and forth without audio or video.",
        "result": "Prediction: a moment to choose your words may help you share a detail you would leave out on a call.",
        "prior": null
      }
    ],
    "source": {
      "title": "The effects of text, audio, video, and in-person communication on bonding between friends",
      "authors": "Lauren E. Sherman, Minas Michikyan and Patricia M. Greenfield (2013)",
      "url": "https://cyberpsychology.eu/article/download/4285/33249",
      "locator": "Table 1 and corrected self-report results, May 2017"
    },
    "context": "In five-minute chats, 29 pairs of young women who were close friends tried both formats. Audio produced more observable signs of bonding, but the corrected analysis found no statistically clear difference in how bonded friends said they felt. The study used different prompts and did not test this one-point goal."
  }
]
$catalog$::jsonb) entry;

do $publish$
declare goal jsonb; block jsonb; pid uuid;
begin
 for goal in select content from app_private.comparison_goals where slug='feel-closer-to-a-friend' loop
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
