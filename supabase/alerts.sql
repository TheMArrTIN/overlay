-- Алерты (фолловеры, подписки, рейды, битсы): какие каналы подключены. Можно запускать повторно.
create table if not exists public.alert_settings(
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  channel text not null check (channel ~ '^[a-z0-9_]{1,25}$'),
  enabled boolean not null default false,
  twitch_id text,
  sub_ids jsonb not null default '{}'::jsonb,
  primary key(owner, channel)
);
alter table public.alert_settings enable row level security;
drop policy if exists alert_settings_select on public.alert_settings;
create policy alert_settings_select on public.alert_settings for select to authenticated using (owner = auth.uid());
-- запись делает только Edge Function (service role)
