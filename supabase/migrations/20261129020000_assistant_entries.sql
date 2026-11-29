begin;
alter table app_private.tower_assistants add column scopes text[] not null default '{}';
create function public.set_new_assistant_permissions(selected_scopes text[],valid_days integer default 30) returns jsonb
language plpgsql security definer set search_path='' as $$
declare created jsonb;
begin
 if valid_days is null or valid_days not in (30,180,365) or selected_scopes is null or not(selected_scopes <@ array['read','write','delete','share']::text[]) or not('read'=any(selected_scopes)) or array_position(selected_scopes,null) is not null then raise check_violation; end if;
 created:=public.manage_tower_assistant('connect');
 update app_private.tower_assistants set scopes=selected_scopes,expires_at=now()+make_interval(days=>valid_days) where owner_id=auth.uid();
 return created;
end $$;
revoke all on function public.set_new_assistant_permissions(text[],integer) from public,anon,authenticated;
grant execute on function public.set_new_assistant_permissions(text[],integer) to authenticated;

-- Legacy credentials retain their original permissions. New read-only keys cannot
-- bypass their write scope through the compatibility API.
alter function public.use_tower_assistant(text,uuid,jsonb) set schema app_private;
revoke all on function app_private.use_tower_assistant(text,uuid,jsonb) from public,anon,authenticated;
create function public.use_tower_assistant(credential text,tid uuid default null,payload jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare allowed text[];
begin
 select scopes into allowed from app_private.tower_assistants where fingerprint=sha256(convert_to(credential,'UTF8')) and expires_at>now();
 if not found then raise insufficient_privilege;end if;
 if payload is not null and cardinality(allowed)>0 and not('write'=any(allowed)) then raise exception 'Missing scope' using errcode='PT403';end if;
 return app_private.use_tower_assistant(credential,tid,payload);
end $$;
revoke all on function public.use_tower_assistant(text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.use_tower_assistant(text,uuid,jsonb) to anon;

create table app_private.agent_entries (
 id uuid primary key default gen_random_uuid(), tower_id uuid not null references public.personal_towers(id) on delete cascade,
 metric_id uuid not null references public.tower_metrics(id) on delete cascade,
 value jsonb not null, unit text not null, measured_at timestamptz not null,
 note text check(note is null or app_private.plain_text_is_valid(note,1,280)),
 source text not null check(app_private.plain_text_is_valid(source,1,80))
);
create index agent_entries_lookup on app_private.agent_entries(tower_id,measured_at,id);
create table app_private.agent_requests(
 owner_id uuid not null references auth.users(id) on delete cascade, fingerprint bytea not null,
 request_key text not null, digest bytea not null, receipt jsonb not null, primary key(fingerprint,request_key)
);
create table app_private.agent_usage(
 fingerprint bytea primary key, window_start timestamptz not null, hits integer not null
);
create table app_private.agent_audit(
 id bigint generated always as identity primary key, owner_id uuid not null references auth.users(id) on delete cascade,
 operation text not null, occurred_at timestamptz not null default now()
);
revoke all on app_private.agent_entries,app_private.agent_requests,app_private.agent_usage,app_private.agent_audit from public,anon,authenticated;
create function public.my_assistant_audit() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(a) order by id desc),'[]') from (select id,operation,occurred_at from app_private.agent_audit where owner_id=auth.uid() order by id desc limit 50)a
$$;
create function public.my_agent_observations(tid uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(a) order by "measuredOn" desc,id),'[]') from (
 select e.id,e.metric_id as "metricId",m.label,e.unit,e.measured_at as "measuredOn",e.value#>>'{}' as "textValue" from app_private.agent_entries e
 join public.tower_metrics m on m.id=e.metric_id join public.personal_towers t on t.id=e.tower_id
 where t.id=tid and t.owner_id=auth.uid() order by e.measured_at desc,e.id limit 50)a
$$;
revoke all on function public.my_agent_observations(uuid),public.my_assistant_audit() from public,anon,authenticated;
grant execute on function public.my_agent_observations(uuid),public.my_assistant_audit() to authenticated;

create function app_private.entry_rep(e app_private.agent_entries) returns jsonb language sql stable set search_path='' as $$
select jsonb_build_object('id',e.id,'towerId',e.tower_id,'measurementId',e.metric_id,'value',e.value,'unit',e.unit,'timestamp',e.measured_at,'source',e.source,'note',e.note)
$$;
revoke all on function app_private.entry_rep(app_private.agent_entries) from public,anon,authenticated;

create function public.assistant_entries(credential text,operation text,tid uuid,input jsonb,request_key text default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare g app_private.tower_assistants; usage app_private.agent_usage; req app_private.agent_requests;
m public.tower_metrics; e app_private.agent_entries; item jsonb; entries jsonb; result jsonb; receipt jsonb;
v jsonb; u text; n numeric; t timestamptz; maxrows integer; cursor_id uuid; hash bytea;
begin
 select * into g from app_private.tower_assistants where fingerprint=sha256(convert_to(credential,'UTF8')) and expires_at>now() for update;
 if not found then raise insufficient_privilege; end if;
 if operation not in ('list','create','bulk','edit','delete') or operation is null then raise check_violation; end if;
 if not((case operation when 'list' then 'read' when 'delete' then 'delete' else 'write' end)=any(g.scopes)) then raise exception 'Missing scope' using errcode='PT403'; end if;
 insert into app_private.agent_usage as a values(g.fingerprint,date_trunc('minute',now()),1) on conflict(fingerprint) do update set
 hits=case when a.window_start=excluded.window_start then a.hits+1 else 1 end,window_start=excluded.window_start returning * into usage;
 receipt:=jsonb_build_object('remaining',greatest(0,60-usage.hits),'reset',extract(epoch from usage.window_start+interval '1 minute')::bigint);
 if usage.hits>60 then return receipt||jsonb_build_object('limited',true); end if;
 perform 1 from public.personal_towers where id=tid and owner_id=g.owner_id for update;
 if not found then raise no_data_found; end if;
 if operation in ('create','bulk') then
  if request_key is null or length(request_key) not between 1 and 128 then raise check_violation; end if;
  hash:=sha256(convert_to(jsonb_build_array(tid,operation,input)::text,'UTF8'));
  select * into req from app_private.agent_requests r where r.fingerprint=g.fingerprint and r.request_key=assistant_entries.request_key;
  if found then
   if hash<>req.digest then return receipt||jsonb_build_object('conflict',true); end if;
   return receipt||jsonb_build_object('data',req.receipt);
  end if;
 end if;
 if operation='list' then
  maxrows:=coalesce((input->>'limit')::integer,50);cursor_id:=(input->>'cursor')::uuid;
  if maxrows not between 1 and 100 then raise check_violation; end if;
  with page as (select a as entry,a.id from app_private.agent_entries a where a.tower_id=tid and (cursor_id is null or a.id>cursor_id)
   and (input->>'from' is null or a.measured_at>=(input->>'from')::timestamptz) and (input->>'to' is null or a.measured_at<=(input->>'to')::timestamptz)
   order by a.id limit maxrows+1), numbered as (select app_private.entry_rep(p.entry) as row,p.id,row_number() over(order by p.id) i from page p)
  select jsonb_build_object('items',coalesce(jsonb_agg(row order by i) filter(where i<=maxrows),'[]'),'nextCursor',case when count(*)>maxrows then max(id::text) filter(where i=maxrows) end) into result from numbered;
 elsif operation='delete' then
  if input->'confirm' is distinct from 'true'::jsonb then raise check_violation; end if;
  delete from app_private.agent_entries where id=(input->>'id')::uuid and tower_id=tid returning * into strict e;
  result:=jsonb_build_object('id',e.id);
 else
  entries:=case when operation='bulk' then input->'items' else jsonb_build_array(input) end;
  if jsonb_typeof(entries) is distinct from 'array' or jsonb_array_length(entries) not between 1 and 100 then raise check_violation; end if;
  result:='[]';
  for item in select value from jsonb_array_elements(entries) loop
   if jsonb_typeof(item) is distinct from 'object' or item-array['measurementId','value','timestamp','source','note','id'] <> '{}'::jsonb then raise check_violation;end if;
   if operation='edit' then
    select * into strict e from app_private.agent_entries where id=(item->>'id')::uuid and tower_id=tid;
    item:=app_private.entry_rep(e)||item;
   end if;
   select * into strict m from public.tower_metrics where tower_id=tid and id=(item->>'measurementId')::uuid;
   v:=item->'value';t:=(item->>'timestamp')::timestamptz;
   if t is null or item->>'timestamp' !~ 'T.*(Z|[+-][0-9]{2}:[0-9]{2})$' or not isfinite(t) then raise check_violation; end if;
   if m.shape in ('text','qualitative') then
    if jsonb_typeof(v) is distinct from 'string' or not app_private.plain_text_is_valid(v#>>'{}',1,280) then raise check_violation; end if;
   elsif m.shape='complete_incomplete' then
    if jsonb_typeof(v) is distinct from 'boolean' then raise check_violation; end if;
   elsif m.shape='blood_pressure' then
    if jsonb_typeof(v) is distinct from 'object' or not(v ?& array['systolic','diastolic']) or v-array['systolic','diastolic']<>'{}'
    or jsonb_typeof(v->'systolic')<>'number' or jsonb_typeof(v->'diastolic')<>'number' or (v->>'systolic')::numeric not between 70 and 250 or (v->>'diastolic')::numeric not between 40 and 150 or (v->>'diastolic')::numeric>=(v->>'systolic')::numeric then raise check_violation; end if;
   else
    if jsonb_typeof(v) is distinct from 'number' then raise check_violation; end if;
    n:=(v#>>'{}')::numeric;
    if (m.shape in ('scale_1_5','rating') and (n not between 1 and 5 or n<>trunc(n))) or (m.shape='percent' and n not between 0 and 100) or (m.shape='hours' and n not between 0 and 24) or (m.shape='weight' and n not between 0.01 and 1000) or (m.shape='count' and (n not between 0 and 10000 or n<>trunc(n))) then raise check_violation; end if;
   end if;
   u:=coalesce(m.unit,case m.shape when 'hours' then 'h' when 'percent' then '%' when 'rating' then '1–5' when 'scale_1_5' then '1–5' when 'blood_pressure' then 'mmHg' else '1' end);
   if operation='edit' then
    update app_private.agent_entries set metric_id=m.id,value=v,unit=u,measured_at=t,note=item->>'note',source=item->>'source' where id=e.id returning * into e;
   else
    insert into app_private.agent_entries(tower_id,metric_id,value,unit,measured_at,note,source) values(tid,m.id,v,u,t,item->>'note',coalesce(item->>'source','assistant')) returning * into e;
   end if;
   result:=result||jsonb_build_array(app_private.entry_rep(e));
  end loop;
  result:=case when operation='bulk' then jsonb_build_object('items',result) else result->0 end;
 end if;
 if operation in ('create','bulk') then insert into app_private.agent_requests values(g.owner_id,g.fingerprint,request_key,hash,result);end if;
 insert into app_private.agent_audit(owner_id,operation) values(g.owner_id,'entries.'||operation);
 return receipt||jsonb_build_object('data',result);
end $$;
revoke all on function public.assistant_entries(text,text,uuid,jsonb,text) from public,anon,authenticated;
grant execute on function public.assistant_entries(text,text,uuid,jsonb,text) to anon;
commit;
