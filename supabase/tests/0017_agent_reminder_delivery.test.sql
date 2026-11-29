begin;
select no_plan();
-- Synthetic fixtures; no production records are used.
create temporary table capacity_ids (label text, id uuid);
grant select, insert on capacity_ids to authenticated; grant select on capacity_ids to anon;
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
  );



set local role authenticated;
select set_config('request.jwt.claim.sub','35000000-0000-4000-8000-000000000001',true);
create function pg_temp.capacity_protocols(n integer) returns jsonb language sql as $fn$
select jsonb_agg(jsonb_build_object('title','Synthetic practice '||i,'how_to','Follow synthetic instructions.','source_protocol_id',null,'source_protocol_version',null) order by i) from generate_series(1,n) as i;
$fn$;
create function pg_temp.capacity_metrics() returns jsonb language sql as $fn$
select '[{"kind":"final","shape":"complete_incomplete","label":"Goal complete","preset_key":"goal-complete"}]'::jsonb;
$fn$;
create function pg_temp.create_capacity(n integer) returns uuid language sql as $fn$
select id from public.create_configured_personal_tower('Synthetic capacity goal',null,'weekly','{}','private','named',pg_temp.capacity_protocols(n),pg_temp.capacity_metrics());
$fn$;

insert into capacity_ids values ('test',pg_temp.create_capacity(2));

create temporary table reminder_case as select
 (public.set_new_assistant_permissions(array['read','write'],180)->>'token') as credential;
grant select on reminder_case to anon;
set local role anon;
select is(jsonb_array_length(public.assistant_due_reminders(credential)->'reminders'),1,'scheduled tower appears') from reminder_case;
reset role;
select ok(not has_table_privilege('authenticated','app_private.reminder_subscriptions','SELECT'),'signing keys hidden');
set local role anon;
create temporary table subscription_case as select public.agent_event_subscription(credential,'subscribe','https://chatgpt.com/test','whsec_'||encode(convert_to(repeat('k',32),'UTF8'),'base64'),'https://prototower.ai',encode(sha256(convert_to('test-worker','UTF8')),'hex')) as reply from reminder_case;
select is(reply->>'verified','false','must verify before delivery') from subscription_case;
reset role;
create function pg_temp.test_ticket() returns text language sql as $$
 select convert_from(body,'UTF8')::jsonb->>'ticket' from net.http_request_queue where url='https://prototower.ai/api/jobs/assistant-events' order by id desc limit 1
$$;
select is(public.agent_event_dispatch(pg_temp.test_ticket(),'claim','wrong'),null::jsonb,'a queue ticket alone cannot reveal a delivery');
select is(public.agent_event_dispatch(pg_temp.test_ticket(),'claim','test-worker')->>'reminder','verification','first delivery is a challenge');
select is(public.agent_event_dispatch(pg_temp.test_ticket(),'claim','test-worker'),null::jsonb,'ticket cannot be claimed twice');
select is(public.agent_event_dispatch(pg_temp.test_ticket(),'complete','test-worker',true),'{}'::jsonb,'challenge completed');
select app_private.dispatch_due_agent_events();
create temporary table first_event as select public.agent_event_dispatch(pg_temp.test_ticket(),'claim','test-worker') as job;
select is(job->>'towerId',(select id::text from capacity_ids),'due event contains correct tower') from first_event;
select is(public.agent_event_dispatch(pg_temp.test_ticket(),'complete','test-worker',false),'{}'::jsonb,'failed delivery is retryable');
update app_private.reminder_deliveries set retry_at=now() where delivered_at is null;
select app_private.dispatch_due_agent_events();
select is(public.agent_event_dispatch(pg_temp.test_ticket(),'claim','test-worker')->>'eventId',(select job->>'eventId' from first_event),'retry preserves event id');
select is(public.agent_event_dispatch(pg_temp.test_ticket(),'complete','test-worker',true),'{}'::jsonb,'acceptance is recorded');
select app_private.dispatch_due_agent_events();
select is((select count(*) from app_private.reminder_deliveries where tower_id is not null),1::bigint,'accepted event never queued twice');
set local role anon;
select ok(public.ack_agent_reminder(credential,id,date_trunc('week',now() at time zone 'UTC')::date),'private delivery acknowledged') from reminder_case,capacity_ids;
select ok(public.ack_agent_reminder(credential,id,date_trunc('week',now() at time zone 'UTC')::date),'acknowledgement is idempotent') from reminder_case,capacity_ids;
select is(public.assistant_due_reminders(credential)->'reminders','[]'::jsonb,'acknowledged reminders disappear from this connection') from reminder_case;
select is(public.agent_event_subscription(credential,'unsubscribe','https://chatgpt.com/test',null,'https://prototower.ai',null),'{}'::jsonb,'owner can unsubscribe') from reminder_case;
select * from finish();
rollback;
