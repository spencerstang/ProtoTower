begin;
create table app_private.tower_plan_locks(tower_id uuid primary key references public.personal_towers(id) on delete cascade,
 locked_at timestamptz not null default now());
create table app_private.tower_variants(tower_id uuid primary key references public.personal_towers(id) on delete cascade,
 parent uuid references public.personal_towers(id) on delete set null);
revoke all on app_private.tower_plan_locks,app_private.tower_variants from public,anon,authenticated;

-- A successful external adoption writes this durable lock in the same transaction as the copy.
create table app_private.tower_adoptions (
 source_id uuid references public.personal_towers on delete cascade,
 adopter uuid references auth.users on delete cascade,
 copy_id uuid references public.personal_towers on delete set null,
 primary key(source_id,adopter)
);
create table app_private.tower_corrections (
 id uuid primary key default gen_random_uuid(),
 tower_id uuid not null references public.personal_towers on delete cascade,
 target_field text not null check(target_field in ('title','goal_text','how_to','protocol_title','label')),
 target_id uuid not null, original text not null, replacement text not null,
 status text not null default 'pending' check(status in ('pending','applying','approved','declined')),
 created_at timestamptz not null default now(), reviewed_at timestamptz
);
revoke all on app_private.tower_adoptions,app_private.tower_corrections from public,anon,authenticated;
create function app_private.guard_shared_definition() returns trigger language plpgsql security definer set search_path='' as $$
declare prior jsonb; updated jsonb; tid uuid; omit text[]; field text;
begin
 if tg_op<>'INSERT' then prior:=to_jsonb(old);end if;
 if tg_op<>'DELETE' then updated:=to_jsonb(new);end if;
 if tg_table_name='personal_towers' then tid:=old.id;
 else tid:=coalesce(prior->>'tower_id',updated->>'tower_id')::uuid;
  -- Serialize a child edit with the first adoption. Parent deletion cascades are allowed.
  perform 1 from public.personal_towers where id=tid for update;
  if not found then if tg_op='DELETE' then return old;end if;return new;end if;
 end if;
 if exists(select 1 from app_private.tower_plan_locks where tower_id=tid) then
  if tg_table_name='tower_metrics' and tg_op='INSERT' and updated->>'kind'='ongoing' and updated->>'target' is null
    and (updated->>'position')::int > (select coalesce(max(position),0) from public.tower_metrics where tower_id=tid) then return new;end if;
  if tg_op<>'UPDATE' then raise exception 'Create a tower variant to change an adopted plan' using errcode='PT409';end if;
  omit:=case tg_table_name when 'personal_towers' then array['category','audience','identity_mode','revision','updated_at','lifecycle']
    when 'tower_protocols' then array['personal_note','started_on','stopped_on']
    when 'personal_tower_items' then array['personal_note'] else '{}'::text[] end;
  prior:=prior-omit;updated:=updated-omit;
  for field in select case when target_field='protocol_title' then 'title' else target_field end
   from app_private.tower_corrections where tower_id=tid and status='applying'
   and target_id=(prior->>'id')::uuid and original=prior->>(case when target_field='protocol_title' then 'title' else target_field end)
   and replacement=updated->>(case when target_field='protocol_title' then 'title' else target_field end)
  loop prior:=prior-field;updated:=updated-field;end loop;
  if prior is distinct from updated then raise exception 'Create a tower variant to change an adopted plan' using errcode='PT409';end if;
 end if;
 if tg_op='DELETE' then return old;end if;return new;
end $$;
create trigger guard_tower_plan before update on public.personal_towers for each row execute function app_private.guard_shared_definition();
create trigger guard_tower_blocks before insert or update or delete on public.tower_protocols for each row execute function app_private.guard_shared_definition();
create trigger guard_tower_library before insert or update or delete on public.personal_tower_items for each row execute function app_private.guard_shared_definition();
create trigger guard_tower_measures before insert or update or delete on public.tower_metrics for each row execute function app_private.guard_shared_definition();
create trigger guard_starter_measure before insert or update or delete on public.starter_outcome_metrics for each row execute function app_private.guard_shared_definition();

create function app_private.sync_public_group() returns trigger language plpgsql security definer set search_path='' as $$
begin
 update public.public_tower_editions set category=new.category where id=new.id and category is distinct from new.category;
 return new;
end $$;
create trigger sync_public_tower_group after update of category on public.personal_towers for each row
when (old.category is distinct from new.category) execute function app_private.sync_public_group();

create function public.tower_edit_policy(tid uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('locked',exists(select from app_private.tower_plan_locks where tower_id=t.id),'parent',v.parent)
 from public.personal_towers t left join app_private.tower_variants v on v.tower_id=t.id where t.id=tid and t.owner_id=auth.uid()
$$;

create function public.create_tower_variant(tid uuid,expected_revision bigint,variant_name text) returns uuid
language plpgsql security definer set search_path='' as $$
declare t public.personal_towers; dest uuid; uid uuid:=auth.uid();
begin
 if uid is null then raise insufficient_privilege;end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,0));
 select * into strict t from public.personal_towers where id=tid and owner_id=uid for update;
 if t.revision is distinct from expected_revision then raise exception 'Tower changed' using errcode='40001';end if;
 if variant_name is null or not app_private.tower_title_is_valid(variant_name) then raise check_violation;end if;
 if (select count(*) from public.personal_towers where owner_id=uid)>=12 then raise check_violation using message='Tower limit reached';end if;
 insert into public.personal_towers(owner_id,title,definition,cadence,custom_dates,category,intent_text,starter_match_key,goal_text,target_date,audience,identity_mode)
 values(uid,variant_name,t.definition,t.cadence,t.custom_dates,t.category,t.intent_text,t.starter_match_key,coalesce(t.goal_text,t.title),t.target_date,'private','named') returning id into dest;
 insert into public.tower_protocols(tower_id,position,title,how_to,source_protocol_id,source_protocol_version,personal_note)
 select dest,position,title,how_to,source_protocol_id,source_protocol_version,personal_note from public.tower_protocols where tower_id=tid;
 insert into public.personal_tower_items(tower_id,position,protocol_id,protocol_version,personal_note)
 select dest,position,protocol_id,protocol_version,personal_note from public.personal_tower_items where tower_id=tid;
 insert into public.tower_metrics(tower_id,position,kind,shape,label,preset_key,unit,target,frequency)
 select dest,position,kind,shape,label,preset_key,unit,target,frequency from public.tower_metrics where tower_id=tid;
 insert into public.starter_outcome_metrics(tower_id,label) select dest,label from public.starter_outcome_metrics where tower_id=tid;
 insert into app_private.tower_variants values(dest,tid);
 return dest;
end $$;
revoke all on function public.tower_edit_policy(uuid),public.create_tower_variant(uuid,bigint,text),app_private.guard_shared_definition(),app_private.sync_public_group() from public,anon,authenticated;
grant execute on function public.tower_edit_policy(uuid),public.create_tower_variant(uuid,bigint,text) to authenticated;

-- Compare the published/invited projection with the current plan without granting read access to private details.
do $ddl$
declare body text;
begin
 select prosrc into strict body from pg_proc where oid='public.tower_public_preview(uuid)'::regprocedure;
 if position('and t.owner_id=(select auth.uid())' in body)=0 then raise exception 'Unexpected preview definition';end if;
 execute format('create function app_private.adoptable_preview(tid uuid) returns jsonb language sql stable set search_path='''' as %L',
 replace(body,'and t.owner_id=(select auth.uid())',''));
end $ddl$;
revoke all on function app_private.adoptable_preview(uuid) from public,authenticated,anon;

create function public.adopt_tower(reference_id uuid, private_invitation boolean, reviewed_plan jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); tid uuid; source public.personal_towers; snapshot jsonb; dest uuid; group_key text;
begin
 if uid is null then raise insufficient_privilege;end if;
 if private_invitation then
  select i.tower_id into strict tid from app_private.tower_invitations i join auth.users u
   on u.id=uid and u.email_confirmed_at is not null and lower(u.email)=i.recipient where i.id=reference_id;
 else tid:=reference_id;end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,0));
 select * into strict source from public.personal_towers where id=tid for update;
 if private_invitation then
  select i.plan into strict snapshot from app_private.tower_invitations i join auth.users u
   on u.id=uid and u.email_confirmed_at is not null and lower(u.email)=i.recipient where i.id=reference_id;
 else
  select jsonb_build_object('title',title,'protocols',protocols,'measures',measures),category into strict snapshot,group_key from public.public_tower_editions where id=tid;
 end if;
 if uid=source.owner_id then return tid;end if;
 select copy_id into dest from app_private.tower_adoptions where source_id=tid and adopter=uid;
 if dest is not null then return dest;end if;
 if reviewed_plan is distinct from snapshot or snapshot is distinct from app_private.adoptable_preview(tid) then
  raise exception 'Source changed. The author must share the current plan.' using errcode='40001';
 end if;
 if (select count(*) from public.personal_towers where owner_id=uid)>=12 then raise check_violation using message='Tower limit reached';end if;
 insert into public.personal_towers(owner_id,title,category) values(uid,snapshot->>'title',group_key) returning id into dest;
 insert into public.tower_protocols(tower_id,position,title,how_to)
 select dest,n,p->>'title',p->>'howTo' from jsonb_array_elements(snapshot->'protocols') with ordinality parts(p,n);
 -- Shared plans expose measurement labels only. Private targets, values and notes stay with their owner.
 insert into public.tower_metrics(tower_id,position,kind,shape,label)
 select dest,n,coalesce(m.kind,'final'),coalesce(m.shape,'text'),shared.label
 from jsonb_array_elements_text(snapshot->'measures') with ordinality shared(label,n)
 left join public.tower_metrics m on m.tower_id=tid and m.position=n and m.label=shared.label;
 insert into app_private.tower_adoptions values(tid,uid,dest) on conflict(source_id,adopter) do update set copy_id=excluded.copy_id;
 insert into app_private.tower_plan_locks(tower_id) values(tid) on conflict do nothing;
 return dest;
end $$;

create function public.request_tower_correction(tid uuid,field_name text,row_id uuid,old_text text,new_text text) returns uuid
language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 perform 1 from public.personal_towers where id=tid and owner_id=auth.uid() for update;
 if not found or not exists(select from app_private.tower_plan_locks where tower_id=tid) then raise no_data_found;end if;
 if new_text is null or old_text=new_text or not app_private.plain_text_is_valid(new_text,1,280)
 or not (case when field_name in ('title','goal_text') then exists(select from public.personal_towers t where t.id=tid and row_id=tid and to_jsonb(t)->>field_name=old_text)
 when field_name in ('protocol_title','how_to') then exists(select from public.tower_protocols p where p.tower_id=tid and p.id=row_id and (case when field_name='how_to' then p.how_to else p.title end)=old_text)
 when field_name='label' then exists(select from public.tower_metrics m where m.tower_id=tid and m.id=row_id and m.label=old_text) else false end)
 then raise check_violation;end if;
 insert into app_private.tower_corrections(tower_id,target_field,target_id,original,replacement) values(tid,field_name,row_id,old_text,new_text) returning id into result;
 return result;
end $$;

-- Only a trusted administrator may apply a queued, exact replacement.
create function public.review_tower_correction(request_id uuid,approve boolean) returns void
language plpgsql security definer set search_path='' as $$
declare r app_private.tower_corrections; rel regclass; field text; affected int;
begin
 select * into strict r from app_private.tower_corrections where id=request_id and status='pending' for update;
 perform 1 from public.personal_towers where id=r.tower_id for update;
 if approve then
  update app_private.tower_corrections set status='applying' where id=r.id;
  rel:=case when r.target_field in ('title','goal_text') then 'public.personal_towers'::regclass when r.target_field='label' then 'public.tower_metrics'::regclass else 'public.tower_protocols'::regclass end;
  field:=case when r.target_field='protocol_title' then 'title' else r.target_field end;
  execute format('update %s set %I=$1 where id=$2 and %I=$3',rel,field,field) using r.replacement,r.target_id,r.original;
  get diagnostics affected=row_count;
  if affected<>1 then raise exception 'Original wording changed' using errcode='40001';end if;
  update public.personal_towers set revision=revision+1,updated_at=now() where id=r.tower_id;
 end if;
 update app_private.tower_corrections set status=case when approve then 'approved' else 'declined' end,reviewed_at=now() where id=r.id;
end $$;
revoke all on function public.adopt_tower(uuid,boolean,jsonb),public.request_tower_correction(uuid,text,uuid,text,text),public.review_tower_correction(uuid,boolean) from public,anon,authenticated;
grant execute on function public.adopt_tower(uuid,boolean,jsonb),public.request_tower_correction(uuid,text,uuid,text,text) to authenticated;
grant execute on function public.review_tower_correction(uuid,boolean) to service_role;

create function public.append_optional_measure(tid uuid, expected_revision bigint, measure_label text, measure_shape text) returns void
language plpgsql security definer set search_path='' as $$
declare t public.personal_towers;
begin
 select * into strict t from public.personal_towers where id=tid and owner_id=auth.uid() for update;
 if t.revision<>expected_revision then raise serialization_failure;end if;
 if measure_shape is null or measure_shape not in ('text','number','rating') then raise check_violation;end if;
 insert into public.tower_metrics(tower_id,position,kind,shape,label)
 select tid,coalesce(max(position),0)+1,'ongoing',measure_shape,measure_label from public.tower_metrics where tower_id=tid;
 update public.personal_towers set revision=revision+1,updated_at=now() where id=tid;
end $$;
revoke all on function public.append_optional_measure(uuid,bigint,text,text) from public,anon,authenticated;
grant execute on function public.append_optional_measure(uuid,bigint,text,text) to authenticated;

do $bridge$
declare src text:=pg_get_functiondef('public.assistant_resource(text,text,text,uuid,uuid,jsonb,text)'::regprocedure);
begin
 if position('elsif kind=''comparison_start''' in src)=0 then raise exception 'Unexpected assistant schema';end if;
 src:=replace(src,'''protocol_feedback'') or verb not in','''protocol_feedback'',''variant'',''edit_policy'',''adoption'',''correction'') or verb not in');
 src:=replace(src,'''protocol_feedback'') then raise no_data_found','''protocol_feedback'',''adoption'') then raise no_data_found');
 src:=replace(src,'elsif kind=''comparison_start'' and verb=''post'' then',$action$
 elsif kind='adoption' and verb='post' then
  perform set_config('request.jwt.claim.sub',g.owner_id::text,true);
  result:=jsonb_build_object('towerId',public.adopt_tower((input->>'referenceId')::uuid,(input->>'privateInvitation')::boolean,input->'plan'));
 elsif kind='correction' and verb='post' then
  perform set_config('request.jwt.claim.sub',g.owner_id::text,true);
  result:=jsonb_build_object('requestId',public.request_tower_correction(tid,input->>'field',(input->>'rowId')::uuid,input->>'original',input->>'replacement'));
 elsif kind='edit_policy' and verb='get' then
  perform set_config('request.jwt.claim.sub',g.owner_id::text,true);result:=public.tower_edit_policy(tid);
 elsif kind='variant' and verb='post' then
  perform set_config('request.jwt.claim.sub',g.owner_id::text,true);
  result:=jsonb_build_object('towerId',public.create_tower_variant(tid,t.revision,input->>'name'),'parent',tid);
 elsif kind='comparison_start' and verb='post' then$action$);
 execute src;
end $bridge$;
commit;
