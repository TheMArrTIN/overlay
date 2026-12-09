# Постоянный чат-бот (Render)

Тот же бот, что в `supabase/functions/twitch-bot`, но с постоянным соединением
с чатом Twitch. Работает без вебхуков и без холодного старта, отвечает прямо
по IRC — примерно за 0,15–0,4 с.

## Что он делает

- подключается к `wss://irc-ws.chat.twitch.tv`, входит аккаунтом бота;
- входит во все каналы, включённые в панели (`bot_settings.enabled = true`);
- читает `!команды`, синонимы и русские имена из `bot_commands`;
- проверяет права по бейджам и кулдауны;
- отвечает в чат по IRC, реплаем если у команды включён `reply`;
- `!tts` отправляет в оверлей через Supabase Realtime, как раньше;
- раз в 30 с отмечается в `bot_runtime`, чтобы Edge Function не отвечала второй раз;
- обновляет токен Twitch сам и хранит его в `bot_secrets`.

Edge Function остаётся для алертов (фолловеры, сабы, рейды, битсы) — они
по-прежнему приходят вебхуком.

## Шаг 1. SQL в Supabase

Выполнить `supabase/bot-runtime.sql` в SQL Editor. Он создаёт `bot_runtime`
и `bot_secrets`. Без него бот всё равно запустится, но:
- будет дублирование ответов (Edge Function не узнает, что бот в сети);
- после перезапуска Render токен из переменной может оказаться недействительным.

## Шаг 2. Render

1. https://dashboard.render.com → **New → Web Service**.
2. Подключить репозиторий `TheMArrTIN/overlay`.
3. Настройки:
   - **Root Directory**: `bot-service`
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: `Free`
   - **Health Check Path**: `/health`
4. Environment → добавить переменные из `.env.example`:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `TWITCH_CLIENT_ID`
   - `TWITCH_CLIENT_SECRET`
   - `BOT_USERNAME` (`overllayplus`)
   - `BOT_ACCESS_TOKEN`
   - `BOT_REFRESH_TOKEN`
5. **Create Web Service**. В логах должно появиться:
   ```
   [bot] вошёл в чат как overllayplus
   [bot] канал подключён: #твой_канал
   ```

## Шаг 3. Не давать Render уснуть

Бесплатный веб-сервис засыпает через 15 минут без входящих HTTP-запросов,
а исходящий WebSocket сну не мешает. Поэтому нужен пинг.

Сервис уже умеет пинговать себя сам: Render передаёт переменную
`RENDER_EXTERNAL_URL`, и бот раз в 5 минут запрашивает свой `/health`.
Дополнительно (на случай, если самопинг не сработает) добавь задачу в
cron-job.org (или UptimeRobot):
- URL: `https://<имя-сервиса>.onrender.com/health`
- метод: `GET`
- интервал: каждые 5–10 минут

Первый запрос после сна «разбудит» сервис, дальше он держится.

Проверить состояние в любой момент:
```
https://<имя-сервиса>.onrender.com/status
```
Там видно `connected: true` и список каналов.

## Переменные

| Переменная | Где взять |
|---|---|
| `SUPABASE_URL` | Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | там же, `service_role` |
| `TWITCH_CLIENT_ID` | приложение бота в Twitch Dev Console |
| `TWITCH_CLIENT_SECRET` | там же |
| `BOT_USERNAME` | логин аккаунта бота |
| `BOT_ACCESS_TOKEN` | user access token бота |
| `BOT_REFRESH_TOKEN` | refresh token бота |

Токены можно получить/обновить через Edge Function: открой
`.../twitch-bot?bot=1`, авторизуйся аккаунтом бота — функция покажет готовые
`BOT_ACCESS_TOKEN` и `BOT_REFRESH_TOKEN`.

## Как перейти обратно

Если сервис остановить, через 2 минуты отметка в `bot_runtime` устареет и
Edge Function снова начнёт отвечать в чат сама. Ничего переключать не нужно.
