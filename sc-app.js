/* Stream Overlay — SPA-панель: логика, роутинг, страницы, анимации */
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
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
    edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z"/><path d="m13.5 7.5 3 3"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="8" r=".8" fill="currentColor"/>',
  };
  const icon = (n, s = 20, cls = '') => `<svg class="${cls}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

  /* Иконки Tabler из разметки streamcontrol/index/index.html (папка index).
     Залитые (*-filled) рендерятся через fill, контурные — через stroke. */
  const TABLER = {
    'microphone-filled': '<path d="M19 9a1 1 0 0 1 1 1a8 8 0 0 1 -6.999 7.938l-.001 2.062h3a1 1 0 0 1 0 2h-8a1 1 0 0 1 0 -2h3v-2.062a8 8 0 0 1 -7 -7.938a1 1 0 1 1 2 0a6 6 0 0 0 12 0a1 1 0 0 1 1 -1m-7 -8a4 4 0 0 1 4 4v5a4 4 0 1 1 -8 0v-5a4 4 0 0 1 4 -4"/>',
    'volume': '<path d="M15 8a5 5 0 0 1 0 8 M17.7 5a9 9 0 0 1 0 14 M6 15h-2a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h2l3.5 -4.5a.8 .8 0 0 1 1.5 .5v14a.8 .8 0 0 1 -1.5 .5l-3.5 -4.5"/>',
    'pencil-filled': '<path d="M12.085 6.5l5.415 5.415l-8.793 8.792a1 1 0 0 1 -.707 .293h-4a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 .293 -.707zm5.406 -2.698a3.828 3.828 0 0 1 1.716 6.405l-.292 .293l-5.415 -5.415l.293 -.292a3.83 3.83 0 0 1 3.698 -.991"/>',
    'trash-filled': '<path d="M20 6a1 1 0 0 1 .117 1.993l-.117 .007h-.081l-.919 11a3 3 0 0 1 -2.824 2.995l-.176 .005h-8c-1.598 0 -2.904 -1.249 -2.992 -2.75l-.005 -.167l-.923 -11.083h-.08a1 1 0 0 1 -.117 -1.993l.117 -.007zm-10 4a1 1 0 0 0 -1 1v6a1 1 0 0 0 2 0v-6a1 1 0 0 0 -1 -1m4 0a1 1 0 0 0 -1 1v6a1 1 0 0 0 2 0v-6a1 1 0 0 0 -1 -1 M14 2a2 2 0 0 1 2 2a1 1 0 0 1 -1.993 .117l-.007 -.117h-4l-.007 .117a1 1 0 0 1 -1.993 -.117a2 2 0 0 1 1.85 -1.995l.15 -.005z"/>',
    'settings-filled': '<path d="M14.647 4.081a.724 .724 0 0 0 1.08 .448c2.439 -1.485 5.23 1.305 3.745 3.744a.724 .724 0 0 0 .447 1.08c2.775 .673 2.775 4.62 0 5.294a.724 .724 0 0 0 -.448 1.08c1.485 2.439 -1.305 5.23 -3.744 3.745a.724 .724 0 0 0 -1.08 .447c-.673 2.775 -4.62 2.775 -5.294 0a.724 .724 0 0 0 -1.08 -.448c-2.439 1.485 -5.23 -1.305 -3.745 -3.744a.724 .724 0 0 0 -.447 -1.08c-2.775 -.673 -2.775 -4.62 0 -5.294a.724 .724 0 0 0 .448 -1.08c-1.485 -2.439 1.305 -5.23 3.744 -3.745a.722 .722 0 0 0 1.08 -.447c.673 -2.775 4.62 -2.775 5.294 0zm-2.647 4.919a3 3 0 1 0 0 6a3 3 0 0 0 0 -6"/>',
    'plus-filled': '<path d="M12 4a1 1 0 0 1 1 1v6h6a1 1 0 0 1 0 2h-6v6a1 1 0 0 1 -2 0v-6h-6a1 1 0 0 1 0 -2h6v-6a1 1 0 0 1 1 -1"/>',
    'search-filled': '<path d="M14 3.072a8 8 0 0 1 2.32 11.834l5.387 5.387a1 1 0 0 1 -1.414 1.414l-5.388 -5.387a8 8 0 1 1 -.905 -13.249"/>',
    'selector': '<path d="M8 9l4 -4l4 4 M16 15l-4 4l-4 -4"/>',
    'check-filled': '<path d="M20.707 6.293a1 1 0 0 1 0 1.414l-10 10a1 1 0 0 1 -1.414 0l-5 -5a1 1 0 0 1 1.414 -1.414l4.293 4.293l9.293 -9.293a1 1 0 0 1 1.414 0"/>',
    'info-circle-filled': '<path d="M12 2c5.523 0 10 4.477 10 10a10 10 0 0 1 -19.995 .324l-.005 -.324l.004 -.28c.148 -5.393 4.566 -9.72 9.996 -9.72zm0 9h-1l-.117 .007a1 1 0 0 0 0 1.986l.117 .007v3l.007 .117a1 1 0 0 0 .876 .876l.117 .007h1l.117 -.007a1 1 0 0 0 .876 -.876l.007 -.117l-.007 -.117a1 1 0 0 0 -.764 -.857l-.112 -.02l-.117 -.006v-3l-.007 -.117a1 1 0 0 0 -.876 -.876l-.117 -.007zm.01 -3l-.127 .007a1 1 0 0 0 0 1.986l.117 .007l.127 -.007a1 1 0 0 0 0 -1.986l-.117 -.007z"/>',
    'shield-check-filled': '<path d="M11.998 2l.118 .007l.059 .008l.061 .013l.111 .034a.993 .993 0 0 1 .217 .112l.104 .082l.255 .218a11 11 0 0 0 7.189 2.537l.342 -.01a1 1 0 0 1 1.005 .717a13 13 0 0 1 -9.208 16.25a1 1 0 0 1 -.502 0a13 13 0 0 1 -9.209 -16.25a1 1 0 0 1 1.005 -.717a11 11 0 0 0 7.531 -2.527l.263 -.225l.096 -.075a.993 .993 0 0 1 .217 -.112l.112 -.034a.97 .97 0 0 1 .119 -.021l.115 -.007zm3.71 7.293a1 1 0 0 0 -1.415 0l-3.293 3.292l-1.293 -1.292l-.094 -.083a1 1 0 0 0 -1.32 1.497l2 2l.094 .083a1 1 0 0 0 1.32 -.083l4 -4l.083 -.094a1 1 0 0 0 -.083 -1.32z"/>',
    'user-x': '<path d="M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0 M6 21v-2a4 4 0 0 1 4 -4h3.5 M22 22l-5 -5 M17 22l5 -5"/>',
    'forbid-2-filled': '<path d="M17 3.34a10 10 0 1 1 -14.995 8.984l-.005 -.324l.005 -.324a10 10 0 0 1 14.995 -8.336zm-1.293 4.953a1 1 0 0 0 -1.414 0l-6 6l-.083 .094a1 1 0 0 0 1.497 1.32l6 -6l.083 -.094a1 1 0 0 0 -.083 -1.32z"/>',
    'language': '<path d="M9 6.371c0 4.418 -2.239 6.629 -5 6.629 M4 6.371h7 M5 9c0 2.144 2.252 3.908 6 4 M12 20l4 -9l4 9 M19.1 18h-6.2 M6.694 3l.793 .582"/>',
    'arrow-right': '<path d="M5 12l14 0 M13 18l6 -6 M13 6l6 6"/>',
    'chevrons-left': '<path d="M11 7l-5 5l5 5 M17 7l-5 5l5 5"/>',
    'chevron-left': '<path d="M15 6l-6 6l6 6"/>',
    'chevron-right-filled': '<path d="M9.707 5.293l6 6a1 1 0 0 1 0 1.414l-6 6a1 1 0 1 1 -1.414 -1.414l5.293 -5.293l-5.293 -5.293a1 1 0 0 1 1.414 -1.414"/>',
    'chevrons-right': '<path d="M7 7l5 5l-5 5 M13 7l5 5l-5 5"/>',
  };
  const iconT = (n, s = 20, cls = '') => {
    const filled = /-filled$/.test(n);
    return `<svg class="${cls}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" stroke="${filled ? 'none' : 'currentColor'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TABLER[n] || ''}</svg>`;
  };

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
      { path: '/studio', label: 'Оверлеи', icon: 'grid' },
      { path: '/donations', label: 'Донаты', icon: 'dollar' },
      { path: '/statistics', label: 'Статистика', icon: 'image' },
    ]},
    /* Команды встроенной студии (studio.html в iframe) — как группа «Сцена» в новом app.html */
    { id: 'scene', label: 'Сцена', items: [
      { studio: 'ws', label: 'Стримеры', icon: 'monitor' },
      { studio: 'layers', label: 'Сцены и слои', icon: 'layersFill' },
      { studio: 'link', label: 'Ссылка для OBS', icon: 'link' },
      { studio: 'fit', label: 'Вид', icon: 'compass' },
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
          ${g.items.map(i => i.studio
            ? `<button class="nav-link nav-cmd" type="button" data-studio-cmd="${i.studio}">${icon(i.icon)}<span>${i.label}</span></button>`
            : `<a class="nav-link" href="#${i.path}" data-path="${i.path}">${icon(i.icon)}<span>${i.label}</span></a>`).join('')}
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
    ['Оверлеи', 'grid', '/studio'],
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
          <div class="card bento tariff">
            <span class="chip solid t-chip">Тариф ${store.tariff}</span>
            <h2 class="t-title">Вам доступен весь базовый функционал</h2>
            <button class="btn brand lg" data-toast="Переход к тарифам — демо-режим">${icon('zap', 18)}<span>Повысить тариф</span></button>
          </div>
          <div class="card bento streamer-card">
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
          <div class="card bento pad panel-min">
            <div class="card-h"><span class="card-t">${icon('zap', 18)} Быстрые действия</span><span class="card-actions"><button class="icon-plain" data-menu="quick">${icon('more')}</button></span></div>
            <div class="quick-grid">
              ${quickActions.map(([label, ic, path]) => `<a class="quick" href="#${path}">${icon(ic)}<span>${label}</span></a>`).join('')}
            </div>
          </div>
          <div class="card bento pad panel-min">
            <div class="card-h"><span class="card-t">${icon('radar', 18)} Каналы</span><span class="card-actions"><button class="icon-plain" data-menu="channels">${icon('more')}</button></span></div>
            <div class="empty" style="margin:auto">
              <span class="e-ico">${icon('radar', 22)}</span>
              <div class="e-t">Каналов пока нет</div>
              <div class="e-d">Добавьте платформу в настройках стримера.</div>
            </div>
          </div>
        </div>

        <div class="dash-grid mt-12">
          <div class="card bento pad">
            <div class="card-h">
              <span class="card-t">${icon('chart', 18)} Статистика</span>
              <span class="card-actions"><a class="chip solid" href="#/statistics">Подробнее ${icon('external', 12)}</a><button class="icon-plain" data-menu="stats">${icon('more')}</button></span>
            </div>
            <div class="stat-bars" id="dashBars"></div>
            <div class="stat-row"><span>Последние 14 дней</span><span>0 зрителей</span></div>
          </div>
          <div class="card bento pad">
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
                <input class="sc-input" id="chat-widget-link" readonly value="https://widgets.streamoverlay.io/chat/overllayplus" spellcheck="false" style="flex:1;min-width:0">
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
      title: '',
      html: voiceLibraryHtml(),
      after: bindVoiceLibrary,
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
              <div class="muted-line">Доступно на вашем тарифе</div>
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
              <h4>Stream Overlay</h4>
              <div class="pl-row"><span class="dot-live" style="background:#df3939"></span><span style="color:var(--muted)">Канал:</span><span style="color:#fff">nightowl</span></div>
              <div class="pl-row small" style="color:var(--dim)">Оверлей:</div>
              <div class="pl-row"><div class="kv">${icon('image', 14)} <span>Just Chatting</span></div></div>
              <div class="pl-row"><span class="dot-live"></span><span style="color:#fff">Превью: в эфире</span></div>
              <div class="pl-row"><span class="dot-live"></span><span style="color:#fff">Ninja: в эфире</span></div>
              <div class="pl-row"><div class="kv">ninja.streamoverlay.io/v/7f3a… <span class="right">${icon('copy', 14)}</span></div></div>
              <div class="pl-row small" style="color:var(--dim);margin:10px 0 6px">Сетевая камера</div>
              <button class="btn brand block" style="height:38px">${icon('camera', 16)}<span>Включить сетевую камеру</span></button>
            </div>
            <div class="plugin-foot"><span>Stream Overlay</span><span class="dot-live"></span><span>1080p60</span></div>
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

  /* ---------------- voice library (/widgets/tts) ---------------- */
  const VL_PAGE_SIZE = 15;
  const VL_STORAGE_KEY = 'sc-voice-library-v1';
  const VL_CACHE_KEY = 'sc-voice-library-catalog-v3';
  const VL_API_URL = 'https://ntts.fdev.team/api/v1/tts/speakers';

  const VOICE_CATS = [
    { id: 'all', label: 'Все' },
    { id: 'streamers', label: 'Стримеры' },
    { id: 'bloggers', label: 'Блогеры' },
    { id: 'people', label: 'Популярные люди' },
    { id: 'games', label: 'Игровые персонажи' },
    { id: 'neural', label: 'Нейросети' },
  ];

  /* Глобальные замены слов из разметки streamcontrol/index (data-section="wordMappings"). */
  const VL_GLOBAL_WORD_MAPPINGS = [
    ['42', 'сорак ДВА'],
    ['67', 'сыкс севен'],
    ['7tv', 'севен тиви'],
    ['brff', 'БЭ ЭР эфэф'],
    ['bttv', 'Бэ тэтэ вэ'],
    ['ffz', 'фэфэзэ'],
    ['rr', 'дабл-ар'],
    ['ue.bot', 'уебо́т'],
    ['vk', 'вкантакте'],
    ['yep', 'йоп'],
    ['брфф', 'БЭ ЭР эфэф'],
    ['вк', 'вкантакте'],
    ['рр', 'дабл-ар'],
    ['тг', 'тэгэЭ'],
  ];

  /* Снимок ответа /api/v1/tts/speakers: [name, description, source, gender, voice_type, speaker].
     Используется до ответа API и как офлайн-фолбэк; при загрузке список обновляется из API. */
  const VL_API_SNAPSHOT = [["Папич","Голос популярного стримера Папича","Media","male","human","papich"],["Бэбэй","Голос популярного стримера Бэбэя","Media","male","human","bebey"],["Дмитрий Пучков","","Media","male","human","puchkow"],["Мориарти","","Media","male","human","moriarti"],["Шарлотта","Голос виртуального ютубера Charlotte Ch","Media","female","human","charlotte"],["Планя","Голос виртуального ютубера Planya Ch","Media","female","human","planya"],["Мана","Голос виртуального ютубера Mana Renewal","Media","female","human","mana"],["Амина","Голос виртуального ютубера St. Amina Renewal","Media","female","human","amina"],["Джо Байден","Голос американского президента Джо Байдена","Media","male","human","biden"],["Барак Обама","Голос американского президента Барака Обамы","Media","male","human","obama"],["Дональд Трамп","Голос американского президента Дональда Трампа","Media","male","human","trump"],["Добакин","Голос начинающего диктора Добакина","Media","male","human","dbkn2"],["Хреноид","Голос начинающего диктора Хреноида","Media","male","human","xrenoid"],["PlayBoyzTV","Голос канала PlayBoyzTV","Media","male","human","playboyztv"],["Уоллес Брин","Голос персонажа Уоллес Брин из игры Half-Life 2","Half-Life 2","male","human","briman"],["Отец Григорий","Голос персонажа Отец Григорий из игры Half-Life 2","Half-Life 2","male","human","father_grigori"],["Доктор Кляйнер","Голос персонажа Доктор Кляйнер из игры Half-Life 2","Half-Life 2","male","human","kleiner"],["Джудит Моссман","Голос персонажа Джудит Моссман из игры Half-Life 2","Half-Life 2","female","human","mossman"],["Илай Вэнс","Голос персонажа Илай Вэнс из игры Half-Life 2","Half-Life 2","male","human","vance"],["Аликс Вэнс","Голос персонажа Аликс Вэнс из игры Half-Life 2","Half-Life 2","female","human","alyx"],["G-Man","Голос персонажа G-Man из игры Half-Life 2","Half-Life 2","male","human","gman"],["Барни Калхун","Голос персонажа Барни Калхун из игры Half-Life 2","Half-Life 2","male","human","barni"],["Неко-Арк","Голос персонажа Неко-Арк из Fate","Fate","female","human","neco"],["Неко-Арк 2","Голос персонажа Неко-Арк из Fate","Fate","female","human","neco_arc_2"],["Злая Неко-Арк","Злой голос персонажа Неко-Арк из Fate","Fate","female","human","angry_neco_arc"],["Житель","Голос персонажа Житель из игры Minecraft","Minecraft","male","human","villager"],["Сквидвард","Голос персонажа Сквидвард из мультфильма Губка Боб","Sponge Bob","male","human","squidward"],["SentryBot","Голос персонажа SentryBot из Fallout 3","Fallout 3","male","silicon","sentrybot"],["Мойра Браун","Голос персонажа Мойра Браун из Fallout 3","Fallout 3","female","human","moira_brown"],["Робер МакКриди","Голос персонажа Робер МакКриди из Fallout 3","Fallout 3","male","human","robert_maccready"],["Тридогнайт","Голос персонажа Тридогнайт из Fallout 3","Fallout 3","male","human","threedog"],["Тридогнайт Радио","Голос персонажа Тридогнайт версия по радио из Fallout 3","Fallout 3","male","human","threedog_radio"],["Мистер Помощник","Голос персонажа Мистер Помощник из Fallout 3","Fallout 3","male","silicon","mister_handy_fl3"],["Мистер Храбрец","Голос персонажа Мистер Храбрец из Fallout 3","Fallout 3","male","silicon","mister_gutsy_fl3"],["Джерико","Голос персонажа Джерико из Fallout 3","Fallout 3","male","human","jericho_fl3"],["Старейшина Лайонс","Голос персонажа Старейшина Лайонс из Fallout 3","Fallout 3","male","human","elder_lyons_fl3"],["Сара Лайонс","Голос персонажа Сара Лайонс из Fallout 3","Fallout 3","female","human","sarah_lyons_fl3"],["Колин Мориарти","Голос персонажа Колин Мориарти из Fallout 3","Fallout 3","male","human","colin_moriarty_fl3"],["Джон Генри Эдем","Голос персонажа Джон Генри Эдем из Fallout 3","Fallout 3","male","human","john_henry_eden_fl3"],["Супер-Мутант","Голос персонажа Супер-Мутант из Fallout 3","Fallout 3","male","human","super_mutant_fl3"],["Полина Морозова","Голос персонажа Полина Морозова из игры Tiny Bunny","Tiny Bunny","female","human","polina"],["Рома Пятифанов","Голос персонажа Рома Пятифанов из игры Tiny Bunny","Tiny Bunny","male","human","romka"],["Борис Петров","Голос персонажа Борис Петров из игры Tiny Bunny","Tiny Bunny","male","human","boris_petrov_father_tb"],["Карина Петрова","Голос персонажа Карина Петрова из игры Tiny Bunny","Tiny Bunny","female","human","karina_petrova_tb"],["Катя Смирнова","Голос персонажа Катя Смирнова из игры Tiny Bunny","Tiny Bunny","female","human","kate_smirnova_tb"],["Семён Бабурин","Голос персонажа Семён Бабурин из игры Tiny Bunny","Tiny Bunny","male","human","semen_baburin_tb"],["Лейтенант Тихонов","Голос персонажа Лейтенант Тихонов из игры Tiny Bunny","Tiny Bunny","male","human","tihonov_tb"],["Цицерон","Голос персонажа Цицерон из игры TES 5 Skyrim","TES 5 Skyrim","male","human","cicero"],["Шеогорат","Голос персонажа Шеогорат из игры TES 5 Skyrim","TES 5 Skyrim","male","human","sheogorath"],["Кодлак Белая Грива","Голос персонажа Кодлак Белая Грива из игры TES 5 Skyrim","TES 5 Skyrim","male","human","kodlakwhitemane"],["Каджит","Голос персонажа Каджит из игры TES 5 Skyrim","TES 5 Skyrim","male","human","khajiit"],["Эленвен","Голос персонажа Эленвен из игры TES 5 Skyrim","TES 5 Skyrim","female","human","elenwen"],["Тит Мид II","Голос персонажа Тит Мид II из игры TES 5 Skyrim","TES 5 Skyrim","male","human","emperor"],["Стражник","Голос Стражников из игры TES 5 Skyrim","TES 5 Skyrim","male","human","guard"],["Ворожея","Голос Ворожей из игры TES 5 Skyrim","TES 5 Skyrim","male","human","hagraven"],["Хермеус Мора","Голос персонажа Хермеус Мора из игры TES 5 Skyrim","TES 5 Skyrim","male","human","hermaeus_mora"],["Норд","Голос Нордов из игры TES 5 Skyrim","TES 5 Skyrim","male","human","nord"],["Ульфрик Буревестник","Голос персонажа Ульфрик Буревестник из игры TES 5 Skyrim","TES 5 Skyrim","male","human","ulfric"],["Астрид","Голос персонажа Астрид из игры TES 5 Skyrim","TES 5 Skyrim","female","human","astrid"],["Мавен Чёрный Вереск","Голос персонажа Мавен Чёрный Вереск из игры TES 5 Skyrim","TES 5 Skyrim","female","human","maven"],["Назир","Голос персонажа Назир из игры TES 5 Skyrim","TES 5 Skyrim","male","human","nazir"],["Женщина командир","Голос женских персонажей командиров из игры TES 5 Skyrim","TES 5 Skyrim","female","human","female_commander"],["Лорд Харкон","Голос персонажа Лорд Харкон из игры TES 5 Skyrim","TES 5 Skyrim","male","human","lord_harkon"],["Серана","Голос персонажа Серана из игры TES 5 Skyrim","TES 5 Skyrim","female","human","serana"],["GLaDOS","Голос персонажа GLaDOS из игры Portal 2","Portal 2","female","silicon","glados"],["Модуль Приключений","Голос персонажа Модуль Приключений из игры Portal 2","Portal 2","male","silicon","adventure_core"],["Модуль Фактов","Голос персонажа Модуль Фактов из игры Portal 2","Portal 2","male","silicon","fact_core"],["Модуль Космоса","Голос персонажа Модуль Космоса из игры Portal 2","Portal 2","male","silicon","space_core"],["Турель","Голос персонажа Турель из игры Portal 2","Portal 2","female","silicon","turret_floor"],["Геральт из Ривии","Голос персонажа Геральт из Ривии из игры The Witcher 3","The Witcher 3","male","human","geralt"],["Цирилла","Голос персонажа Цирилла из игры The Witcher 3","The Witcher 3","female","human","cirilla"],["Керис ан Крайт","Голос персонажа Керис ан Крайт из игры The Witcher 3","The Witcher 3","female","human","cerys"],["Ламберт","Голос персонажа Ламберт из игры The Witcher 3","The Witcher 3","male","human","lambert"],["Трисс","Голос персонажа Трисс из игры The Witcher 3","The Witcher 3","female","human","triss"],["Ковир Ноблеман","Голос персонажа Ковир Ноблеман из игры The Witcher 3","The Witcher 3","male","human","kovir_nobleman"],["Золтан Хивай","Голос персонажа Золтан Хивай из игры The Witcher 3","The Witcher 3","male","human","zoltan_chivay"],["Весемир","Голос персонажа Весемир из игры The Witcher 3","The Witcher 3","male","human","vesemir"],["Гильом де Лонфаль","Голос персонажа Гильом де Лонфаль из игры The Witcher 3","The Witcher 3","male","human","guillaume_de_launfal"],["Филиппа Эйльхарт","Голос персонажа Филиппа Эйльхарт из игры The Witcher 3","The Witcher 3","female","human","philippa_eilhart"],["Эвальд Борсоди","Голос персонажа Эвальд Борсоди из игры The Witcher 3","The Witcher 3","male","human","ewald_borsodi"],["Лютик","Голос персонажа Лютик из игры The Witcher 3","The Witcher 3","male","human","dandelion"],["Шани","Голос персонажа Шани из игры The Witcher 3","The Witcher 3","female","human","shani"],["Азир","Голос персонажа Азир из игры League of Legends","League of Legends","male","human","azir"],["Экко","Голос персонажа Экко из игры League of Legends","League of Legends","male","human","ekko"],["Твич","Голос персонажа Твич из игры League of Legends","League of Legends","male","human","twitch"],["Зиггс","Голос персонажа Зиггс из игры League of Legends","League of Legends","male","human","ziggs"],["Кэйтлин","Голос персонажа Кэйтлин из игры League of Legends","League of Legends","female","human","caitlyn"],["Артас Менетил","Голос персонажа Артас Менетил из игры Warcraft 3","Warcraft 3","male","human","arthas"],["Иллидан Ярость Бури","Голос персонажа Иллидан Ярость Бури из игры Warcraft 3","Warcraft 3","male","human","illidan"],["Рексар","Голос персонажа Рексар из игры Warcraft 3","Warcraft 3","male","human","rexxar"],["Вол'джин","Голос персонажа Вол'джин из игры Warcraft 3","Warcraft 3","male","human","voljin"],["Бандит","Голос персонажа Бандита из игры S.T.A.L.K.E.R.","S.T.A.L.K.E.R.","male","human","bandit"],["Лесник","Голос персонажа Лесник из игры S.T.A.L.K.E.R.","S.T.A.L.K.E.R.","male","human","forester"],["Сидорович","Голос персонажа Сидорович из игры S.T.A.L.K.E.R.","S.T.A.L.K.E.R.","male","human","sidorovich"],["Стрелок","Голос персонажа Стрелок из игры S.T.A.L.K.E.R.","S.T.A.L.K.E.R.","male","human","strelok"],["Трэйсер","Голос персонажа Трэйсер из игры Overwatch","Overwatch","female","human","tracer"],["Солдат","Голос персонажа Солдат из Team Fortress 2 из английской озвучки","Team Fortress 2","male","human","soldier"],["Инженер","Голос персонажа Инженер из игры Team Fortress 2","Team Fortress 2","male","human","engineer"],["Хэви","Голос персонажа Хэви из игры Team Fortress 2","Team Fortress 2","male","human","heavy"],["Медик","Голос персонажа Медик из игры Team Fortress 2","Team Fortress 2","male","human","medic"],["Подрывник","Голос персонажа Подрывник из игры Team Fortress 2","Team Fortress 2","male","human","demoman"],["Снайпер","Голос персонажа Снайпер из игры Team Fortress 2","Team Fortress 2","male","human","sniper"],["Шпион","Голос персонажа Шпион из игры Team Fortress 2","Team Fortress 2","male","human","spy"],["Каратель","Голос персонажа Каратель из игры The Punisher","The Punisher","male","human","punisher"],["Джонни Сильверхенд","Голос персонажа Джонни Сильверхенд из игры Cyberpunk 2077","Cyberpunk 2077","male","human","johnny"],["Панам Палмер","Голос персонажа Панам Палмер из игры Cyberpunk 2077","Cyberpunk 2077","female","human","panam"],["Ви","Голос персонажа Ви из игры Cyberpunk 2077","Cyberpunk 2077","female","human","v_female"],["Джуди Альварес","Голос персонажа Джуди Альварес из игры Cyberpunk 2077","Cyberpunk 2077","female","human","judy"],["Митч Андерсон","Голос персонажа Митч Андерсон из игры Cyberpunk 2077","Cyberpunk 2077","male","human","mitch"],["Скиппи","Голос персонажа Скиппи из игры Cyberpunk 2077","Cyberpunk 2077","male","silicon","skippy"],["Джеки Уэллс","Голос персонажа Джеки Уэллс из игры Cyberpunk 2077","Cyberpunk 2077","male","human","jackie"],["Майко Маэда","Голос персонажа Майко Маэда из игры Cyberpunk 2077","Cyberpunk 2077","female","human","maiko"],["Брендан","Голос персонажа Брендан из игры Cyberpunk 2077","Cyberpunk 2077","male","silicon","brendan"],["Нэнси Хартли","Голос персонажа Нэнси Хартли из игры Cyberpunk 2077","Cyberpunk 2077","female","human","nancy_hartley"],["Освальд Форрест","Голос персонажа Освальд Форрест из игры Cyberpunk 2077","Cyberpunk 2077","male","human","oswald_forrest"],["Стив Санчес","Голос персонажа Стив Санчес из игры Cyberpunk 2077","Cyberpunk 2077","male","human","steve"],["Сержант Дорнан","Голос персонажа Сержант Дорнан из игры Fallout 2","Fallout 2","male","human","dornan"],["Офицер Анклава","Голос персонажа Офицер Анклава из игры Fallout 2","Fallout 2","male","human","officer_enclave"],["Дик Ричардсон","Голос персонажа Ричард «Дик» Ричардсон из игры Fallout 2","Fallout 2","male","human","richardson"],["Бутч Харрис","Голос персонажа Бутч Харрис из игры Fallout 2","Fallout 2","male","human","butch"],["Маркус","Голос персонажа Маркус из игры Fallout 2","Fallout 2","male","human","marcus"],["Сулик","Голос персонажа Сулик из игры Fallout 2","Fallout 2","male","human","sulik"],["Майрон","Голос персонажа Майрон из игры Fallout 2","Fallout 2","male","human","myron"],["Добрая Талия","Голос персонажа Добрая Талия из игры Dungeons 3","Dungeons 3","female","human","good_thalya"],["Злая Талия","Голос персонажа Злая Талия из игры Dungeons 3","Dungeons 3","female","human","evil_thalya"],["Рассказчик","Голос персонажа Рассказчик из игры Dungeons 3","Dungeons 3","male","human","narrator_d3"],["Чувак","Голос персонажа Чувак из игры Postal 2","Postal 2","male","human","dude"],["Андуин Ринн","Голос персонажа Андуин Ринн из игры Hearthstone","Hearthstone","male","human","anduin"],["Бру'кан","Голос персонажа Бру'кан из игры Hearthstone","Hearthstone","male","human","brukan"],["Гаррош Адский Крик","Голос персонажа Гаррош Адский Крик из игры Hearthstone","Hearthstone","male","human","garrosh"],["Джайна Праудмур","Голос персонажа Джайна Праудмур из игры Hearthstone","Hearthstone","female","human","jaina"],["Утер Светоносный","Голос персонажа Утер Светоносный из игры Hearthstone","Hearthstone","male","human","uther_hs"],["Адъютант","Голос персонажа Адъютант из игры StarCraft 2","StarCraft 2","female","silicon","adjutant"],["Ариэль Хэнсон","Голос персонажа Ариэль Хэнсон из игры StarCraft 2","StarCraft 2","female","human","hanson"],["Бралик","Голос персонажа Бралик из игры StarCraft 2","StarCraft 2","male","human","bralik"],["Мэтт Хорнер","Голос персонажа Мэтт Хорнер из игры StarCraft 2","StarCraft 2","male","human","horner"],["Габриэль Тош","Голос персонажа Габриэль Тош из игры StarCraft 2","StarCraft 2","male","human","tosh"],["Тайкус Финдли","Голос персонажа Тайкус Финдли из игры StarCraft 2","StarCraft 2","male","human","tychus"],["Амит Таккар","Голос персонажа Амит Таккар из игры Hogwarts Legacy","Hogwarts Legacy","male","human","amitkakkar"],["Элеазар Фиг","Голос персонажа Элеазар Фиг из игры Hogwarts Legacy","Hogwarts Legacy","male","human","eleazarfig"],["Эрни Ларк","Голос персонажа Эрни Ларк из игры Hogwarts Legacy","Hogwarts Legacy","male","human","ernielark"],["Игнатия Уайлдсмит","Голос персонажа Игнатия Уайлдсмит из игры Hogwarts Legacy","Hogwarts Legacy","female","human","ignatiaflootravel"],["Лодгок","Голос персонажа Лодгок из игры Hogwarts Legacy","Hogwarts Legacy","male","human","lodgok"],["Финеас Найджелус Блэк","Голос персонажа Финеас Найджелус Блэк из игры Hogwarts Legacy","Hogwarts Legacy","male","human","phineasblack"],["Ранрок","Голос персонажа Ранрок из игры Hogwarts Legacy","Hogwarts Legacy","male","human","ranrak"],["Виктор Руквуд","Голос персонажа Виктор Руквуд из игры Hogwarts Legacy","Hogwarts Legacy","male","human","victorrookwood"],["Зенобия Ноук","Голос персонажа Зенобия Ноук из игры Hogwarts Legacy","Hogwarts Legacy","female","human","zenobianoke"],["Глэдвин Мун","Голос персонажа Глэдвин Мун из игры Hogwarts Legacy","Hogwarts Legacy","male","human","gladwinmoon"],["Матильда Уизли","Голос персонажа Матильда Уизли из игры Hogwarts Legacy","Hogwarts Legacy","female","human","matildaweasley"],["Натсай Онай","Голос персонажа Натсай Онай из игры Hogwarts Legacy","Hogwarts Legacy","female","human","natsaionai"],["Оминис Мракс","Голос персонажа Оминис Мракс из игры Hogwarts Legacy","Hogwarts Legacy","male","human","ominisgaunt"],["Поппи Добринг","Голос персонажа Поппи Добринг из игры Hogwarts Legacy","Hogwarts Legacy","female","human","poppysweeting"],["Гоблин В","Голос персонажа Гоблин В из игры Hogwarts Legacy","Hogwarts Legacy","male","human","generic_goblin_c"],["Дина Гекат","Голос персонажа Дина Гекат из игры Hogwarts Legacy","Hogwarts Legacy","female","human","dinah_hecat"],["Эзоп Шарп","Голос персонажа Эзоп Шарп из игры Hogwarts Legacy","Hogwarts Legacy","male","human","aesop_sharp"],["Абрахам Ронен","Голос персонажа Абрахам Ронен из игры Hogwarts Legacy","Hogwarts Legacy","male","human","abraham_ronen"],["Саманта Дейл","Голос персонажа Саманта Дейл из игры Hogwarts Legacy","Hogwarts Legacy","female","human","samantha_dale"],["Сирона Райан","Голос персонажа Сирона Райан из игры Hogwarts Legacy","Hogwarts Legacy","female","human","sirona_ryan"],["Софрония Франклин","Голос персонажа Софрония Франклин из игры Hogwarts Legacy","Hogwarts Legacy","female","human","sophronia_franklin"],["Эверетт Клоптон","Голос персонажа Эверетт Клоптон из игры Hogwarts Legacy","Hogwarts Legacy","male","human","everett_clopton"],["Гоблин Б","Голос персонажа Гоблин Б из игры Hogwarts Legacy","Hogwarts Legacy","male","human","generic_goblin_b"],["Домовой эльф из святилища","Голос персонажа Домовой эльф из святилища из игры Hogwarts Legacy","Hogwarts Legacy","male","human","sanctuary_house_elf"],["Abaddon","Голос персонажа Abaddon из игры Dota 2","Dota 2","male","human","abaddon_dota_2"],["Achemist","Голос персонажа Achemist из игры Dota 2","Dota 2","male","human","alchemist_dota_2"],["Anti-Mage","Голос персонажа Anti-Mage из игры Dota 2","Dota 2","male","human","anti-mage_dota_2"],["Arc Warden","Голос персонажа Arc Warden из игры Dota 2","Dota 2","male","human","arc_warden_dota_2"],["Batrider","Голос персонажа Batrider из игры Dota 2","Dota 2","male","human","batrider_dota_2"],["Bloodseeker","Голос персонажа Bloodseeker из игры Dota 2","Dota 2","male","human","bloodseeker_dota_2"],["Bounty Hunter","Голос персонажа Bounty Hunter из игры Dota 2","Dota 2","male","human","bounty_hunter_dota_2"],["Bristleback","Голос персонажа Bristleback из игры Dota 2","Dota 2","male","human","bristleback_dota_2"],["Broodmother","Голос персонажа Broodmother из игры Dota 2","Dota 2","female","human","broodmother_dota_2"],["Centaur Warrunner","Голос персонажа Centaur Warrunner из игры Dota 2","Dota 2","male","human","centaur_warrunner_dota_2"],["Clinkz","Голос персонажа Clinkz из игры Dota 2","Dota 2","male","human","clinkz_dota_2"],["Clockwerk","Голос персонажа Clockwerk из игры Dota 2","Dota 2","male","human","clockwerk_dota_2"],["Crystal Maiden","Голос персонажа Crystal Maiden из игры Dota 2","Dota 2","female","human","crystal_maiden_dota_2"],["Dazzle","Голос персонажа Dazzle из игры Dota 2","Dota 2","male","human","dazzle_dota_2"],["Disruptor","Голос персонажа Disruptor из игры Dota 2","Dota 2","male","human","disruptor_dota_2"],["Doom","Голос персонажа Doom из игры Dota 2","Dota 2","male","human","doom_dota_2"],["Dragon Knight","Голос персонажа Dragon Knight из игры Dota 2","Dota 2","male","human","dragon_knight_dota_2"],["Dragon Knight Dragon","Голос персонажа Dragon Knight Dragon из игры Dota 2","Dota 2","male","human","dragon_knight_dragon_dota_2"],["Drow Ranger","Голос персонажа Drow Ranger из игры Dota 2","Dota 2","female","human","drow_ranger_dota_2"],["Earthshaker","Голос персонажа Earthshaker из игры Dota 2","Dota 2","male","human","earthshaker_dota_2"],["Ember Spirit","Голос персонажа Ember Spirit из игры Dota 2","Dota 2","male","human","ember_spirit_dota_2"],["Enigma","Голос персонажа Enigma из игры Dota 2","Dota 2","male","human","enigma_dota_2"],["Gyrocopter","Голос персонажа Gyrocopter из игры Dota 2","Dota 2","male","human","gyrocopter_dota_2"],["Huskar","Голос персонажа Huskar из игры Dota 2","Dota 2","male","human","huskar_dota_2"],["Invoker","Голос персонажа Invoker из игры Dota 2","Dota 2","male","human","invoker_dota_2"],["Juggernaut","Голос персонажа Juggernaut из игры Dota 2","Dota 2","male","human","juggernaut_dota_2"],["Keeper Of The Light","Голос персонажа Keeper Of The Light из игры Dota 2","Dota 2","male","human","keeper_of_the_light_dota_2"],["Kunkka","Голос персонажа Kunkka из игры Dota 2","Dota 2","male","human","kunkka_dota_2"],["Legion Commander Demon","Голос персонажа Legion Commander Demon из игры Dota 2","Dota 2","female","human","legion_commander_demon_dota_2"],["Legion Commander","Голос персонажа Legion Commander из игры Dota 2","Dota 2","female","human","legion_commander_dota_2"],["Lich","Голос персонажа Lich из игры Dota 2","Dota 2","male","human","lich_dota_2"],["Lina","Голос персонажа Lina из игры Dota 2","Dota 2","female","human","lina_dota_2"],["Luna","Голос персонажа Luna из игры Dota 2","Dota 2","female","human","luna_dota_2"],["Lycan","Голос персонажа Lycan из игры Dota 2","Dota 2","male","human","lycan_dota_2"],["Lycan Wolf","Голос персонажа Lycan Wolf из игры Dota 2","Dota 2","male","human","lycan_wolf_dota_2"],["Meepo","Голос персонажа Meepo из игры Dota 2","Dota 2","male","human","meepo_dota_2"],["Mirana","Голос персонажа Mirana из игры Dota 2","Dota 2","female","human","mirana_dota_2"],["Monkey King Crown","Голос персонажа Monkey King Crown из игры Dota 2","Dota 2","male","human","monkey_king_crown_dota_2"],["Monkey King","Голос персонажа Monkey King из игры Dota 2","Dota 2","male","human","monkey_king_dota_2"],["Necrophos","Голос персонажа Necrophos из игры Dota 2","Dota 2","male","human","necrophos_dota_2"],["Nyx Assassin","Голос персонажа Nyx Assassin из игры Dota 2","Dota 2","male","human","nyx_assassin_dota_2"],["Omniknight","Голос персонажа Omniknight из игры Dota 2","Dota 2","male","human","omniknight_dota_2"],["Outworld Destroyer","Голос персонажа Outworld Destroyer из игры Dota 2","Dota 2","male","human","outworld_destroyer_dota_2"],["Phantom Assassin Arcana","Голос персонажа Phantom Assassin Arcana из игры Dota 2","Dota 2","female","human","phantom_assassin_arcana_dota_2"],["Phantom Assassin","Голос персонажа Phantom Assassin из игры Dota 2","Dota 2","female","human","phantom_assassin_dota_2"],["Phantom Lancer","Голос персонажа Phantom Lancer из игры Dota 2","Dota 2","male","human","phantom_lancer_dota_2"],["Pudge","Голос персонажа Pudge из игры Dota 2","Dota 2","male","human","pudge_dota_2"],["Queen Of Pain","Голос персонажа Queen Of Pain из игры Dota 2","Dota 2","female","human","queen_of_pain_dota_2"],["Razor","Голос персонажа Razor из игры Dota 2","Dota 2","male","human","razor_dota_2"],["Riki","Голос персонажа Riki из игры Dota 2","Dota 2","male","human","riki_dota_2"],["Rubick","Голос персонажа Rubick из игры Dota 2","Dota 2","male","human","rubick_dota_2"],["Sand King","Голос персонажа Sand King из игры Dota 2","Dota 2","male","human","sand_king_dota_2"],["Shadow Fiend","Голос персонажа Shadow Fiend из игры Dota 2","Dota 2","male","human","shadow_fiend_dota_2"],["Shadow Shaman","Голос персонажа Shadow Shaman из игры Dota 2","Dota 2","male","human","shadow_shaman_dota_2"],["Skywrath Mage","Голос персонажа Skywrath Mage из игры Dota 2","Dota 2","male","human","skywrath_mage_dota_2"],["Slardar","Голос персонажа Slardar из игры Dota 2","Dota 2","male","human","slardar_dota_2"],["Slark","Голос персонажа Slark из игры Dota 2","Dota 2","male","human","slark_dota_2"],["Spirit Breaker","Голос персонажа Spirit Breaker из игры Dota 2","Dota 2","male","human","spirit_breaker_dota_2"],["Storm Spirit","Голос персонажа Storm Spirit из игры Dota 2","Dota 2","male","human","storm_spirit_dota_2"],["Sven","Голос персонажа Sven из игры Dota 2","Dota 2","male","human","sven_dota_2"],["Templar Assassin","Голос персонажа Templar Assassin из игры Dota 2","Dota 2","female","human","templar_assassin_dota_2"],["Tidehunter","Голос персонажа Tidehunter из игры Dota 2","Dota 2","male","human","tidehunter_dota_2"],["Treant Protector","Голос персонажа Treant Protector из игры Dota 2","Dota 2","male","human","treant_protector_dota_2"],["Underlord","Голос персонажа Underlord из игры Dota 2","Dota 2","male","human","underlord_dota_2"],["Ursa","Голос персонажа Ursa из игры Dota 2","Dota 2","male","human","ursa_dota_2"],["Windranger","Голос персонажа Windranger из игры Dota 2","Dota 2","female","human","windranger_dota_2"],["Winter Wyvern","Голос персонажа Winter Wyvern из игры Dota 2","Dota 2","female","human","winter_wyvern_dota_2"],["Witch Doctor","Голос персонажа Witch Doctor из игры Dota 2","Dota 2","male","human","witch_doctor_dota_2"],["Wraith King","Голос персонажа Wraith King из игры Dota 2","Dota 2","male","human","wraith_king_dota_2"],["Zeus","Голос персонажа Zeus из игры Dota 2","Dota 2","male","human","zeus_dota_2"],["Мита","Голос персонажа Мита из игры MiSide","MiSide","female","human","mita"],["Сонная Мита","Голос персонажа Сонная Мита из игры MiSide","MiSide","female","human","mitadream"],["Мита Призрак","Голос персонажа Мита Призрак из игры MiSide","MiSide","female","human","mitaghost"],["Добрая Мита","Голос персонажа Добрая Мита из игры MiSide","MiSide","female","human","mitakind"],["Коротковолосая Мита","Голос персонажа Коротковолосая Мита из игры MiSide","MiSide","female","human","mitashorthairs"],["Культисты Хаоса","Голос юнита Культисты Хаоса из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","chaos_marines_cultists_dow"],["Космодесантники Хаоса","Голос юнита Космодесантники Хаоса из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","chaos_marines_dow"],["Лорд Хаоса","Голос юнита Лорд Хаоса из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","chaos_marines_lord_dow"],["Колдун Хаоса","Голос юнита Колдун Хаоса из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","chaos_marines_sorceror_dow"],["Архон Тёмных Эльдар","Голос юнита Архон Тёмных Эльдар из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","dark_eldar_archon_dow"],["Мандрагор Тёмных Эльдар","Голос юнита Мандрагор Тёмных Эльдар из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","dark_eldar_mandrake_dow"],["Воин Тёмных Эльдар","Голос юнита Воин Тёмных Эльдар из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","dark_eldar_warrior_dow"],["Ведьма Тёмных Эльдар","Голос юнита Ведьма Тёмных Эльдар из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","female","human","dark_eldar_wych_dow"],["Стражи Эльдар","Голос юнита Стражи Эльдар из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","female","human","eldar_dow"],["Провидец Эльдар","Голос юнита Провидец Эльдар из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","female","human","eldar_farseer_dow"],["Огненный Дракон Эльдар","Голос юнита Огненный Дракон Эльдар из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","female","human","eldar_fire_dragon_dow"],["Колдун Эльдар","Голос юнита Колдун Эльдар из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","female","human","eldar_warlock_dow"],["Ассасин Имперской Гвардии","Голос юнита Ассасин Имперской Гвардии из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","guard_assassin_dow"],["Капитан Имперской Гвардии","Голос юнита Капитан Имперской Гвардии из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","guard_captain_dow"],["Комиссар Имперской Гвардии","Голос юнита Комиссар Имперской Гвардии из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","guard_commissar_dow"],["Техножрец Имперской Гвардии","Голос юнита Техножрец Имперской Гвардии из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","guard_enginseer_dow"],["Сержант Имперской Гвардии","Голос юнита Сержант Имперской Гвардии из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","guard_guardsman_sergeant_dow"],["Команда тяжёлого оружия Имперской Гвардии","Голос юнита Команда тяжёлого оружия Имперской Гвардии из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","guard_heavy_weapons_platoon_dow"],["Касркин Имперской Гвардии","Голос юнита Касркин Имперской Гвардии из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","guard_karskin_dow"],["Огрин Имперской Гвардии","Голос юнита Огрин Имперской Гвардии из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","guard_ogryn_dow"],["Священник Имперской Гвардии","Голос юнита Священник Имперской Гвардии из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","guard_priest_dow"],["Псайкер Имперской Гвардии","Голос юнита Псайкер Имперской Гвардии из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","guard_psyker_dow"],["Бойзы Орков","Голос юнита Бойзы Орков из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","orks_dow"],["Флэш Гитз и Нобы Орков","Голос юнитов Флэш Гитз и Нобы Орков из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","orks_flashgitznobs_dow"],["Гретчины Орков","Голос юнита Гретчины Орков из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","orks_grots_dow"],["Варбосс Орков","Голос юнита Варбосс Орков из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","orks_warboss_dow"],["Сестры Битвы","Голос юнита Сестры Битвы из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","female","human","sisters_battle_sister_dow"],["Миссионер Сестёр Битвы","Голос юнита Миссионер Сестёр Битвы из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","sisters_missionary_dow"],["Космодесантники 2","Голос юнита Космодесантники 2 из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","space_marines_2_dow"],["Капеллан Космодесантников","Голос юнита Капеллан Космодесантников из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","space_marines_chaplain_dow"],["Космодесантники","Голос юнита Космодесантники из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","space_marines_dow"],["Командир Сил Космодесантников","Голос юнита Командир Сил Космодесантников из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","space_marines_force_commander_dow"],["Библиарий Космодесантников","Голос юнита Библиарий Космодесантников из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","space_marines_librarian_dow"],["Эфирный Тау","Голос юнита Эфирный Тау из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","tau_ethereal_dow"],["Крууты Тау","Голос юнита Крууты Тау из игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","tau_kroot_dow"],["Инструкторша DOW","Женский голос инструктора из туториала игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","female","human","tutorial_f_dow"],["Инструктор DOW","Мужской голос из туториала игры Warhammer 40,000: Dawn of War","Warhammer 40,000: Dawn of War","male","human","tutorial_m_dow"],["Кингпин","Голос Кингпина из игры Kingpin: Life of Crime","Kingpin: Life of Crime","male","human","kingpin"]];

  /* Популярность для голосов, которые есть в эталонной библиотеке; остальные получают
     порядковый вес по позиции в каталоге API. */
  const VL_FEATURED_POP = {
    kleiner: 1100, glados: 198, papich: 175, puchkow: 170, geralt: 164,
    trump: 143, biden: 136, obama: 130, bebey: 120, charlotte: 112,
    planya: 105, mana: 98, amina: 92, moriarti: 86, playboyztv: 80,
    threedog: 74, mister_handy_fl3: 68, sentrybot: 62, serana: 58,
    cirilla: 54, triss: 50, dandelion: 46, villager: 42, soldier: 38,
  };

  /* Категории для голосов из раздела Media (стримеры, блогеры, известные люди). */
  const VL_MEDIA_CATS = {
    papich: 'streamers', bebey: 'streamers', playboyztv: 'streamers',
    charlotte: 'bloggers', planya: 'bloggers', mana: 'bloggers', amina: 'bloggers',
    dbkn2: 'bloggers', xrenoid: 'bloggers',
    puchkow: 'people', moriarti: 'people', biden: 'people', obama: 'people', trump: 'people',
  };

  function vlMapApiVoice(v, i) {
    const speakers = Array.isArray(v.speakers) ? v.speakers : (v.speaker ? [v.speaker] : []);
    const speaker = String(speakers[0] || '').trim();
    if (!speaker) return null;
    const source = String(v.source || 'Media');
    const gender = v.gender === 'female' ? 'female' : 'male';
    const silicon = v.voice_type === 'silicon';
    let cat;
    if (source === 'Media') cat = VL_MEDIA_CATS[speaker] || 'bloggers';
    else if (silicon) cat = 'neural';
    else cat = 'games';
    const rawDesc = String(v.description || '').trim();
    const desc = source === 'Media'
      ? (rawDesc || (gender === 'female' ? 'Женский голос' : 'Мужской голос'))
      : (gender === 'female' ? 'Женский голос' : 'Мужской голос');
    const pop = VL_FEATURED_POP[speaker] || Math.max(1, 180 - i);
    return {
      id: 'ntts-' + speaker,
      speaker,
      name: String(v.name || speaker),
      desc,
      author: source === 'Media' ? '/N/TTS · Media' : `/N/TTS · ${source}`,
      source,
      gender,
      silicon,
      pop,
      cat,
    };
  }

  function vlParseApiResponse(d) {
    const voices = Array.isArray(d && d.voices) ? d.voices : (Array.isArray(d) ? d : []);
    const out = [];
    const seen = new Set();
    voices.forEach((v, i) => {
      const m = vlMapApiVoice(v, i);
      if (m && !seen.has(m.speaker)) { seen.add(m.speaker); out.push(m); }
    });
    return out;
  }

  let vlCatalog = null;
  let vlCatalogPromise = null;

  function vlSeedCatalog() {
    try {
      const cached = JSON.parse(localStorage.getItem(VL_CACHE_KEY) || 'null');
      if (Array.isArray(cached) && cached.length && cached.every(x => x && x.speaker && x.id)) return cached;
    } catch (_) {}
    return VL_API_SNAPSHOT.map((r, i) => vlMapApiVoice({
      name: r[0], description: r[1], source: r[2], gender: r[3], voice_type: r[4], speakers: [r[5]],
    }, i)).filter(Boolean);
  }

  function vlCatalogData() {
    if (!vlCatalog) vlCatalog = vlSeedCatalog();
    return vlCatalog;
  }

  function vlLoadCatalog() {
    if (vlCatalogPromise) return vlCatalogPromise;
    vlCatalogPromise = fetch(VL_API_URL, { cache: 'no-store' })
      .then(r => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(d => {
        const list = vlParseApiResponse(d);
        if (!list.length) throw new Error('Пустой список голосов');
        vlCatalog = list;
        try { localStorage.setItem(VL_CACHE_KEY, JSON.stringify(list)); } catch (_) {}
        return list;
      })
      .catch(() => null)
      .finally(() => { vlCatalogPromise = null; });
    return vlCatalogPromise;
  }

  let vlState = null;

  function vlDefaultState() {
    return {
      enabled: {},
      custom: [],
      settings: {
        command: 'tts',
        defaultVoice: 'random',
        volume: 75,
        repeatSec: 5,
        autoRoles: { all: true, mods: false, vip: false },
        autoUsers: [],
        autoStreamers: true,
        ignoreReplies: true,
        skipPrefixes: [],
        accessRoles: { all: false, mods: true, vip: false },
        allowedUsers: [],
        ignoredUsers: [],
        bannedWords: [],
        globalWordMappings: true,
        wordMappings: [],
      },
      ui: { tab: 'all', search: '', sort: 'popular', page: 1 },
    };
  }

  function vlGetState() {
    if (vlState) return vlState;
    const base = vlDefaultState();
    try {
      const raw = localStorage.getItem(VL_STORAGE_KEY);
      if (!raw) { vlState = base; return vlState; }
      const d = JSON.parse(raw) || {};
      const s = d.settings || {};
      vlState = {
        enabled: d.enabled && typeof d.enabled === 'object' ? d.enabled : {},
        // демо-голос «Старый бог» больше не нужен — вычищаем его и из старых сохранений
        custom: Array.isArray(d.custom) ? d.custom.filter(v => v && v.id !== 'staryi-bog') : base.custom,
        settings: {
          ...base.settings, ...s,
          autoRoles: { ...base.settings.autoRoles, ...(s.autoRoles || {}) },
          accessRoles: { ...base.settings.accessRoles, ...(s.accessRoles || {}) },
          autoUsers: Array.isArray(s.autoUsers) ? s.autoUsers : [],
          skipPrefixes: Array.isArray(s.skipPrefixes) ? s.skipPrefixes : [],
          allowedUsers: Array.isArray(s.allowedUsers) ? s.allowedUsers : [],
          ignoredUsers: Array.isArray(s.ignoredUsers) ? s.ignoredUsers : [],
          bannedWords: Array.isArray(s.bannedWords) ? s.bannedWords : [],
          globalWordMappings: s.globalWordMappings !== false,
          wordMappings: Array.isArray(s.wordMappings)
            ? s.wordMappings.filter(m => m && typeof m.from === 'string' && typeof m.to === 'string')
            : [],
        },
        ui: { ...base.ui, ...(d.ui || {}) },
      };
    } catch (_) {
      vlState = base;
    }
    return vlState;
  }

  function vlSave() {
    try { localStorage.setItem(VL_STORAGE_KEY, JSON.stringify(vlGetState())); } catch (_) {}
  }

  function vlAll() {
    const st = vlGetState();
    return [...st.custom, ...vlCatalogData()];
  }

  function vlIsOn(v) {
    return vlGetState().enabled[v.id] !== false;
  }

  function vlFormatPop(n) {
    if (n >= 1000) return (Math.round(n / 100) / 10).toFixed(1).replace('.', ',') + '\u00a0тыс.';
    return String(n);
  }

  function vlFiltered() {
    const st = vlGetState();
    const { tab, search, sort } = st.ui;
    const q = String(search || '').trim().toLowerCase();
    const list = vlAll().filter(v => {
      if (tab !== 'all' && v.cat !== tab) return false;
      if (!q) return true;
      return `${v.name} ${v.desc || ''} ${v.author || ''} ${v.source || ''} ${v.speaker || ''} ${v.id}`.toLowerCase().includes(q);
    });
    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
    else if (sort === 'new') list.sort((a, b) => (b.created || 0) - (a.created || 0) || (b.custom ? 1 : 0) - (a.custom ? 1 : 0) || (b.pop || 0) - (a.pop || 0));
    else if (sort === 'category') list.sort((a, b) => a.cat.localeCompare(b.cat) || (b.pop || 0) - (a.pop || 0));
    else list.sort((a, b) => (b.custom ? 1 : 0) - (a.custom ? 1 : 0) || (b.pop || 0) - (a.pop || 0));
    return list;
  }

  function vlMetaHtml(v) {
    const authorText = String(v.author || '').replace(/ \/ /g, ' · ');
    if (!authorText) return '';
    const isUsername = authorText.startsWith('@');
    return `<p class="${isUsername ? 'vl-username' : 'vl-author'}" title="${escapeHtml(authorText)}">${escapeHtml(authorText)}</p>`;
  }

  function voiceCardHtml(v) {
    const on = vlIsOn(v);
    const canPreview = !!(v.speaker || v.previewUrl);
    const pop = Math.max(0, +v.pop || 0);
    const popTitle = `Озвучено сообщений: ${pop}`;
    return `<article class="vl-card${on ? '' : ' off'}" data-vl-id="${escapeHtml(v.id)}">
      <div class="vl-cover${canPreview ? '' : ' no-preview'}" data-vl-preview="${escapeHtml(v.id)}" role="button" tabindex="0" aria-label="Прослушать голос «${escapeHtml(v.name)}»">
        <span class="vl-mic">${iconT('microphone-filled', 40)}</span>
        ${canPreview ? `<span class="vl-play-ico">${icon('playFilled', 12)}</span>
        <span class="vl-pause-ico">${icon('pause', 12)}</span>` : ''}
      </div>
      <div class="vl-badges">
        ${v.custom ? `<span class="vl-badge custom" data-slot="tts-voice-custom">Кастом</span>` : ''}
        <span class="vl-badge uses" data-slot="tts-voice-uses" title="${escapeHtml(popTitle)}" aria-label="${escapeHtml(popTitle)}">${iconT('volume', 14)}<span aria-hidden="true">${vlFormatPop(pop)}</span></span>
      </div>
      ${v.custom ? `<div class="vl-cover-actions">
        <button class="vl-cover-btn" type="button" data-vl-edit="${escapeHtml(v.id)}" aria-label="Изменить голос «${escapeHtml(v.name)}»" title="Редактировать">${iconT('pencil-filled', 16)}</button>
        <button class="vl-cover-btn danger" type="button" data-vl-delete="${escapeHtml(v.id)}" aria-label="Удалить голос «${escapeHtml(v.name)}»" title="Удалить">${iconT('trash-filled', 16)}</button>
      </div>` : ''}
      <div class="vl-info">
        <h3 class="vl-name" title="${escapeHtml(v.name)}">${escapeHtml(v.name)}</h3>
        ${v.desc ? `<p class="vl-desc" title="${escapeHtml(v.desc)}">${escapeHtml(v.desc)}</p>` : ''}
      </div>
      <div class="vl-foot">
        <div class="vl-foot-meta">${vlMetaHtml(v)}</div>
        <button class="sc-switch${on ? ' on' : ''}" type="button" role="switch" aria-checked="${on}" aria-label="${on ? 'Выключить' : 'Включить'} голос «${escapeHtml(v.name)}»" data-vl-toggle="${escapeHtml(v.id)}"></button>
      </div>
    </article>`;
  }

  /* ---------------- реальный синтез /N/TTS для прослушивания ---------------- */
  const NTTS_BASE = 'https://ntts.fdev.team';
  const NTTS_WASM_URL = NTTS_BASE + '/_app/immutable/assets/hashwx.DwdtTlyk.wasm';
  const NTTS_WORKER_SRC = 'let M=null;function hb(h){const a=new Uint8Array(h.length/2);for(let i=0;i<a.length;i++)a[i]=parseInt(h.substr(i*2,2),16);return a}function cc(a,b){const c=new Uint8Array(a.length+b.length);c.set(a);c.set(b,a.length);return c}self.onmessage=async function(ev){const d=ev.data;try{const x=(await WebAssembly.instantiate(d.module,{})).exports;const ctx=x.hashwx_alloc(1),seed=x.hashwx_seed(ctx),regs=x.hashwx_registers(ctx),mem=x.hashwx_memory(ctx);const T=BigInt(d.target),A=BigInt(d.attempts),cb=hb(d.challenge);for(let u=0n;;u++){const b=new Uint8Array(8);new DataView(b.buffer).setBigUint64(0,u,true);const dg=new Uint8Array(await crypto.subtle.digest("SHA-256",cc(cb,b)));new Uint8Array(x.memory.buffer,seed,32).set(dg);x.hashwx_make(ctx,seed);const mb=new Uint8Array(x.memory.buffer,x.hashwx_module(ctx),x.hashwx_module_size(ctx));const nested=new WebAssembly.Instance(new WebAssembly.Module(mb),{env:{memory:x.memory}}).exports.exec;const base=u*A;for(let o=0n;o<A;o++){const n=base+o;x.hashwx_exec_begin(ctx,n);nested(regs,mem);if(BigInt.asUintN(64,BigInt(x.hashwx_exec_final(ctx)))<T){self.postMessage({solution:n.toString()});return}}}}catch(e){self.postMessage({error:String(e&&e.message||e)})}};';
  const vlNttsCache = new Map();
  let vlNttsWorkerUrl = '', vlNttsModuleP = null, vlNttsState = null, vlNttsStateAt = 0;

  function vlNttsCompile() {
    if (!vlNttsModuleP) {
      vlNttsModuleP = fetch(NTTS_WASM_URL, { cache: 'force-cache' })
        .then(r => { if (!r.ok) throw new Error('wasm ' + r.status); return r.arrayBuffer(); })
        .then(b => WebAssembly.compile(b))
        .catch(e => { vlNttsModuleP = null; throw e; });
    }
    return vlNttsModuleP;
  }
  function vlNttsWorker() {
    if (!vlNttsWorkerUrl) vlNttsWorkerUrl = URL.createObjectURL(new Blob([NTTS_WORKER_SRC], { type: 'text/javascript' }));
    return vlNttsWorkerUrl;
  }
  async function vlNttsStatus(force) {
    if (!force && vlNttsState && Date.now() - vlNttsStateAt < 60000) return vlNttsState;
    try {
      const r = await fetch(NTTS_BASE + '/api/v1/tts/free/status', { cache: 'no-store' });
      if (!r.ok) throw new Error('status ' + r.status);
      vlNttsState = (await r.json()).data || null;
    } catch (e) { vlNttsState = null; }
    vlNttsStateAt = Date.now();
    return vlNttsState;
  }
  async function vlNttsSolve(challenges, target, attempts) {
    const module = await vlNttsCompile();
    const url = vlNttsWorker();
    return await Promise.all(challenges.map(ch => new Promise((resolve, reject) => {
      let w;
      try { w = new Worker(url); } catch (e) { reject(e); return; }
      w.onmessage = ev => { try { w.terminate(); } catch (_) {}; ev.data && ev.data.solution ? resolve(ev.data.solution) : reject(new Error((ev.data && ev.data.error) || 'solver')); };
      w.onerror = () => { try { w.terminate(); } catch (_) {}; reject(new Error('worker')); };
      try { w.postMessage({ module, challenge: ch, target, attempts }); } catch (e) { try { w.terminate(); } catch (_) {}; reject(e); }
    })));
  }
  async function vlNttsGenerate(text, speaker) {
    if ([...text].length > 170) throw new Error('текст длиннее 170 символов');
    const st = await vlNttsStatus(false);
    if (!st || !st.enabled || !st.available) throw new Error('гостевой режим недоступен');
    const cr = await fetch(NTTS_BASE + '/api/v1/tts/free/challenge?chars=' + [...text].length, { cache: 'no-store' });
    if (!cr.ok) throw new Error('challenge ' + cr.status);
    const d = (await cr.json()).data;
    const sols = await vlNttsSolve(d.challenges, d.target, d.attempts);
    const u = new URL(NTTS_BASE + '/api/v1/tts/free');
    u.searchParams.set('speaker', speaker);
    u.searchParams.set('text', text);
    u.searchParams.set('ext', 'ogg');
    const r = await fetch(u, { headers: { 'X-Work-Token': d.token, 'X-Work-Solution': sols.join(',') } });
    if (!r.ok) throw new Error('tts ' + r.status);
    return URL.createObjectURL(await r.blob());
  }
  function vlNttsAudio(text, speaker) {
    const key = speaker + '\n' + text;
    let p = vlNttsCache.get(key);
    if (p) return p;
    p = vlNttsGenerate(text, speaker).catch(e => { vlNttsCache.delete(key); throw e; });
    vlNttsCache.set(key, p);
    if (vlNttsCache.size > 30) vlNttsCache.delete(vlNttsCache.keys().next().value);
    return p;
  }

  let vlAudio = null;
  let vlSpeakingId = null;
  function vlSyncPlaying() {
    $$('.vl-cover[data-vl-preview]').forEach(c => c.classList.toggle('playing', c.dataset.vlPreview === vlSpeakingId));
  }
  function vlStopPreview() {
    if (vlAudio) {
      try { vlAudio.pause(); } catch (_) {}
      vlAudio.onended = vlAudio.onerror = null;
      vlAudio = null;
    }
    vlSpeakingId = null;
    vlSyncPlaying();
  }
  function vlPreviewVoice(v) {
    if (!v.speaker) {
      toast('У кастомного голоса пока нет образца речи', true);
      return;
    }
    const id = v.id;
    if (vlSpeakingId === id) { vlStopPreview(); return; }
    vlStopPreview();
    vlSpeakingId = id;
    vlSyncPlaying();
    const text = `Привет! Это голос ${v.name}.`.slice(0, 170);
    vlNttsAudio(text, v.speaker).then(url => {
      if (vlSpeakingId !== id) return;
      const a = new Audio(url);
      vlAudio = a;
      a.onended = () => { if (vlAudio === a) { vlAudio = null; vlSpeakingId = null; vlSyncPlaying(); } };
      a.onerror = () => {
        if (vlAudio === a) { vlAudio = null; vlSpeakingId = null; vlSyncPlaying(); }
        toast('Не удалось воспроизвести голос', true);
      };
      return a.play();
    }).catch(err => {
      if (vlSpeakingId === id) { vlSpeakingId = null; vlSyncPlaying(); }
      toast('N/TTS: ' + ((err && err.message) || 'ошибка синтеза'), true);
    });
  }

  function vlRoleChecks(group, roles) {
    return ['all', 'mods', 'vip'].map(r => {
      const label = r === 'all' ? 'Все' : r === 'mods' ? 'Модераторы' : 'VIP';
      const dim = r !== 'all' && roles.all;
      const on = r === 'all' ? roles.all : (!roles.all && !!roles[r]);
      return `<button type="button" class="vl-check${on ? ' on' : ''}${dim ? ' dim' : ''}" data-vl-role-group="${group}" data-vl-role="${r}" role="checkbox" aria-checked="${on}"><span class="vl-box">${iconT('check-filled', 14)}</span><span>${label}</span></button>`;
    }).join('');
  }

  function vlUserChips(arr, kind) {
    const isUserList = kind === 'autoUsers' || kind === 'allowedUsers';
    if (!arr.length) return `<span class="vl-list-empty">${isUserList ? 'Пользователи ещё не добавлены.' : 'Список пуст.'}</span>`;
    return `<div class="vl-chips">${arr.map(x => `<span class="vl-chipx"><span>${escapeHtml(x)}</span><button type="button" data-vl-remove="${kind}" data-vl-value="${escapeHtml(x)}" aria-label="Удалить ${escapeHtml(x)}">${icon('x', 10)}</button></span>`).join('')}</div>`;
  }

  function vlMappingsHtml(arr) {
    if (!arr.length) return `<span class="vl-list-empty">Своих замен пока нет.</span>`;
    return `<div class="vl-chips">${arr.map(m => `<span class="vl-chipx"><span title="${escapeHtml(m.from)} → ${escapeHtml(m.to)}">${escapeHtml(m.from)} → ${escapeHtml(m.to)}</span><button type="button" data-vl-remove="wordMappings" data-vl-value="${escapeHtml(m.from)}" aria-label="Удалить замену ${escapeHtml(m.from)}">${icon('x', 10)}</button></span>`).join('')}</div>`;
  }

  function vlGlobalMappingsHtml(enabled) {
    return `<div class="vl-map-pills${enabled ? '' : ' off'}" aria-label="Глобальные замены слов">${VL_GLOBAL_WORD_MAPPINGS.map(([from, to]) => `<span class="vl-map-pill" title="${escapeHtml(from)} → ${escapeHtml(to)}"><span class="vl-map-pair"><span class="vl-pill-from">${escapeHtml(from)}</span>${iconT('arrow-right', 12)}<span class="vl-pill-to">${escapeHtml(to)}</span></span></span>`).join('')}</div>`;
  }

  function renderVlSideHtml() {
    const st = vlGetState();
    const s = st.settings;
    const enabledVoices = vlAll().filter(vlIsOn).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
    const def = s.defaultVoice || 'random';
    const defVal = def === 'random' || enabledVoices.some(v => v.id === def) ? def : 'random';
    const voiceOpts = `<option value="random"${defVal === 'random' ? ' selected' : ''}>Случайный голос</option>` +
      enabledVoices.map(v => `<option value="${escapeHtml(v.id)}"${defVal === v.id ? ' selected' : ''}>${escapeHtml(v.name)}</option>`).join('');
    const vol = Math.max(0, Math.min(150, +s.volume || 0));
    const volPct = (vol / 150 * 100).toFixed(2);
    const repeat = Math.max(0, Math.min(3600, Math.round(+s.repeatSec || 0)));

    return `
      <section class="vl-panel gcard" data-section="general">
        <div class="vl-panel-head"><span class="vl-panel-ico">${iconT('settings-filled', 20)}</span><h2>Основные</h2></div>
        <div class="vl-field">
          <label for="vlCmd">Команда TTS</label>
          <div class="vl-cmd">
            <span class="vl-cmd-bang" aria-hidden="true">!</span>
            <input id="vlCmd" value="${escapeHtml(s.command || 'tts')}" maxlength="12" spellcheck="false" autocomplete="off" placeholder="tts" aria-label="Команда TTS" style="width:${Math.max(22, (s.command || 'tts').length * 9 + 4)}px">
            <span class="vl-cmd-tag">это сообщение будет озвучено</span>
          </div>
        </div>
        <div class="vl-field">
          <label for="vlDefaultVoice">Голос по умолчанию</label>
          <div class="chat-select-wrap"><select id="vlDefaultVoice">${voiceOpts}</select></div>
        </div>
        <div class="vl-field">
          <div class="vl-range-head"><label for="vlVolume">Громкость по умолчанию</label><span id="vlVolumeVal">${vol}%</span></div>
          <div class="range vl-range" id="vlVolumeRange" style="--p:${volPct}%">
            <input type="range" id="vlVolume" min="0" max="150" step="1" value="${vol}" aria-label="Громкость по умолчанию">
          </div>
        </div>
        <div class="vl-field">
          <label for="vlRepeat">Защита от повтора, секунд</label>
          <input class="sc-input vl-num" id="vlRepeat" type="number" inputmode="numeric" min="0" max="3600" step="1" value="${repeat}" aria-label="Защита от повтора, секунд">
        </div>
      </section>

      <section class="vl-panel gcard" data-section="automatic">
        <div class="vl-panel-head"><span class="vl-panel-ico">${iconT('volume', 20)}</span><h2>Автоозвучивание</h2></div>
        <div class="vl-field">
          <div class="vl-label">Автоматически озвучивать</div>
          <div class="vl-checks">${vlRoleChecks('autoRoles', s.autoRoles)}</div>
        </div>
        <div class="vl-row">
          <div class="vl-row-head">
            <div class="vl-row-t vl-h4">Автоматически озвучивать пользователей</div>
            <button class="vl-add" type="button" data-vl-add="autoUsers">${iconT('plus-filled', 16)}Добавить</button>
          </div>
          ${vlUserChips(s.autoUsers, 'autoUsers')}
        </div>
        <div class="vl-toggle-row">
          <span>Автоматически озвучивать стримеров <span class="vl-info-ico" title="Стримеры из библиотеки голосов (голоса в категории «Стримеры» с ником) озвучиваются своим голосом, когда пишут в чат, даже если их нет в списках выше.">${iconT('info-circle-filled', 16)}</span></span>
          <button class="sc-switch${s.autoStreamers ? ' on' : ''}" type="button" role="switch" aria-checked="${!!s.autoStreamers}" data-vl-switch="autoStreamers" aria-label="Автоматически озвучивать стримеров"></button>
        </div>
        <div class="vl-toggle-row">
          <span>Игнорировать ответы <span class="vl-info-ico" title="Автоозвучивание пропускает сообщения, которые отвечают на другое сообщение в чате.">${iconT('info-circle-filled', 16)}</span></span>
          <button class="sc-switch${s.ignoreReplies ? ' on' : ''}" type="button" role="switch" aria-checked="${!!s.ignoreReplies}" data-vl-switch="ignoreReplies" aria-label="Игнорировать ответы"></button>
        </div>
        <div class="vl-row">
          <div class="vl-row-t">Не озвучивать, если начинается с <span class="vl-info-ico" title="Сообщения с таким началом не озвучиваются автоматически. Например, «!» убирает команды других ботов. Команда TTS продолжает работать.">${iconT('info-circle-filled', 16)}</span></div>
          <div class="vl-add-line">
            <input class="sc-input" id="vlPrefixInput" type="text" maxlength="100" placeholder="Например, !" spellcheck="false" autocomplete="off" aria-label="Не озвучивать, если начинается с">
            <button class="vl-add" type="button" data-vl-add="skipPrefixes">${iconT('plus-filled', 16)}Добавить</button>
          </div>
          ${vlUserChips(s.skipPrefixes, 'skipPrefixes')}
        </div>
      </section>

      <section class="vl-panel gcard" data-section="allowed">
        <div class="vl-panel-head"><span class="vl-panel-ico">${iconT('shield-check-filled', 20)}</span><h2>Доступ к команде</h2></div>
        <div class="vl-field">
          <div class="vl-label">Кому разрешена команда</div>
          <div class="vl-checks">${vlRoleChecks('accessRoles', s.accessRoles)}</div>
        </div>
        <div class="vl-row">
          <div class="vl-row-head">
            <div class="vl-row-t vl-h4">Разрешено использовать TTS</div>
            <button class="vl-add" type="button" data-vl-add="allowedUsers">${iconT('plus-filled', 16)}Добавить</button>
          </div>
          ${vlUserChips(s.allowedUsers, 'allowedUsers')}
        </div>
      </section>

      <section class="vl-panel gcard" data-section="ignoredUsers">
        <div class="vl-panel-head"><span class="vl-panel-ico">${iconT('user-x', 20)}</span><h2>Игнорируемые пользователи</h2></div>
        <div class="vl-row">
          <div class="vl-add-line">
            <input class="sc-input" id="vlIgnoredInput" type="text" maxlength="100" placeholder="Введите ник" spellcheck="false" autocomplete="off" aria-label="Введите ник">
            <button class="vl-add" type="button" data-vl-add="ignoredUsers">${iconT('plus-filled', 16)}Добавить</button>
          </div>
          ${vlUserChips(s.ignoredUsers, 'ignoredUsers')}
        </div>
      </section>

      <section class="vl-panel gcard" data-section="bannedWords">
        <div class="vl-panel-head"><span class="vl-panel-ico">${iconT('forbid-2-filled', 20)}</span><h2>Запрещённые слова</h2></div>
        <div class="vl-row">
          <div class="vl-add-line">
            <input class="sc-input" id="vlBannedInput" type="text" maxlength="100" placeholder="Введите слово" spellcheck="false" autocomplete="off" aria-label="Введите слово">
            <button class="vl-add" type="button" data-vl-add="bannedWords">${iconT('plus-filled', 16)}Добавить</button>
          </div>
          ${vlUserChips(s.bannedWords, 'bannedWords')}
        </div>
      </section>

      <section class="vl-panel gcard" data-section="wordMappings">
        <div class="vl-panel-head"><span class="vl-panel-ico">${iconT('language', 20)}</span><h2>Замены слов</h2></div>
        <div class="vl-field">
          <div class="vl-toggle-row">
            <span>Использовать глобальные замены <span class="vl-info-ico" title="Замены, которые Stream Overlay задал для всех. Своя замена для того же слова важнее.">${iconT('info-circle-filled', 16)}</span></span>
            <button class="sc-switch${s.globalWordMappings ? ' on' : ''}" type="button" role="switch" aria-checked="${!!s.globalWordMappings}" data-vl-switch="globalWordMappings" aria-label="Использовать глобальные замены"></button>
          </div>
          ${vlGlobalMappingsHtml(s.globalWordMappings)}
        </div>
        <form class="vl-map-form" id="vlMapForm">
          <input class="sc-input" id="vlMapFrom" type="text" maxlength="60" placeholder="Слово" spellcheck="false" autocomplete="off" aria-label="Слово">
          <input class="sc-input" id="vlMapTo" type="text" maxlength="100" placeholder="Как произносить" spellcheck="false" autocomplete="off" aria-label="Как произносить">
          <button class="vl-add" type="submit">${iconT('plus-filled', 16)}Добавить</button>
        </form>
        ${vlMappingsHtml(s.wordMappings)}
      </section>`;
  }

  function vlRefreshSide() {
    const side = $('#vlSide');
    if (side) side.innerHTML = renderVlSideHtml();
  }

  function openVlAddPopover(anchor, kind) {
    const isAuto = kind === 'autoUsers';
    const title = isAuto ? 'Автоматически озвучивать' : 'Разрешено использовать TTS';
    const el = popover(anchor, `
      <div class="pop-title">${title}</div>
      <div class="vl-pop-add">
        <input class="sc-input vl-pop-input" type="text" maxlength="32" placeholder="Ник на Twitch" spellcheck="false" autocomplete="off" aria-label="Ник на Twitch">
        <button class="btn brand sm vl-pop-btn" type="button">Добавить</button>
      </div>`, 'right');
    const input = $('.vl-pop-input', el);
    const add = () => {
      const raw = input.value.trim().replace(/^@+/, '');
      if (!raw) { input.focus(); return; }
      const st = vlGetState();
      const arr = isAuto ? st.settings.autoUsers : st.settings.allowedUsers;
      if (arr.includes(raw)) { toast('Пользователь уже в списке', true); return; }
      arr.push(raw);
      vlSave();
      closePopover();
      vlRefreshSide();
      toast(`Пользователь @${raw} добавлен`);
    };
    $('.vl-pop-btn', el).addEventListener('click', add);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
    setTimeout(() => input.focus(), 40);
  }

  function voiceLibraryHtml() {
    const st = vlGetState();
    const { tab, search, sort } = st.ui;
    const sortOpts = [
      ['popular', 'По популярности'],
      ['name', 'По алфавиту'],
      ['new', 'Сначала новые'],
      ['category', 'По категории'],
    ];
    return `
      <div class="vl-layout">
        <section class="vl-main gcard">
          <div class="vl-head">
            <h1 class="page-title vl-title">Библиотека голосов</h1>
            <button class="sc-btn-brand vl-create" id="vlCreate" type="button"><span>${iconT('plus-filled', 16)}Создать голос</span></button>
          </div>
          <div class="vl-toolbar">
            <div class="vl-count-wrap">
              <span class="vl-count" id="vlCount"></span>
              <button class="vl-link" id="vlToggleAll" type="button"></button>
            </div>
            <div class="vl-tools">
              <label class="vl-search">${iconT('search-filled', 16)}<input id="vlSearch" type="search" placeholder="Найти голос" value="${escapeHtml(search || '')}" autocomplete="off" spellcheck="false" aria-label="Найти голос"></label>
              <div class="vl-sort">
                <select id="vlSort" aria-label="Сортировка голосов">
                  ${sortOpts.map(([val, label]) => `<option value="${val}"${sort === val ? ' selected' : ''}>${label}</option>`).join('')}
                </select>
                ${iconT('selector', 24, 'vl-sort-chev')}
              </div>
            </div>
          </div>
          <div class="vl-tabs" id="vlTabs" role="tablist" aria-label="Категории голосов">
            ${VOICE_CATS.map(c => `<button type="button" role="tab" data-vl-tab="${c.id}" class="${tab === c.id ? 'on' : ''}" aria-selected="${tab === c.id}">${c.label}</button>`).join('')}
          </div>
          <div class="vl-grid" id="vlGrid"></div>
          <div class="vl-empty" id="vlEmpty">
            <span class="e-ico">${iconT('microphone-filled', 24)}</span>
            <div class="e-t">Голоса не найдены</div>
            <div class="e-d" id="vlEmptyDesc">Попробуйте изменить запрос или сбросить фильтр.</div>
          </div>
          <div class="vl-pager" id="vlPager"></div>
        </section>
        <aside class="vl-side" id="vlSide">${renderVlSideHtml()}</aside>
      </div>`;
  }

  function bindVoiceLibrary() {
    const root = $('#page');
    const grid = $('#vlGrid', root);
    const pager = $('#vlPager', root);
    const side = $('#vlSide', root);
    const search = $('#vlSearch', root);
    const sort = $('#vlSort', root);
    const tabs = $('#vlTabs', root);
    if (!grid || !side) return;

    const render = () => {
      const st = vlGetState();
      const all = vlAll();
      const onCount = all.filter(vlIsOn).length;
      const countEl = $('#vlCount', root);
      if (countEl) countEl.textContent = `Включено ${onCount} из ${all.length}`;
      const toggleAll = $('#vlToggleAll', root);
      if (toggleAll) toggleAll.textContent = onCount > 0 ? 'Выключить все' : 'Включить все';
      $$('[data-vl-tab]', tabs).forEach(b => {
        const on = b.dataset.vlTab === st.ui.tab;
        b.classList.toggle('on', on);
        b.setAttribute('aria-selected', String(on));
      });
      const list = vlFiltered();
      const pages = Math.max(1, Math.ceil(list.length / VL_PAGE_SIZE));
      if (st.ui.page > pages) st.ui.page = pages;
      if (st.ui.page < 1) st.ui.page = 1;
      const pageList = list.slice((st.ui.page - 1) * VL_PAGE_SIZE, st.ui.page * VL_PAGE_SIZE);
      grid.innerHTML = pageList.map(voiceCardHtml).join('');
      grid.style.display = pageList.length ? '' : 'none';
      const empty = $('#vlEmpty', root);
      if (empty) empty.classList.toggle('show', !pageList.length);
      const emptyD = $('#vlEmptyDesc', root);
      if (emptyD && !pageList.length) {
        emptyD.textContent = String(st.ui.search || '').trim() ? 'Попробуйте изменить запрос или сбросить фильтр.' : 'В этой категории пока нет голосов.';
      }
      pager.innerHTML = `
        <span class="vl-page-label">Страница ${st.ui.page} из ${pages}</span>
        <button class="vl-page-btn" type="button" data-vl-page="first" aria-label="Первая страница"${st.ui.page <= 1 ? ' disabled' : ''}>${iconT('chevrons-left', 16)}</button>
        <button class="vl-page-btn" type="button" data-vl-page="prev" aria-label="Предыдущая страница"${st.ui.page <= 1 ? ' disabled' : ''}>${iconT('chevron-left', 16)}</button>
        <button class="vl-page-btn" type="button" data-vl-page="next" aria-label="Следующая страница"${st.ui.page >= pages ? ' disabled' : ''}>${iconT('chevron-right-filled', 16)}</button>
        <button class="vl-page-btn" type="button" data-vl-page="last" aria-label="Последняя страница"${st.ui.page >= pages ? ' disabled' : ''}>${iconT('chevrons-right', 16)}</button>`;
    };

    grid.addEventListener('click', e => {
      const st = vlGetState();
      const editBtn = e.target.closest('[data-vl-edit]');
      if (editBtn) {
        const v = vlAll().find(x => x.id === editBtn.dataset.vlEdit);
        if (v) openVoiceModal(v);
        return;
      }
      const delBtn = e.target.closest('[data-vl-delete]');
      if (delBtn) {
        const v = vlAll().find(x => x.id === delBtn.dataset.vlDelete);
        if (v) openDeleteVoiceModal(v);
        return;
      }
      const tog = e.target.closest('[data-vl-toggle]');
      if (tog) {
        const id = tog.dataset.vlToggle;
        const v = vlAll().find(x => x.id === id);
        if (!v) return;
        const next = !vlIsOn(v);
        st.enabled[id] = next;
        if (!next && st.settings.defaultVoice === id) {
          st.settings.defaultVoice = 'random';
          vlRefreshSide();
          toast(`Голос «${v.name}» выключен и убран из голоса по умолчанию`);
        }
        vlSave();
        render();
        return;
      }
      const cover = e.target.closest('[data-vl-preview]');
      if (cover) {
        const v = vlAll().find(x => x.id === cover.dataset.vlPreview);
        if (v) vlPreviewVoice(v);
      }
    });
    grid.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const cover = e.target.closest('[data-vl-preview]');
      if (!cover) return;
      e.preventDefault();
      const v = vlAll().find(x => x.id === cover.dataset.vlPreview);
      if (v) vlPreviewVoice(v);
    });

    $('#vlCreate', root)?.addEventListener('click', () => openVoiceModal());
    $('#vlToggleAll', root)?.addEventListener('click', () => {
      const st = vlGetState();
      const all = vlAll();
      const anyOn = all.some(vlIsOn);
      all.forEach(v => { st.enabled[v.id] = !anyOn; });
      if (anyOn) st.settings.defaultVoice = 'random';
      vlSave();
      vlRefreshSide();
      render();
      toast(anyOn ? 'Все голоса выключены' : 'Все голоса включены');
    });

    search?.addEventListener('input', () => {
      const st = vlGetState();
      st.ui.search = search.value;
      st.ui.page = 1;
      vlSave();
      render();
    });
    sort?.addEventListener('change', () => {
      const st = vlGetState();
      st.ui.sort = sort.value;
      st.ui.page = 1;
      vlSave();
      render();
    });
    tabs?.addEventListener('click', e => {
      const b = e.target.closest('[data-vl-tab]');
      if (!b) return;
      const st = vlGetState();
      st.ui.tab = b.dataset.vlTab;
      st.ui.page = 1;
      vlSave();
      render();
    });
    pager?.addEventListener('click', e => {
      const b = e.target.closest('[data-vl-page]');
      if (!b || b.disabled) return;
      const st = vlGetState();
      const pages = Math.max(1, Math.ceil(vlFiltered().length / VL_PAGE_SIZE));
      const dir = b.dataset.vlPage;
      if (dir === 'first') st.ui.page = 1;
      else if (dir === 'last') st.ui.page = pages;
      else if (dir === 'prev') st.ui.page = Math.max(1, st.ui.page - 1);
      else if (dir === 'next') st.ui.page = Math.min(pages, st.ui.page + 1);
      vlSave();
      render();
    });

    side.addEventListener('click', e => {
      const st = vlGetState();
      const roleBtn = e.target.closest('[data-vl-role]');
      if (roleBtn) {
        const group = roleBtn.dataset.vlRoleGroup;
        const role = roleBtn.dataset.vlRole;
        const roles = st.settings[group];
        if (!roles) return;
        if (role === 'all') {
          const now = !roles.all;
          roles.all = now;
          if (now) { roles.mods = false; roles.vip = false; }
        } else if (roles.all) {
          roles.all = false;
          roles.mods = false;
          roles.vip = false;
          roles[role] = true;
        } else {
          roles[role] = !roles[role];
        }
        vlSave();
        vlRefreshSide();
        return;
      }
      const sw = e.target.closest('[data-vl-switch]');
      if (sw) {
        const key = sw.dataset.vlSwitch;
        st.settings[key] = !st.settings[key];
        vlSave();
        vlRefreshSide();
        return;
      }
      const rm = e.target.closest('[data-vl-remove]');
      if (rm) {
        const kind = rm.dataset.vlRemove;
        const val = rm.dataset.vlValue;
        if (kind === 'wordMappings') {
          st.settings.wordMappings = st.settings.wordMappings.filter(m => m.from !== val);
        } else {
          const key = ['autoUsers', 'allowedUsers', 'skipPrefixes', 'ignoredUsers', 'bannedWords'].includes(kind) ? kind : null;
          const arr = key ? st.settings[key] : null;
          if (arr) {
            const i = arr.indexOf(val);
            if (i >= 0) arr.splice(i, 1);
          }
        }
        vlSave();
        vlRefreshSide();
        return;
      }
      const add = e.target.closest('[data-vl-add]');
      if (add) {
        const kind = add.dataset.vlAdd;
        if (kind === 'skipPrefixes') {
          const input = $('#vlPrefixInput', side);
          if (!input) return;
          const raw = input.value.trim();
          if (!raw) { input.focus(); return; }
          const parts = raw.split(/[,\s]+/).map(x => x.trim()).filter(Boolean);
          parts.forEach(p => { if (!st.settings.skipPrefixes.includes(p)) st.settings.skipPrefixes.push(p); });
          vlSave();
          vlRefreshSide();
          $('#vlPrefixInput', side)?.focus();
          toast(parts.length > 1 ? 'Префиксы добавлены' : `Префикс «${parts[0]}» добавлен`);
          return;
        }
        if (kind === 'ignoredUsers' || kind === 'bannedWords') {
          const input = $(kind === 'ignoredUsers' ? '#vlIgnoredInput' : '#vlBannedInput', side);
          if (!input) return;
          let raw = input.value.trim();
          if (kind === 'ignoredUsers') raw = raw.replace(/^@+/, '');
          if (!raw) { input.focus(); return; }
          const arr = st.settings[kind];
          if (arr.some(x => x.toLowerCase() === raw.toLowerCase())) {
            toast(kind === 'ignoredUsers' ? 'Пользователь уже в списке' : 'Слово уже в списке', true);
            return;
          }
          arr.push(raw);
          vlSave();
          vlRefreshSide();
          $(kind === 'ignoredUsers' ? '#vlIgnoredInput' : '#vlBannedInput', side)?.focus();
          toast(kind === 'ignoredUsers' ? `Пользователь @${raw} добавлен в игнорируемые` : `Слово «${raw}» добавлено в запрещённые`);
          return;
        }
        openVlAddPopover(add, kind);
      }
    });

    side.addEventListener('submit', e => {
      const form = e.target.closest('#vlMapForm');
      if (!form) return;
      e.preventDefault();
      const st = vlGetState();
      const fromEl = $('#vlMapFrom', side);
      const toEl = $('#vlMapTo', side);
      const from = (fromEl?.value || '').trim();
      const to = (toEl?.value || '').trim();
      if (!from) { fromEl?.focus(); return; }
      if (!to) { toEl?.focus(); return; }
      const maps = st.settings.wordMappings;
      const idx = maps.findIndex(m => m.from.toLowerCase() === from.toLowerCase());
      if (idx >= 0) maps[idx].to = to; else maps.push({ from, to });
      vlSave();
      vlRefreshSide();
      toast(`Замена «${from}» → «${to}» ${idx >= 0 ? 'обновлена' : 'добавлена'}`);
    });

    side.addEventListener('change', e => {
      const st = vlGetState();
      if (e.target.id === 'vlDefaultVoice') {
        st.settings.defaultVoice = e.target.value;
        vlSave();
      } else if (e.target.id === 'vlRepeat') {
        const v = Math.max(0, Math.min(3600, Math.round(+e.target.value || 0)));
        e.target.value = v;
        st.settings.repeatSec = v;
        vlSave();
        toast('Настройка сохранена');
      }
    });

    side.addEventListener('input', e => {
      const st = vlGetState();
      if (e.target.id === 'vlCmd') {
        const raw = e.target.value.toLowerCase().replace(/[^a-zа-я0-9!_]/gi, '').slice(0, 12);
        if (e.target.value !== raw) e.target.value = raw;
        e.target.style.width = Math.max(22, Math.max(1, raw.length) * 9 + 4) + 'px';
        st.settings.command = raw || 'tts';
        vlSave();
      } else if (e.target.id === 'vlVolume') {
        const v = Math.max(0, Math.min(150, +e.target.value || 0));
        st.settings.volume = v;
        store.ttsVolume = v;
        const val = $('#vlVolumeVal', side);
        if (val) val.textContent = v + '%';
        const wrap = $('#vlVolumeRange', side);
        if (wrap) wrap.style.setProperty('--p', (v / 150 * 100).toFixed(2) + '%');
        vlSave();
      }
    });

    side.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      const map = { vlPrefixInput: 'skipPrefixes', vlIgnoredInput: 'ignoredUsers', vlBannedInput: 'bannedWords' };
      const kind = map[e.target.id];
      if (kind) {
        e.preventDefault();
        side.querySelector(`[data-vl-add="${kind}"]`)?.click();
      }
    });

    side.addEventListener('focusout', e => {
      if (e.target.id !== 'vlCmd') return;
      const st = vlGetState();
      if (!e.target.value.trim()) {
        e.target.value = 'tts';
        e.target.style.width = '31px';
        st.settings.command = 'tts';
        vlSave();
      }
    });

    render();
    vlLoadCatalog().then(list => {
      if (!list || !document.body.contains(grid)) return;
      vlRefreshSide();
      render();
    });
  }

  /* ---------------- modals ---------------- */
  const modalRoot = () => $('#modalRoot');
  let modalCloseTimer = null;

  function openModal(html, onMount) {
    if (modalCloseTimer) { clearTimeout(modalCloseTimer); modalCloseTimer = null; }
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
    if (modalCloseTimer) clearTimeout(modalCloseTimer);
    modalCloseTimer = setTimeout(() => { root.innerHTML = ''; delete root.dataset.open; modalCloseTimer = null; }, 180);
  }

  function openVoiceModal(existing) {
    const isEdit = !!existing;
    const cats = VOICE_CATS.filter(c => c.id !== 'all');
    const currentCat = existing?.cat || 'streamers';
    openModal(`
      <h3 class="m-title">${isEdit ? 'Редактировать голос' : 'Создать голос'}</h3>
      <p class="m-sub">${isEdit ? 'Измените название, описание или категорию голоса.' : 'Опишите голос и добавьте короткий образец речи.'}</p>
      <div class="m-body">
        <div class="field"><label for="voiceName">Название голоса</label><input class="input" id="voiceName" placeholder="Например, Геральт" maxlength="48" value="${escapeHtml(existing?.name || '')}"></div>
        <div class="field"><label for="voiceDesc">Описание</label><input class="input" id="voiceDesc" placeholder="Низкий, спокойный, с хрипотцой" maxlength="120" value="${escapeHtml(existing?.desc || '')}"></div>
        <div class="field"><label for="voiceCat">Категория</label><select class="select" id="voiceCat">${cats.map(c => `<option value="${c.id}"${currentCat === c.id ? ' selected' : ''}>${c.label}</option>`).join('')}</select></div>
        <div class="field"><label for="voiceSample">Текст образца</label><input class="input" id="voiceSample" maxlength="160" value="${escapeHtml(existing?.sample || 'Привет! Это проверка нового голоса.')}"></div>
      </div>
      <div class="m-foot">
        <button class="btn ghost" data-close>Отмена</button>
        <button class="btn brand" id="voiceSave">${isEdit ? 'Сохранить' : 'Создать голос'}</button>
      </div>`, root => {
      const save = () => {
        const name = $('#voiceName', root).value.trim();
        if (!name) { $('#voiceName', root).focus(); return; }
        const desc = $('#voiceDesc', root).value.trim();
        const cat = $('#voiceCat', root).value;
        const sample = $('#voiceSample', root).value.trim();
        if (isEdit) {
          existing.name = name;
          existing.desc = desc;
          existing.cat = cat;
          existing.sample = sample;
          vlSave();
          closeModal();
          toast(`Голос «${name}» обновлён`);
          route();
        } else {
          const st = vlGetState();
          const id = 'c-' + Date.now().toString(36);
          st.custom.push({
            id, name, desc, cat: cat || 'streamers', sample,
            author: '@' + (store.user || 'you'),
            pop: 1, custom: true, created: Date.now(),
          });
          st.ui.tab = 'all';
          st.ui.search = '';
          st.ui.sort = 'new';
          st.ui.page = 1;
          vlSave();
          closeModal();
          toast(`Голос «${name}» создан`);
          route();
        }
      };
      $('#voiceSave', root).addEventListener('click', save);
      $$('.modal input', root).forEach(inp => inp.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); save(); }
      }));
    });
  }

  function openDeleteVoiceModal(v) {
    openModal(`
      <h3 class="m-title">Удалить голос?</h3>
      <p class="m-sub">Голос «${escapeHtml(v.name)}» будет удалён из библиотеки. Это действие нельзя отменить.</p>
      <div class="m-foot">
        <button class="btn ghost" data-close>Отмена</button>
        <button class="btn brand" id="voiceDeleteConfirm">Удалить</button>
      </div>`, root => {
      $('#voiceDeleteConfirm', root).addEventListener('click', () => {
        const st = vlGetState();
        st.custom = st.custom.filter(x => x.id !== v.id);
        delete st.enabled[v.id];
        if (st.settings.defaultVoice === v.id) st.settings.defaultVoice = 'random';
        vlSave();
        closeModal();
        toast(`Голос «${v.name}» удалён`);
        route();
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

  /* ---------------- toast ---------------- */
  function toast(text, isErr = false) {
    const wrap = $('#toasts');
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span class="t-ico ${isErr ? 'err' : ''}">${icon(isErr ? 'x' : 'check', 20)}</span><span>${escapeHtml(text)}</span><button class="t-close" type="button" aria-label="Закрыть">${icon('x', 16)}</button>`;
    let timer;
    const dismiss = () => {
      clearTimeout(timer);
      if (el.dataset.closing) return;
      el.dataset.closing = '1';
      el.classList.add('out');
      setTimeout(() => el.remove(), 200);
    };
    el.querySelector('.t-close').addEventListener('click', dismiss);
    wrap.appendChild(el);
    timer = setTimeout(dismiss, 2600);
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

  /* Встроенная студия — реальный studio.html из корня папки в iframe, как в новом app.html:
     embed=1, команды so-cmd из сайдбара, сообщение so-nav возвращает в панель.
     В клоне нет входа в аккаунт, поэтому студия открывается в демо-режиме (demo=1). */
  let studioSrc = '';
  let studioReady = false;
  let studioPendingCmd = '';

  function studioUrl(s, add) {
    const q = [];
    if (s) q.push('s=' + encodeURIComponent(s));
    if (add) q.push('add=' + encodeURIComponent(add));
    q.push('demo=1', 'embed=1');
    return 'studio.html?' + q.join('&');
  }

  function renderApp() {
    const app = $('#app');
    app.innerHTML = `${renderSidebar()}
      <div class="main">
        ${renderAmbience()}
        <div class="page" id="page"></div>
        <iframe class="studio-frame" id="studioFrame" title="Студия оверлея" allow="clipboard-write; fullscreen" referrerpolicy="same-origin"></iframe>
      </div>`;
    bindSidebar();
    bindStudioFrame();
  }

  function bindStudioFrame() {
    const frame = $('#studioFrame');
    studioSrc = '';
    studioReady = false;
    studioPendingCmd = '';
    if (!frame) return;
    frame.addEventListener('load', () => {
      studioReady = true;
      const cmd = studioPendingCmd;
      studioPendingCmd = '';
      if (cmd) postStudioCmd(cmd);
    });
  }

  function postStudioCmd(cmd) {
    const frame = $('#studioFrame');
    if (!frame || !frame.contentWindow) return;
    frame.contentWindow.postMessage({ type: 'so-cmd', cmd }, location.origin);
  }

  function sendStudioCmd(cmd) {
    if (!cmd) return;
    if (current !== '/studio') {
      studioPendingCmd = cmd;
      if (location.hash !== '#/studio') location.hash = '#/studio';
      else route();
      return;
    }
    if (!studioReady) { studioPendingCmd = cmd; return; }
    postStudioCmd(cmd);
  }

  function openStudio() {
    const app = $('#app');
    closePopover();
    closeModal();
    if (app.firstElementChild?.tagName !== 'ASIDE' || !$('#studioFrame')) renderApp();
    const frame = $('#studioFrame');
    const main = $('#app .main');
    if (!frame || !main) return;
    const url = studioUrl();
    if (studioSrc !== url) {
      studioSrc = url;
      frame.src = url;
    }
    main.classList.add('studio-mode');
    document.title = 'Студия · Stream Overlay';
    current = '/studio';
    markActive('/studio');
    if (studioReady && studioPendingCmd) {
      const cmd = studioPendingCmd;
      studioPendingCmd = '';
      postStudioCmd(cmd);
    }
  }

  function route() {
    const path = (location.hash.replace(/^#/, '') || '/home').split('?')[0];
    /* старые ссылки на встроенную реплику /overlays* ведут в новую студию */
    if (path === '/studio' || /^\/overlays(?:\/|$)/.test(path)) {
      if (path !== '/studio') { location.hash = '#/studio'; return; }
      openStudio();
      return;
    }
    const app = $('#app');
    closePopover();
    closeModal();
    document.body.classList.remove('studio-mode');
    app.classList.remove('studio-mode');
    $('#app .main')?.classList.remove('studio-mode');
    const def = pages[path];
    if (!def) { location.hash = '#/home'; return; }

    document.title = 'Stream Overlay — панель управления';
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
    bindCommon(page);
  }

  function markActive(path) {
    $$('.nav-link[data-path]').forEach(a => a.classList.toggle('active', a.dataset.path === path));
    document.querySelectorAll('.nav-link[data-path]').forEach(a => {
      const on = a.dataset.path === path;
      a.setAttribute('aria-current', on ? 'page' : 'false');
    });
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

    $$('[data-studio-cmd]').forEach(btn => btn.addEventListener('click', () => {
      sendStudioCmd(btn.dataset.studioCmd);
    }));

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
  window.addEventListener('message', e => {
    if (e.origin !== location.origin) return;
    const frame = $('#studioFrame');
    if (!frame || e.source !== frame.contentWindow) return;
    if (e.data && e.data.type === 'so-nav') location.hash = '#/home';
  });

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
