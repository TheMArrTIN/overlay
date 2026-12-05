-- Модули чат-бота: уведомления и TTS. Можно запускать повторно.
-- Выполните этот файл в Supabase → SQL Editor (или `supabase db push`).

-- 1. Новые колонки в bot_commands (тип ответа + озвучка команды)
alter table public.bot_commands add column if not exists reply boolean not null default false;
alter table public.bot_commands add column if not exists tts boolean not null default false;
alter table public.bot_commands add column if not exists tts_voice text not null default '';
alter table public.bot_commands add column if not exists tts_vol int not null default 80;

-- 2. Настройки модулей (по одному набору на канал)
create table if not exists public.bot_modules(
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  channel text not null check (channel ~ '^[a-z0-9_]{1,25}$'),
  notifications jsonb not null default '{}'::jsonb,
  tts jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key(owner, channel)
);

alter table public.bot_modules enable row level security;

drop policy if exists bot_modules_select on public.bot_modules;
create policy bot_modules_select on public.bot_modules
  for select to authenticated using (owner = auth.uid());

drop policy if exists bot_modules_insert on public.bot_modules;
create policy bot_modules_insert on public.bot_modules
  for insert to authenticated with check (owner = auth.uid());

drop policy if exists bot_modules_update on public.bot_modules;
create policy bot_modules_update on public.bot_modules
  for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());

drop policy if exists bot_modules_delete on public.bot_modules;
create policy bot_modules_delete on public.bot_modules
  for delete to authenticated using (owner = auth.uid());

-- Клиент панели читает и сохраняет модули напрямую.
grant select, insert, update, delete on public.bot_modules to authenticated;

-- Edge Function twitch-bot читает bot_modules под service role,
-- поэтому отдельные политики для неё не нужны.
