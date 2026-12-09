-- Розыгрыш (рулетка) для оверлея и панели бота.
-- Выполните этот файл целиком в Supabase → SQL Editor.
--
-- Таблица хранит состояние розыгрыша для каждого канала: слово входа,
-- фильтры, участников и победителя. Панель пишет сюда, бот на Render
-- добавляет участников, оверлей читает состояние через get_overlay_give().

create table if not exists public.bot_give(
  owner uuid not null references auth.users(id) on delete cascade,
  channel text not null check (channel ~ '^[a-z0-9_]{1,25}$'),
  word text not null default 'участвую',
  status text not null default 'idle' check (status in ('idle','open','closed','roll','winner')),
  subs_only boolean not null default false,
  follow_days int not null default 0 check (follow_days between 0 and 3650),
  participants jsonb not null default '[]'::jsonb,
  winner jsonb,
  spin_at bigint not null default 0,
  ends_at timestamptz,
  announce_at timestamptz,
  announced boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (owner, channel)
);

create index if not exists bot_give_channel_idx on public.bot_give (channel);
create index if not exists bot_give_announce_idx on public.bot_give (announced, announce_at);

alter table public.bot_give enable row level security;

grant select, insert, update, delete on public.bot_give to authenticated;

drop policy if exists bot_give_select on public.bot_give;
create policy bot_give_select on public.bot_give
  for select to authenticated using (owner = auth.uid());

drop policy if exists bot_give_insert on public.bot_give;
create policy bot_give_insert on public.bot_give
  for insert to authenticated with check (owner = auth.uid());

drop policy if exists bot_give_update on public.bot_give;
create policy bot_give_update on public.bot_give
  for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());

drop policy if exists bot_give_delete on public.bot_give;
create policy bot_give_delete on public.bot_give
  for delete to authenticated using (owner = auth.uid());

-- Добавление участника из чата. Вызывается ботом с service-ключом.
-- Повторные сообщения одного зрителя не создают дубликатов.
create or replace function public.give_join(
  p_channel text,
  p_login text,
  p_name text,
  p_color text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_login text := lower(regexp_replace(coalesce(p_login, ''), '[^a-zA-Z0-9_]', '', 'g'));
  v_name text := left(coalesce(nullif(trim(p_name), ''), p_login, ''), 60);
  v_color text := left(coalesce(p_color, ''), 16);
  v_row public.bot_give%rowtype;
  v_count int;
begin
  if v_login = '' then
    return jsonb_build_object('ok', false, 'error', 'empty_login');
  end if;

  select * into v_row
  from public.bot_give
  where channel = lower(p_channel) and status = 'open'
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'closed');
  end if;

  v_count := jsonb_array_length(v_row.participants);
  if exists (
    select 1 from jsonb_array_elements(v_row.participants) e
    where lower(e->>'login') = v_login
  ) then
    return jsonb_build_object('ok', true, 'joined', false, 'count', v_count);
  end if;

  if v_count >= 5000 then
    return jsonb_build_object('ok', true, 'joined', false, 'count', v_count, 'full', true);
  end if;

  update public.bot_give
  set participants = participants || jsonb_build_array(jsonb_build_object(
        'login', v_login,
        'name', v_name,
        'color', v_color,
        'at', (extract(epoch from clock_timestamp()) * 1000)::bigint
      )),
      updated_at = now()
  where owner = v_row.owner and channel = v_row.channel;

  return jsonb_build_object('ok', true, 'joined', true, 'count', v_count + 1);
end;
$$;

-- Состояние для оверлея по ключу сцены (overlay_key). Отдаём только то,
-- что нужно для картинки: слово, счётчик, участников и победителя.
create or replace function public.get_overlay_give(k uuid)
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
  select jsonb_build_object(
    'status', g.status,
    'word', g.word,
    'subs_only', g.subs_only,
    'follow_days', g.follow_days,
    'total', jsonb_array_length(g.participants),
    'participants', (
      select coalesce(jsonb_agg(e), '[]'::jsonb)
      from (
        select value as e
        from jsonb_array_elements(g.participants)
        limit 240
      ) q
    ),
    'winner', g.winner,
    'spin_at', g.spin_at,
    'ends_at', g.ends_at
  )
  from public.bot_give g
  join public.scenes s on s.user_id = g.owner and s.name = g.channel
  where s.overlay_key = k
    and g.status <> 'idle'
  limit 1;
$$;

revoke all on function public.give_join(text, text, text, text) from public;
revoke all on function public.get_overlay_give(uuid) from public;
grant execute on function public.give_join(text, text, text, text) to service_role;
grant execute on function public.get_overlay_give(uuid) to anon, authenticated;
