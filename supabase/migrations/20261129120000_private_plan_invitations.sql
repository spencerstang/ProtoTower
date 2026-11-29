begin;
create table app_private.tower_invitations(
 id uuid primary key default gen_random_uuid(),tower_id uuid not null references public.personal_towers(id) on delete cascade,
 recipient text not null check(length(recipient) between 3 and 254),plan jsonb not null,
 created_at timestamptz not null default now(),unique(tower_id,recipient)
);
create index tower_invitation_recipient on app_private.tower_invitations(recipient);
revoke all on app_private.tower_invitations from public,anon,authenticated;

create function public.received_tower_plans() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',i.id,'plan',i.plan) order by i.created_at desc),'[]')
 from app_private.tower_invitations i join auth.users u on u.id=auth.uid() and u.email_confirmed_at is not null and lower(u.email)=i.recipient
$$;
create function public.manage_plan_invitation(tid uuid,op text,email text default null,invitation uuid default null,confirmed boolean default false)
returns jsonb language plpgsql security definer set search_path='' as $$
declare entry app_private.tower_invitations; snapshot jsonb;
begin
 perform 1 from public.personal_towers where id=tid and owner_id=auth.uid() for update;if not found then raise no_data_found;end if;
 if op='list' then return (select coalesce(jsonb_agg(jsonb_build_object('id',id,'email',recipient,'createdAt',created_at) order by created_at),'[]') from app_private.tower_invitations where tower_id=tid);end if;
 if confirmed is distinct from true then raise check_violation;end if;
 if op='invite' then
  if email is null or length(email)>254 or trim(email) !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' then raise check_violation;end if;
  snapshot:=public.tower_public_preview(tid);
  if jsonb_array_length(snapshot->'protocols')<2 then raise check_violation;end if;
  insert into app_private.tower_invitations(tower_id,recipient,plan) values(tid,lower(trim(email)),snapshot)
  on conflict(tower_id,recipient) do update set plan=excluded.plan returning * into entry;
  return jsonb_build_object('id',entry.id,'email',entry.recipient,'createdAt',entry.created_at);
 elsif op='revoke' then
  delete from app_private.tower_invitations where tower_id=tid and id=invitation returning * into strict entry;return jsonb_build_object('id',entry.id);
 end if;raise check_violation;
end $$;
revoke all on function public.received_tower_plans(),public.manage_plan_invitation(uuid,text,text,uuid,boolean) from public,anon,authenticated;
grant execute on function public.received_tower_plans(),public.manage_plan_invitation(uuid,text,text,uuid,boolean) to authenticated;
-- Retain the common validation, audit trail, OAuth grant identity and retry handling for each new action.
do $migration$
declare src text:=pg_get_functiondef('public.assistant_resource(text,text,text,uuid,uuid,jsonb,text)'::regprocedure);
begin
 if position('elsif kind=''sharing'' and verb=''get''' in src)=0 then raise exception 'Missing sharing branch';end if;
 src:=replace(src,'''reorder'',''export'')','''reorder'',''export'',''invitations'',''received_plans'')');
 src:=replace(src,'when kind=''sharing'' then ''share''','when kind in (''sharing'',''invitations'') then ''share''');
 src:=replace(src,'(''me'',''towers'',''export'')','(''me'',''towers'',''export'',''received_plans'')');
 src:=replace(src,'elsif kind=''sharing'' and verb=''get'' then', $new$
 elsif kind='received_plans' and verb='get' then
  perform set_config('request.jwt.claim.sub',g.owner_id::text,true);
  result:=public.received_tower_plans();
 elsif kind='invitations' and verb in ('post','delete','get') then
  perform set_config('request.jwt.claim.sub',g.owner_id::text,true);
  result:=public.manage_plan_invitation(tid,case verb when 'post' then 'invite' when 'delete' then 'revoke' else 'list' end,input->>'email',child,input->'confirm'='true'::jsonb);
 elsif kind='sharing' and verb='get' then$new$);
 src:=replace(src,' if saved is not null and result is null then',$page$
 if kind in ('received_plans','invitations') and verb='get' then
  lim:=coalesce((input->>'limit')::int,50);cur:=(input->>'cursor')::uuid;
  if lim not between 1 and 100 then raise check_violation;end if;
  with page as (select value as item from jsonb_array_elements(result) where cur is null or (value->>'id')::uuid>cur order by value->>'id' limit lim+1),
  numbered as (select item,row_number() over(order by item->>'id') as n from page)
  select jsonb_build_object('items',coalesce(jsonb_agg(item order by n) filter(where n<=lim),'[]'),'nextCursor',case when count(*)>lim then max(item->>'id') filter(where n=lim) end) into result from numbered;
 end if;
 if saved is not null and result is null then$page$);
 execute src;
end $migration$;
commit;
