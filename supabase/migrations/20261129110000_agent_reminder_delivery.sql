begin;
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
create table app_private.reminder_subscriptions (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 connection bytea not null, worker_hash bytea not null, url text not null, signing_key text not null,
 pump text not null check(pump in ('https://prototower.ai','https://protostack-web-staging.spencer-4e6.workers.dev')),
 verified boolean not null default false, expires_at timestamptz not null,
 unique(connection,url)
);
create table app_private.reminder_deliveries (
 id uuid primary key default gen_random_uuid(), subscription uuid not null references app_private.reminder_subscriptions(id) on delete cascade,
 reminder text not null, tower_id uuid references public.personal_towers(id) on delete cascade, happened_at timestamptz not null default now(),
 issued_at timestamptz, ticket_hash bytea unique, claimed boolean not null default false, attempts integer not null default 0,
 retry_at timestamptz not null default now(), delivered_at timestamptz,
 unique(subscription,reminder)
);
create index reminder_delivery_retry_idx on app_private.reminder_deliveries(retry_at) where delivered_at is null;
create table app_private.reminder_receipts (
 owner_id uuid not null references auth.users(id) on delete cascade, connection bytea not null,
 tower_id uuid not null references public.personal_towers(id) on delete cascade, period date not null,
 primary key(connection,tower_id,period)
);
revoke all on app_private.reminder_subscriptions,app_private.reminder_deliveries,app_private.reminder_receipts from public,anon,authenticated;

create function app_private.connection_id(a app_private.tower_assistants) returns bytea language sql immutable set search_path='' as $$
 select coalesce(sha256(uuid_send(a.grant_id)),a.fingerprint)
$$;
create function app_private.due_agent_periods(uid uuid,today date) returns table(tid uuid,period date) language sql stable set search_path='' as $$
 select t.id,p.start from public.personal_towers t cross join lateral(select app_private.tower_period_start(t.cadence,t.custom_dates,(t.created_at at time zone 'UTC')::date,today) as start)p
 where t.owner_id=uid and t.lifecycle='active' and p.start is not null and
 (exists(select 1 from public.tower_metrics m where m.tower_id=t.id) or exists(select 1 from public.starter_outcome_metrics m where m.tower_id=t.id))
 and not exists(select 1 from public.tower_checkins c where c.tower_id=t.id and c.period_date=p.start)
 and not exists(select 1 from public.starter_outcome_readings r where r.tower_id=t.id and r.period_start=p.start)
$$;
create or replace function public.assistant_due_reminders(credential text) returns jsonb language plpgsql security definer set search_path='' as $$
declare a app_private.tower_assistants;
begin
 select * into strict a from app_private.tower_assistants where fingerprint=sha256(convert_to(credential,'UTF8')) and expires_at>now();
 return jsonb_build_object('reminders',coalesce((select jsonb_agg(jsonb_build_object('id',d.tid::text||'/'||d.period::text,'towerId',d.tid,'goal',coalesce(t.goal_text,t.title),'periodStart',d.period,'measurements',
 (select jsonb_agg(m.item order by m.pos) from (
 select mm.position pos,jsonb_build_object('id',mm.id,'label',mm.label,'shape',mm.shape,'unit',mm.unit) item from public.tower_metrics mm where mm.tower_id=t.id
 union all select 100,jsonb_build_object('id',sm.id,'label',sm.label,'shape','text','unit',null) from public.starter_outcome_metrics sm where sm.tower_id=t.id) m)) order by d.period,d.tid)
 from app_private.due_agent_periods(a.owner_id,(now() at time zone 'UTC')::date) d join public.personal_towers t on t.id=d.tid
 where not exists(select 1 from app_private.reminder_receipts r where r.connection=app_private.connection_id(a) and r.tower_id=d.tid and r.period=d.period)),'[]'::jsonb));
exception when no_data_found then raise insufficient_privilege;
end $$;

create function public.ack_agent_reminder(credential text,tid uuid,period_date date) returns boolean language plpgsql security definer set search_path='' as $$
declare a app_private.tower_assistants;
begin
 select * into a from app_private.tower_assistants where fingerprint=sha256(convert_to(credential,'UTF8')) and expires_at>now();if not found then raise insufficient_privilege;end if;
 if exists(select 1 from app_private.reminder_receipts r where r.connection=app_private.connection_id(a) and r.tower_id=tid and r.period=period_date) then return true;end if;
 if not exists(select 1 from app_private.due_agent_periods(a.owner_id,(now() at time zone 'UTC')::date) d where d.tid=ack_agent_reminder.tid and d.period=period_date) then return false;end if;
 insert into app_private.reminder_receipts values(a.owner_id,app_private.connection_id(a),tid,period_date) on conflict do nothing;return true;
end $$;

create function app_private.subscription_live(s app_private.reminder_subscriptions) returns boolean language sql stable set search_path='' as $$
 select s.expires_at>now() and exists(select 1 from app_private.tower_assistants a left join app_private.oauth_grants g on g.id=a.grant_id
 where a.owner_id=s.owner_id and app_private.connection_id(a)=s.connection and coalesce(g.expires_at,a.expires_at)>now())
$$;

create function app_private.kick_reminder(d app_private.reminder_deliveries,s app_private.reminder_subscriptions) returns void language plpgsql set search_path='' as $$
declare ticket text:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
begin
 update app_private.reminder_deliveries set issued_at=now(),ticket_hash=sha256(convert_to(ticket,'UTF8')),attempts=attempts+1,claimed=false,
 retry_at=now()+make_interval(mins=>least(360,2^(least(attempts,8)))::int) where id=d.id;
 -- Only our own fixed endpoints ever receive this short-lived, single-delivery capability.
 perform net.http_post(url=>s.pump||'/api/jobs/assistant-events',body=>jsonb_build_object('ticket',ticket),timeout_milliseconds=>14000);
end $$;

create function public.agent_event_subscription(credential text,op text,callback text,signer text,pump_origin text,worker_digest text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare a app_private.tower_assistants;s app_private.reminder_subscriptions;d app_private.reminder_deliveries;key_id bytea;expiry timestamptz;
begin
 select * into a from app_private.tower_assistants where fingerprint=sha256(convert_to(credential,'UTF8')) and expires_at>now() for update;
 if not found then raise insufficient_privilege;end if;key_id:=app_private.connection_id(a);
 select * into s from app_private.reminder_subscriptions where connection=key_id and url=callback for update;
 if op='unsubscribe' then delete from app_private.reminder_subscriptions where id=s.id;return '{}';end if;
 if op='status' then return jsonb_build_object('id',s.id,'verified',s.verified,'refreshBefore',s.expires_at);end if;
 if worker_digest is null or worker_digest !~ '^[0-9a-f]{64}$' or op is distinct from 'subscribe' or callback is null or length(callback)>2048 or callback !~ '^https://[a-zA-Z0-9.-]+/[^[:space:]#]*$'
 or signer is null or signer !~ '^whsec_[A-Za-z0-9+/]{32,86}={0,2}$' or octet_length(decode(substr(signer,7),'base64')) not between 24 and 64 then raise check_violation;end if;
 select coalesce(g.expires_at,a.expires_at) into expiry from (values(1)) base(n) left join app_private.oauth_grants g on g.id=a.grant_id;
 if s.id is null then
  if (select count(*) from app_private.reminder_subscriptions where connection=key_id)>=8 then raise program_limit_exceeded;end if;
  insert into app_private.reminder_subscriptions(id,owner_id,connection,worker_hash,url,signing_key,pump,expires_at) values(substr(encode(sha256(key_id||convert_to(callback,'UTF8')),'hex'),1,32)::uuid,a.owner_id,key_id,decode(worker_digest,'hex'),callback,signer,pump_origin,least(expiry,now()+interval '180 days')) returning * into s;
 elsif s.signing_key<>signer or s.worker_hash<>decode(worker_digest,'hex') or s.expires_at<=now() then
  update app_private.reminder_subscriptions set verified=false,worker_hash=decode(worker_digest,'hex'),signing_key=signer,expires_at=least(expiry,now()+interval '180 days') where id=s.id returning * into s;
  delete from app_private.reminder_deliveries where subscription=s.id and reminder='verification';
 elsif s.verified then
  update app_private.reminder_subscriptions set expires_at=least(expiry,now()+interval '180 days') where id=s.id returning * into s;
 end if;
 if not s.verified then
  insert into app_private.reminder_deliveries(subscription,reminder) values(s.id,'verification') on conflict do nothing;
  select * into d from app_private.reminder_deliveries where subscription=s.id and reminder='verification' for update;
  if d.retry_at<=now() then perform app_private.kick_reminder(d,s);end if;
 end if;
 return jsonb_build_object('id',s.id,'verified',s.verified,'refreshBefore',s.expires_at);
end $$;

create function public.agent_event_dispatch(ticket text,op text,proof text,accepted boolean default false) returns jsonb language plpgsql security definer set search_path='' as $$
declare d app_private.reminder_deliveries;s app_private.reminder_subscriptions;
begin
 select * into d from app_private.reminder_deliveries where ticket_hash=sha256(convert_to(ticket,'UTF8')) and delivered_at is null and issued_at>now()-interval '1 minute' for update;
 if not found then return null;end if;
 select * into s from app_private.reminder_subscriptions where id=d.subscription;
 if not found or s.worker_hash is distinct from sha256(convert_to(proof,'UTF8')) or not app_private.subscription_live(s) then return null;end if;
 if op='complete' and d.claimed then
  update app_private.reminder_deliveries set ticket_hash=null,delivered_at=case when accepted then now() end where id=d.id;
  if accepted and d.reminder='verification' then update app_private.reminder_subscriptions set verified=true where id=s.id;end if;
  return '{}';
 elsif op='claim' and not d.claimed and (d.reminder='verification' or s.verified) then
  if d.tower_id is not null and not exists(
   select 1 from app_private.due_agent_periods(s.owner_id,(now() at time zone 'UTC')::date) p
   where p.tid=d.tower_id and d.reminder=p.tid::text||'/'||p.period::text
   and not exists(select 1 from app_private.reminder_receipts r where r.connection=s.connection and r.tower_id=p.tid and r.period=p.period)
  ) then
   delete from app_private.reminder_deliveries where id=d.id;return null;
  end if;
  update app_private.reminder_deliveries set claimed=true where id=d.id;
  return jsonb_build_object('subscription',s.id,'url',s.url,'secret',s.signing_key,'eventId',d.id,'reminder',d.reminder,'towerId',d.tower_id,'timestamp',d.happened_at);
 end if;return null;
end $$;

create function app_private.dispatch_due_agent_events() returns void language plpgsql security definer set search_path='' as $$
declare d app_private.reminder_deliveries;s app_private.reminder_subscriptions;today date:=(now() at time zone 'UTC')::date;
begin
 delete from app_private.reminder_subscriptions x where not app_private.subscription_live(x);
 insert into app_private.reminder_deliveries(subscription,reminder,tower_id)
 select x.id,p.tid::text||'/'||p.period::text,p.tid from app_private.reminder_subscriptions x
 cross join lateral app_private.due_agent_periods(x.owner_id,today)p where x.verified and not exists(select 1 from app_private.reminder_receipts r where r.connection=x.connection and r.tower_id=p.tid and r.period=p.period) on conflict do nothing;
 for d in select * from app_private.reminder_deliveries where delivered_at is null and retry_at<=now() and happened_at>now()-interval '7 days' order by retry_at limit 100 for update skip locked loop
  select * into strict s from app_private.reminder_subscriptions where id=d.subscription;
  perform app_private.kick_reminder(d,s);
 end loop;
 delete from app_private.reminder_deliveries where happened_at<now()-interval '400 days';
end $$;
revoke all on function app_private.connection_id(app_private.tower_assistants),app_private.due_agent_periods(uuid,date),app_private.subscription_live(app_private.reminder_subscriptions),app_private.kick_reminder(app_private.reminder_deliveries,app_private.reminder_subscriptions),app_private.dispatch_due_agent_events(),public.agent_event_subscription(text,text,text,text,text,text),public.agent_event_dispatch(text,text,text,boolean),public.ack_agent_reminder(text,uuid,date) from public,anon,authenticated;
grant execute on function public.agent_event_subscription(text,text,text,text,text,text),public.agent_event_dispatch(text,text,text,boolean),public.ack_agent_reminder(text,uuid,date) to anon;
create function public.my_reminder_subscriptions() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'host',split_part(s.url,'/',3),'verified',s.verified,
 'lastAccepted', (select max(delivered_at) from app_private.reminder_deliveries where subscription=s.id and tower_id is not null),
 'expires',s.expires_at) order by s.expires_at),'[]'::jsonb)
 from app_private.reminder_subscriptions s where s.owner_id=auth.uid() and app_private.subscription_live(s)
$$;
revoke all on function public.my_reminder_subscriptions() from public,anon;
grant execute on function public.my_reminder_subscriptions() to authenticated;
select cron.schedule('prototower-agent-reminders','*/5 * * * *','select app_private.dispatch_due_agent_events()');
commit;
