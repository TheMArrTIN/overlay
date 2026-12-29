# Что вытащено из `streamcontrol/*.js` и `streamcontrol/css/*.css`

JS-чанки и CSS официального веб-клиента StreamControl (Next.js / Turbopack + Tailwind v4).
Приложение — SPA-копия панели под брендом **Stream Overlay** (`streamcontrol.html` +
`sc-app.js` + `sc-app.css`), чужие файлы и бренд в исходниках не используются.

## Файлы

- `locales.json` — полные словари интерфейса `ru` / `en` / `uk`, извлечённые из чанка
  `1ogn1evee2biz.js` (3412 строк для `ru`). Структура повторяет ключи приложения:
  `nav`, `home`, `ttsConfig`, `widgets`, `overlays`, `bot`, `donations`, `auction` и т.д.
- `ru-strings.txt` — плоский список `ключ = строка` русского словаря (удобно искать тексты).
- `en-strings.txt` — то же для английского.
- `design-tokens.json` — палитра, токены светлой/тёмной тем, параметры скроллбара,
  тостов, «бенто»-карточек, шиммера и список keyframes из `streamcontrol/css/1on7039krbozi.css`
  (и `1gufqu5s3n7m7.css` + `3kmi3y7ft2dph.js` для тостов).

## Полезные находки

### TTS

- Библиотека голосов (`ttsConfig.library`): «Библиотека голосов», «Включено {enabled} из
  {total}», «Найти голос», «Голосов не найдено», сортировка «По популярности» / «По алфавиту»,
  пагинация «Страница {current} из {total}», пустые состояния, тексты удаления/редактирования.
- Пользовательские голоса (`ttsConfig.customVoices`): три способа записи образца —
  WAV-файл, запись с микрофона, фрагмент из видео/клипа Twitch; ограничения WAV до 25 МБ,
  длительность до минуты; тексты ошибок и подсказки для записи.
- Настройки TTS (`bot.modules.tts`): вкладки «Основные», «Автоозвучивание», «Доступ к команде»,
  «Запрещённые слова»; списки пользователей, игнорируемые префиксы, запрещённые слова,
  замены слов. Часть этих описаний подставлена в подсказки правой панели копии.
- Панель отправки TTS в редакторе (`editor.tts`): поиск голоса, категории, скорость, теги,
  эмоции/тоны/звуковые эффекты (шёпот, смех, пауза и т.п.).

### API TTS (из чанка `19k4tbf6b6rq-.js`)

- `GET  /tts/voices`
- `POST /tts/voices/{id}/preview` → `{ token }`, аудио по `/tts/audio/{token}`
- `POST /tts/voice-samples/twitch/inspect` — метаданные видео/клипа
- `POST /tts/voice-samples/twitch/extract` — вырезание WAV-фрагмента
- `PUT/DELETE /tts/custom-voices/{id}/image`, `DELETE /tts/custom-voices/{id}`

### Прочее

- В `nav` реального приложения есть разделы: `dashboard`, `overlays`, `widgets`,
  `streamerSettings`, `cloudObs`, `boxes` (энкодер-боксы), `restreaming`, `donations`,
  `auction`, `statistics`, `chatters`, `rewards` (баллы канала), `telegram`, `downloads`.
- Публичный каталог голосов для копии берётся из живого API `/N/TTS`
  (`https://ntts.fdev.team/api/v1/tts/speakers`), а не из чанков.

## CSS (`streamcontrol/css/`)

- `1on7039krbozi.css` (235 КБ) — основной бандл: палитра Tailwind v4, токены тем
  (`:root`, `.dark`, `.night`), утилиты и кастомные компоненты.
  - Палитра: акцент `--color-accent-500:#df3939`, `--color-accent-400:#e56060`,
    графит `#ffffff14 / #ffffff0f / #ffffff0a / #ffffff05` (в `.dark` третий уровень
    приравнен к `#ffffff14`), серый `#fff3/#fff6/#fff9/#fffc/#fff`, зелёный `#27ae60`.
  - Тёмная тема: `--background:#0a0a0a`, `--card:#ffffff0a`, `--border:#ffffff1a`,
    `--input:#ffffff14`, `--brand:#df3939`, радиус `0.5rem`.
  - Скроллбар: 6px, ползунок `--color-accent-500`, трек `--color-graphite-100`, `border-radius:3px`.
  - `.dashboard-bento`: `background:#141417bd`, `border:1px solid #ffffff11`,
    `backdrop-filter:blur(18px)`, тень `inset 0 1px #ffffff0f, 0 2px 8px #0000004d, 0 18px 42px #00000047`.
  - `.skeleton-shimmer`: градиент `100deg, transparent 15%, graphite-300 50%, transparent 85%`,
    `background-size:200% 100%`, анимация `3.2s ease-in-out infinite shimmer-loop`.
  - `#app-sidebar > nav`: маска `linear-gradient(#000 calc(100% - 1.25rem), #0000)`.
  - `.page-ambience`, `.editor-glass`, `.login-glow`, `@keyframes` — перенесены/учтены в копии.
  - `@media (prefers-reduced-motion: reduce)` отключает амбиент, шиммер и плавные переходы.
- `1gufqu5s3n7m7.css` (5.6 КБ) — стили тостера (Sonner): `min-height:80px`, `border:2px solid`,
  `border-radius:16px`, `padding:20px 48px 20px 20px`, `gap:12px`, `backdrop-filter:blur(12px)`,
  `box-shadow:0 25px 50px -12px #00000040`, шрифт 16px/24px вес 500, кнопка закрытия 32px.
  Настройки из `3kmi3y7ft2dph.js`: `position="top-center"`, `offset=24`, `gap=10`, `width=320px`,
  `--normal-bg: var(--color-graphite-400)`, `--normal-border: var(--color-graphite-100)`,
  `--normal-text: var(--color-gray-500)`; цвета иконок success `#27ae60`, error `#df3939`.
- `1g2ks5z4t42e8.css` (7.8 КБ) — self-hosted `@font-face` Inter (`unicode-range`),
  ссылается на `../media/*.woff2`, но папка `media` не приложена, поэтому в копии остались
  Google Fonts Inter + Manrope.

Что применено в копии (`sc-app.css` / `sc-app.js`): палитра графита/серого в `:root`,
скроллбар как в оригинале, маска затухания навигации в сайдбаре, «бенто»-карточки
дашборда, тосты в стиле оригинала (сверху по центру, 320px, стекло, кнопка закрытия),
обновлённый шиммер, `prefers-reduced-motion` для амбиента и шиммера.

## Разметка (`streamcontrol/index/`)

- `index/index.html` (157 КБ) — отрендеренная Next.js страница «Библиотека голосов»
  с правой панелью настроек TTS (Tailwind-классы, `data-slot`, иконки Tabler, 80 голосов
  в пагинации по 16 страниц).
- `tabler-icons.json` — 37 использованных в разметке SVG-иконок Tabler:
  `{ filled, paths: ["d ..."] }` (взяты из `streamcontrol/index/index.html`).

Что перенесено из разметки в копию (`sc-app.js`, `sc-app.css`):

- Иконки: в `sc-app.js` добавлена карта `TABLER` и хелпер `iconT()` — залитые `*-filled`
  рендерятся через `fill="currentColor"`, контурные (`volume`, `selector`, `language`,
  `user-x`, `arrow-right`, шевроны) — через `stroke`.
- Карточка голоса: `article` с радиусом 16px и padding 8px, обложка `aspect-video` 16:9
  (`graphite-200`), залитый микрофон 40px, бейджи «Кастом» (`bg-accent-500`) и счётчик
  «Озвучено сообщений: N» с иконкой `volume` и blur-подложкой, кнопки
  редактирования/удаления 32px с `pencil-filled`/`trash-filled`, имя 14px/24px semibold,
  описание 12px/16px `gray-300`, мета (ник/автор) 12px/16px `gray-200`, переключатель
  48×24 с 16px бегунком (включённый — чёрный `graphite-500` на `accent-500`).
- Шапка библиотеки: заголовок Manrope 24px/32px, кнопка «Создать голос» 168px с
  `plus-filled`, счётчик 14px/20px semibold `gray-400`, поиск/сортировка высотой 48px,
  радиус 16px, шрифт 16px, иконки `search-filled` и `selector`.
- Категории: кнопки 32px, радиус 12px, 14px semibold, фон `graphite-200`, активная —
  `accent-500/20` с текстом `accent-500`; сетка карточек с gap 12px и минимальной
  шириной 190px (в оригинале `@container`-брейкпоинты 1/2/3/4/5 колонок).
- Пагинация: «Страница N из M» и кнопки с иконками `chevrons-left` / `chevron-left` /
  `chevron-right-filled` / `chevrons-right`.
- Правая панель: 6 секций из оригинала — «Основные», «Автоозвучивание»,
  «Доступ к команде», «Игнорируемые пользователи» (`user-x`), «Запрещённые слова»
  (`forbid-2-filled`), «Замены слов» (`language`); шапка секции с иконкой 40px в плашке
  40×40 (`graphite-100`) и заголовком Manrope 18px/24px, поля/селекты 48px с радиусом
  16px, чекбоксы 24px (`check-filled`), тумблеры 48×24, кнопки «Добавить» с `plus-filled`.
- «Замены слов»: тумблер «Использовать глобальные замены» и 14 глобальных пар
  (`42 → сорак ДВА`, `7tv → севен тиви`, `ue.bot → уебо́т`, `тг → тэгэЭ` и др.) в виде
  пилюль с `arrow-right`, форма «Слово → Как произносить» и список своих замен.
- Команда TTS: статический префикс `!`, тег «это сообщение будет озвучено»
  (`accent-500/15`, текст `accent-500`, 14px, радиус 8px).
- Громкость: диапазон 0–150% (`aria-valuemax="150"` в оригинале).
- «Защита от повтора, секунд» — числовой input (`min=0 max=3600 step=1`) вместо селекта.
- «Игнорируемые пользователи», «Запрещённые слова», «Замены слов» и тумблер глобальных
  замен сохраняются в `localStorage` (`sc-voice-library-v1`): добавление по Enter/кнопке,
  удаление чипсами.
- Бренд: подсказка глобальных замен переименована в «Stream Overlay»; остальные тексты
  совпадают с оригинальной разметкой.

## Студия оверлеев (корневой `studio.html`)

- Старая встроенная реплика редактора (`/overlays/:id`, `.ove*` в JS/CSS) удалена.
- Вместо неё в оболочку копии встроен настоящий `studio.html` из корня репозитория
  в `iframe#studioFrame` — по той же схеме, что в новом `app.html`: сайдбар остаётся,
  страница `#page` и фон скрываются классом `.main.studio-mode`, iframe открывается с
  `?demo=1&embed=1` (в клоне нет авторизации, поэтому демо-режим студии; `embed=1` прячет
  собственную левую рейку студии).
- Маршрут `#/studio` (пункт «Оверлеи» и быстрые действия). Старые ссылки `#/overlays`
  и `#/overlays/:id` редиректят на `#/studio`.
- Группа сайдбара «Сцена» (как в `app.html`): «Стримеры», «Сцены и слои», «Ссылка для OBS»,
  «Вид» — отправляют в iframe `postMessage({ type: 'so-cmd', cmd })` (`ws`, `layers`, `link`,
  `fit`); команда из другой страницы сначала открывает студию и дожидается загрузки iframe.
- Сообщение `so-nav` из студии возвращает панель на `#/home`; заголовок — «Студия · Stream Overlay».

## Оптимизация прокрутки и чистка голосов

- Убраны тяжёлые эффекты, пересчитывавшиеся каждый кадр при прокрутке: `filter: blur(40px)`
  и `mask-image` у лучей `.page-ambience`, `backdrop-filter` у `.gcard`, `.card.bento`,
  `.acct-chip`, `.icon-btn`, бейджей и кнопок карточек голосов, `scroll-behavior: smooth`
  у `.page`. Лучи теперь анимируются только `translate`/`opacity` (2 анимации вместо 5),
  затухание к низу — статичный градиент `::after`, у карточек и страницы
  `animation-fill-mode: backwards` вместо `both`, панели `.vl-panel` непрозрачные.
- Демо-голос «Старый бог» удалён из кода: `custom` по умолчанию пуст, а при загрузке
  сохранённого состояния (`sc-voice-library-v1`) старая запись `staryi-bog` отфильтровывается.
