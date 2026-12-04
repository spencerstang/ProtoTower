begin;

-- Only reviewed catalog migrations can supply Penny's evidence. Members can affect only their own attempt.
create table app_private.comparison_goals (
  slug text primary key, content jsonb not null,
  check (content->>'slug'=slug and jsonb_array_length(content->'arms')=2)
);
create table app_private.comparison_attempts (
  tower_id uuid primary key references public.personal_towers on delete cascade,
  owner_id uuid not null references auth.users on delete cascade,
  goal text not null references app_private.comparison_goals, arm text not null,
  due date not null, outcome text check(outcome in ('met','partial','missed','stopped')),
  adapted boolean not null default false, declared_change boolean not null default false,
  unique(owner_id,goal,arm)
);
create index comparison_counts_idx on app_private.comparison_attempts(goal,arm);
revoke all on app_private.comparison_goals, app_private.comparison_attempts from public, anon, authenticated;

create function public.comparison_catalog() returns jsonb
language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(g.content || jsonb_build_object('arms',(
    select jsonb_agg(a.item || jsonb_build_object('counts',to_jsonb(stats)) order by a.ord)
    from jsonb_array_elements(g.content->'arms') with ordinality a(item,ord)
    cross join lateral (
      select count(*) started,count(outcome) reported,
        count(*) filter(where outcome is not null and adapted) adapted,
        count(*) filter(where outcome='met' and not adapted) met,
        count(*) filter(where outcome='partial' and not adapted) partial,
        count(*) filter(where outcome='missed' and not adapted) missed,
        count(*) filter(where outcome='stopped' and not adapted) stopped
      from app_private.comparison_attempts t where t.goal=g.slug and t.arm=a.item->>'slug'
    ) stats
  )) order by g.content->>'category',g.slug),'[]')
  from app_private.comparison_goals g
$$;

create function public.try_comparison(goal_slug text,arm_slug text) returns uuid
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); g jsonb; a jsonb; blocks jsonb; tid uuid; due_date date;
begin
  if uid is null then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(hashtextextended(uid::text,0));
  select tower_id into tid from app_private.comparison_attempts where owner_id=uid and goal=goal_slug and arm=arm_slug;
  if found then return tid; end if;
  select content into strict g from app_private.comparison_goals where slug=goal_slug;
  select value into strict a from jsonb_array_elements(g->'arms') where value->>'slug'=arm_slug;
  select jsonb_agg(jsonb_build_object('title',v.title,'how_to',v.summary,'source_protocol_id',p.id,'source_protocol_version',v.version) order by b.ord)
  into blocks from jsonb_array_elements(jsonb_build_array(g->'shared',a)) with ordinality b(item,ord)
  join public.protocols p on p.slug=b.item->>'slug' and p.status='active'
  join public.protocol_versions v on v.protocol_id=p.id and v.version=1 and v.published_at is not null;
  if jsonb_array_length(blocks) is distinct from 2 then raise check_violation; end if;
  due_date:=(now() at time zone 'UTC')::date+(g->>'days')::int;
  select t.id into strict tid from public.create_configured_personal_tower(
    a->>'title',null,'custom',array[due_date],'private','anonymous',blocks,
    jsonb_build_array(jsonb_build_object('kind','final','shape','complete_incomplete','label','Met the comparison goal','preset_key',null))
  ) t;
  update public.personal_towers set goal_text=g->>'title',category=g->>'category',target_date=due_date where id=tid;
  insert into app_private.comparison_attempts(tower_id,owner_id,goal,arm,due) values(tid,uid,goal_slug,arm_slug,due_date);
  return tid;
end $$;

create function public.my_comparison(tid uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('goal',c.goal,'title',g.content->>'title','arm',c.arm,'due',c.due,'outcome',c.outcome,
 'measure',g.content->>'measure','declaredChange',c.declared_change,'adapted',c.adapted)
 from app_private.comparison_attempts c join app_private.comparison_goals g on g.slug=c.goal where c.owner_id=auth.uid() and c.tower_id=tid
$$;

create function public.report_comparison(tid uuid, rating text, changed boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare c app_private.comparison_attempts; original_count integer; total integer; g jsonb; modified boolean;
begin
 select * into strict c from app_private.comparison_attempts where tower_id=tid and owner_id=auth.uid() for update;
 if changed is null or rating is null or rating not in ('met','partial','missed','stopped') then raise check_violation; end if;
 select content into strict g from app_private.comparison_goals where slug=c.goal;
 if rating<>'stopped' and (now() at time zone 'UTC')::date<c.due then raise check_violation using message='Report at follow-up'; end if;
 select count(*),count(*) filter(where p.slug in (g->'shared'->>'slug',c.arm) and b.source_protocol_version=1
   and b.personal_note is null and b.title=v.title and b.how_to=v.summary)
 into total,original_count from public.tower_protocols b left join public.protocols p on p.id=b.source_protocol_id
 left join public.protocol_versions v on v.protocol_id=b.source_protocol_id and v.version=b.source_protocol_version where b.tower_id=tid;
 modified:=changed or total<>2 or original_count<>2 or exists(select 1 from public.personal_tower_items i
  join public.protocols p on p.id=i.protocol_id where i.tower_id=tid and (p.slug not in (g->'shared'->>'slug',c.arm) or i.protocol_version<>1 or i.personal_note is not null));
 update app_private.comparison_attempts set outcome=rating,adapted=modified,declared_change=changed where tower_id=tid;
 return public.my_comparison(tid);
end $$;

revoke all on function public.comparison_catalog(),public.try_comparison(text,text),public.my_comparison(uuid),public.report_comparison(uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.comparison_catalog() to anon,authenticated;
grant execute on function public.try_comparison(text,text),public.my_comparison(uuid),public.report_comparison(uuid,text,boolean) to authenticated;

create table app_private.comparison_protocol_ratings (
 owner_id uuid not null references auth.users on delete cascade,
 protocol_id uuid not null references public.protocols on delete cascade,
 stars smallint not null check(stars between 1 and 5),primary key(owner_id,protocol_id)
);
revoke all on app_private.comparison_protocol_ratings from public,anon,authenticated;
create function public.comparison_protocol_feedback(block_slug text,stars_in integer default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare pid uuid; uid uuid:=auth.uid(); eligible boolean; g jsonb;
begin
 select content into g from app_private.comparison_goals where content->'shared'->>'slug'=block_slug or exists(select 1 from jsonb_array_elements(content->'arms') a where a->>'slug'=block_slug);
 if not found then return null;end if;
 select id into strict pid from public.protocols where slug=block_slug;
 eligible:=exists(select 1 from public.personal_towers t where t.owner_id=uid and (exists(select 1 from public.tower_protocols p where p.tower_id=t.id and p.source_protocol_id=pid) or exists(select 1 from public.personal_tower_items i where i.tower_id=t.id and i.protocol_id=pid)));
 if stars_in is not null then
   if uid is null or not eligible then raise insufficient_privilege;end if;
   insert into app_private.comparison_protocol_ratings values(uid,pid,stars_in) on conflict(owner_id,protocol_id) do update set stars=excluded.stars;
 end if;
 return (select jsonb_build_object('goal',g->>'slug','title',g->>'title','eligible',eligible,'members',count(*),'average',round(avg(stars),1),'mine',max(stars) filter(where owner_id=uid)) from app_private.comparison_protocol_ratings where protocol_id=pid);
end $$;
revoke all on function public.comparison_protocol_feedback(text,integer) from public,anon,authenticated;
grant execute on function public.comparison_protocol_feedback(text,integer) to anon,authenticated;

-- Use the existing REST / MCP scope, idempotency, audit and rate-limit implementation.
do $bridge$
declare src text:=pg_get_functiondef('public.assistant_resource(text,text,text,uuid,uuid,jsonb,text)'::regprocedure);
begin
 if position('elsif kind=''received_plans''' in src)=0 then raise exception 'Unexpected assistant schema'; end if;
 src:=replace(src,'''received_plans'') then raise no_data_found','''received_plans'',''comparisons'',''comparison_start'',''protocol_feedback'') then raise no_data_found');
 src:=replace(src,'''received_plans'') or verb not in','''received_plans'',''comparisons'',''comparison_start'',''comparison_result'',''protocol_feedback'') or verb not in');
 src:=replace(src,'elsif kind=''received_plans'' and verb=''get'' then',$actions$
 elsif kind='comparisons' and verb='get' then result:=public.comparison_catalog();
 elsif kind='comparison_start' and verb='post' then
   perform set_config('request.jwt.claim.sub',g.owner_id::text,true);
   result:=jsonb_build_object('towerId',public.try_comparison(input->>'goal',input->>'arm'));
 elsif kind='protocol_feedback' and verb in ('get','patch') then
   perform set_config('request.jwt.claim.sub',g.owner_id::text,true);
   if verb='patch' and (input->>'stars') is null then raise check_violation;end if;
   result:=public.comparison_protocol_feedback(input->>'slug',case when verb='patch' then (input->>'stars')::int end);
 elsif kind='comparison_result' and verb in ('get','patch') then
   perform set_config('request.jwt.claim.sub',g.owner_id::text,true);
   if verb='get' then result:=public.my_comparison(tid);
   else result:=public.report_comparison(tid,input->>'outcome',(input->>'changed')::boolean);end if;
 elsif kind='received_plans' and verb='get' then$actions$);
 execute src;
end $bridge$;
commit;
