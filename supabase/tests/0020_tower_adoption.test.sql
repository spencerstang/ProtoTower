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

select public.manage_tower_publication(id,0,'publish','skills','anonymous') from capacity_ids;
select is((select public.tower_edit_policy(id)->>'locked' from capacity_ids),'false','Publishing does not lock the author');
create temp table snap as select id,public.tower_public_preview(id) plan from capacity_ids;
grant select on snap to authenticated;
select is((select public.adopt_tower(id,false,plan)=id from snap),true,'Visiting or adopting your own tower does not count');
select set_config('request.jwt.claim.sub','35000000-0000-4000-8000-000000000002',true);
insert into capacity_ids select 'copy',public.adopt_tower(id,false,plan) from snap;
select is((select public.adopt_tower(id,false,plan) from snap),(select id from capacity_ids where label='copy'),'Adoption retry opens the same private copy');
select set_config('request.jwt.claim.sub','35000000-0000-4000-8000-000000000001',true);
select is((select public.tower_edit_policy(id)->>'locked' from snap),'true','Another person adopted the tower');
select lives_ok($q$select public.manage_tower_publication(id,1,'category','health','anonymous') from snap$q$,'Group changes remain available');
select is((select category from public.public_tower_editions where id=(select id from snap)),'health','Directory group updates');
reset role;
select throws_ok($q$update public.personal_towers set title='Different goal' where id=(select id from snap)$q$,'PT409',null,'Changing the goal requires a variant');
select throws_ok($q$delete from public.tower_protocols where tower_id=(select id from snap)$q$,'PT409',null,'Cannot remove an adopted protocol');
set local role authenticated;
select lives_ok($q$select public.append_optional_measure(id,2,'Optional observation','text') from snap$q$,'Append a secondary measure');
insert into capacity_ids select 'request',public.request_tower_correction(id,'title',id,plan->>'title','Synthetic capacity goals') from snap;
select throws_ok($q$select public.review_tower_correction(id,true) from capacity_ids where label='request'$q$,'42501',null,'Authors cannot approve corrections');
reset role;
select lives_ok($q$select public.review_tower_correction(id,true) from capacity_ids where label='request'$q$,'Admin can approve a specific correction');
set local role authenticated;
insert into capacity_ids select 'variant',public.create_tower_variant(id,4,'My variant') from snap;
select is((select public.tower_edit_policy(id)->>'parent' from capacity_ids where label='variant'),(select id::text from snap),'Variant linked to original');
select is((select public.tower_edit_policy(id)->>'locked' from capacity_ids where label='variant'),'false','New variant editable');
select * from finish();
rollback;
