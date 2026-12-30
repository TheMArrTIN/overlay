/* Stream Overlay landing — 12 feature-tour scenes (static demo markup) */
(() => {
  'use strict';

  const ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    chat: '<path d="M20 15a3 3 0 0 1-3 3H9l-4 3v-3.6A3 3 0 0 1 4 15V7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3z"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2"/><path d="M9 2h6"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10"/><path d="M15 9.5c-.6-1-1.7-1.5-3-1.5-1.6 0-2.8.8-2.8 2s1 1.8 2.8 2c2 .2 3 1 3 2.2 0 1.3-1.3 2.1-3 2.1-1.4 0-2.6-.6-3.2-1.6"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8"/><path d="M12 8v12"/><path d="M12 8c-1.5-3-5-3.5-5-1.2S9.5 8 12 8zm0 0c1.5-3 5-3.5 5-1.2S14.5 8 12 8z"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0"/><path d="M12 18v3"/><path d="M9 21h6"/>',
    bot: '<rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4"/><circle cx="9" cy="13" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="13" r="1" fill="currentColor" stroke="none"/><path d="M9 16.5h6"/>',
    send: '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 5.5a3.2 3.2 0 0 1 0 6.2"/><path d="M18 20a6 6 0 0 0-2-4.5"/>',
    heart: '<path d="M20.8 5.6a5.2 5.2 0 0 0-7.4 0L12 7l-1.4-1.4a5.2 5.2 0 0 0-7.4 7.4L12 21l8.8-8a5.2 5.2 0 0 0 0-7.4z"/>',
    play: '<path d="M8 5.5v13l10-6.5z" fill="currentColor" stroke="none"/>',
    pause: '<rect x="7" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="13.5" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none"/>',
    replay: '<path d="M19.9 13a8 8 0 1 1-9.9-8.8c3.9-1 7.9 1 9.4 4.7"/><path d="M20 4v5h-5"/>',
    skip: '<path d="M5 5v14l9-7z" fill="currentColor" stroke="none"/><path d="M18 5v14"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
    plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    cloud: '<path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 17.7 8.2 4 4 0 0 1 17 18z"/>',
    camera: '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 10 5-3v10l-5-3z"/>',
    monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8"/><path d="M12 16v4"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18h2"/>',
    chart: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>',
    bolt: '<path d="M13 2 4 14h6l-1 8 9-12h-6z" fill="currentColor" stroke="none"/>',
    twitch: '<path d="M4.3 2.5 2.5 6.8v11.7h4.2v2.9h2.4l2.9-2.9h3.6l5.9-5.9V2.5H4.3zm14.5 9.3-3.4 3.4h-4.2l-2.4 2.4v-2.4H6V4.2h12.8v7.6z" fill="currentColor" stroke="none"/><path d="M13.6 6.7h1.7v4.1h-1.7zM9.6 6.7h1.7v4.1H9.6z" fill="currentColor" stroke="none"/>',
    volume: '<path d="M4 10v4h3l4 4V6L7 10z"/><path d="M15 9.5a3.5 3.5 0 0 1 0 5"/><path d="M17.5 7a7 7 0 0 1 0 10"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1-1"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="m4 17 4.5-4.5 3.5 3.5 3-3L20 18"/>',
    sparkles: '<path d="M12 3l1.7 4.8L18.5 9.5l-4.8 1.7L12 16l-1.7-4.8L5.5 9.5l4.8-1.7z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
    wifiOff: '<path d="M2 2l20 20"/><path d="M8.5 8.6A10 10 0 0 1 21 9.5"/><path d="M5 12.5a10 10 0 0 1 4-2.3"/><path d="M8.5 16a5 5 0 0 1 7 1"/><circle cx="12" cy="19.5" r=".8" fill="currentColor"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 16 9 5 9-5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    shield: '<path d="M12 2.6 20 6v5.7c0 4.7-3.2 8.1-8 9.7-4.8-1.6-8-5-8-9.7V6l8-3.4z"/><path d="m8.5 12 2.4 2.4 4.6-4.8"/>'
  };

  const icon = (name, size = 18) =>
    `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;

  const person = `
    <svg class="stream-person" viewBox="0 0 120 120" aria-hidden="true">
      <path d="M18 120c0-26 17-42 42-42s42 16 42 42z" fill="#df3939"/>
      <rect x="51" y="66" width="18" height="18" rx="7" fill="#e7b28e"/>
      <circle cx="60" cy="49" r="23" fill="#f2c6a0"/>
      <path d="M36 48c0-17 10-28 25-28 15 0 25 11 25 27-5-8-13-11-25-11-11 0-19 4-25 12z" fill="#2a1a2e"/>
      <circle cx="51" cy="50" r="2.2" fill="#2a1a2e"/><circle cx="69" cy="50" r="2.2" fill="#2a1a2e"/>
      <path d="M53 59c4 4 10 4 14 0" fill="none" stroke="#9c4a3f" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M38 80c8 5 36 5 44 0" fill="none" stroke="#f2c6a0" stroke-width="5" stroke-linecap="round"/>
    </svg>`;

  const streamBg = (extra = '') => `
    <div class="stream-bg">
      <div class="stream-sun"></div>
      <div class="stream-mtn"></div>
      <div class="stream-mtn m2"></div>
      ${person}
      ${extra}
    </div>`;

  const winBar = (url, live = true) => `
    <div class="win-bar">
      <span class="win-dots"><i></i><i></i><i></i></span>
      <span class="win-url">${icon('link', 11)}${url}</span>
      ${live ? '<span class="win-live"><i></i>В эфире</span>' : '<span></span>'}
    </div>`;

  const editorToolbar = `
    <div class="editor-toolbar">
      <span class="tool-ic">${icon('bolt', 15)}</span>
      <span class="tool-pill">${icon('grid', 13)}Основной ${icon('chevronDown', 11)}</span>
      <span class="tool-pill">${icon('image', 13)}Медиатека</span>
      <span class="tool-spacer"></span>
      <span class="tool-round">${icon('eye', 13)}</span>
      <span class="tool-round">${icon('users', 13)}</span>
      <span class="tool-round red">${icon('play', 13)}</span>
    </div>`;

  const editorChat = `
    <div class="editor-chat">
      <div class="editor-chat-side">
        <span class="avatar">N</span>
        <span><b>nightowl</b><small>Проходим финал…</small></span>
      </div>
      <div class="editor-chat-main">
        <span><b>thon:</b> погнали на босса</span>
        <span><span class="u2">pixellina:</span> ахахах</span>
        <span><span class="u3">lisa_w:</span> привет всем!</span>
        <span><span class="u4">k1r1ll:</span> +1</span>
      </div>
    </div>`;

  const editorScene = (canvas, withChat = true) => `
    <div class="win">
      ${winBar('app.streamoverlay.io')}
      ${editorToolbar}
      <div class="editor-body">
        <div class="editor-canvas">${streamBg(canvas)}</div>
        ${withChat ? editorChat : ''}
      </div>
    </div>`;

  const overlayBits = `
    <div class="ov-timer">${icon('timer', 13)}Розыгрыш в 20:00</div>
    <div class="ov-goal"><span>На новую камеру <b>62%</b></span><i><em></em></i></div>
    <div class="ov-chat"><b>thon:</b> погнали на босса<br><span class="u2">pixellina:</span> ахахах<br><span class="u3">lisa_w:</span> привет всем!</div>`;

  const widgetRows = [
    ['chat', 'Чат', 'Сообщения зрителей', '#2f7df6', true, false],
    ['eye', 'Счётчик зрителей', 'Сколько смотрят сейчас', '#df3939', true, false],
    ['timer', 'Таймер', 'До начала или конца', '#18a56b', true, true],
    ['coin', 'Донатофон', 'Деньги на мечту', '#e0a12a', false, false],
    ['image', 'Баннеры', 'Реклама и анонсы', '#8b5cf6', false, false],
    ['sparkles', 'Компоненты', 'Эффекты и мини-игры', '#e0457b', false, false]
  ].map(([ic, title, sub, color, on, active]) => `
    <div class="widget-row${on ? ' is-on' : ''}${active ? ' is-active' : ''}">
      <span class="widget-ic" style="background:${color}">${icon(ic, 16)}</span>
      <span><b>${title}</b><small>${sub}</small></span>
      <span class="widget-state">${on ? icon('check', 12) : icon('plus', 12)}</span>
    </div>`).join('');

  const donationRows = [
    ['DA', '#f26b3a', 'Маша', 'На новый микрофон, удачи на стриме!', '1 500 ₽', '12:42', true],
    ['DX', '#2f7df6', 'gordn_n', 'За лучший стрим!', '500 ₽', '12:39', false],
    ['DP', '#18a56b', 'thon', 'На кофе стримеру', '300 ₽', '12:31', false],
    ['DL', '#8b5cf6', 'lisa_w', 'Привет из чата!', '1 000 ₽', '12:20', false],
    ['DA', '#f26b3a', 'k1r1ll', 'Поддержка канала', '250 ₽', '12:08', false]
  ].map(([tag, color, name, msg, sum, time, fresh]) => `
    <div class="don-row${fresh ? ' is-new' : ''}">
      <span class="don-platform" style="background:${color}">${tag}</span>
      <span class="don-main"><b>${name}</b><span>${msg}</span></span>
      <span class="don-amount">${sum}<small>${time}</small></span>
      <span class="don-actions">
        <span class="don-act">${icon('replay', 13)}</span>
        <span class="don-act">${icon('skip', 13)}</span>
      </span>
    </div>`).join('');

  const lots = [
    ['Кооператив с чатом', '24,8%', '4 000', '#3ddc97'],
    ['Гонки', '23,6%', '3 800', '#f0a12a'],
    ['Хоррор на ночь', '22,4%', '3 600', '#2f7df6'],
    ['Ретро-платформер', '19,8%', '3 200', '#df3939'],
    ['Симулятор фермы', '5,6%', '900', '#a970ff'],
    ['Стрим на улице', '3,7%', '600', '#2aabee']
  ].map(([name, pct, sum, color], i) => `
    <div class="lot-row${i === 0 ? ' is-first' : ''}">
      <span class="lot-rank">${i + 1}</span>
      <span class="lot-dot" style="background:${color}"></span>
      <span class="lot-name">${name}</span>
      <span class="lot-pct">${pct}</span>
      <span class="lot-sum">${icon('coin', 12)}${sum}</span>
    </div>`).join('');

  const waveBars = Array.from({ length: 30 }, (_, i) => {
    const h = 6 + Math.round(Math.abs(Math.sin(i * 1.7)) * 20);
    return `<i style="height:${h}px;animation-delay:-${(i % 9) * 0.11}s"></i>`;
  }).join('');
  const eqBars = Array.from({ length: 5 }, (_, i) => `<i style="height:${8 + (i % 3) * 4}px;animation-delay:-${i * 0.13}s"></i>`).join('');

  const voiceRows = [
    ['А', 'Алёна', 'Женский · мягкий', true],
    ['Д', 'Дмитрий', 'Мужской · низкий', false],
    ['Я', 'Мой голос', 'Создан из записи', false]
  ].map(([letter, name, sub, active]) => `
    <div class="voice-row${active ? ' is-active' : ''}">
      <span class="voice-avatar">${letter}</span>
      <span><b>${name}</b><small>${sub}</small></span>
      <span class="voice-play">${icon('play', 11)}</span>
    </div>`).join('');

  const cmdRows = [
    ['!пк', 'Сборка ПК'],
    ['!расписание', 'Расписание стримов'],
    ['!соцсети', 'Ссылки на соцсети'],
    ['!донат', 'Ссылка на донаты']
  ].map(([cmd, label]) => `
    <div class="cmd-row"><code>${cmd}</code><span>${label}</span><span class="cmd-toggle"></span></div>`).join('');

  const bars = [38, 52, 44, 66, 58, 78, 70, 88, 64, 92, 74, 100]
    .map(h => `<i style="height:${h}%"></i>`).join('');
  const modRows = [
    ['М', 'Маша', '9.8', 'linear-gradient(135deg,#a970ff,#5b3bd6)'],
    ['G', 'gordn_n', '9.5', 'linear-gradient(135deg,#18a56b,#0e7a6a)'],
    ['K', 'k1r1ll', '9.2', 'linear-gradient(135deg,#f0a12a,#b86a12)']
  ].map(([l, name, score, bg]) => `
    <div class="mod-row"><span class="avatar" style="background:${bg}">${l}</span><b>${name}</b><em>${score}</em></div>`).join('');
  const calDays = [['Пн', '12'], ['Вт', '13'], ['Ср', '14', true], ['Чт', '15'], ['Пт', '16'], ['Сб', '17'], ['Вс', '18']]
    .map(([d, n, live]) => `<div class="cal-day${live ? ' is-live' : ''}"><b>${n}</b>${d}</div>`).join('');

  window.SC_SCENES = [
    {
      cat: 'Оформление',
      title: 'Оверлей',
      desc: 'Вы и модераторы меняете эфир одновременно и видите курсоры друг друга. Зрители сразу видят результат.',
      html: editorScene(`
        ${overlayBits}
        <div class="sel-box" style="left:3.5%;top:4%;width:31%;height:14%"></div>
        <div class="sel-box" style="left:61%;top:4%;width:35%;height:17%"></div>
        <div class="sel-box" style="left:3.5%;top:66%;width:40%;height:29%"></div>
        <div class="sel-box" style="left:67%;top:38%;width:25%;height:52%"></div>
        <div class="cursor-tag" style="left:31%;top:21%">Маша</div>
        <div class="cursor-tag blue" style="left:86%;top:62%">Вы</div>
        <div class="cursor-tag green" style="left:9%;top:88%">gordn_n</div>`)
    },
    {
      cat: 'Виджеты',
      title: 'Виджеты',
      desc: 'Чат, счётчик зрителей, таймер, донатофон и эффекты. Добавьте готовый виджет и настройте под свой стиль.',
      html: `
        <div class="win">
          ${winBar('app.streamoverlay.io')}
          <div class="widgets-body">
            <div class="widgets-side">
              <div class="widgets-title">Виджеты</div>
              ${widgetRows}
            </div>
            <div class="widgets-preview">
              ${streamBg(`
                <div class="ov-timer">${icon('timer', 12)}<span>До розыгрыша</span><b>14:56</b></div>
                <div class="ov-viewers">${icon('eye', 13)} 1 299</div>
                <div class="ov-chat"><b>thon:</b> погнали на босса<br><span class="u2">pixellina:</span> ахахах<br><span class="u3">lisa_w:</span> привет всем!</div>`)}
            </div>
          </div>
        </div>`
    },
    {
      cat: 'Донаты',
      title: 'Все донаты в одном списке',
      desc: 'DonationAlerts, DonateX, DonatePay и Donli – в общей истории. Модератор пропускает и повторяет донаты прямо в редакторе оверлея.',
      html: `
        <div class="win">
          ${winBar('app.streamoverlay.io')}
          <div class="don-head">
            <h4>Донаты</h4>
            <div class="don-tabs">
              <span class="don-tab is-active">Все</span>
              <span class="don-tab">DonationAlerts</span>
              <span class="don-tab">DonateX</span>
              <span class="don-tab">DonatePay</span>
            </div>
          </div>
          <div class="don-list">${donationRows}</div>
        </div>`
    },
    {
      cat: 'Интерактив',
      title: 'Награды за баллы канала',
      desc: 'Зритель тратит баллы прямо в чате Twitch, а в эфире играет звук или срабатывает эффект. Если награда не сработала, баллы вернутся.',
      html: `
        <div class="win">
          ${winBar('twitch.tv/themartin098')}
          <div class="rewards-body">
            <div class="twitch-chat">
              <div class="twitch-chat-head"><span>${icon('twitch', 14)}</span>Чат Twitch</div>
              <div class="twitch-lines">
                <span><b>thon:</b> погнали на босса</span>
                <span><b>pixellina:</b> ахахах</span>
                <span><b>gordn_n:</b> сейчас будет громко</span>
                <span><b>lisa_w:</b> привет всем!</span>
                <span><b>k1r1ll:</b> +1</span>
              </div>
              <div class="twitch-redeem">${icon('gift', 15)}<span><b>gordn_n</b> активировал награду «Барабанная дробь»</span></div>
            </div>
            <div class="reward-card">
              <div class="reward-ic">${icon('music', 30)}</div>
              <h4>Барабанная дробь</h4>
              <p>Награда за 5 000 баллов канала</p>
              <div class="reward-points">${icon('coin', 15)} −5 000 баллов</div>
              <div class="reward-status warn">${icon('replay', 13)} Не сработало — баллы вернутся</div>
            </div>
          </div>
        </div>`
    },
    {
      cat: 'Интерактив',
      title: 'Аукцион и колесо',
      desc: 'Донаты превращаются в ставки, а лоты сами встают по местам. Победителя можно определить по ставкам или разыграть на колесе.',
      html: `
        <div class="win">
          ${winBar('app.streamoverlay.io')}
          <div class="auction-body">
            <div class="auction-main">
              <div class="auction-head">
                <h4>Аукцион</h4>
                <div class="auction-tabs">
                  <span class="auction-tab is-active">Аукцион</span>
                  <span class="auction-tab">Колесо рандома</span>
                </div>
              </div>
              <div class="lot-list">${lots}</div>
            </div>
            <div class="auction-side">
              <div class="auction-timer"><small>Таймер аукциона</small><b>00:09:06</b></div>
              <div class="auction-bids">
                <h5>Ставки из донатов</h5>
                <div class="bid-row"><span><b>thon</b><span>Кооператив с чатом</span></span><em>+2 000</em></div>
                <div class="bid-row"><span><b>Маша</b><span>Гонки</span></span><em>+800</em></div>
                <div class="bid-row"><span><b>gordn_n</b><span>Хоррор на ночь</span></span><em>+1 500</em></div>
                <div class="bid-row"><span><b>lisa_w</b><span>Ретро-платформер</span></span><em>+600</em></div>
              </div>
            </div>
          </div>
        </div>`
    },
    {
      cat: 'TTS',
      title: 'Озвучка сообщений',
      desc: 'Зритель пишет в чат, и его сообщение звучит в эфире. Выберите готовый голос или создайте свой.',
      html: `
        <div class="win">
          ${winBar('app.streamoverlay.io')}
          <div class="tts-body">
            <div class="tts-left">
              <div class="tts-msg">
                <div class="tts-msg-head">
                  <span class="avatar" style="width:24px;height:24px;font-size:10px;background:linear-gradient(135deg,#ff7a5c,#b81f2c)">L</span>
                  <b>lisa_w</b><small>сообщение из чата</small>
                </div>
                <div class="tts-bubble">Привет всем! Как вам сегодняшний стрим?</div>
                <div class="tts-wave">${waveBars}</div>
              </div>
              <div class="tts-now"><span class="eq">${eqBars}</span><span>Озвучивается голосом «Алёна»</span></div>
            </div>
            <div class="tts-right">
              <h4>Голос для озвучки</h4>
              ${voiceRows}
              <div class="tts-send">${icon('volume', 15)} Озвучить сообщение</div>
            </div>
          </div>
        </div>`
    },
    {
      cat: 'Бот',
      title: 'Команды для чата',
      desc: 'Зритель пишет команду, бот отвечает за вас: про сборку ПК, расписание или соцсети.',
      html: `
        <div class="win">
          ${winBar('twitch.tv/themartin098')}
          <div class="cmd-body">
            <div class="twitch-chat">
              <div class="twitch-chat-head"><span>${icon('twitch', 14)}</span>Чат Twitch</div>
              <div class="cmd-lines">
                <span><b>k1r1ll:</b> !пк</span>
                <span class="cmd-bot"><span class="cmd-bot-tag">БОТ</span>Сборка: Ryzen 7 7800X3D, RTX 4070 Super, 32 ГБ DDR5</span>
                <span><b>pixellina:</b> !расписание</span>
                <span class="cmd-bot"><span class="cmd-bot-tag">БОТ</span>Стримы каждый день в 19:00 по МСК</span>
                <span><b>thon:</b> !соцсети</span>
                <span class="cmd-bot"><span class="cmd-bot-tag">БОТ</span>Telegram: t.me/themartin098 · YouTube: @themartin</span>
                <span><b>lisa_w:</b> !пк</span>
                <span class="cmd-bot"><span class="cmd-bot-tag">БОТ</span>Сборка: Ryzen 7 7800X3D, RTX 4070 Super, 32 ГБ DDR5</span>
              </div>
            </div>
            <div class="cmd-list">
              <h4>Команды бота</h4>
              ${cmdRows}
            </div>
          </div>
        </div>`
    },
    {
      cat: 'Каналы',
      title: 'Название и категория',
      desc: 'Меняйте название, категорию и теги каналов Twitch прямо из редактора оверлея.',
      html: `
        <div class="win">
          ${winBar('app.streamoverlay.io')}
          <div class="channel-body">
            <div class="channel-form">
              <h4>${icon('twitch', 18)} Канал Twitch</h4>
              <div class="field"><label>Название трансляции</label><div class="input">Собираем ПК мечты и играем с чатом</div></div>
              <div class="field"><label>Категория</label><div class="input">${icon('grid', 13)} Just Chatting</div></div>
              <div class="field"><label>Теги</label><div class="tags"><span class="tag">Русский</span><span class="tag">Сборка ПК</span><span class="tag">Общение</span><span class="tag">Cozy</span></div></div>
              <div class="field"><label>Язык</label><div class="input">Русский</div></div>
            </div>
            <div class="channel-preview">
              ${streamBg(`
                <span class="win-live live-badge"><i></i>В эфире</span>
                <div class="preview-info"><b>Собираем ПК мечты и играем с чатом</b><span>Just Chatting · 1 284 зрителя</span></div>`)}
            </div>
          </div>
        </div>`
    },
    {
      cat: 'Каналы',
      title: 'Telegram-канал',
      desc: 'Запустите трансляцию в OBS – и пост о начале стрима сам выйдет в вашем канале.',
      html: `
        <div class="win">
          ${winBar('app.streamoverlay.io')}
          <div class="tg-body">
            <div class="tg-flow">
              <div class="tg-node obs">${icon('monitor', 30)}<small>OBS запущен</small></div>
              <div class="tg-link"></div>
              <div class="tg-node tg">${icon('send', 28)}<small>Пост в канале</small></div>
            </div>
            <div class="tg-phone">
              <div class="tg-screen">
                <div class="tg-top"><span class="tg-ava">SO</span><span>Stream Overlay<small>канал · 12 480 подписчиков</small></span></div>
                <div class="tg-post">
                  <div class="tg-post-media">${streamBg('')}<span class="play">${icon('play', 16)}</span></div>
                  <p><b>Эфир начался!</b> Собираем ПК мечты и играем с чатом. Заходите — будет интересно.</p>
                  <div class="tg-meta"><span>${icon('eye', 11)} 1 284</span><span>только что</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>`
    },
    {
      cat: 'OBS',
      title: 'Облачный OBS',
      desc: 'Для стримов с телефона и нестабильного интернета. Связь пропала – OBS на нашем сервере держит эфир, пока вы не вернётесь.',
      html: `
        <div class="win">
          ${winBar('app.streamoverlay.io')}
          <div class="cloud-body">
            <div class="cloud-side is-bad">
              <div class="cloud-ic">${icon('wifiOff', 24)}</div>
              <b>Телефон</b><small>Связь пропала<br>на 12 секунд</small>
            </div>
            <div class="cloud-center">
              <div class="cloud-logo">${icon('cloud', 30)}</div>
              <h4>Облачный OBS</h4>
              <p>Эфир держится на сервере, пока вы не вернётесь</p>
              <div class="cloud-stats">
                <div class="cloud-stat"><b>6 000</b><small>кбит/с</small></div>
                <div class="cloud-stat"><b>01:42:18</b><small>в эфире</small></div>
                <div class="cloud-stat"><b>0</b><small>потерь</small></div>
              </div>
              <div class="cloud-live"><i class="live-pulse"></i> Эфир идёт без вас</div>
            </div>
            <div class="cloud-side is-good">
              <div class="cloud-ic">${icon('monitor', 24)}</div>
              <b>Стрим-ПК</b><small>Переподключение<br>выполнено</small>
            </div>
          </div>
        </div>`
    },
    {
      cat: 'OBS',
      title: 'Плагин для OBS',
      desc: 'Оверлей добавляется прямо в OBS, а команда видит предпросмотр эфира без задержки платформы.',
      html: `
        <div class="win">
          ${winBar('OBS Studio · Stream Overlay')}
          <div class="obs-body">
            <div class="obs-panel">
              <h5>${icon('monitor', 12)} Предпросмотр эфира</h5>
              <div class="obs-preview">
                ${streamBg(`
                  <div class="ov-timer">${icon('timer', 11)}Розыгрыш в 20:00</div>
                  <div class="ov-goal"><span>На новую камеру <b>62%</b></span><i><em></em></i></div>
                  <div class="ov-chat"><b>thon:</b> погнали на босса<br><span class="u2">pixellina:</span> ахахах</div>`)}
              </div>
            </div>
            <div class="obs-dock">
              <div class="obs-dock-head"><span class="dot"></span>Stream Overlay Dock<small>Задержка 0.2 сек</small></div>
              <div class="obs-thumbs">
                <div class="obs-thumb">${streamBg('')}<span>Основной</span></div>
                <div class="obs-thumb">${streamBg('')}<span>Чат</span></div>
                <div class="obs-thumb">${streamBg('')}<span>Донаты</span></div>
              </div>
              <div class="obs-note">Оверлей добавлен прямо в OBS. Команда видит предпросмотр эфира без задержки платформы.</div>
            </div>
          </div>
        </div>`
    },
    {
      cat: 'Статистика',
      title: 'Канал и команда в цифрах',
      desc: 'Зрители, фолловеры и донаты за неделю, месяц или всё время – с ростом и рекордами. Каждый эфир в календаре, а модераторы получают оценку за скорость, активность и присутствие.',
      html: `
        <div class="win">
          ${winBar('app.streamoverlay.io')}
          <div class="stats-body">
            <div class="stats-top">
              <div class="stat-card"><small>Зрители за неделю</small><b>1 284</b><em>+18% к прошлой</em></div>
              <div class="stat-card"><small>Новые фолловеры</small><b>342</b><em>+12% к прошлой</em></div>
              <div class="stat-card"><small>Донаты за неделю</small><b>12 450 ₽</b><em>Рекорд: 18 200 ₽</em></div>
            </div>
            <div class="stats-mid">
              <div class="stats-chart"><h5>Зрители за неделю</h5><div class="bars">${bars}</div></div>
              <div class="stats-mods"><h5>Оценки модераторов</h5>${modRows}</div>
            </div>
            <div class="stats-cal">${calDays}</div>
          </div>
        </div>`
    }
  ];
})();
