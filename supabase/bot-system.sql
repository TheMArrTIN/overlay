-- Системные команды бота (!title, !game) и токен стримера для управления каналом.
-- Можно запускать повторно.

-- Настройки системных команд: имя, права, кулдаун, синонимы, включена/нет.
-- Одна строка на канал.
create table if not exists public.bot_system(
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  channel text not null check (channel ~ '^[a-z0-9_]{1,25}$'),
  cmds jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key(owner, channel)
);

-- Токен стримера (provider_token Twitch). Бот на Render меняет название и игру
-- от имени владельца канала. Строка обновляется при каждом входе на сайт.
create table if not exists public.tw_auth(
  owner uuid primary key references auth.users(id) on delete cascade,
  access_token text not null,
  refresh_token text not null default '',
  expires_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.bot_system enable row level security;
alter table public.tw_auth enable row level security;

grant select, insert, update, delete on public.bot_system to authenticated;
grant select, insert, update, delete on public.tw_auth to authenticated;

-- ---------- bot_system ----------
drop policy if exists bot_system_select on public.bot_system;
create policy bot_system_select on public.bot_system
  for select to authenticated using (owner = auth.uid());

drop policy if exists bot_system_insert on public.bot_system;
create policy bot_system_insert on public.bot_system
  for insert to authenticated with check (owner = auth.uid());

drop policy if exists bot_system_update on public.bot_system;
create policy bot_system_update on public.bot_system
  for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());

drop policy if exists bot_system_delete on public.bot_system;
create policy bot_system_delete on public.bot_system
  for delete to authenticated using (owner = auth.uid());

-- ---------- tw_auth ----------
drop policy if exists tw_auth_select on public.tw_auth;
create policy tw_auth_select on public.tw_auth
  for select to authenticated using (owner = auth.uid());

drop policy if exists tw_auth_insert on public.tw_auth;
create policy tw_auth_insert on public.tw_auth
  for insert to authenticated with check (owner = auth.uid());

drop policy if exists tw_auth_update on public.tw_auth;
create policy tw_auth_update on public.tw_auth
  for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());

drop policy if exists tw_auth_delete on public.tw_auth;
create policy tw_auth_delete on public.tw_auth
  for delete to authenticated using (owner = auth.uid());
