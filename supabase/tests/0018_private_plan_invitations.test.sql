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


create temporary table share_key as select public.set_new_assistant_permissions(array['read','share'],180)->>'token' as key;
grant select on share_key to anon;
set local role anon;
select throws_ok($q$select public.assistant_resource(key,'invitations','post',id,null,'{"email":"capacity-beta@example.test"}','no-confirm') from share_key,capacity_ids$q$,'23514',null,'requires confirmation');
create temporary table shared as select public.assistant_resource(key,'invitations','post',id,null,'{"email":"capacity-beta@example.test","confirm":true}','test-invite')->'data' as result from share_key,capacity_ids;
grant select on shared to authenticated;
select is(result->>'email','capacity-beta@example.test','sent to requested account') from shared;
select is(jsonb_array_length(public.assistant_resource(key,'invitations','get',id,null,'{}')->'data'->'items'),1,'owner can list invitations') from share_key,capacity_ids;
select is(public.assistant_resource(key,'received_plans','get',null,null,'{}')->'data'->'items','[]'::jsonb,'sender cannot read recipient inbox') from share_key;
set local role authenticated;
select set_config('request.jwt.claim.sub','35000000-0000-4000-8000-000000000002',true);
select is(public.received_tower_plans()->0->'plan'->>'title','Synthetic capacity goal','verified recipient can view snapshot');
select is(jsonb_object_length.q,3,'snapshot has only title, protocols and measure labels') from (select count(*)::int q from jsonb_object_keys(public.received_tower_plans()->0->'plan')) jsonb_object_length;
select throws_ok($q$select public.manage_plan_invitation(id,'list') from capacity_ids$q$,'P0002',null,'recipient cannot manage owner invitations');
set local role anon;
select ok(public.assistant_resource(key,'invitations','delete',id,(result->>'id')::uuid,'{"confirm":true}')->'data'->>'id'=result->>'id','owner can revoke') from share_key,capacity_ids,shared;
set local role authenticated;
select is(public.received_tower_plans(),'[]'::jsonb,'revocation removes recipient access');
select * from finish();
rollback;
