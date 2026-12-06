begin;

alter table app_private.comparison_goals add column retired boolean not null default false;
update app_private.comparison_goals set retired=true where slug='skip-an-impulse-buy';
update public.protocols set status='retired' where slug in ('set-aside-a-snack-dollar','carry-a-dollar-bill','carry-four-quarters');

create or replace function public.comparison_catalog() returns jsonb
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
  from app_private.comparison_goals g where not g.retired
$$;

create or replace function public.try_comparison(goal_slug text,arm_slug text) returns uuid
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); g jsonb; a jsonb; blocks jsonb; tid uuid; due_date date;
begin
  if uid is null then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(hashtextextended(uid::text,0));
  select tower_id into tid from app_private.comparison_attempts where owner_id=uid and goal=goal_slug and arm=arm_slug;
  if found then return tid; end if;
  select content into strict g from app_private.comparison_goals where slug=goal_slug and not retired;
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

create or replace function public.comparison_protocol_feedback(block_slug text,stars_in integer default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare pid uuid; uid uuid:=auth.uid(); eligible boolean; g jsonb;
begin
 select content into g from app_private.comparison_goals where not retired and (content->'shared'->>'slug'=block_slug or exists(select 1 from jsonb_array_elements(content->'arms') a where a->>'slug'=block_slug));
 if not found then return null;end if;
 select id into strict pid from public.protocols where slug=block_slug;
 eligible:=exists(select 1 from public.personal_towers t where t.owner_id=uid and (exists(select 1 from public.tower_protocols p where p.tower_id=t.id and p.source_protocol_id=pid) or exists(select 1 from public.personal_tower_items i where i.tower_id=t.id and i.protocol_id=pid)));
 if stars_in is not null then
   if uid is null or not eligible then raise insufficient_privilege;end if;
   insert into app_private.comparison_protocol_ratings values(uid,pid,stars_in) on conflict(owner_id,protocol_id) do update set stars=excluded.stars;
 end if;
 return (select jsonb_build_object('goal',g->>'slug','title',g->>'title','eligible',eligible,'members',count(*),'average',round(avg(stars),1),'mine',max(stars) filter(where owner_id=uid)) from app_private.comparison_protocol_ratings where protocol_id=pid);
end $$;

commit;
