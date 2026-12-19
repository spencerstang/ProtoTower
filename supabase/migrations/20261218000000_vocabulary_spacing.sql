begin;
-- Penny Proto comparison for Detroit date 2026-12-18.
insert into app_private.comparison_goals(slug,content)
select entry->>'slug',entry from jsonb_array_elements($catalog$
[
  {
    "slug": "remember-new-words-in-a-week",
    "title": "Remember 15 new words in another language in a week",
    "category": "skills",
    "question": "With 30 minutes to study, will you remember more after three short sessions or one uninterrupted session?",
    "measure": "Seven days from today, shuffle the 20 cards. Without help, write the new word for each cue once. Check answers only at the end. Count exact spellings out of 20, including accents but ignoring case. Report only Met for 15–20 or Missed for 0–14. Leave blank if you skip or interrupt the test.",
    "deadline": "One week from today",
    "days": 7,
    "shared": {
      "slug": "practice-twenty-new-word-cards",
      "title": "Practice the same 20 words",
      "steps": "Adults, choose 20 useful flashcards you can’t answer from cues in your own language. Today, set a daily finish time and keep the deck fixed. Make three passes in order. Per card, try to recall the word for 20 seconds, then check for 10. Avoid extra practice until the test."
    },
    "arms": [
      {
        "slug": "spread-word-practice-over-three-days",
        "title": "Practice for 10 minutes on three days",
        "steps": "Do one 10-minute pass today, one tomorrow and one the day after. End each at your chosen time of day.",
        "result": "After a night away, you may have to work harder to recall each word. That effort could help it stick until next week.",
        "prior": null
      },
      {
        "slug": "group-word-practice-in-one-session",
        "title": "Practice for 30 minutes in one sitting",
        "steps": "Wait until two days from today. Do all three 10-minute passes back to back, ending at your chosen time of day.",
        "result": "Keeping the words fresh between attempts could help you correct mistakes before you repeat them.",
        "prior": null
      }
    ],
    "source": {
      "title": "Effects of Massed and Distributed Practice on the Learning and Retention of Second-Language Vocabulary",
      "authors": "Kristine C. Bloom and Thomas J. Shuell (1981)",
      "url": "https://pdf.retrievalpractice.org/spacing/Bloom_Shuell_1981.pdf",
      "locator": "Procedure and Table 1, pp. 246–247"
    },
    "context": "In a direct comparison, 52 high school students practiced 20 French words for 30 minutes. The groups scored similarly right away. On a later test, the three-day group averaged more correct answers. They used classroom exercises and took an immediate test. The study gives no odds of reaching 15 with these cards."
  }
]
$catalog$::jsonb) entry;

do $publish$
declare goal jsonb; block jsonb; pid uuid;
begin
 for goal in select content from app_private.comparison_goals where slug='remember-new-words-in-a-week' loop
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
