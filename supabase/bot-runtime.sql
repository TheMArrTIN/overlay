-- Служебные таблицы для постоянного бота на Render.
-- Выполнить один раз в Supabase → SQL Editor. Можно запускать повторно.
--
-- bot_runtime — «отметка жизни» бота. Пока он на связи, Edge Function видит
-- свежую отметку и не отвечает в чат второй раз (иначе были бы дубли).
--
-- bot_secrets — текущая пара токенов Twitch. При каждом обновлении Twitch
-- выдаёт новый refresh-токен, и его надо где-то хранить: после перезапуска
-- Render сервис берёт свежий токен отсюда, а не из старой переменной окружения.

create table if not exists public.bot_runtime (
  id text primary key,
  hb timestamptz not null default now(),
  info jsonb not null default '{}'::jsonb
);

create table if not exists public.bot_secrets (
  id text primary key,
  access text,
  refresh text,
  updated_at timestamptz not null default now()
);

-- Доступ только через service-role (он обходит RLS). Клиентам сайта нельзя.
alter table public.bot_runtime enable row level security;
alter table public.bot_secrets enable row level security;

revoke all on public.bot_runtime from anon, authenticated;
revoke all on public.bot_secrets from anon, authenticated;
