-- Синонимы команд чат-бота. Можно запускать повторно.
-- После выполнения у команды появится вкладка «Синонимы».
alter table public.bot_commands
  add column if not exists aliases text[] not null default '{}';

-- Ничего больше менять не нужно: синонимы проверяет и панель, и Edge Function.
