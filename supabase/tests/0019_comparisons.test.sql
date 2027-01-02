begin;
select no_plan();
-- Synthetic fixtures; no production records are used.
insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  email_change,
  email_change_token_new,
  recovery_token
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    '35000000-0000-4000-8000-000000000001',
    'authenticated',
    'authenticated',
    'capacity-alpha@example.test',
    '',
    now(),
    '{"provider":"email","providers":["email"]}',
    '{}',
    now(),
    now(),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '35000000-0000-4000-8000-000000000002',
    'authenticated',
    'authenticated',
    'capacity-beta@example.test',
    '',
    now(),
    '{"provider":"email","providers":["email"]}',
    '{}',
    now(),
    now(),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '35000000-0000-4000-8000-000000000003',
    'authenticated',
    'authenticated',
    'capacity-gamma@example.test',
    '',
    now(),
    '{"provider":"email","providers":["email"]}',
    '{}',
    now(),
    now(),
    '',
    '',
    '',
    ''
  );

set local role anon;
select is(jsonb_array_length(public.comparison_catalog()),22,'twenty-two active comparisons');
select is((select sum(jsonb_array_length(g->'arms'))::int from jsonb_array_elements(public.comparison_catalog()) g),44,'forty-four paired towers');
set local role authenticated;
-- Start new pairs on a third fixture to stay within the per-member tower limit.
select set_config('request.jwt.claim.sub','35000000-0000-4000-8000-000000000003',true);
create temporary table reading_attempts as
select public.try_comparison(g->>'slug', a->>'slug') as tid, a->>'slug' as arm,
       g->>'measure' as measure, a->'prior' as prior
from jsonb_array_elements(public.comparison_catalog()) g, jsonb_array_elements(g->'arms') a
where g->>'slug'='read-on-five-days-this-week';
select is((select count(distinct tid) from reading_attempts),2::bigint,'both reading plans can be started');
select is(public.my_comparison(tid)->>'measure', measure, 'shared reading check outcome for ' || arm) from reading_attempts;
select is(prior, 'null'::jsonb, 'no success rate inferred for ' || arm) from reading_attempts;
select ok(public.my_comparison(tid)->>'outcome' is null, 'missing reading check for ' || arm) from reading_attempts;
select is((select count(distinct p.slug) from public.tower_protocols b join public.protocols p on p.id=b.source_protocol_id
           where b.tower_id=reading_attempts.tid and b.source_protocol_version=1 and p.slug in ('plan-seven-evenings-of-reading',reading_attempts.arm)),
          2::bigint, 'same foundation plus chosen reading plan for ' || arm) from reading_attempts;

create temporary table date_attempts as
select public.try_comparison(g->>'slug', a->>'slug') as tid, a->>'slug' as arm,
       g->>'measure' as measure, a->'prior' as prior
from jsonb_array_elements(public.comparison_catalog()) g, jsonb_array_elements(g->'arms') a
where g->>'slug'='enjoy-a-short-date-at-home';
select is((select count(distinct tid) from date_attempts),2::bigint,'both date plans can be started');
select is(public.my_comparison(tid)->>'measure', measure, 'shared date check outcome for ' || arm) from date_attempts;
select is(prior, 'null'::jsonb, 'no success rate inferred for ' || arm) from date_attempts;
select ok(public.my_comparison(tid)->>'outcome' is null, 'missing date check for ' || arm) from date_attempts;
select is((select count(distinct p.slug) from public.tower_protocols b join public.protocols p on p.id=b.source_protocol_id
           where b.tower_id=date_attempts.tid and b.source_protocol_version=1 and p.slug in ('take-a-virtual-walk-as-a-couple',date_attempts.arm)),
          2::bigint, 'same foundation plus chosen date plan for ' || arm) from date_attempts;

create temporary table soup_attempts as
select public.try_comparison(g->>'slug', a->>'slug') as tid, a->>'slug' as arm,
       g->>'measure' as measure, a->'prior' as prior
from jsonb_array_elements(public.comparison_catalog()) g, jsonb_array_elements(g->'arms') a
where g->>'slug'='ease-lunchtime-hunger-with-soup';
select is((select count(distinct tid) from soup_attempts),2::bigint,'both soup plans can be started');
select is(public.my_comparison(tid)->>'measure', measure, 'shared soup check outcome for ' || arm) from soup_attempts;
select is(prior, 'null'::jsonb, 'no success rate inferred for ' || arm) from soup_attempts;
select ok(public.my_comparison(tid)->>'outcome' is null, 'missing soup check for ' || arm) from soup_attempts;
select is((select count(distinct p.slug) from public.tower_protocols b join public.protocols p on p.id=b.source_protocol_id
           where b.tower_id=soup_attempts.tid and b.source_protocol_version=1 and p.slug in ('start-lunch-with-vegetable-soup',soup_attempts.arm)),
          2::bigint, 'same foundation plus chosen soup plan for ' || arm) from soup_attempts;

create temporary table forecast_attempts as
select public.try_comparison(g->>'slug', a->>'slug') as tid, a->>'slug' as arm,
       g->>'measure' as measure, a->'prior' as prior
from jsonb_array_elements(public.comparison_catalog()) g, jsonb_array_elements(g->'arms') a
where g->>'slug'='predict-a-week-of-card-spending';
select is((select count(distinct tid) from forecast_attempts),2::bigint,'both forecast plans can be started');
select is(public.my_comparison(tid)->>'measure', measure, 'shared forecast check outcome for ' || arm) from forecast_attempts;
select is(prior, 'null'::jsonb, 'no success rate inferred for ' || arm) from forecast_attempts;
select ok(public.my_comparison(tid)->>'outcome' is null, 'missing forecast check for ' || arm) from forecast_attempts;
select is((select count(distinct p.slug) from public.tower_protocols b join public.protocols p on p.id=b.source_protocol_id
           where b.tower_id=forecast_attempts.tid and b.source_protocol_version=1 and p.slug in ('make-a-seven-day-card-forecast',forecast_attempts.arm)),
          2::bigint, 'same foundation plus chosen forecast plan for ' || arm) from forecast_attempts;

create temporary table talk_attempts as
select public.try_comparison(g->>'slug', a->>'slug') as tid, a->>'slug' as arm,
       g->>'measure' as measure, a->'prior' as prior
from jsonb_array_elements(public.comparison_catalog()) g, jsonb_array_elements(g->'arms') a
where g->>'slug'='give-a-short-talk-without-notes';
select is((select count(distinct tid) from talk_attempts),2::bigint,'both talk plans can be started');
select is(public.my_comparison(tid)->>'measure', measure, 'shared talk check outcome for ' || arm) from talk_attempts;
select is(prior, 'null'::jsonb, 'no success rate inferred for ' || arm) from talk_attempts;
select ok(public.my_comparison(tid)->>'outcome' is null, 'missing talk check for ' || arm) from talk_attempts;
select is((select count(distinct p.slug) from public.tower_protocols b join public.protocols p on p.id=b.source_protocol_id
           where b.tower_id=talk_attempts.tid and b.source_protocol_version=1 and p.slug in ('rehearse-five-points-twice',talk_attempts.arm)),
          2::bigint, 'same foundation plus chosen talk plan for ' || arm) from talk_attempts;

create temporary table conversation_attempts as
select public.try_comparison(g->>'slug', a->>'slug') as tid, a->>'slug' as arm,
       g->>'measure' as measure, a->'prior' as prior
from jsonb_array_elements(public.comparison_catalog()) g, jsonb_array_elements(g->'arms') a
where g->>'slug'='meet-someone-you-would-talk-to-again';
select is((select count(distinct tid) from conversation_attempts),2::bigint,'both conversation plans can be started');
select is(public.my_comparison(tid)->>'measure', measure, 'shared conversation check outcome for ' || arm) from conversation_attempts;
select is(prior, 'null'::jsonb, 'no success rate inferred for ' || arm) from conversation_attempts;
select ok(public.my_comparison(tid)->>'outcome' is null, 'missing conversation check for ' || arm) from conversation_attempts;
select is((select count(distinct p.slug) from public.tower_protocols b join public.protocols p on p.id=b.source_protocol_id
           where b.tower_id=conversation_attempts.tid and b.source_protocol_version=1 and p.slug in ('take-turns-sharing-a-favorite-activity',conversation_attempts.arm)),
          2::bigint, 'same foundation plus chosen conversation plan for ' || arm) from conversation_attempts;

select set_config('request.jwt.claim.sub','35000000-0000-4000-8000-000000000002',true);
create temporary table walk_attempts as
select public.try_comparison(g->>'slug', a->>'slug') as tid, a->>'slug' as arm,
       g->>'measure' as measure, a->'prior' as prior
from jsonb_array_elements(public.comparison_catalog()) g, jsonb_array_elements(g->'arms') a
where g->>'slug'='feel-less-tense-after-a-short-walk';
select is((select count(distinct tid) from walk_attempts),2::bigint,'both walk plans can be started');
select is(public.my_comparison(tid)->>'measure', measure, 'shared walk check outcome for ' || arm) from walk_attempts;
select is(prior, 'null'::jsonb, 'no success rate inferred for ' || arm) from walk_attempts;
select ok(public.my_comparison(tid)->>'outcome' is null, 'missing walk check for ' || arm) from walk_attempts;
select is((select count(distinct p.slug) from public.tower_protocols b join public.protocols p on p.id=b.source_protocol_id
           where b.tower_id=walk_attempts.tid and b.source_protocol_version=1 and p.slug in ('take-one-easy-fifteen-minute-walk',walk_attempts.arm)),
          2::bigint, 'same foundation plus chosen walk plan for ' || arm) from walk_attempts;
create temporary table subscription_attempts as
select public.try_comparison(g->>'slug', a->>'slug') as tid, a->>'slug' as arm,
       g->>'measure' as measure, a->'prior' as prior
from jsonb_array_elements(public.comparison_catalog()) g, jsonb_array_elements(g->'arms') a
where g->>'slug'='find-a-monthly-subscription-you-missed';
select is((select count(distinct tid) from subscription_attempts),2::bigint,'both subscription plans can be started');
select is(public.my_comparison(tid)->>'measure', measure, 'shared subscription check outcome for ' || arm) from subscription_attempts;
select is(prior, 'null'::jsonb, 'no success rate inferred for ' || arm) from subscription_attempts;
select ok(public.my_comparison(tid)->>'outcome' is null, 'missing subscription check for ' || arm) from subscription_attempts;
select is((select count(distinct p.slug) from public.tower_protocols b join public.protocols p on p.id=b.source_protocol_id
           where b.tower_id=subscription_attempts.tid and b.source_protocol_version=1 and p.slug in ('review-one-card-for-monthly-charges',subscription_attempts.arm)),
          2::bigint, 'same foundation plus chosen subscription plan for ' || arm) from subscription_attempts;
create temporary table phone_attempts as
select public.try_comparison(g->>'slug', a->>'slug') as tid, a->>'slug' as arm,
       g->>'measure' as measure, a->'prior' as prior
from jsonb_array_elements(public.comparison_catalog()) g, jsonb_array_elements(g->'arms') a
where g->>'slug'='work-thirty-minutes-without-checking-your-phone';
select is((select count(distinct tid) from phone_attempts),2::bigint,'both phone plans can be started');
select is(public.my_comparison(tid)->>'measure', measure, 'shared phone check outcome for ' || arm) from phone_attempts;
select is(prior, 'null'::jsonb, 'no success rate inferred for ' || arm) from phone_attempts;
select ok(public.my_comparison(tid)->>'outcome' is null, 'missing phone check for ' || arm) from phone_attempts;
select is((select count(distinct p.slug) from public.tower_protocols b join public.protocols p on p.id=b.source_protocol_id
           where b.tower_id=phone_attempts.tid and b.source_protocol_version=1 and p.slug in ('set-up-one-desk-work-session',phone_attempts.arm)),
          2::bigint, 'same foundation plus chosen phone plan for ' || arm) from phone_attempts;
create temporary table listening_attempts as
select public.try_comparison(g->>'slug', a->>'slug') as tid, a->>'slug' as arm,
       g->>'measure' as measure, a->'prior' as prior
from jsonb_array_elements(public.comparison_catalog()) g, jsonb_array_elements(g->'arms') a
where g->>'slug'='help-a-friend-feel-understood';
select is((select count(distinct tid) from listening_attempts),2::bigint,'both listening plans can be started');
select is(public.my_comparison(tid)->>'measure', measure, 'shared understanding rating for ' || arm) from listening_attempts;
select is(prior, 'null'::jsonb, 'no understanding rate inferred for ' || arm) from listening_attempts;
select ok(public.my_comparison(tid)->>'outcome' is null, 'missing listening check for ' || arm) from listening_attempts;
select is((select count(distinct p.slug) from public.tower_protocols b join public.protocols p on p.id=b.source_protocol_id
           where b.tower_id=listening_attempts.tid and b.source_protocol_version=1 and p.slug in ('listen-for-four-minutes',listening_attempts.arm)),
          2::bigint, 'same foundation plus chosen listening plan for ' || arm) from listening_attempts;
create temporary table shopping_attempts as
select public.try_comparison(g->>'slug', a->>'slug') as tid, a->>'slug' as arm,
       g->>'measure' as measure, a->'prior' as prior
from jsonb_array_elements(public.comparison_catalog()) g, jsonb_array_elements(g->'arms') a
where g->>'slug'='wait-a-day-before-an-impulse-buy';
select is((select count(distinct tid) from shopping_attempts),2::bigint,'both shopping plans can be started');
select is(public.my_comparison(tid)->>'measure', measure, 'shared purchase check for ' || arm) from shopping_attempts;
select is(prior, 'null'::jsonb, 'no purchase success rate inferred for ' || arm) from shopping_attempts;
select ok(public.my_comparison(tid)->>'outcome' is null, 'missing shopping check for ' || arm) from shopping_attempts;
select is((select count(distinct p.slug) from public.tower_protocols b join public.protocols p on p.id=b.source_protocol_id
           where b.tower_id=shopping_attempts.tid and b.source_protocol_version=1 and p.slug in ('pause-online-shopping-for-three-minutes',shopping_attempts.arm)),
          2::bigint, 'same foundation plus chosen shopping plan for ' || arm) from shopping_attempts;
create temporary table bedtime_attempts as
select public.try_comparison(g->>'slug', a->>'slug') as tid, a->>'slug' as arm,
       g->>'measure' as measure, a->'prior' as prior
from jsonb_array_elements(public.comparison_catalog()) g, jsonb_array_elements(g->'arms') a
where g->>'slug'='fall-asleep-within-twenty-minutes';
select is((select count(distinct tid) from bedtime_attempts),2::bigint,'both bedtime plans can be started');
select is(public.my_comparison(tid)->>'measure', measure, 'shared sleep check for ' || arm) from bedtime_attempts;
select is(prior, 'null'::jsonb, 'no sleep success rate inferred for ' || arm) from bedtime_attempts;
select ok(public.my_comparison(tid)->>'outcome' is null, 'missing bedtime check for ' || arm) from bedtime_attempts;
select is((select count(distinct p.slug) from public.tower_protocols b join public.protocols p on p.id=b.source_protocol_id
           where b.tower_id=bedtime_attempts.tid and b.source_protocol_version=1 and p.slug in ('write-for-five-minutes-at-bedtime',bedtime_attempts.arm)),
          2::bigint, 'same foundation plus chosen bedtime plan for ' || arm) from bedtime_attempts;
select set_config('request.jwt.claim.sub','35000000-0000-4000-8000-000000000001',true);
create temporary table vocabulary_attempts as
select public.try_comparison(g->>'slug', a->>'slug') as tid, a->>'slug' as arm,
       g->>'measure' as measure, a->'prior' as prior
from jsonb_array_elements(public.comparison_catalog()) g, jsonb_array_elements(g->'arms') a
where g->>'slug'='remember-new-words-in-a-week';
select is((select count(distinct tid) from vocabulary_attempts),2::bigint,'both vocabulary plans can be started');
select is(public.my_comparison(tid)->>'measure', measure, 'shared recall check for ' || arm) from vocabulary_attempts;
select is(prior, 'null'::jsonb, 'no recall success rate inferred for ' || arm) from vocabulary_attempts;
select ok(public.my_comparison(tid)->>'outcome' is null, 'missing vocabulary check for ' || arm) from vocabulary_attempts;
select is((select count(distinct p.slug) from public.tower_protocols b join public.protocols p on p.id=b.source_protocol_id
           where b.tower_id=vocabulary_attempts.tid and b.source_protocol_version=1 and p.slug in ('practice-twenty-new-word-cards',vocabulary_attempts.arm)),
          2::bigint, 'same foundation plus chosen vocabulary plan for ' || arm) from vocabulary_attempts;
create temporary table friend_attempts as
select public.try_comparison(g->>'slug', a->>'slug') as tid, a->>'slug' as arm,
       g->>'measure' as measure, a->'prior' as prior
from jsonb_array_elements(public.comparison_catalog()) g, jsonb_array_elements(g->'arms') a
where g->>'slug'='feel-closer-to-a-friend';
select is((select count(distinct tid) from friend_attempts),2::bigint,'both friend plans can be started');
select is(public.my_comparison(tid)->>'measure', measure, 'shared closeness check for ' || arm) from friend_attempts;
select is(prior, 'null'::jsonb, 'no closeness success rate inferred for ' || arm) from friend_attempts;
select ok(public.my_comparison(tid)->>'outcome' is null, 'missing friend check for ' || arm) from friend_attempts;
select is((select count(distinct p.slug) from public.tower_protocols b join public.protocols p on p.id=b.source_protocol_id
           where b.tower_id=friend_attempts.tid and b.source_protocol_version=1 and p.slug in ('share-one-good-moment-each',friend_attempts.arm)),
          2::bigint, 'same foundation plus chosen friend plan for ' || arm) from friend_attempts;
create temporary table grocery_attempts as
select public.try_comparison(g->>'slug', a->>'slug') as tid, a->>'slug' as arm,
       g->>'measure' as measure, a->'prior' as prior
from jsonb_array_elements(public.comparison_catalog()) g, jsonb_array_elements(g->'arms') a
where g->>'slug'='stay-within-your-grocery-budget';
select is((select count(distinct tid) from grocery_attempts),2::bigint,'both grocery plans can be started');
select is(public.my_comparison(tid)->>'measure', measure, 'shared grocery budget check for ' || arm) from grocery_attempts;
select is(prior, 'null'::jsonb, 'no budget success rate inferred for ' || arm) from grocery_attempts;
select ok(public.my_comparison(tid)->>'outcome' is null, 'missing grocery check for ' || arm) from grocery_attempts;
select is((select count(distinct p.slug) from public.tower_protocols b join public.protocols p on p.id=b.source_protocol_id
           where b.tower_id=grocery_attempts.tid and b.source_protocol_version=1 and p.slug in ('set-one-grocery-cart-limit',grocery_attempts.arm)),
          2::bigint, 'same foundation plus chosen grocery plan for ' || arm) from grocery_attempts;
create temporary table savings_attempts as
select public.try_comparison(g->>'slug', a->>'slug') as tid, g->>'measure' as measure, a->>'slug' as arm
from jsonb_array_elements(public.comparison_catalog()) g, jsonb_array_elements(g->'arms') a
where g->>'slug'='save-ten-dollars-this-week';
select is(public.my_comparison(tid)->>'measure', measure, 'savings stack uses the shared finish line: ' || arm) from savings_attempts;
select ok(public.my_comparison(tid)->>'outcome' is null, 'unreported savings outcome stays missing') from savings_attempts;
select is((select count(distinct tid) from savings_attempts),2::bigint,'both savings towers can be started');
create temporary table appreciation_attempts as
select public.try_comparison(g->>'slug', a->>'slug') as tid, g->>'measure' as measure
from jsonb_array_elements(public.comparison_catalog()) g, jsonb_array_elements(g->'arms') a
where g->>'slug'='help-your-partner-feel-appreciated';
select is((select count(*) from appreciation_attempts),2::bigint,'both appreciation stacks can be started');
select is(public.my_comparison(tid)->>'measure', measure, 'partner answers the same question in either stack') from appreciation_attempts;
select ok(public.my_comparison(tid)->>'outcome' is null, 'unanswered appreciation check stays missing') from appreciation_attempts;
create temporary table attempts as select public.try_comparison('reach-out-to-an-old-friend','message-current-friends') as tid;
select is(public.try_comparison('reach-out-to-an-old-friend','message-current-friends'),tid,'retry retains one tower') from attempts;
select is((select count(*) from public.tower_protocols where tower_id=tid and source_protocol_id is not null),2::bigint,'copy uses two library references') from attempts;
select is(public.report_comparison(tid,'met',false)->>'outcome','met','owner shares result') from attempts;
select is(public.report_comparison(tid,'missed',true)->>'adapted','true','owner updates existing result') from attempts;
select is(a->'counts'->>'adapted','1','adaptation counted once') from jsonb_array_elements(public.comparison_catalog()) g,jsonb_array_elements(g->'arms') a where a->>'slug'='message-current-friends';
select is(public.comparison_protocol_feedback('message-current-friends',4)->>'members','1','protocol feedback is separate');
create temporary table ck as select public.set_new_assistant_permissions(array['read','write'],30)->>'token' as key;
grant select on ck,attempts to anon;
set local role anon;
select is(jsonb_array_length(public.assistant_resource(key,'comparisons','get',null,null,'{}')->'data'),22,'assistant can discover pairs') from ck;
select is(public.assistant_resource(key,'comparison_start','post',null,null,'{"goal":"reach-out-to-an-old-friend","arm":"message-current-friends"}','compare1')->'data'->>'towerId',tid::text,'assistant can try tower') from ck,attempts;
select is(public.assistant_resource(key,'comparison_result','patch',tid,null,'{"outcome":"met","changed":false}')->'data'->>'outcome','met','assistant can report outcome') from ck,attempts;
set local role authenticated;
select set_config('request.jwt.claim.sub','35000000-0000-4000-8000-000000000002',true);
select is(public.my_comparison(tid),null::jsonb,'another member cannot see attempt') from attempts;
select throws_ok($q$select public.report_comparison(tid,'met',false) from attempts$q$,'P0002',null,'another member cannot rate this copy');
select throws_ok($q$select public.try_comparison('skip-an-impulse-buy','carry-four-quarters')$q$,'P0002',null,'retired comparison rejects new starts');
select ok(not exists(select from public.published_protocol_catalog where slug in ('set-aside-a-snack-dollar','carry-a-dollar-bill','carry-four-quarters')),'retired blocks are not offered');
select * from finish();
rollback;
