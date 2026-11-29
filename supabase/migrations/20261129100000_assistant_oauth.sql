begin;

create table app_private.oauth_clients (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 name text not null check(app_private.plain_text_is_valid(name,1,80)), redirect_uri text not null,
 secret_hash bytea, unique(id,owner_id)
);
create table app_private.oauth_codes (
 fingerprint bytea primary key, client_id uuid not null references app_private.oauth_clients(id) on delete cascade,
 challenge text not null, scopes text[] not null, resource text not null, expires_at timestamptz not null
);
create table app_private.oauth_grants (
 id uuid primary key default gen_random_uuid(),client_id uuid not null references app_private.oauth_clients(id) on delete cascade,
 owner_id uuid not null,scopes text[] not null,resource text not null,expires_at timestamptz not null,
 foreign key(client_id,owner_id) references app_private.oauth_clients(id,owner_id) on delete cascade
);
create table app_private.oauth_refresh (
 fingerprint bytea primary key,grant_id uuid not null references app_private.oauth_grants(id) on delete cascade,spent boolean not null default false
);
create index oauth_refresh_grant_idx on app_private.oauth_refresh(grant_id);
revoke all on app_private.oauth_clients,app_private.oauth_codes,app_private.oauth_grants,app_private.oauth_refresh from public,anon,authenticated;

-- Keep manual keys independent of OAuth clients and keep the owner of each proposal.
alter table app_private.measurement_proposals drop constraint measurement_proposals_owner_id_fkey,
 add foreign key(owner_id) references auth.users(id) on delete cascade;
alter table app_private.tower_assistants drop constraint tower_assistants_pkey,
 add column grant_id uuid unique references app_private.oauth_grants(id) on delete cascade;
create unique index manual_assistant_per_owner on app_private.tower_assistants(owner_id) where grant_id is null;

-- Preserve the existing RPC signatures and their policies. Apply narrowly scoped changes
-- to their reviewed definitions; abort on an unexpected migration baseline.
do $migration$
declare src text; updated text; fn regprocedure;
begin
 foreach fn in array array['public.set_new_assistant_permissions(text[],integer)'::regprocedure,'public.manage_tower_assistant(text,uuid,uuid)'::regprocedure] loop
  src:=pg_get_functiondef(fn);
  updated:=replace(src,'from app_private.tower_assistants where owner_id=auth.uid()', 'from app_private.tower_assistants where owner_id=auth.uid() and grant_id is null');
  updated:=replace(updated,'make_interval(days=>valid_days) where owner_id=auth.uid();','make_interval(days=>valid_days) where owner_id=auth.uid() and grant_id is null;');
  updated:=replace(updated,'if g.expires_at is null or g.expires_at<=now() then','if (g.expires_at is null or g.expires_at<=now()) and not exists(select 1 from app_private.oauth_grants where owner_id=auth.uid() and expires_at>now()) then');
  if updated=src then raise exception 'Unexpected assistant management definition';end if;
  execute updated;
 end loop;
 foreach fn in array array['public.assistant_entries(text,text,uuid,jsonb,text)'::regprocedure,'public.assistant_resource(text,text,text,uuid,uuid,jsonb,text)'::regprocedure] loop
  src:=pg_get_functiondef(fn);
  updated:=replace(src,' insert into app_private.agent_usage as a', ' if g.grant_id is not null then g.fingerprint:=sha256(uuid_send(g.grant_id)); end if;
 insert into app_private.agent_usage as a');
  if updated=src then raise exception 'Unexpected assistant rate limit definition';end if;
  execute updated;
 end loop;
end $migration$;

create function public.oauth_client_manage(op text,client uuid default null,label text default null,callback text default null,confidential boolean default false)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); secret text; newid uuid;
begin
 if uid is null then raise insufficient_privilege;end if;
 if op='list' then
  return (select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'redirectUri',redirect_uri,'connected',exists(select 1 from app_private.oauth_grants g where g.client_id=c.id and g.expires_at>now())) order by name),'[]') from app_private.oauth_clients c where owner_id=uid);
 elsif op='remove' then
  delete from app_private.oauth_clients where id=client and owner_id=uid;return '{}';
 elsif op<>'create' or op is null then raise check_violation;end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,1));
 if (select count(*) from app_private.oauth_clients where owner_id=uid)>=20 or callback is null or length(callback)>1024
 or callback !~ '^https://[A-Za-z0-9.-]+(:[0-9]+)?(/[^[:space:]#]*)?$' and callback !~ '^http://(localhost|127[.]0[.]0[.]1|\[::1\])(:[0-9]+)?(/[^[:space:]#]*)?$'
 or callback ~ '[[:cntrl:]]' or strpos(callback,chr(92))>0 then raise check_violation;end if;
 if confidential then secret:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');end if;
 insert into app_private.oauth_clients(owner_id,name,redirect_uri,secret_hash) values(uid,label,callback,sha256(convert_to(secret,'UTF8'))) returning id into newid;
 return jsonb_build_object('client_id',newid,'client_secret',secret);
end $$;

create function public.oauth_consent(client uuid,callback text,challenge text,requested text[],resource text)
returns text language plpgsql security definer set search_path='' as $$
declare code text;
begin
 if not exists(select 1 from app_private.oauth_clients where id=client and owner_id=auth.uid() and redirect_uri=callback) then raise insufficient_privilege;end if;
 if challenge is null or challenge !~ '^[A-Za-z0-9_-]{43}$' or requested is null or not('read'=any(requested))
 or array_position(requested,null) is not null or not(requested <@ array['read','write','delete','share']) or resource is null or length(resource)>512 then raise check_violation;end if;
 delete from app_private.oauth_codes where expires_at<=now();
 code:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
 insert into app_private.oauth_codes values(sha256(convert_to(code,'UTF8')),client,challenge,requested,resource,now()+interval '5 minutes');
 return code;
end $$;

create function public.oauth_exchange(client uuid,secret text,kind text,token text,callback text,verifier text,audience text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare c app_private.oauth_clients; code app_private.oauth_codes; g app_private.oauth_grants; r app_private.oauth_refresh;
 access_key text; refresh_key text; fingerprint_in bytea:=sha256(convert_to(token,'UTF8')); invalid jsonb:='{"error":"invalid_grant"}';
begin
 select * into c from app_private.oauth_clients where id=client for update;
 if not found or (c.secret_hash is not null and c.secret_hash is distinct from sha256(convert_to(secret,'UTF8'))) then return '{"error":"invalid_client"}';end if;
 if kind='authorization_code' then
  select * into code from app_private.oauth_codes where fingerprint=fingerprint_in and client_id=client and expires_at>now() for update;
  if not found or c.redirect_uri is distinct from callback or code.resource is distinct from audience or verifier is null
   or verifier !~ '^[A-Za-z0-9._~-]{43,128}$' or code.challenge<>translate(rtrim(encode(sha256(convert_to(verifier,'UTF8')),'base64'),'='),'+/','-_') then return invalid;end if;
  delete from app_private.oauth_codes where fingerprint=fingerprint_in;
  -- Each client has a separate grant. Reconsent replaces its previous session only.
  delete from app_private.oauth_grants where client_id=client;
  insert into app_private.oauth_grants(client_id,owner_id,scopes,resource,expires_at) values(client,c.owner_id,code.scopes,audience,now()+interval '365 days') returning * into g;
 elsif kind='refresh_token' then
  select * into r from app_private.oauth_refresh where fingerprint=fingerprint_in;
  if not found then return invalid;end if;
  select * into g from app_private.oauth_grants where id=r.grant_id and client_id=client and resource=audience and expires_at>now() for update;
  if not found then return invalid;end if;
  if r.spent then delete from app_private.oauth_grants where id=g.id;return invalid;end if;
  update app_private.oauth_refresh set spent=true where fingerprint=fingerprint_in;
 else return '{"error":"unsupported_grant_type"}';end if;
 access_key:='pta_'||replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
 refresh_key:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
 insert into app_private.oauth_refresh(fingerprint,grant_id) values(sha256(convert_to(refresh_key,'UTF8')),g.id);
 insert into app_private.tower_assistants(owner_id,fingerprint,expires_at,scopes,grant_id) values(c.owner_id,sha256(convert_to(access_key,'UTF8')),least(now()+interval '1 hour',g.expires_at),g.scopes,g.id)
 on conflict(grant_id) do update set fingerprint=excluded.fingerprint,expires_at=excluded.expires_at;
 return jsonb_build_object('access_token',access_key,'refresh_token',refresh_key,'token_type','Bearer','expires_in',least(3600,floor(extract(epoch from g.expires_at-now()))::integer),'scope',array_to_string(g.scopes,' '));
end $$;
revoke all on function public.oauth_client_manage(text,uuid,text,text,boolean),public.oauth_consent(uuid,text,text,text[],text),public.oauth_exchange(uuid,text,text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.oauth_client_manage(text,uuid,text,text,boolean),public.oauth_consent(uuid,text,text,text[],text) to authenticated;
grant execute on function public.oauth_exchange(uuid,text,text,text,text,text,text) to anon;
commit;
