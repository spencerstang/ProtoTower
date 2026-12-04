begin;
-- Penny Proto's reviewed source records, distinct from every member account and rating.
insert into app_private.comparison_goals(slug,content)
select entry->>'slug',entry from jsonb_array_elements($catalog$
[
  {
    "slug": "lose-five-percent",
    "title": "Lose 5% of your starting weight in 12 weeks",
    "category": "health",
    "question": "With the same weekly coaching, does it help to have lunch and dinner portioned for you?",
    "measure": "Weigh yourself at the start and at week 12. The goal is a final weight at or below 95% of your starting weight. For example, 200 lb becomes 190 lb or less.",
    "deadline": "At week 12",
    "days": 84,
    "shared": {
      "slug": "weekly-meal-and-activity-coaching",
      "title": "Weekly meal and activity coaching",
      "steps": "Work with a weight-management counselor on a meal and activity plan that fits you. Track food, activity and weight. Check in each week for 12 weeks to review progress."
    },
    "arms": [
      {
        "slug": "preportioned-main-dishes",
        "title": "Use single-serving main dishes",
        "steps": "For lunch and dinner each day, use a single-serving prepared main dish. Add fruit, vegetables and other sides from your meal plan. Choose your own breakfast and snacks.",
        "result": "74% met the goal across the two prepared-meal groups combined. One group had regular choices and the other had higher-protein choices.",
        "prior": 0.74
      },
      {
        "slug": "self-portioned-meals",
        "title": "Choose and portion your own meals",
        "steps": "Choose all the food for lunch and dinner yourself. Use the serving sizes and food groups in your plan when shopping, cooking or ordering.",
        "result": "53% met the goal while choosing and portioning their own meals.",
        "prior": 0.53
      }
    ],
    "source": {
      "title": "Randomized clinical trial of portion-controlled prepackaged foods to promote weight loss",
      "authors": "Cheryl L. Rock and colleagues, 2016",
      "url": "https://doi.org/10.1002/oby.21481",
      "locator": "Methods and Results, three-month weight change"
    },
    "context": "The trial enrolled 183 adults with overweight or obesity. Researchers weighed 180 at week 12. Nestlé funded the trial and provided prepared meals for free. The other group received money toward food."
  },
  {
    "slug": "remember-new-names",
    "title": "Remember new names two days later",
    "category": "skills",
    "question": "When you see a face again, is it easier to recall the name after spaced practice or after making a mental picture?",
    "measure": "Penny’s suggested target is 5 of 10. Study 10 unfamiliar face-and-name pairs. Two days later, shuffle the photos and name at least 5 people without hints.",
    "deadline": "After 48 hours",
    "days": 2,
    "shared": {
      "slug": "learn-faces-with-name-cards",
      "title": "Meet the faces on photo cards",
      "steps": "Put one unfamiliar face and last name on each card. Ask a friend to keep the answer key. Look at each face with its name before starting your chosen practice."
    },
    "arms": [
      {
        "slug": "recall-names-at-longer-intervals",
        "title": "Recall names after longer gaps",
        "steps": "Look at a face, hide its name and try to say it. Check the answer. Try again after one other card, then after several, then near the end of the deck.",
        "result": "In the study, people remembered about 42% of names on average after 48 hours.",
        "prior": null
      },
      {
        "slug": "picture-a-name-clue",
        "title": "Picture a clue to the name",
        "steps": "Pick a feature of the face and a word that sounds like the name. Imagine them together. For someone named Baker who wears glasses, picture two tiny loaves balanced on the frames.",
        "result": "People remembered about 24% of names on average after 48 hours with this method.",
        "prior": null
      }
    ],
    "source": {
      "title": "Comparison of the efficacy of two name-learning techniques",
      "authors": "Jeffrey S. Neuschatz, Elizabeth L. Preston, Michael P. Toglia and Joseph S. Neuschatz, 2005",
      "url": "https://pubmed.ncbi.nlm.nih.gov/15822611/",
      "locator": "Experiment 2, the 48-hour face-to-name test"
    },
    "context": "The study used photos. Its scores describe how many names people recalled on average. The share of people who reached the suggested 5-of-10 target is unknown."
  },
  {
    "slug": "learn-to-ride-a-bike",
    "title": "Help a child ride a bike in two weeks",
    "category": "skills",
    "question": "Which first bike helps a beginner move to two wheels by lesson 10?",
    "measure": "By the last lesson, can the child start alone, ride a pedal bike at least 10 meters and brake to a stop without help or training wheels?",
    "deadline": "By lesson 10 in week two",
    "days": 14,
    "shared": {
      "slug": "four-pedal-bike-lessons",
      "title": "Finish with four pedal-bike lessons",
      "steps": "After the six starter lessons, use a regular pedal bike for four more. In a helmet and a traffic-free space with adult supervision, practice starting, riding and braking. Allow about 40 minutes per lesson, including setup."
    },
    "arms": [
      {
        "slug": "balance-bike-first",
        "title": "Start on a balance bike",
        "steps": "For the first six lessons, use a bike without pedals. Let the child push with their feet, lift their feet to glide and steer through wide turns. Then switch to the four pedal-bike lessons.",
        "result": "All 13 children in the balance-bike group rode independently by the end of the program.",
        "prior": 1
      },
      {
        "slug": "training-wheels-first",
        "title": "Start on training wheels",
        "steps": "For the first six lessons, use a pedal bike with training wheels attached. Practice pedaling, steering through wide turns and stopping. Then remove the training wheels for the four pedal-bike lessons.",
        "result": "9 of 12 children in the training-wheel group rode independently by the end of the program.",
        "prior": 0.75
      }
    ],
    "source": {
      "title": "Learning to cycle: a constraint-led intervention programme using different cycling task constraints",
      "authors": "Cristiana Mercê and colleagues, 2023",
      "url": "https://doi.org/10.1080/17408989.2023.2185599",
      "locator": "Methods and Table 2, independent cycling after 10 lessons"
    },
    "context": "A Portuguese school program followed 25 beginners, averaging six years old. Each teacher worked with just two or three children. A 13-for-13 result in this small class leaves room for different results at home."
  },
  {
    "slug": "reach-out-to-an-old-friend",
    "title": "Say hello to an old friend today",
    "category": "relationships",
    "question": "Does sending a few easy messages first make it easier to send the one you have been putting off?",
    "measure": "Did you send your old friend a message during this session?",
    "deadline": "At the end of this session",
    "days": 0,
    "shared": {
      "slug": "make-time-to-say-hello",
      "title": "Make time for one hello",
      "steps": "Pick someone you drifted away from who would welcome a hello. Have their contact details ready. After your three-minute warm-up, take two minutes to write and send a short note. A reply is optional."
    },
    "arms": [
      {
        "slug": "message-current-friends",
        "title": "Warm up by messaging friends",
        "steps": "For three minutes, send quick messages to people you already talk to. Then turn to the old friend you picked.",
        "result": "53% of the 101 people in this group said they sent the message to their old friend.",
        "prior": 0.53
      },
      {
        "slug": "browse-before-reaching-out",
        "title": "Warm up by browsing",
        "steps": "Spend the same three minutes browsing social feeds. Save your first message for the old friend you picked.",
        "result": "31% of the 93 people in this group said they sent the message to their old friend.",
        "prior": 0.31
      }
    ],
    "source": {
      "title": "People are surprisingly hesitant to reach out to old friends",
      "authors": "Lara B. Aknin and Gillian M. Sandstrom",
      "url": "https://doi.org/10.1038/s44271-024-00075-8",
      "locator": "Study 7, Procedure and Results (2024)"
    },
    "context": "Researchers randomly assigned 194 people to the two warm-ups. They counted sending a message. Whether the friendship later grew closer is a separate question."
  },
  {
    "slug": "skip-an-impulse-buy",
    "title": "Keep your cash at the candy counter",
    "category": "money",
    "question": "When the same dollar is in your pocket, does carrying a bill or coins change whether you spend it?",
    "measure": "Did you keep the whole dollar at this candy or gum offer?",
    "deadline": "Immediately after one offer",
    "days": 0,
    "shared": {
      "slug": "set-aside-a-snack-dollar",
      "title": "Set aside one snack dollar",
      "steps": "Use one dollar for a single choice between buying candy or gum and keeping the money. Try this where a dollar can actually buy something. Make your usual choice and record it right away."
    },
    "arms": [
      {
        "slug": "carry-a-dollar-bill",
        "title": "Carry one dollar bill",
        "steps": "Set aside a single one-dollar bill. Keep it whole until you face the choice.",
        "result": "34 of 46 students kept the full dollar. The other 12 bought candy or gum.",
        "prior": 0.7391304347826086
      },
      {
        "slug": "carry-four-quarters",
        "title": "Carry four quarters",
        "steps": "Set aside four quarters. Keep them as coins until you face the same choice.",
        "result": "16 of 43 students kept the full dollar. The other 27 bought candy or gum.",
        "prior": 0.37209302325581395
      }
    ],
    "source": {
      "title": "The Denomination Effect",
      "authors": "Priya Raghubir and Joydeep Srivastava",
      "url": "https://doi.org/10.1086/599222",
      "locator": "Study 1a and Table 1, pages 704–705 (2009)"
    },
    "context": "In the experiment, students received the dollar as a thank-you. Using your own cash changes the setting. The outcome covers one purchase decision."
  },
  {
    "slug": "fit-in-one-workout",
    "title": "Fit in one 20-minute workout",
    "category": "health",
    "question": "Do you follow through more often when you choose the time and place in advance or leave them open?",
    "measure": "Did you finish at least one 20-minute workout that noticeably raised your heart rate during the second week?",
    "deadline": "End of week two",
    "days": 14,
    "shared": {
      "slug": "review-workout-goal",
      "title": "Review your workout goal",
      "steps": "On day one, read about how exercise can help your heart and think about why you want to move. A week later, choose a familiar activity that suits you. Aim for at least one 20-minute session during that second week."
    },
    "arms": [
      {
        "slug": "set-workout-time-and-place",
        "title": "Set the time and place",
        "steps": "At the start of week two, write the day, time and place for your workout. When that time arrives, start the activity there.",
        "result": "91% of the 79 students given a planning prompt reported completing a qualifying workout in the following week.",
        "prior": 0.91
      },
      {
        "slug": "leave-workout-timing-open",
        "title": "Leave the timing open",
        "steps": "At the start of week two, review your intention to exercise. Leave your calendar open and pick a moment when the activity fits.",
        "result": "35% of the 93 students who received the motivation material alone reported completing a qualifying workout in the following week.",
        "prior": 0.35
      }
    ],
    "source": {
      "title": "Combining motivational and volitional interventions to promote exercise participation",
      "authors": "Sarah Milne, Sheina Orbell and Paschal Sheeran",
      "url": "https://doi.org/10.1348/135910702169420",
      "locator": "Study design, pages 169–171, and Figure 1 (2002)"
    },
    "context": "This UK student trial measured exercise by self-report. Both groups read the same heart-health leaflet. The flexible group received no scheduling prompt. The study followed them for one week after the planning step."
  }
]
$catalog$::jsonb) entry;

do $publish$
declare goal jsonb; block jsonb; pid uuid;
begin
 for goal in select content from app_private.comparison_goals loop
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
