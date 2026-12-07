-- Русские имена команд: !тг, !привет, !донат и т.п.
-- Раньше в базе стояла проверка только на латиницу. Этот файл заменяет её
-- на латиницу + кириллицу. Можно запускать повторно.

do $$
declare c record;
begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.bot_commands'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%name%'
  loop
    execute format('alter table public.bot_commands drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.bot_commands
  add constraint bot_commands_name_check
  check (name ~ '^[a-zа-яё0-9_]{1,25}$');
