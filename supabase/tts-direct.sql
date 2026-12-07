-- Настройки TTS для оверлея по его ключу.
-- Нужно, чтобы оверлей мог слушать чат Twitch напрямую (IRC) и озвучивать
-- сообщения без задержки Supabase-функции. Функция возвращает только
-- настройки TTS и ничего секретного, доступ — по секретному ключу оверлея.
--
-- Выполнить один раз в SQL Editor. Можно запускать повторно.

create or replace function public.get_overlay_tts(k text)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'channel', s.name,
    'enabled', coalesce(bs.enabled, false),
    'tts', coalesce(bm.tts, '{}'::jsonb)
  )
  from public.scenes s
  left join public.bot_settings bs
    on bs.owner = s.user_id and bs.channel = s.name
  left join public.bot_modules bm
    on bm.owner = s.user_id and bm.channel = s.name
  where s.overlay_key = k
  limit 1;
$$;

revoke all on function public.get_overlay_tts(text) from public;
grant execute on function public.get_overlay_tts(text) to anon, authenticated;
