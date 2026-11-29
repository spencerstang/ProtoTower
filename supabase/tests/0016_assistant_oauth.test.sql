begin;
select plan(11);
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

create temporary table oauth_test as select (public.oauth_client_manage('create',null,'Synthetic client','https://client.example.test/cb',false)->>'client_id')::uuid cid;
alter table oauth_test add column code text,add column tokens jsonb,add column rotated jsonb,add column manual text;
grant select,update on oauth_test to anon,authenticated;
update oauth_test set manual=public.set_new_assistant_permissions(array['read','write'])->>'token';
update oauth_test set code=public.oauth_consent(cid,'https://client.example.test/cb',translate(rtrim(encode(sha256(convert_to(repeat('a',43),'UTF8')),'base64'),'='),'+/','-_'),array['read'],'https://server.example.test/mcp');
set local role anon;
select is((select public.oauth_exchange(cid,null,'authorization_code',code,'https://client.example.test/cb',repeat('b',43),'https://server.example.test/mcp')->>'error' from oauth_test),'invalid_grant','PKCE mismatch rejected');
select is((select public.oauth_exchange(cid,null,'authorization_code',code,'https://other.example.test/cb',repeat('a',43),'https://server.example.test/mcp')->>'error' from oauth_test),'invalid_grant','callback mismatch rejected');
select is((select public.oauth_exchange(cid,null,'authorization_code',code,'https://client.example.test/cb',repeat('a',43),'https://other.example.test/mcp')->>'error' from oauth_test),'invalid_grant','audience mismatch rejected');
update oauth_test set tokens=public.oauth_exchange(cid,null,'authorization_code',code,'https://client.example.test/cb',repeat('a',43),'https://server.example.test/mcp');
select is((select tokens->>'scope' from oauth_test),'read','consented scopes');
select is((select public.oauth_exchange(cid,null,'authorization_code',code,'https://client.example.test/cb',repeat('a',43),'https://server.example.test/mcp')->>'error' from oauth_test),'invalid_grant','single use code');
select lives_ok($q$select public.use_tower_assistant(tokens->>'access_token') from oauth_test$q$,'token reads own towers');
select throws_ok($q$select public.use_tower_assistant(tokens->>'access_token',null,'{}') from oauth_test$q$,'PT403','Missing scope','legacy writes respect OAuth scope');
update oauth_test set rotated=public.oauth_exchange(cid,null,'refresh_token',tokens->>'refresh_token',null,null,'https://server.example.test/mcp');
select isnt((select rotated->>'access_token' from oauth_test),(select tokens->>'access_token' from oauth_test),'rotates access tokens');
select is((select public.oauth_exchange(cid,null,'refresh_token',tokens->>'refresh_token',null,null,'https://server.example.test/mcp')->>'error' from oauth_test),'invalid_grant','spent refresh token rejected');
select throws_ok($q$select public.use_tower_assistant(rotated->>'access_token') from oauth_test$q$,'42501',null,'replay revokes family');
select lives_ok($q$select public.use_tower_assistant(manual) from oauth_test$q$,'manual key survives independent revocation');
select * from finish();
rollback;
