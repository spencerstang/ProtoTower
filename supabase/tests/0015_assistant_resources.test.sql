begin;
select plan(8);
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

create temporary table auth_key as select public.set_new_assistant_permissions(array['read','write'],'180')->>'token' as key;
grant select on auth_key to anon;
set local role anon;
select is((select public.assistant_resource(key,'me','get',null,null,'{}')->'data'->>'id' from auth_key),'35000000-0000-4000-8000-000000000001','key derived account');
select is((select jsonb_array_length(public.assistant_resource(key,'towers','get',id,null,'{}')->'data'->'protocols') from auth_key,capacity_ids),2,'detail reads the configured stack');
select is((select jsonb_array_length(public.assistant_resource(key,'measurements','get',id,null,'{}')->'data'->'items') from auth_key,capacity_ids),1,'measurement list');
select is((select public.assistant_resource(key,'notes','post',id,null,'{"text":"Synthetic journal entry"}','test-note')->'data'->>'text' from auth_key,capacity_ids),'Synthetic journal entry','create note');
select is((select public.assistant_resource(key,'notes','post',id,null,'{"text":"Synthetic journal entry"}','test-note')->'data'->>'text' from auth_key,capacity_ids),'Synthetic journal entry','retry note');
select is((select jsonb_array_length(public.assistant_resource(key,'notes','get',id,null,'{}')->'data'->'items') from auth_key,capacity_ids),1,'one note after retry');
select is((select public.assistant_resource(key,'outcomes','get',id,null,'{}')->'data'->>'checkinCount' from auth_key,capacity_ids),'0','progress available');
select throws_ok($q$select public.assistant_resource(key,'towers','delete',id,null,'{"confirm":true}') from auth_key,capacity_ids$q$,'PT403','Missing scope','requires delete scope');
select * from finish();
rollback;
