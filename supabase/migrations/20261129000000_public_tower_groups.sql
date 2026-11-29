begin;

alter table public.personal_towers add column category text
  check (category in ('health','relationships','money','skills'));

-- Only an explicitly published snapshot enters this table. Historical audience choices
-- are preferences and never authorize a backfill.
create table public.public_tower_editions (
  id uuid primary key references public.personal_towers(id) on delete cascade,
  category text not null check (category in ('health','relationships','money','skills')),
  title text not null,
  byline text,
  protocols jsonb not null,
  measures jsonb not null,
  published_at timestamptz not null default now()
);
create index public_tower_editions_category_idx on public.public_tower_editions(category, published_at desc, id);
alter table public.public_tower_editions enable row level security;
alter table public.public_tower_editions force row level security;
revoke all on public.public_tower_editions from public, anon, authenticated;
grant select on public.public_tower_editions to anon, authenticated;
create policy read_published_editions on public.public_tower_editions for select to anon, authenticated using (true);

create function public.tower_public_preview(tid uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'title', t.title,
    'protocols', coalesce((
      select jsonb_agg(jsonb_build_object('title', p.title, 'howTo', p.instructions) order by p.kind, p.position)
      from (
        select 0 as kind, cp.position, cp.title, cp.how_to as instructions
        from public.tower_protocols cp where cp.tower_id = t.id
        union all
        select 1, i.position, v.title, v.summary
        from public.personal_tower_items i
        join public.protocol_versions v on (v.protocol_id,v.version) = (i.protocol_id,i.protocol_version)
        join public.protocols lib on lib.id = v.protocol_id and lib.status = 'active'
        where i.tower_id = t.id and v.published_at is not null
        and not exists(select 1 from public.tower_protocols c where c.tower_id=t.id and c.source_protocol_id=i.protocol_id)
      ) p
    ), '[]'::jsonb),
    'measures', coalesce((select jsonb_agg(m.label order by m.position) from public.tower_metrics m where m.tower_id=t.id),
      (select jsonb_build_array(r.metric_label) from public.starter_rules r where r.match_key=t.starter_match_key and r.metric_label is not null), '[]'::jsonb)
  ) from public.personal_towers t where t.id=tid and t.owner_id=(select auth.uid())
$$;

create function public.manage_tower_publication(tid uuid, expected_revision bigint, operation text,
  group_key text, attribution text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  t public.personal_towers%rowtype;
  snapshot jsonb;
  author_label text;
begin
  select * into strict t from public.personal_towers where id=tid and owner_id=(select auth.uid()) for update;
  if t.revision is distinct from expected_revision then raise exception 'Tower changed' using errcode='40001'; end if;
  if operation='unpublish' then
    delete from public.public_tower_editions where id=tid;
    update public.personal_towers set audience='private',identity_mode='named',revision=revision+1,updated_at=now() where id=tid;
  elsif operation='category' then
    update public.personal_towers set category=group_key,revision=revision+1,updated_at=now() where id=tid;
  elsif operation='publish' then
    if group_key is null or attribution not in ('named','anonymous') or attribution is null then raise check_violation; end if;
    snapshot := public.tower_public_preview(tid);
    if snapshot is null or jsonb_array_length(snapshot->'protocols') < 2 then raise check_violation; end if;
    if attribution='named' then
      select pseudonym into author_label from public.account_profiles where owner_id=t.owner_id;
    end if;
    insert into public.public_tower_editions(id,category,title,byline,protocols,measures)
      values(tid,group_key,snapshot->>'title',author_label,snapshot->'protocols',snapshot->'measures')
      on conflict(id) do update set category=excluded.category,title=excluded.title,byline=excluded.byline,
        protocols=excluded.protocols,measures=excluded.measures,published_at=now();
    update public.personal_towers set audience='shared',identity_mode=attribution,category=group_key,revision=revision+1,updated_at=now() where id=tid;
  else raise check_violation;
  end if;
end $$;

-- Group selection and creation commit together, including quick-start towers.
create function public.create_grouped_starter(candidate_intent text,candidate_match_key text,group_key text)
returns uuid language plpgsql security definer set search_path='' as $$
declare tid uuid;
begin
  select id into strict tid from public.create_starter_tower(candidate_intent,candidate_match_key);
  update public.personal_towers set category=group_key where id=tid and owner_id=(select auth.uid());
  return tid;
end $$;

create function public.create_grouped_tower(candidate_title text,candidate_definition text,candidate_cadence text,
  candidate_custom_dates date[],candidate_audience text,candidate_identity text,candidate_protocols jsonb,
  candidate_metrics jsonb,group_key text)
returns uuid language plpgsql security definer set search_path='' as $$
declare tid uuid;
begin
  select id into strict tid from public.create_configured_personal_tower(candidate_title,candidate_definition,candidate_cadence,
    candidate_custom_dates,candidate_audience,candidate_identity,candidate_protocols,candidate_metrics);
  update public.personal_towers set category=group_key where id=tid and owner_id=(select auth.uid());
  return tid;
end $$;

revoke all on function public.tower_public_preview(uuid), public.manage_tower_publication(uuid,bigint,text,text,text),
 public.create_grouped_starter(text,text,text),public.create_grouped_tower(text,text,text,date[],text,text,jsonb,jsonb,text) from public,anon,authenticated;
grant execute on function public.tower_public_preview(uuid), public.manage_tower_publication(uuid,bigint,text,text,text),
 public.create_grouped_starter(text,text,text),public.create_grouped_tower(text,text,text,date[],text,text,jsonb,jsonb,text) to authenticated;
commit;
