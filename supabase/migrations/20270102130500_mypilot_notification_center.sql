create extension if not exists pg_cron;
create extension if not exists pg_net;
create table public.mp_notice_settings (
 user_id uuid primary key default auth.uid() references auth.users on delete cascade,
 config jsonb not null default '{}' check(jsonb_typeof(config)='object' and octet_length(config::text)<16000),
 since timestamptz not null default now()
);
create table public.mp_devices (
 id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users on delete cascade,
 name text not null check(length(name)<=60), subscription jsonb not null check(octet_length(subscription::text)<4500),
 endpoint text generated always as (subscription->>'endpoint') stored not null unique,
 enabled boolean not null default true, added timestamptz default now()
);
create table public.mp_notices (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade,
 event_key text not null, kind text not null,title text not null,body text not null,target jsonb,
 created timestamptz default now(), seen boolean default false, removed boolean default false,
 inbox boolean not null, unique(user_id,event_key)
);
create table public.mp_delivery (
 notice uuid references public.mp_notices on delete cascade, device uuid references public.mp_devices on delete cascade,
 attempts int default 0, claimed timestamptz default now(), done boolean default false,primary key(notice,device)
);
create table public.mp_push_keys(id int primary key check(id=1),keys jsonb not null);
do $$ declare t text; begin
foreach t in array array['mp_notice_settings','mp_devices','mp_notices','mp_delivery','mp_push_keys'] loop
execute format('alter table public.%I enable row level security',t);
execute format('revoke all on public.%I from public,anon,authenticated',t);
execute format('grant all on public.%I to service_role',t);
end loop; end $$;
grant select,insert(config),update(config) on public.mp_notice_settings to authenticated;
grant select,insert(name,subscription),update(name,enabled,subscription),delete on public.mp_devices to authenticated;
grant select,update(seen,removed) on public.mp_notices to authenticated;
create policy own_config on public.mp_notice_settings for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy own_devices on public.mp_devices for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy own_alerts on public.mp_notices for select to authenticated using(user_id=(select auth.uid()) and inbox);
create policy read_alerts on public.mp_notices for update to authenticated using(user_id=(select auth.uid()) and inbox) with check(user_id=(select auth.uid()) and inbox);
create index mp_inbox on public.mp_notices(user_id,created desc) where inbox and not removed;
create index mp_devices_owner on public.mp_devices(user_id);
create index mp_delivery_device on public.mp_delivery(device);
select vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'mp_scheduler_token');
create function public.mp_scheduler_token() returns text language sql security definer set search_path='' as $$
 select decrypted_secret from vault.decrypted_secrets where name='mp_scheduler_token'
$$;
revoke all on function public.mp_scheduler_token() from public,anon,authenticated;
grant execute on function public.mp_scheduler_token() to service_role;
create function public.mp_tick() returns bigint language sql security definer set search_path='' as $$
 select net.http_post(url:='https://ftcyirljbvioylrtmcrc.supabase.co/functions/v1/mp-notifications',
 headers:=jsonb_build_object('Content-Type','application/json','x-mp-job',public.mp_scheduler_token()),body:='{}'::jsonb,timeout_milliseconds:=45000)
$$;
revoke all on function public.mp_tick() from public,anon,authenticated;
select cron.schedule('mp-alerts','*/5 * * * *',$job$select public.mp_tick() where exists(select 1 from public.mp_notice_settings where config->>'enabled' is distinct from 'false')$job$);
select cron.schedule('mp-alerts-cleanup','35 2 * * *',$job$delete from public.mp_notices where created<now()-interval '180 days'$job$);
