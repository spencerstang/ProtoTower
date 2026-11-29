begin;
alter table public.personal_towers add column goal_text text check(goal_text is null or app_private.plain_text_is_valid(goal_text,1,280)),add column target_date date,add column lifecycle text not null default 'active' check(lifecycle in ('active','completed','archived'));
alter table public.tower_protocols add column started_on date,add column stopped_on date,add check(stopped_on is null or (started_on is not null and stopped_on>=started_on));
alter table public.tower_metrics add column target jsonb,add column frequency text check(frequency is null or frequency in ('daily','weekly','biweekly','monthly','quarterly','annually'));
create table app_private.tower_journal(id uuid primary key default gen_random_uuid(),tower_id uuid not null references public.personal_towers(id) on delete cascade,body text not null check(app_private.plain_text_is_valid(body,1,280)),milestone boolean not null default false,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
revoke all on app_private.tower_journal from public,anon,authenticated;

create function app_private.resource_items(tid uuid,kind text) returns table(id uuid,item jsonb) language sql stable set search_path='' as $$
 select p.id,jsonb_build_object('id',p.id,'name',p.title,'instructions',p.how_to,'position',p.position,'personalNote',p.personal_note,'startedOn',p.started_on,'stoppedOn',p.stopped_on,'createdAt',p.created_at)
 from public.tower_protocols p where p.tower_id=tid and $2='protocols'
 union all
 select m.id,jsonb_build_object('id',m.id,'name',m.label,'unit',m.unit,'shape',m.shape,'type',case when m.shape in ('text','qualitative') then 'text' when m.shape='complete_incomplete' then 'boolean' when m.shape in ('scale_1_5','rating') then 'scale' when m.shape='blood_pressure' then 'blood_pressure' else 'numeric' end,'position',m.position,'target',m.target,'frequency',m.frequency,'createdAt',m.created_at)
 from public.tower_metrics m where m.tower_id=tid and $2='measurements'
 union all
 select j.id,jsonb_build_object('id',j.id,'text',j.body,'createdAt',j.created_at,'updatedAt',j.updated_at) from app_private.tower_journal j where j.tower_id=tid and (($2='milestones' and j.milestone) or ($2='notes' and not j.milestone))
$$;
revoke all on function app_private.resource_items(uuid,text) from public,anon,authenticated;
create function app_private.tower_detail(t public.personal_towers) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('id',t.id,'name',t.title,'goal',coalesce(t.goal_text,t.title),'description',t.definition,'category',t.category,'targetDate',t.target_date,'status',t.lifecycle,'createdAt',t.created_at,'updatedAt',t.updated_at,
 'protocols',(select coalesce(jsonb_agg(item order by (item->>'position')::integer),'[]') from app_private.resource_items(t.id,'protocols')),
 'libraryProtocols',(select coalesce(jsonb_agg(jsonb_build_object('id',v.protocol_id,'version',v.version,'name',v.title,'instructions',v.summary,'personalNote',i.personal_note) order by i.position),'[]') from public.personal_tower_items i join public.protocol_versions v on v.protocol_id=i.protocol_id and v.version=i.protocol_version where i.tower_id=t.id),
 'measurements',(select coalesce(jsonb_agg(item order by (item->>'position')::integer),'[]') from app_private.resource_items(t.id,'measurements')),
 'notes',(select coalesce(jsonb_agg(item order by id),'[]') from app_private.resource_items(t.id,'notes')),
 'sharing',jsonb_build_object('public',exists(select 1 from public.public_tower_editions p where p.id=t.id),'attribution',t.identity_mode))
$$;
revoke all on function app_private.tower_detail(public.personal_towers) from public,anon,authenticated;

create function public.assistant_resource(credential text,kind text,verb text,tid uuid,child uuid,input jsonb,request_key text default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare g app_private.tower_assistants; t public.personal_towers; scope text; receipt jsonb; result jsonb; req app_private.agent_requests; hash bytea; usage app_private.agent_usage;
saved uuid; pos integer; m public.tower_metrics; ord jsonb; lim integer; cur uuid; day date; total integer;
begin
 select * into g from app_private.tower_assistants where fingerprint=sha256(convert_to(credential,'UTF8')) and expires_at>now() for update;
 if not found then raise insufficient_privilege;end if;
 if kind not in ('me','towers','protocols','measurements','notes','outcomes','milestones','sharing','archive','restore','start','stop','reorder','export') or verb not in ('get','post','patch','delete') then raise check_violation;end if;
 scope:=case when verb='get' then 'read' when kind='sharing' then 'share' when verb='delete' then 'delete' else 'write' end;
 if not(scope=any(g.scopes)) then raise exception 'Missing scope' using errcode='PT403';end if;
 if (verb='delete' or (kind='sharing' and verb<>'get')) and input->'confirm' is distinct from 'true'::jsonb then raise check_violation;end if;
 insert into app_private.agent_usage as a values(g.fingerprint,date_trunc('minute',now()),1) on conflict(fingerprint) do update set hits=case when a.window_start=excluded.window_start then a.hits+1 else 1 end,window_start=excluded.window_start returning * into usage;
 receipt:=jsonb_build_object('remaining',greatest(0,60-usage.hits),'reset',extract(epoch from usage.window_start+interval '1 minute')::bigint);
 if usage.hits>60 then return receipt||jsonb_build_object('limited',true);end if;
 if verb='post' then
  if request_key is null or length(request_key) not between 1 and 128 then raise check_violation;end if;
  hash:=sha256(convert_to(jsonb_build_array(verb,kind,tid,child,input)::text,'UTF8'));
  select * into req from app_private.agent_requests r where r.fingerprint=g.fingerprint and r.request_key=assistant_resource.request_key;
  if found then if hash<>req.digest then return receipt||jsonb_build_object('conflict',true);end if;return receipt||jsonb_build_object('data',req.receipt);end if;
 end if;
 if tid is not null then select * into strict t from public.personal_towers where id=tid and owner_id=g.owner_id for update;
 elsif kind not in ('me','towers','export') then raise no_data_found;end if;
 if kind='me' and verb='get' then
 select jsonb_build_object('id',g.owner_id,'timeZone',coalesce(u.raw_user_meta_data->>'time_zone','UTC'),'plan','free') into result from auth.users u where u.id=g.owner_id;
 elsif kind='export' and verb='get' then
 select jsonb_build_object('id',g.owner_id,'towers',coalesce(jsonb_agg(app_private.tower_detail(a)||jsonb_build_object('milestones',(select coalesce(jsonb_agg(item),'[]') from app_private.resource_items(a.id,'milestones')),'entries',(select coalesce(jsonb_agg(app_private.entry_rep(e)),'[]') from app_private.agent_entries e where e.tower_id=a.id),'checkins',(select coalesce(jsonb_agg(to_jsonb(c)-'owner_id'||jsonb_build_object('responses',(select coalesce(jsonb_agg(to_jsonb(r)),'[]') from public.tower_checkin_responses r where r.checkin_id=c.id),'protocolMarks',(select coalesce(jsonb_agg(to_jsonb(k)),'[]') from public.tower_checkin_protocol_marks k where k.checkin_id=c.id))),'[]') from public.tower_checkins c where c.tower_id=a.id),'observations',(select coalesce(jsonb_agg(to_jsonb(o)-'owner_id'),'[]') from public.tower_measurement_observations o where o.tower_id=a.id)) order by a.id),'[]')) into result from public.personal_towers a where a.owner_id=g.owner_id;
 elsif kind='towers' and verb='get' and tid is not null then result:=app_private.tower_detail(t);
 elsif verb='get' and kind in ('towers','protocols','measurements','notes','milestones') then
 lim:=coalesce((input->>'limit')::integer,50);cur:=(input->>'cursor')::uuid;if lim not between 1 and 100 then raise check_violation;end if;
 with items as (select a.id,jsonb_build_object('id',a.id,'name',a.title,'goal',coalesce(a.goal_text,a.title),'status',a.lifecycle,'category',a.category) as item from public.personal_towers a where kind='towers' and a.owner_id=g.owner_id union all select r.id,r.item from app_private.resource_items(tid,kind) r), page as (select * from items where cur is null or id>cur order by id limit lim+1), numbered as (select *,row_number() over(order by id) i from page)
 select jsonb_build_object('items',coalesce(jsonb_agg(item order by i) filter(where i<=lim),'[]'),'nextCursor',case when count(*)>lim then max(id::text) filter(where i=lim) end) into result from numbered;
 elsif kind='towers' and verb='post' and tid is null then
 perform pg_advisory_xact_lock(hashtextextended(g.owner_id::text,0));
 if (select count(*) from public.personal_towers where owner_id=g.owner_id)>=12 or jsonb_typeof(input->'protocols') is distinct from 'array' or jsonb_array_length(input->'protocols')<2 then raise check_violation;end if;
 insert into public.personal_towers(owner_id,title,goal_text,definition,target_date,category) values(g.owner_id,input->>'name',input->>'goal',input->>'description',(input->>'targetDate')::date,input->>'category') returning * into t;
 perform app_private.replace_tower_setup(t.id,input->'protocols',input->'measurements',20);
 result:=app_private.tower_detail(t);
 elsif kind='towers' and verb='delete' then delete from public.personal_towers where id=t.id returning id into strict saved;result:=jsonb_build_object('id',saved);
 elsif (kind='towers' and verb='patch') or (kind in ('archive','restore') and verb='post') then
 update public.personal_towers set title=coalesce(input->>'name',title),goal_text=case when input?'goal' then input->>'goal' else goal_text end,definition=case when input?'description' then input->>'description' else definition end,target_date=case when input?'targetDate' then (input->>'targetDate')::date else target_date end,lifecycle=case kind when 'archive' then 'archived' when 'restore' then 'active' else coalesce(input->>'status',lifecycle) end,revision=revision+1,updated_at=now() where id=t.id returning * into strict t;result:=app_private.tower_detail(t);
 elsif kind in ('notes','milestones') and verb='post' then
 insert into app_private.tower_journal(tower_id,body,milestone) values(t.id,input->>'text',kind='milestones') returning id into saved;
 elsif kind='notes' and verb='patch' then update app_private.tower_journal set body=input->>'text',updated_at=now() where tower_id=t.id and id=child and not milestone returning id into strict saved;
 elsif kind='notes' and verb='delete' then delete from app_private.tower_journal where tower_id=t.id and id=child and not milestone returning id into strict saved;
 elsif kind='protocols' and verb='post' then
 select coalesce(max(position),0)+1 into pos from public.tower_protocols where tower_id=t.id;
 insert into public.tower_protocols(tower_id,position,title,how_to,personal_note) values(t.id,pos,input->>'name',input->>'instructions',input->>'personalNote') returning id into saved;
 elsif kind='protocols' and verb='patch' then
 update public.tower_protocols set title=coalesce(input->>'name',title),how_to=coalesce(input->>'instructions',how_to),personal_note=case when input?'personalNote' then input->>'personalNote' else personal_note end where tower_id=t.id and id=child returning id into strict saved;
 elsif kind='protocols' and verb='delete' then
 if (select count(*) from public.tower_protocols where tower_id=t.id)<=2 then raise check_violation;end if;
 delete from public.tower_protocols where tower_id=t.id and id=child returning id,position into strict saved,pos;
 update public.tower_protocols set position=position-1 where tower_id=t.id and position>pos;
 elsif kind in ('start','stop') and verb='post' then day:=coalesce((input->>'date')::date,(now() at time zone 'UTC')::date);
 update public.tower_protocols set started_on=case when kind='start' then day else started_on end,stopped_on=case when kind='stop' then day end where tower_id=t.id and id=child returning id into strict saved;
 elsif kind='reorder' and verb='post' then
 ord:=input->'ids';select count(*) into total from public.tower_protocols where tower_id=t.id;
 if jsonb_typeof(ord) is distinct from 'array' or jsonb_array_length(ord)<>total or (select count(distinct v) from jsonb_array_elements_text(ord) v)<>total then raise check_violation;end if;
 set constraints public.tower_protocols_position_unique deferred;
 update public.tower_protocols p set position=i.n from jsonb_array_elements_text(ord) with ordinality as i(id,n) where p.tower_id=t.id and p.id=i.id::uuid;
 get diagnostics pos=row_count;if pos<>total then raise check_violation;end if;result:=jsonb_build_object('ids',ord);
 elsif kind='measurements' and verb='post' then
 select coalesce(max(position),0)+1 into pos from public.tower_metrics where tower_id=t.id;
 insert into public.tower_metrics(tower_id,position,kind,shape,label,unit,target,frequency) values(t.id,pos,case when input->>'type'='boolean' then 'final' else 'ongoing' end,case input->>'type' when 'boolean' then 'complete_incomplete' when 'scale' then 'rating' when 'text' then 'text' when 'numeric' then 'number' end,input->>'name',input->>'unit',input->'target',input->>'frequency') returning id into saved;
 elsif kind='measurements' and verb='patch' then
 update public.tower_metrics set label=coalesce(input->>'name',label),unit=case when input?'unit' then input->>'unit' else unit end,target=case when input?'target' then input->'target' else target end,frequency=case when input?'frequency' then input->>'frequency' else frequency end where tower_id=t.id and id=child returning id into strict saved;
 elsif kind='measurements' and verb='delete' then
 select * into strict m from public.tower_metrics where tower_id=t.id and id=child;
 if m.kind='final' and not exists(select 1 from public.tower_metrics where tower_id=t.id and id<>child and kind='final') then raise check_violation;end if;
 delete from public.tower_metrics where id=m.id returning id into saved;
 update public.tower_metrics set position=position-1 where tower_id=t.id and position>m.position;
 elsif kind='sharing' and verb='get' then result:=app_private.tower_detail(t)->'sharing';
 elsif kind='sharing' and verb='patch' then
 -- Only the key-derived owner is allowed to invoke the existing publication rules.
 perform set_config('request.jwt.claim.sub',g.owner_id::text,true);
 if jsonb_typeof(input->'public') is distinct from 'boolean' then raise check_violation;end if;
 perform public.manage_tower_publication(t.id,t.revision,case when (input->>'public')::boolean then 'publish' else 'unpublish' end,coalesce(input->>'category',t.category),coalesce(input->>'attribution','anonymous'));
 select * into t from public.personal_towers where id=tid;result:=app_private.tower_detail(t)->'sharing';
 elsif kind='outcomes' and verb='get' then
 select jsonb_build_object('series',coalesce(jsonb_agg(jsonb_build_object('measurementId',a.id,'name',a.label,'points',(
 select coalesce(jsonb_agg(point order by at),'[]') from (select e.measured_at at,jsonb_build_object('timestamp',e.measured_at,'value',e.value,'unit',e.unit) point from app_private.agent_entries e where e.metric_id=a.id union all select c.period_date::timestamptz,jsonb_build_object('timestamp',c.period_date::timestamptz,'value',coalesce(r.numeric_value,r.text_value,r.completion),'unit',a.unit) from public.tower_checkin_responses r join public.tower_checkins c on c.id=r.checkin_id where r.metric_id=a.id and not r.skipped) points)) order by a.position),'[]'),
 'checkinCount',(select count(*) from public.tower_checkins c where c.tower_id=t.id),'milestones',(select coalesce(jsonb_agg(item order by id),'[]') from app_private.resource_items(t.id,'milestones'))) into result from public.tower_metrics a where a.tower_id=t.id;
 else raise check_violation;end if;
 if saved is not null and result is null then
 if verb='delete' then result:=jsonb_build_object('id',saved);else select item into strict result from app_private.resource_items(t.id,case when kind in ('start','stop') then 'protocols' else kind end) r where r.id=saved;end if;
 end if;
 if result is null then raise no_data_found;end if;
 if verb<>'get' and kind in ('protocols','measurements','reorder','start','stop') then update public.personal_towers set revision=revision+1,updated_at=now() where id=t.id;end if;
 if verb='post' then insert into app_private.agent_requests values(g.owner_id,g.fingerprint,request_key,hash,result);end if;
 insert into app_private.agent_audit(owner_id,operation) values(g.owner_id,kind||'.'||verb);
 return receipt||jsonb_build_object('data',result);
end $$;
revoke all on function public.assistant_resource(text,text,text,uuid,uuid,jsonb,text) from public,anon,authenticated;
grant execute on function public.assistant_resource(text,text,text,uuid,uuid,jsonb,text) to anon;
commit;
