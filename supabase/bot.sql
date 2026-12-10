-- Чат-бот: настройки и команды. Можно запускать повторно.
create table if not exists public.bot_settings(
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  channel text not null check (channel ~ '^[a-z0-9_]{1,25}$'),
  enabled boolean not null default false,
  twitch_id text,
  sub_id text,
  primary key(owner, channel)
);

create table if not exists public.bot_commands(
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  channel text not null check (channel ~ '^[a-z0-9_]{1,25}$'),
  name text not null check (name ~ '^[a-zа-яё0-9_]{1,25}$'),
  response text not null check (char_length(response) between 1 and 400),
  cooldown int not null default 5 check (cooldown between 0 and 3600),
  permission text not null default 'all' check (permission in ('all','sub','vip','mod','broadcaster')),
  enabled boolean not null default true,
  reply boolean not null default false,
  tts boolean not null default false,
  tts_voice text not null default '',
  tts_vol int not null default 80,
  last_used timestamptz,
  unique(owner, channel, name)
);

-- Для уже созданных баз: добавить новые колонки (можно запускать повторно).
alter table public.bot_commands add column if not exists reply boolean not null default false;
alter table public.bot_commands add column if not exists tts boolean not null default false;
alter table public.bot_commands add column if not exists tts_voice text not null default '';
alter table public.bot_commands add column if not exists tts_vol int not null default 80;
-- Синонимы команды: например, у !tg могут быть !telegram и !тг.
alter table public.bot_commands add column if not exists aliases text[] not null default '{}';

-- Настройки модулей: уведомления и TTS (одна строка на канал).
create table if not exists public.bot_modules(
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  channel text not null check (channel ~ '^[a-z0-9_]{1,25}$'),
  notifications jsonb not null default '{}'::jsonb,
  tts jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key(owner, channel)
);

alter table public.bot_settings enable row level security;
alter table public.bot_commands enable row level security;
alter table public.bot_modules enable row level security;

-- настройки: клиент только читает, пишет Edge Function (service role)
drop policy if exists bot_settings_select on public.bot_settings;
create policy bot_settings_select on public.bot_settings for select to authenticated using (owner = auth.uid());

drop policy if exists bot_commands_select on public.bot_commands;
create policy bot_commands_select on public.bot_commands for select to authenticated using (owner = auth.uid());

drop policy if exists bot_commands_insert on public.bot_commands;
create policy bot_commands_insert on public.bot_commands for insert to authenticated
  with check (owner = auth.uid() and (select count(*) from public.bot_commands c where c.owner = auth.uid() and c.channel = channel) < 50);

drop policy if exists bot_commands_update on public.bot_commands;
create policy bot_commands_update on public.bot_commands for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());

drop policy if exists bot_commands_delete on public.bot_commands;
create policy bot_commands_delete on public.bot_commands for delete to authenticated using (owner = auth.uid());

drop policy if exists bot_modules_select on public.bot_modules;
create policy bot_modules_select on public.bot_modules for select to authenticated using (owner = auth.uid());
drop policy if exists bot_modules_insert on public.bot_modules;
create policy bot_modules_insert on public.bot_modules for insert to authenticated with check (owner = auth.uid());
drop policy if exists bot_modules_update on public.bot_modules;
create policy bot_modules_update on public.bot_modules for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
drop policy if exists bot_modules_delete on public.bot_modules;
create policy bot_modules_delete on public.bot_modules for delete to authenticated using (owner = auth.uid());
grant select, insert, update, delete on public.bot_modules to authenticated;
