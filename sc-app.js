/* StreamControl UI clone — logic, routing, pages, animations */
(() => {
  'use strict';

  /* ---------------- icons ---------------- */
  const P = {
    home: '<path d="m3 10.5 9-7 9 7"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    dollar: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10"/><path d="M15 9.5c-.6-1-1.7-1.5-3-1.5-1.6 0-2.8.8-2.8 2s1 1.8 2.8 2c2 .2 3 1 3 2.2 0 1.3-1.3 2.1-3 2.1-1.4 0-2.6-.6-3.2-1.6"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="m4 17 4.5-4.5 3.5 3.5 3-3L20 18"/>',
    chat: '<path d="M20 15a3 3 0 0 1-3 3H9l-4 3v-3.6A3 3 0 0 1 4 15V7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3z"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0"/><path d="M12 18v3"/><path d="M9 21h6"/>',
    gavel: '<path d="m14 3 7 7-3 3-7-7z"/><path d="m10 7 7 7-3 3-7-7z"/><path d="m3 21 8-8"/><path d="M14 14l3 3"/>',
    cloud: '<path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 17.7 8.2 4 4 0 0 1 17 18z"/>',
    terminal: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="m7 9 3 3-3 3"/><path d="M13 15h4"/>',
    puzzle: '<path d="M10 4h4v2.2a1.8 1.8 0 0 0 3.6 0V4H20v4.2a1.8 1.8 0 0 1 0 3.6H20V20h-6.2a1.8 1.8 0 0 0-3.6 0V20H4v-6.2a1.8 1.8 0 0 1 0-3.6H4V4z"/>',
    download: '<path d="M12 3v12"/><path d="m7 11 5 5 5-5"/><path d="M5 20h14"/>',
    bell: '<path d="M18 15V10a6 6 0 1 0-12 0v5l-2 3h16z"/><path d="M10 21h4"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.11a1.7 1.7 0 0 0-1.1-1.55 1.7 1.7 0 0 0-1.88.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1.03H3a2 2 0 1 1 0-4h.11A1.7 1.7 0 0 0 4.66 8.9a1.7 1.7 0 0 0-.34-1.88l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6h.05A1.7 1.7 0 0 0 10.08 3V3a2 2 0 1 1 4 0v.11a1.7 1.7 0 0 0 1.03 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9v.05a1.7 1.7 0 0 0 1.56 1.03H21a2 2 0 1 1 0 4h-.11a1.7 1.7 0 0 0-1.49.92z"/>',
    plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    chevronRight: '<path d="m9 5 7 7-7 7"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    more: '<circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
    x: '<path d="M6 6l12 12"/><path d="M18 6 6 18"/>',
    play: '<path d="M8 5.5v13l10-6.5z" fill="currentColor" stroke="none"/>',
    volume: '<path d="M4 10v4h3l4 4V6L7 10z"/><path d="M15 9.5a3.5 3.5 0 0 1 0 5"/><path d="M17.5 7a7 7 0 0 1 0 10"/>',
    zap: '<path d="M13 2 4 14h6l-1 8 9-12h-6z" fill="currentColor" stroke="none"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 5.5a3.2 3.2 0 0 1 0 6.2"/><path d="M18 20a6 6 0 0 0-2-4.5"/>',
    wifiOff: '<path d="M2 2l20 20"/><path d="M8.5 8.6A10 10 0 0 1 21 9.5"/><path d="M5 12.5a10 10 0 0 1 4-2.3"/><path d="M8.5 16a5 5 0 0 1 7 1"/><circle cx="12" cy="19.5" r=".8" fill="currentColor"/>',
    radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
    external: '<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>',
    sliders: '<path d="M4 6h10"/><path d="M18 6h2"/><circle cx="16" cy="6" r="2"/><path d="M4 12h4"/><path d="M12 12h8"/><circle cx="10" cy="12" r="2"/><path d="M4 18h12"/><path d="M20 18h0"/><circle cx="18" cy="18" r="2"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V5h6v2"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v5"/><path d="M14 11v5"/>',
    arrowLeft: '<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-.9.8-.9 1.4v.3"/><circle cx="12" cy="17" r=".8" fill="currentColor"/>',
    monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8"/><path d="M12 16v4"/>',
    camera: '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 10 5-3v10l-5-3z"/>',
    sparkles: '<path d="M12 3l1.7 4.8L18.5 9.5l-4.8 1.7L12 16l-1.7-4.8L5.5 9.5l4.8-1.7z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
    radio: '<circle cx="12" cy="12" r="2.2"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4"/><path d="M16.2 16.2a6 6 0 0 0 0-8.4"/><path d="M4.9 4.9a10 10 0 0 0 0 14.2"/><path d="M19.1 19.1a10 10 0 0 0 0-14.2"/>',
    coins: '<circle cx="9" cy="9" r="5"/><path d="M15.5 5.2a5 5 0 1 1-5.3 8.6"/><path d="M9 6.5v5"/><path d="M7 9h4"/>',
    chart: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>',
    send: '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/>',
    settings2: '<path d="M4 6h9"/><path d="M17 6h3"/><circle cx="15" cy="6" r="2"/><path d="M4 12h3"/><path d="M11 12h9"/><circle cx="9" cy="12" r="2"/><path d="M4 18h9"/><path d="M17 18h3"/><circle cx="15" cy="18" r="2"/>',
    grip: '<circle cx="5" cy="9" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="9" r="1.4" fill="currentColor" stroke="none"/><circle cx="19" cy="9" r="1.4" fill="currentColor" stroke="none"/><circle cx="5" cy="15" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="15" r="1.4" fill="currentColor" stroke="none"/><circle cx="19" cy="15" r="1.4" fill="currentColor" stroke="none"/>',
    broadcast: '<path d="M18.364 19.364a9 9 0 1 0-12.728 0"/><path d="M15.536 16.536a5 5 0 1 0-7.072 0"/><circle cx="12" cy="12" r="1"/>',
    robot: '<rect x="5" y="5" width="14" height="13" rx="2"/><path d="M12 2v3"/><path d="M9 12v.01"/><path d="M15 12v.01"/><path d="M9 18v3"/><path d="M15 18v3"/>',
    arrowUpRight: '<path d="M17 7 7 17"/><path d="M8 7h9v9"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    gauge: '<path d="M12 14 16 10"/><path d="M3.5 18a9 9 0 1 1 17 0"/><circle cx="12" cy="14" r="1.2"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1-1"/>',
    qrcode: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3z"/><path d="M20 14v.01"/><path d="M14 20h.01"/><path d="M17 17h4v4h-4z"/>',
    video: '<rect x="2.5" y="6" width="13" height="12" rx="2"/><path d="m15.5 10 6-3v10l-6-3z"/>',
    desktop: '<rect x="2.5" y="4" width="19" height="12" rx="2"/><path d="M8 20h8"/><path d="M12 16v4"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18h2"/>',
    pause: '<rect x="7" y="5" width="3.5" height="14" rx="1"/><rect x="13.5" y="5" width="3.5" height="14" rx="1"/>',
    stop: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-.8 1.5-1.7-.5-1 .1-2.3 1.5-2.3H17a4 4 0 0 0 4-4c0-5-4-10-9-10Z"/><circle cx="7.5" cy="10" r="1"/><circle cx="11" cy="7" r="1"/><circle cx="15.5" cy="8.5" r="1"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10"/><path d="M15 9.5c-.6-1-1.7-1.5-3-1.5-1.6 0-2.8.8-2.8 2s1 1.8 2.8 2c2 .2 3 1 3 2.2 0 1.3-1.3 2.1-3 2.1-1.4 0-2.6-.6-3.2-1.6"/>',
    cart: '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M3 4h2l2.5 11h11L21 7H6"/>',
    dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="9" r="1" fill="currentColor" stroke="none"/><circle cx="9" cy="15" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="15" r="1" fill="currentColor" stroke="none"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2"/><path d="M9 2h6"/>',
    reload: '<path d="M19.933 13.041a8 8 0 1 1-9.925-8.788c3.899-1 7.935 1.007 9.425 4.747"/><path d="M20 4v5h-5"/>',
    caretUp: '<path d="M11.3 7.3a1 1 0 0 1 1.32-.09l.09.09 6 6a1 1 0 0 1-.7 1.71H6a1 1 0 0 1-.7-1.71z" fill="currentColor" stroke="none"/>',
    caretDown: '<path d="M18 9a1 1 0 0 1 .7 1.71l-6 6a1 1 0 0 1-1.4 0l-6-6A1 1 0 0 1 6 9z" fill="currentColor" stroke="none"/>',
    pin: '<path d="M15.1 3.2a1 1 0 0 1 1.4 0l4.3 4.3a1 1 0 0 1-.1 1.5l-3.1 2.6-1.4 3.8a1 1 0 0 1-.2.3l-1.5 1.5a1 1 0 0 1-1.4 0l-2.8-2.8-3.8 3.8a1 1 0 0 1-1.4-1.4l3.8-3.8-2.8-2.8a1 1 0 0 1 0-1.4l1.5-1.5a1 1 0 0 1 .4-.2l3.8-1.4z" fill="currentColor" stroke="none"/>',
    coinFilled: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3a1 1 0 0 1 1 1v.06a3.5 3.5 0 0 1 0 6.88V15a1 1 0 0 1-2 0v-2.06a3.5 3.5 0 0 1 0-6.88V6a1 1 0 0 1 1-1z" fill="currentColor" stroke="none"/>',
    trashFilled: '<path d="M20 6a1 1 0 0 1 .1 2H19l-.9 11a3 3 0 0 1-3 2.9H8.9A3 3 0 0 1 5.9 19L5 8h-.1a1 1 0 0 1 0-2zM9 11v6m6-6v6M10 3h4a1 1 0 0 1 1 1v1H9V4a1 1 0 0 1 1-1z" fill="currentColor" stroke="none"/>',
    playFilled: '<path d="M6 4v16a1 1 0 0 0 1.52.85l13-8a1 1 0 0 0 0-1.7l-13-8A1 1 0 0 0 6 4z" fill="currentColor" stroke="none"/>',
    twitch: '<path d="M4.3 2.5 2.5 6.8v11.7h4.2v2.9h2.4l2.9-2.9h3.6l5.9-5.9V2.5H4.3zm14.5 9.3-3.4 3.4h-4.2l-2.4 2.4v-2.4H6V4.2h12.8v7.6z" fill="currentColor" stroke="none"/><path d="M13.6 6.7h1.7v4.1h-1.7zM9.6 6.7h1.7v4.1H9.6z" fill="currentColor" stroke="none"/>',
    swirl: '<circle cx="12" cy="12" r="8.6" fill="currentColor" stroke="none"/><path d="M15.9 8.3c-.8-.8-2.2-1.4-3.8-1.4-1.9 0-3.4 1-3.4 2.4 0 2.8 6.8 1.4 6.8 4.2 0 1.4-1.5 2.4-3.5 2.4-1.5 0-2.9-.5-3.8-1.4" fill="none" stroke="#39393b" stroke-width="1.9" stroke-linecap="round"/>',
    shieldFace: '<path d="M12 2.6 20 6v5.7c0 4.7-3.2 8.1-8 9.7-4.8-1.6-8-5-8-9.7V6l8-3.4z"/><circle cx="12" cy="10.2" r="2.2"/><path d="M8.2 16.2c.8-1.4 2.1-2.2 3.8-2.2s3 .8 3.8 2.2"/>',
    lines2: '<path d="M5 8h14"/><path d="M5 16h9"/>',
    layersFill: '<path d="m12 2.6 9.2 5.1L12 12.8 2.8 7.7 12 2.6z" fill="currentColor" stroke="none"/><path d="m3.2 12.1 8.8 4.9 8.8-4.9"/><path d="m3.2 16.2 8.8 4.9 8.8-4.9"/>',
    sparkFill: '<path d="M10.2 3.2 12 8.1l4.9 1.8-4.9 1.8-1.8 4.9-1.8-4.9L3.5 9.9l4.9-1.8 1.8-4.9z" fill="currentColor" stroke="none"/><path d="m18 14.2.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9.9-2.4z" fill="currentColor" stroke="none"/>',
    pointerFill: '<path d="M5.2 2.8 19.4 10.2l-6.2 2.3-3.9 6.7L5.2 2.8z" fill="currentColor" stroke="none"/>',
    brush: '<path d="M14.4 3.4 20.6 9.6"/><path d="M17.5 6.5 8.2 15.8"/><path d="M11 7.9 16.1 13l-4.5 4.5c-1.7 1.7-4.6 1.7-6.3 0-1.7-1.7-1.7-4.6 0-6.3L11 7.9z"/><path d="M5 19c1.6.1 3-.4 4-1.4"/>',
    stack: '<ellipse cx="12" cy="5.6" rx="7" ry="3"/><path d="M5 5.6v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/><path d="M5 11.6v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
    chevUp: '<path d="m6 14.5 6-6 6 6"/>',
    userFill: '<circle cx="12" cy="7.6" r="4.1" fill="currentColor" stroke="none"/><path d="M4.4 21a7.6 7.6 0 0 1 15.2 0z" fill="currentColor" stroke="none"/>',
    eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 5.2A11 11 0 0 1 12 5c5 0 8.6 4 9.5 7a13 13 0 0 1-3 4.4"/><path d="M6.2 6.7A13.5 13.5 0 0 0 2.5 12c.9 3 4.5 7 9.5 7 1.7 0 3.2-.4 4.6-1.1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    minus: '<path d="M5 12h14"/>',
    compass: '<circle cx="12" cy="12" r="8.5"/><path d="m15.2 8.8-1.7 4.7-4.7 1.7 1.7-4.7z" fill="currentColor" stroke="none"/>',
    videoFill: '<path d="M3.4 5.2h10.4a2.6 2.6 0 0 1 2.6 2.6v8.4a2.6 2.6 0 0 1-2.6 2.6H3.4A2.6 2.6 0 0 1 .8 16.2V7.8a2.6 2.6 0 0 1 2.6-2.6z" transform="translate(1.6 0)" fill="currentColor" stroke="none"/><path d="m18.2 10 4.1-2.7a.9.9 0 0 1 1.4.75v7.9a.9.9 0 0 1-1.4.75L18.2 14z" fill="currentColor" stroke="none"/>',
    caretUpThin: '<path d="m6 14.5 6-6 6 6"/>',
    slashDots: '<path d="M6.6 5.6 17.4 18.4"/><circle cx="7.2" cy="13.2" r="1.5" fill="currentColor" stroke="none"/><circle cx="16.8" cy="10.8" r="1.5" fill="currentColor" stroke="none"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    flipH: '<path d="M12 3v18"/><path d="M9 7 4 17h5z"/><path d="M15 7l5 10h-5z"/>',
    flipV: '<path d="M3 12h18"/><path d="M7 9l10-5v5z"/><path d="M7 15l10 5v-5z"/>',
  };
  const icon = (n, s = 20, cls = '') => `<svg class="${cls}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

  /* ---------------- state ---------------- */
  const store = {
    user: 'overllayplus',
    streamer: 'themartin098',
    streamerOnline: false,
    channels: 0,
    tariff: 'Старт',
    chatTheme: 'dark',
    ttsVolume: 75,
    commands: [],
    auctionRound: null,
  };

  const NAV = [
    { id: 'main', label: 'Главная', items: [
      { path: '/home', label: 'Дашборд', icon: 'home' },
      { path: '/overlays', label: 'Оверлеи', icon: 'grid' },
      { path: '/donations', label: 'Донаты', icon: 'dollar' },
      { path: '/statistics', label: 'Статистика', icon: 'image' },
    ]},
    { id: 'widgets', label: 'Виджеты', items: [
      { path: '/widgets/chat', label: 'Чат', icon: 'chat' },
      { path: '/widgets/counter', label: 'Счетчик зрителей', icon: 'eye' },
      { path: '/widgets/tts', label: 'TTS', icon: 'mic' },
    ]},
    { id: 'tools', label: 'Инструменты', collapsed: true, items: [
      { path: '/auction', label: 'Аукцион', icon: 'gavel' },
      { path: '/cloud', label: 'Облачный OBS', icon: 'cloud' },
    ]},
    { id: 'bot', label: 'Бот', collapsed: true, items: [
      { path: '/bot/commands', label: 'Команды', icon: 'terminal' },
      { path: '/bot/modules', label: 'Модули', icon: 'puzzle' },
    ]},
  ];

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  /* ---------------- sidebar ---------------- */
  function renderSidebar() {
    const groups = NAV.map(g => `
      <div class="nav-group${g.collapsed ? ' collapsed' : ''}" data-group="${g.id}">
        <button class="nav-head" data-toggle-group="${g.id}" aria-expanded="${!g.collapsed}">
          <span>${g.label}</span>
          <span class="chev">${icon('chevronRight', 16)}</span>
        </button>
        <div class="nav-body">
          ${g.items.map(i => `<a class="nav-link" href="#${i.path}" data-path="${i.path}">${icon(i.icon)}<span>${i.label}</span></a>`).join('')}
        </div>
      </div>`).join('');

    return `
      <aside class="sidebar">
        <div class="sb-scroll">
          <button class="streamer" id="streamerBtn">
            <span class="s-ava">${icon('wifiOff', 18)}</span>
            <span class="s-name">${store.streamer}</span>
            <span class="s-badge">${store.streamerOnline ? 'В эфире' : 'Оффлайн'}</span>
          </button>
          ${groups}
        </div>
        <div class="sb-bottom">
          <a class="sb-text" href="#/downloads">Скачать приложения</a>
          <button class="tg-btn" id="tgBtn">${icon('send')}<span>Привязать Telegram</span></button>
          <div class="account">
            <button class="acct-chip" id="accountBtn">
              <span class="a-logo">${icon('zap', 16)}</span>
              <span class="a-name">${store.user}</span>
            </button>
            <button class="icon-btn" id="bellBtn" aria-label="Уведомления">${icon('bell', 20)}<span class="ping"></span></button>
            <button class="icon-btn" id="settingsBtn" aria-label="Настройки">${icon('gear', 20)}</button>
          </div>
        </div>
      </aside>`;
  }

  /* ---------------- pages ---------------- */
  function greeting() {
    const h = new Date().getHours();
    if (h < 5) return 'Доброй ночи';
    if (h < 12) return 'Доброе утро';
    if (h < 18) return 'Добрый день';
    return 'Добрый вечер';
  }

  const chatToggle = (title, desc, on) => `
    <div class="chat-toggle-row">
      <div><div class="ct-t">${title}</div>${desc ? `<div class="ct-d">${desc}</div>` : ''}</div>
      <button class="sc-switch${on ? ' on' : ''}" role="switch" aria-checked="${!!on}" data-sc-toggle aria-label="${title}"></button>
    </div>`;

  const quickActions = [
    ['Оверлеи', 'grid', '/overlays'],
    ['Облачный OBS', 'cloud', '/cloud'],
    ['Донаты', 'dollar', '/donations'],
    ['Статистика', 'image', '/statistics'],
    ['Аукцион', 'gavel', '/auction'],
    ['Бот', 'terminal', '/bot/modules'],
  ];

  const pages = {
    '/home': () => ({
      title: `${greeting()}, ${store.user}`,
      html: `
        <div class="page-head" style="margin-bottom:20px">
          <h1 class="page-title">${greeting()}, ${store.user}</h1>
        </div>
        <div class="dash-top">
          <div class="card tariff">
            <span class="chip solid t-chip">Тариф ${store.tariff}</span>
            <h2 class="t-title">Вам доступен весь базовый функционал</h2>
            <button class="btn brand lg" data-toast="Переход к тарифам — демо-режим">${icon('zap', 18)}<span>Повысить тариф</span></button>
          </div>
          <div class="card streamer-card">
            <div class="streamer-row">
              <span class="big-ava">${icon('radar', 22)}</span>
              <div class="grow">
                <div class="name">${store.streamer}</div>
                <div class="sub">${store.channels} каналов</div>
              </div>
              <div class="card-actions">
                <span class="chip">${store.streamerOnline ? 'В эфире' : 'Не в эфире'}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="ov-head">
          <div>
            <h2 class="section-title" style="margin:0">Обзор ${store.streamer}</h2>
            <p class="section-sub" style="margin:2px 0 0">Статус эфира, статистика и инструменты выбранного стримера.</p>
          </div>
          <button class="btn" data-toast="Настройка вида — демо-режим">${icon('sliders', 18)}<span>Настроить вид</span></button>
        </div>

        <div class="dash-grid">
          <div class="card pad panel-min">
            <div class="card-h"><span class="card-t">${icon('zap', 18)} Быстрые действия</span><span class="card-actions"><button class="icon-plain" data-menu="quick">${icon('more')}</button></span></div>
            <div class="quick-grid">
              ${quickActions.map(([label, ic, path]) => `<a class="quick" href="#${path}">${icon(ic)}<span>${label}</span></a>`).join('')}
            </div>
          </div>
          <div class="card pad panel-min">
            <div class="card-h"><span class="card-t">${icon('radar', 18)} Каналы</span><span class="card-actions"><button class="icon-plain" data-menu="channels">${icon('more')}</button></span></div>
            <div class="empty" style="margin:auto">
              <span class="e-ico">${icon('radar', 22)}</span>
              <div class="e-t">Каналов пока нет</div>
              <div class="e-d">Добавьте платформу в настройках стримера.</div>
            </div>
          </div>
        </div>

        <div class="dash-grid mt-12">
          <div class="card pad">
            <div class="card-h">
              <span class="card-t">${icon('chart', 18)} Статистика</span>
              <span class="card-actions"><a class="chip solid" href="#/statistics">Подробнее ${icon('external', 12)}</a><button class="icon-plain" data-menu="stats">${icon('more')}</button></span>
            </div>
            <div class="stat-bars" id="dashBars"></div>
            <div class="stat-row"><span>Последние 14 дней</span><span>0 зрителей</span></div>
          </div>
          <div class="card pad">
            <div class="card-h"><span class="card-t">${icon('dollar', 18)} Тариф и лимиты</span><span class="card-actions"><button class="icon-plain" data-menu="tariff">${icon('more')}</button></span></div>
            <div class="small muted">Тариф стримера</div>
            <div style="font:700 26px/32px var(--font-head);color:#fff">${store.tariff}</div>
            <div class="mt-16 col" style="gap:10px">
              ${[['Стримеры', '1 / 1'], ['Каналы', '0 / 1'], ['Оверлеи', '3 / 5']].map(([k, v]) => `<div class="row small"><span class="muted">${k}</span><span class="right">${v}</span></div>`).join('')}
            </div>
          </div>
        </div>
        <div style="height:8px"></div>`,
      after: () => {
        const wrap = $('#dashBars');
        if (wrap) {
          const vals = [22, 34, 18, 46, 38, 52, 30, 62, 44, 58, 36, 70, 48, 56];
          wrap.innerHTML = vals.map((v, i) => `<i style="height:${v}%;animation-delay:${i * 22}ms"></i>`).join('');
        }
      },
    }),

    '/studio': () => ({ editor: true }),

    '/donations': () => ({
      title: 'Донаты',
      html: `
        <h1 class="page-title" style="margin-bottom:24px">Донаты</h1>
        <div class="don-grid">
          <aside class="gcard" style="display:flex;flex-direction:column;gap:24px;padding:24px">
            <div style="display:flex;flex-direction:column;gap:12px">
              <span class="sub-label">Списки</span>
              <div style="display:flex;align-items:center;gap:8px">
                <input class="sc-input" id="donListName" maxlength="100" placeholder="Название" aria-label="Название нового списка" style="flex:1;min-width:0">
                <button id="donColor" title="Цвет списка" aria-label="Цвет списка" style="width:40px;height:40px;flex:none;border-radius:12px;background:#6b7280;transition:scale .12s,filter .12s"></button>
                <button class="sc-btn-brand" id="donAdd" disabled><span>${icon('plus')}Добавить</span></button>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;min-height:0;flex:1;overflow-y:auto">
              <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:192px;padding:0 20px;text-align:center">
                <span style="color:rgba(255,255,255,.6)">${icon('folder', 36)}</span>
                <h3 style="margin:0;font:700 20px/28px var(--font-head);color:#fff">Списков пока нет</h3>
                <p style="margin:0;font-size:14px;line-height:24px;color:rgba(255,255,255,.6)">Создайте список, а затем добавляйте донаты кнопкой или перетаскиванием.</p>
              </div>
            </div>
          </aside>
          <section class="gcard" style="display:flex;flex-direction:column;min-width:0;padding:24px">
            <span class="sub-label">Донаты</span>
            <div style="min-height:0;flex:1;overflow-y:auto;padding-top:12px">
              <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;min-height:256px;padding:0 24px;text-align:center">
                <span style="display:flex;align-items:center;justify-content:center;width:64px;height:64px;border-radius:50%;background:rgba(255,255,255,.08);font:700 30px/1 var(--font);color:rgba(255,255,255,.6);user-select:none">$</span>
                <h3 style="margin:0;font:700 20px/28px var(--font-head);color:#fff;user-select:none">Донатов пока нет</h3>
                <p style="margin:0;max-width:320px;font-size:16px;font-weight:500;line-height:24px;color:rgba(255,255,255,.6);user-select:none">Новые донаты с подключённых платформ появятся здесь автоматически.</p>
              </div>
            </div>
          </section>
        </div>`,
      after: () => {
        const inp = $('#donListName'), add = $('#donAdd'), col = $('#donColor');
        inp?.addEventListener('input', () => { add.disabled = !inp.value.trim(); });
        add?.addEventListener('click', () => {
          const v = inp.value.trim();
          if (!v) return;
          toast(`Список «${v}» создан (демо)`);
          inp.value = '';
          add.disabled = true;
        });
        const colors = ['#6b7280', '#df3939', '#f1a60f', '#0f66f5', '#22c55e'];
        let ci = 0;
        col?.addEventListener('click', () => { ci = (ci + 1) % colors.length; col.style.background = colors[ci]; toast('Цвет списка изменён'); });
      },
    }),

    '/statistics': () => ({
      title: 'Статистика',
      html: `
        <h1 class="page-title" style="margin-bottom:24px">Статистика</h1>
        <div class="stat-grid">
          <div class="gcard" style="display:flex;flex-direction:column;gap:24px;padding:24px 0">
            <div style="padding:0 24px"><h2 style="margin:0;font:600 24px/32px var(--font-head);color:#fff">Стримы</h2></div>
            <div style="padding:0 24px">
              <div style="padding:24px 0;text-align:center;font-size:14px;font-weight:500;color:rgba(255,255,255,.6)">Пока нет ни одного стрима с данными</div>
            </div>
          </div>
          <div style="min-width:0"></div>
        </div>`,
    }),

    '/widgets/chat': () => ({
      title: 'Настройки чата',
      html: `
        <h1 class="page-title" style="margin-bottom:24px">Настройки чата</h1>
        <div class="chat-grid" data-tabs-scope>
          <div class="chat-main">
            <div class="ktabs" id="chatTabs">
              <span class="k-ind" aria-hidden="true"></span>
              <button class="on" data-tab="look">Вид</button>
              <button data-tab="motion">Анимация и нагрузка</button>
              <button data-tab="cosmetics">Бейджи и пейнты</button>
              <button data-tab="content">Сообщения</button>
              <button data-tab="commands">Команды !chat</button>
            </div>

            <div class="ktab-panel" data-panel="look">
              <section class="gcard" style="display:grid;gap:20px 24px;padding:24px" data-tabs-scope>
                <div class="chat-field" style="margin-top:0">
                  <label class="cf-label" for="chatSize">Размер</label>
                  <div class="chat-select-wrap"><select id="chatSize"><option selected>Маленький</option><option>Средний</option><option>Большой</option></select></div>
                </div>
                <div class="chat-field" style="margin-top:0">
                  <label class="cf-label" for="chatScale">Масштаб</label>
                  <input class="sc-input" id="chatScale" type="number" min="0.25" max="5" step="0.05" value="1">
                  <span style="font-size:12px;line-height:16px;color:rgba(255,255,255,.6)">Увеличить или уменьшить весь чат</span>
                </div>
                <div class="chat-field" style="margin-top:0">
                  <label class="cf-label" for="chatFont">Шрифт</label>
                  <div class="chat-select-wrap"><select id="chatFont"><option selected>Segoe UI</option><option>Inter</option><option>Manrope</option><option>Roboto</option></select></div>
                  <span style="font-size:12px;line-height:16px;color:rgba(255,255,255,.6)">Шрифт из списка или любой шрифт Google Fonts</span>
                </div>
                <div class="chat-field" style="margin-top:0">
                  <label class="cf-label" for="chatWeight">Толщина</label>
                  <input class="sc-input" id="chatWeight" type="number" min="100" max="1000" step="100" value="600">
                  <span style="font-size:12px;line-height:16px;color:rgba(255,255,255,.6)">1-5 или число 100-1000</span>
                </div>
                <div class="chat-field" style="margin-top:0">
                  <label class="cf-label" for="chatLeading">Межстрочный интервал</label>
                  <div class="chat-select-wrap"><select id="chatLeading"><option selected>Обычный</option><option>Плотный</option><option>Свободный</option></select></div>
                </div>
                <div class="chat-field" style="margin-top:0">
                  <label class="cf-label" for="chatShadow">Тень текста</label>
                  <div class="chat-select-wrap"><select id="chatShadow"><option selected>Нет</option><option>Мягкая</option><option>Сильная</option></select></div>
                </div>
                <div class="chat-field" style="margin-top:0">
                  <label class="cf-label" for="chatStroke">Обводка текста</label>
                  <div class="chat-select-wrap"><select id="chatStroke"><option selected>Нет</option><option>Тонкая</option><option>Средняя</option><option>Толстая</option></select></div>
                </div>
                <div class="chat-field" style="margin-top:0">
                  <label class="cf-label" for="chatEmoteSize">Размер смайликов</label>
                  <input class="sc-input" id="chatEmoteSize" type="number" min="0.5" max="3" step="0.1" value="1">
                  <span style="font-size:12px;line-height:16px;color:rgba(255,255,255,.6)">Множитель к размеру смайликов</span>
                </div>
                <div class="chat-field" style="margin-top:0">
                  <label class="cf-label" for="chatEmoji">Эмодзи</label>
                  <div class="chat-select-wrap"><select id="chatEmoji"><option selected>Картинки Twitter</option><option>Системные эмодзи</option><option>Текст</option></select></div>
                </div>
                <div class="chat-field" style="margin-top:0">
                  <label class="cf-label" for="chatNick">Какой ник показывать</label>
                  <div class="chat-select-wrap"><select id="chatNick"><option selected>Логин</option><option>Отображаемый ник</option></select></div>
                  <span style="font-size:12px;line-height:16px;color:rgba(255,255,255,.6)">Для зрителей, у которых отображаемый ник отличается от логина</span>
                </div>
                <div class="chat-field" style="margin-top:0">
                  <label class="cf-label" for="chatLang">Язык чата</label>
                  <div class="chat-select-wrap"><select id="chatLang"><option selected>Русский</option><option>English</option></select></div>
                  <span style="font-size:12px;line-height:16px;color:rgba(255,255,255,.6)">Подписки, рейды и сообщения самого чата. Сообщения зрителей не переводятся</span>
                </div>
              </section>
            </div>

            <div class="ktab-panel" data-panel="motion" hidden>
              <section class="gcard" style="display:flex;flex-direction:column;gap:4px;padding:24px">
                ${chatToggle('Сообщения в центре с анимацией', 'То же, и новые сообщения выезжают справа', true)}
                ${chatToggle('Новые сообщения сверху', 'Новые сообщения появляются в верхней части', true)}
                ${chatToggle('Появление сообщений', 'Анимация плавного появления каждого сообщения', true)}
                ${chatToggle('Крупные смайлики в сообщениях без текста', '', true)}
              </section>
            </div>

            <div class="ktab-panel" data-panel="cosmetics" hidden>
              <section class="gcard" style="display:flex;flex-direction:column;gap:4px;padding:24px">
                ${chatToggle('Бейджи Twitch', 'Нативные бейджи канала', true)}
                ${chatToggle('Бейджи донатов', 'Отдельная подсветка донатеров', true)}
                ${chatToggle('Читаемые цвета ников', 'Тёмные ники осветляются на тёмном фоне', true)}
                ${chatToggle('Без двоеточия после ника', '', false)}
              </section>
            </div>

            <div class="ktab-panel" data-panel="content" hidden>
              <section class="gcard" style="display:flex;flex-direction:column;gap:4px;padding:24px">
                ${chatToggle('Сообщения в центре', 'Ник и текст по обе стороны от середины', false)}
                ${chatToggle('Сообщения пузырями (SMS)', '', false)}
                ${chatToggle('Обычная раскладка чата', '', true)}
                ${chatToggle('Мелкие заглавные буквы', 'Строчные буквы как заглавные, только меньше', false)}
                ${chatToggle('Обрезать длинные ники многоточием', 'Если ник с бейджами не влезает в одну строку', true)}
              </section>
            </div>

            <div class="ktab-panel" data-panel="commands" hidden>
              <section class="gcard" style="display:flex;flex-direction:column;gap:20px;padding:24px">
                <div class="chat-field" style="margin-top:0">
                  <label class="cf-label" for="chatCmdPrefix">Префикс команд</label>
                  <input class="sc-input" id="chatCmdPrefix" value="!" maxlength="3">
                  <span style="font-size:12px;line-height:16px;color:rgba(255,255,255,.6)">Символ, с которого начинаются команды в чате</span>
                </div>
                ${chatToggle('Команды !chat', 'Обрабатывать команды вида !chat', true)}
                ${chatToggle('Фильтр мата', 'Скрывать нецензурные сообщения', false)}
              </section>
            </div>
          </div>

          <div class="chat-side" style="display:flex;flex-direction:column;gap:8px">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 4px">
              <h2 style="margin:0;font:600 14px/24px var(--font);color:rgba(255,255,255,.6)">Предпросмотр</h2>
              <div class="kseg" id="chatThemeSeg">
                <button class="on" data-theme="dark" aria-pressed="true">Тёмный</button>
                <button data-theme="light" aria-pressed="false">Светлый</button>
              </div>
            </div>
            <div class="chat-preview" id="chatPreview" style="height:clamp(18rem,52vh,36rem);border-radius:24px;background:#202126">
              <div class="chat-line"><span class="badge" style="background:#e91916">▶</span><span class="nick" style="color:#ff5c5c">legendаafk</span><span class="msg" style="color:#fff">Привет — это проверка чата...<span class="emote">✋👽</span></span></div>
              <div class="chat-line"><span class="badge" style="background:#2f9e44">🌿</span><span class="nick" style="color:#b95cff">zritel_ru</span><span class="msg" style="color:#fff">ахахах <span class="emote">😂😂🌿</span></span></div>
              <div class="chat-line"><span class="nick" style="color:#5cff8a">evelone42</span><span class="msg" style="color:#fff">ну похуй значит шашлыки</span></div>
              <div class="chat-line highlight"><span class="badge" style="background:#9146ff">▮</span><span class="nick" style="color:#ff5c5c">LegendаAFK</span><span class="msg" style="color:#fff">Сегодня стрим до утра — не пропустите! 📢</span></div>
            </div>
            <div style="display:grid;gap:8px;border-radius:24px;background:rgba(255,255,255,.04);padding:24px">
              <label style="font-size:16px;font-weight:500;line-height:24px;color:rgba(255,255,255,.8)" for="chat-widget-link">Ссылка на чат для OBS</label>
              <div style="display:flex;align-items:center;gap:8px">
                <input class="sc-input" id="chat-widget-link" readonly value="https://widgets.streamcontrol.io/chat/overllayplus" spellcheck="false" style="flex:1;min-width:0">
                <button id="copyChat" aria-label="Скопировать" style="display:flex;align-items:center;justify-content:center;flex:none;border-radius:50%;padding:12px;background:rgba(255,255,255,.04);color:rgba(255,255,255,.6);transition:background-color .12s,color .12s,scale .12s">${icon('copy', 20)}</button>
              </div>
            </div>
          </div>
        </div>`,
      after: () => {
        initKitTabs('#chatTabs');
        $$('.chat-select-wrap select', $('#page')).forEach(s => s.addEventListener('change', () => toast('Настройка сохранена')));
      },
    }),

    '/widgets/counter': () => ({
      title: '',
      html: `
        <div class="dev-empty">
          <svg class="dev-img" width="50" height="64" viewBox="0 0 50 64" fill="none" aria-hidden="true">
            <rect x="13" y="3" width="24" height="7" rx="2.5" fill="#8b8d93"/>
            <rect x="10" y="10" width="30" height="6" rx="2.5" fill="#c9cbd1"/>
            <rect x="8" y="16" width="34" height="44" rx="10" fill="#5b5e66"/>
            <rect x="12" y="20" width="26" height="36" rx="7" fill="#8e929b"/>
            <circle cx="25" cy="38" r="9" fill="#f1a60f"/>
            <text x="25" y="42" text-anchor="middle" font-size="11" font-weight="700" fill="#7a4d00" font-family="Inter,sans-serif">S</text>
            <path d="M15 24c2-2 5-3 8-3" stroke="#d9dbe0" stroke-width="2.5" stroke-linecap="round"/>
          </svg>
          <p class="dev-t">Модуль в разработке</p>
          <p class="dev-d">Функция ещё не готова и появится в одном из следующих обновлений</p>
        </div>`,
    }),

    '/widgets/tts': () => ({
      title: 'TTS',
      html: `
        <h1 class="page-title">TTS</h1>
        <div class="gcard" style="display:flex;flex-direction:column;justify-content:center;gap:12px;min-height:192px;margin-top:8px;padding:24px">
          <div class="tts-slider-head">
            <span class="tsh-t">Уровень громкости</span>
            <span class="tsh-v"><span id="ttsVolVal">${store.ttsVolume}</span> <span style="color:rgba(255,255,255,.4)">%</span></span>
          </div>
          <div class="range" id="ttsRange" style="--p:${Math.round(store.ttsVolume / 1.5)}%">
            <input type="range" min="0" max="150" value="${store.ttsVolume}" aria-label="Уровень громкости">
          </div>
        </div>
        <div class="gcard" style="display:flex;flex-direction:column;gap:24px;min-height:320px;margin-top:8px;padding:24px">
          <div style="display:flex;flex-direction:column;gap:12px;flex:1;min-height:0">
            <p style="margin:0;font-size:16px;font-weight:600;color:rgba(255,255,255,.8)">Пользовательские голоса</p>
            <div style="flex:1;min-height:0;overflow-y:auto">
              <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;min-height:100%;text-align:center">
                <span style="font-size:38px;line-height:44px" aria-hidden="true">👾</span>
                <p style="margin:0;font-size:16px;font-weight:500;color:#fff">Пользовательских голосов пока нет</p>
                <p style="margin:0;font-size:14px;line-height:24px;font-weight:500;color:rgba(255,255,255,.6)">Создайте первый голос из короткого образца речи.</p>
              </div>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;align-items:center;gap:12px">
            <span style="font-size:14px;color:rgba(255,255,255,.6)">overlays.editor.planLimits.available</span>
            <button class="sc-btn-brand" id="createVoice"><span>Создать голос</span></button>
          </div>
        </div>`,
      after: () => {
        const r = $('#ttsRange input');
        const wrap = $('#ttsRange');
        const out = $('#ttsVolVal');
        const upd = () => {
          store.ttsVolume = +r.value;
          wrap.style.setProperty('--p', (+r.value / 150 * 100) + '%');
          out.textContent = r.value;
        };
        r.addEventListener('input', upd);
        upd();
        $('#createVoice')?.addEventListener('click', openVoiceModal);
      },
    }),

    '/auction': () => ({
      title: 'Аукцион',
      html: `
        <div class="page-head">
          <div><h1 class="page-title">Аукцион</h1><p class="page-sub">Раунды лотов для зрителей и донатов.</p></div>
          <div class="actions"><button class="btn brand" id="startAuction">${icon('play', 16)}<span>Начать раунд</span></button></div>
        </div>
        <div class="card pad">
          <div class="row" style="justify-content:space-between">
            <div><div style="font-size:16px;font-weight:600;color:#fff">Настройка лотов</div><div class="small muted">Всего 3 лота · 0 ставок</div></div>
            <span class="chip" id="auctionStatus">не запущен</span>
          </div>
          <div class="auction-stats mt-16">
            <div class="auction-stat"><div class="as-t">Лотов</div><div class="as-v" id="aucLots">3</div></div>
            <div class="auction-stat"><div class="as-t">Ставок</div><div class="as-v" id="aucBets">0</div></div>
            <div class="auction-stat"><div class="as-t">Средний шанс</div><div class="as-v" id="aucChance">33.33%</div></div>
          </div>
          <div class="card mt-16" style="background:rgba(255,255,255,.04);padding:16px">
            <div class="row small muted"><span>#1</span><span class="chip">33.33%</span><span class="right">3</span></div>
            <div class="row small muted mt-8"><span>#2</span><span class="chip">33.33%</span><span class="right">3</span></div>
            <div class="row small muted mt-8"><span>#3</span><span class="chip">33.33%</span><span class="right">3</span></div>
          </div>
          <div class="empty" style="padding:28px 16px 8px"><div class="e-d">Правила и выплаты — в настройках аукциона.</div></div>
        </div>`,
      after: () => {
        const btn = $('#startAuction');
        btn?.addEventListener('click', () => {
          $('#auctionStatus').textContent = 'идёт раунд';
          $('#auctionStatus').className = 'chip green';
          const bets = $('#aucBets');
          let v = 0;
          clearInterval(store.auctionRound);
          store.auctionRound = setInterval(() => {
            v += 1;
            bets.textContent = v;
            bets.classList.remove('pop');
            void bets.offsetWidth;
            bets.classList.add('pop');
            $('#aucChance').textContent = (100 / 3).toFixed(2) + '%';
            if (v >= 9) { clearInterval(store.auctionRound); $('#auctionStatus').textContent = 'раунд завершён'; toast('Раунд аукциона завершён'); }
          }, 700);
        });
      },
    }),

    '/cloud': () => ({
      title: '',
      html: `
        <div class="cloud-wrap">
          <button class="btn docs-chip" data-toast="Открываю документацию — демо-режим">${icon('grid', 18)}<span>Доки</span></button>
          <div class="cloud-screen"></div>
          <div class="cloud-card">
            <h3>Облачный OBS</h3>
            <p>Запустите сеанс облачного OBS, чтобы выходить в эфир с наших серверов. Запуск займёт какое-то время, в зависимости от нагрузки серверов.</p>
            <button class="btn brand lg" id="launchCloud">${icon('play', 16)}<span>Запустить облачный OBS</span></button>
          </div>
          <div class="cloud-cards">${'<div></div>'.repeat(4)}</div>
        </div>`,
      after: () => {
        const b = $('#launchCloud');
        b?.addEventListener('click', () => {
          if (b.dataset.busy) return;
          b.dataset.busy = '1';
          const old = b.innerHTML;
          b.innerHTML = '<span class="spinner"></span><span>Запускаем…</span>';
          setTimeout(() => {
            b.innerHTML = old;
            delete b.dataset.busy;
            toast('Облачный OBS недоступен в демо-режиме', true);
          }, 1600);
        });
      },
    }),

    '/bot/commands': () => ({
      title: 'Команды',
      html: `
        <div class="page-head">
          <div><h1 class="page-title">Команды</h1><p class="page-sub">Команды чат-бота.</p></div>
          <div class="actions"><button class="btn brand" id="addCmd">${icon('plus', 18)}<span>Добавить команду</span></button></div>
        </div>
        <div class="card pad">
          <div class="card-h"><span class="card-t">${icon('terminal', 18)} Команды бота</span><span class="card-actions"><span class="chip" id="cmdCount">0</span></span></div>
          <div id="cmdArea">
            <div class="empty" style="padding:44px 16px">
              <span class="e-ico">${icon('terminal', 22)}</span>
              <div class="e-t">Команд пока нет</div>
              <div class="e-d">Добавьте первую команду — например, !pc или !socials со списком ссылок.</div>
            </div>
          </div>
        </div>`,
      after: () => {
        renderCommands();
        $('#addCmd')?.addEventListener('click', openCommandModal);
      },
    }),

    '/bot/modules': () => ({
      title: 'Модули',
      html: `
        <div class="page-head"><div><h1 class="page-title">Модули</h1><p class="page-sub">Дополнительные возможности бота.</p></div></div>
        <div class="card pad">
          <div class="row" style="gap:14px">
            <span class="empty" style="padding:0"><span class="e-ico" style="margin:0">${icon('mic', 22)}</span></span>
            <div class="grow">
              <div style="font-size:16px;font-weight:700;color:#fff">TTS</div>
              <div class="small muted">Включите сообщение на экран стримера, остальное доставит в OBS.</div>
            </div>
            <div class="toggle on" data-toggle aria-label="Включить TTS"></div>
          </div>
          <div class="divider"></div>
          <div class="row" style="gap:14px">
            <span class="empty" style="padding:0"><span class="e-ico" style="margin:0">${icon('users', 22)}</span></span>
            <div class="grow">
              <div style="font-size:16px;font-weight:700;color:#fff">Приветствие</div>
              <div class="small muted">Сообщение в чат для новых зрителей канала.</div>
            </div>
            <div class="toggle" data-toggle aria-label="Включить приветствие"></div>
          </div>
          <div class="divider"></div>
          <div class="row" style="gap:14px">
            <span class="empty" style="padding:0"><span class="e-ico" style="margin:0">${icon('sparkles', 22)}</span></span>
            <div class="grow">
              <div style="font-size:16px;font-weight:700;color:#fff">Автомодерация</div>
              <div class="small muted">Фильтр ссылок и спама в чате.</div>
            </div>
            <div class="toggle" data-toggle aria-label="Включить автомодерацию"></div>
          </div>
        </div>`,
    }),

    '/downloads': () => ({
      title: '',
      html: `
        <div class="card plugin-hero">
          <div class="plugin-head">
            <div>
              <h2>OBS-плагин <span class="v">v0.2.7</span></h2>
              <p>Для стрим-ПК</p>
              <div class="muted-line">overlays.editor.planLimits.available</div>
            </div>
            <button class="btn brand" id="dlPlugin">${icon('download', 18)}<span>Скачать</span></button>
          </div>
          <div class="obs-mock">
            <div class="obs-bar"><span>OBS Studio</span><span class="spacer"></span><span class="winbtn">–</span><span class="winbtn">□</span><span class="winbtn">✕</span></div>
            <div class="obs-scene">
              <div class="top-card">
                <span class="av">${icon('wifiOff', 16)}</span>
                <span class="ln"><i style="width:70%"></i><i></i></span>
                <span class="ln" style="max-width:62px;gap:4px"><i style="width:80%;background:#f5c518"></i><i style="width:60%"></i></span>
              </div>
              <div class="chipbar"><i style="width:34px;background:#2f80ed"></i><i style="width:34px;background:#f5c518"></i><i style="width:56px"></i></div>
              <div class="cam-box">${icon('users', 26)}</div>
            </div>
            <div class="plugin-panel">
              <h4>StreamControl</h4>
              <div class="pl-row"><span class="dot-live" style="background:#df3939"></span><span style="color:var(--muted)">Канал:</span><span style="color:#fff">nightowl</span></div>
              <div class="pl-row small" style="color:var(--dim)">Оверлей:</div>
              <div class="pl-row"><div class="kv">${icon('image', 14)} <span>Just Chatting</span></div></div>
              <div class="pl-row"><span class="dot-live"></span><span style="color:#fff">Превью: в эфире</span></div>
              <div class="pl-row"><span class="dot-live"></span><span style="color:#fff">Ninja: в эфире</span></div>
              <div class="pl-row"><div class="kv">ninja.streamcontrol.io/v/7f3a… <span class="right">${icon('copy', 14)}</span></div></div>
              <div class="pl-row small" style="color:var(--dim);margin:10px 0 6px">Сетевая камера</div>
              <button class="btn brand block" style="height:38px">${icon('camera', 16)}<span>Включить сетевую камеру</span></button>
            </div>
            <div class="plugin-foot"><span>StreamControl</span><span class="dot-live"></span><span>1080p60</span></div>
          </div>
          <div class="benefits">
            ${[
              ['monitor', 'Превью стрима в оверлее без задержки'],
              ['camera', 'Ninja напрямую из OBS'],
              ['camera', 'Камера телефона напрямую в OBS'],
            ].map(([ic, t]) => `<div class="benefit"><span class="b-ico">${icon(ic, 18)}</span><span>${t}</span></div>`).join('')}
          </div>
          <div style="height:24px"></div>
        </div>`,
      after: () => {
        $('#dlPlugin')?.addEventListener('click', e => {
          const b = e.currentTarget;
          if (b.dataset.busy) return;
          b.dataset.busy = '1';
          const old = b.innerHTML;
          b.innerHTML = '<span class="spinner"></span><span>Скачиваем…</span>';
          setTimeout(() => { b.innerHTML = old; delete b.dataset.busy; toast('OBS-плагин v0.2.7: загрузка началась (демо)'); }, 1200);
        });
      },
    }),

    '/streamers/new': () => ({
      title: 'Создать канал',
      html: `
        <div class="page-head"><div><h1 class="page-title">Создать канал</h1><p class="page-sub">Создайте новый канал, чтобы управлять OBS удаленно.</p></div></div>
        <div class="card pad">
          <h2 class="section-title" style="margin:0">Данные канала</h2>
          <p class="section-sub" style="margin-bottom:20px">Укажите информацию о новом канале.</p>
          <div class="field">
            <label>Название канала *</label>
            <input class="input" id="channelName" placeholder="Введите название канала" autocomplete="off">
          </div>
          <div class="form-row mt-16">
            <button class="btn brand lg" id="createChannel">Создать канал</button>
            <button class="btn ghost lg" data-toast="Отменено">Отмена</button>
          </div>
        </div>
        <div class="card pad mt-16">
          <h2 class="section-title" style="margin:0;font-size:20px;line-height:26px">Что дальше?</h2>
          <ul style="margin:12px 0 0;padding-left:18px;color:var(--muted);font-size:15px;line-height:1.9">
            <li>Мы подготовим настройки по умолчанию для нового канала.</li>
            <li>Пригласите модераторов или команду на странице настроек.</li>
            <li>Установите OBS Plugin и войдите в аккаунт, чтобы выйти в эфир.</li>
            <li>Используйте переключатель каналов, чтобы выбрать этот канал.</li>
          </ul>
        </div>`,
      after: () => {
        $('#createChannel')?.addEventListener('click', () => {
          const v = $('#channelName').value.trim();
          if (!v) { $('#channelName').focus(); toast('Введите название канала', true); return; }
          toast(`Канал «${v}» создан (демо)`);
          $('#channelName').value = '';
        });
      },
    }),
  };

  /* ---------------- tabs ---------------- */
  function initTabs(rootSel) {
    const root = $(rootSel);
    if (!root) return;
    const ind = $('.tab-indicator', root);
    const btns = $$('button[data-tab]', root);
    const place = () => {
      const on = btns.find(b => b.classList.contains('on'));
      if (!on || !ind) return;
      const r = on.getBoundingClientRect(), rr = root.getBoundingClientRect();
      ind.style.left = (r.left - rr.left + root.scrollLeft) + 'px';
      ind.style.width = r.width + 'px';
    };
    requestAnimationFrame(place);
    btns.forEach(b => b.addEventListener('click', () => {
      btns.forEach(x => x.classList.toggle('on', x === b));
      place();
      const card = root.closest('.card');
      $$('[data-panel]', card).forEach(p => { p.hidden = p.dataset.panel !== b.dataset.tab; });
      const panel = $(`[data-panel="${b.dataset.tab}"]`, card);
      if (panel) { panel.style.animation = 'none'; void panel.offsetWidth; panel.style.animation = ''; }
    }));
    window.addEventListener('resize', place);
  }

  function initKitTabs(root) {
    if (typeof root === 'string') root = $(root);
    if (!root) return;
    const ind = $('.k-ind', root);
    const btns = $$(':scope > button[data-tab]', root);
    const scope = root.closest('[data-tabs-scope]') || root.parentElement;
    const place = () => {
      const on = btns.find(b => b.classList.contains('on'));
      if (!on || !ind) return;
      ind.style.left = on.offsetLeft + 'px';
      ind.style.width = on.offsetWidth + 'px';
    };
    requestAnimationFrame(place);
    btns.forEach(b => b.addEventListener('click', () => {
      btns.forEach(x => x.classList.toggle('on', x === b));
      place();
      $$('.ktab-panel', scope).forEach(p => { p.hidden = p.dataset.panel !== b.dataset.tab; });
      const panel = $(`.ktab-panel[data-panel="${b.dataset.tab}"]`, scope);
      if (panel) { panel.style.animation = 'none'; void panel.offsetWidth; panel.style.animation = ''; }
    }));
    window.addEventListener('resize', place);
  }

  /* ---------------- commands ---------------- */
  function renderCommands() {
    const area = $('#cmdArea');
    if (!area) return;
    const count = $('#cmdCount');
    if (count) count.textContent = store.commands.length;
    if (!store.commands.length) return;
    area.innerHTML = `<div class="cmd-list">${store.commands.map((c, i) => `
      <div class="cmd">
        <code>${escapeHtml(c.cmd)}</code>
        <span class="cmd-d">${escapeHtml(c.desc)}</span>
        <button class="icon-plain" data-del-cmd="${i}" aria-label="Удалить">${icon('trash', 16)}</button>
      </div>`).join('')}</div>`;
    $$('[data-del-cmd]', area).forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.delCmd;
      store.commands.splice(i, 1);
      renderCommands();
      if (!store.commands.length) {
        area.innerHTML = `<div class="empty" style="padding:44px 16px">
          <span class="e-ico">${icon('terminal', 22)}</span>
          <div class="e-t">Команд пока нет</div>
          <div class="e-d">Добавьте первую команду — например, !pc или !socials со списком ссылок.</div>
        </div>`;
      }
      toast('Команда удалена');
    }));
  }

  const escapeHtml = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  /* ---------------- modals ---------------- */
  const modalRoot = () => $('#modalRoot');

  function openModal(html, onMount) {
    const root = modalRoot();
    root.innerHTML = `
      <div class="modal-root">
        <div class="modal-backdrop" data-close></div>
        <div class="modal" role="dialog" aria-modal="true">
          <button class="m-close" data-close aria-label="Закрыть">${icon('x', 18)}</button>
          ${html}
        </div>
      </div>`;
    root.dataset.open = '1';
    $$('[data-close]', root).forEach(b => b.addEventListener('click', closeModal));
    onMount?.(root);
    setTimeout(() => $('.modal input, .modal select', root)?.focus(), 60);
  }

  function closeModal() {
    const root = modalRoot();
    const wrap = $('.modal-root', root);
    if (!wrap) return;
    wrap.classList.add('closing');
    setTimeout(() => { root.innerHTML = ''; delete root.dataset.open; }, 180);
  }

  function openVoiceModal() {
    openModal(`
      <h3 class="m-title">Создать голос</h3>
      <p class="m-sub">Опишите голос и добавьте короткий образец речи.</p>
      <div class="m-body">
        <div class="field"><label>Название голоса</label><input class="input" id="voiceName" placeholder="Например, Геральт"></div>
        <div class="field"><label>Описание</label><input class="input" id="voiceDesc" placeholder="Низкий, спокойный, с хрипотцой"></div>
        <div class="field"><label>Текст образца</label><input class="input" id="voiceSample" value="Ведьмак всегда платит свои долги."></div>
      </div>
      <div class="m-foot">
        <button class="btn ghost" data-close>Отмена</button>
        <button class="btn brand" id="voiceSave">Создать голос</button>
      </div>`, root => {
      $('#voiceSave', root).addEventListener('click', () => {
        const n = $('#voiceName', root).value.trim() || 'Новый голос';
        closeModal();
        toast(`Голос «${n}» создаётся (демо)`);
      });
    });
  }

  function openCommandModal() {
    openModal(`
      <h3 class="m-title">Новая команда</h3>
      <p class="m-sub">Команда сработает в чате бота.</p>
      <div class="m-body">
        <div class="field"><label>Команда</label><input class="input" id="cmdName" placeholder="!pc"></div>
        <div class="field"><label>Ответ</label><input class="input" id="cmdDesc" placeholder="Список комплектующих и ссылка"></div>
      </div>
      <div class="m-foot">
        <button class="btn ghost" data-close>Отмена</button>
        <button class="btn brand" id="cmdSave">Добавить</button>
      </div>`, root => {
      $('#cmdSave', root).addEventListener('click', () => {
        const cmd = $('#cmdName', root).value.trim();
        const desc = $('#cmdDesc', root).value.trim();
        if (!cmd) { $('#cmdName', root).focus(); return; }
        store.commands.push({ cmd: cmd.startsWith('!') ? cmd : '!' + cmd, desc: desc || '—' });
        closeModal();
        renderCommands();
        toast('Команда добавлена');
      });
    });
  }

  /* ---------------- overlay editor (replica of /overlays/:id) ---------------- */
  const OVE_MEDIA = [
    { id: 'm1', name: 'chat-card.png', meta: '1080 × 340 · PNG', kind: 'image', bg: 'linear-gradient(135deg,#1e1b4b,#7c3aed 55%,#22d3ee)' },
    { id: 'm2', name: 'alerts-frame.gif', meta: '640 × 220 · GIF', kind: 'gif', bg: 'linear-gradient(135deg,#3b0764,#db2777 50%,#fb923c)' },
    { id: 'm3', name: 'emerald-bg.png', meta: '1920 × 1080 · PNG', kind: 'image', bg: 'linear-gradient(135deg,#022c22,#10b981 60%,#a7f3d0)' },
    { id: 'm4', name: 'start-soon.png', meta: '1280 × 720 · PNG', kind: 'image', bg: 'linear-gradient(135deg,#111827,#334155 55%,#94a3b8)' },
    { id: 'm5', name: 'sunset-loop.gif', meta: '800 × 450 · GIF', kind: 'gif', bg: 'linear-gradient(135deg,#431407,#f97316 55%,#fde68a)' },
    { id: 'm6', name: 'crimson-bar.png', meta: '900 × 120 · PNG', kind: 'image', bg: 'linear-gradient(135deg,#450a0a,#ef4444 55%,#fca5a5)' },
  ];

  const OVE_COMPONENTS = [
    ['text', 'Текст', 'sparkles'],
    ['image', 'Картинка', 'image'],
    ['timer', 'Таймер', 'timer'],
    ['chat', 'Чат', 'chat'],
    ['tts', 'TTS', 'mic'],
    ['counter', 'Счётчик', 'eye'],
    ['player', 'Twitch-плеер', 'video'],
    ['guide', 'Область OBS', 'monitor'],
  ];

  let oveState = null;
  let oveAbort = null;

  const oveClamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const oveBrand = () => `<span class="ove-brand-mark">
      <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true">
        <path d="M22.4 8.1A9.6 9.6 0 0 0 6.6 8.9" stroke="#f3f3f3" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M3.4 14.2c1.3 3.4 4.2 5.8 8.2 6.6" stroke="#f3f3f3" stroke-width="2.6" stroke-linecap="round" opacity=".55"/>
      </svg>
      <span class="ove-brand-tw">${icon('twitch', 15)}</span>
    </span>`;

  function oveFreshState(id) {
    return {
      id: id || 'f492c67d-a4e2-4f88-97f2-2db08eb48b25',
      name: 'test',
      layer: 2,
      layers: [{ n: 1, hidden: false }, { n: 2, hidden: false }, { n: 3, hidden: false }],
      zoom: 50,
      panX: 0,
      panY: 0,
      selected: null,
      tool: 'select',
      preview: false,
      ttsOpen: true,
      ttsVoice: 'Профессор Мориарти',
      ttsText: '',
      ttsVolume: 100,
      ttsSpeed: 1,
      ttsAuto: false,
      elements: [
        { id: 'sopra', type: 'player', name: 'Sopra', status: 'Не в сети', layer: 2, x: 495, y: 540, w: 864, h: 288 },
      ],
      counter: 0,
    };
  }

  const OVE_TTS_CHIPS = ['Смех', 'Смешок', 'Вздох', 'Всхлип', 'Громкий плач', 'Стон', 'Одышка', 'Ахает', 'Зевок', 'Прочистить горло', 'Пауза', 'Длинная пауза'];
  const OVE_TTS_VOICES = ['Профессор Мориарти', 'Байрон', 'Доцент', 'Джарвис', 'Мортиша', 'Оптимус'];

  function renderOveElement(el, idx) {
    const sel = el.id === oveState.selected;
    const z = el.z != null ? el.z : 10 + (el.layer || 1) * 5 + idx;
    const tf = [el.rot ? `rotate(${el.rot}deg)` : '', el.flipH ? 'scaleX(-1)' : '', el.flipV ? 'scaleY(-1)' : ''].filter(Boolean).join(' ');
    const style = `left:${el.x}px;top:${el.y}px;width:${el.w}px;height:${el.h}px;z-index:${z};${tf ? `transform:${tf};` : ''}${el.opacity != null && el.opacity < 100 ? `opacity:${el.opacity / 100};` : ''}${el.hidden ? 'display:none;' : ''}`;
    let inner = '';
    if (el.type === 'player') {
      inner = `<div class="ove-el-tag">
          <span class="ove-el-ava">${icon('twitch', 13)}</span>
          <span class="ove-el-name">${escapeHtml(el.name)}</span>
          <span class="ove-el-status">${escapeHtml(el.status || 'Не в сети')}</span>
        </div>
        <div class="ove-el-center">
          <span class="ove-el-cam">${icon('videoFill', 58)}</span>
          <span class="ove-obs-badge">Видимая область OBS</span>
          <span class="ove-obs-dims">1920 × 1080</span>
        </div>`;
    } else if (el.type === 'guide') {
      inner = `<div class="ove-el-center">
          <span class="ove-el-cam">${icon('videoFill', 58)}</span>
          <span class="ove-obs-badge">Видимая область OBS</span>
          <span class="ove-obs-dims">1920 × 1080</span>
        </div>`;
    } else if (el.type === 'text') {
      inner = `<div class="ove-text">${escapeHtml(el.text || 'Ваш текст')}</div>`;
    } else if (el.type === 'image') {
      inner = `<div class="ove-img" style="background:${el.bg || 'linear-gradient(135deg,#312e81,#7c3aed 55%,#22d3ee)'}">
          ${icon('image', 72)}<span>${escapeHtml(el.name || 'Картинка')}</span>
        </div>`;
    } else if (el.type === 'timer') {
      inner = `<div class="ove-timer">${icon('timer', 46)}<span>00:00</span></div>`;
    } else if (el.type === 'chat') {
      inner = `<div class="ove-chat">
          <div class="oc-line"><b style="color:#ff7a6e">legendаafk</b><span>Привет всем в чате!</span></div>
          <div class="oc-line"><b style="color:#7dd3fc">zritel_ru</b><span>Это выглядит круто 🔥</span></div>
          <div class="oc-line"><b style="color:#a7f3d0">evelone42</b><span>Когда следующий стрим?</span></div>
        </div>`;
    } else if (el.type === 'tts') {
      inner = `<div class="ove-tts">${icon('volume', 40)}<div><b>TTS</b><span>Озвучивание сообщений чата</span></div></div>`;
    } else if (el.type === 'counter') {
      inner = `<div class="ove-counter">${icon('eye', 42)}<b>1 234</b><span>зрителей</span></div>`;
    } else if (el.type === 'sound') {
      inner = `<div class="ove-tts">${icon('volume', 40)}<div><b>Звук</b><span>${escapeHtml(el.name || 'Аудиофайл')}</span></div></div>`;
    }
    return `<div class="ove-el ove-el-${el.type}${sel ? ' sel' : ''}" data-el-id="${el.id}" style="${style}">${inner}</div>`;
  }

  function renderOverlayEditor() {
    const railGroup = (names) => names.map(n => `<button class="ove-rail-btn" data-rail="${n}" title="${n}" aria-label="${n}">${icon('swirl', 20)}</button>`).join('');
    const ttsOpen = !!oveState.ttsOpen;
    return `<div class="ove" id="oveRoot">
      <aside class="ove-rail" aria-label="Сервисы и источники">
        <a class="ove-brand" href="#/home" title="StreamControl — на главную" aria-label="StreamControl — на главную">${oveBrand()}</a>
        <div class="ove-rail-list">
          <button class="ove-rail-btn on purple" data-rail="Twitch" title="Twitch" aria-label="Twitch">${icon('twitch', 21)}</button>
          ${railGroup(['YouTube', 'Kick', 'Trovo'])}
          <button class="ove-rail-btn plus" data-rail-add title="Добавить сервис" aria-label="Добавить сервис">${icon('plus', 22)}</button>
          <button class="ove-rail-btn shield" data-rail="DonationAlerts" title="DonationAlerts" aria-label="DonationAlerts">${icon('shieldFace', 21)}</button>
          ${railGroup(['VK Play', 'Boosty', 'Telegram', 'DonatePay', 'Tipeee'])}
          <button class="ove-rail-btn on purple" data-rail="Twitch 2" title="Twitch" aria-label="Twitch">${icon('twitch', 21)}</button>
          <div class="ove-rail-sep"></div>
          <button class="ove-rail-btn square" data-rail="close" title="Скрыть источник" aria-label="Скрыть источник">${icon('x', 18)}</button>
          <div class="ove-rail-sep"></div>
          <button class="ove-rail-btn plus dim" data-rail-add title="Добавить источник" aria-label="Добавить источник">${icon('plus', 19)}</button>
        </div>
      </aside>

      <div class="ove-workspace" id="oveWorkspace">
        <div class="ove-canvas" id="oveCanvas">
          ${oveState.elements.map(renderOveElement).join('')}
        </div>
        <canvas class="ove-ink" id="oveInk" aria-hidden="true"></canvas>
        <div class="ove-preview-chip"><span class="ove-live-dot"></span>Предпросмотр</div>
      </div>

      <div class="ove-tts-panel${ttsOpen ? ' open' : ''}" id="oveTtsPanel" role="dialog" aria-label="Отправить TTS" aria-hidden="${ttsOpen ? 'false' : 'true'}">
        <div class="ove-tts-head">
          <h3>Отправить TTS</h3>
          <button class="ove-tts-close" id="oveTtsClose" type="button" title="Закрыть" aria-label="Закрыть">${icon('x', 16)}</button>
        </div>
        <div class="ove-tts-body" id="oveTtsBody">
          <label class="ove-tts-label" for="oveTtsVoiceBtn">Голос</label>
          <button class="ove-tts-select" id="oveTtsVoiceBtn" type="button" aria-haspopup="listbox" aria-label="Голос">
            <span id="oveTtsVoiceName">${escapeHtml(oveState.ttsVoice)}</span>
            <span class="ove-tts-chev">${icon('chevronRight', 13, 'up')}${icon('chevronRight', 13, 'dn')}</span>
          </button>
          <label class="ove-tts-label" for="oveTtsInput">Сообщение</label>
          <div class="ove-tts-box">
            <div class="ove-tts-chips" id="oveTtsChips">
              ${OVE_TTS_CHIPS.map(c => `<button type="button" class="ove-chip" data-tts-chip="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('')}
            </div>
            <div class="ove-tts-div"></div>
            <textarea id="oveTtsInput" class="ove-tts-input" rows="5" spellcheck="false" placeholder="Введите сообщение для озвучки..." aria-label="Сообщение">${escapeHtml(oveState.ttsText)}</textarea>
          </div>
          <div class="ove-tts-srow">
            <div class="ove-tts-shead"><span>Громкость</span><b id="oveVolVal">${oveState.ttsVolume}%</b></div>
            <input type="range" id="oveVolRange" min="0" max="150" step="1" value="${oveState.ttsVolume}" style="--p:${(oveState.ttsVolume / 150 * 100).toFixed(2)}%" aria-label="Громкость">
          </div>
          <div class="ove-tts-srow">
            <div class="ove-tts-shead"><span>Скорость</span><b id="oveSpeedVal">${oveState.ttsSpeed.toFixed(2)}×</b></div>
            <input type="range" id="oveSpeedRange" min="0.5" max="2" step="0.05" value="${oveState.ttsSpeed}" style="--p:${((oveState.ttsSpeed - 0.5) / 1.5 * 100).toFixed(2)}%" aria-label="Скорость">
          </div>
          <div class="ove-tts-auto">
            <div><b>Автоматически подбирать</b><span>интонацию и тон</span></div>
            <button class="ove-switch${oveState.ttsAuto ? ' on' : ''}" id="oveTtsAuto" type="button" role="switch" aria-checked="${oveState.ttsAuto ? 'true' : 'false'}" aria-label="Автоматически подбирать интонацию и тон"><span></span></button>
          </div>
        </div>
      </div>

      <div class="ove-props" id="oveProps"></div>

      <div class="ove-toprow">
        <button class="ove-hidebtn" id="oveHide" type="button" title="Скрыть панели (H)" aria-label="Скрыть панели"><span class="ove-hide-in">${icon('slashDots', 21)}</span></button>
        <div class="ove-mainbar">
          <button class="ove-mb-btn icon" id="oveRailToggle" type="button" title="Скрыть боковую панель" aria-label="Скрыть боковую панель">${icon('lines2', 19)}</button>
          <button class="ove-mb-btn" id="oveOverlayBtn" type="button" title="Выбрать оверлей">${icon('gauge', 17)}<span id="oveOverlayName">${escapeHtml(oveState.name)}</span>${icon('chevronDown', 15, 'chev')}</button>
          <button class="ove-mb-btn" id="oveLayerBtn" type="button" title="Слои">${icon('layersFill', 17)}<span id="oveLayerName">Layer ${oveState.layer}</span>${icon('chevronDown', 15, 'chev')}</button>
          <button class="ove-mb-btn" id="oveMediaBtn" type="button" title="Медиатека">${icon('image', 17)}<span>Медиатека</span></button>
          <button class="ove-mb-btn" id="oveComponentsBtn" type="button" title="Компоненты">${icon('sparkFill', 17)}<span>Компоненты</span></button>
        </div>
        <div class="ove-statusbar">
          <button class="ove-obs" id="oveObsBtn" type="button" title="Подключение OBS">OBS</button>
          <button class="ove-status" id="oveStatusBtn" type="button" title="Статус эфира">${icon('userFill', 17)}<span>Оффлайн</span></button>
          <button class="ove-avatar" id="oveAccountBtn" type="button" title="Аккаунт" aria-label="Аккаунт"><span>${icon('zap', 15)}</span></button>
        </div>
      </div>

      <div class="ove-bottom-left">
        <div class="ove-zoom" role="group" aria-label="Масштаб">
          <button id="oveZoomOut" type="button" aria-label="Уменьшить масштаб" title="Уменьшить">${icon('minus', 18)}</button>
          <button class="ove-zoom-val" id="oveZoomVal" type="button" title="Сбросить масштаб">${Math.round(oveState.zoom)}%</button>
          <button id="oveZoomIn" type="button" aria-label="Увеличить масштаб" title="Увеличить">${icon('plus', 18)}</button>
        </div>
        <button class="ove-round" id="oveHelpBtn" type="button" title="Горячие клавиши" aria-label="Горячие клавиши">${icon('help', 19)}</button>
        <button class="ove-round" id="oveRecenterBtn" type="button" title="Центрировать холст" aria-label="Центрировать холст">${icon('compass', 19)}</button>
      </div>

      <nav class="ove-dock" aria-label="Инструменты редактора">
        <button class="ove-tool on" data-tool="select" type="button" title="Выделение (V)">${icon('pointerFill', 21)}</button>
        <button class="ove-tool" data-tool="expand" type="button" title="Вписать холст">${icon('chevUp', 20)}</button>
        <button class="ove-tool" data-tool="brush" type="button" title="Кисть (двойной клик — очистить)">${icon('brush', 20)}</button>
        <span class="ove-dock-sep"></span>
        <button class="ove-tool${ttsOpen ? ' voice-on' : ''}" data-tool="voice" type="button" title="Отправить TTS">${icon('mic', 20)}</button>
        <button class="ove-tool" data-tool="data" type="button" title="Данные и переменные">${icon('stack', 20)}</button>
        <button class="ove-tool" data-tool="chat" type="button" title="Сообщения чата">${icon('chat', 20)}</button>
        <span class="ove-dock-sep"></span>
        <button class="ove-tool" data-tool="preview" id="ovePreviewBtn" type="button" title="Предпросмотр (P)">${icon('playFilled', 20)}</button>
        <button class="ove-tool" data-tool="sound" type="button" title="Звук">${icon('volume', 20)}</button>
      </nav>

      <button class="ove-restore" id="oveRestore" type="button" title="Показать панели" aria-label="Показать панели">${icon('eyeOff', 21)}</button>
    </div>`;
  }

  function oveApplyView(animate = false) {
    const canvas = $('#oveCanvas');
    if (!canvas) return;
    canvas.classList.toggle('zanim', !!animate);
    canvas.style.setProperty('--zoom', oveState.zoom / 100);
    canvas.style.setProperty('--pan-x', oveState.panX + 'px');
    canvas.style.setProperty('--pan-y', oveState.panY + 'px');
    const zv = $('#oveZoomVal');
    if (zv) zv.textContent = Math.round(oveState.zoom) + '%';
    if (animate) setTimeout(() => canvas.classList.remove('zanim'), 220);
  }

  function oveRefreshCanvas() {
    const canvas = $('#oveCanvas');
    if (!canvas) return;
    if (oveState.selected && !oveState.elements.some(e => e.id === oveState.selected)) oveState.selected = null;
    canvas.innerHTML = oveState.elements.map(renderOveElement).join('');
  }

  function oveSetZoom(z, anchor) {
    oveState.zoom = oveClamp(Math.round(z), 10, 200);
    oveApplyView(true);
  }

  function oveAddElement(type, opts = {}) {
    const presets = {
      text: { x: 690, y: 470, w: 540, h: 130, text: 'Ваш текст', label: 'Текст' },
      image: { x: 700, y: 390, w: 520, h: 290, label: 'Картинка' },
      timer: { x: 770, y: 480, w: 380, h: 120, label: 'Таймер' },
      chat: { x: 730, y: 370, w: 460, h: 320, label: 'Чат' },
      tts: { x: 690, y: 470, w: 540, h: 140, label: 'TTS' },
      counter: { x: 750, y: 465, w: 420, h: 150, label: 'Счётчик зрителей' },
      player: { x: 640, y: 380, w: 864, h: 288, name: 'Sopra', status: 'Не в сети', label: 'Twitch-плеер' },
      guide: { x: 360, y: 190, w: 1200, h: 675, label: 'Видимая область OBS' },
      sound: { x: 690, y: 470, w: 540, h: 140, label: 'Звук' },
    };
    const p = presets[type] || presets.text;
    const offset = (oveState.elements.length % 5) * 24;
    const el = {
      id: `el-${++oveState.counter}-${Date.now().toString(36)}`,
      type,
      layer: oveState.layer,
      ...p,
      ...opts,
    };
    el.x += offset; el.y += offset;
    if (!el.name) el.name = type === 'text' ? `Текст ${oveState.elements.filter(e => e.type === 'text').length + 1}` : (p.label || 'Элемент');
    oveState.elements.push(el);
    oveState.selected = el.id;
    oveState.tool = 'select';
    $$('.ove-tool').forEach(b => b.classList.toggle('on', b.dataset.tool === 'select'));
    oveRefreshCanvas();
    oveRenderProps();
    toast(`${opts.label || p.label} добавлен${type === 'chat' || type === 'image' || type === 'guide' || type === 'counter' || type === 'timer' || type === 'tts' ? '' : ''} на холст`);
    return el;
  }

  function openOveOverlayPop(anchor) {
    const items = [['test', 'активен'], ['Основной', 'сцена 1'], ['Для донатов', 'сцена 2']];
    const pop = popover(anchor, `
      <div class="pop-title">Оверлеи</div>
      ${items.map(([n, s]) => `<button class="pop-item ove-pop-row" type="button" data-ove-overlay="${escapeHtml(n)}">
        <span class="ove-pop-ico">${icon('image', 17)}</span><span class="ove-pop-grow">${escapeHtml(n)}</span>${n === oveState.name ? `<span class="chip">${s}</span>` : `<span class="ove-pop-meta">${s}</span>`}
      </button>`).join('')}
      <div class="pop-sep"></div>
      <button class="pop-item" type="button" data-ove-new-overlay>${icon('plus', 18)}<span>Создать оверлей</span></button>`, 'left');
    pop.addEventListener('click', e => {
      const row = e.target.closest('[data-ove-overlay]');
      if (row) {
        oveState.name = row.dataset.oveOverlay;
        $('#oveOverlayName').textContent = oveState.name;
        document.title = `${oveState.name} Overlay | StreamControl`;
        closePopover();
        toast(`Оверлей «${oveState.name}» открыт`);
      } else if (e.target.closest('[data-ove-new-overlay]')) {
        closePopover();
        toast('Создание оверлея — демо-режим');
      }
    });
  }

  function openOveLayerPop(anchor) {
    const count = n => oveState.elements.filter(e => (e.layer || 1) === n).length;
    const rows = oveState.layers.map(l => `<button class="pop-item ove-pop-row" type="button" data-ove-layer="${l.n}">
        <span class="ove-pop-ico">${icon('layersFill', 17)}</span>
        <span class="ove-pop-grow">Layer ${l.n}</span>
        <span class="ove-pop-meta">${count(l.n) ? count(l.n) + ' эл.' : 'пусто'}</span>
        ${l.n === oveState.layer ? icon('check', 16, 'ove-check') : ''}
      </button>`).join('');
    const pop = popover(anchor, `
      <div class="pop-title">Слои</div>
      ${rows}
      <div class="pop-sep"></div>
      <button class="pop-item" type="button" data-ove-add-layer>${icon('plus', 18)}<span>Добавить слой</span></button>`, 'left');
    pop.addEventListener('click', e => {
      const row = e.target.closest('[data-ove-layer]');
      if (row) {
        oveState.layer = +row.dataset.oveLayer;
        $('#oveLayerName').textContent = `Layer ${oveState.layer}`;
        closePopover();
        toast(`Активный слой — Layer ${oveState.layer}`);
      } else if (e.target.closest('[data-ove-add-layer]')) {
        const n = Math.max(...oveState.layers.map(l => l.n)) + 1;
        oveState.layers.push({ n, hidden: false });
        oveState.layer = n;
        $('#oveLayerName').textContent = `Layer ${n}`;
        closePopover();
        toast(`Создан Layer ${n}`);
      }
    });
  }

  function openOveComponentsPop(anchor) {
    const pop = popover(anchor, `
      <div class="pop-title">Компоненты</div>
      <div class="ove-comp-grid">
        ${OVE_COMPONENTS.map(([type, label, ic]) => `<button class="ove-comp" type="button" data-ove-comp="${type}">
          <span class="ove-comp-ico">${icon(ic, 19)}</span><span>${label}</span>
        </button>`).join('')}
      </div>`, 'left');
    pop.style.width = '330px';
    pop.addEventListener('click', e => {
      const b = e.target.closest('[data-ove-comp]');
      if (!b) return;
      addElementAndClose(b.dataset.oveComp);
    });
    function addElementAndClose(type) {
      closePopover();
      oveAddElement(type);
    }
  }

  function openOveObsPop(anchor) {
    const url = `https://overlay.streamcontrol.io/ov/${oveState.id}`;
    const pop = popover(anchor, `
      <div class="pop-title">OBS Studio</div>
      <div class="ove-pop-block">
        <div class="ove-pop-line"><span class="ove-dot off"></span><b>Не подключён</b><span class="chip right">Оффлайн</span></div>
        <p class="ove-pop-hint">Добавьте ссылку оверлея в источник «Браузер» (Browser Source) 1920 × 1080.</p>
        <div class="ove-copy-row">
          <input class="sc-input" id="oveObsLink" readonly value="${url}" aria-label="Ссылка для OBS">
          <button class="ove-copy-btn" id="oveCopyObs" type="button" aria-label="Скопировать ссылку">${icon('copy', 18)}</button>
        </div>
      </div>`, 'left');
    pop.style.width = '340px';
    $('#oveCopyObs', pop)?.addEventListener('click', e => {
      const btn = e.currentTarget;
      navigator.clipboard?.writeText(url).catch(() => {});
      btn.innerHTML = `<span class="ok">${icon('check', 18)}</span>`;
      toast('Ссылка для OBS скопирована');
      setTimeout(() => { if (btn.isConnected) btn.innerHTML = icon('copy', 18); }, 1400);
    });
  }

  function openOveStatusPop(anchor) {
    popover(anchor, `
      <div class="pop-title">Стример</div>
      <div class="pop-item" style="pointer-events:none">${icon('userFill', 18)}<span>${store.streamer}</span><span class="right chip">Оффлайн</span></div>
      <div class="pop-sep"></div>
      <a class="pop-item" href="#/home">${icon('home', 18)}<span>Открыть дашборд</span></a>`, 'left');
  }

  function openOveAccountPop(anchor) {
    popover(anchor, `
      <div class="pop-title">Аккаунт</div>
      <div class="pop-item" style="pointer-events:none">${icon('users', 18)}<span>${store.user}</span><span class="right chip">Старт</span></div>
      <div class="pop-sep"></div>
      <button class="pop-item" type="button" data-toast="Настройки аккаунта — демо-режим">${icon('gear', 18)}<span>Настройки аккаунта</span></button>
      <button class="pop-item" type="button" data-toast="Тарифы — демо-режим">${icon('zap', 18)}<span>Тариф и лимиты</span></button>
      <a class="pop-item" href="studio.html?demo=1" target="_blank" rel="noopener">${icon('external', 18)}<span>Открыть студию</span></a>
      <div class="pop-sep"></div>
      <button class="pop-item danger" type="button" data-toast="Выход недоступен в демо">${icon('x', 18)}<span>Выйти</span></button>`, 'left');
  }

  function openOveHelpPop(anchor) {
    popover(anchor, `
      <div class="pop-title">Горячие клавиши</div>
      <div class="ove-keys">
        ${[['V', 'Выделение'], ['P', 'Предпросмотр'], ['H', 'Скрыть панели'], ['+ / −', 'Масштаб'], ['0', 'Вписать холст'], ['Del', 'Удалить элемент'], ['Колесо', 'Масштаб курсором'], ['Перетаскивание', 'Панорама холста']].map(([k, d]) => `<div class="ove-keyrow"><kbd>${k}</kbd><span>${d}</span></div>`).join('')}
      </div>`, 'left');
  }

  function openOveMixerPop(anchor) {
    const pop = popover(anchor, `
      <div class="pop-title">Аудиомикшер</div>
      <div class="ove-mixer">
        <div class="ove-mix-row"><span>Общая громкость</span><b data-mix-val="master">50%</b><input type="range" min="0" max="100" value="50" data-mix="master" aria-label="Общая громкость"></div>
        <div class="ove-mix-row"><span>Оверлей</span><b data-mix-val="overlay">75%</b><input type="range" min="0" max="100" value="75" data-mix="overlay" aria-label="Громкость оверлея"></div>
        <div class="ove-mix-row"><span>Оповещения</span><b data-mix-val="alerts">60%</b><input type="range" min="0" max="100" value="60" data-mix="alerts" aria-label="Громкость оповещений"></div>
        <div class="ove-mix-row"><span>TTS</span><b data-mix-val="tts">75%</b><input type="range" min="0" max="100" value="75" data-mix="tts" aria-label="Громкость TTS"></div>
      </div>`);
    pop.style.width = '300px';
    $$('input[type=range]', pop).forEach(inp => inp.addEventListener('input', () => {
      const out = $(`[data-mix-val="${inp.dataset.mix}"]`, pop);
      if (out) out.textContent = inp.value + '%';
      const pct = ((inp.value - inp.min) / (inp.max - inp.min)) * 100;
      inp.style.setProperty('--p', pct + '%');
    }));
    $$('input[type=range]', pop).forEach(inp => {
      const pct = ((inp.value - inp.min) / (inp.max - inp.min)) * 100;
      inp.style.setProperty('--p', pct + '%');
    });
  }

  function openOveDataPop(anchor) {
    const pop = popover(anchor, `
      <div class="pop-title">Данные и переменные</div>
      ${[
        ['eye', 'Зрители сейчас', '0'],
        ['users', 'Подписчики', '0'],
        ['coinFilled', 'Баланс баллов', '0'],
        ['timer', 'Время эфира', '00:00:00'],
      ].map(([ic, n, v]) => `<div class="pop-item" style="pointer-events:none">${icon(ic, 18)}<span>${n}</span><span class="right ove-pop-meta">${v}</span></div>`).join('')}
      <div class="pop-sep"></div>
      <button class="pop-item" type="button" data-toast="Переменная добавлена на холст">${icon('plus', 18)}<span>Добавить переменную</span></button>`, 'left');
    pop.style.width = '290px';
  }

  function openOveChatPop(anchor) {
    popover(anchor, `
      <div class="pop-title">Сообщения чата</div>
      <div class="ove-pop-chat">
        <div><b style="color:#ff7a6e">legendаafk</b><span>Привет всем в чате!</span></div>
        <div><b style="color:#7dd3fc">zritel_ru</b><span>Это выглядит круто 🔥</span></div>
        <div><b style="color:#a7f3d0">evelone42</b><span>Когда следующий стрим?</span></div>
      </div>`, 'right');
  }

  function openOveMediaLibrary() {
    let tab = 'all';
    const renderTile = m => `<button class="ove-media-tile" type="button" data-media-id="${m.id}">
        <span class="ove-media-thumb" style="background:${m.bg}"><span>${m.kind === 'gif' ? 'GIF' : icon('image', 22)}</span></span>
        <span class="ove-media-info"><b>${escapeHtml(m.name)}</b><span>${m.meta}</span></span>
      </button>`;
    const grid = (t) => OVE_MEDIA.filter(m => t === 'all' || m.kind === t).map(renderTile).join('');
    openModal(`
      <div class="ove-media-modal">
        <h3 class="m-title">Медиатека</h3>
        <p class="m-sub">Изображения и GIF, которые можно добавить на холст.</p>
        <div class="ove-media-body">
          <button class="ove-drop" id="oveUpload" type="button">
            <span class="ove-drop-ico">${icon('download', 22)}</span>
            <span><b>Загрузить файл</b><small>PNG, JPG, GIF или WEBP до 20 МБ</small></span>
            <span class="chip">Обзор</span>
          </button>
          <div class="ktabs" id="oveMediaTabs" style="margin-top:4px">
            <span class="k-ind" aria-hidden="true"></span>
            <button class="on" type="button" data-mtab="all">Все</button>
            <button type="button" data-mtab="image">Картинки</button>
            <button type="button" data-mtab="gif">GIF</button>
          </div>
          <div class="ove-media-grid" id="oveMediaGrid">${grid('all')}</div>
        </div>
      </div>`, root => {
      const modal = $('.modal', root);
      if (modal) modal.style.width = 'min(680px, 100%)';
      const tabs = $('#oveMediaTabs', root);
      if (tabs) initKitTabs(tabs);
      const refresh = () => {
        const g = $('#oveMediaGrid', root);
        if (g) g.innerHTML = grid(tab);
      };
      tabs?.addEventListener('click', e => {
        const b = e.target.closest('[data-mtab]');
        if (!b) return;
        tab = b.dataset.mtab;
        refresh();
      });
      root.addEventListener('click', e => {
        if (e.target.closest('#oveUpload')) { toast('Загрузка файлов — демо-режим'); return; }
        const tile = e.target.closest('[data-media-id]');
        if (!tile) return;
        const m = OVE_MEDIA.find(x => x.id === tile.dataset.mediaId);
        if (!m) return;
        closeModal();
        oveAddElement('image', { name: m.name, bg: m.bg, w: 600, h: m.kind === 'gif' ? 338 : 300 });
        toast(`«${m.name}» добавлен на холст`);
      });
    });
  }

  function oveElName(el) {
    if (el.name) return el.name;
    if (el.type === 'player') return 'Twitch-плеер';
    if (el.type === 'guide') return 'Область OBS';
    return el.type === 'text' ? 'Текст' : 'Элемент';
  }

  function oveApplyElStyle(el) {
    const canvas = $('#oveCanvas');
    const node = canvas?.querySelector(`[data-el-id="${el.id}"]`);
    if (!node) return;
    node.style.left = el.x + 'px';
    node.style.top = el.y + 'px';
    node.style.width = el.w + 'px';
    node.style.height = el.h + 'px';
    node.style.opacity = el.opacity != null && el.opacity < 100 ? String(el.opacity / 100) : '';
    node.style.display = el.hidden ? 'none' : '';
    const tf = [el.rot ? `rotate(${el.rot}deg)` : '', el.flipH ? 'scaleX(-1)' : '', el.flipV ? 'scaleY(-1)' : ''].filter(Boolean).join(' ');
    node.style.transform = tf;
  }

  function oveRenderProps() {
    const wrap = $('#oveProps');
    if (!wrap) return;
    const el = oveState.elements.find(e => e.id === oveState.selected);
    if (!el) { wrap.innerHTML = ''; return; }
    const rot = el.rot || 0;
    const op = el.opacity == null ? 100 : el.opacity;
    const z = el.z == null ? 1000 : el.z;
    wrap.innerHTML = `
      <div class="ove-pcard">
        <label class="ove-plabel" for="ovePropName">Название источника</label>
        <input class="ove-pinput" id="ovePropName" type="text" value="${escapeHtml(oveElName(el))}" aria-label="Название источника" spellcheck="false">
        <div class="ove-pgrid">
          <div><label class="ove-plabel" for="ovePropX">X</label><input class="ove-pinput" id="ovePropX" type="number" value="${Math.round(el.x)}"></div>
          <div><label class="ove-plabel" for="ovePropY">Y</label><input class="ove-pinput" id="ovePropY" type="number" value="${Math.round(el.y)}"></div>
          <div><label class="ove-plabel" for="ovePropW">Ширина</label><input class="ove-pinput" id="ovePropW" type="number" value="${Math.round(el.w)}"></div>
          <div><label class="ove-plabel" for="ovePropH">Высота</label><input class="ove-pinput" id="ovePropH" type="number" value="${Math.round(el.h)}"></div>
          <div class="full"><label class="ove-plabel" for="ovePropZ">Z-индекс</label><input class="ove-pinput" id="ovePropZ" type="number" value="${z}"></div>
          <div class="full"><label class="ove-plabel" for="ovePropRot">Поворот</label><div class="ove-prow"><input class="ove-pinput" id="ovePropRot" type="number" value="${rot}"><button class="ove-pangle" type="button" data-rot="-15">−15°</button><button class="ove-pangle" type="button" data-rot="15">+15°</button></div></div>
          <div class="full"><div class="ove-phead"><span class="ove-plabel">Непрозрачность</span><b id="ovePropOpVal">${op}%</b></div><input class="ove-prange" type="range" id="ovePropOp" min="0" max="100" step="1" value="${op}" style="--p:${op}%" aria-label="Непрозрачность"></div>
          <div class="full"><label class="ove-plabel">Отражение</label><div class="ove-prow"><button class="ove-pflip${el.flipH ? ' on' : ''}" type="button" data-flip="h" title="Отразить по горизонтали" aria-label="Отразить по горизонтали">${icon('flipH', 18)}</button><button class="ove-pflip${el.flipV ? ' on' : ''}" type="button" data-flip="v" title="Отразить по вертикали" aria-label="Отразить по вертикали">${icon('flipV', 18)}</button></div></div>
        </div>
        <div class="ove-pactions">
          <button class="ove-pact${el.hidden ? '' : ' on'}" type="button" data-pact="eye" title="${el.hidden ? 'Показать' : 'Скрыть'}" aria-label="Показать или скрыть">${icon('eye', 18)}</button>
          <button class="ove-pact${el.locked ? ' on-lock' : ''}" type="button" data-pact="lock" title="Заблокировать" aria-label="Заблокировать">${icon('lock', 18)}</button>
          <button class="ove-pact" type="button" data-pact="fx" title="Эффекты" aria-label="Эффекты">${icon('sparkles', 18)}</button>
          <button class="ove-pact" type="button" data-pact="del" title="Удалить" aria-label="Удалить">${icon('trash', 18)}</button>
        </div>
      </div>
      ${el.type === 'text' ? `<div class="ove-pcard ove-pcard-sub"><div class="ove-pcard-head">Текст</div><div class="ove-pcard-body"><button class="ove-pedit" id="ovePropEditText" type="button">Редактировать текст</button></div></div>` : ''}`;
  }

  function bindOverlayEditor(signal) {
    const root = $('#oveRoot');
    const workspace = $('#oveWorkspace');
    const canvas = $('#oveCanvas');
    const ink = $('#oveInk');
    if (!root || !workspace || !canvas) return;
    const opts = { signal };
    let drag = null;
    let inkCtx = null;

    const syncInk = () => {
      if (!ink) return;
      const r = workspace.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const prev = ink.width && ink.height ? ink.toDataURL() : null;
      ink.width = Math.max(1, Math.round(r.width * dpr));
      ink.height = Math.max(1, Math.round(r.height * dpr));
      ink.style.width = r.width + 'px';
      ink.style.height = r.height + 'px';
      inkCtx = ink.getContext('2d');
      inkCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      inkCtx.lineCap = 'round'; inkCtx.lineJoin = 'round';
      inkCtx.strokeStyle = 'rgba(255,255,255,.82)'; inkCtx.lineWidth = 2.6;
      if (prev) { const img = new Image(); img.onload = () => inkCtx.drawImage(img, 0, 0, r.width, r.height); img.src = prev; }
    };
    requestAnimationFrame(syncInk);
    oveApplyView(false);

    const setTool = (tool) => {
      oveState.tool = tool;
      $$('.ove-tool', root).forEach(b => b.classList.toggle('on', b.dataset.tool === tool));
      root.classList.toggle('brush-on', tool === 'brush');
    };

    const togglePreview = () => {
      oveState.preview = !oveState.preview;
      root.classList.toggle('previewing', oveState.preview);
      $('#ovePreviewBtn')?.classList.toggle('on', oveState.preview);
      toast(oveState.preview ? 'Предпросмотр запущен' : 'Предпросмотр остановлен');
    };

    const resetView = (fit = true) => {
      oveState.panX = 0; oveState.panY = 0;
      if (fit) oveState.zoom = 50;
      oveApplyView(true);
    };

    /* TTS side panel */
    const ttsPanel = $('#oveTtsPanel', root);
    const micBtn = root.querySelector('.ove-tool[data-tool="voice"]');
    const setTts = (open) => {
      oveState.ttsOpen = open;
      ttsPanel?.classList.toggle('open', open);
      ttsPanel?.setAttribute('aria-hidden', open ? 'false' : 'true');
      micBtn?.classList.toggle('voice-on', open);
    };
    ttsPanel?.addEventListener('pointerdown', e => e.stopPropagation(), opts);
    $('#oveTtsClose')?.addEventListener('click', () => setTts(false), opts);

    $('#oveTtsVoiceBtn')?.addEventListener('click', e => {
      e.stopPropagation();
      const btn = e.currentTarget;
      const pop = popover(btn, `
        <div class="pop-title">Голос</div>
        ${OVE_TTS_VOICES.map(v => `<button class="pop-item ove-voice-row${v === oveState.ttsVoice ? ' on' : ''}" type="button" data-voice="${escapeHtml(v)}">
          <span class="ove-pop-ico">${icon('mic', 17)}</span><span class="ove-pop-grow">${escapeHtml(v)}</span>${v === oveState.ttsVoice ? icon('check', 16, 'ove-check') : ''}
        </button>`).join('')}`, 'left');
      pop.style.width = Math.max(270, btn.offsetWidth) + 'px';
      pop.addEventListener('click', ev => {
        const row = ev.target.closest('[data-voice]');
        if (!row) return;
        oveState.ttsVoice = row.dataset.voice;
        const nm = $('#oveTtsVoiceName');
        if (nm) nm.textContent = oveState.ttsVoice;
        closePopover();
      });
    }, opts);

    const ttsInput = $('#oveTtsInput', root);
    $('#oveTtsChips')?.addEventListener('click', e => {
      const chip = e.target.closest('[data-tts-chip]');
      if (!chip || !ttsInput) return;
      const label = chip.dataset.ttsChip;
      const sep = ttsInput.value && !/\s$/.test(ttsInput.value) ? ' ' : '';
      ttsInput.value += `${sep}${label} `;
      oveState.ttsText = ttsInput.value;
      ttsInput.focus();
      ttsInput.selectionStart = ttsInput.selectionEnd = ttsInput.value.length;
    }, opts);
    ttsInput?.addEventListener('input', () => { oveState.ttsText = ttsInput.value; }, opts);

    const bindTtsRange = (id, valId, onInput) => {
      const inp = $('#' + id, root);
      inp?.addEventListener('input', () => {
        const v = +inp.value;
        inp.style.setProperty('--p', onInput(v) + '%');
      }, opts);
    };
    bindTtsRange('oveVolRange', 'oveVolVal', v => {
      oveState.ttsVolume = v;
      const out = $('#oveVolVal', root);
      if (out) out.textContent = v + '%';
      return v / 150 * 100;
    });
    bindTtsRange('oveSpeedRange', 'oveSpeedVal', v => {
      oveState.ttsSpeed = v;
      const out = $('#oveSpeedVal', root);
      if (out) out.textContent = v.toFixed(2) + '×';
      return (v - 0.5) / 1.5 * 100;
    });
    $('#oveTtsAuto')?.addEventListener('click', e => {
      oveState.ttsAuto = !oveState.ttsAuto;
      e.currentTarget.classList.toggle('on', oveState.ttsAuto);
      e.currentTarget.setAttribute('aria-checked', oveState.ttsAuto ? 'true' : 'false');
    }, opts);

    /* properties panel */
    const props = $('#oveProps');
    const propEl = () => oveState.elements.find(e => e.id === oveState.selected);
    const syncPropXY = (el) => {
      const xi = $('#ovePropX', props), yi = $('#ovePropY', props);
      if (xi) xi.value = Math.round(el.x);
      if (yi) yi.value = Math.round(el.y);
    };
    const startTextEdit = (el) => {
      const node = canvas.querySelector(`[data-el-id="${el.id}"] .ove-text`);
      if (!node) return;
      node.contentEditable = 'true';
      node.style.cursor = 'text';
      node.focus();
      const range = document.createRange();
      range.selectNodeContents(node);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
      node.addEventListener('keydown', ev => { if (ev.key === 'Escape') node.blur(); });
      node.addEventListener('blur', () => {
        node.contentEditable = 'false';
        node.style.cursor = '';
        el.text = (node.innerText || '').replace(/\n+$/, '');
        oveRefreshCanvas();
        oveRenderProps();
      }, { once: true });
    };
    props?.addEventListener('input', e => {
      const el = propEl();
      if (!el) return;
      const id = e.target.id;
      if (id === 'ovePropName') { el.name = e.target.value; const nm = canvas.querySelector(`[data-el-id="${el.id}"] .ove-el-name`); if (nm) nm.textContent = el.name; return; }
      if (id === 'ovePropOp') {
        const v = +e.target.value;
        el.opacity = v;
        e.target.style.setProperty('--p', v + '%');
        const out = $('#ovePropOpVal', props);
        if (out) out.textContent = v + '%';
        oveApplyElStyle(el);
        return;
      }
      if (id === 'ovePropZ') { el.z = Math.round(+e.target.value) || 0; return; }
      const v = parseFloat(e.target.value);
      if (!isFinite(v)) return;
      if (id === 'ovePropX') el.x = Math.round(v);
      else if (id === 'ovePropY') el.y = Math.round(v);
      else if (id === 'ovePropW') el.w = Math.max(8, Math.round(v));
      else if (id === 'ovePropH') el.h = Math.max(8, Math.round(v));
      else if (id === 'ovePropRot') el.rot = Math.round(v);
      oveApplyElStyle(el);
    }, opts);
    props?.addEventListener('click', e => {
      const el = propEl();
      if (!el) return;
      if (e.target.closest('[data-tool]')) return;
      const rotBtn = e.target.closest('[data-rot]');
      if (rotBtn) {
        el.rot = Math.round((el.rot || 0) + Number(rotBtn.dataset.rot));
        const ri = $('#ovePropRot', props);
        if (ri) ri.value = el.rot;
        oveApplyElStyle(el);
        return;
      }
      const flipBtn = e.target.closest('[data-flip]');
      if (flipBtn) {
        if (flipBtn.dataset.flip === 'h') el.flipH = !el.flipH;
        else el.flipV = !el.flipV;
        flipBtn.classList.toggle('on', flipBtn.dataset.flip === 'h' ? !!el.flipH : !!el.flipV);
        oveApplyElStyle(el);
        return;
      }
      if (e.target.closest('#ovePropEditText')) { startTextEdit(el); return; }
      const act = e.target.closest('[data-pact]')?.dataset.pact;
      if (!act) return;
      if (act === 'eye') {
        el.hidden = !el.hidden;
        const b = props.querySelector('[data-pact="eye"]');
        b?.classList.toggle('on', !el.hidden);
        if (b) b.title = el.hidden ? 'Показать' : 'Скрыть';
        oveApplyElStyle(el);
      } else if (act === 'lock') {
        el.locked = !el.locked;
        props.querySelector('[data-pact="lock"]')?.classList.toggle('on-lock', !!el.locked);
        toast(el.locked ? 'Элемент заблокирован' : 'Элемент разблокирован');
      } else if (act === 'fx') {
        toast('Эффекты — демо-режим');
      } else if (act === 'del') {
        oveState.elements = oveState.elements.filter(x => x.id !== el.id);
        oveState.selected = null;
        oveRefreshCanvas();
        oveRenderProps();
        toast(`Элемент «${oveElName(el)}» удалён`);
      }
    }, opts);
    oveRenderProps();

    /* toolbar buttons */
    $('#oveHide')?.addEventListener('click', () => { root.classList.add('clean'); }, opts);
    $('#oveRestore')?.addEventListener('click', () => { root.classList.remove('clean'); }, opts);
    $('#oveRailToggle')?.addEventListener('click', e => {
      root.classList.toggle('rail-hidden');
      e.currentTarget.title = root.classList.contains('rail-hidden') ? 'Показать боковую панель' : 'Скрыть боковую панель';
    }, opts);

    const stop = fn => (e) => { e.stopPropagation(); fn(e); };
    $('#oveOverlayBtn')?.addEventListener('click', stop(e => openOveOverlayPop(e.currentTarget)), opts);
    $('#oveLayerBtn')?.addEventListener('click', stop(e => openOveLayerPop(e.currentTarget)), opts);
    $('#oveComponentsBtn')?.addEventListener('click', stop(e => openOveComponentsPop(e.currentTarget)), opts);
    $('#oveObsBtn')?.addEventListener('click', stop(e => openOveObsPop(e.currentTarget)), opts);
    $('#oveStatusBtn')?.addEventListener('click', stop(e => openOveStatusPop(e.currentTarget)), opts);
    $('#oveAccountBtn')?.addEventListener('click', stop(e => openOveAccountPop(e.currentTarget)), opts);
    $('#oveMediaBtn')?.addEventListener('click', stop(() => openOveMediaLibrary()), opts);
    $('#oveHelpBtn')?.addEventListener('click', stop(e => openOveHelpPop(e.currentTarget)), opts);

    $('#oveZoomIn')?.addEventListener('click', () => oveSetZoom(oveState.zoom + 5), opts);
    $('#oveZoomOut')?.addEventListener('click', () => oveSetZoom(oveState.zoom - 5), opts);
    $('#oveZoomVal')?.addEventListener('click', () => oveSetZoom(100), opts);
    $('#oveRecenterBtn')?.addEventListener('click', () => { resetView(true); toast('Холст отцентрирован'); }, opts);

    /* rail */
    root.querySelector('.ove-rail')?.addEventListener('click', e => {
      e.stopPropagation();
      const b = e.target.closest('.ove-rail-btn');
      if (!b) return;
      if (b.hasAttribute('data-rail-add')) {
        const pop = popover(b, `
          <div class="pop-title">Добавить сервис</div>
          ${['Twitch', 'YouTube', 'Kick', 'Trovo', 'VK Play', 'DonationAlerts', 'Boosty', 'Telegram'].map(n => `<button class="pop-item" type="button" data-add-service="${n}">${icon('plus', 18)}<span>${n}</span></button>`).join('')}`, 'right');
        pop.addEventListener('click', ev => {
          const row = ev.target.closest('[data-add-service]');
          if (!row) return;
          closePopover();
          toast(`${row.dataset.addService} добавлен в источники`);
        });
        pop.style.left = '64px';
        return;
      }
      const name = b.dataset.rail;
      if (name === 'close') { toast('Источник скрыт (демо)'); return; }
      if (b.classList.contains('purple') || b.classList.contains('shield') || b.classList.contains('swirl')) {
        b.classList.toggle('on');
        toast(`${name}: ${b.classList.contains('on') ? 'активен' : 'скрыт'}`);
      }
    }, opts);

    /* dock tools */
    root.querySelector('.ove-dock')?.addEventListener('click', e => {
      e.stopPropagation();
      const b = e.target.closest('.ove-tool');
      if (!b) return;
      const tool = b.dataset.tool;
      if (tool === 'preview') { togglePreview(); return; }
      if (tool === 'expand') { resetView(true); toast('Холст вписан в экран'); return; }
      if (tool === 'select') { setTool('select'); return; }
      if (tool === 'brush') { setTool(oveState.tool === 'brush' ? 'select' : 'brush'); if (oveState.tool === 'brush') toast('Кисть активна — рисуйте по холсту'); return; }
      if (tool === 'voice') { closePopover(); setTts(!oveState.ttsOpen); return; }
      setTool(tool);
      if (tool === 'sound') openOveMixerPop(b);
      else if (tool === 'data') openOveDataPop(b);
      else if (tool === 'chat') openOveChatPop(b);
    }, opts);

    /* canvas / workspace pointer */
    canvas.addEventListener('dblclick', e => { if (e.target === canvas) resetView(true); }, opts);
    workspace.addEventListener('dblclick', e => {
      if (oveState.tool === 'brush' && inkCtx && ink) {
        inkCtx.clearRect(0, 0, ink.width, ink.height);
        toast('Рисунок очищен');
      } else if (e.target === workspace) {
        resetView(true);
      }
    }, opts);

    workspace.addEventListener('wheel', e => {
      e.preventDefault();
      const dir = e.deltaY < 0 ? 1 : -1;
      oveSetZoom(oveState.zoom + dir * (e.ctrlKey ? 2 : 5));
    }, { passive: false, signal });

    workspace.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      if (oveState.tool === 'brush') {
        if (!inkCtx) syncInk();
        const r = workspace.getBoundingClientRect();
        inkCtx.beginPath();
        inkCtx.moveTo(e.clientX - r.left, e.clientY - r.top);
        drag = { mode: 'ink' };
        workspace.classList.add('drawing');
        return;
      }
      closePopover();
      const elNode = e.target.closest('.ove-el');
      if (elNode) {
        e.preventDefault();
        const id = elNode.dataset.elId;
        oveState.selected = id;
        $$('.ove-el', canvas).forEach(n => n.classList.toggle('sel', n === elNode));
        const el = oveState.elements.find(x => x.id === id);
        if (!el) return;
        oveRenderProps();
        drag = { mode: 'move', el, sx: e.clientX, sy: e.clientY, ox: el.x, oy: el.y, moved: false };
        elNode.classList.add('dragging');
        workspace.classList.add('grabbing');
      } else {
        drag = { mode: 'pan', sx: e.clientX, sy: e.clientY, px: oveState.panX, py: oveState.panY, moved: false, onCanvas: e.target === canvas };
        workspace.classList.add('panning');
      }
      try { workspace.setPointerCapture(e.pointerId); } catch (_) {}
    }, opts);

    workspace.addEventListener('pointermove', e => {
      if (!drag) return;
      if (drag.mode === 'ink') {
        const r = workspace.getBoundingClientRect();
        if (inkCtx) { inkCtx.lineTo(e.clientX - r.left, e.clientY - r.top); inkCtx.stroke(); }
        return;
      }
      const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      if (drag.mode === 'move') {
        const k = 100 / oveState.zoom;
        drag.el.x = Math.round(drag.ox + dx * k);
        drag.el.y = Math.round(drag.oy + dy * k);
        const node = canvas.querySelector(`[data-el-id="${drag.el.id}"]`);
        if (node) { node.style.left = drag.el.x + 'px'; node.style.top = drag.el.y + 'px'; }
      } else if (drag.mode === 'pan') {
        oveState.panX = drag.px + dx;
        oveState.panY = drag.py + dy;
        oveApplyView(false);
      }
    }, opts);

    const endDrag = e => {
      if (!drag) return;
      const d = drag;
      drag = null;
      workspace.classList.remove('grabbing', 'panning', 'drawing');
      $$('.ove-el.dragging', canvas).forEach(n => n.classList.remove('dragging'));
      if (d.mode === 'pan' && d.onCanvas && !d.moved) {
        oveState.selected = null;
        $$('.ove-el.sel', canvas).forEach(n => n.classList.remove('sel'));
        oveRenderProps();
      }
      try { workspace.releasePointerCapture(e.pointerId); } catch (_) {}
    };
    workspace.addEventListener('pointerup', endDrag, opts);
    workspace.addEventListener('pointercancel', endDrag, opts);

    /* keyboard */
    window.addEventListener('keydown', e => {
      if (!document.body.classList.contains('ove-mode')) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || e.target.isContentEditable) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key;
      if (k === 'Escape') {
        if (root.classList.contains('clean')) { root.classList.remove('clean'); e.preventDefault(); }
        else if (oveState.preview) { togglePreview(); e.preventDefault(); }
        return;
      }
      if (k === 'Delete' || k === 'Backspace') {
        if (oveState.selected) {
          const el = oveState.elements.find(x => x.id === oveState.selected);
          if (el) {
            oveState.elements = oveState.elements.filter(x => x.id !== el.id);
            oveState.selected = null;
            oveRefreshCanvas();
            oveRenderProps();
            toast(`Элемент «${el.name || el.label || el.type}» удалён`);
            e.preventDefault();
          }
        }
        return;
      }
      const key = k.toLowerCase();
      if (key === 'v') { setTool('select'); }
      else if (key === 'p') { togglePreview(); }
      else if (key === 'h') { root.classList.add('clean'); }
      else if (key === '0') { resetView(true); }
      else if (key === '+' || key === '=') { oveSetZoom(oveState.zoom + 5); }
      else if (key === '-' || key === '_') { oveSetZoom(oveState.zoom - 5); }
    }, opts);

    /* resize ink layer */
    window.addEventListener('resize', () => { requestAnimationFrame(syncInk); }, opts);
  }

  function openOverlayEditor(id) {
    if (oveAbort) oveAbort.abort();
    oveAbort = new AbortController();
    oveState = oveFreshState(id);
    closePopover();
    closeModal();
    const app = $('#app');
    document.body.classList.remove('editor-mode');
    document.body.classList.add('ove-mode');
    app.classList.remove('editor-mode');
    app.classList.add('ove-mode');
    document.title = `${oveState.name} Overlay | StreamControl`;
    app.innerHTML = renderOverlayEditor();
    bindOverlayEditor(oveAbort.signal);
    current = `/overlays/${id || oveState.id}`;
    const root = $('#oveRoot');
    requestAnimationFrame(() => root?.classList.add('ready'));
  }

  /* ---------------- toast ---------------- */
  function toast(text, isErr = false) {
    const wrap = $('#toasts');
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span class="t-ico ${isErr ? 'err' : ''}">${icon(isErr ? 'x' : 'check', 14)}</span><span>${escapeHtml(text)}</span>`;
    wrap.appendChild(el);
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 200);
    }, 2600);
  }

  /* ---------------- popovers ---------------- */
  let openPop = null;

  function closePopover() {
    if (!openPop) return;
    const el = openPop;
    openPop = null;
    el.classList.add('closing');
    setTimeout(() => el.remove(), 130);
  }

  function popover(anchor, html, align = 'right') {
    closePopover();
    const el = document.createElement('div');
    el.className = 'popover';
    el.innerHTML = html;
    document.body.appendChild(el);
    const r = anchor.getBoundingClientRect();
    const w = el.offsetWidth, h = el.offsetHeight;
    let left = align === 'right' ? r.right - w : r.left;
    left = Math.max(12, Math.min(left, innerWidth - w - 12));
    let top = r.bottom + 8;
    if (top + h > innerHeight - 12) top = r.top - h - 8;
    el.style.left = left + 'px';
    el.style.top = Math.max(12, top) + 'px';
    openPop = el;
    requestAnimationFrame(() => $('.pop-item, .notif', el)?.focus?.());
    return el;
  }

  /* ---------------- ambience ---------------- */
  const BEAMS = [
    ['-4%', '15%', '55%', '22%', '60%', '3deg', '4%', '19s', '23s', '11s', '17s', '7s', '-3s'],
    ['8%', '13%', '82%', '15%', '35%', '6deg', '5%', '24s', '15s', '13s', '12s', '9s', '-7s'],
    ['19%', '17%', '42%', '24%', '55%', '4deg', '6%', '17s', '27s', '9s', '19s', '6s', '-11s'],
    ['31%', '14%', '90%', '14%', '30%', '7deg', '3%', '26s', '18s', '14s', '11s', '8.5s', '-2s'],
    ['43%', '18%', '62%', '20%', '65%', '4deg', '4%', '21s', '25s', '10s', '16s', '5.5s', '-15s'],
    ['56%', '13%', '58%', '24%', '40%', '6deg', '6%', '18s', '14s', '12.5s', '20s', '7.5s', '-5s'],
    ['67%', '16%', '74%', '16%', '50%', '5deg', '4%', '23s', '21s', '15s', '13s', '6.5s', '-9s'],
    ['79%', '14%', '50%', '22%', '45%', '7deg', '5%', '16s', '19s', '8.5s', '14.5s', '9.5s', '-12s'],
    ['90%', '17%', '86%', '15%', '55%', '3deg', '3%', '25s', '29s', '13.5s', '18s', '5s', '-4s'],
  ];

  function renderAmbience() {
    return `<div class="page-ambience" aria-hidden="true">${BEAMS.map(b => `
      <div class="page-ambience-beam" style="--beam-x:${b[0]};--beam-width:${b[1]};--beam-height:${b[2]};--beam-alpha:${b[3]};--beam-reach:${b[4]};--beam-tilt:${b[5]};--beam-lift:${b[6]};--beam-wander-period:${b[7]};--beam-tilt-period:${b[8]};--beam-bob-period:${b[9]};--beam-stretch-period:${b[10]};--beam-pulse-period:${b[11]};--beam-delay:${b[12]};"></div>`).join('')}
    </div>`;
  }

  /* ---------------- router ---------------- */
  let current = null;

  function renderApp() {
    const app = $('#app');
    app.innerHTML = `${renderSidebar()}
      <div class="main">
        ${renderAmbience()}
        <div class="page" id="page"></div>
      </div>`;
    bindSidebar();
  }

  function route() {
    const path = (location.hash.replace(/^#/, '') || '/home').split('?')[0];
    const oveMatch = path.match(/^\/overlays(?:\/([^/]+))?$/);
    const def = pages[path];
    if (!def && !oveMatch) { location.hash = '#/home'; return; }

    const app = $('#app');
    closePopover();
    closeModal();

    if (oveMatch) {
      openOverlayEditor(oveMatch[1] ? decodeURIComponent(oveMatch[1]) : null);
      return;
    }
    if (oveAbort) { oveAbort.abort(); oveAbort = null; }
    if (def()?.editor) { openEditor(); return; }

    document.body.classList.remove('editor-mode', 'ove-mode');
    app.classList.remove('editor-mode', 'ove-mode');
    document.title = 'StreamControl — клон интерфейса';
    if (app.firstElementChild?.tagName !== 'ASIDE') renderApp();

    const page = $('#page');
    const view = def();
    if (!page) return;
    const h1 = view.title && !view.html.includes('page-title') ? `<h1 class="page-title">${view.title}</h1>` : '';
    page.innerHTML = `<div class="page-inner page-enter">${h1}${view.html}</div>`;
    page.scrollTop = 0;
    current = path;
    markActive(path);
    view.after?.();
    $$('[data-toast]', page).forEach(b => b.addEventListener('click', () => toast(b.dataset.toast)));
    bindCommon(page);
  }

  function markActive(path) {
    $$('.nav-link').forEach(a => a.classList.toggle('active', a.dataset.path === path));
    document.querySelectorAll('.nav-link').forEach(a => {
      const on = a.dataset.path === path;
      a.setAttribute('aria-current', on ? 'page' : 'false');
    });
  }

  function openEditor() {
    const app = $('#app');
    if (!document.body.classList.contains('editor-mode')) {
      document.body.classList.add('editor-mode');
      app.classList.add('editor-mode');
      app.innerHTML = `<iframe class="editor-frame" src="studio.html?demo=1&embed=1" title="Редактор оверлеев"></iframe>
        <a class="editor-exit" href="#/home" aria-label="Назад">${icon('arrowLeft', 18)}</a>`;
      current = '/overlays';
      markActive('/overlays');
      toast('Открыт редактор оверлеев (клон studio.html)');
      setTimeout(() => $('#app .editor-exit')?.addEventListener('click', () => {
        document.body.classList.remove('editor-mode');
        app.classList.remove('editor-mode');
        app.innerHTML = '';
        renderApp();
        route();
      }), 0);
    }
  }

  /* ---------------- sidebar bindings ---------------- */
  function bindSidebar() {
    $('#streamerBtn')?.addEventListener('click', e => {
      popover(e.currentTarget, `
        <div class="pop-title">Стримеры</div>
        <button class="pop-item"><span class="dot-off"></span><span>${store.streamer}</span><span class="right chip">Оффлайн</span></button>
        <div class="pop-sep"></div>
        <a class="pop-item" href="#/streamers/new">${icon('plus', 18)}<span>Создать канал</span></a>`, 'left');
    });

    $('#tgBtn')?.addEventListener('click', () => toast('Привязка Telegram — демо-режим'));

    $('#accountBtn')?.addEventListener('click', e => {
      popover(e.currentTarget, `
        <div class="pop-title">Аккаунт</div>
        <div class="pop-item" style="pointer-events:none">${icon('users', 18)}<span>${store.user}</span></div>
        <div class="pop-sep"></div>
        <button class="pop-item" data-toast="Профиль — демо-режим">${icon('gear', 18)}<span>Настройки аккаунта</span></button>
        <button class="pop-item" data-toast="Тарифы — демо-режим">${icon('zap', 18)}<span>Тариф и лимиты</span></button>
        <div class="pop-sep"></div>
        <button class="pop-item danger" data-toast="Выход недоступен в демо">${icon('x', 18)}<span>Выйти</span></button>`, 'left');
    });

    $('#bellBtn')?.addEventListener('click', e => {
      popover(e.currentTarget, `
        <div class="pop-title">Уведомления</div>
        <div class="notif"><span class="n-ico">${icon('sparkles', 16)}</span><div><div class="n-t">Обновление v0.0.57</div><div class="n-d">Новые серверы и обновление оверлеев</div></div></div>
        <div class="notif"><span class="n-ico">${icon('radio', 16)}</span><div><div class="n-t">themartin098 не в эфире</div><div class="n-d">Канал офлайн уже 2 часа</div></div></div>
        <div class="pop-sep"></div>
        <button class="pop-item">${icon('check', 18)}<span>Отметить всё прочитанным</span></button>`);
    });

    $('#settingsBtn')?.addEventListener('click', e => {
      popover(e.currentTarget, `
        <div class="pop-title">Быстрые настройки</div>
        <button class="pop-item" data-toast="Настройки стримера — демо-режим">${icon('users', 18)}<span>Стример</span></button>
        <button class="pop-item" data-toast="Настройки оверлея — демо-режим">${icon('grid', 18)}<span>Оверлей</span></button>
        <button class="pop-item" data-toast="Горячие клавиши — демо-режим">${icon('terminal', 18)}<span>Горячие клавиши</span></button>`, 'left');
    });

    $$('[data-toggle-group]').forEach(btn => btn.addEventListener('click', () => {
      const g = btn.closest('.nav-group');
      const body = $('.nav-body', g);
      const collapsed = g.classList.toggle('collapsed');
      btn.setAttribute('aria-expanded', String(!collapsed));
      body.classList.remove('anim-opening', 'anim-closing');
      if (collapsed) {
        body.style.setProperty('--h', body.scrollHeight + 'px');
        body.classList.add('anim-closing');
      } else {
        body.style.setProperty('--h', body.scrollHeight + 'px');
        body.classList.add('anim-opening');
      }
    }));
  }

  function bindCommon(root) {
    $$('[data-toggle]', root).forEach(t => t.addEventListener('click', () => t.classList.toggle('on')));
    $$('[data-sc-toggle]', root).forEach(t => t.addEventListener('click', () => {
      const on = t.classList.toggle('on');
      t.setAttribute('aria-checked', String(on));
    }));
    $$('[data-select]', root).forEach(s => s.addEventListener('change', () => toast('Настройка сохранена')));
    $$('[data-menu]', root).forEach(b => b.addEventListener('click', e => {
      popover(b, `
        <button class="pop-item" data-toast="Обновлено">${icon('check', 18)}<span>Обновить</span></button>
        <button class="pop-item" data-toast="Настройки раздела — демо">${icon('sliders', 18)}<span>Настроить</span></button>
        <div class="pop-sep"></div>
        <button class="pop-item" data-toast="Скрыто в демо">${icon('x', 18)}<span>Скрыть</span></button>`);
    }));
  }

  /* page-local extra bindings that need to run after render */
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-toast]');
    if (t) { toast(t.dataset.toast); if (e.target.closest('.popover')) closePopover(); }
    const segBtn = e.target.closest('.seg button');
    if (segBtn && !segBtn.closest('#chatThemeSeg')) {
      $$('button', segBtn.closest('.seg')).forEach(b => b.classList.toggle('on', b === segBtn));
    }
    if (!e.target.closest('.popover') && !e.target.closest('#bellBtn, #accountBtn, #settingsBtn, #streamerBtn, [data-menu]')) closePopover();
    if (e.target.matches('[data-close]')) { /* handled per modal */ }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closePopover(); closeModal(); }
  });

  window.addEventListener('hashchange', route);
  window.addEventListener('resize', () => closePopover());

  /* chat page specifics */
  document.addEventListener('click', e => {
    const th = e.target.closest('#chatThemeSeg button');
    if (th) {
      const seg = th.closest('.seg');
      $$('button', seg).forEach(b => b.classList.toggle('on', b === th));
      $('#chatPreview')?.classList.toggle('light', th.dataset.theme === 'light');
    }
    const copy = e.target.closest('#copyChat');
    if (copy) {
      const val = $('#copyChat').parentElement.querySelector('input').value;
      navigator.clipboard?.writeText(val).catch(() => {});
      copy.innerHTML = `<span class="ok">${icon('check', 18)}</span>`;
      toast('Ссылка скопирована');
      setTimeout(() => copy.innerHTML = icon('copy', 18), 1400);
    }
    const tab = e.target.closest('#chatTabs button[data-tab]');
    if (tab) {
      const card = tab.closest('.card');
      $$('[data-panel]', card).forEach(p => { p.hidden = p.dataset.panel !== tab.dataset.tab; });
    }
  });

  /* ---------------- boot ---------------- */
  renderApp();
  route();
  window.__sc = { toast, store };
})();
