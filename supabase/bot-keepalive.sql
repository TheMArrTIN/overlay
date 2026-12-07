-- «Робот», который не даёт Edge Function засыпать.
-- Каждую минуту Supabase дергает лёгкий ?ping=1, поэтому функция остаётся
-- тёплой и первый ответ в чат не ждёт холодного старта.
--
-- Требуются расширения pg_cron и pg_net (они есть в Supabase).
-- ВАЖНО: anon-ключ ниже — публичный, он и так лежит в app.html.
-- Если проект/ключ поменяются, замените URL и ключ.

create extension if not exists pg_cron;
create extension if not exists pg_net;

do $$
declare
  fn_url text := 'https://ycqczfrphjhsnelivact.supabase.co/functions/v1/twitch-bot?ping=1';
  anon_key text := 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InljcWN6ZnJwaGpoc25lbGl2YWN0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI3Njc5ODAsImV4cCI6MjEwODM0Mzk4MH0.9GCUHuAi_g0MZWtH4DaH2Rp5iLkdelowwl3TkaTTnB4';
begin
  -- повторный запуск файла не должен плодить задачи
  perform cron.unschedule(jobid) from cron.job where jobname = 'twitch-bot-keepalive';
  perform cron.schedule(
    'twitch-bot-keepalive',
    '* * * * *',
    format(
      $job$
      select net.http_get(
        url := %L,
        headers := jsonb_build_object('Authorization', %L, 'apikey', %L),
        timeout_milliseconds := 5000
      );
      $job$,
      fn_url, 'Bearer ' || anon_key, anon_key
    )
  );
end $$;

-- Проверить, что задача создана:
-- select jobid, schedule, jobname, active from cron.job where jobname = 'twitch-bot-keepalive';
-- Посмотреть последние запуски:
-- select status, return_message, start_time from cron.job_run_details order by start_time desc limit 10;

-- Альтернатива без SQL: UptimeRobot (бесплатно) →
-- тип HTTP(s) → URL .../functions/v1/twitch-bot?ping=1 → интервал 5 минут.
-- В настройках монитора добавьте заголовок Authorization: Bearer <anon-ключ>.
