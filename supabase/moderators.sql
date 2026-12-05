-- =====================================================================================
-- Команда канала: модераторы по нику Twitch и права галочками.
-- Выполните после supabase/schema.reference.sql. Файл можно запускать повторно.
--
-- Как это работает:
--   * автор канала добавляет модератора по нику Twitch (таблица public.moderators);
--   * модератор входит через Twitch, и канал автора появляется у него сам — по совпадению
--     user_metadata.preferred_username из JWT с колонкой login;
--   * права хранятся в moderators.permissions:
--       overlay — открывать студию и менять сцены;
--       obs     — копировать ссылку для OBS;
--   * RLS на public.scenes разрешает модератору читать/менять только сцены канала,
--     в котором ему выдали соответствующее право.
-- =====================================================================================

-- ---------- 1. Аккаунт Twitch текущего пользователя --------------------------------
create extension if not exists pgcrypto;

-- Ник Twitch текущего пользователя. Сначала смотрим запись входа Twitch
-- в auth.identities (она не зависит от того, через какого провайдера выполнен
-- последний вход), затем — метаданные JWT: у разных версий Supabase поля
-- называются по-разному, а у аккаунтов с несколькими провайдерами в JWT
-- может лежать ник другого сервиса.
create or replace function public.twitch_login()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  with j as (select (select auth.jwt()) as doc),
  ident as (
    select i.identity_data as d
    from auth.identities i
    where i.user_id = (select auth.uid())
      and i.provider = 'twitch'
    order by i.last_sign_in_at desc nulls last
    limit 1
  )
  select nullif(
    regexp_replace(
      lower(coalesce(
        (select d ->> 'preferred_username' from ident),
        (select d ->> 'user_name' from ident),
        (select d ->> 'nickname' from ident),
        (select d ->> 'username' from ident),
        (select d ->> 'login' from ident),
        (select d ->> 'name' from ident),
        (select d ->> 'full_name' from ident),
        (select d ->> 'display_name' from ident),
        (select doc -> 'user_metadata' ->> 'preferred_username' from j),
        (select doc -> 'user_metadata' ->> 'user_name' from j),
        (select doc -> 'user_metadata' ->> 'nickname' from j),
        (select doc -> 'user_metadata' ->> 'username' from j),
        (select doc -> 'user_metadata' ->> 'login' from j),
        (select doc -> 'user_metadata' ->> 'name' from j),
        (select doc -> 'user_metadata' ->> 'full_name' from j),
        (select doc -> 'user_metadata' ->> 'display_name' from j),
        ''
      )),
      '[^a-z0-9_]', '', 'g'
    ),
    ''
  );
$$;

revoke all on function public.twitch_login() from public;
grant execute on function public.twitch_login() to authenticated;

-- ---------- 2. Таблица модераторов -------------------------------------------------
create table if not exists public.moderators (
  id          uuid primary key default gen_random_uuid(),
  owner       uuid not null references auth.users (id) on delete cascade,
  channel     text not null check (channel ~ '^[a-z0-9_]{1,25}$'),
  login       text not null check (login ~ '^[a-z0-9_]{1,25}$'),
  permissions jsonb not null default '{"overlay":true,"obs":false}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (owner, channel, login)
);

create index if not exists moderators_login_idx on public.moderators (login);
create index if not exists moderators_owner_idx on public.moderators (owner, channel);

alter table public.moderators enable row level security;
revoke all on public.moderators from anon;
grant select, insert, update, delete on public.moderators to authenticated;

-- ---------- 3. RLS: владелец управляет, модератор видит свои приглашения ------------
drop policy if exists moderators_select_owner on public.moderators;
create policy moderators_select_owner on public.moderators
  for select to authenticated
  using (owner = (select auth.uid()));

drop policy if exists moderators_select_self on public.moderators;
create policy moderators_select_self on public.moderators
  for select to authenticated
  using (login = public.twitch_login());

drop policy if exists moderators_insert_owner on public.moderators;
create policy moderators_insert_owner on public.moderators
  for insert to authenticated
  with check (owner = (select auth.uid()));

drop policy if exists moderators_update_owner on public.moderators;
create policy moderators_update_owner on public.moderators
  for update to authenticated
  using (owner = (select auth.uid()))
  with check (owner = (select auth.uid()));

drop policy if exists moderators_delete_owner on public.moderators;
create policy moderators_delete_owner on public.moderators
  for delete to authenticated
  using (owner = (select auth.uid()));

-- модератор может сам покинуть команду
drop policy if exists moderators_delete_self on public.moderators;
create policy moderators_delete_self on public.moderators
  for delete to authenticated
  using (login = public.twitch_login());

-- ---------- 4. Проверка права доступа ----------------------------------------------
create or replace function public.has_mod_permission(
  p_owner uuid,
  p_channel text,
  p_perm text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.moderators m
    where m.owner = p_owner
      and m.channel = lower(p_channel)
      and m.login = public.twitch_login()
      and coalesce((m.permissions ->> p_perm)::boolean, false)
  );
$$;

revoke all on function public.has_mod_permission(uuid, text, text) from public;
grant execute on function public.has_mod_permission(uuid, text, text) to authenticated;

-- ---------- 5. Сцены: доступ модератора --------------------------------------------
-- Просмотр: нужно право overlay (студия) или obs (скопировать ссылку).
drop policy if exists scenes_select_moderator on public.scenes;
create policy scenes_select_moderator on public.scenes
  for select to authenticated
  using (
    public.has_mod_permission(user_id, name, 'overlay')
    or public.has_mod_permission(user_id, name, 'obs')
  );

-- Изменение сцен — только с правом overlay.
drop policy if exists scenes_update_moderator on public.scenes;
create policy scenes_update_moderator on public.scenes
  for update to authenticated
  using (public.has_mod_permission(user_id, name, 'overlay'))
  with check (public.has_mod_permission(user_id, name, 'overlay'));

-- ---------- 6. Realtime: модератор тоже может отправлять изменения ------------------
drop policy if exists ov_send_by_moderator on realtime.messages;
create policy ov_send_by_moderator on realtime.messages
  for insert to authenticated
  with check (
    realtime.messages.extension = 'broadcast'
    and exists (
      select 1 from public.scenes s
      where public.has_mod_permission(s.user_id, s.name, 'overlay')
        and 'ov:' || s.overlay_key::text = (select realtime.topic())
    )
  );
