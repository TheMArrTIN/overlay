-- =====================================================================================
-- Исправление: "infinite recursion detected in policy for relation \"scenes\"".
--
-- Причина: политика INSERT на public.scenes проверяла лимит запросом
--   select count(*) from public.scenes ...
-- Подзапрос к той же таблице внутри её политики заставляет Postgres заново
-- применять политику и уходить в рекурсию. Из-за этого у новых пользователей
-- не создавалась сцена и падала ссылка для OBS.
--
-- Решение: считать строки в SECURITY DEFINER-функции (она обходит RLS).
--
-- Скрипт идемпотентный: его можно выполнять повторно в SQL Editor.
-- =====================================================================================

create or replace function public.scene_count_ok()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select count(*) from public.scenes s where s.user_id = (select auth.uid())) < 10;
$$;

revoke all on function public.scene_count_ok() from public;
grant execute on function public.scene_count_ok() to authenticated;

drop policy if exists "scenes_insert_own_limited" on public.scenes;
create policy "scenes_insert_own_limited" on public.scenes
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and public.scene_count_ok()
  );

-- Проверка: после выполнения создание сцены должно проходить без ошибки рекурсии.
