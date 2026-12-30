begin;

-- Operators enroll one verified account. The application has no enrollment privilege.
create table app_private.wearable_trial (
  singleton boolean primary key default true check (singleton),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  version uuid not null default gen_random_uuid(),
  envelope text not null default '' check (length(envelope) <= 16384 and envelope ~ '^[a-zA-Z0-9_-]*$'),
  busy_until timestamptz not null default '-infinity'
);
alter table app_private.wearable_trial enable row level security;
alter table app_private.wearable_trial force row level security;
revoke all on app_private.wearable_trial from public, anon, authenticated;

create function public.read_wearable_trial()
returns table (version uuid, envelope text)
language sql stable security definer set search_path = pg_catalog
as $$
  select t.version, t.envelope from app_private.wearable_trial t where t.owner_id = auth.uid()
$$;

-- Reserve a short lease before rotating a single-use refresh token or revoking.
-- Only the holder of the returned version can commit a result.
create function public.claim_wearable_trial(expected uuid)
returns uuid language sql security definer set search_path = pg_catalog
as $$
  update app_private.wearable_trial t
     set version = gen_random_uuid(), busy_until = now() + interval '30 seconds'
   where t.owner_id = auth.uid() and t.version = expected and t.busy_until <= now()
   returning t.version
$$;

create function public.finish_wearable_trial(expected uuid, sealed text)
returns boolean language plpgsql security definer set search_path = pg_catalog
as $$
begin
  update app_private.wearable_trial t
    set version = gen_random_uuid(), envelope = sealed, busy_until = '-infinity'
    where t.owner_id = auth.uid() and t.version = expected and t.busy_until > now();
  return found;
end
$$;

revoke all on function public.read_wearable_trial(), public.claim_wearable_trial(uuid),
  public.finish_wearable_trial(uuid,text) from public, anon;
grant execute on function public.read_wearable_trial(), public.claim_wearable_trial(uuid),
  public.finish_wearable_trial(uuid,text) to authenticated;
commit;
