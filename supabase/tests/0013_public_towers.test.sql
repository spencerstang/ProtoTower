begin;
select plan(6);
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
select is((select count(*) from public.public_tower_editions),0::bigint,'private by default');
select lives_ok($q$select public.manage_tower_publication(id,0,'publish','skills','anonymous') from capacity_ids$q$,'owner can publish');
set local role anon;
select is((select category from public.public_tower_editions limit 1),'skills','anonymous reader can see published copy');
select is(has_table_privilege('anon','public.public_tower_editions','UPDATE'),false,'anonymous role cannot edit');
set local role authenticated;
select set_config('request.jwt.claim.sub','35000000-0000-4000-8000-000000000002',true);
select is((select public.tower_public_preview(id) from capacity_ids),null::jsonb,'other owner cannot preview');
select set_config('request.jwt.claim.sub','35000000-0000-4000-8000-000000000001',true);
select public.manage_tower_publication(id,1,'unpublish',null,'anonymous') from capacity_ids;
select is((select count(*) from public.public_tower_editions),0::bigint,'withdrawal removes public copy');
select * from finish();
rollback;
