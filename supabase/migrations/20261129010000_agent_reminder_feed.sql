begin;

-- Independent read-only channel. Reading the feed never consumes an email reminder.
create function public.assistant_due_reminders(credential text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare principal uuid; today date := (now() at time zone 'UTC')::date;
begin
  select owner_id into principal from app_private.tower_assistants
    where fingerprint=sha256(convert_to(credential,'UTF8')) and expires_at>now();
  if principal is null then raise insufficient_privilege; end if;
  return jsonb_build_object('reminders',coalesce((
    select jsonb_agg(jsonb_build_object('id',t.id::text||'/'||period.start::text,'towerId',t.id,'goal',t.title,
      'periodStart',period.start,'measurements',(select jsonb_agg(jsonb_build_object('id',m.id,'label',m.label,'shape',m.shape,'unit',m.unit) order by m.position) from public.tower_metrics m where m.tower_id=t.id)) order by period.start,t.id)
    from public.personal_towers t
    cross join lateral (select app_private.tower_period_start(t.cadence,t.custom_dates,(t.created_at at time zone 'UTC')::date,today) as start) period
    where t.owner_id=principal and period.start is not null and exists(select 1 from public.tower_metrics m where m.tower_id=t.id)
    and not exists(select 1 from public.tower_checkins c where c.tower_id=t.id and c.period_date=period.start)
  ),'[]'::jsonb));
end $$;
revoke all on function public.assistant_due_reminders(text) from public,anon,authenticated;
grant execute on function public.assistant_due_reminders(text) to anon;
commit;
