/*! Chatterino+ Chat 20261128-015658 — https://chat.eblo.id/chat
 * Основано на Cyan Chat (github.com/Johnnycyan/cyan-chat) и jChat,
 * лицензия GPL-3.0: исходный код этого файла открыт и не минифицирован. */
(function () {
"use strict";

/* ==== src/common/00_core.js ==== */
/* Chatterino+ Chat — общий фундамент (чат и конфигуратор).
 *
 * ⚠️Синтаксис — не новее Chromium 90: OBS 28–30 и vMix живут на старых
 * встроенных браузерах. Нельзя: Array.prototype.at, Object.hasOwn,
 * structuredClone, static-блоки в классах, :has() в стилях.
 */
var CP = window.CP = window.CP || {};

CP.VERSION = "20261128-015658";
// Чат и конфигуратор живут на том же домене, что и сервер. Для разработки на
// localhost — боевой сервер (разработку на localhost:8765 он пускает).
CP.HOST = (function () {
  var h = location.hostname;
  if (h === "localhost" || h === "127.0.0.1" || location.protocol === "file:") {
    return "https://chat.eblo.id";
  }
  return location.origin;
})();
/* Публичное API — только пейнты, бейджи и эффекты PLUS (им пользуются и
 * чужие чаты). */
CP.API = CP.HOST + "/api/v1";
/* Внутренние адреса НАШЕГО чата: данные канала Twitch, озвучка, короткие
 * ссылки, каталог 7TV, опросы и прогнозы. Не часть API — сервер отвечает на
 * них только страницам chat.eblo.id. */
CP.OWN = CP.HOST + "/chat/internal";

/* Двери для СОКЕТОВ нашего сервера (18.11.2026). Прослойка хостера перед
 * chat.eblo.id перестала пропускать сокетные рукопожатия: страницы и обычные
 * запросы идут, а чат Kick, живые настройки и опросы молчат (замер: за 4
 * минуты до сервера дошёл 4051 обычный запрос этого адреса и ни одного
 * сокета; через ws.chat.eblo.id — 3029 сокетов). Поэтому сокет, не
 * открывшийся по адресу страницы, следующей попыткой идёт через запасной
 * адрес; рабочая дверь — общая для всех сокетов страницы. Обычные запросы
 * остаются на адресе страницы. Сервер узнаёт «свою» страницу по Origin —
 * через какую дверь пришёл сокет, ему не важно. */
CP.WS_DOORS = (function () {
  var all = [CP.HOST, "https://ws.chat.eblo.id", "https://ws.rish098.xyz"], out = [];
  for (var i = 0; i < all.length; i++) {
    var d = all[i].replace(/^http/, "ws");
    if (out.indexOf(d) < 0) out.push(d);
  }
  return out;
})();
CP.wsDoor = 0;
/* Адрес сокета нашего сервера; path — от корня: "/api/v1/plus/events?…". */
CP.ownWs = function (path) { return CP.WS_DOORS[CP.wsDoor] + path; };
/* Номер двери по адресу сокета (−1 — чужой сервис: 7TV, BTTV, Twitch). */
CP.wsDoorOf = function (url) {
  url = String(url);
  for (var i = 0; i < CP.WS_DOORS.length; i++) {
    if (url.indexOf(CP.WS_DOORS[i] + "/") === 0) return i;
  }
  return -1;
};
/* Сокет в эту дверь не открылся — следующим идти в соседнюю (если дверь уже
 * сменил другой сокет, второй раз не переключаем).
 * Ответ true — есть ДРУГАЯ дверь, которая за последнюю минуту сама не
 * подводила: пробовать её сразу (CP.WS_FAST_MS), без обычной паузы — иначе
 * чат Kick и настройки на странице основного адреса оживали бы только через
 * 5–10 с после открытия. Не работает ничего (перезапуск сервера) — у каждой
 * двери свежий отказ, ответ false, паузы обычные: лавины повторов нет. */
CP.WS_FAST_MS = 300;
CP.wsDoorFailAt = {};
CP.wsDoorFailed = function (door) {
  if (door < 0) return false;
  var now = Date.now();
  CP.wsDoorFailAt[door] = now;
  if (door === CP.wsDoor && CP.WS_DOORS.length > 1) {
    CP.wsDoor = (door + 1) % CP.WS_DOORS.length;
  }
  return CP.wsDoor !== door && now - (CP.wsDoorFailAt[CP.wsDoor] || 0) > 60000;
};

/* Картинки — ТОЛЬКО с известных доменов (смайлики, бейджи, пейнты, эмодзи,
 * гифки, аватарки Twitch, наши файлы PLUS). Тот же список — в заголовке
 * страницы чата (chatoverlay.py, IMG_HOSTS): браузер в OBS и сам не загрузит
 * картинку с чужого адреса. ⚠️Кавычки, скобки, обратная косая и пробелы в
 * адресе недопустимы: такой адрес мог бы вырваться из url("…") в стилях
 * (пейнты) — такие адреса отбрасываем, а не «чиним». */
CP.IMG_OK = /^https:\/\/([a-z0-9-]+\.)*(jtvnw\.net|7tv\.app|7tv\.io|betterttv\.net|frankerfacez\.com|ffzap\.com|chatterino\.com|fourtf\.com|chatterinohomies\.com|itzalex\.github\.io|giphy\.com|jsdelivr\.net|eblo\.id|rish098\.xyz|d3aqoihi2n8ty8\.cloudfront\.net|kick\.com|ggpht\.com|googleusercontent\.com|ytimg\.com)\/[^\s"'()\\<>`]*$/i;
/* Свои постоянные файлы (значки Kick, 15.11) — путём от корня того же сайта:
 * только имя файла из букв, цифр, точки, дефиса. */
CP.OWN_IMG = /^\/chat\/static\/[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/;
CP.safeImg = function (url) {
  return typeof url === "string" && url.length < 2048 && (CP.IMG_OK.test(url) || CP.OWN_IMG.test(url));
};

/* Двери для КАРТИНОК нашего сервера (22.11.2026): значки и пейнты PLUS, копии 7TV с зеркала.
 * Прослойка хостера перед chat.eblo.id и ws.chat.eblo.id под наплывом волнами по 1–4 минуты отвечает вместо
 * картинки своей «проверкой браузера» (403 со страницей); картинка в теге или в стиле её не пройдёт. У разных
 * стримеров — в разное время: у хостера узлы в разных городах. 22.11 так шло весь вечер: у части экранных чатов
 * вместо пейнта — белый ник с одной тенью пейнта и без значка PLUS, потом «само проходило».
 * Сервер за всеми адресами один (пути те же). Правила (владелец 22.11: «запасной — только при долгих проблемах с
 * основным и только если он вообще доступен»):
 *  • первым ВСЕГДА идёт адрес страницы (браузер стримера на нём уже прошёл проверку);
 *  • картинка через него не пришла — та же картинка через запасные: ws.rish098.xyz (Cloudflare, проверки нет),
 *    потом ws.chat.eblo.id. Запасной, который не ответил или промолчал IMG_DOOR_WAIT, IMG_BAD_MS не пробуем
 *    вовсе: у кого Cloudflare не открывается, тот не ждёт на нём каждую картинку;
 *  • надолго (IMG_REMEMBER_MS, в OBS — и после перезапуска) первым становится запасной, только если адрес
 *    страницы подвёл IMG_SWITCH_FAILS раз за IMG_SWITCH_WINDOW И запасной у этого зрителя реально отдал
 *    картинку. Потом — снова адрес страницы: туннель Cloudflare — запасной путь, лишнюю нагрузку на нём не держим;
 *  • рабочий запасной подвёл — сразу назад на адрес страницы. */
CP.IMG_DOORS = (function () {
  var all = [CP.HOST, "https://ws.rish098.xyz", "https://ws.chat.eblo.id", "https://chat.eblo.id"], out = [];
  for (var i = 0; i < all.length; i++) if (out.indexOf(all[i]) < 0) out.push(all[i]);
  return out;
})();
CP.IMG_DOOR_WAIT = 10000;
CP.IMG_REMEMBER_MS = 600000;
CP.IMG_BAD_MS = 600000;
CP.IMG_SWITCH_FAILS = 3;
CP.IMG_SWITCH_WINDOW = 120000;
var IMG_OWN = /^https:\/\/(?:chat\.eblo\.id|ws\.chat\.eblo\.id|ws\.rish098\.xyz)(\/(?:chatterino\/media|chat\/static|chat\/internal\/7tv\/cdn)\/[^\s"'()\\<>`]*)$/;
var imgDoor = -1, imgDoorUntil = 0, imgBadUntil = {}, imgMainFails = [];
/* Путь нашей картинки (null — картинка не наша: 7TV, Twitch и т.п.). */
CP.imgPath = function (url) {
  var m = IMG_OWN.exec(String(url));
  return m ? m[1] : null;
};
function imgSetDoor(d, now) {
  imgDoor = d;
  imgDoorUntil = d > 0 ? now + CP.IMG_REMEMBER_MS : 0;
  CP.store.set("cp.imgdoor", d > 0 ? { o: CP.IMG_DOORS[d], u: imgDoorUntil } : null);
  if (window.console) {
    console.info(d > 0 ? "chat: картинки нашего сервера — через " + CP.IMG_DOORS[d] + " (адрес страницы подводит)"
                       : "chat: картинки нашего сервера — снова через адрес страницы");
  }
}
/* Номер двери, через которую картинки идут первыми (0 — адрес страницы). */
CP.imgDoorNow = function () {
  var now = Date.now();
  if (imgDoor < 0) {
    var s = CP.store.get("cp.imgdoor"), i = s && s.u > now ? CP.IMG_DOORS.indexOf(s.o) : -1;
    imgDoor = i > 0 ? i : 0;
    imgDoorUntil = i > 0 ? s.u : 0;
  }
  if (imgDoor > 0 && now > imgDoorUntil) imgSetDoor(0, now);
  return imgDoor;
};
/* Адрес нашей картинки через дверь door (чужие — как есть). */
CP.imgVia = function (url, door) {
  var p = CP.imgPath(url);
  return p === null ? url : CP.IMG_DOORS[door] + p;
};
/* Порядок дверей для новой картинки: первая — нынешняя, затем адрес страницы, затем запасные, кроме тех, что
 * недавно не ответили. */
CP.imgOrder = function () {
  var now = Date.now(), first = CP.imgDoorNow(), out = [first];
  for (var i = 0; i < CP.IMG_DOORS.length; i++) {
    if (i !== first && (i === 0 || !(imgBadUntil[i] > now))) out.push(i);
  }
  return out;
};
/* Итог попытки через дверь door. */
CP.imgDoorResult = function (door, ok) {
  var now = Date.now(), cur = CP.imgDoorNow();
  if (ok) {
    imgBadUntil[door] = 0;
    if (door === 0) { imgMainFails = []; return; }
    // Запасной отдал картинку, а адрес страницы подводит раз за разом — дальше сначала через запасной.
    imgMainFails = imgMainFails.filter(function (t) { return now - t < CP.IMG_SWITCH_WINDOW; });
    if (cur === 0 && imgMainFails.length >= CP.IMG_SWITCH_FAILS) imgSetDoor(door, now);
    return;
  }
  if (door === 0) {
    imgMainFails.push(now);
    if (imgMainFails.length > 20) imgMainFails.shift();
    return;
  }
  imgBadUntil[door] = now + CP.IMG_BAD_MS;
  if (door === cur) imgSetDoor(0, now);       // рабочий запасной подвёл — назад на адрес страницы
};
/* Загрузить картинку через двери. load(адрес, done) пробует один адрес и зовёт done(удалось, что-угодно) — ровно
 * один раз (в том числе по своему сроку). cb(адрес, который загрузился, что-угодно) или cb(null) — не пришла ни
 * через одну дверь. Чужая картинка — одна попытка как есть. */
CP.imgTry = function (url, load, cb) {
  if (CP.imgPath(url) === null) {
    load(url, function (ok, x) { cb(ok ? url : null, x); });
    return;
  }
  var order = CP.imgOrder(), i = 0;
  (function go() {
    if (i >= order.length) { cb(null); return; }
    var door = order[i++], u = CP.imgVia(url, door);
    load(u, function (ok, x) {
      CP.imgDoorResult(door, ok);
      if (ok) cb(u, x); else go();
    });
  })();
};

/* Канал в настройках (15.11, Kick): логин Twitch как был («buster») или
 * «kick:имя» — канал Kick. Одно поле на всё: старые ссылки, короткие ссылки,
 * «ещё каналы» и &active= живут как прежде. Имя Kick — как в адресе
 * kick.com/имя (буквы, цифры, «_» и «-»). */
CP.KICK_PREFIX = "kick:";
/* YouTube (18.11): «yt:<цель>» — номер трансляции (11 знаков, регистр важен), «@имя» канала или номер канала
 * «UC…». Для канала сервер сам находит каждый новый эфир — такую ссылку можно поставить в OBS навсегда. */
CP.YT_PREFIX = "yt:";
CP.chan = function (v) {
  v = String(v || "");
  if (v.indexOf(CP.KICK_PREFIX) === 0) return { platform: "kick", name: v.slice(CP.KICK_PREFIX.length) };
  if (v.indexOf(CP.YT_PREFIX) === 0) return { platform: "youtube", name: v.slice(CP.YT_PREFIX.length) };
  return { platform: "twitch", name: v };
};
/* Цель YouTube из того, что вставили: ссылка на трансляцию (watch?v=, youtu.be/, /live/…, live_chat?v=), на канал
 * (/@имя, /channel/UC…), «yt:…» или — если у поля выбран YouTube — номер трансляции, @имя, UC…. null — это не
 * YouTube, "" — YouTube, но разобрать нельзя. Имя канала — без учёта регистра (как у YouTube). */
CP.ytTarget = function (raw, platform) {
  var v = String(raw || "").trim(), m;
  if ((m = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*&)?v=|live\/|shorts\/|embed\/|live_chat\?(?:[^#]*&)?v=))([A-Za-z0-9_-]{11})/i.exec(v))) return m[1];
  if ((m = /youtube\.com\/channel\/(UC[A-Za-z0-9_-]{22})/.exec(v))) return m[1];
  if ((m = /youtube\.com\/(@[^\/?#\s]{3,300})/i.exec(v))) {
    var hn = m[1];
    try { hn = decodeURIComponent(hn); } catch (e) { /* битый адрес — как есть */ }
    return CP.ytTarget(hn, "youtube");
  }
  if (v.toLowerCase().indexOf(CP.YT_PREFIX) === 0) { v = v.slice(CP.YT_PREFIX.length).trim(); platform = "youtube"; }
  else if (platform !== "youtube") return null;
  if (/^UC[A-Za-z0-9_-]{22}$/.test(v)) return v;
  // 11 знаков с заглавной, цифрой, «-» или «_» — номер трансляции; остальное — имя канала.
  if (/^[A-Za-z0-9_-]{11}$/.test(v) && /[A-Z0-9_-]/.test(v)) return v;
  v = v.replace(/^@+/, "").toLowerCase();
  return /^[\p{L}\p{N}._-]{3,30}$/u.test(v) ? "@" + v : "";
};
/* Привести канал к виду настроек. Понимает логин, #логин, @логин, ссылки
 * twitch.tv/… и kick.com/…, «kick:имя». platform — какую площадку считать,
 * если по самому тексту не видно (поле с выбором площадки на сайте). */
CP.normChan = function (raw, platform) {
  var v = String(raw || "").trim();
  var m;
  var yt = CP.ytTarget(v, platform);           // YouTube (18.11) — до приведения к строчным: в номерах важен регистр
  if (yt !== null) return yt ? CP.YT_PREFIX + yt : "";
  if ((m = /kick\.com\/(?:popout\/)?([A-Za-z0-9_-]+)/i.exec(v))) { v = m[1]; platform = "kick"; }
  else if ((m = /twitch\.tv\/(?:popout\/)?([A-Za-z0-9_]+)/i.exec(v))) { v = m[1]; platform = "twitch"; }
  else if (v.toLowerCase().indexOf(CP.KICK_PREFIX) === 0) { v = v.slice(CP.KICK_PREFIX.length); platform = "kick"; }
  v = v.toLowerCase().replace(/^[#@]+/, "");
  if (platform === "kick") {
    v = v.replace(/[^a-z0-9_-]/g, "").replace(/^[-_]+/, "").slice(0, 30);
    return v ? CP.KICK_PREFIX + v : "";
  }
  return v.replace(/[^a-z0-9_]/g, "").slice(0, 25);
};

/* Элемент DOM. Текст — ТОЛЬКО через textContent: пользовательские данные
 * никогда не попадают в разметку. */
CP.el = function (tag, cls, text) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

CP.clamp = function (v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; };

CP.sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

/* Пауза переподключения: РОВНЫЕ 5–10 секунд со случайным разбросом (решение
 * владельца 25.09.2026). Не нарастающая: у стримера просто лагает интернет, и
 * чат обязан вернуться сам, как только сеть вернулась, — а не сидеть в
 * минутной паузе. Разброс нужен, чтобы после сбоя сервера сотни чатов не
 * ломились обратно в одну и ту же секунду. Аргументы оставлены ради
 * совместимости вызовов и ни на что не влияют. */
CP.backoff = function () {
  return 5000 + Math.round(Math.random() * 5000);
};

/* Сеть вернулась (событие браузера) — переподключаемся сразу, не дожидаясь
 * паузы. Подписчики: клиенты сокетов. */
CP.onlineHooks = [];
window.addEventListener("online", function () {
  CP.onlineHooks.forEach(function (fn) { try { fn(); } catch (e) { /* мимо */ } });
});

/* Самовосстанавливающееся соединение WebSocket (7TV, BTTV, наш сервер).
 *
 * opts: url (строка или функция), onopen(ws), onmessage(ev, ws),
 *       silence — через сколько мс тишины считать соединение мёртвым (0 — не
 *       следить: у сервиса нет своего пульса).
 * Правила (решение владельца): чат восстанавливается САМ, без ручных действий:
 *  • «зависла» попытка подключиться — через 15 с бросаем и пробуем заново;
 *  • тишина дольше silence — соединение считаем мёртвым;
 *  • пауза между попытками — ровные 5–10 с; вернулась сеть — сразу. */
CP.LiveSocket = function (opts) {
  this.o = opts;
  this.ws = null;
  this.retryTimer = 0;
  this.last = 0;
  this.connectAt = 0;
  this.closed = false;
  var self = this;
  CP.onlineHooks.push(function () { self.kick(); });
  this.watchTimer = setInterval(function () { self._check(); }, 5000);
  this.connect();
};
CP.LiveSocket.prototype.connect = function () {
  if (this.closed || (this.ws && this.ws.readyState <= 1)) return;
  var self = this;
  var url = typeof this.o.url === "function" ? this.o.url() : this.o.url;
  var ws, door = CP.wsDoorOf(url), opened = false;
  this.door = door;
  try { ws = new WebSocket(url); } catch (e) { return this._retry(CP.wsDoorFailed(door)); }
  this.ws = ws;
  this.connectAt = Date.now();
  ws.onopen = function () {
    opened = true;
    self.last = Date.now();
    if (self.o.onopen) self.o.onopen(ws);
  };
  ws.onmessage = function (ev) {
    self.last = Date.now();
    if (self.o.onmessage) self.o.onmessage(ev, ws);
  };
  ws.onclose = function () {
    var fast = !opened && CP.wsDoorFailed(door);   // не открылся — наши сокеты пробуют следующую дверь
    if (self.ws !== ws) return;
    self.ws = null;
    self._retry(fast);
  };
  ws.onerror = function () { /* закрытие придёт следом */ };
};
CP.LiveSocket.prototype._retry = function (fast) {
  if (this.closed || this.retryTimer) return;
  var self = this;
  this.retryTimer = setTimeout(function () {
    self.retryTimer = 0;
    self.connect();
  }, fast ? CP.WS_FAST_MS : CP.backoff());
};
CP.LiveSocket.prototype.drop = function (fast) {
  var ws = this.ws;
  this.ws = null;
  if (ws) {
    ws.onclose = null; ws.onmessage = null;
    try { ws.close(); } catch (e) { /* уже */ }
  }
  this._retry(fast);
};
CP.LiveSocket.prototype._check = function () {
  var ws = this.ws, now = Date.now();
  if (!ws) return;
  if (ws.readyState === 0 && now - this.connectAt > 15000) return this.drop(CP.wsDoorFailed(this.door));
  if (ws.readyState === 1 && this.o.silence && now - this.last > this.o.silence) return this.drop();
};
CP.LiveSocket.prototype.kick = function () {
  if (this.closed) return;
  if (this.ws) return;              // живое или подключается — не трогаем
  clearTimeout(this.retryTimer);
  this.retryTimer = 0;
  this.connect();
};
CP.LiveSocket.prototype.reconnect = function () { this.drop(); this.kick(); };
CP.LiveSocket.prototype.send = function (obj) {
  if (this.ws && this.ws.readyState === 1) this.ws.send(typeof obj === "string" ? obj : JSON.stringify(obj));
};
CP.LiveSocket.prototype.close = function () {
  this.closed = true;
  clearInterval(this.watchTimer);
  clearTimeout(this.retryTimer);
  if (this.ws) { this.ws.onclose = null; try { this.ws.close(); } catch (e) { /* нет */ } }
};

/* fetch JSON с таймаутом. null — не вышло (сеть, код, разбор).
 * opts.missingOk: 404 — не сбой, а «нет такого» → {} (у канала нет смайликов
 * 7TV/BTTV/FFZ). Так сбой (повторить позже) отличается от отсутствия. */
CP.fetchJSON = function (url, opts) {
  opts = opts || {};
  var ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
  var timer = ctl ? setTimeout(function () { ctl.abort(); }, opts.timeout || 12000) : 0;
  // Внешняя отмена (opts.signal): запрос стал не нужен — не докачивать.
  if (ctl && opts.signal) {
    if (opts.signal.aborted) ctl.abort();
    else opts.signal.addEventListener("abort", function () { ctl.abort(); });
  }
  var init = { method: opts.method || "GET", signal: ctl ? ctl.signal : undefined,
               headers: opts.headers || {} };
  if (opts.body !== undefined) {
    init.body = typeof opts.body === "string" ? opts.body : JSON.stringify(opts.body);
    init.headers["Content-Type"] = "application/json";
  }
  // ⚠️Таймер снимаем, когда тело ДОЧИТАНО, а не когда пришли заголовки: иначе
  // «замёрзшее» после первых килобайт скачивание (у стримеров из РФ с 7TV это
  // бывает) висело вечно — чат так и оставался на заставке, а запасной путь
  // через зеркало не включался.
  return fetch(url, init).then(function (r) {
    if (r.status === 404 && opts.missingOk) { clearTimeout(timer); return {}; }
    if (!r.ok) { clearTimeout(timer); return null; }
    return r.json().then(function (j) { clearTimeout(timer); return j; });
  }).catch(function () { clearTimeout(timer); return null; });
};

/* Публичное API нашего сервера (path — после /api/v1) через двери (22.11.2026): адрес страницы в волну
 * «проверки браузера» хостера не ответил — тот же запрос через ws.rish098.xyz, затем ws.chat.eblo.id (порядок —
 * CP.IMG_DOORS). Только /api/v1/: у него открытый CORS; внутренние адреса (/chat/internal) с другой двери
 * страница не прочтёт. null — не ответила ни одна дверь. */
CP.apiJSON = function (path, opts) {
  var i = 0;
  return (function next() {
    var base = CP.IMG_DOORS[i++];
    return CP.fetchJSON(base + "/api/v1" + path, opts).then(function (d) {
      return d !== null || i >= CP.IMG_DOORS.length ? d : next();
    });
  })();
};

/* Есть ли канал на Twitch или Kick («kick:имя») — для предупреждения на
 * страницах настройки: true / false / null — не знаем (нет связи, предел
 * запросов; при разработке на localhost прослойка отдаёт «не найдено» без
 * CORS — тоже null). */
CP.channelExists = function (login) {
  var c = CP.chan(login);
  var path = c.platform === "kick" ? "/kick/channel/" : c.platform === "youtube" ? "/youtube/channel/" : "/twitch/channel/";
  return fetch(CP.OWN + path + encodeURIComponent(c.name)).then(function (r) {
    return r.ok ? true : r.status === 404 ? false : null;
  }, function () { return null; });
};

/* Всплывающая памятка (<details>) закрывается щелчком мимо неё и по Esc.
 * Щелчок в окне предпросмотра (iframe) до страницы не доходит — ловим уход
 * фокуса из окна страницы. */
CP.closeOnOutside = function (det) {
  if (!det) return;
  var close = function () { det.open = false; };
  document.addEventListener("click", function (e) { if (det.open && !det.contains(e.target)) close(); });
  document.addEventListener("keydown", function (e) {
    if (det.open && e.key === "Escape") { close(); det.querySelector("summary").focus(); }
  });
  window.addEventListener("blur", function () { if (det.open) close(); });
};

/* Кнопка «Перетащить в OBS». Ссылку, брошенную в окно OBS, он сам делает
 * источником «Браузер» (спросив подтверждение); имя и размер берёт из
 * layer-name / layer-width / layer-height и вырезает их из адреса
 * (obs-studio: frontend/widgets/OBSBasic_Dropfiles.cpp, AddDropURL). Открыть
 * OBS ссылкой нельзя — своего типа ссылок он в системе не регистрирует.
 * Адрес собирается прямо перед перетаскиванием: настройки могли поменяться.
 * get() → {url, name, w, h} или null (ссылки ещё нет). */
CP.obsDrag = function (el, get) {
  var fill = function () {
    var d = get();
    if (!d || !d.url) { el.removeAttribute("href"); el.setAttribute("aria-disabled", "true"); return; }
    el.removeAttribute("aria-disabled");
    el.href = d.url + (d.url.indexOf("?") < 0 ? "?" : "&") + "layer-name=" + encodeURIComponent(d.name) +
      "&layer-width=" + Math.round(d.w) + "&layer-height=" + Math.round(d.h);
  };
  ["mousedown", "touchstart", "focus", "mouseenter"].forEach(function (ev) { el.addEventListener(ev, fill); });
  var label = "", t = 0;
  el.addEventListener("click", function (e) {
    e.preventDefault();  // это не переход, а то, что тянут мышью
    if (!el.getAttribute("href")) return;
    // Надпись берём в момент нажатия: язык страницы мог смениться.
    if (!t) label = el.textContent;
    el.textContent = CP.page.t("Тяните в окно OBS", "Drag it into the OBS window");
    clearTimeout(t);
    t = setTimeout(function () { t = 0; el.textContent = label; }, 2200);
  });
  fill();
  return fill;
};

/* Ограниченный кэш: самые давние записи вытесняются. Нужен всем словарям
 * «по зрителю» — иначе на долгом стриме они растут без конца. */
CP.LRU = function (max) {
  this.max = max;
  this.map = new Map();
};
CP.LRU.prototype.get = function (k) {
  if (!this.map.has(k)) return undefined;
  var v = this.map.get(k);
  this.map.delete(k);
  this.map.set(k, v);
  return v;
};
CP.LRU.prototype.has = function (k) { return this.map.has(k); };
CP.LRU.prototype.set = function (k, v) {
  if (this.map.has(k)) this.map.delete(k);
  this.map.set(k, v);
  if (this.map.size > this.max) this.map.delete(this.map.keys().next().value);
  return this;
};
CP.LRU.prototype.delete = function (k) { return this.map.delete(k); };

/* Кодпоинты строки. Позиции эмоутов Twitch и гифок — В КОДПОИНТАХ, а не в
 * символах JS: эмодзи и редкие символы занимают две «половинки». Из-за
 * путаницы в этом у исходника пропадали эмоуты после эмодзи. */
CP.codepoints = function (s) { return Array.from(s); };

/* localStorage может быть недоступен (частный режим, запрет в OBS). */
CP.store = {
  get: function (k) {
    try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; }
    catch (e) { return null; }
  },
  set: function (k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* нет места */ }
  },
};

/* Язык страниц настройки (/chat/, /chat/polls/, /chat/api/) — решение
 * владельца 25.09: язык виджета = язык страницы, чтобы ими мог пользоваться
 * и тот, кто не знает русского. Один на все страницы (cp.site.lang):
 * переключил на одной — остальные открываются так же. По умолчанию русский.
 *  • Надписи в разметке: русский текст — как есть, английский — в атрибутах
 *    data-en (текст элемента), data-en-placeholder / -title / -aria-label.
 *    Меняется только текст, элементы не пересоздаются (их заполняют скрипты).
 *  • Текст из скриптов — CP.page.t("по-русски", "in English"); кто рисует
 *    надписи сам, подписывается на смену языка (CP.page.on).
 *  • Переключатель в шапке: .lang-switch [data-lang]. */
CP.page = (function () {
  var KEY = "cp.site.lang", ATTRS = ["placeholder", "title", "aria-label"];
  var ru = new WeakMap(), listeners = [];
  var P = { lang: "ru" };
  P.t = function (ruText, enText) { return P.lang === "en" ? enText : ruText; };
  P.saved = function () { var v = CP.store.get(KEY); return v === "en" || v === "ru" ? v : null; };
  P.on = function (fn) { listeners.push(fn); };
  function applyStatic(lang) {
    var sel = "[data-en]" + ATTRS.map(function (a) { return ",[data-en-" + a + "]"; }).join("");
    Array.prototype.forEach.call(document.querySelectorAll(sel), function (el) {
      var orig = ru.get(el);
      if (!orig) {
        orig = { text: el.hasAttribute("data-en") ? el.textContent : null };
        ATTRS.forEach(function (a) { orig[a] = el.getAttribute(a); });
        ru.set(el, orig);
      }
      if (orig.text !== null) el.textContent = lang === "en" ? el.getAttribute("data-en") : orig.text;
      ATTRS.forEach(function (a) {
        if (!el.hasAttribute("data-en-" + a)) return;
        var v = lang === "en" ? el.getAttribute("data-en-" + a) : orig[a];
        if (v == null) el.removeAttribute(a); else el.setAttribute(a, v);
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll(".lang-switch [data-lang]"), function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang));
    });
  }
  /* Поставить язык страницы. force — перерисовать, даже если он тот же
   * (первый запуск: разметка ещё русская). */
  P.set = function (lang, force) {
    lang = lang === "en" ? "en" : "ru";
    var changed = lang !== P.lang;
    P.lang = lang;
    CP.store.set(KEY, lang);
    document.documentElement.lang = lang;
    if (!changed && !force) return;
    applyStatic(lang);
    listeners.forEach(function (fn) { try { fn(lang); } catch (e) { console.error(e); } });
  };
  /* Кнопки RU / EN в шапке: onPick(lang) — страница сама решает, что ещё
   * поменять (на странице чата язык — это ещё и настройка виджета). */
  P.bindSwitch = function (onPick) {
    Array.prototype.forEach.call(document.querySelectorAll(".lang-switch [data-lang]"), function (b) {
      b.addEventListener("click", function () { onPick(b.getAttribute("data-lang")); });
    });
  };
  return P;
})();

/* Цвет #rrggbb → [r,g,b]; поддерживает и #rgb. null — не цвет. */
CP.parseHex = function (c) {
  if (typeof c !== "string") return null;
  var m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c.trim());
  if (!m) return null;
  var h = m[1];
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
};
CP.hex = function (rgb) {
  return "#" + rgb.map(function (v) {
    v = CP.clamp(Math.round(v), 0, 255);
    return (v < 16 ? "0" : "") + v.toString(16);
  }).join("");
};
CP.mixHex = function (a, b, k) {
  var x = CP.parseHex(a), y = CP.parseHex(b);
  if (!x || !y) return a;
  k = CP.clamp(k, 0, 1);
  return CP.hex([0, 1, 2].map(function (i) { return x[i] + (y[i] - x[i]) * k; }));
};

/* Относительная яркость по WCAG. */
CP.luminance = function (rgb) {
  var c = rgb.map(function (v) {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};

/* «Читаемый» цвет ника (настройка readable): тёмный ник на тёмном фоне
 * осветляется, пока контраст с #18181b не станет достаточным. Тот же фон, что
 * и у исходника, поэтому старые ссылки выглядят так же. */
CP.readableColor = function (hex) {
  var rgb = CP.parseHex(hex);
  if (!rgb) return hex;
  var bg = CP.luminance([24, 24, 27]);
  var contrast = function (c) { return (CP.luminance(c) + 0.05) / (bg + 0.05); };
  var cur = rgb;
  for (var i = 0; i < 20 && contrast(cur) < 4.5; i++) {
    cur = cur.map(function (v) { return v + (255 - v) * 0.15; });
  }
  return CP.hex(cur);
};

/* Цвет ника по умолчанию (как у Twitch для зрителей без выбранного цвета). */
CP.DEFAULT_COLORS = ["#FF0000", "#0000FF", "#008000", "#B22222", "#FF7F50",
  "#9ACD32", "#FF4500", "#2E8B57", "#DAA520", "#D2691E", "#5F9EA0",
  "#1E90FF", "#FF69B4", "#8A2BE2", "#00FF7F"];
CP.defaultColor = function (login) {
  var n = 0;
  for (var i = 0; i < login.length; i++) n = (n * 31 + login.charCodeAt(i)) >>> 0;
  return CP.DEFAULT_COLORS[n % CP.DEFAULT_COLORS.length];
};

/* Поддерживает ли браузер возможность CSS (для запасных путей). */
CP.supports = function (prop, val) {
  try { return !!(window.CSS && CSS.supports && CSS.supports(prop, val)); }
  catch (e) { return false; }
};

/* Однократная регистрация анимируемых переменных CSS (@property, Chromium 85+).
 * Без неё анимация пейнтов (вращение, перелив, пульс) превращается в
 * неподвижный пейнт — это запасной путь, не поломка. */
CP.registerProps = function () {
  if (CP._propsDone) return CP._props;
  CP._propsDone = true;
  CP._props = false;
  if (!window.CSS || typeof CSS.registerProperty !== "function") return false;
  try {
    CSS.registerProperty({ name: "--cp-t", syntax: "<number>", inherits: false, initialValue: "0" });
    CSS.registerProperty({ name: "--cp-k", syntax: "<number>", inherits: false, initialValue: "1" });
    CSS.registerProperty({ name: "--cp-a", syntax: "<angle>", inherits: false, initialValue: "0deg" });
    CP._props = true;
  } catch (e) {
    // Уже зарегистрированы (горячая перезагрузка) — это не беда.
    CP._props = true;
  }
  return CP._props;
};

/* ==== generated: Twemoji ==== */
CP.TWEMOJI = {"1f004":1,"1f0cf":1,"1f170":1,"1f171":1,"1f17e":1,"1f17f":1,"1f18e":1,"1f191":1,"1f192":1,"1f193":1,"1f194":1,"1f195":1,"1f196":1,"1f197":1,"1f198":1,"1f199":1,"1f19a":1,"1f1e6-1f1e8":1,"1f1e6-1f1e9":1,"1f1e6-1f1ea":1,"1f1e6-1f1eb":1,"1f1e6-1f1ec":1,"1f1e6-1f1ee":1,"1f1e6-1f1f1":1,"1f1e6-1f1f2":1,"1f1e6-1f1f4":1,"1f1e6-1f1f6":1,"1f1e6-1f1f7":1,"1f1e6-1f1f8":1,"1f1e6-1f1f9":1,"1f1e6-1f1fa":1,"1f1e6-1f1fc":1,"1f1e6-1f1fd":1,"1f1e6-1f1ff":1,"1f1e6":1,"1f1e7-1f1e6":1,"1f1e7-1f1e7":1,"1f1e7-1f1e9":1,"1f1e7-1f1ea":1,"1f1e7-1f1eb":1,"1f1e7-1f1ec":1,"1f1e7-1f1ed":1,"1f1e7-1f1ee":1,"1f1e7-1f1ef":1,"1f1e7-1f1f1":1,"1f1e7-1f1f2":1,"1f1e7-1f1f3":1,"1f1e7-1f1f4":1,"1f1e7-1f1f6":1,"1f1e7-1f1f7":1,"1f1e7-1f1f8":1,"1f1e7-1f1f9":1,"1f1e7-1f1fb":1,"1f1e7-1f1fc":1,"1f1e7-1f1fe":1,"1f1e7-1f1ff":1,"1f1e7":1,"1f1e8-1f1e6":1,"1f1e8-1f1e8":1,"1f1e8-1f1e9":1,"1f1e8-1f1eb":1,"1f1e8-1f1ec":1,"1f1e8-1f1ed":1,"1f1e8-1f1ee":1,"1f1e8-1f1f0":1,"1f1e8-1f1f1":1,"1f1e8-1f1f2":1,"1f1e8-1f1f3":1,"1f1e8-1f1f4":1,"1f1e8-1f1f5":1,"1f1e8-1f1f7":1,"1f1e8-1f1fa":1,"1f1e8-1f1fb":1,"1f1e8-1f1fc":1,"1f1e8-1f1fd":1,"1f1e8-1f1fe":1,"1f1e8-1f1ff":1,"1f1e8":1,"1f1e9-1f1ea":1,"1f1e9-1f1ec":1,"1f1e9-1f1ef":1,"1f1e9-1f1f0":1,"1f1e9-1f1f2":1,"1f1e9-1f1f4":1,"1f1e9-1f1ff":1,"1f1e9":1,"1f1ea-1f1e6":1,"1f1ea-1f1e8":1,"1f1ea-1f1ea":1,"1f1ea-1f1ec":1,"1f1ea-1f1ed":1,"1f1ea-1f1f7":1,"1f1ea-1f1f8":1,"1f1ea-1f1f9":1,"1f1ea-1f1fa":1,"1f1ea":1,"1f1eb-1f1ee":1,"1f1eb-1f1ef":1,"1f1eb-1f1f0":1,"1f1eb-1f1f2":1,"1f1eb-1f1f4":1,"1f1eb-1f1f7":1,"1f1eb":1,"1f1ec-1f1e6":1,"1f1ec-1f1e7":1,"1f1ec-1f1e9":1,"1f1ec-1f1ea":1,"1f1ec-1f1eb":1,"1f1ec-1f1ec":1,"1f1ec-1f1ed":1,"1f1ec-1f1ee":1,"1f1ec-1f1f1":1,"1f1ec-1f1f2":1,"1f1ec-1f1f3":1,"1f1ec-1f1f5":1,"1f1ec-1f1f6":1,"1f1ec-1f1f7":1,"1f1ec-1f1f8":1,"1f1ec-1f1f9":1,"1f1ec-1f1fa":1,"1f1ec-1f1fc":1,"1f1ec-1f1fe":1,"1f1ec":1,"1f1ed-1f1f0":1,"1f1ed-1f1f2":1,"1f1ed-1f1f3":1,"1f1ed-1f1f7":1,"1f1ed-1f1f9":1,"1f1ed-1f1fa":1,"1f1ed":1,"1f1ee-1f1e8":1,"1f1ee-1f1e9":1,"1f1ee-1f1ea":1,"1f1ee-1f1f1":1,"1f1ee-1f1f2":1,"1f1ee-1f1f3":1,"1f1ee-1f1f4":1,"1f1ee-1f1f6":1,"1f1ee-1f1f7":1,"1f1ee-1f1f8":1,"1f1ee-1f1f9":1,"1f1ee":1,"1f1ef-1f1ea":1,"1f1ef-1f1f2":1,"1f1ef-1f1f4":1,"1f1ef-1f1f5":1,"1f1ef":1,"1f1f0-1f1ea":1,"1f1f0-1f1ec":1,"1f1f0-1f1ed":1,"1f1f0-1f1ee":1,"1f1f0-1f1f2":1,"1f1f0-1f1f3":1,"1f1f0-1f1f5":1,"1f1f0-1f1f7":1,"1f1f0-1f1fc":1,"1f1f0-1f1fe":1,"1f1f0-1f1ff":1,"1f1f0":1,"1f1f1-1f1e6":1,"1f1f1-1f1e7":1,"1f1f1-1f1e8":1,"1f1f1-1f1ee":1,"1f1f1-1f1f0":1,"1f1f1-1f1f7":1,"1f1f1-1f1f8":1,"1f1f1-1f1f9":1,"1f1f1-1f1fa":1,"1f1f1-1f1fb":1,"1f1f1-1f1fe":1,"1f1f1":1,"1f1f2-1f1e6":1,"1f1f2-1f1e8":1,"1f1f2-1f1e9":1,"1f1f2-1f1ea":1,"1f1f2-1f1eb":1,"1f1f2-1f1ec":1,"1f1f2-1f1ed":1,"1f1f2-1f1f0":1,"1f1f2-1f1f1":1,"1f1f2-1f1f2":1,"1f1f2-1f1f3":1,"1f1f2-1f1f4":1,"1f1f2-1f1f5":1,"1f1f2-1f1f6":1,"1f1f2-1f1f7":1,"1f1f2-1f1f8":1,"1f1f2-1f1f9":1,"1f1f2-1f1fa":1,"1f1f2-1f1fb":1,"1f1f2-1f1fc":1,"1f1f2-1f1fd":1,"1f1f2-1f1fe":1,"1f1f2-1f1ff":1,"1f1f2":1,"1f1f3-1f1e6":1,"1f1f3-1f1e8":1,"1f1f3-1f1ea":1,"1f1f3-1f1eb":1,"1f1f3-1f1ec":1,"1f1f3-1f1ee":1,"1f1f3-1f1f1":1,"1f1f3-1f1f4":1,"1f1f3-1f1f5":1,"1f1f3-1f1f7":1,"1f1f3-1f1fa":1,"1f1f3-1f1ff":1,"1f1f3":1,"1f1f4-1f1f2":1,"1f1f4":1,"1f1f5-1f1e6":1,"1f1f5-1f1ea":1,"1f1f5-1f1eb":1,"1f1f5-1f1ec":1,"1f1f5-1f1ed":1,"1f1f5-1f1f0":1,"1f1f5-1f1f1":1,"1f1f5-1f1f2":1,"1f1f5-1f1f3":1,"1f1f5-1f1f7":1,"1f1f5-1f1f8":1,"1f1f5-1f1f9":1,"1f1f5-1f1fc":1,"1f1f5-1f1fe":1,"1f1f5":1,"1f1f6-1f1e6":1,"1f1f6":1,"1f1f7-1f1ea":1,"1f1f7-1f1f4":1,"1f1f7-1f1f8":1,"1f1f7-1f1fa":1,"1f1f7-1f1fc":1,"1f1f7":1,"1f1f8-1f1e6":1,"1f1f8-1f1e7":1,"1f1f8-1f1e8":1,"1f1f8-1f1e9":1,"1f1f8-1f1ea":1,"1f1f8-1f1ec":1,"1f1f8-1f1ed":1,"1f1f8-1f1ee":1,"1f1f8-1f1ef":1,"1f1f8-1f1f0":1,"1f1f8-1f1f1":1,"1f1f8-1f1f2":1,"1f1f8-1f1f3":1,"1f1f8-1f1f4":1,"1f1f8-1f1f7":1,"1f1f8-1f1f8":1,"1f1f8-1f1f9":1,"1f1f8-1f1fb":1,"1f1f8-1f1fd":1,"1f1f8-1f1fe":1,"1f1f8-1f1ff":1,"1f1f8":1,"1f1f9-1f1e6":1,"1f1f9-1f1e8":1,"1f1f9-1f1e9":1,"1f1f9-1f1eb":1,"1f1f9-1f1ec":1,"1f1f9-1f1ed":1,"1f1f9-1f1ef":1,"1f1f9-1f1f0":1,"1f1f9-1f1f1":1,"1f1f9-1f1f2":1,"1f1f9-1f1f3":1,"1f1f9-1f1f4":1,"1f1f9-1f1f7":1,"1f1f9-1f1f9":1,"1f1f9-1f1fb":1,"1f1f9-1f1fc":1,"1f1f9-1f1ff":1,"1f1f9":1,"1f1fa-1f1e6":1,"1f1fa-1f1ec":1,"1f1fa-1f1f2":1,"1f1fa-1f1f3":1,"1f1fa-1f1f8":1,"1f1fa-1f1fe":1,"1f1fa-1f1ff":1,"1f1fa":1,"1f1fb-1f1e6":1,"1f1fb-1f1e8":1,"1f1fb-1f1ea":1,"1f1fb-1f1ec":1,"1f1fb-1f1ee":1,"1f1fb-1f1f3":1,"1f1fb-1f1fa":1,"1f1fb":1,"1f1fc-1f1eb":1,"1f1fc-1f1f8":1,"1f1fc":1,"1f1fd-1f1f0":1,"1f1fd":1,"1f1fe-1f1ea":1,"1f1fe-1f1f9":1,"1f1fe":1,"1f1ff-1f1e6":1,"1f1ff-1f1f2":1,"1f1ff-1f1fc":1,"1f1ff":1,"1f201":1,"1f202":1,"1f21a":1,"1f22f":1,"1f232":1,"1f233":1,"1f234":1,"1f235":1,"1f236":1,"1f237":1,"1f238":1,"1f239":1,"1f23a":1,"1f250":1,"1f251":1,"1f300":1,"1f301":1,"1f302":1,"1f303":1,"1f304":1,"1f305":1,"1f306":1,"1f307":1,"1f308":1,"1f309":1,"1f30a":1,"1f30b":1,"1f30c":1,"1f30d":1,"1f30e":1,"1f30f":1,"1f310":1,"1f311":1,"1f312":1,"1f313":1,"1f314":1,"1f315":1,"1f316":1,"1f317":1,"1f318":1,"1f319":1,"1f31a":1,"1f31b":1,"1f31c":1,"1f31d":1,"1f31e":1,"1f31f":1,"1f320":1,"1f321":1,"1f324":1,"1f325":1,"1f326":1,"1f327":1,"1f328":1,"1f329":1,"1f32a":1,"1f32b":1,"1f32c":1,"1f32d":1,"1f32e":1,"1f32f":1,"1f330":1,"1f331":1,"1f332":1,"1f333":1,"1f334":1,"1f335":1,"1f336":1,"1f337":1,"1f338":1,"1f339":1,"1f33a":1,"1f33b":1,"1f33c":1,"1f33d":1,"1f33e":1,"1f33f":1,"1f340":1,"1f341":1,"1f342":1,"1f343":1,"1f344":1,"1f345":1,"1f346":1,"1f347":1,"1f348":1,"1f349":1,"1f34a":1,"1f34b":1,"1f34c":1,"1f34d":1,"1f34e":1,"1f34f":1,"1f350":1,"1f351":1,"1f352":1,"1f353":1,"1f354":1,"1f355":1,"1f356":1,"1f357":1,"1f358":1,"1f359":1,"1f35a":1,"1f35b":1,"1f35c":1,"1f35d":1,"1f35e":1,"1f35f":1,"1f360":1,"1f361":1,"1f362":1,"1f363":1,"1f364":1,"1f365":1,"1f366":1,"1f367":1,"1f368":1,"1f369":1,"1f36a":1,"1f36b":1,"1f36c":1,"1f36d":1,"1f36e":1,"1f36f":1,"1f370":1,"1f371":1,"1f372":1,"1f373":1,"1f374":1,"1f375":1,"1f376":1,"1f377":1,"1f378":1,"1f379":1,"1f37a":1,"1f37b":1,"1f37c":1,"1f37d":1,"1f37e":1,"1f37f":1,"1f380":1,"1f381":1,"1f382":1,"1f383":1,"1f384":1,"1f385-1f3fb":1,"1f385-1f3fc":1,"1f385-1f3fd":1,"1f385-1f3fe":1,"1f385-1f3ff":1,"1f385":1,"1f386":1,"1f387":1,"1f388":1,"1f389":1,"1f38a":1,"1f38b":1,"1f38c":1,"1f38d":1,"1f38e":1,"1f38f":1,"1f390":1,"1f391":1,"1f392":1,"1f393":1,"1f396":1,"1f397":1,"1f399":1,"1f39a":1,"1f39b":1,"1f39e":1,"1f39f":1,"1f3a0":1,"1f3a1":1,"1f3a2":1,"1f3a3":1,"1f3a4":1,"1f3a5":1,"1f3a6":1,"1f3a7":1,"1f3a8":1,"1f3a9":1,"1f3aa":1,"1f3ab":1,"1f3ac":1,"1f3ad":1,"1f3ae":1,"1f3af":1,"1f3b0":1,"1f3b1":1,"1f3b2":1,"1f3b3":1,"1f3b4":1,"1f3b5":1,"1f3b6":1,"1f3b7":1,"1f3b8":1,"1f3b9":1,"1f3ba":1,"1f3bb":1,"1f3bc":1,"1f3bd":1,"1f3be":1,"1f3bf":1,"1f3c0":1,"1f3c1":1,"1f3c2-1f3fb":1,"1f3c2-1f3fc":1,"1f3c2-1f3fd":1,"1f3c2-1f3fe":1,"1f3c2-1f3ff":1,"1f3c2":1,"1f3c3-1f3fb-200d-2640":"1f3c3-1f3fb-200d-2640-fe0f","1f3c3-1f3fb-200d-2642":"1f3c3-1f3fb-200d-2642-fe0f","1f3c3-1f3fb":1,"1f3c3-1f3fc-200d-2640":"1f3c3-1f3fc-200d-2640-fe0f","1f3c3-1f3fc-200d-2642":"1f3c3-1f3fc-200d-2642-fe0f","1f3c3-1f3fc":1,"1f3c3-1f3fd-200d-2640":"1f3c3-1f3fd-200d-2640-fe0f","1f3c3-1f3fd-200d-2642":"1f3c3-1f3fd-200d-2642-fe0f","1f3c3-1f3fd":1,"1f3c3-1f3fe-200d-2640":"1f3c3-1f3fe-200d-2640-fe0f","1f3c3-1f3fe-200d-2642":"1f3c3-1f3fe-200d-2642-fe0f","1f3c3-1f3fe":1,"1f3c3-1f3ff-200d-2640":"1f3c3-1f3ff-200d-2640-fe0f","1f3c3-1f3ff-200d-2642":"1f3c3-1f3ff-200d-2642-fe0f","1f3c3-1f3ff":1,"1f3c3-200d-2640":"1f3c3-200d-2640-fe0f","1f3c3-200d-2642":"1f3c3-200d-2642-fe0f","1f3c3":1,"1f3c4-1f3fb-200d-2640":"1f3c4-1f3fb-200d-2640-fe0f","1f3c4-1f3fb-200d-2642":"1f3c4-1f3fb-200d-2642-fe0f","1f3c4-1f3fb":1,"1f3c4-1f3fc-200d-2640":"1f3c4-1f3fc-200d-2640-fe0f","1f3c4-1f3fc-200d-2642":"1f3c4-1f3fc-200d-2642-fe0f","1f3c4-1f3fc":1,"1f3c4-1f3fd-200d-2640":"1f3c4-1f3fd-200d-2640-fe0f","1f3c4-1f3fd-200d-2642":"1f3c4-1f3fd-200d-2642-fe0f","1f3c4-1f3fd":1,"1f3c4-1f3fe-200d-2640":"1f3c4-1f3fe-200d-2640-fe0f","1f3c4-1f3fe-200d-2642":"1f3c4-1f3fe-200d-2642-fe0f","1f3c4-1f3fe":1,"1f3c4-1f3ff-200d-2640":"1f3c4-1f3ff-200d-2640-fe0f","1f3c4-1f3ff-200d-2642":"1f3c4-1f3ff-200d-2642-fe0f","1f3c4-1f3ff":1,"1f3c4-200d-2640":"1f3c4-200d-2640-fe0f","1f3c4-200d-2642":"1f3c4-200d-2642-fe0f","1f3c4":1,"1f3c5":1,"1f3c6":1,"1f3c7-1f3fb":1,"1f3c7-1f3fc":1,"1f3c7-1f3fd":1,"1f3c7-1f3fe":1,"1f3c7-1f3ff":1,"1f3c7":1,"1f3c8":1,"1f3c9":1,"1f3ca-1f3fb-200d-2640":"1f3ca-1f3fb-200d-2640-fe0f","1f3ca-1f3fb-200d-2642":"1f3ca-1f3fb-200d-2642-fe0f","1f3ca-1f3fb":1,"1f3ca-1f3fc-200d-2640":"1f3ca-1f3fc-200d-2640-fe0f","1f3ca-1f3fc-200d-2642":"1f3ca-1f3fc-200d-2642-fe0f","1f3ca-1f3fc":1,"1f3ca-1f3fd-200d-2640":"1f3ca-1f3fd-200d-2640-fe0f","1f3ca-1f3fd-200d-2642":"1f3ca-1f3fd-200d-2642-fe0f","1f3ca-1f3fd":1,"1f3ca-1f3fe-200d-2640":"1f3ca-1f3fe-200d-2640-fe0f","1f3ca-1f3fe-200d-2642":"1f3ca-1f3fe-200d-2642-fe0f","1f3ca-1f3fe":1,"1f3ca-1f3ff-200d-2640":"1f3ca-1f3ff-200d-2640-fe0f","1f3ca-1f3ff-200d-2642":"1f3ca-1f3ff-200d-2642-fe0f","1f3ca-1f3ff":1,"1f3ca-200d-2640":"1f3ca-200d-2640-fe0f","1f3ca-200d-2642":"1f3ca-200d-2642-fe0f","1f3ca":1,"1f3cb-1f3fb-200d-2640":"1f3cb-1f3fb-200d-2640-fe0f","1f3cb-1f3fb-200d-2642":"1f3cb-1f3fb-200d-2642-fe0f","1f3cb-1f3fb":1,"1f3cb-1f3fc-200d-2640":"1f3cb-1f3fc-200d-2640-fe0f","1f3cb-1f3fc-200d-2642":"1f3cb-1f3fc-200d-2642-fe0f","1f3cb-1f3fc":1,"1f3cb-1f3fd-200d-2640":"1f3cb-1f3fd-200d-2640-fe0f","1f3cb-1f3fd-200d-2642":"1f3cb-1f3fd-200d-2642-fe0f","1f3cb-1f3fd":1,"1f3cb-1f3fe-200d-2640":"1f3cb-1f3fe-200d-2640-fe0f","1f3cb-1f3fe-200d-2642":"1f3cb-1f3fe-200d-2642-fe0f","1f3cb-1f3fe":1,"1f3cb-1f3ff-200d-2640":"1f3cb-1f3ff-200d-2640-fe0f","1f3cb-1f3ff-200d-2642":"1f3cb-1f3ff-200d-2642-fe0f","1f3cb-1f3ff":1,"1f3cb-200d-2640":"1f3cb-fe0f-200d-2640-fe0f","1f3cb-200d-2642":"1f3cb-fe0f-200d-2642-fe0f","1f3cb":1,"1f3cc-1f3fb-200d-2640":"1f3cc-1f3fb-200d-2640-fe0f","1f3cc-1f3fb-200d-2642":"1f3cc-1f3fb-200d-2642-fe0f","1f3cc-1f3fb":1,"1f3cc-1f3fc-200d-2640":"1f3cc-1f3fc-200d-2640-fe0f","1f3cc-1f3fc-200d-2642":"1f3cc-1f3fc-200d-2642-fe0f","1f3cc-1f3fc":1,"1f3cc-1f3fd-200d-2640":"1f3cc-1f3fd-200d-2640-fe0f","1f3cc-1f3fd-200d-2642":"1f3cc-1f3fd-200d-2642-fe0f","1f3cc-1f3fd":1,"1f3cc-1f3fe-200d-2640":"1f3cc-1f3fe-200d-2640-fe0f","1f3cc-1f3fe-200d-2642":"1f3cc-1f3fe-200d-2642-fe0f","1f3cc-1f3fe":1,"1f3cc-1f3ff-200d-2640":"1f3cc-1f3ff-200d-2640-fe0f","1f3cc-1f3ff-200d-2642":"1f3cc-1f3ff-200d-2642-fe0f","1f3cc-1f3ff":1,"1f3cc-200d-2640":"1f3cc-fe0f-200d-2640-fe0f","1f3cc-200d-2642":"1f3cc-fe0f-200d-2642-fe0f","1f3cc":1,"1f3cd":1,"1f3ce":1,"1f3cf":1,"1f3d0":1,"1f3d1":1,"1f3d2":1,"1f3d3":1,"1f3d4":1,"1f3d5":1,"1f3d6":1,"1f3d7":1,"1f3d8":1,"1f3d9":1,"1f3da":1,"1f3db":1,"1f3dc":1,"1f3dd":1,"1f3de":1,"1f3df":1,"1f3e0":1,"1f3e1":1,"1f3e2":1,"1f3e3":1,"1f3e4":1,"1f3e5":1,"1f3e6":1,"1f3e7":1,"1f3e8":1,"1f3e9":1,"1f3ea":1,"1f3eb":1,"1f3ec":1,"1f3ed":1,"1f3ee":1,"1f3ef":1,"1f3f0":1,"1f3f3-200d-1f308":"1f3f3-fe0f-200d-1f308","1f3f3-200d-26a7":"1f3f3-fe0f-200d-26a7-fe0f","1f3f3":1,"1f3f4-200d-2620":"1f3f4-200d-2620-fe0f","1f3f4-e0067-e0062-e0065-e006e-e0067-e007f":1,"1f3f4-e0067-e0062-e0073-e0063-e0074-e007f":1,"1f3f4-e0067-e0062-e0077-e006c-e0073-e007f":1,"1f3f4":1,"1f3f5":1,"1f3f7":1,"1f3f8":1,"1f3f9":1,"1f3fa":1,"1f3fb":1,"1f3fc":1,"1f3fd":1,"1f3fe":1,"1f3ff":1,"1f400":1,"1f401":1,"1f402":1,"1f403":1,"1f404":1,"1f405":1,"1f406":1,"1f407":1,"1f408-200d-2b1b":1,"1f408":1,"1f409":1,"1f40a":1,"1f40b":1,"1f40c":1,"1f40d":1,"1f40e":1,"1f40f":1,"1f410":1,"1f411":1,"1f412":1,"1f413":1,"1f414":1,"1f415-200d-1f9ba":1,"1f415":1,"1f416":1,"1f417":1,"1f418":1,"1f419":1,"1f41a":1,"1f41b":1,"1f41c":1,"1f41d":1,"1f41e":1,"1f41f":1,"1f420":1,"1f421":1,"1f422":1,"1f423":1,"1f424":1,"1f425":1,"1f426-200d-2b1b":1,"1f426":1,"1f427":1,"1f428":1,"1f429":1,"1f42a":1,"1f42b":1,"1f42c":1,"1f42d":1,"1f42e":1,"1f42f":1,"1f430":1,"1f431":1,"1f432":1,"1f433":1,"1f434":1,"1f435":1,"1f436":1,"1f437":1,"1f438":1,"1f439":1,"1f43a":1,"1f43b-200d-2744":"1f43b-200d-2744-fe0f","1f43b":1,"1f43c":1,"1f43d":1,"1f43e":1,"1f43f":1,"1f440":1,"1f441-200d-1f5e8":1,"1f441":1,"1f442-1f3fb":1,"1f442-1f3fc":1,"1f442-1f3fd":1,"1f442-1f3fe":1,"1f442-1f3ff":1,"1f442":1,"1f443-1f3fb":1,"1f443-1f3fc":1,"1f443-1f3fd":1,"1f443-1f3fe":1,"1f443-1f3ff":1,"1f443":1,"1f444":1,"1f445":1,"1f446-1f3fb":1,"1f446-1f3fc":1,"1f446-1f3fd":1,"1f446-1f3fe":1,"1f446-1f3ff":1,"1f446":1,"1f447-1f3fb":1,"1f447-1f3fc":1,"1f447-1f3fd":1,"1f447-1f3fe":1,"1f447-1f3ff":1,"1f447":1,"1f448-1f3fb":1,"1f448-1f3fc":1,"1f448-1f3fd":1,"1f448-1f3fe":1,"1f448-1f3ff":1,"1f448":1,"1f449-1f3fb":1,"1f449-1f3fc":1,"1f449-1f3fd":1,"1f449-1f3fe":1,"1f449-1f3ff":1,"1f449":1,"1f44a-1f3fb":1,"1f44a-1f3fc":1,"1f44a-1f3fd":1,"1f44a-1f3fe":1,"1f44a-1f3ff":1,"1f44a":1,"1f44b-1f3fb":1,"1f44b-1f3fc":1,"1f44b-1f3fd":1,"1f44b-1f3fe":1,"1f44b-1f3ff":1,"1f44b":1,"1f44c-1f3fb":1,"1f44c-1f3fc":1,"1f44c-1f3fd":1,"1f44c-1f3fe":1,"1f44c-1f3ff":1,"1f44c":1,"1f44d-1f3fb":1,"1f44d-1f3fc":1,"1f44d-1f3fd":1,"1f44d-1f3fe":1,"1f44d-1f3ff":1,"1f44d":1,"1f44e-1f3fb":1,"1f44e-1f3fc":1,"1f44e-1f3fd":1,"1f44e-1f3fe":1,"1f44e-1f3ff":1,"1f44e":1,"1f44f-1f3fb":1,"1f44f-1f3fc":1,"1f44f-1f3fd":1,"1f44f-1f3fe":1,"1f44f-1f3ff":1,"1f44f":1,"1f450-1f3fb":1,"1f450-1f3fc":1,"1f450-1f3fd":1,"1f450-1f3fe":1,"1f450-1f3ff":1,"1f450":1,"1f451":1,"1f452":1,"1f453":1,"1f454":1,"1f455":1,"1f456":1,"1f457":1,"1f458":1,"1f459":1,"1f45a":1,"1f45b":1,"1f45c":1,"1f45d":1,"1f45e":1,"1f45f":1,"1f460":1,"1f461":1,"1f462":1,"1f463":1,"1f464":1,"1f465":1,"1f466-1f3fb":1,"1f466-1f3fc":1,"1f466-1f3fd":1,"1f466-1f3fe":1,"1f466-1f3ff":1,"1f466":1,"1f467-1f3fb":1,"1f467-1f3fc":1,"1f467-1f3fd":1,"1f467-1f3fe":1,"1f467-1f3ff":1,"1f467":1,"1f468-1f3fb-200d-1f33e":1,"1f468-1f3fb-200d-1f373":1,"1f468-1f3fb-200d-1f37c":1,"1f468-1f3fb-200d-1f384":1,"1f468-1f3fb-200d-1f393":1,"1f468-1f3fb-200d-1f3a4":1,"1f468-1f3fb-200d-1f3a8":1,"1f468-1f3fb-200d-1f3eb":1,"1f468-1f3fb-200d-1f3ed":1,"1f468-1f3fb-200d-1f4bb":1,"1f468-1f3fb-200d-1f4bc":1,"1f468-1f3fb-200d-1f527":1,"1f468-1f3fb-200d-1f52c":1,"1f468-1f3fb-200d-1f680":1,"1f468-1f3fb-200d-1f692":1,"1f468-1f3fb-200d-1f91d-200d-1f468-1f3fc":1,"1f468-1f3fb-200d-1f91d-200d-1f468-1f3fd":1,"1f468-1f3fb-200d-1f91d-200d-1f468-1f3fe":1,"1f468-1f3fb-200d-1f91d-200d-1f468-1f3ff":1,"1f468-1f3fb-200d-1f9af":1,"1f468-1f3fb-200d-1f9b0":1,"1f468-1f3fb-200d-1f9b1":1,"1f468-1f3fb-200d-1f9b2":1,"1f468-1f3fb-200d-1f9b3":1,"1f468-1f3fb-200d-1f9bc":1,"1f468-1f3fb-200d-1f9bd":1,"1f468-1f3fb-200d-2695":"1f468-1f3fb-200d-2695-fe0f","1f468-1f3fb-200d-2696":"1f468-1f3fb-200d-2696-fe0f","1f468-1f3fb-200d-2708":"1f468-1f3fb-200d-2708-fe0f","1f468-1f3fb-200d-2764-200d-1f468-1f3fb":"1f468-1f3fb-200d-2764-fe0f-200d-1f468-1f3fb","1f468-1f3fb-200d-2764-200d-1f468-1f3fc":"1f468-1f3fb-200d-2764-fe0f-200d-1f468-1f3fc","1f468-1f3fb-200d-2764-200d-1f468-1f3fd":"1f468-1f3fb-200d-2764-fe0f-200d-1f468-1f3fd","1f468-1f3fb-200d-2764-200d-1f468-1f3fe":"1f468-1f3fb-200d-2764-fe0f-200d-1f468-1f3fe","1f468-1f3fb-200d-2764-200d-1f468-1f3ff":"1f468-1f3fb-200d-2764-fe0f-200d-1f468-1f3ff","1f468-1f3fb-200d-2764-200d-1f48b-200d-1f468-1f3fb":"1f468-1f3fb-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fb","1f468-1f3fb-200d-2764-200d-1f48b-200d-1f468-1f3fc":"1f468-1f3fb-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fc","1f468-1f3fb-200d-2764-200d-1f48b-200d-1f468-1f3fd":"1f468-1f3fb-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fd","1f468-1f3fb-200d-2764-200d-1f48b-200d-1f468-1f3fe":"1f468-1f3fb-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fe","1f468-1f3fb-200d-2764-200d-1f48b-200d-1f468-1f3ff":"1f468-1f3fb-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3ff","1f468-1f3fb":1,"1f468-1f3fc-200d-1f33e":1,"1f468-1f3fc-200d-1f373":1,"1f468-1f3fc-200d-1f37c":1,"1f468-1f3fc-200d-1f384":1,"1f468-1f3fc-200d-1f393":1,"1f468-1f3fc-200d-1f3a4":1,"1f468-1f3fc-200d-1f3a8":1,"1f468-1f3fc-200d-1f3eb":1,"1f468-1f3fc-200d-1f3ed":1,"1f468-1f3fc-200d-1f4bb":1,"1f468-1f3fc-200d-1f4bc":1,"1f468-1f3fc-200d-1f527":1,"1f468-1f3fc-200d-1f52c":1,"1f468-1f3fc-200d-1f680":1,"1f468-1f3fc-200d-1f692":1,"1f468-1f3fc-200d-1f91d-200d-1f468-1f3fb":1,"1f468-1f3fc-200d-1f91d-200d-1f468-1f3fd":1,"1f468-1f3fc-200d-1f91d-200d-1f468-1f3fe":1,"1f468-1f3fc-200d-1f91d-200d-1f468-1f3ff":1,"1f468-1f3fc-200d-1f9af":1,"1f468-1f3fc-200d-1f9b0":1,"1f468-1f3fc-200d-1f9b1":1,"1f468-1f3fc-200d-1f9b2":1,"1f468-1f3fc-200d-1f9b3":1,"1f468-1f3fc-200d-1f9bc":1,"1f468-1f3fc-200d-1f9bd":1,"1f468-1f3fc-200d-2695":"1f468-1f3fc-200d-2695-fe0f","1f468-1f3fc-200d-2696":"1f468-1f3fc-200d-2696-fe0f","1f468-1f3fc-200d-2708":"1f468-1f3fc-200d-2708-fe0f","1f468-1f3fc-200d-2764-200d-1f468-1f3fb":"1f468-1f3fc-200d-2764-fe0f-200d-1f468-1f3fb","1f468-1f3fc-200d-2764-200d-1f468-1f3fc":"1f468-1f3fc-200d-2764-fe0f-200d-1f468-1f3fc","1f468-1f3fc-200d-2764-200d-1f468-1f3fd":"1f468-1f3fc-200d-2764-fe0f-200d-1f468-1f3fd","1f468-1f3fc-200d-2764-200d-1f468-1f3fe":"1f468-1f3fc-200d-2764-fe0f-200d-1f468-1f3fe","1f468-1f3fc-200d-2764-200d-1f468-1f3ff":"1f468-1f3fc-200d-2764-fe0f-200d-1f468-1f3ff","1f468-1f3fc-200d-2764-200d-1f48b-200d-1f468-1f3fb":"1f468-1f3fc-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fb","1f468-1f3fc-200d-2764-200d-1f48b-200d-1f468-1f3fc":"1f468-1f3fc-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fc","1f468-1f3fc-200d-2764-200d-1f48b-200d-1f468-1f3fd":"1f468-1f3fc-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fd","1f468-1f3fc-200d-2764-200d-1f48b-200d-1f468-1f3fe":"1f468-1f3fc-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fe","1f468-1f3fc-200d-2764-200d-1f48b-200d-1f468-1f3ff":"1f468-1f3fc-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3ff","1f468-1f3fc":1,"1f468-1f3fd-200d-1f33e":1,"1f468-1f3fd-200d-1f373":1,"1f468-1f3fd-200d-1f37c":1,"1f468-1f3fd-200d-1f384":1,"1f468-1f3fd-200d-1f393":1,"1f468-1f3fd-200d-1f3a4":1,"1f468-1f3fd-200d-1f3a8":1,"1f468-1f3fd-200d-1f3eb":1,"1f468-1f3fd-200d-1f3ed":1,"1f468-1f3fd-200d-1f4bb":1,"1f468-1f3fd-200d-1f4bc":1,"1f468-1f3fd-200d-1f527":1,"1f468-1f3fd-200d-1f52c":1,"1f468-1f3fd-200d-1f680":1,"1f468-1f3fd-200d-1f692":1,"1f468-1f3fd-200d-1f91d-200d-1f468-1f3fb":1,"1f468-1f3fd-200d-1f91d-200d-1f468-1f3fc":1,"1f468-1f3fd-200d-1f91d-200d-1f468-1f3fe":1,"1f468-1f3fd-200d-1f91d-200d-1f468-1f3ff":1,"1f468-1f3fd-200d-1f9af":1,"1f468-1f3fd-200d-1f9b0":1,"1f468-1f3fd-200d-1f9b1":1,"1f468-1f3fd-200d-1f9b2":1,"1f468-1f3fd-200d-1f9b3":1,"1f468-1f3fd-200d-1f9bc":1,"1f468-1f3fd-200d-1f9bd":1,"1f468-1f3fd-200d-2695":"1f468-1f3fd-200d-2695-fe0f","1f468-1f3fd-200d-2696":"1f468-1f3fd-200d-2696-fe0f","1f468-1f3fd-200d-2708":"1f468-1f3fd-200d-2708-fe0f","1f468-1f3fd-200d-2764-200d-1f468-1f3fb":"1f468-1f3fd-200d-2764-fe0f-200d-1f468-1f3fb","1f468-1f3fd-200d-2764-200d-1f468-1f3fc":"1f468-1f3fd-200d-2764-fe0f-200d-1f468-1f3fc","1f468-1f3fd-200d-2764-200d-1f468-1f3fd":"1f468-1f3fd-200d-2764-fe0f-200d-1f468-1f3fd","1f468-1f3fd-200d-2764-200d-1f468-1f3fe":"1f468-1f3fd-200d-2764-fe0f-200d-1f468-1f3fe","1f468-1f3fd-200d-2764-200d-1f468-1f3ff":"1f468-1f3fd-200d-2764-fe0f-200d-1f468-1f3ff","1f468-1f3fd-200d-2764-200d-1f48b-200d-1f468-1f3fb":"1f468-1f3fd-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fb","1f468-1f3fd-200d-2764-200d-1f48b-200d-1f468-1f3fc":"1f468-1f3fd-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fc","1f468-1f3fd-200d-2764-200d-1f48b-200d-1f468-1f3fd":"1f468-1f3fd-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fd","1f468-1f3fd-200d-2764-200d-1f48b-200d-1f468-1f3fe":"1f468-1f3fd-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fe","1f468-1f3fd-200d-2764-200d-1f48b-200d-1f468-1f3ff":"1f468-1f3fd-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3ff","1f468-1f3fd":1,"1f468-1f3fe-200d-1f33e":1,"1f468-1f3fe-200d-1f373":1,"1f468-1f3fe-200d-1f37c":1,"1f468-1f3fe-200d-1f384":1,"1f468-1f3fe-200d-1f393":1,"1f468-1f3fe-200d-1f3a4":1,"1f468-1f3fe-200d-1f3a8":1,"1f468-1f3fe-200d-1f3eb":1,"1f468-1f3fe-200d-1f3ed":1,"1f468-1f3fe-200d-1f4bb":1,"1f468-1f3fe-200d-1f4bc":1,"1f468-1f3fe-200d-1f527":1,"1f468-1f3fe-200d-1f52c":1,"1f468-1f3fe-200d-1f680":1,"1f468-1f3fe-200d-1f692":1,"1f468-1f3fe-200d-1f91d-200d-1f468-1f3fb":1,"1f468-1f3fe-200d-1f91d-200d-1f468-1f3fc":1,"1f468-1f3fe-200d-1f91d-200d-1f468-1f3fd":1,"1f468-1f3fe-200d-1f91d-200d-1f468-1f3ff":1,"1f468-1f3fe-200d-1f9af":1,"1f468-1f3fe-200d-1f9b0":1,"1f468-1f3fe-200d-1f9b1":1,"1f468-1f3fe-200d-1f9b2":1,"1f468-1f3fe-200d-1f9b3":1,"1f468-1f3fe-200d-1f9bc":1,"1f468-1f3fe-200d-1f9bd":1,"1f468-1f3fe-200d-2695":"1f468-1f3fe-200d-2695-fe0f","1f468-1f3fe-200d-2696":"1f468-1f3fe-200d-2696-fe0f","1f468-1f3fe-200d-2708":"1f468-1f3fe-200d-2708-fe0f","1f468-1f3fe-200d-2764-200d-1f468-1f3fb":"1f468-1f3fe-200d-2764-fe0f-200d-1f468-1f3fb","1f468-1f3fe-200d-2764-200d-1f468-1f3fc":"1f468-1f3fe-200d-2764-fe0f-200d-1f468-1f3fc","1f468-1f3fe-200d-2764-200d-1f468-1f3fd":"1f468-1f3fe-200d-2764-fe0f-200d-1f468-1f3fd","1f468-1f3fe-200d-2764-200d-1f468-1f3fe":"1f468-1f3fe-200d-2764-fe0f-200d-1f468-1f3fe","1f468-1f3fe-200d-2764-200d-1f468-1f3ff":"1f468-1f3fe-200d-2764-fe0f-200d-1f468-1f3ff","1f468-1f3fe-200d-2764-200d-1f48b-200d-1f468-1f3fb":"1f468-1f3fe-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fb","1f468-1f3fe-200d-2764-200d-1f48b-200d-1f468-1f3fc":"1f468-1f3fe-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fc","1f468-1f3fe-200d-2764-200d-1f48b-200d-1f468-1f3fd":"1f468-1f3fe-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fd","1f468-1f3fe-200d-2764-200d-1f48b-200d-1f468-1f3fe":"1f468-1f3fe-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fe","1f468-1f3fe-200d-2764-200d-1f48b-200d-1f468-1f3ff":"1f468-1f3fe-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3ff","1f468-1f3fe":1,"1f468-1f3ff-200d-1f33e":1,"1f468-1f3ff-200d-1f373":1,"1f468-1f3ff-200d-1f37c":1,"1f468-1f3ff-200d-1f384":1,"1f468-1f3ff-200d-1f393":1,"1f468-1f3ff-200d-1f3a4":1,"1f468-1f3ff-200d-1f3a8":1,"1f468-1f3ff-200d-1f3eb":1,"1f468-1f3ff-200d-1f3ed":1,"1f468-1f3ff-200d-1f4bb":1,"1f468-1f3ff-200d-1f4bc":1,"1f468-1f3ff-200d-1f527":1,"1f468-1f3ff-200d-1f52c":1,"1f468-1f3ff-200d-1f680":1,"1f468-1f3ff-200d-1f692":1,"1f468-1f3ff-200d-1f91d-200d-1f468-1f3fb":1,"1f468-1f3ff-200d-1f91d-200d-1f468-1f3fc":1,"1f468-1f3ff-200d-1f91d-200d-1f468-1f3fd":1,"1f468-1f3ff-200d-1f91d-200d-1f468-1f3fe":1,"1f468-1f3ff-200d-1f9af":1,"1f468-1f3ff-200d-1f9b0":1,"1f468-1f3ff-200d-1f9b1":1,"1f468-1f3ff-200d-1f9b2":1,"1f468-1f3ff-200d-1f9b3":1,"1f468-1f3ff-200d-1f9bc":1,"1f468-1f3ff-200d-1f9bd":1,"1f468-1f3ff-200d-2695":"1f468-1f3ff-200d-2695-fe0f","1f468-1f3ff-200d-2696":"1f468-1f3ff-200d-2696-fe0f","1f468-1f3ff-200d-2708":"1f468-1f3ff-200d-2708-fe0f","1f468-1f3ff-200d-2764-200d-1f468-1f3fb":"1f468-1f3ff-200d-2764-fe0f-200d-1f468-1f3fb","1f468-1f3ff-200d-2764-200d-1f468-1f3fc":"1f468-1f3ff-200d-2764-fe0f-200d-1f468-1f3fc","1f468-1f3ff-200d-2764-200d-1f468-1f3fd":"1f468-1f3ff-200d-2764-fe0f-200d-1f468-1f3fd","1f468-1f3ff-200d-2764-200d-1f468-1f3fe":"1f468-1f3ff-200d-2764-fe0f-200d-1f468-1f3fe","1f468-1f3ff-200d-2764-200d-1f468-1f3ff":"1f468-1f3ff-200d-2764-fe0f-200d-1f468-1f3ff","1f468-1f3ff-200d-2764-200d-1f48b-200d-1f468-1f3fb":"1f468-1f3ff-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fb","1f468-1f3ff-200d-2764-200d-1f48b-200d-1f468-1f3fc":"1f468-1f3ff-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fc","1f468-1f3ff-200d-2764-200d-1f48b-200d-1f468-1f3fd":"1f468-1f3ff-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fd","1f468-1f3ff-200d-2764-200d-1f48b-200d-1f468-1f3fe":"1f468-1f3ff-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fe","1f468-1f3ff-200d-2764-200d-1f48b-200d-1f468-1f3ff":"1f468-1f3ff-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3ff","1f468-1f3ff":1,"1f468-200d-1f33e":1,"1f468-200d-1f373":1,"1f468-200d-1f37c":1,"1f468-200d-1f384":1,"1f468-200d-1f393":1,"1f468-200d-1f3a4":1,"1f468-200d-1f3a8":1,"1f468-200d-1f3eb":1,"1f468-200d-1f3ed":1,"1f468-200d-1f466-200d-1f466":1,"1f468-200d-1f466":1,"1f468-200d-1f467-200d-1f466":1,"1f468-200d-1f467-200d-1f467":1,"1f468-200d-1f467":1,"1f468-200d-1f468-200d-1f466-200d-1f466":1,"1f468-200d-1f468-200d-1f466":1,"1f468-200d-1f468-200d-1f467-200d-1f466":1,"1f468-200d-1f468-200d-1f467-200d-1f467":1,"1f468-200d-1f468-200d-1f467":1,"1f468-200d-1f469-200d-1f466-200d-1f466":1,"1f468-200d-1f469-200d-1f466":1,"1f468-200d-1f469-200d-1f467-200d-1f466":1,"1f468-200d-1f469-200d-1f467-200d-1f467":1,"1f468-200d-1f469-200d-1f467":1,"1f468-200d-1f4bb":1,"1f468-200d-1f4bc":1,"1f468-200d-1f527":1,"1f468-200d-1f52c":1,"1f468-200d-1f680":1,"1f468-200d-1f692":1,"1f468-200d-1f9af":1,"1f468-200d-1f9b0":1,"1f468-200d-1f9b1":1,"1f468-200d-1f9b2":1,"1f468-200d-1f9b3":1,"1f468-200d-1f9bc":1,"1f468-200d-1f9bd":1,"1f468-200d-2695":"1f468-200d-2695-fe0f","1f468-200d-2696":"1f468-200d-2696-fe0f","1f468-200d-2708":"1f468-200d-2708-fe0f","1f468-200d-2764-200d-1f468":"1f468-200d-2764-fe0f-200d-1f468","1f468-200d-2764-200d-1f48b-200d-1f468":"1f468-200d-2764-fe0f-200d-1f48b-200d-1f468","1f468":1,"1f469-1f3fb-200d-1f33e":1,"1f469-1f3fb-200d-1f373":1,"1f469-1f3fb-200d-1f37c":1,"1f469-1f3fb-200d-1f384":1,"1f469-1f3fb-200d-1f393":1,"1f469-1f3fb-200d-1f3a4":1,"1f469-1f3fb-200d-1f3a8":1,"1f469-1f3fb-200d-1f3eb":1,"1f469-1f3fb-200d-1f3ed":1,"1f469-1f3fb-200d-1f4bb":1,"1f469-1f3fb-200d-1f4bc":1,"1f469-1f3fb-200d-1f527":1,"1f469-1f3fb-200d-1f52c":1,"1f469-1f3fb-200d-1f680":1,"1f469-1f3fb-200d-1f692":1,"1f469-1f3fb-200d-1f91d-200d-1f468-1f3fc":1,"1f469-1f3fb-200d-1f91d-200d-1f468-1f3fd":1,"1f469-1f3fb-200d-1f91d-200d-1f468-1f3fe":1,"1f469-1f3fb-200d-1f91d-200d-1f468-1f3ff":1,"1f469-1f3fb-200d-1f91d-200d-1f469-1f3fc":1,"1f469-1f3fb-200d-1f91d-200d-1f469-1f3fd":1,"1f469-1f3fb-200d-1f91d-200d-1f469-1f3fe":1,"1f469-1f3fb-200d-1f91d-200d-1f469-1f3ff":1,"1f469-1f3fb-200d-1f9af":1,"1f469-1f3fb-200d-1f9b0":1,"1f469-1f3fb-200d-1f9b1":1,"1f469-1f3fb-200d-1f9b2":1,"1f469-1f3fb-200d-1f9b3":1,"1f469-1f3fb-200d-1f9bc":1,"1f469-1f3fb-200d-1f9bd":1,"1f469-1f3fb-200d-2695":"1f469-1f3fb-200d-2695-fe0f","1f469-1f3fb-200d-2696":"1f469-1f3fb-200d-2696-fe0f","1f469-1f3fb-200d-2708":"1f469-1f3fb-200d-2708-fe0f","1f469-1f3fb-200d-2764-200d-1f468-1f3fb":"1f469-1f3fb-200d-2764-fe0f-200d-1f468-1f3fb","1f469-1f3fb-200d-2764-200d-1f468-1f3fc":"1f469-1f3fb-200d-2764-fe0f-200d-1f468-1f3fc","1f469-1f3fb-200d-2764-200d-1f468-1f3fd":"1f469-1f3fb-200d-2764-fe0f-200d-1f468-1f3fd","1f469-1f3fb-200d-2764-200d-1f468-1f3fe":"1f469-1f3fb-200d-2764-fe0f-200d-1f468-1f3fe","1f469-1f3fb-200d-2764-200d-1f468-1f3ff":"1f469-1f3fb-200d-2764-fe0f-200d-1f468-1f3ff","1f469-1f3fb-200d-2764-200d-1f469-1f3fb":"1f469-1f3fb-200d-2764-fe0f-200d-1f469-1f3fb","1f469-1f3fb-200d-2764-200d-1f469-1f3fc":"1f469-1f3fb-200d-2764-fe0f-200d-1f469-1f3fc","1f469-1f3fb-200d-2764-200d-1f469-1f3fd":"1f469-1f3fb-200d-2764-fe0f-200d-1f469-1f3fd","1f469-1f3fb-200d-2764-200d-1f469-1f3fe":"1f469-1f3fb-200d-2764-fe0f-200d-1f469-1f3fe","1f469-1f3fb-200d-2764-200d-1f469-1f3ff":"1f469-1f3fb-200d-2764-fe0f-200d-1f469-1f3ff","1f469-1f3fb-200d-2764-200d-1f48b-200d-1f468-1f3fb":"1f469-1f3fb-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fb","1f469-1f3fb-200d-2764-200d-1f48b-200d-1f468-1f3fc":"1f469-1f3fb-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fc","1f469-1f3fb-200d-2764-200d-1f48b-200d-1f468-1f3fd":"1f469-1f3fb-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fd","1f469-1f3fb-200d-2764-200d-1f48b-200d-1f468-1f3fe":"1f469-1f3fb-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fe","1f469-1f3fb-200d-2764-200d-1f48b-200d-1f468-1f3ff":"1f469-1f3fb-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3ff","1f469-1f3fb-200d-2764-200d-1f48b-200d-1f469-1f3fb":"1f469-1f3fb-200d-2764-fe0f-200d-1f48b-200d-1f469-1f3fb","1f469-1f3fb-200d-2764-200d-1f48b-200d-1f469-1f3fc":"1f469-1f3fb-200d-2764-fe0f-200d-1f48b-200d-1f469-1f3fc","1f469-1f3fb-200d-2764-200d-1f48b-200d-1f469-1f3fd":"1f469-1f3fb-200d-2764-fe0f-200d-1f48b-200d-1f469-1f3fd","1f469-1f3fb-200d-2764-200d-1f48b-200d-1f469-1f3fe":"1f469-1f3fb-200d-2764-fe0f-200d-1f48b-200d-1f469-1f3fe","1f469-1f3fb-200d-2764-200d-1f48b-200d-1f469-1f3ff":"1f469-1f3fb-200d-2764-fe0f-200d-1f48b-200d-1f469-1f3ff","1f469-1f3fb":1,"1f469-1f3fc-200d-1f33e":1,"1f469-1f3fc-200d-1f373":1,"1f469-1f3fc-200d-1f37c":1,"1f469-1f3fc-200d-1f384":1,"1f469-1f3fc-200d-1f393":1,"1f469-1f3fc-200d-1f3a4":1,"1f469-1f3fc-200d-1f3a8":1,"1f469-1f3fc-200d-1f3eb":1,"1f469-1f3fc-200d-1f3ed":1,"1f469-1f3fc-200d-1f4bb":1,"1f469-1f3fc-200d-1f4bc":1,"1f469-1f3fc-200d-1f527":1,"1f469-1f3fc-200d-1f52c":1,"1f469-1f3fc-200d-1f680":1,"1f469-1f3fc-200d-1f692":1,"1f469-1f3fc-200d-1f91d-200d-1f468-1f3fb":1,"1f469-1f3fc-200d-1f91d-200d-1f468-1f3fd":1,"1f469-1f3fc-200d-1f91d-200d-1f468-1f3fe":1,"1f469-1f3fc-200d-1f91d-200d-1f468-1f3ff":1,"1f469-1f3fc-200d-1f91d-200d-1f469-1f3fb":1,"1f469-1f3fc-200d-1f91d-200d-1f469-1f3fd":1,"1f469-1f3fc-200d-1f91d-200d-1f469-1f3fe":1,"1f469-1f3fc-200d-1f91d-200d-1f469-1f3ff":1,"1f469-1f3fc-200d-1f9af":1,"1f469-1f3fc-200d-1f9b0":1,"1f469-1f3fc-200d-1f9b1":1,"1f469-1f3fc-200d-1f9b2":1,"1f469-1f3fc-200d-1f9b3":1,"1f469-1f3fc-200d-1f9bc":1,"1f469-1f3fc-200d-1f9bd":1,"1f469-1f3fc-200d-2695":"1f469-1f3fc-200d-2695-fe0f","1f469-1f3fc-200d-2696":"1f469-1f3fc-200d-2696-fe0f","1f469-1f3fc-200d-2708":"1f469-1f3fc-200d-2708-fe0f","1f469-1f3fc-200d-2764-200d-1f468-1f3fb":"1f469-1f3fc-200d-2764-fe0f-200d-1f468-1f3fb","1f469-1f3fc-200d-2764-200d-1f468-1f3fc":"1f469-1f3fc-200d-2764-fe0f-200d-1f468-1f3fc","1f469-1f3fc-200d-2764-200d-1f468-1f3fd":"1f469-1f3fc-200d-2764-fe0f-200d-1f468-1f3fd","1f469-1f3fc-200d-2764-200d-1f468-1f3fe":"1f469-1f3fc-200d-2764-fe0f-200d-1f468-1f3fe","1f469-1f3fc-200d-2764-200d-1f468-1f3ff":"1f469-1f3fc-200d-2764-fe0f-200d-1f468-1f3ff","1f469-1f3fc-200d-2764-200d-1f469-1f3fb":"1f469-1f3fc-200d-2764-fe0f-200d-1f469-1f3fb","1f469-1f3fc-200d-2764-200d-1f469-1f3fc":"1f469-1f3fc-200d-2764-fe0f-200d-1f469-1f3fc","1f469-1f3fc-200d-2764-200d-1f469-1f3fd":"1f469-1f3fc-200d-2764-fe0f-200d-1f469-1f3fd","1f469-1f3fc-200d-2764-200d-1f469-1f3fe":"1f469-1f3fc-200d-2764-fe0f-200d-1f469-1f3fe","1f469-1f3fc-200d-2764-200d-1f469-1f3ff":"1f469-1f3fc-200d-2764-fe0f-200d-1f469-1f3ff","1f469-1f3fc-200d-2764-200d-1f48b-200d-1f468-1f3fb":"1f469-1f3fc-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fb","1f469-1f3fc-200d-2764-200d-1f48b-200d-1f468-1f3fc":"1f469-1f3fc-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fc","1f469-1f3fc-200d-2764-200d-1f48b-200d-1f468-1f3fd":"1f469-1f3fc-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fd","1f469-1f3fc-200d-2764-200d-1f48b-200d-1f468-1f3fe":"1f469-1f3fc-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fe","1f469-1f3fc-200d-2764-200d-1f48b-200d-1f468-1f3ff":"1f469-1f3fc-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3ff","1f469-1f3fc-200d-2764-200d-1f48b-200d-1f469-1f3fb":"1f469-1f3fc-200d-2764-fe0f-200d-1f48b-200d-1f469-1f3fb","1f469-1f3fc-200d-2764-200d-1f48b-200d-1f469-1f3fc":"1f469-1f3fc-200d-2764-fe0f-200d-1f48b-200d-1f469-1f3fc","1f469-1f3fc-200d-2764-200d-1f48b-200d-1f469-1f3fd":"1f469-1f3fc-200d-2764-fe0f-200d-1f48b-200d-1f469-1f3fd","1f469-1f3fc-200d-2764-200d-1f48b-200d-1f469-1f3fe":"1f469-1f3fc-200d-2764-fe0f-200d-1f48b-200d-1f469-1f3fe","1f469-1f3fc-200d-2764-200d-1f48b-200d-1f469-1f3ff":"1f469-1f3fc-200d-2764-fe0f-200d-1f48b-200d-1f469-1f3ff","1f469-1f3fc":1,"1f469-1f3fd-200d-1f33e":1,"1f469-1f3fd-200d-1f373":1,"1f469-1f3fd-200d-1f37c":1,"1f469-1f3fd-200d-1f384":1,"1f469-1f3fd-200d-1f393":1,"1f469-1f3fd-200d-1f3a4":1,"1f469-1f3fd-200d-1f3a8":1,"1f469-1f3fd-200d-1f3eb":1,"1f469-1f3fd-200d-1f3ed":1,"1f469-1f3fd-200d-1f4bb":1,"1f469-1f3fd-200d-1f4bc":1,"1f469-1f3fd-200d-1f527":1,"1f469-1f3fd-200d-1f52c":1,"1f469-1f3fd-200d-1f680":1,"1f469-1f3fd-200d-1f692":1,"1f469-1f3fd-200d-1f91d-200d-1f468-1f3fb":1,"1f469-1f3fd-200d-1f91d-200d-1f468-1f3fc":1,"1f469-1f3fd-200d-1f91d-200d-1f468-1f3fe":1,"1f469-1f3fd-200d-1f91d-200d-1f468-1f3ff":1,"1f469-1f3fd-200d-1f91d-200d-1f469-1f3fb":1,"1f469-1f3fd-200d-1f91d-200d-1f469-1f3fc":1,"1f469-1f3fd-200d-1f91d-200d-1f469-1f3fe":1,"1f469-1f3fd-200d-1f91d-200d-1f469-1f3ff":1,"1f469-1f3fd-200d-1f9af":1,"1f469-1f3fd-200d-1f9b0":1,"1f469-1f3fd-200d-1f9b1":1,"1f469-1f3fd-200d-1f9b2":1,"1f469-1f3fd-200d-1f9b3":1,"1f469-1f3fd-200d-1f9bc":1,"1f469-1f3fd-200d-1f9bd":1,"1f469-1f3fd-200d-2695":"1f469-1f3fd-200d-2695-fe0f","1f469-1f3fd-200d-2696":"1f469-1f3fd-200d-2696-fe0f","1f469-1f3fd-200d-2708":"1f469-1f3fd-200d-2708-fe0f","1f469-1f3fd-200d-2764-200d-1f468-1f3fb":"1f469-1f3fd-200d-2764-fe0f-200d-1f468-1f3fb","1f469-1f3fd-200d-2764-200d-1f468-1f3fc":"1f469-1f3fd-200d-2764-fe0f-200d-1f468-1f3fc","1f469-1f3fd-200d-2764-200d-1f468-1f3fd":"1f469-1f3fd-200d-2764-fe0f-200d-1f468-1f3fd","1f469-1f3fd-200d-2764-200d-1f468-1f3fe":"1f469-1f3fd-200d-2764-fe0f-200d-1f468-1f3fe","1f469-1f3fd-200d-2764-200d-1f468-1f3ff":"1f469-1f3fd-200d-2764-fe0f-200d-1f468-1f3ff","1f469-1f3fd-200d-2764-200d-1f469-1f3fb":"1f469-1f3fd-200d-2764-fe0f-200d-1f469-1f3fb","1f469-1f3fd-200d-2764-200d-1f469-1f3fc":"1f469-1f3fd-200d-2764-fe0f-200d-1f469-1f3fc","1f469-1f3fd-200d-2764-200d-1f469-1f3fd":"1f469-1f3fd-200d-2764-fe0f-200d-1f469-1f3fd","1f469-1f3fd-200d-2764-200d-1f469-1f3fe":"1f469-1f3fd-200d-2764-fe0f-200d-1f469-1f3fe","1f469-1f3fd-200d-2764-200d-1f469-1f3ff":"1f469-1f3fd-200d-2764-fe0f-200d-1f469-1f3ff","1f469-1f3fd-200d-2764-200d-1f48b-200d-1f468-1f3fb":"1f469-1f3fd-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fb","1f469-1f3fd-200d-2764-200d-1f48b-200d-1f468-1f3fc":"1f469-1f3fd-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fc","1f469-1f3fd-200d-2764-200d-1f48b-200d-1f468-1f3fd":"1f469-1f3fd-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fd","1f469-1f3fd-200d-2764-200d-1f48b-200d-1f468-1f3fe":"1f469-1f3fd-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fe","1f469-1f3fd-200d-2764-200d-1f48b-200d-1f468-1f3ff":"1f469-1f3fd-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3ff","1f469-1f3fd-200d-2764-200d-1f48b-200d-1f469-1f3fb":"1f469-1f3fd-200d-2764-fe0f-200d-1f48b-200d-1f469-1f3fb","1f469-1f3fd-200d-2764-200d-1f48b-200d-1f469-1f3fc":"1f469-1f3fd-200d-2764-fe0f-200d-1f48b-200d-1f469-1f3fc","1f469-1f3fd-200d-2764-200d-1f48b-200d-1f469-1f3fd":"1f469-1f3fd-200d-2764-fe0f-200d-1f48b-200d-1f469-1f3fd","1f469-1f3fd-200d-2764-200d-1f48b-200d-1f469-1f3fe":"1f469-1f3fd-200d-2764-fe0f-200d-1f48b-200d-1f469-1f3fe","1f469-1f3fd-200d-2764-200d-1f48b-200d-1f469-1f3ff":"1f469-1f3fd-200d-2764-fe0f-200d-1f48b-200d-1f469-1f3ff","1f469-1f3fd":1,"1f469-1f3fe-200d-1f33e":1,"1f469-1f3fe-200d-1f373":1,"1f469-1f3fe-200d-1f37c":1,"1f469-1f3fe-200d-1f384":1,"1f469-1f3fe-200d-1f393":1,"1f469-1f3fe-200d-1f3a4":1,"1f469-1f3fe-200d-1f3a8":1,"1f469-1f3fe-200d-1f3eb":1,"1f469-1f3fe-200d-1f3ed":1,"1f469-1f3fe-200d-1f4bb":1,"1f469-1f3fe-200d-1f4bc":1,"1f469-1f3fe-200d-1f527":1,"1f469-1f3fe-200d-1f52c":1,"1f469-1f3fe-200d-1f680":1,"1f469-1f3fe-200d-1f692":1,"1f469-1f3fe-200d-1f91d-200d-1f468-1f3fb":1,"1f469-1f3fe-200d-1f91d-200d-1f468-1f3fc":1,"1f469-1f3fe-200d-1f91d-200d-1f468-1f3fd":1,"1f469-1f3fe-200d-1f91d-200d-1f468-1f3ff":1,"1f469-1f3fe-200d-1f91d-200d-1f469-1f3fb":1,"1f469-1f3fe-200d-1f91d-200d-1f469-1f3fc":1,"1f469-1f3fe-200d-1f91d-200d-1f469-1f3fd":1,"1f469-1f3fe-200d-1f91d-200d-1f469-1f3ff":1,"1f469-1f3fe-200d-1f9af":1,"1f469-1f3fe-200d-1f9b0":1,"1f469-1f3fe-200d-1f9b1":1,"1f469-1f3fe-200d-1f9b2":1,"1f469-1f3fe-200d-1f9b3":1,"1f469-1f3fe-200d-1f9bc":1,"1f469-1f3fe-200d-1f9bd":1,"1f469-1f3fe-200d-2695":"1f469-1f3fe-200d-2695-fe0f","1f469-1f3fe-200d-2696":"1f469-1f3fe-200d-2696-fe0f","1f469-1f3fe-200d-2708":"1f469-1f3fe-200d-2708-fe0f","1f469-1f3fe-200d-2764-200d-1f468-1f3fb":"1f469-1f3fe-200d-2764-fe0f-200d-1f468-1f3fb","1f469-1f3fe-200d-2764-200d-1f468-1f3fc":"1f469-1f3fe-200d-2764-fe0f-200d-1f468-1f3fc","1f469-1f3fe-200d-2764-200d-1f468-1f3fd":"1f469-1f3fe-200d-2764-fe0f-200d-1f468-1f3fd","1f469-1f3fe-200d-2764-200d-1f468-1f3fe":"1f469-1f3fe-200d-2764-fe0f-200d-1f468-1f3fe","1f469-1f3fe-200d-2764-200d-1f468-1f3ff":"1f469-1f3fe-200d-2764-fe0f-200d-1f468-1f3ff","1f469-1f3fe-200d-2764-200d-1f469-1f3fb":"1f469-1f3fe-200d-2764-fe0f-200d-1f469-1f3fb","1f469-1f3fe-200d-2764-200d-1f469-1f3fc":"1f469-1f3fe-200d-2764-fe0f-200d-1f469-1f3fc","1f469-1f3fe-200d-2764-200d-1f469-1f3fd":"1f469-1f3fe-200d-2764-fe0f-200d-1f469-1f3fd","1f469-1f3fe-200d-2764-200d-1f469-1f3fe":"1f469-1f3fe-200d-2764-fe0f-200d-1f469-1f3fe","1f469-1f3fe-200d-2764-200d-1f469-1f3ff":"1f469-1f3fe-200d-2764-fe0f-200d-1f469-1f3ff","1f469-1f3fe-200d-2764-200d-1f48b-200d-1f468-1f3fb":"1f469-1f3fe-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fb","1f469-1f3fe-200d-2764-200d-1f48b-200d-1f468-1f3fc":"1f469-1f3fe-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fc","1f469-1f3fe-200d-2764-200d-1f48b-200d-1f468-1f3fd":"1f469-1f3fe-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fd","1f469-1f3fe-200d-2764-200d-1f48b-200d-1f468-1f3fe":"1f469-1f3fe-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fe","1f469-1f3fe-200d-2764-200d-1f48b-200d-1f468-1f3ff":"1f469-1f3fe-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3ff","1f469-1f3fe-200d-2764-200d-1f48b-200d-1f469-1f3fb":"1f469-1f3fe-200d-2764-fe0f-200d-1f48b-200d-1f469-1f3fb","1f469-1f3fe-200d-2764-200d-1f48b-200d-1f469-1f3fc":"1f469-1f3fe-200d-2764-fe0f-200d-1f48b-200d-1f469-1f3fc","1f469-1f3fe-200d-2764-200d-1f48b-200d-1f469-1f3fd":"1f469-1f3fe-200d-2764-fe0f-200d-1f48b-200d-1f469-1f3fd","1f469-1f3fe-200d-2764-200d-1f48b-200d-1f469-1f3fe":"1f469-1f3fe-200d-2764-fe0f-200d-1f48b-200d-1f469-1f3fe","1f469-1f3fe-200d-2764-200d-1f48b-200d-1f469-1f3ff":"1f469-1f3fe-200d-2764-fe0f-200d-1f48b-200d-1f469-1f3ff","1f469-1f3fe":1,"1f469-1f3ff-200d-1f33e":1,"1f469-1f3ff-200d-1f373":1,"1f469-1f3ff-200d-1f37c":1,"1f469-1f3ff-200d-1f384":1,"1f469-1f3ff-200d-1f393":1,"1f469-1f3ff-200d-1f3a4":1,"1f469-1f3ff-200d-1f3a8":1,"1f469-1f3ff-200d-1f3eb":1,"1f469-1f3ff-200d-1f3ed":1,"1f469-1f3ff-200d-1f4bb":1,"1f469-1f3ff-200d-1f4bc":1,"1f469-1f3ff-200d-1f527":1,"1f469-1f3ff-200d-1f52c":1,"1f469-1f3ff-200d-1f680":1,"1f469-1f3ff-200d-1f692":1,"1f469-1f3ff-200d-1f91d-200d-1f468-1f3fb":1,"1f469-1f3ff-200d-1f91d-200d-1f468-1f3fc":1,"1f469-1f3ff-200d-1f91d-200d-1f468-1f3fd":1,"1f469-1f3ff-200d-1f91d-200d-1f468-1f3fe":1,"1f469-1f3ff-200d-1f91d-200d-1f469-1f3fb":1,"1f469-1f3ff-200d-1f91d-200d-1f469-1f3fc":1,"1f469-1f3ff-200d-1f91d-200d-1f469-1f3fd":1,"1f469-1f3ff-200d-1f91d-200d-1f469-1f3fe":1,"1f469-1f3ff-200d-1f9af":1,"1f469-1f3ff-200d-1f9b0":1,"1f469-1f3ff-200d-1f9b1":1,"1f469-1f3ff-200d-1f9b2":1,"1f469-1f3ff-200d-1f9b3":1,"1f469-1f3ff-200d-1f9bc":1,"1f469-1f3ff-200d-1f9bd":1,"1f469-1f3ff-200d-2695":"1f469-1f3ff-200d-2695-fe0f","1f469-1f3ff-200d-2696":"1f469-1f3ff-200d-2696-fe0f","1f469-1f3ff-200d-2708":"1f469-1f3ff-200d-2708-fe0f","1f469-1f3ff-200d-2764-200d-1f468-1f3fb":"1f469-1f3ff-200d-2764-fe0f-200d-1f468-1f3fb","1f469-1f3ff-200d-2764-200d-1f468-1f3fc":"1f469-1f3ff-200d-2764-fe0f-200d-1f468-1f3fc","1f469-1f3ff-200d-2764-200d-1f468-1f3fd":"1f469-1f3ff-200d-2764-fe0f-200d-1f468-1f3fd","1f469-1f3ff-200d-2764-200d-1f468-1f3fe":"1f469-1f3ff-200d-2764-fe0f-200d-1f468-1f3fe","1f469-1f3ff-200d-2764-200d-1f468-1f3ff":"1f469-1f3ff-200d-2764-fe0f-200d-1f468-1f3ff","1f469-1f3ff-200d-2764-200d-1f469-1f3fb":"1f469-1f3ff-200d-2764-fe0f-200d-1f469-1f3fb","1f469-1f3ff-200d-2764-200d-1f469-1f3fc":"1f469-1f3ff-200d-2764-fe0f-200d-1f469-1f3fc","1f469-1f3ff-200d-2764-200d-1f469-1f3fd":"1f469-1f3ff-200d-2764-fe0f-200d-1f469-1f3fd","1f469-1f3ff-200d-2764-200d-1f469-1f3fe":"1f469-1f3ff-200d-2764-fe0f-200d-1f469-1f3fe","1f469-1f3ff-200d-2764-200d-1f469-1f3ff":"1f469-1f3ff-200d-2764-fe0f-200d-1f469-1f3ff","1f469-1f3ff-200d-2764-200d-1f48b-200d-1f468-1f3fb":"1f469-1f3ff-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fb","1f469-1f3ff-200d-2764-200d-1f48b-200d-1f468-1f3fc":"1f469-1f3ff-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fc","1f469-1f3ff-200d-2764-200d-1f48b-200d-1f468-1f3fd":"1f469-1f3ff-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fd","1f469-1f3ff-200d-2764-200d-1f48b-200d-1f468-1f3fe":"1f469-1f3ff-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3fe","1f469-1f3ff-200d-2764-200d-1f48b-200d-1f468-1f3ff":"1f469-1f3ff-200d-2764-fe0f-200d-1f48b-200d-1f468-1f3ff","1f469-1f3ff-200d-2764-200d-1f48b-200d-1f469-1f3fb":"1f469-1f3ff-200d-2764-fe0f-200d-1f48b-200d-1f469-1f3fb","1f469-1f3ff-200d-2764-200d-1f48b-200d-1f469-1f3fc":"1f469-1f3ff-200d-2764-fe0f-200d-1f48b-200d-1f469-1f3fc","1f469-1f3ff-200d-2764-200d-1f48b-200d-1f469-1f3fd":"1f469-1f3ff-200d-2764-fe0f-200d-1f48b-200d-1f469-1f3fd","1f469-1f3ff-200d-2764-200d-1f48b-200d-1f469-1f3fe":"1f469-1f3ff-200d-2764-fe0f-200d-1f48b-200d-1f469-1f3fe","1f469-1f3ff-200d-2764-200d-1f48b-200d-1f469-1f3ff":"1f469-1f3ff-200d-2764-fe0f-200d-1f48b-200d-1f469-1f3ff","1f469-1f3ff":1,"1f469-200d-1f33e":1,"1f469-200d-1f373":1,"1f469-200d-1f37c":1,"1f469-200d-1f384":1,"1f469-200d-1f393":1,"1f469-200d-1f3a4":1,"1f469-200d-1f3a8":1,"1f469-200d-1f3eb":1,"1f469-200d-1f3ed":1,"1f469-200d-1f466-200d-1f466":1,"1f469-200d-1f466":1,"1f469-200d-1f467-200d-1f466":1,"1f469-200d-1f467-200d-1f467":1,"1f469-200d-1f467":1,"1f469-200d-1f469-200d-1f466-200d-1f466":1,"1f469-200d-1f469-200d-1f466":1,"1f469-200d-1f469-200d-1f467-200d-1f466":1,"1f469-200d-1f469-200d-1f467-200d-1f467":1,"1f469-200d-1f469-200d-1f467":1,"1f469-200d-1f4bb":1,"1f469-200d-1f4bc":1,"1f469-200d-1f527":1,"1f469-200d-1f52c":1,"1f469-200d-1f680":1,"1f469-200d-1f692":1,"1f469-200d-1f9af":1,"1f469-200d-1f9b0":1,"1f469-200d-1f9b1":1,"1f469-200d-1f9b2":1,"1f469-200d-1f9b3":1,"1f469-200d-1f9bc":1,"1f469-200d-1f9bd":1,"1f469-200d-2695":"1f469-200d-2695-fe0f","1f469-200d-2696":"1f469-200d-2696-fe0f","1f469-200d-2708":"1f469-200d-2708-fe0f","1f469-200d-2764-200d-1f468":"1f469-200d-2764-fe0f-200d-1f468","1f469-200d-2764-200d-1f469":"1f469-200d-2764-fe0f-200d-1f469","1f469-200d-2764-200d-1f48b-200d-1f468":"1f469-200d-2764-fe0f-200d-1f48b-200d-1f468","1f469-200d-2764-200d-1f48b-200d-1f469":"1f469-200d-2764-fe0f-200d-1f48b-200d-1f469","1f469":1,"1f46a":1,"1f46b-1f3fb":1,"1f46b-1f3fc":1,"1f46b-1f3fd":1,"1f46b-1f3fe":1,"1f46b-1f3ff":1,"1f46b":1,"1f46c-1f3fb":1,"1f46c-1f3fc":1,"1f46c-1f3fd":1,"1f46c-1f3fe":1,"1f46c-1f3ff":1,"1f46c":1,"1f46d-1f3fb":1,"1f46d-1f3fc":1,"1f46d-1f3fd":1,"1f46d-1f3fe":1,"1f46d-1f3ff":1,"1f46d":1,"1f46e-1f3fb-200d-2640":"1f46e-1f3fb-200d-2640-fe0f","1f46e-1f3fb-200d-2642":"1f46e-1f3fb-200d-2642-fe0f","1f46e-1f3fb":1,"1f46e-1f3fc-200d-2640":"1f46e-1f3fc-200d-2640-fe0f","1f46e-1f3fc-200d-2642":"1f46e-1f3fc-200d-2642-fe0f","1f46e-1f3fc":1,"1f46e-1f3fd-200d-2640":"1f46e-1f3fd-200d-2640-fe0f","1f46e-1f3fd-200d-2642":"1f46e-1f3fd-200d-2642-fe0f","1f46e-1f3fd":1,"1f46e-1f3fe-200d-2640":"1f46e-1f3fe-200d-2640-fe0f","1f46e-1f3fe-200d-2642":"1f46e-1f3fe-200d-2642-fe0f","1f46e-1f3fe":1,"1f46e-1f3ff-200d-2640":"1f46e-1f3ff-200d-2640-fe0f","1f46e-1f3ff-200d-2642":"1f46e-1f3ff-200d-2642-fe0f","1f46e-1f3ff":1,"1f46e-200d-2640":"1f46e-200d-2640-fe0f","1f46e-200d-2642":"1f46e-200d-2642-fe0f","1f46e":1,"1f46f-200d-2640":"1f46f-200d-2640-fe0f","1f46f-200d-2642":"1f46f-200d-2642-fe0f","1f46f":1,"1f470-1f3fb-200d-2640":"1f470-1f3fb-200d-2640-fe0f","1f470-1f3fb-200d-2642":"1f470-1f3fb-200d-2642-fe0f","1f470-1f3fb":1,"1f470-1f3fc-200d-2640":"1f470-1f3fc-200d-2640-fe0f","1f470-1f3fc-200d-2642":"1f470-1f3fc-200d-2642-fe0f","1f470-1f3fc":1,"1f470-1f3fd-200d-2640":"1f470-1f3fd-200d-2640-fe0f","1f470-1f3fd-200d-2642":"1f470-1f3fd-200d-2642-fe0f","1f470-1f3fd":1,"1f470-1f3fe-200d-2640":"1f470-1f3fe-200d-2640-fe0f","1f470-1f3fe-200d-2642":"1f470-1f3fe-200d-2642-fe0f","1f470-1f3fe":1,"1f470-1f3ff-200d-2640":"1f470-1f3ff-200d-2640-fe0f","1f470-1f3ff-200d-2642":"1f470-1f3ff-200d-2642-fe0f","1f470-1f3ff":1,"1f470-200d-2640":"1f470-200d-2640-fe0f","1f470-200d-2642":"1f470-200d-2642-fe0f","1f470":1,"1f471-1f3fb-200d-2640":"1f471-1f3fb-200d-2640-fe0f","1f471-1f3fb-200d-2642":"1f471-1f3fb-200d-2642-fe0f","1f471-1f3fb":1,"1f471-1f3fc-200d-2640":"1f471-1f3fc-200d-2640-fe0f","1f471-1f3fc-200d-2642":"1f471-1f3fc-200d-2642-fe0f","1f471-1f3fc":1,"1f471-1f3fd-200d-2640":"1f471-1f3fd-200d-2640-fe0f","1f471-1f3fd-200d-2642":"1f471-1f3fd-200d-2642-fe0f","1f471-1f3fd":1,"1f471-1f3fe-200d-2640":"1f471-1f3fe-200d-2640-fe0f","1f471-1f3fe-200d-2642":"1f471-1f3fe-200d-2642-fe0f","1f471-1f3fe":1,"1f471-1f3ff-200d-2640":"1f471-1f3ff-200d-2640-fe0f","1f471-1f3ff-200d-2642":"1f471-1f3ff-200d-2642-fe0f","1f471-1f3ff":1,"1f471-200d-2640":"1f471-200d-2640-fe0f","1f471-200d-2642":"1f471-200d-2642-fe0f","1f471":1,"1f472-1f3fb":1,"1f472-1f3fc":1,"1f472-1f3fd":1,"1f472-1f3fe":1,"1f472-1f3ff":1,"1f472":1,"1f473-1f3fb-200d-2640":"1f473-1f3fb-200d-2640-fe0f","1f473-1f3fb-200d-2642":"1f473-1f3fb-200d-2642-fe0f","1f473-1f3fb":1,"1f473-1f3fc-200d-2640":"1f473-1f3fc-200d-2640-fe0f","1f473-1f3fc-200d-2642":"1f473-1f3fc-200d-2642-fe0f","1f473-1f3fc":1,"1f473-1f3fd-200d-2640":"1f473-1f3fd-200d-2640-fe0f","1f473-1f3fd-200d-2642":"1f473-1f3fd-200d-2642-fe0f","1f473-1f3fd":1,"1f473-1f3fe-200d-2640":"1f473-1f3fe-200d-2640-fe0f","1f473-1f3fe-200d-2642":"1f473-1f3fe-200d-2642-fe0f","1f473-1f3fe":1,"1f473-1f3ff-200d-2640":"1f473-1f3ff-200d-2640-fe0f","1f473-1f3ff-200d-2642":"1f473-1f3ff-200d-2642-fe0f","1f473-1f3ff":1,"1f473-200d-2640":"1f473-200d-2640-fe0f","1f473-200d-2642":"1f473-200d-2642-fe0f","1f473":1,"1f474-1f3fb":1,"1f474-1f3fc":1,"1f474-1f3fd":1,"1f474-1f3fe":1,"1f474-1f3ff":1,"1f474":1,"1f475-1f3fb":1,"1f475-1f3fc":1,"1f475-1f3fd":1,"1f475-1f3fe":1,"1f475-1f3ff":1,"1f475":1,"1f476-1f3fb":1,"1f476-1f3fc":1,"1f476-1f3fd":1,"1f476-1f3fe":1,"1f476-1f3ff":1,"1f476":1,"1f477-1f3fb-200d-2640":"1f477-1f3fb-200d-2640-fe0f","1f477-1f3fb-200d-2642":"1f477-1f3fb-200d-2642-fe0f","1f477-1f3fb":1,"1f477-1f3fc-200d-2640":"1f477-1f3fc-200d-2640-fe0f","1f477-1f3fc-200d-2642":"1f477-1f3fc-200d-2642-fe0f","1f477-1f3fc":1,"1f477-1f3fd-200d-2640":"1f477-1f3fd-200d-2640-fe0f","1f477-1f3fd-200d-2642":"1f477-1f3fd-200d-2642-fe0f","1f477-1f3fd":1,"1f477-1f3fe-200d-2640":"1f477-1f3fe-200d-2640-fe0f","1f477-1f3fe-200d-2642":"1f477-1f3fe-200d-2642-fe0f","1f477-1f3fe":1,"1f477-1f3ff-200d-2640":"1f477-1f3ff-200d-2640-fe0f","1f477-1f3ff-200d-2642":"1f477-1f3ff-200d-2642-fe0f","1f477-1f3ff":1,"1f477-200d-2640":"1f477-200d-2640-fe0f","1f477-200d-2642":"1f477-200d-2642-fe0f","1f477":1,"1f478-1f3fb":1,"1f478-1f3fc":1,"1f478-1f3fd":1,"1f478-1f3fe":1,"1f478-1f3ff":1,"1f478":1,"1f479":1,"1f47a":1,"1f47b":1,"1f47c-1f3fb":1,"1f47c-1f3fc":1,"1f47c-1f3fd":1,"1f47c-1f3fe":1,"1f47c-1f3ff":1,"1f47c":1,"1f47d":1,"1f47e":1,"1f47f":1,"1f480":1,"1f481-1f3fb-200d-2640":"1f481-1f3fb-200d-2640-fe0f","1f481-1f3fb-200d-2642":"1f481-1f3fb-200d-2642-fe0f","1f481-1f3fb":1,"1f481-1f3fc-200d-2640":"1f481-1f3fc-200d-2640-fe0f","1f481-1f3fc-200d-2642":"1f481-1f3fc-200d-2642-fe0f","1f481-1f3fc":1,"1f481-1f3fd-200d-2640":"1f481-1f3fd-200d-2640-fe0f","1f481-1f3fd-200d-2642":"1f481-1f3fd-200d-2642-fe0f","1f481-1f3fd":1,"1f481-1f3fe-200d-2640":"1f481-1f3fe-200d-2640-fe0f","1f481-1f3fe-200d-2642":"1f481-1f3fe-200d-2642-fe0f","1f481-1f3fe":1,"1f481-1f3ff-200d-2640":"1f481-1f3ff-200d-2640-fe0f","1f481-1f3ff-200d-2642":"1f481-1f3ff-200d-2642-fe0f","1f481-1f3ff":1,"1f481-200d-2640":"1f481-200d-2640-fe0f","1f481-200d-2642":"1f481-200d-2642-fe0f","1f481":1,"1f482-1f3fb-200d-2640":"1f482-1f3fb-200d-2640-fe0f","1f482-1f3fb-200d-2642":"1f482-1f3fb-200d-2642-fe0f","1f482-1f3fb":1,"1f482-1f3fc-200d-2640":"1f482-1f3fc-200d-2640-fe0f","1f482-1f3fc-200d-2642":"1f482-1f3fc-200d-2642-fe0f","1f482-1f3fc":1,"1f482-1f3fd-200d-2640":"1f482-1f3fd-200d-2640-fe0f","1f482-1f3fd-200d-2642":"1f482-1f3fd-200d-2642-fe0f","1f482-1f3fd":1,"1f482-1f3fe-200d-2640":"1f482-1f3fe-200d-2640-fe0f","1f482-1f3fe-200d-2642":"1f482-1f3fe-200d-2642-fe0f","1f482-1f3fe":1,"1f482-1f3ff-200d-2640":"1f482-1f3ff-200d-2640-fe0f","1f482-1f3ff-200d-2642":"1f482-1f3ff-200d-2642-fe0f","1f482-1f3ff":1,"1f482-200d-2640":"1f482-200d-2640-fe0f","1f482-200d-2642":"1f482-200d-2642-fe0f","1f482":1,"1f483-1f3fb":1,"1f483-1f3fc":1,"1f483-1f3fd":1,"1f483-1f3fe":1,"1f483-1f3ff":1,"1f483":1,"1f484":1,"1f485-1f3fb":1,"1f485-1f3fc":1,"1f485-1f3fd":1,"1f485-1f3fe":1,"1f485-1f3ff":1,"1f485":1,"1f486-1f3fb-200d-2640":"1f486-1f3fb-200d-2640-fe0f","1f486-1f3fb-200d-2642":"1f486-1f3fb-200d-2642-fe0f","1f486-1f3fb":1,"1f486-1f3fc-200d-2640":"1f486-1f3fc-200d-2640-fe0f","1f486-1f3fc-200d-2642":"1f486-1f3fc-200d-2642-fe0f","1f486-1f3fc":1,"1f486-1f3fd-200d-2640":"1f486-1f3fd-200d-2640-fe0f","1f486-1f3fd-200d-2642":"1f486-1f3fd-200d-2642-fe0f","1f486-1f3fd":1,"1f486-1f3fe-200d-2640":"1f486-1f3fe-200d-2640-fe0f","1f486-1f3fe-200d-2642":"1f486-1f3fe-200d-2642-fe0f","1f486-1f3fe":1,"1f486-1f3ff-200d-2640":"1f486-1f3ff-200d-2640-fe0f","1f486-1f3ff-200d-2642":"1f486-1f3ff-200d-2642-fe0f","1f486-1f3ff":1,"1f486-200d-2640":"1f486-200d-2640-fe0f","1f486-200d-2642":"1f486-200d-2642-fe0f","1f486":1,"1f487-1f3fb-200d-2640":"1f487-1f3fb-200d-2640-fe0f","1f487-1f3fb-200d-2642":"1f487-1f3fb-200d-2642-fe0f","1f487-1f3fb":1,"1f487-1f3fc-200d-2640":"1f487-1f3fc-200d-2640-fe0f","1f487-1f3fc-200d-2642":"1f487-1f3fc-200d-2642-fe0f","1f487-1f3fc":1,"1f487-1f3fd-200d-2640":"1f487-1f3fd-200d-2640-fe0f","1f487-1f3fd-200d-2642":"1f487-1f3fd-200d-2642-fe0f","1f487-1f3fd":1,"1f487-1f3fe-200d-2640":"1f487-1f3fe-200d-2640-fe0f","1f487-1f3fe-200d-2642":"1f487-1f3fe-200d-2642-fe0f","1f487-1f3fe":1,"1f487-1f3ff-200d-2640":"1f487-1f3ff-200d-2640-fe0f","1f487-1f3ff-200d-2642":"1f487-1f3ff-200d-2642-fe0f","1f487-1f3ff":1,"1f487-200d-2640":"1f487-200d-2640-fe0f","1f487-200d-2642":"1f487-200d-2642-fe0f","1f487":1,"1f488":1,"1f489":1,"1f48a":1,"1f48b":1,"1f48c":1,"1f48d":1,"1f48e":1,"1f48f-1f3fb":1,"1f48f-1f3fc":1,"1f48f-1f3fd":1,"1f48f-1f3fe":1,"1f48f-1f3ff":1,"1f48f":1,"1f490":1,"1f491-1f3fb":1,"1f491-1f3fc":1,"1f491-1f3fd":1,"1f491-1f3fe":1,"1f491-1f3ff":1,"1f491":1,"1f492":1,"1f493":1,"1f494":1,"1f495":1,"1f496":1,"1f497":1,"1f498":1,"1f499":1,"1f49a":1,"1f49b":1,"1f49c":1,"1f49d":1,"1f49e":1,"1f49f":1,"1f4a0":1,"1f4a1":1,"1f4a2":1,"1f4a3":1,"1f4a4":1,"1f4a5":1,"1f4a6":1,"1f4a7":1,"1f4a8":1,"1f4a9":1,"1f4aa-1f3fb":1,"1f4aa-1f3fc":1,"1f4aa-1f3fd":1,"1f4aa-1f3fe":1,"1f4aa-1f3ff":1,"1f4aa":1,"1f4ab":1,"1f4ac":1,"1f4ad":1,"1f4ae":1,"1f4af":1,"1f4b0":1,"1f4b1":1,"1f4b2":1,"1f4b3":1,"1f4b4":1,"1f4b5":1,"1f4b6":1,"1f4b7":1,"1f4b8":1,"1f4b9":1,"1f4ba":1,"1f4bb":1,"1f4bc":1,"1f4bd":1,"1f4be":1,"1f4bf":1,"1f4c0":1,"1f4c1":1,"1f4c2":1,"1f4c3":1,"1f4c4":1,"1f4c5":1,"1f4c6":1,"1f4c7":1,"1f4c8":1,"1f4c9":1,"1f4ca":1,"1f4cb":1,"1f4cc":1,"1f4cd":1,"1f4ce":1,"1f4cf":1,"1f4d0":1,"1f4d1":1,"1f4d2":1,"1f4d3":1,"1f4d4":1,"1f4d5":1,"1f4d6":1,"1f4d7":1,"1f4d8":1,"1f4d9":1,"1f4da":1,"1f4db":1,"1f4dc":1,"1f4dd":1,"1f4de":1,"1f4df":1,"1f4e0":1,"1f4e1":1,"1f4e2":1,"1f4e3":1,"1f4e4":1,"1f4e5":1,"1f4e6":1,"1f4e7":1,"1f4e8":1,"1f4e9":1,"1f4ea":1,"1f4eb":1,"1f4ec":1,"1f4ed":1,"1f4ee":1,"1f4ef":1,"1f4f0":1,"1f4f1":1,"1f4f2":1,"1f4f3":1,"1f4f4":1,"1f4f5":1,"1f4f6":1,"1f4f7":1,"1f4f8":1,"1f4f9":1,"1f4fa":1,"1f4fb":1,"1f4fc":1,"1f4fd":1,"1f4ff":1,"1f500":1,"1f501":1,"1f502":1,"1f503":1,"1f504":1,"1f505":1,"1f506":1,"1f507":1,"1f508":1,"1f509":1,"1f50a":1,"1f50b":1,"1f50c":1,"1f50d":1,"1f50e":1,"1f50f":1,"1f510":1,"1f511":1,"1f512":1,"1f513":1,"1f514":1,"1f515":1,"1f516":1,"1f517":1,"1f518":1,"1f519":1,"1f51a":1,"1f51b":1,"1f51c":1,"1f51d":1,"1f51e":1,"1f51f":1,"1f520":1,"1f521":1,"1f522":1,"1f523":1,"1f524":1,"1f525":1,"1f526":1,"1f527":1,"1f528":1,"1f529":1,"1f52a":1,"1f52b":1,"1f52c":1,"1f52d":1,"1f52e":1,"1f52f":1,"1f530":1,"1f531":1,"1f532":1,"1f533":1,"1f534":1,"1f535":1,"1f536":1,"1f537":1,"1f538":1,"1f539":1,"1f53a":1,"1f53b":1,"1f53c":1,"1f53d":1,"1f549":1,"1f54a":1,"1f54b":1,"1f54c":1,"1f54d":1,"1f54e":1,"1f550":1,"1f551":1,"1f552":1,"1f553":1,"1f554":1,"1f555":1,"1f556":1,"1f557":1,"1f558":1,"1f559":1,"1f55a":1,"1f55b":1,"1f55c":1,"1f55d":1,"1f55e":1,"1f55f":1,"1f560":1,"1f561":1,"1f562":1,"1f563":1,"1f564":1,"1f565":1,"1f566":1,"1f567":1,"1f56f":1,"1f570":1,"1f573":1,"1f574-1f3fb-200d-2640":"1f574-1f3fb-200d-2640-fe0f","1f574-1f3fb-200d-2642":"1f574-1f3fb-200d-2642-fe0f","1f574-1f3fb":1,"1f574-1f3fc-200d-2640":"1f574-1f3fc-200d-2640-fe0f","1f574-1f3fc-200d-2642":"1f574-1f3fc-200d-2642-fe0f","1f574-1f3fc":1,"1f574-1f3fd-200d-2640":"1f574-1f3fd-200d-2640-fe0f","1f574-1f3fd-200d-2642":"1f574-1f3fd-200d-2642-fe0f","1f574-1f3fd":1,"1f574-1f3fe-200d-2640":"1f574-1f3fe-200d-2640-fe0f","1f574-1f3fe-200d-2642":"1f574-1f3fe-200d-2642-fe0f","1f574-1f3fe":1,"1f574-1f3ff-200d-2640":"1f574-1f3ff-200d-2640-fe0f","1f574-1f3ff-200d-2642":"1f574-1f3ff-200d-2642-fe0f","1f574-1f3ff":1,"1f574-200d-2640":"1f574-fe0f-200d-2640-fe0f","1f574-200d-2642":"1f574-fe0f-200d-2642-fe0f","1f574":1,"1f575-1f3fb-200d-2640":"1f575-1f3fb-200d-2640-fe0f","1f575-1f3fb-200d-2642":"1f575-1f3fb-200d-2642-fe0f","1f575-1f3fb":1,"1f575-1f3fc-200d-2640":"1f575-1f3fc-200d-2640-fe0f","1f575-1f3fc-200d-2642":"1f575-1f3fc-200d-2642-fe0f","1f575-1f3fc":1,"1f575-1f3fd-200d-2640":"1f575-1f3fd-200d-2640-fe0f","1f575-1f3fd-200d-2642":"1f575-1f3fd-200d-2642-fe0f","1f575-1f3fd":1,"1f575-1f3fe-200d-2640":"1f575-1f3fe-200d-2640-fe0f","1f575-1f3fe-200d-2642":"1f575-1f3fe-200d-2642-fe0f","1f575-1f3fe":1,"1f575-1f3ff-200d-2640":"1f575-1f3ff-200d-2640-fe0f","1f575-1f3ff-200d-2642":"1f575-1f3ff-200d-2642-fe0f","1f575-1f3ff":1,"1f575-200d-2640":"1f575-fe0f-200d-2640-fe0f","1f575-200d-2642":"1f575-fe0f-200d-2642-fe0f","1f575":1,"1f576":1,"1f577":1,"1f578":1,"1f579":1,"1f57a-1f3fb":1,"1f57a-1f3fc":1,"1f57a-1f3fd":1,"1f57a-1f3fe":1,"1f57a-1f3ff":1,"1f57a":1,"1f587":1,"1f58a":1,"1f58b":1,"1f58c":1,"1f58d":1,"1f590-1f3fb":1,"1f590-1f3fc":1,"1f590-1f3fd":1,"1f590-1f3fe":1,"1f590-1f3ff":1,"1f590":1,"1f595-1f3fb":1,"1f595-1f3fc":1,"1f595-1f3fd":1,"1f595-1f3fe":1,"1f595-1f3ff":1,"1f595":1,"1f596-1f3fb":1,"1f596-1f3fc":1,"1f596-1f3fd":1,"1f596-1f3fe":1,"1f596-1f3ff":1,"1f596":1,"1f5a4":1,"1f5a5":1,"1f5a8":1,"1f5b1":1,"1f5b2":1,"1f5bc":1,"1f5c2":1,"1f5c3":1,"1f5c4":1,"1f5d1":1,"1f5d2":1,"1f5d3":1,"1f5dc":1,"1f5dd":1,"1f5de":1,"1f5e1":1,"1f5e3":1,"1f5e8":1,"1f5ef":1,"1f5f3":1,"1f5fa":1,"1f5fb":1,"1f5fc":1,"1f5fd":1,"1f5fe":1,"1f5ff":1,"1f600":1,"1f601":1,"1f602":1,"1f603":1,"1f604":1,"1f605":1,"1f606":1,"1f607":1,"1f608":1,"1f609":1,"1f60a":1,"1f60b":1,"1f60c":1,"1f60d":1,"1f60e":1,"1f60f":1,"1f610":1,"1f611":1,"1f612":1,"1f613":1,"1f614":1,"1f615":1,"1f616":1,"1f617":1,"1f618":1,"1f619":1,"1f61a":1,"1f61b":1,"1f61c":1,"1f61d":1,"1f61e":1,"1f61f":1,"1f620":1,"1f621":1,"1f622":1,"1f623":1,"1f624":1,"1f625":1,"1f626":1,"1f627":1,"1f628":1,"1f629":1,"1f62a":1,"1f62b":1,"1f62c":1,"1f62d":1,"1f62e-200d-1f4a8":1,"1f62e":1,"1f62f":1,"1f630":1,"1f631":1,"1f632":1,"1f633":1,"1f634":1,"1f635-200d-1f4ab":1,"1f635":1,"1f636-200d-1f32b":"1f636-200d-1f32b-fe0f","1f636":1,"1f637":1,"1f638":1,"1f639":1,"1f63a":1,"1f63b":1,"1f63c":1,"1f63d":1,"1f63e":1,"1f63f":1,"1f640":1,"1f641":1,"1f642":1,"1f643":1,"1f644":1,"1f645-1f3fb-200d-2640":"1f645-1f3fb-200d-2640-fe0f","1f645-1f3fb-200d-2642":"1f645-1f3fb-200d-2642-fe0f","1f645-1f3fb":1,"1f645-1f3fc-200d-2640":"1f645-1f3fc-200d-2640-fe0f","1f645-1f3fc-200d-2642":"1f645-1f3fc-200d-2642-fe0f","1f645-1f3fc":1,"1f645-1f3fd-200d-2640":"1f645-1f3fd-200d-2640-fe0f","1f645-1f3fd-200d-2642":"1f645-1f3fd-200d-2642-fe0f","1f645-1f3fd":1,"1f645-1f3fe-200d-2640":"1f645-1f3fe-200d-2640-fe0f","1f645-1f3fe-200d-2642":"1f645-1f3fe-200d-2642-fe0f","1f645-1f3fe":1,"1f645-1f3ff-200d-2640":"1f645-1f3ff-200d-2640-fe0f","1f645-1f3ff-200d-2642":"1f645-1f3ff-200d-2642-fe0f","1f645-1f3ff":1,"1f645-200d-2640":"1f645-200d-2640-fe0f","1f645-200d-2642":"1f645-200d-2642-fe0f","1f645":1,"1f646-1f3fb-200d-2640":"1f646-1f3fb-200d-2640-fe0f","1f646-1f3fb-200d-2642":"1f646-1f3fb-200d-2642-fe0f","1f646-1f3fb":1,"1f646-1f3fc-200d-2640":"1f646-1f3fc-200d-2640-fe0f","1f646-1f3fc-200d-2642":"1f646-1f3fc-200d-2642-fe0f","1f646-1f3fc":1,"1f646-1f3fd-200d-2640":"1f646-1f3fd-200d-2640-fe0f","1f646-1f3fd-200d-2642":"1f646-1f3fd-200d-2642-fe0f","1f646-1f3fd":1,"1f646-1f3fe-200d-2640":"1f646-1f3fe-200d-2640-fe0f","1f646-1f3fe-200d-2642":"1f646-1f3fe-200d-2642-fe0f","1f646-1f3fe":1,"1f646-1f3ff-200d-2640":"1f646-1f3ff-200d-2640-fe0f","1f646-1f3ff-200d-2642":"1f646-1f3ff-200d-2642-fe0f","1f646-1f3ff":1,"1f646-200d-2640":"1f646-200d-2640-fe0f","1f646-200d-2642":"1f646-200d-2642-fe0f","1f646":1,"1f647-1f3fb-200d-2640":"1f647-1f3fb-200d-2640-fe0f","1f647-1f3fb-200d-2642":"1f647-1f3fb-200d-2642-fe0f","1f647-1f3fb":1,"1f647-1f3fc-200d-2640":"1f647-1f3fc-200d-2640-fe0f","1f647-1f3fc-200d-2642":"1f647-1f3fc-200d-2642-fe0f","1f647-1f3fc":1,"1f647-1f3fd-200d-2640":"1f647-1f3fd-200d-2640-fe0f","1f647-1f3fd-200d-2642":"1f647-1f3fd-200d-2642-fe0f","1f647-1f3fd":1,"1f647-1f3fe-200d-2640":"1f647-1f3fe-200d-2640-fe0f","1f647-1f3fe-200d-2642":"1f647-1f3fe-200d-2642-fe0f","1f647-1f3fe":1,"1f647-1f3ff-200d-2640":"1f647-1f3ff-200d-2640-fe0f","1f647-1f3ff-200d-2642":"1f647-1f3ff-200d-2642-fe0f","1f647-1f3ff":1,"1f647-200d-2640":"1f647-200d-2640-fe0f","1f647-200d-2642":"1f647-200d-2642-fe0f","1f647":1,"1f648":1,"1f649":1,"1f64a":1,"1f64b-1f3fb-200d-2640":"1f64b-1f3fb-200d-2640-fe0f","1f64b-1f3fb-200d-2642":"1f64b-1f3fb-200d-2642-fe0f","1f64b-1f3fb":1,"1f64b-1f3fc-200d-2640":"1f64b-1f3fc-200d-2640-fe0f","1f64b-1f3fc-200d-2642":"1f64b-1f3fc-200d-2642-fe0f","1f64b-1f3fc":1,"1f64b-1f3fd-200d-2640":"1f64b-1f3fd-200d-2640-fe0f","1f64b-1f3fd-200d-2642":"1f64b-1f3fd-200d-2642-fe0f","1f64b-1f3fd":1,"1f64b-1f3fe-200d-2640":"1f64b-1f3fe-200d-2640-fe0f","1f64b-1f3fe-200d-2642":"1f64b-1f3fe-200d-2642-fe0f","1f64b-1f3fe":1,"1f64b-1f3ff-200d-2640":"1f64b-1f3ff-200d-2640-fe0f","1f64b-1f3ff-200d-2642":"1f64b-1f3ff-200d-2642-fe0f","1f64b-1f3ff":1,"1f64b-200d-2640":"1f64b-200d-2640-fe0f","1f64b-200d-2642":"1f64b-200d-2642-fe0f","1f64b":1,"1f64c-1f3fb":1,"1f64c-1f3fc":1,"1f64c-1f3fd":1,"1f64c-1f3fe":1,"1f64c-1f3ff":1,"1f64c":1,"1f64d-1f3fb-200d-2640":"1f64d-1f3fb-200d-2640-fe0f","1f64d-1f3fb-200d-2642":"1f64d-1f3fb-200d-2642-fe0f","1f64d-1f3fb":1,"1f64d-1f3fc-200d-2640":"1f64d-1f3fc-200d-2640-fe0f","1f64d-1f3fc-200d-2642":"1f64d-1f3fc-200d-2642-fe0f","1f64d-1f3fc":1,"1f64d-1f3fd-200d-2640":"1f64d-1f3fd-200d-2640-fe0f","1f64d-1f3fd-200d-2642":"1f64d-1f3fd-200d-2642-fe0f","1f64d-1f3fd":1,"1f64d-1f3fe-200d-2640":"1f64d-1f3fe-200d-2640-fe0f","1f64d-1f3fe-200d-2642":"1f64d-1f3fe-200d-2642-fe0f","1f64d-1f3fe":1,"1f64d-1f3ff-200d-2640":"1f64d-1f3ff-200d-2640-fe0f","1f64d-1f3ff-200d-2642":"1f64d-1f3ff-200d-2642-fe0f","1f64d-1f3ff":1,"1f64d-200d-2640":"1f64d-200d-2640-fe0f","1f64d-200d-2642":"1f64d-200d-2642-fe0f","1f64d":1,"1f64e-1f3fb-200d-2640":"1f64e-1f3fb-200d-2640-fe0f","1f64e-1f3fb-200d-2642":"1f64e-1f3fb-200d-2642-fe0f","1f64e-1f3fb":1,"1f64e-1f3fc-200d-2640":"1f64e-1f3fc-200d-2640-fe0f","1f64e-1f3fc-200d-2642":"1f64e-1f3fc-200d-2642-fe0f","1f64e-1f3fc":1,"1f64e-1f3fd-200d-2640":"1f64e-1f3fd-200d-2640-fe0f","1f64e-1f3fd-200d-2642":"1f64e-1f3fd-200d-2642-fe0f","1f64e-1f3fd":1,"1f64e-1f3fe-200d-2640":"1f64e-1f3fe-200d-2640-fe0f","1f64e-1f3fe-200d-2642":"1f64e-1f3fe-200d-2642-fe0f","1f64e-1f3fe":1,"1f64e-1f3ff-200d-2640":"1f64e-1f3ff-200d-2640-fe0f","1f64e-1f3ff-200d-2642":"1f64e-1f3ff-200d-2642-fe0f","1f64e-1f3ff":1,"1f64e-200d-2640":"1f64e-200d-2640-fe0f","1f64e-200d-2642":"1f64e-200d-2642-fe0f","1f64e":1,"1f64f-1f3fb":1,"1f64f-1f3fc":1,"1f64f-1f3fd":1,"1f64f-1f3fe":1,"1f64f-1f3ff":1,"1f64f":1,"1f680":1,"1f681":1,"1f682":1,"1f683":1,"1f684":1,"1f685":1,"1f686":1,"1f687":1,"1f688":1,"1f689":1,"1f68a":1,"1f68b":1,"1f68c":1,"1f68d":1,"1f68e":1,"1f68f":1,"1f690":1,"1f691":1,"1f692":1,"1f693":1,"1f694":1,"1f695":1,"1f696":1,"1f697":1,"1f698":1,"1f699":1,"1f69a":1,"1f69b":1,"1f69c":1,"1f69d":1,"1f69e":1,"1f69f":1,"1f6a0":1,"1f6a1":1,"1f6a2":1,"1f6a3-1f3fb-200d-2640":"1f6a3-1f3fb-200d-2640-fe0f","1f6a3-1f3fb-200d-2642":"1f6a3-1f3fb-200d-2642-fe0f","1f6a3-1f3fb":1,"1f6a3-1f3fc-200d-2640":"1f6a3-1f3fc-200d-2640-fe0f","1f6a3-1f3fc-200d-2642":"1f6a3-1f3fc-200d-2642-fe0f","1f6a3-1f3fc":1,"1f6a3-1f3fd-200d-2640":"1f6a3-1f3fd-200d-2640-fe0f","1f6a3-1f3fd-200d-2642":"1f6a3-1f3fd-200d-2642-fe0f","1f6a3-1f3fd":1,"1f6a3-1f3fe-200d-2640":"1f6a3-1f3fe-200d-2640-fe0f","1f6a3-1f3fe-200d-2642":"1f6a3-1f3fe-200d-2642-fe0f","1f6a3-1f3fe":1,"1f6a3-1f3ff-200d-2640":"1f6a3-1f3ff-200d-2640-fe0f","1f6a3-1f3ff-200d-2642":"1f6a3-1f3ff-200d-2642-fe0f","1f6a3-1f3ff":1,"1f6a3-200d-2640":"1f6a3-200d-2640-fe0f","1f6a3-200d-2642":"1f6a3-200d-2642-fe0f","1f6a3":1,"1f6a4":1,"1f6a5":1,"1f6a6":1,"1f6a7":1,"1f6a8":1,"1f6a9":1,"1f6aa":1,"1f6ab":1,"1f6ac":1,"1f6ad":1,"1f6ae":1,"1f6af":1,"1f6b0":1,"1f6b1":1,"1f6b2":1,"1f6b3":1,"1f6b4-1f3fb-200d-2640":"1f6b4-1f3fb-200d-2640-fe0f","1f6b4-1f3fb-200d-2642":"1f6b4-1f3fb-200d-2642-fe0f","1f6b4-1f3fb":1,"1f6b4-1f3fc-200d-2640":"1f6b4-1f3fc-200d-2640-fe0f","1f6b4-1f3fc-200d-2642":"1f6b4-1f3fc-200d-2642-fe0f","1f6b4-1f3fc":1,"1f6b4-1f3fd-200d-2640":"1f6b4-1f3fd-200d-2640-fe0f","1f6b4-1f3fd-200d-2642":"1f6b4-1f3fd-200d-2642-fe0f","1f6b4-1f3fd":1,"1f6b4-1f3fe-200d-2640":"1f6b4-1f3fe-200d-2640-fe0f","1f6b4-1f3fe-200d-2642":"1f6b4-1f3fe-200d-2642-fe0f","1f6b4-1f3fe":1,"1f6b4-1f3ff-200d-2640":"1f6b4-1f3ff-200d-2640-fe0f","1f6b4-1f3ff-200d-2642":"1f6b4-1f3ff-200d-2642-fe0f","1f6b4-1f3ff":1,"1f6b4-200d-2640":"1f6b4-200d-2640-fe0f","1f6b4-200d-2642":"1f6b4-200d-2642-fe0f","1f6b4":1,"1f6b5-1f3fb-200d-2640":"1f6b5-1f3fb-200d-2640-fe0f","1f6b5-1f3fb-200d-2642":"1f6b5-1f3fb-200d-2642-fe0f","1f6b5-1f3fb":1,"1f6b5-1f3fc-200d-2640":"1f6b5-1f3fc-200d-2640-fe0f","1f6b5-1f3fc-200d-2642":"1f6b5-1f3fc-200d-2642-fe0f","1f6b5-1f3fc":1,"1f6b5-1f3fd-200d-2640":"1f6b5-1f3fd-200d-2640-fe0f","1f6b5-1f3fd-200d-2642":"1f6b5-1f3fd-200d-2642-fe0f","1f6b5-1f3fd":1,"1f6b5-1f3fe-200d-2640":"1f6b5-1f3fe-200d-2640-fe0f","1f6b5-1f3fe-200d-2642":"1f6b5-1f3fe-200d-2642-fe0f","1f6b5-1f3fe":1,"1f6b5-1f3ff-200d-2640":"1f6b5-1f3ff-200d-2640-fe0f","1f6b5-1f3ff-200d-2642":"1f6b5-1f3ff-200d-2642-fe0f","1f6b5-1f3ff":1,"1f6b5-200d-2640":"1f6b5-200d-2640-fe0f","1f6b5-200d-2642":"1f6b5-200d-2642-fe0f","1f6b5":1,"1f6b6-1f3fb-200d-2640":"1f6b6-1f3fb-200d-2640-fe0f","1f6b6-1f3fb-200d-2642":"1f6b6-1f3fb-200d-2642-fe0f","1f6b6-1f3fb":1,"1f6b6-1f3fc-200d-2640":"1f6b6-1f3fc-200d-2640-fe0f","1f6b6-1f3fc-200d-2642":"1f6b6-1f3fc-200d-2642-fe0f","1f6b6-1f3fc":1,"1f6b6-1f3fd-200d-2640":"1f6b6-1f3fd-200d-2640-fe0f","1f6b6-1f3fd-200d-2642":"1f6b6-1f3fd-200d-2642-fe0f","1f6b6-1f3fd":1,"1f6b6-1f3fe-200d-2640":"1f6b6-1f3fe-200d-2640-fe0f","1f6b6-1f3fe-200d-2642":"1f6b6-1f3fe-200d-2642-fe0f","1f6b6-1f3fe":1,"1f6b6-1f3ff-200d-2640":"1f6b6-1f3ff-200d-2640-fe0f","1f6b6-1f3ff-200d-2642":"1f6b6-1f3ff-200d-2642-fe0f","1f6b6-1f3ff":1,"1f6b6-200d-2640":"1f6b6-200d-2640-fe0f","1f6b6-200d-2642":"1f6b6-200d-2642-fe0f","1f6b6":1,"1f6b7":1,"1f6b8":1,"1f6b9":1,"1f6ba":1,"1f6bb":1,"1f6bc":1,"1f6bd":1,"1f6be":1,"1f6bf":1,"1f6c0-1f3fb":1,"1f6c0-1f3fc":1,"1f6c0-1f3fd":1,"1f6c0-1f3fe":1,"1f6c0-1f3ff":1,"1f6c0":1,"1f6c1":1,"1f6c2":1,"1f6c3":1,"1f6c4":1,"1f6c5":1,"1f6cb":1,"1f6cc-1f3fb":1,"1f6cc-1f3fc":1,"1f6cc-1f3fd":1,"1f6cc-1f3fe":1,"1f6cc-1f3ff":1,"1f6cc":1,"1f6cd":1,"1f6ce":1,"1f6cf":1,"1f6d0":1,"1f6d1":1,"1f6d2":1,"1f6d5":1,"1f6d6":1,"1f6d7":1,"1f6dc":1,"1f6dd":1,"1f6de":1,"1f6df":1,"1f6e0":1,"1f6e1":1,"1f6e2":1,"1f6e3":1,"1f6e4":1,"1f6e5":1,"1f6e9":1,"1f6eb":1,"1f6ec":1,"1f6f0":1,"1f6f3":1,"1f6f4":1,"1f6f5":1,"1f6f6":1,"1f6f7":1,"1f6f8":1,"1f6f9":1,"1f6fa":1,"1f6fb":1,"1f6fc":1,"1f7e0":1,"1f7e1":1,"1f7e2":1,"1f7e3":1,"1f7e4":1,"1f7e5":1,"1f7e6":1,"1f7e7":1,"1f7e8":1,"1f7e9":1,"1f7ea":1,"1f7eb":1,"1f7f0":1,"1f90c-1f3fb":1,"1f90c-1f3fc":1,"1f90c-1f3fd":1,"1f90c-1f3fe":1,"1f90c-1f3ff":1,"1f90c":1,"1f90d":1,"1f90e":1,"1f90f-1f3fb":1,"1f90f-1f3fc":1,"1f90f-1f3fd":1,"1f90f-1f3fe":1,"1f90f-1f3ff":1,"1f90f":1,"1f910":1,"1f911":1,"1f912":1,"1f913":1,"1f914":1,"1f915":1,"1f916":1,"1f917":1,"1f918-1f3fb":1,"1f918-1f3fc":1,"1f918-1f3fd":1,"1f918-1f3fe":1,"1f918-1f3ff":1,"1f918":1,"1f919-1f3fb":1,"1f919-1f3fc":1,"1f919-1f3fd":1,"1f919-1f3fe":1,"1f919-1f3ff":1,"1f919":1,"1f91a-1f3fb":1,"1f91a-1f3fc":1,"1f91a-1f3fd":1,"1f91a-1f3fe":1,"1f91a-1f3ff":1,"1f91a":1,"1f91b-1f3fb":1,"1f91b-1f3fc":1,"1f91b-1f3fd":1,"1f91b-1f3fe":1,"1f91b-1f3ff":1,"1f91b":1,"1f91c-1f3fb":1,"1f91c-1f3fc":1,"1f91c-1f3fd":1,"1f91c-1f3fe":1,"1f91c-1f3ff":1,"1f91c":1,"1f91d-1f3fb":1,"1f91d-1f3fc":1,"1f91d-1f3fd":1,"1f91d-1f3fe":1,"1f91d-1f3ff":1,"1f91d":1,"1f91e-1f3fb":1,"1f91e-1f3fc":1,"1f91e-1f3fd":1,"1f91e-1f3fe":1,"1f91e-1f3ff":1,"1f91e":1,"1f91f-1f3fb":1,"1f91f-1f3fc":1,"1f91f-1f3fd":1,"1f91f-1f3fe":1,"1f91f-1f3ff":1,"1f91f":1,"1f920":1,"1f921":1,"1f922":1,"1f923":1,"1f924":1,"1f925":1,"1f926-1f3fb-200d-2640":"1f926-1f3fb-200d-2640-fe0f","1f926-1f3fb-200d-2642":"1f926-1f3fb-200d-2642-fe0f","1f926-1f3fb":1,"1f926-1f3fc-200d-2640":"1f926-1f3fc-200d-2640-fe0f","1f926-1f3fc-200d-2642":"1f926-1f3fc-200d-2642-fe0f","1f926-1f3fc":1,"1f926-1f3fd-200d-2640":"1f926-1f3fd-200d-2640-fe0f","1f926-1f3fd-200d-2642":"1f926-1f3fd-200d-2642-fe0f","1f926-1f3fd":1,"1f926-1f3fe-200d-2640":"1f926-1f3fe-200d-2640-fe0f","1f926-1f3fe-200d-2642":"1f926-1f3fe-200d-2642-fe0f","1f926-1f3fe":1,"1f926-1f3ff-200d-2640":"1f926-1f3ff-200d-2640-fe0f","1f926-1f3ff-200d-2642":"1f926-1f3ff-200d-2642-fe0f","1f926-1f3ff":1,"1f926-200d-2640":"1f926-200d-2640-fe0f","1f926-200d-2642":"1f926-200d-2642-fe0f","1f926":1,"1f927":1,"1f928":1,"1f929":1,"1f92a":1,"1f92b":1,"1f92c":1,"1f92d":1,"1f92e":1,"1f92f":1,"1f930-1f3fb":1,"1f930-1f3fc":1,"1f930-1f3fd":1,"1f930-1f3fe":1,"1f930-1f3ff":1,"1f930":1,"1f931-1f3fb":1,"1f931-1f3fc":1,"1f931-1f3fd":1,"1f931-1f3fe":1,"1f931-1f3ff":1,"1f931":1,"1f932-1f3fb":1,"1f932-1f3fc":1,"1f932-1f3fd":1,"1f932-1f3fe":1,"1f932-1f3ff":1,"1f932":1,"1f933-1f3fb":1,"1f933-1f3fc":1,"1f933-1f3fd":1,"1f933-1f3fe":1,"1f933-1f3ff":1,"1f933":1,"1f934-1f3fb":1,"1f934-1f3fc":1,"1f934-1f3fd":1,"1f934-1f3fe":1,"1f934-1f3ff":1,"1f934":1,"1f935-1f3fb-200d-2640":"1f935-1f3fb-200d-2640-fe0f","1f935-1f3fb-200d-2642":"1f935-1f3fb-200d-2642-fe0f","1f935-1f3fb":1,"1f935-1f3fc-200d-2640":"1f935-1f3fc-200d-2640-fe0f","1f935-1f3fc-200d-2642":"1f935-1f3fc-200d-2642-fe0f","1f935-1f3fc":1,"1f935-1f3fd-200d-2640":"1f935-1f3fd-200d-2640-fe0f","1f935-1f3fd-200d-2642":"1f935-1f3fd-200d-2642-fe0f","1f935-1f3fd":1,"1f935-1f3fe-200d-2640":"1f935-1f3fe-200d-2640-fe0f","1f935-1f3fe-200d-2642":"1f935-1f3fe-200d-2642-fe0f","1f935-1f3fe":1,"1f935-1f3ff-200d-2640":"1f935-1f3ff-200d-2640-fe0f","1f935-1f3ff-200d-2642":"1f935-1f3ff-200d-2642-fe0f","1f935-1f3ff":1,"1f935-200d-2640":"1f935-200d-2640-fe0f","1f935-200d-2642":"1f935-200d-2642-fe0f","1f935":1,"1f936-1f3fb":1,"1f936-1f3fc":1,"1f936-1f3fd":1,"1f936-1f3fe":1,"1f936-1f3ff":1,"1f936":1,"1f937-1f3fb-200d-2640":"1f937-1f3fb-200d-2640-fe0f","1f937-1f3fb-200d-2642":"1f937-1f3fb-200d-2642-fe0f","1f937-1f3fb":1,"1f937-1f3fc-200d-2640":"1f937-1f3fc-200d-2640-fe0f","1f937-1f3fc-200d-2642":"1f937-1f3fc-200d-2642-fe0f","1f937-1f3fc":1,"1f937-1f3fd-200d-2640":"1f937-1f3fd-200d-2640-fe0f","1f937-1f3fd-200d-2642":"1f937-1f3fd-200d-2642-fe0f","1f937-1f3fd":1,"1f937-1f3fe-200d-2640":"1f937-1f3fe-200d-2640-fe0f","1f937-1f3fe-200d-2642":"1f937-1f3fe-200d-2642-fe0f","1f937-1f3fe":1,"1f937-1f3ff-200d-2640":"1f937-1f3ff-200d-2640-fe0f","1f937-1f3ff-200d-2642":"1f937-1f3ff-200d-2642-fe0f","1f937-1f3ff":1,"1f937-200d-2640":"1f937-200d-2640-fe0f","1f937-200d-2642":"1f937-200d-2642-fe0f","1f937":1,"1f938-1f3fb-200d-2640":"1f938-1f3fb-200d-2640-fe0f","1f938-1f3fb-200d-2642":"1f938-1f3fb-200d-2642-fe0f","1f938-1f3fb":1,"1f938-1f3fc-200d-2640":"1f938-1f3fc-200d-2640-fe0f","1f938-1f3fc-200d-2642":"1f938-1f3fc-200d-2642-fe0f","1f938-1f3fc":1,"1f938-1f3fd-200d-2640":"1f938-1f3fd-200d-2640-fe0f","1f938-1f3fd-200d-2642":"1f938-1f3fd-200d-2642-fe0f","1f938-1f3fd":1,"1f938-1f3fe-200d-2640":"1f938-1f3fe-200d-2640-fe0f","1f938-1f3fe-200d-2642":"1f938-1f3fe-200d-2642-fe0f","1f938-1f3fe":1,"1f938-1f3ff-200d-2640":"1f938-1f3ff-200d-2640-fe0f","1f938-1f3ff-200d-2642":"1f938-1f3ff-200d-2642-fe0f","1f938-1f3ff":1,"1f938-200d-2640":"1f938-200d-2640-fe0f","1f938-200d-2642":"1f938-200d-2642-fe0f","1f938":1,"1f939-1f3fb-200d-2640":"1f939-1f3fb-200d-2640-fe0f","1f939-1f3fb-200d-2642":"1f939-1f3fb-200d-2642-fe0f","1f939-1f3fb":1,"1f939-1f3fc-200d-2640":"1f939-1f3fc-200d-2640-fe0f","1f939-1f3fc-200d-2642":"1f939-1f3fc-200d-2642-fe0f","1f939-1f3fc":1,"1f939-1f3fd-200d-2640":"1f939-1f3fd-200d-2640-fe0f","1f939-1f3fd-200d-2642":"1f939-1f3fd-200d-2642-fe0f","1f939-1f3fd":1,"1f939-1f3fe-200d-2640":"1f939-1f3fe-200d-2640-fe0f","1f939-1f3fe-200d-2642":"1f939-1f3fe-200d-2642-fe0f","1f939-1f3fe":1,"1f939-1f3ff-200d-2640":"1f939-1f3ff-200d-2640-fe0f","1f939-1f3ff-200d-2642":"1f939-1f3ff-200d-2642-fe0f","1f939-1f3ff":1,"1f939-200d-2640":"1f939-200d-2640-fe0f","1f939-200d-2642":"1f939-200d-2642-fe0f","1f939":1,"1f93a":1,"1f93c-200d-2640":"1f93c-200d-2640-fe0f","1f93c-200d-2642":"1f93c-200d-2642-fe0f","1f93c":1,"1f93d-1f3fb-200d-2640":"1f93d-1f3fb-200d-2640-fe0f","1f93d-1f3fb-200d-2642":"1f93d-1f3fb-200d-2642-fe0f","1f93d-1f3fb":1,"1f93d-1f3fc-200d-2640":"1f93d-1f3fc-200d-2640-fe0f","1f93d-1f3fc-200d-2642":"1f93d-1f3fc-200d-2642-fe0f","1f93d-1f3fc":1,"1f93d-1f3fd-200d-2640":"1f93d-1f3fd-200d-2640-fe0f","1f93d-1f3fd-200d-2642":"1f93d-1f3fd-200d-2642-fe0f","1f93d-1f3fd":1,"1f93d-1f3fe-200d-2640":"1f93d-1f3fe-200d-2640-fe0f","1f93d-1f3fe-200d-2642":"1f93d-1f3fe-200d-2642-fe0f","1f93d-1f3fe":1,"1f93d-1f3ff-200d-2640":"1f93d-1f3ff-200d-2640-fe0f","1f93d-1f3ff-200d-2642":"1f93d-1f3ff-200d-2642-fe0f","1f93d-1f3ff":1,"1f93d-200d-2640":"1f93d-200d-2640-fe0f","1f93d-200d-2642":"1f93d-200d-2642-fe0f","1f93d":1,"1f93e-1f3fb-200d-2640":"1f93e-1f3fb-200d-2640-fe0f","1f93e-1f3fb-200d-2642":"1f93e-1f3fb-200d-2642-fe0f","1f93e-1f3fb":1,"1f93e-1f3fc-200d-2640":"1f93e-1f3fc-200d-2640-fe0f","1f93e-1f3fc-200d-2642":"1f93e-1f3fc-200d-2642-fe0f","1f93e-1f3fc":1,"1f93e-1f3fd-200d-2640":"1f93e-1f3fd-200d-2640-fe0f","1f93e-1f3fd-200d-2642":"1f93e-1f3fd-200d-2642-fe0f","1f93e-1f3fd":1,"1f93e-1f3fe-200d-2640":"1f93e-1f3fe-200d-2640-fe0f","1f93e-1f3fe-200d-2642":"1f93e-1f3fe-200d-2642-fe0f","1f93e-1f3fe":1,"1f93e-1f3ff-200d-2640":"1f93e-1f3ff-200d-2640-fe0f","1f93e-1f3ff-200d-2642":"1f93e-1f3ff-200d-2642-fe0f","1f93e-1f3ff":1,"1f93e-200d-2640":"1f93e-200d-2640-fe0f","1f93e-200d-2642":"1f93e-200d-2642-fe0f","1f93e":1,"1f93f":1,"1f940":1,"1f941":1,"1f942":1,"1f943":1,"1f944":1,"1f945":1,"1f947":1,"1f948":1,"1f949":1,"1f94a":1,"1f94b":1,"1f94c":1,"1f94d":1,"1f94e":1,"1f94f":1,"1f950":1,"1f951":1,"1f952":1,"1f953":1,"1f954":1,"1f955":1,"1f956":1,"1f957":1,"1f958":1,"1f959":1,"1f95a":1,"1f95b":1,"1f95c":1,"1f95d":1,"1f95e":1,"1f95f":1,"1f960":1,"1f961":1,"1f962":1,"1f963":1,"1f964":1,"1f965":1,"1f966":1,"1f967":1,"1f968":1,"1f969":1,"1f96a":1,"1f96b":1,"1f96c":1,"1f96d":1,"1f96e":1,"1f96f":1,"1f970":1,"1f971":1,"1f972":1,"1f973":1,"1f974":1,"1f975":1,"1f976":1,"1f977-1f3fb":1,"1f977-1f3fc":1,"1f977-1f3fd":1,"1f977-1f3fe":1,"1f977-1f3ff":1,"1f977":1,"1f978":1,"1f979":1,"1f97a":1,"1f97b":1,"1f97c":1,"1f97d":1,"1f97e":1,"1f97f":1,"1f980":1,"1f981":1,"1f982":1,"1f983":1,"1f984":1,"1f985":1,"1f986":1,"1f987":1,"1f988":1,"1f989":1,"1f98a":1,"1f98b":1,"1f98c":1,"1f98d":1,"1f98e":1,"1f98f":1,"1f990":1,"1f991":1,"1f992":1,"1f993":1,"1f994":1,"1f995":1,"1f996":1,"1f997":1,"1f998":1,"1f999":1,"1f99a":1,"1f99b":1,"1f99c":1,"1f99d":1,"1f99e":1,"1f99f":1,"1f9a0":1,"1f9a1":1,"1f9a2":1,"1f9a3":1,"1f9a4":1,"1f9a5":1,"1f9a6":1,"1f9a7":1,"1f9a8":1,"1f9a9":1,"1f9aa":1,"1f9ab":1,"1f9ac":1,"1f9ad":1,"1f9ae":1,"1f9af":1,"1f9b0":1,"1f9b1":1,"1f9b2":1,"1f9b3":1,"1f9b4":1,"1f9b5-1f3fb":1,"1f9b5-1f3fc":1,"1f9b5-1f3fd":1,"1f9b5-1f3fe":1,"1f9b5-1f3ff":1,"1f9b5":1,"1f9b6-1f3fb":1,"1f9b6-1f3fc":1,"1f9b6-1f3fd":1,"1f9b6-1f3fe":1,"1f9b6-1f3ff":1,"1f9b6":1,"1f9b7":1,"1f9b8-1f3fb-200d-2640":"1f9b8-1f3fb-200d-2640-fe0f","1f9b8-1f3fb-200d-2642":"1f9b8-1f3fb-200d-2642-fe0f","1f9b8-1f3fb":1,"1f9b8-1f3fc-200d-2640":"1f9b8-1f3fc-200d-2640-fe0f","1f9b8-1f3fc-200d-2642":"1f9b8-1f3fc-200d-2642-fe0f","1f9b8-1f3fc":1,"1f9b8-1f3fd-200d-2640":"1f9b8-1f3fd-200d-2640-fe0f","1f9b8-1f3fd-200d-2642":"1f9b8-1f3fd-200d-2642-fe0f","1f9b8-1f3fd":1,"1f9b8-1f3fe-200d-2640":"1f9b8-1f3fe-200d-2640-fe0f","1f9b8-1f3fe-200d-2642":"1f9b8-1f3fe-200d-2642-fe0f","1f9b8-1f3fe":1,"1f9b8-1f3ff-200d-2640":"1f9b8-1f3ff-200d-2640-fe0f","1f9b8-1f3ff-200d-2642":"1f9b8-1f3ff-200d-2642-fe0f","1f9b8-1f3ff":1,"1f9b8-200d-2640":"1f9b8-200d-2640-fe0f","1f9b8-200d-2642":"1f9b8-200d-2642-fe0f","1f9b8":1,"1f9b9-1f3fb-200d-2640":"1f9b9-1f3fb-200d-2640-fe0f","1f9b9-1f3fb-200d-2642":"1f9b9-1f3fb-200d-2642-fe0f","1f9b9-1f3fb":1,"1f9b9-1f3fc-200d-2640":"1f9b9-1f3fc-200d-2640-fe0f","1f9b9-1f3fc-200d-2642":"1f9b9-1f3fc-200d-2642-fe0f","1f9b9-1f3fc":1,"1f9b9-1f3fd-200d-2640":"1f9b9-1f3fd-200d-2640-fe0f","1f9b9-1f3fd-200d-2642":"1f9b9-1f3fd-200d-2642-fe0f","1f9b9-1f3fd":1,"1f9b9-1f3fe-200d-2640":"1f9b9-1f3fe-200d-2640-fe0f","1f9b9-1f3fe-200d-2642":"1f9b9-1f3fe-200d-2642-fe0f","1f9b9-1f3fe":1,"1f9b9-1f3ff-200d-2640":"1f9b9-1f3ff-200d-2640-fe0f","1f9b9-1f3ff-200d-2642":"1f9b9-1f3ff-200d-2642-fe0f","1f9b9-1f3ff":1,"1f9b9-200d-2640":"1f9b9-200d-2640-fe0f","1f9b9-200d-2642":"1f9b9-200d-2642-fe0f","1f9b9":1,"1f9ba":1,"1f9bb-1f3fb":1,"1f9bb-1f3fc":1,"1f9bb-1f3fd":1,"1f9bb-1f3fe":1,"1f9bb-1f3ff":1,"1f9bb":1,"1f9bc":1,"1f9bd":1,"1f9be":1,"1f9bf":1,"1f9c0":1,"1f9c1":1,"1f9c2":1,"1f9c3":1,"1f9c4":1,"1f9c5":1,"1f9c6":1,"1f9c7":1,"1f9c8":1,"1f9c9":1,"1f9ca":1,"1f9cb":1,"1f9cc":1,"1f9cd-1f3fb-200d-2640":"1f9cd-1f3fb-200d-2640-fe0f","1f9cd-1f3fb-200d-2642":"1f9cd-1f3fb-200d-2642-fe0f","1f9cd-1f3fb":1,"1f9cd-1f3fc-200d-2640":"1f9cd-1f3fc-200d-2640-fe0f","1f9cd-1f3fc-200d-2642":"1f9cd-1f3fc-200d-2642-fe0f","1f9cd-1f3fc":1,"1f9cd-1f3fd-200d-2640":"1f9cd-1f3fd-200d-2640-fe0f","1f9cd-1f3fd-200d-2642":"1f9cd-1f3fd-200d-2642-fe0f","1f9cd-1f3fd":1,"1f9cd-1f3fe-200d-2640":"1f9cd-1f3fe-200d-2640-fe0f","1f9cd-1f3fe-200d-2642":"1f9cd-1f3fe-200d-2642-fe0f","1f9cd-1f3fe":1,"1f9cd-1f3ff-200d-2640":"1f9cd-1f3ff-200d-2640-fe0f","1f9cd-1f3ff-200d-2642":"1f9cd-1f3ff-200d-2642-fe0f","1f9cd-1f3ff":1,"1f9cd-200d-2640":"1f9cd-200d-2640-fe0f","1f9cd-200d-2642":"1f9cd-200d-2642-fe0f","1f9cd":1,"1f9ce-1f3fb-200d-2640":"1f9ce-1f3fb-200d-2640-fe0f","1f9ce-1f3fb-200d-2642":"1f9ce-1f3fb-200d-2642-fe0f","1f9ce-1f3fb":1,"1f9ce-1f3fc-200d-2640":"1f9ce-1f3fc-200d-2640-fe0f","1f9ce-1f3fc-200d-2642":"1f9ce-1f3fc-200d-2642-fe0f","1f9ce-1f3fc":1,"1f9ce-1f3fd-200d-2640":"1f9ce-1f3fd-200d-2640-fe0f","1f9ce-1f3fd-200d-2642":"1f9ce-1f3fd-200d-2642-fe0f","1f9ce-1f3fd":1,"1f9ce-1f3fe-200d-2640":"1f9ce-1f3fe-200d-2640-fe0f","1f9ce-1f3fe-200d-2642":"1f9ce-1f3fe-200d-2642-fe0f","1f9ce-1f3fe":1,"1f9ce-1f3ff-200d-2640":"1f9ce-1f3ff-200d-2640-fe0f","1f9ce-1f3ff-200d-2642":"1f9ce-1f3ff-200d-2642-fe0f","1f9ce-1f3ff":1,"1f9ce-200d-2640":"1f9ce-200d-2640-fe0f","1f9ce-200d-2642":"1f9ce-200d-2642-fe0f","1f9ce":1,"1f9cf-1f3fb-200d-2640":"1f9cf-1f3fb-200d-2640-fe0f","1f9cf-1f3fb-200d-2642":"1f9cf-1f3fb-200d-2642-fe0f","1f9cf-1f3fb":1,"1f9cf-1f3fc-200d-2640":"1f9cf-1f3fc-200d-2640-fe0f","1f9cf-1f3fc-200d-2642":"1f9cf-1f3fc-200d-2642-fe0f","1f9cf-1f3fc":1,"1f9cf-1f3fd-200d-2640":"1f9cf-1f3fd-200d-2640-fe0f","1f9cf-1f3fd-200d-2642":"1f9cf-1f3fd-200d-2642-fe0f","1f9cf-1f3fd":1,"1f9cf-1f3fe-200d-2640":"1f9cf-1f3fe-200d-2640-fe0f","1f9cf-1f3fe-200d-2642":"1f9cf-1f3fe-200d-2642-fe0f","1f9cf-1f3fe":1,"1f9cf-1f3ff-200d-2640":"1f9cf-1f3ff-200d-2640-fe0f","1f9cf-1f3ff-200d-2642":"1f9cf-1f3ff-200d-2642-fe0f","1f9cf-1f3ff":1,"1f9cf-200d-2640":"1f9cf-200d-2640-fe0f","1f9cf-200d-2642":"1f9cf-200d-2642-fe0f","1f9cf":1,"1f9d0":1,"1f9d1-1f3fb-200d-1f33e":1,"1f9d1-1f3fb-200d-1f373":1,"1f9d1-1f3fb-200d-1f37c":1,"1f9d1-1f3fb-200d-1f384":1,"1f9d1-1f3fb-200d-1f393":1,"1f9d1-1f3fb-200d-1f3a4":1,"1f9d1-1f3fb-200d-1f3a8":1,"1f9d1-1f3fb-200d-1f3eb":1,"1f9d1-1f3fb-200d-1f3ed":1,"1f9d1-1f3fb-200d-1f4bb":1,"1f9d1-1f3fb-200d-1f4bc":1,"1f9d1-1f3fb-200d-1f527":1,"1f9d1-1f3fb-200d-1f52c":1,"1f9d1-1f3fb-200d-1f680":1,"1f9d1-1f3fb-200d-1f692":1,"1f9d1-1f3fb-200d-1f91d-200d-1f9d1-1f3fb":1,"1f9d1-1f3fb-200d-1f91d-200d-1f9d1-1f3fc":1,"1f9d1-1f3fb-200d-1f91d-200d-1f9d1-1f3fd":1,"1f9d1-1f3fb-200d-1f91d-200d-1f9d1-1f3fe":1,"1f9d1-1f3fb-200d-1f91d-200d-1f9d1-1f3ff":1,"1f9d1-1f3fb-200d-1f9af":1,"1f9d1-1f3fb-200d-1f9b0":1,"1f9d1-1f3fb-200d-1f9b1":1,"1f9d1-1f3fb-200d-1f9b2":1,"1f9d1-1f3fb-200d-1f9b3":1,"1f9d1-1f3fb-200d-1f9bc":1,"1f9d1-1f3fb-200d-1f9bd":1,"1f9d1-1f3fb-200d-2695":"1f9d1-1f3fb-200d-2695-fe0f","1f9d1-1f3fb-200d-2696":"1f9d1-1f3fb-200d-2696-fe0f","1f9d1-1f3fb-200d-2708":"1f9d1-1f3fb-200d-2708-fe0f","1f9d1-1f3fb-200d-2764-200d-1f48b-200d-1f9d1-1f3fc":"1f9d1-1f3fb-200d-2764-fe0f-200d-1f48b-200d-1f9d1-1f3fc","1f9d1-1f3fb-200d-2764-200d-1f48b-200d-1f9d1-1f3fd":"1f9d1-1f3fb-200d-2764-fe0f-200d-1f48b-200d-1f9d1-1f3fd","1f9d1-1f3fb-200d-2764-200d-1f48b-200d-1f9d1-1f3fe":"1f9d1-1f3fb-200d-2764-fe0f-200d-1f48b-200d-1f9d1-1f3fe","1f9d1-1f3fb-200d-2764-200d-1f48b-200d-1f9d1-1f3ff":"1f9d1-1f3fb-200d-2764-fe0f-200d-1f48b-200d-1f9d1-1f3ff","1f9d1-1f3fb-200d-2764-200d-1f9d1-1f3fc":"1f9d1-1f3fb-200d-2764-fe0f-200d-1f9d1-1f3fc","1f9d1-1f3fb-200d-2764-200d-1f9d1-1f3fd":"1f9d1-1f3fb-200d-2764-fe0f-200d-1f9d1-1f3fd","1f9d1-1f3fb-200d-2764-200d-1f9d1-1f3fe":"1f9d1-1f3fb-200d-2764-fe0f-200d-1f9d1-1f3fe","1f9d1-1f3fb-200d-2764-200d-1f9d1-1f3ff":"1f9d1-1f3fb-200d-2764-fe0f-200d-1f9d1-1f3ff","1f9d1-1f3fb":1,"1f9d1-1f3fc-200d-1f33e":1,"1f9d1-1f3fc-200d-1f373":1,"1f9d1-1f3fc-200d-1f37c":1,"1f9d1-1f3fc-200d-1f384":1,"1f9d1-1f3fc-200d-1f393":1,"1f9d1-1f3fc-200d-1f3a4":1,"1f9d1-1f3fc-200d-1f3a8":1,"1f9d1-1f3fc-200d-1f3eb":1,"1f9d1-1f3fc-200d-1f3ed":1,"1f9d1-1f3fc-200d-1f4bb":1,"1f9d1-1f3fc-200d-1f4bc":1,"1f9d1-1f3fc-200d-1f527":1,"1f9d1-1f3fc-200d-1f52c":1,"1f9d1-1f3fc-200d-1f680":1,"1f9d1-1f3fc-200d-1f692":1,"1f9d1-1f3fc-200d-1f91d-200d-1f9d1-1f3fb":1,"1f9d1-1f3fc-200d-1f91d-200d-1f9d1-1f3fc":1,"1f9d1-1f3fc-200d-1f91d-200d-1f9d1-1f3fd":1,"1f9d1-1f3fc-200d-1f91d-200d-1f9d1-1f3fe":1,"1f9d1-1f3fc-200d-1f91d-200d-1f9d1-1f3ff":1,"1f9d1-1f3fc-200d-1f9af":1,"1f9d1-1f3fc-200d-1f9b0":1,"1f9d1-1f3fc-200d-1f9b1":1,"1f9d1-1f3fc-200d-1f9b2":1,"1f9d1-1f3fc-200d-1f9b3":1,"1f9d1-1f3fc-200d-1f9bc":1,"1f9d1-1f3fc-200d-1f9bd":1,"1f9d1-1f3fc-200d-2695":"1f9d1-1f3fc-200d-2695-fe0f","1f9d1-1f3fc-200d-2696":"1f9d1-1f3fc-200d-2696-fe0f","1f9d1-1f3fc-200d-2708":"1f9d1-1f3fc-200d-2708-fe0f","1f9d1-1f3fc-200d-2764-200d-1f48b-200d-1f9d1-1f3fb":"1f9d1-1f3fc-200d-2764-fe0f-200d-1f48b-200d-1f9d1-1f3fb","1f9d1-1f3fc-200d-2764-200d-1f48b-200d-1f9d1-1f3fd":"1f9d1-1f3fc-200d-2764-fe0f-200d-1f48b-200d-1f9d1-1f3fd","1f9d1-1f3fc-200d-2764-200d-1f48b-200d-1f9d1-1f3fe":"1f9d1-1f3fc-200d-2764-fe0f-200d-1f48b-200d-1f9d1-1f3fe","1f9d1-1f3fc-200d-2764-200d-1f48b-200d-1f9d1-1f3ff":"1f9d1-1f3fc-200d-2764-fe0f-200d-1f48b-200d-1f9d1-1f3ff","1f9d1-1f3fc-200d-2764-200d-1f9d1-1f3fb":"1f9d1-1f3fc-200d-2764-fe0f-200d-1f9d1-1f3fb","1f9d1-1f3fc-200d-2764-200d-1f9d1-1f3fd":"1f9d1-1f3fc-200d-2764-fe0f-200d-1f9d1-1f3fd","1f9d1-1f3fc-200d-2764-200d-1f9d1-1f3fe":"1f9d1-1f3fc-200d-2764-fe0f-200d-1f9d1-1f3fe","1f9d1-1f3fc-200d-2764-200d-1f9d1-1f3ff":"1f9d1-1f3fc-200d-2764-fe0f-200d-1f9d1-1f3ff","1f9d1-1f3fc":1,"1f9d1-1f3fd-200d-1f33e":1,"1f9d1-1f3fd-200d-1f373":1,"1f9d1-1f3fd-200d-1f37c":1,"1f9d1-1f3fd-200d-1f384":1,"1f9d1-1f3fd-200d-1f393":1,"1f9d1-1f3fd-200d-1f3a4":1,"1f9d1-1f3fd-200d-1f3a8":1,"1f9d1-1f3fd-200d-1f3eb":1,"1f9d1-1f3fd-200d-1f3ed":1,"1f9d1-1f3fd-200d-1f4bb":1,"1f9d1-1f3fd-200d-1f4bc":1,"1f9d1-1f3fd-200d-1f527":1,"1f9d1-1f3fd-200d-1f52c":1,"1f9d1-1f3fd-200d-1f680":1,"1f9d1-1f3fd-200d-1f692":1,"1f9d1-1f3fd-200d-1f91d-200d-1f9d1-1f3fb":1,"1f9d1-1f3fd-200d-1f91d-200d-1f9d1-1f3fc":1,"1f9d1-1f3fd-200d-1f91d-200d-1f9d1-1f3fd":1,"1f9d1-1f3fd-200d-1f91d-200d-1f9d1-1f3fe":1,"1f9d1-1f3fd-200d-1f91d-200d-1f9d1-1f3ff":1,"1f9d1-1f3fd-200d-1f9af":1,"1f9d1-1f3fd-200d-1f9b0":1,"1f9d1-1f3fd-200d-1f9b1":1,"1f9d1-1f3fd-200d-1f9b2":1,"1f9d1-1f3fd-200d-1f9b3":1,"1f9d1-1f3fd-200d-1f9bc":1,"1f9d1-1f3fd-200d-1f9bd":1,"1f9d1-1f3fd-200d-2695":"1f9d1-1f3fd-200d-2695-fe0f","1f9d1-1f3fd-200d-2696":"1f9d1-1f3fd-200d-2696-fe0f","1f9d1-1f3fd-200d-2708":"1f9d1-1f3fd-200d-2708-fe0f","1f9d1-1f3fd-200d-2764-200d-1f48b-200d-1f9d1-1f3fb":"1f9d1-1f3fd-200d-2764-fe0f-200d-1f48b-200d-1f9d1-1f3fb","1f9d1-1f3fd-200d-2764-200d-1f48b-200d-1f9d1-1f3fc":"1f9d1-1f3fd-200d-2764-fe0f-200d-1f48b-200d-1f9d1-1f3fc","1f9d1-1f3fd-200d-2764-200d-1f48b-200d-1f9d1-1f3fe":"1f9d1-1f3fd-200d-2764-fe0f-200d-1f48b-200d-1f9d1-1f3fe","1f9d1-1f3fd-200d-2764-200d-1f48b-200d-1f9d1-1f3ff":"1f9d1-1f3fd-200d-2764-fe0f-200d-1f48b-200d-1f9d1-1f3ff","1f9d1-1f3fd-200d-2764-200d-1f9d1-1f3fb":"1f9d1-1f3fd-200d-2764-fe0f-200d-1f9d1-1f3fb","1f9d1-1f3fd-200d-2764-200d-1f9d1-1f3fc":"1f9d1-1f3fd-200d-2764-fe0f-200d-1f9d1-1f3fc","1f9d1-1f3fd-200d-2764-200d-1f9d1-1f3fe":"1f9d1-1f3fd-200d-2764-fe0f-200d-1f9d1-1f3fe","1f9d1-1f3fd-200d-2764-200d-1f9d1-1f3ff":"1f9d1-1f3fd-200d-2764-fe0f-200d-1f9d1-1f3ff","1f9d1-1f3fd":1,"1f9d1-1f3fe-200d-1f33e":1,"1f9d1-1f3fe-200d-1f373":1,"1f9d1-1f3fe-200d-1f37c":1,"1f9d1-1f3fe-200d-1f384":1,"1f9d1-1f3fe-200d-1f393":1,"1f9d1-1f3fe-200d-1f3a4":1,"1f9d1-1f3fe-200d-1f3a8":1,"1f9d1-1f3fe-200d-1f3eb":1,"1f9d1-1f3fe-200d-1f3ed":1,"1f9d1-1f3fe-200d-1f4bb":1,"1f9d1-1f3fe-200d-1f4bc":1,"1f9d1-1f3fe-200d-1f527":1,"1f9d1-1f3fe-200d-1f52c":1,"1f9d1-1f3fe-200d-1f680":1,"1f9d1-1f3fe-200d-1f692":1,"1f9d1-1f3fe-200d-1f91d-200d-1f9d1-1f3fb":1,"1f9d1-1f3fe-200d-1f91d-200d-1f9d1-1f3fc":1,"1f9d1-1f3fe-200d-1f91d-200d-1f9d1-1f3fd":1,"1f9d1-1f3fe-200d-1f91d-200d-1f9d1-1f3fe":1,"1f9d1-1f3fe-200d-1f91d-200d-1f9d1-1f3ff":1,"1f9d1-1f3fe-200d-1f9af":1,"1f9d1-1f3fe-200d-1f9b0":1,"1f9d1-1f3fe-200d-1f9b1":1,"1f9d1-1f3fe-200d-1f9b2":1,"1f9d1-1f3fe-200d-1f9b3":1,"1f9d1-1f3fe-200d-1f9bc":1,"1f9d1-1f3fe-200d-1f9bd":1,"1f9d1-1f3fe-200d-2695":"1f9d1-1f3fe-200d-2695-fe0f","1f9d1-1f3fe-200d-2696":"1f9d1-1f3fe-200d-2696-fe0f","1f9d1-1f3fe-200d-2708":"1f9d1-1f3fe-200d-2708-fe0f","1f9d1-1f3fe-200d-2764-200d-1f48b-200d-1f9d1-1f3fb":"1f9d1-1f3fe-200d-2764-fe0f-200d-1f48b-200d-1f9d1-1f3fb","1f9d1-1f3fe-200d-2764-200d-1f48b-200d-1f9d1-1f3fc":"1f9d1-1f3fe-200d-2764-fe0f-200d-1f48b-200d-1f9d1-1f3fc","1f9d1-1f3fe-200d-2764-200d-1f48b-200d-1f9d1-1f3fd":"1f9d1-1f3fe-200d-2764-fe0f-200d-1f48b-200d-1f9d1-1f3fd","1f9d1-1f3fe-200d-2764-200d-1f48b-200d-1f9d1-1f3ff":"1f9d1-1f3fe-200d-2764-fe0f-200d-1f48b-200d-1f9d1-1f3ff","1f9d1-1f3fe-200d-2764-200d-1f9d1-1f3fb":"1f9d1-1f3fe-200d-2764-fe0f-200d-1f9d1-1f3fb","1f9d1-1f3fe-200d-2764-200d-1f9d1-1f3fc":"1f9d1-1f3fe-200d-2764-fe0f-200d-1f9d1-1f3fc","1f9d1-1f3fe-200d-2764-200d-1f9d1-1f3fd":"1f9d1-1f3fe-200d-2764-fe0f-200d-1f9d1-1f3fd","1f9d1-1f3fe-200d-2764-200d-1f9d1-1f3ff":"1f9d1-1f3fe-200d-2764-fe0f-200d-1f9d1-1f3ff","1f9d1-1f3fe":1,"1f9d1-1f3ff-200d-1f33e":1,"1f9d1-1f3ff-200d-1f373":1,"1f9d1-1f3ff-200d-1f37c":1,"1f9d1-1f3ff-200d-1f384":1,"1f9d1-1f3ff-200d-1f393":1,"1f9d1-1f3ff-200d-1f3a4":1,"1f9d1-1f3ff-200d-1f3a8":1,"1f9d1-1f3ff-200d-1f3eb":1,"1f9d1-1f3ff-200d-1f3ed":1,"1f9d1-1f3ff-200d-1f4bb":1,"1f9d1-1f3ff-200d-1f4bc":1,"1f9d1-1f3ff-200d-1f527":1,"1f9d1-1f3ff-200d-1f52c":1,"1f9d1-1f3ff-200d-1f680":1,"1f9d1-1f3ff-200d-1f692":1,"1f9d1-1f3ff-200d-1f91d-200d-1f9d1-1f3fb":1,"1f9d1-1f3ff-200d-1f91d-200d-1f9d1-1f3fc":1,"1f9d1-1f3ff-200d-1f91d-200d-1f9d1-1f3fd":1,"1f9d1-1f3ff-200d-1f91d-200d-1f9d1-1f3fe":1,"1f9d1-1f3ff-200d-1f91d-200d-1f9d1-1f3ff":1,"1f9d1-1f3ff-200d-1f9af":1,"1f9d1-1f3ff-200d-1f9b0":1,"1f9d1-1f3ff-200d-1f9b1":1,"1f9d1-1f3ff-200d-1f9b2":1,"1f9d1-1f3ff-200d-1f9b3":1,"1f9d1-1f3ff-200d-1f9bc":1,"1f9d1-1f3ff-200d-1f9bd":1,"1f9d1-1f3ff-200d-2695":"1f9d1-1f3ff-200d-2695-fe0f","1f9d1-1f3ff-200d-2696":"1f9d1-1f3ff-200d-2696-fe0f","1f9d1-1f3ff-200d-2708":"1f9d1-1f3ff-200d-2708-fe0f","1f9d1-1f3ff-200d-2764-200d-1f48b-200d-1f9d1-1f3fb":"1f9d1-1f3ff-200d-2764-fe0f-200d-1f48b-200d-1f9d1-1f3fb","1f9d1-1f3ff-200d-2764-200d-1f48b-200d-1f9d1-1f3fc":"1f9d1-1f3ff-200d-2764-fe0f-200d-1f48b-200d-1f9d1-1f3fc","1f9d1-1f3ff-200d-2764-200d-1f48b-200d-1f9d1-1f3fd":"1f9d1-1f3ff-200d-2764-fe0f-200d-1f48b-200d-1f9d1-1f3fd","1f9d1-1f3ff-200d-2764-200d-1f48b-200d-1f9d1-1f3fe":"1f9d1-1f3ff-200d-2764-fe0f-200d-1f48b-200d-1f9d1-1f3fe","1f9d1-1f3ff-200d-2764-200d-1f9d1-1f3fb":"1f9d1-1f3ff-200d-2764-fe0f-200d-1f9d1-1f3fb","1f9d1-1f3ff-200d-2764-200d-1f9d1-1f3fc":"1f9d1-1f3ff-200d-2764-fe0f-200d-1f9d1-1f3fc","1f9d1-1f3ff-200d-2764-200d-1f9d1-1f3fd":"1f9d1-1f3ff-200d-2764-fe0f-200d-1f9d1-1f3fd","1f9d1-1f3ff-200d-2764-200d-1f9d1-1f3fe":"1f9d1-1f3ff-200d-2764-fe0f-200d-1f9d1-1f3fe","1f9d1-1f3ff":1,"1f9d1-200d-1f33e":1,"1f9d1-200d-1f373":1,"1f9d1-200d-1f37c":1,"1f9d1-200d-1f384":1,"1f9d1-200d-1f393":1,"1f9d1-200d-1f3a4":1,"1f9d1-200d-1f3a8":1,"1f9d1-200d-1f3eb":1,"1f9d1-200d-1f3ed":1,"1f9d1-200d-1f4bb":1,"1f9d1-200d-1f4bc":1,"1f9d1-200d-1f527":1,"1f9d1-200d-1f52c":1,"1f9d1-200d-1f680":1,"1f9d1-200d-1f692":1,"1f9d1-200d-1f91d-200d-1f9d1":1,"1f9d1-200d-1f9af":1,"1f9d1-200d-1f9b0":1,"1f9d1-200d-1f9b1":1,"1f9d1-200d-1f9b2":1,"1f9d1-200d-1f9b3":1,"1f9d1-200d-1f9bc":1,"1f9d1-200d-1f9bd":1,"1f9d1-200d-2695":"1f9d1-200d-2695-fe0f","1f9d1-200d-2696":"1f9d1-200d-2696-fe0f","1f9d1-200d-2708":"1f9d1-200d-2708-fe0f","1f9d1":1,"1f9d2-1f3fb":1,"1f9d2-1f3fc":1,"1f9d2-1f3fd":1,"1f9d2-1f3fe":1,"1f9d2-1f3ff":1,"1f9d2":1,"1f9d3-1f3fb":1,"1f9d3-1f3fc":1,"1f9d3-1f3fd":1,"1f9d3-1f3fe":1,"1f9d3-1f3ff":1,"1f9d3":1,"1f9d4-1f3fb-200d-2640":"1f9d4-1f3fb-200d-2640-fe0f","1f9d4-1f3fb-200d-2642":"1f9d4-1f3fb-200d-2642-fe0f","1f9d4-1f3fb":1,"1f9d4-1f3fc-200d-2640":"1f9d4-1f3fc-200d-2640-fe0f","1f9d4-1f3fc-200d-2642":"1f9d4-1f3fc-200d-2642-fe0f","1f9d4-1f3fc":1,"1f9d4-1f3fd-200d-2640":"1f9d4-1f3fd-200d-2640-fe0f","1f9d4-1f3fd-200d-2642":"1f9d4-1f3fd-200d-2642-fe0f","1f9d4-1f3fd":1,"1f9d4-1f3fe-200d-2640":"1f9d4-1f3fe-200d-2640-fe0f","1f9d4-1f3fe-200d-2642":"1f9d4-1f3fe-200d-2642-fe0f","1f9d4-1f3fe":1,"1f9d4-1f3ff-200d-2640":"1f9d4-1f3ff-200d-2640-fe0f","1f9d4-1f3ff-200d-2642":"1f9d4-1f3ff-200d-2642-fe0f","1f9d4-1f3ff":1,"1f9d4-200d-2640":"1f9d4-200d-2640-fe0f","1f9d4-200d-2642":"1f9d4-200d-2642-fe0f","1f9d4":1,"1f9d5-1f3fb":1,"1f9d5-1f3fc":1,"1f9d5-1f3fd":1,"1f9d5-1f3fe":1,"1f9d5-1f3ff":1,"1f9d5":1,"1f9d6-1f3fb-200d-2640":"1f9d6-1f3fb-200d-2640-fe0f","1f9d6-1f3fb-200d-2642":"1f9d6-1f3fb-200d-2642-fe0f","1f9d6-1f3fb":1,"1f9d6-1f3fc-200d-2640":"1f9d6-1f3fc-200d-2640-fe0f","1f9d6-1f3fc-200d-2642":"1f9d6-1f3fc-200d-2642-fe0f","1f9d6-1f3fc":1,"1f9d6-1f3fd-200d-2640":"1f9d6-1f3fd-200d-2640-fe0f","1f9d6-1f3fd-200d-2642":"1f9d6-1f3fd-200d-2642-fe0f","1f9d6-1f3fd":1,"1f9d6-1f3fe-200d-2640":"1f9d6-1f3fe-200d-2640-fe0f","1f9d6-1f3fe-200d-2642":"1f9d6-1f3fe-200d-2642-fe0f","1f9d6-1f3fe":1,"1f9d6-1f3ff-200d-2640":"1f9d6-1f3ff-200d-2640-fe0f","1f9d6-1f3ff-200d-2642":"1f9d6-1f3ff-200d-2642-fe0f","1f9d6-1f3ff":1,"1f9d6-200d-2640":"1f9d6-200d-2640-fe0f","1f9d6-200d-2642":"1f9d6-200d-2642-fe0f","1f9d6":1,"1f9d7-1f3fb-200d-2640":"1f9d7-1f3fb-200d-2640-fe0f","1f9d7-1f3fb-200d-2642":"1f9d7-1f3fb-200d-2642-fe0f","1f9d7-1f3fb":1,"1f9d7-1f3fc-200d-2640":"1f9d7-1f3fc-200d-2640-fe0f","1f9d7-1f3fc-200d-2642":"1f9d7-1f3fc-200d-2642-fe0f","1f9d7-1f3fc":1,"1f9d7-1f3fd-200d-2640":"1f9d7-1f3fd-200d-2640-fe0f","1f9d7-1f3fd-200d-2642":"1f9d7-1f3fd-200d-2642-fe0f","1f9d7-1f3fd":1,"1f9d7-1f3fe-200d-2640":"1f9d7-1f3fe-200d-2640-fe0f","1f9d7-1f3fe-200d-2642":"1f9d7-1f3fe-200d-2642-fe0f","1f9d7-1f3fe":1,"1f9d7-1f3ff-200d-2640":"1f9d7-1f3ff-200d-2640-fe0f","1f9d7-1f3ff-200d-2642":"1f9d7-1f3ff-200d-2642-fe0f","1f9d7-1f3ff":1,"1f9d7-200d-2640":"1f9d7-200d-2640-fe0f","1f9d7-200d-2642":"1f9d7-200d-2642-fe0f","1f9d7":1,"1f9d8-1f3fb-200d-2640":"1f9d8-1f3fb-200d-2640-fe0f","1f9d8-1f3fb-200d-2642":"1f9d8-1f3fb-200d-2642-fe0f","1f9d8-1f3fb":1,"1f9d8-1f3fc-200d-2640":"1f9d8-1f3fc-200d-2640-fe0f","1f9d8-1f3fc-200d-2642":"1f9d8-1f3fc-200d-2642-fe0f","1f9d8-1f3fc":1,"1f9d8-1f3fd-200d-2640":"1f9d8-1f3fd-200d-2640-fe0f","1f9d8-1f3fd-200d-2642":"1f9d8-1f3fd-200d-2642-fe0f","1f9d8-1f3fd":1,"1f9d8-1f3fe-200d-2640":"1f9d8-1f3fe-200d-2640-fe0f","1f9d8-1f3fe-200d-2642":"1f9d8-1f3fe-200d-2642-fe0f","1f9d8-1f3fe":1,"1f9d8-1f3ff-200d-2640":"1f9d8-1f3ff-200d-2640-fe0f","1f9d8-1f3ff-200d-2642":"1f9d8-1f3ff-200d-2642-fe0f","1f9d8-1f3ff":1,"1f9d8-200d-2640":"1f9d8-200d-2640-fe0f","1f9d8-200d-2642":"1f9d8-200d-2642-fe0f","1f9d8":1,"1f9d9-1f3fb-200d-2640":"1f9d9-1f3fb-200d-2640-fe0f","1f9d9-1f3fb-200d-2642":"1f9d9-1f3fb-200d-2642-fe0f","1f9d9-1f3fb":1,"1f9d9-1f3fc-200d-2640":"1f9d9-1f3fc-200d-2640-fe0f","1f9d9-1f3fc-200d-2642":"1f9d9-1f3fc-200d-2642-fe0f","1f9d9-1f3fc":1,"1f9d9-1f3fd-200d-2640":"1f9d9-1f3fd-200d-2640-fe0f","1f9d9-1f3fd-200d-2642":"1f9d9-1f3fd-200d-2642-fe0f","1f9d9-1f3fd":1,"1f9d9-1f3fe-200d-2640":"1f9d9-1f3fe-200d-2640-fe0f","1f9d9-1f3fe-200d-2642":"1f9d9-1f3fe-200d-2642-fe0f","1f9d9-1f3fe":1,"1f9d9-1f3ff-200d-2640":"1f9d9-1f3ff-200d-2640-fe0f","1f9d9-1f3ff-200d-2642":"1f9d9-1f3ff-200d-2642-fe0f","1f9d9-1f3ff":1,"1f9d9-200d-2640":"1f9d9-200d-2640-fe0f","1f9d9-200d-2642":"1f9d9-200d-2642-fe0f","1f9d9":1,"1f9da-1f3fb-200d-2640":"1f9da-1f3fb-200d-2640-fe0f","1f9da-1f3fb-200d-2642":"1f9da-1f3fb-200d-2642-fe0f","1f9da-1f3fb":1,"1f9da-1f3fc-200d-2640":"1f9da-1f3fc-200d-2640-fe0f","1f9da-1f3fc-200d-2642":"1f9da-1f3fc-200d-2642-fe0f","1f9da-1f3fc":1,"1f9da-1f3fd-200d-2640":"1f9da-1f3fd-200d-2640-fe0f","1f9da-1f3fd-200d-2642":"1f9da-1f3fd-200d-2642-fe0f","1f9da-1f3fd":1,"1f9da-1f3fe-200d-2640":"1f9da-1f3fe-200d-2640-fe0f","1f9da-1f3fe-200d-2642":"1f9da-1f3fe-200d-2642-fe0f","1f9da-1f3fe":1,"1f9da-1f3ff-200d-2640":"1f9da-1f3ff-200d-2640-fe0f","1f9da-1f3ff-200d-2642":"1f9da-1f3ff-200d-2642-fe0f","1f9da-1f3ff":1,"1f9da-200d-2640":"1f9da-200d-2640-fe0f","1f9da-200d-2642":"1f9da-200d-2642-fe0f","1f9da":1,"1f9db-1f3fb-200d-2640":"1f9db-1f3fb-200d-2640-fe0f","1f9db-1f3fb-200d-2642":"1f9db-1f3fb-200d-2642-fe0f","1f9db-1f3fb":1,"1f9db-1f3fc-200d-2640":"1f9db-1f3fc-200d-2640-fe0f","1f9db-1f3fc-200d-2642":"1f9db-1f3fc-200d-2642-fe0f","1f9db-1f3fc":1,"1f9db-1f3fd-200d-2640":"1f9db-1f3fd-200d-2640-fe0f","1f9db-1f3fd-200d-2642":"1f9db-1f3fd-200d-2642-fe0f","1f9db-1f3fd":1,"1f9db-1f3fe-200d-2640":"1f9db-1f3fe-200d-2640-fe0f","1f9db-1f3fe-200d-2642":"1f9db-1f3fe-200d-2642-fe0f","1f9db-1f3fe":1,"1f9db-1f3ff-200d-2640":"1f9db-1f3ff-200d-2640-fe0f","1f9db-1f3ff-200d-2642":"1f9db-1f3ff-200d-2642-fe0f","1f9db-1f3ff":1,"1f9db-200d-2640":"1f9db-200d-2640-fe0f","1f9db-200d-2642":"1f9db-200d-2642-fe0f","1f9db":1,"1f9dc-1f3fb-200d-2640":"1f9dc-1f3fb-200d-2640-fe0f","1f9dc-1f3fb-200d-2642":"1f9dc-1f3fb-200d-2642-fe0f","1f9dc-1f3fb":1,"1f9dc-1f3fc-200d-2640":"1f9dc-1f3fc-200d-2640-fe0f","1f9dc-1f3fc-200d-2642":"1f9dc-1f3fc-200d-2642-fe0f","1f9dc-1f3fc":1,"1f9dc-1f3fd-200d-2640":"1f9dc-1f3fd-200d-2640-fe0f","1f9dc-1f3fd-200d-2642":"1f9dc-1f3fd-200d-2642-fe0f","1f9dc-1f3fd":1,"1f9dc-1f3fe-200d-2640":"1f9dc-1f3fe-200d-2640-fe0f","1f9dc-1f3fe-200d-2642":"1f9dc-1f3fe-200d-2642-fe0f","1f9dc-1f3fe":1,"1f9dc-1f3ff-200d-2640":"1f9dc-1f3ff-200d-2640-fe0f","1f9dc-1f3ff-200d-2642":"1f9dc-1f3ff-200d-2642-fe0f","1f9dc-1f3ff":1,"1f9dc-200d-2640":"1f9dc-200d-2640-fe0f","1f9dc-200d-2642":"1f9dc-200d-2642-fe0f","1f9dc":1,"1f9dd-1f3fb-200d-2640":"1f9dd-1f3fb-200d-2640-fe0f","1f9dd-1f3fb-200d-2642":"1f9dd-1f3fb-200d-2642-fe0f","1f9dd-1f3fb":1,"1f9dd-1f3fc-200d-2640":"1f9dd-1f3fc-200d-2640-fe0f","1f9dd-1f3fc-200d-2642":"1f9dd-1f3fc-200d-2642-fe0f","1f9dd-1f3fc":1,"1f9dd-1f3fd-200d-2640":"1f9dd-1f3fd-200d-2640-fe0f","1f9dd-1f3fd-200d-2642":"1f9dd-1f3fd-200d-2642-fe0f","1f9dd-1f3fd":1,"1f9dd-1f3fe-200d-2640":"1f9dd-1f3fe-200d-2640-fe0f","1f9dd-1f3fe-200d-2642":"1f9dd-1f3fe-200d-2642-fe0f","1f9dd-1f3fe":1,"1f9dd-1f3ff-200d-2640":"1f9dd-1f3ff-200d-2640-fe0f","1f9dd-1f3ff-200d-2642":"1f9dd-1f3ff-200d-2642-fe0f","1f9dd-1f3ff":1,"1f9dd-200d-2640":"1f9dd-200d-2640-fe0f","1f9dd-200d-2642":"1f9dd-200d-2642-fe0f","1f9dd":1,"1f9de-200d-2640":"1f9de-200d-2640-fe0f","1f9de-200d-2642":"1f9de-200d-2642-fe0f","1f9de":1,"1f9df-200d-2640":"1f9df-200d-2640-fe0f","1f9df-200d-2642":"1f9df-200d-2642-fe0f","1f9df":1,"1f9e0":1,"1f9e1":1,"1f9e2":1,"1f9e3":1,"1f9e4":1,"1f9e5":1,"1f9e6":1,"1f9e7":1,"1f9e8":1,"1f9e9":1,"1f9ea":1,"1f9eb":1,"1f9ec":1,"1f9ed":1,"1f9ee":1,"1f9ef":1,"1f9f0":1,"1f9f1":1,"1f9f2":1,"1f9f3":1,"1f9f4":1,"1f9f5":1,"1f9f6":1,"1f9f7":1,"1f9f8":1,"1f9f9":1,"1f9fa":1,"1f9fb":1,"1f9fc":1,"1f9fd":1,"1f9fe":1,"1f9ff":1,"1fa70":1,"1fa71":1,"1fa72":1,"1fa73":1,"1fa74":1,"1fa75":1,"1fa76":1,"1fa77":1,"1fa78":1,"1fa79":1,"1fa7a":1,"1fa7b":1,"1fa7c":1,"1fa80":1,"1fa81":1,"1fa82":1,"1fa83":1,"1fa84":1,"1fa85":1,"1fa86":1,"1fa87":1,"1fa88":1,"1fa90":1,"1fa91":1,"1fa92":1,"1fa93":1,"1fa94":1,"1fa95":1,"1fa96":1,"1fa97":1,"1fa98":1,"1fa99":1,"1fa9a":1,"1fa9b":1,"1fa9c":1,"1fa9d":1,"1fa9e":1,"1fa9f":1,"1faa0":1,"1faa1":1,"1faa2":1,"1faa3":1,"1faa4":1,"1faa5":1,"1faa6":1,"1faa7":1,"1faa8":1,"1faa9":1,"1faaa":1,"1faab":1,"1faac":1,"1faad":1,"1faae":1,"1faaf":1,"1fab0":1,"1fab1":1,"1fab2":1,"1fab3":1,"1fab4":1,"1fab5":1,"1fab6":1,"1fab7":1,"1fab8":1,"1fab9":1,"1faba":1,"1fabb":1,"1fabc":1,"1fabd":1,"1fabf":1,"1fac0":1,"1fac1":1,"1fac2":1,"1fac3-1f3fb":1,"1fac3-1f3fc":1,"1fac3-1f3fd":1,"1fac3-1f3fe":1,"1fac3-1f3ff":1,"1fac3":1,"1fac4-1f3fb":1,"1fac4-1f3fc":1,"1fac4-1f3fd":1,"1fac4-1f3fe":1,"1fac4-1f3ff":1,"1fac4":1,"1fac5-1f3fb":1,"1fac5-1f3fc":1,"1fac5-1f3fd":1,"1fac5-1f3fe":1,"1fac5-1f3ff":1,"1fac5":1,"1face":1,"1facf":1,"1fad0":1,"1fad1":1,"1fad2":1,"1fad3":1,"1fad4":1,"1fad5":1,"1fad6":1,"1fad7":1,"1fad8":1,"1fad9":1,"1fada":1,"1fadb":1,"1fae0":1,"1fae1":1,"1fae2":1,"1fae3":1,"1fae4":1,"1fae5":1,"1fae6":1,"1fae7":1,"1fae8":1,"1faf0-1f3fb":1,"1faf0-1f3fc":1,"1faf0-1f3fd":1,"1faf0-1f3fe":1,"1faf0-1f3ff":1,"1faf0":1,"1faf1-1f3fb-200d-1faf2-1f3fc":1,"1faf1-1f3fb-200d-1faf2-1f3fd":1,"1faf1-1f3fb-200d-1faf2-1f3fe":1,"1faf1-1f3fb-200d-1faf2-1f3ff":1,"1faf1-1f3fb":1,"1faf1-1f3fc-200d-1faf2-1f3fb":1,"1faf1-1f3fc-200d-1faf2-1f3fd":1,"1faf1-1f3fc-200d-1faf2-1f3fe":1,"1faf1-1f3fc-200d-1faf2-1f3ff":1,"1faf1-1f3fc":1,"1faf1-1f3fd-200d-1faf2-1f3fb":1,"1faf1-1f3fd-200d-1faf2-1f3fc":1,"1faf1-1f3fd-200d-1faf2-1f3fe":1,"1faf1-1f3fd-200d-1faf2-1f3ff":1,"1faf1-1f3fd":1,"1faf1-1f3fe-200d-1faf2-1f3fb":1,"1faf1-1f3fe-200d-1faf2-1f3fc":1,"1faf1-1f3fe-200d-1faf2-1f3fd":1,"1faf1-1f3fe-200d-1faf2-1f3ff":1,"1faf1-1f3fe":1,"1faf1-1f3ff-200d-1faf2-1f3fb":1,"1faf1-1f3ff-200d-1faf2-1f3fc":1,"1faf1-1f3ff-200d-1faf2-1f3fd":1,"1faf1-1f3ff-200d-1faf2-1f3fe":1,"1faf1-1f3ff":1,"1faf1":1,"1faf2-1f3fb":1,"1faf2-1f3fc":1,"1faf2-1f3fd":1,"1faf2-1f3fe":1,"1faf2-1f3ff":1,"1faf2":1,"1faf3-1f3fb":1,"1faf3-1f3fc":1,"1faf3-1f3fd":1,"1faf3-1f3fe":1,"1faf3-1f3ff":1,"1faf3":1,"1faf4-1f3fb":1,"1faf4-1f3fc":1,"1faf4-1f3fd":1,"1faf4-1f3fe":1,"1faf4-1f3ff":1,"1faf4":1,"1faf5-1f3fb":1,"1faf5-1f3fc":1,"1faf5-1f3fd":1,"1faf5-1f3fe":1,"1faf5-1f3ff":1,"1faf5":1,"1faf6-1f3fb":1,"1faf6-1f3fc":1,"1faf6-1f3fd":1,"1faf6-1f3fe":1,"1faf6-1f3ff":1,"1faf6":1,"1faf7-1f3fb":1,"1faf7-1f3fc":1,"1faf7-1f3fd":1,"1faf7-1f3fe":1,"1faf7-1f3ff":1,"1faf7":1,"1faf8-1f3fb":1,"1faf8-1f3fc":1,"1faf8-1f3fd":1,"1faf8-1f3fe":1,"1faf8-1f3ff":1,"1faf8":1,"203c":1,"2049":1,"2122":1,"2139":1,"2194":1,"2195":1,"2196":1,"2197":1,"2198":1,"2199":1,"21a9":1,"21aa":1,"23-20e3":1,"231a":1,"231b":1,"2328":1,"23cf":1,"23e9":1,"23ea":1,"23eb":1,"23ec":1,"23ed":1,"23ee":1,"23ef":1,"23f0":1,"23f1":1,"23f2":1,"23f3":1,"23f8":1,"23f9":1,"23fa":1,"24c2":1,"25aa":1,"25ab":1,"25b6":1,"25c0":1,"25fb":1,"25fc":1,"25fd":1,"25fe":1,"2600":1,"2601":1,"2602":1,"2603":1,"2604":1,"260e":1,"2611":1,"2614":1,"2615":1,"2618":1,"261d-1f3fb":1,"261d-1f3fc":1,"261d-1f3fd":1,"261d-1f3fe":1,"261d-1f3ff":1,"261d":1,"2620":1,"2622":1,"2623":1,"2626":1,"262a":1,"262e":1,"262f":1,"2638":1,"2639":1,"263a":1,"2640":1,"2642":1,"2648":1,"2649":1,"264a":1,"264b":1,"264c":1,"264d":1,"264e":1,"264f":1,"2650":1,"2651":1,"2652":1,"2653":1,"265f":1,"2660":1,"2663":1,"2665":1,"2666":1,"2668":1,"267b":1,"267e":1,"267f":1,"2692":1,"2693":1,"2694":1,"2695":1,"2696":1,"2697":1,"2699":1,"269b":1,"269c":1,"26a0":1,"26a1":1,"26a7":1,"26aa":1,"26ab":1,"26b0":1,"26b1":1,"26bd":1,"26be":1,"26c4":1,"26c5":1,"26c8":1,"26ce":1,"26cf":1,"26d1":1,"26d3":1,"26d4":1,"26e9":1,"26ea":1,"26f0":1,"26f1":1,"26f2":1,"26f3":1,"26f4":1,"26f5":1,"26f7-1f3fb":1,"26f7-1f3fc":1,"26f7-1f3fd":1,"26f7-1f3fe":1,"26f7-1f3ff":1,"26f7":1,"26f8":1,"26f9-1f3fb-200d-2640":"26f9-1f3fb-200d-2640-fe0f","26f9-1f3fb-200d-2642":"26f9-1f3fb-200d-2642-fe0f","26f9-1f3fb":1,"26f9-1f3fc-200d-2640":"26f9-1f3fc-200d-2640-fe0f","26f9-1f3fc-200d-2642":"26f9-1f3fc-200d-2642-fe0f","26f9-1f3fc":1,"26f9-1f3fd-200d-2640":"26f9-1f3fd-200d-2640-fe0f","26f9-1f3fd-200d-2642":"26f9-1f3fd-200d-2642-fe0f","26f9-1f3fd":1,"26f9-1f3fe-200d-2640":"26f9-1f3fe-200d-2640-fe0f","26f9-1f3fe-200d-2642":"26f9-1f3fe-200d-2642-fe0f","26f9-1f3fe":1,"26f9-1f3ff-200d-2640":"26f9-1f3ff-200d-2640-fe0f","26f9-1f3ff-200d-2642":"26f9-1f3ff-200d-2642-fe0f","26f9-1f3ff":1,"26f9-200d-2640":"26f9-fe0f-200d-2640-fe0f","26f9-200d-2642":"26f9-fe0f-200d-2642-fe0f","26f9":1,"26fa":1,"26fd":1,"2702":1,"2705":1,"2708":1,"2709":1,"270a-1f3fb":1,"270a-1f3fc":1,"270a-1f3fd":1,"270a-1f3fe":1,"270a-1f3ff":1,"270a":1,"270b-1f3fb":1,"270b-1f3fc":1,"270b-1f3fd":1,"270b-1f3fe":1,"270b-1f3ff":1,"270b":1,"270c-1f3fb":1,"270c-1f3fc":1,"270c-1f3fd":1,"270c-1f3fe":1,"270c-1f3ff":1,"270c":1,"270d-1f3fb":1,"270d-1f3fc":1,"270d-1f3fd":1,"270d-1f3fe":1,"270d-1f3ff":1,"270d":1,"270f":1,"2712":1,"2714":1,"2716":1,"271d":1,"2721":1,"2728":1,"2733":1,"2734":1,"2744":1,"2747":1,"274c":1,"274e":1,"2753":1,"2754":1,"2755":1,"2757":1,"2763":1,"2764-200d-1f525":"2764-fe0f-200d-1f525","2764-200d-1fa79":"2764-fe0f-200d-1fa79","2764":1,"2795":1,"2796":1,"2797":1,"27a1":1,"27b0":1,"27bf":1,"2934":1,"2935":1,"2a-20e3":1,"2b05":1,"2b06":1,"2b07":1,"2b1b":1,"2b1c":1,"2b50":1,"2b55":1,"30-20e3":1,"3030":1,"303d":1,"31-20e3":1,"32-20e3":1,"3297":1,"3299":1,"33-20e3":1,"34-20e3":1,"35-20e3":1,"36-20e3":1,"37-20e3":1,"38-20e3":1,"39-20e3":1,"a9":1,"ae":1,"e50a":1};

/* ==== src/common/10_settings.js ==== */
/* Схема настроек — ЕДИНСТВЕННАЯ ПРАВДА о настройках.
 *
 * Из неё: разбор ссылки чата, значения по умолчанию, форма конфигуратора,
 * проверки, короткие ссылки. Добавляешь настройку — только сюда.
 *
 * Поля: key — имя в ссылке; type: bool|int|float|enum|str|list|color|json;
 * def — по умолчанию; alias — прежние имена (cyan-chat, jChat); min/max;
 * options — для enum ([значение, подпись]); group — раздел конфигуратора
 * (⚠️НОВЫЙ раздел — ещё и вкладка в pages/index.html + styles/site.css, иначе
 * его поля на странице не видны);
 * heavy — нагружает ПК (конфигуратор пометит); label/hint — подписи;
 * en/hint_en и третий элемент options — они же по-английски (страница
 * настройки на английском, 25.09: добавляешь настройку — пиши обе);
 * noForm — в ссылках живёт, на странице настройки не показывается;
 * offIf — ключ-переключатель: пока он включён, поле неактивно (не на что влиять);
 * showIf — наоборот: поле ВИДНО, только пока ключ-переключатель включён.
 *
 * ⚠️Отличия от ссылки владельца (решения 25.09): ссылки по умолчанию
 * «Выделить»; пейнты 7TV и PLUS скрываются одним переключателем hide_paints.
 *
 * ⚠️Значения по умолчанию = ссылка владельца, с которой он жил на cyan-chat:
 * channel=legendaafk&size=1&emoteScale=1&scale=1.0&font=1&height=0&voice=Brian
 * &shadow=3&hide_commands=true&hide_colon=true&readable=true
 * &disable_pruning=true&block=fossabot&big_emotes=true&highlight=false
 * &show_redeems=false  (канал по умолчанию не ставим — его вводит человек).
 */
CP.FONTS = [
  // [значение, подпись, семейство, есть ли кириллица]
  [0, "Baloo Tammudu 2", "'Baloo Tammudu 2', sans-serif", false],
  [1, "Segoe UI", "'Segoe UI', 'Noto Sans', Arial, sans-serif", true],
  [2, "Roboto", "Roboto, sans-serif", true],
  [3, "Lato", "Lato, sans-serif", false],
  [4, "Noto Sans", "'Noto Sans', sans-serif", true],
  [5, "Source Code Pro", "'Source Code Pro', monospace", true],
  [6, "Impact", "Impact, 'Arial Black', sans-serif", true],
  [7, "Comfortaa", "Comfortaa, sans-serif", true],
  [8, "Dancing Script", "'Dancing Script', cursive", false],
  [9, "Indie Flower", "'Indie Flower', cursive", false],
  [10, "Press Start 2P", "'Press Start 2P', monospace", true],
  [11, "Wallpoet", "Wallpoet, sans-serif", false],
  [12, "Montserrat", "Montserrat, sans-serif", true],
  [13, "Inter", "Inter, sans-serif", true],
  [14, "Rubik", "Rubik, sans-serif", true],
  [15, "Nunito", "Nunito, sans-serif", true],
  [16, "PT Sans", "'PT Sans', sans-serif", true],
  [17, "Fira Sans", "'Fira Sans', sans-serif", true],
];
// Шрифты, которые берутся с Google Fonts (остальные — системные).
CP.WEB_FONTS = {
  0: null,  // свой файл
  2: "Roboto:wght@400;500;700;900", 3: "Lato:wght@400;700;900",
  4: "Noto+Sans:wght@400;500;700;900", 5: "Source+Code+Pro:wght@400;600;800",
  7: "Comfortaa:wght@400;600;700", 8: "Dancing+Script:wght@500;700",
  9: "Indie+Flower", 10: "Press+Start+2P", 11: "Wallpoet",
  12: "Montserrat:wght@400;500;600;700;800;900", 13: "Inter:wght@400;500;600;700;800;900",
  14: "Rubik:wght@400;500;600;700;800;900", 15: "Nunito:wght@400;600;700;800;900",
  16: "PT+Sans:wght@400;700", 17: "Fira+Sans:wght@400;500;600;700;800;900",
};

CP.SIZES = [
  // font, badge, emote h, emote max w, emoji, gif max h, colon gap
  { font: 14, badge: 11, emote: 18, emoteW: 53, emoji: 15, gif: 90, gap: 6 },
  { font: 20, badge: 16, emote: 25, emoteW: 75, emoji: 22, gif: 125, gap: 8 },
  { font: 34, badge: 28, emote: 42, emoteW: 128, emoji: 39, gif: 210, gap: 14 },
  { font: 48, badge: 40, emote: 60, emoteW: 180, emoji: 55, gif: 300, gap: 20 },
];

CP.SCHEMA = [
  // --- канал ---
  // Канал Twitch — логином, канал Kick (15.11) — «kick:имя» (CP.chan, CP.normChan).
  { key: "channel", type: "str", def: "", group: "channel", label: "Канал", en: "Channel",
    hint: "Канал Twitch или Kick, как в адресе twitch.tv/… или kick.com/…, или ссылка на канал или трансляцию YouTube",
    hint_en: "A Twitch or Kick channel, as in twitch.tv/… or kick.com/…, or a YouTube channel or stream link" },
  // Ещё каналы (владелец 26.09): чат сам переходит на тот, где идёт эфир
  // (overlay/80_live.js). Каналы как у основного (Twitch и Kick вперемешку,
  // 15.11), без повторов и без основного, не больше CP.MAX_EXTRA_CHANNELS —
  // чистит CP.cleanChannels. На сайте — блоки под основным полем и кнопка
  // «Добавить ещё каналы» (site/10_form.js).
  { key: "channels", type: "list", def: [], group: "channel", label: "Ещё каналы", en: "More channels" },

  // --- вид ---
  { key: "size", type: "enum", def: 1, group: "look", label: "Размер", en: "Size",
    options: [[0, "Крошечный", "Tiny"], [1, "Маленький", "Small"], [2, "Средний", "Medium"], [3, "Большой", "Large"]] },
  // Раскладка по центру и она же + выезд новых сообщений справа (по видео
  // владельца, 25.09) — парой в первом ряду вкладки «Вид» (size выше уходит
  // в «Главное», так что в самой вкладке эта пара — первая).
  { key: "center", type: "bool", def: false, group: "look", offIf: "center_slide",
    label: "Сообщения в центре", en: "Messages in the center",
    hint: "Ник и текст — по обе стороны от середины", hint_en: "Name and text on both sides of the middle" },
  { key: "center_slide", type: "bool", def: false, group: "look",
    label: "Сообщения в центре (+анимация)", en: "Messages in the center (+animation)",
    hint: "То же, и новые сообщения плавно выезжают справа",
    hint_en: "The same, plus new messages slide in from the right" },
  // Язык всего, что пишет сам чат (решение владельца 25.09: во «Вид», по
  // умолчанию русский; до того — «Язык системных сообщений» во вкладке !chat).
  { key: "lang", type: "enum", def: "ru", group: "look", label: "Язык", en: "Language",
    hint: "Подписки, рейды, заставка подключения, новые смайлики и эта страница. Сообщения зрителей не переводятся", hint_en: "Subs, raids, the connection screen, new emotes and this page. Viewer messages are not translated",
    options: [["ru", "Русский"], ["en", "English"]] },
  { key: "scale", type: "float", def: 1, min: 0.25, max: 5, group: "look",
    label: "Масштаб", en: "Scale", hint: "Увеличить или уменьшить весь чат", hint_en: "Make the whole chat bigger or smaller" },
  { key: "font", type: "str", def: "1", group: "look", label: "Шрифт", en: "Font",
    hint: "Номер из списка или название шрифта Google Fonts", hint_en: "A font from the list or any Google Fonts name" },
  { key: "weight", type: "int", def: 4, min: 1, max: 1000, group: "look",
    label: "Толщина", en: "Weight", hint: "1–5 или число 100–1000", hint_en: "1–5 or a number 100–1000" },
  { key: "height", type: "enum", def: 3, group: "look", label: "Межстрочный интервал", en: "Line spacing",
    options: [[0, "Как в браузере", "Browser default"], [1, "Самый плотный", "Tightest"], [2, "Плотный", "Tight"],
              [3, "Обычный", "Normal"], [4, "Свободный", "Loose"], [5, "Самый свободный", "Loosest"]] },
  { key: "shadow", type: "enum", def: 0, group: "look", label: "Тень текста", en: "Text shadow",
    options: [[0, "Нет", "None"], [1, "Лёгкая", "Light"], [2, "Средняя", "Medium"], [3, "Сильная", "Strong"]] },
  { key: "stroke", type: "enum", def: 0, group: "look", label: "Обводка текста", en: "Text outline",
    options: [[0, "Нет", "None"], [1, "Тонкая", "Thin"], [2, "Толстая", "Thick"]] },
  { key: "small_caps", type: "bool", def: false, group: "look", label: "Мелкие заглавные буквы", en: "Small caps",
    hint: "Строчные буквы — как заглавные, только меньше", hint_en: "Lowercase letters look like smaller capitals" },
  { key: "readable", type: "bool", def: true, group: "look",
    label: "Читаемые цвета ников", en: "Readable name colors", hint: "Тёмные ники осветляются на тёмном фоне", hint_en: "Dark names are lightened on a dark background" },
  { key: "hide_colon", type: "bool", def: true, group: "look", label: "Без двоеточия после ника", en: "No colon after the name" },
  // Какой ник показывать у зрителя, чей отображаемый ник — не просто логин
  // другими заглавными (иероглифы, кириллица…). Владелец 27.09: по умолчанию
  // логин. Отличие только регистром — это тот же ник, он показывается как есть.
  // Действует везде, где чат пишет имя: строка, «кому ответ», подписки и рейды.
  { key: "nick_name", type: "enum", def: "login", group: "look",
    label: "Какой ник показывать", en: "Which name to show",
    hint: "Для зрителей, у которых отображаемый ник отличается от логина (например, написан иероглифами)",
    hint_en: "For viewers whose display name differs from the login (for example, written in hieroglyphs)",
    options: [["login", "Логин", "Login"], ["display", "Отображаемый ник", "Display name"]] },
  // Длинный ник — многоточием, если с бейджами не влезает в строку (в
  // «Сообщениях в центре» — в свою половину). Владелец 27.09: по умолчанию
  // выключено, в «Сообщениях в центре» включено, и в любом режиме можно
  // включить или выключить. Поэтому три значения: auto — по режиму (так
  // живут и все уже стоящие в OBS ссылки), on/off — выбор человека. На
  // странице это одна галочка, которая сама следует за режимом, пока её не
  // тронули (site/10_form.js). Действует — CP.nickCut.
  { key: "nick_cut", type: "enum", def: "auto", group: "look",
    label: "Обрезать длинные ники многоточием", en: "Shorten long names with an ellipsis",
    hint: "Если ник с бейджами не влезает в одну строку. В режиме «Сообщения в центре» включается сама",
    hint_en: "If a name with its badges doesn't fit on one line. Turns on by itself in the “Messages in the center” mode",
    options: [["auto", "По режиму", "By mode"], ["on", "Да", "On"], ["off", "Нет", "Off"]] },
  { key: "sms", type: "bool", def: false, group: "look", offIf: "center_slide", label: "Сообщения пузырями (SMS)", en: "Message bubbles (SMS)" },
  { key: "invert", type: "bool", def: false, group: "look", offIf: "center_slide", label: "Новые сообщения сверху", en: "Newest messages on top" },
  { key: "normal_chat", type: "bool", def: false, group: "look", offIf: "center_slide", label: "Обычная раскладка чата", en: "Regular chat layout" },
  { key: "emote_scale", alias: ["emoteScale"], type: "float", def: 1, min: 0.5, max: 4,
    group: "look", label: "Размер смайликов", en: "Emote size", hint: "Множитель к размеру смайликов", hint_en: "Multiplier for emote size" },
  { key: "big_emotes", type: "bool", def: true, group: "look",
    label: "Крупные смайлики в сообщениях без текста", en: "Bigger emotes in emote-only messages" },
  { key: "emoji", type: "enum", def: "twemoji", group: "look", label: "Эмодзи", en: "Emoji",
    options: [["twemoji", "Картинки Twitter", "Twitter images"], ["native", "Системные", "System"]] },

  // --- анимация и производительность ---
  // Плавность: как мягко чат «доезжает» вверх, когда приходят новые сообщения
  // (30_render.js). 1 — сразу, как было до 26.09; 5 — у всех по умолчанию
  // (решение владельца 26.09): читаемо и в медленном, и в быстром чате. На
  // сайте — слайдером в «Главном» (slider: true, порядок — site.css).
  // Без подсказки под слайдером — владелец 26.09: подписей краёв хватает.
  { key: "smooth", type: "int", def: 5, min: 1, max: 10, group: "motion", slider: true,
    label: "Плавность", en: "Smoothness" },
  { key: "animate", type: "bool", def: false, group: "motion", offIf: "center_slide", label: "Плавное появление", en: "Smooth appearance" },
  { key: "fade", type: "int", def: 0, min: 0, max: 3600, group: "motion",
    label: "Скрывать сообщения через (сек)", en: "Hide messages after (sec)", hint: "0 — не скрывать", hint_en: "0 — never hide" },
  { key: "animate_last", type: "int", def: 0, min: 0, max: 100, group: "motion", heavy: true,
    label: "Анимировать смайлики в последних N сообщениях", en: "Animate emotes in the last N messages",
    hint: "Старые застывают на первом кадре. 0 — анимировать все", hint_en: "Older ones freeze on the first frame. 0 — animate all" },
  { key: "perf_auto", type: "bool", def: true, group: "motion",
    label: "Беречь OBS автоматически", en: "Protect OBS automatically",
    hint: "При перегрузке чат сам отключает тяжёлые эффекты", hint_en: "Under heavy load the chat turns off heavy effects by itself" },
  { key: "max_lines", alias: ["disable_pruning"], type: "int", def: 60, min: 10, max: 200,
    group: "motion", label: "Держать строк не больше", en: "Keep at most N lines" },

  // --- косметика ---
  { key: "hide_badges", type: "bool", def: false, group: "cosmetics", label: "Скрыть бейджи", en: "Hide badges" },
  // Один переключатель на все пейнты (до 25.09 было два: «Скрыть пейнты 7TV» и
  // «Пейнты PLUS»; plus_paints из старых ссылок теперь не учитывается).
  { key: "hide_paints", type: "bool", def: false, group: "cosmetics", label: "Скрыть пейнты 7TV и PLUS", en: "Hide 7TV and PLUS paints",
    hint: "Ники станут обычного цвета — без градиентов и картинок", hint_en: "Names get their plain color — no gradients or images" },
  { key: "paint_shadows", type: "bool", def: true, group: "cosmetics", heavy: true, offIf: "hide_paints",
    label: "Тени у пейнтов 7TV", en: "Shadows on 7TV paints" },
  { key: "plus_paint_shadows", type: "bool", def: true, group: "cosmetics", heavy: true, offIf: "hide_paints",
    label: "Тени у пейнтов PLUS", en: "Shadows on PLUS paints",
    hint: "У некоторых пейнтов тени на экране делают ник нечитаемым — их можно выключить", hint_en: "Some paints’ shadows make the name hard to read on stream — you can turn them off" },
  { key: "plus_badges", type: "bool", def: true, group: "cosmetics", label: "Бейдж PLUS", en: "PLUS badge" },
  { key: "third_party_badges", type: "bool", def: true, group: "cosmetics", offIf: "hide_badges",
    label: "Бейджи 7TV и BTTV", en: "7TV and BTTV badges" },
  // Бейджи других клиентов — по умолчанию выключены (решение владельца 25.09;
  // до того FFZ и FFZ:AP шли вместе с 7TV/BTTV и были включены у всех).
  { key: "chatterino_badges", type: "bool", def: false, group: "cosmetics", offIf: "hide_badges",
    label: "Бейджи Chatterino", en: "Chatterino badges" },
  { key: "ffz_badges", type: "bool", def: false, group: "cosmetics", offIf: "hide_badges",
    label: "Бейджи FFZ", en: "FFZ badges", hint: "FrankerFaceZ и FFZ:AP", hint_en: "FrankerFaceZ and FFZ:AP" },
  { key: "homies_badges", type: "bool", def: false, group: "cosmetics", offIf: "hide_badges",
    label: "Бейджи Chatterino Homies", en: "Chatterino Homies badges" },
  { key: "effects", type: "bool", def: true, group: "cosmetics", heavy: true,
    label: "Эффекты смайликов (BTTV, FFZ, PLUS)", en: "Emote effects (BTTV, FFZ, PLUS)" },

  // --- содержимое ---
  { key: "bots", type: "bool", def: false, group: "content", label: "Показывать ботов", en: "Show bots",
    hint: "Nightbot, StreamElements, Streamlabs, Moobot, Fossabot", hint_en: "Nightbot, StreamElements, Streamlabs, Moobot, Fossabot" },
  { key: "hide_commands", type: "bool", def: true, group: "content",
    label: "Скрывать команды (!…)", en: "Hide commands (!…)" },
  { key: "block", type: "list", def: ["fossabot"], group: "content",
    label: "Скрыть пользователей", en: "Hide users", hint: "Логины через запятую", hint_en: "Logins, comma-separated" },
  { key: "allow", type: "list", def: [], group: "content",
    label: "Показывать только этих", en: "Show only these users", hint: "Пусто — всех", hint_en: "Empty — everyone" },
  { key: "filters", type: "json", def: [], group: "content", label: "Фильтры слов", en: "Word filters",
    hint: "Скрыть, закрыть звёздочками или заменить", hint_en: "Hide, mask with asterisks or replace" },
  { key: "link_urls", type: "enum", def: "highlight", group: "content", label: "Ссылки", en: "Links",
    options: [["plain", "Как текст", "As text"], ["highlight", "Выделить", "Highlight"], ["hide", "Скрыть", "Hide"]] },
  { key: "gifs", type: "bool", def: true, group: "content", label: "Гифки Twitch", en: "Twitch GIFs" },
  { key: "gif_size", type: "enum", def: "twitch", group: "content", label: "Размер гифок", en: "GIF size",
    options: [["twitch", "Как в Twitch", "As on Twitch"], ["small", "Маленькие", "Small"], ["medium", "Средние", "Medium"],
              ["large", "Большие", "Large"]] },
  { key: "gif_animate", type: "int", def: 3, min: 0, max: 50, group: "content", heavy: true,
    label: "Анимировать последние N гифок", en: "Animate the last N GIFs", hint: "0 — все гифки неподвижные", hint_en: "0 — all GIFs static" },
  { key: "replies", type: "bool", def: true, group: "content", label: "Показывать, кому ответ", en: "Show who a reply is to" },
  { key: "highlight", type: "bool", def: false, group: "content",
    label: "Подсвечивать выделенные сообщения (за баллы)", en: "Highlight highlighted messages (channel points)" },
  { key: "highlight_mentions", type: "bool", def: false, group: "content",
    label: "Подсвечивать упоминания стримера", en: "Highlight streamer mentions" },
  // Лаванда (владелец 26.09; было #ffff00 — на светлой сцене резало глаз).
  // Чуть глубже фирменной #b8a7f0: фирменной уже подсвечено «первое сообщение
  // зрителя», у многих включены обе — упоминание должно отличаться.
  // showIf: поле видно, только пока подсветка упоминаний включена.
  { key: "highlight_mention_color", type: "color", def: "#a78bfa", group: "content", showIf: "highlight_mentions",
    label: "Цвет подсветки упоминаний", en: "Mention highlight color" },
  { key: "first_message", type: "bool", def: false, group: "content",
    label: "Подсвечивать первое сообщение зрителя", en: "Highlight a viewer’s first message" },
  { key: "events", type: "list", def: ["announcement"], group: "content",
    label: "События в чате", en: "Events in chat",
    // На Kick (15.11) рейд — «хост», битсы — Kicks. На YouTube (18.11) подписка — спонсорство, битсы — Super Chat.
    options: [["announcement", "Анонсы", "Announcements"], ["sub", "Подписки и спонсорства", "Subs and memberships"],
              ["gift", "Подарочные подписки и спонсорства", "Gifted subs and memberships"],
              ["raid", "Рейды и хосты", "Raids and hosts"], ["cheer", "Битсы, Kicks и Super Chat", "Bits, Kicks and Super Chats"]] },
  { key: "shared_chat", type: "enum", def: "show", group: "content", label: "Общий чат", en: "Shared chat",
    options: [["show", "Показывать с меткой канала", "Show with channel label"], ["plain", "Показывать без метки", "Show without label"],
              ["hide", "Только свой канал", "Own channel only"]] },
  { key: "recent", type: "int", def: 0, min: 0, max: 50, group: "content",
    label: "Показать последние N сообщений при запуске", en: "Show the last N messages on start" },
  { key: "delay", type: "int", def: 0, min: 0, max: 60, group: "content",
    label: "Задержка показа (сек)", en: "Display delay (sec)", hint: "Модераторы успеют удалить сообщение", hint_en: "Moderators get time to delete a message" },
  { key: "collapse_spam", type: "bool", def: false, group: "content",
    label: "Схлопывать одинаковые сообщения (×N)", en: "Collapse repeated messages (×N)" },

  // --- озвучка и команды ---
  // Озвучка на странице не упоминается (решение 25.09); голос и «tts» в
  // отключённых командах из ссылок сохраняются.
  { key: "voice", type: "str", def: "Brian", group: "commands", noForm: true, label: "Голос озвучки", en: "TTS voice" },
  { key: "off_commands", type: "list", def: [], group: "commands",
    label: "Отключённые команды !chat", en: "Disabled !chat commands",
    options: [["img", "img"], ["ytplay", "ytplay"], ["test", "test"], ["clear", "clear"]] },
  { key: "yt_commands", type: "bool", def: false, group: "commands",
    label: "Разрешить !chat ytplay (YouTube на стриме)", en: "Allow !chat ytplay (YouTube on stream)" },

  // --- подключение (25.11.2026) ---
  // Резервная связь с чатом Twitch через наш сервер (overlay/02_twreserve.js) и плашка о сбое (36_netnote.js) —
  // только каналы, чей владелец с PLUS: вкладка «Подключение» на сайте появляется, когда в настройках есть такой
  // канал (site/10_form.js, reserveTab). Для остальных чат ведёт себя как прежде (заставка при обрыве).
  { key: "reserve", type: "bool", def: true, group: "net",
    label: "Резервная связь через сервер Chatterino+", en: "Backup connection via the Chatterino+ server",
    hint: "Связь стримера с Twitch сбоит — чат без перерыва получает сообщения через наш сервер",
    hint_en: "When the streamer's connection to Twitch fails, the chat keeps getting messages via our server" },
  { key: "net_note", type: "bool", def: true, group: "net", showIf: "reserve",
    label: "Плашка о сбое связи", en: "Connection notice",
    hint: "Сверху чата на несколько секунд: «Связь с Twitch нестабильна», а когда наладится — «восстановлена»",
    hint_en: "Shown at the top of the chat for a few seconds: “Unstable connection to Twitch”, then “restored”" },
  { key: "net_note_delay", type: "int", def: 3, min: 1, max: 30, group: "net", showIf: "net_note",
    label: "Показывать, если сбой дольше (сек)", en: "Show if the failure lasts longer than (sec)",
    hint: "Короткие сбои плашку не вызывают", hint_en: "Short failures don't show the notice" },
  { key: "net_note_time", type: "int", def: 6, min: 2, max: 60, group: "net", showIf: "net_note",
    label: "Держать плашку о сбое (сек)", en: "Keep the failure notice (sec)",
    hint: "Потом она уходит, даже если сбой продолжается: чат идёт через наш сервер",
    hint_en: "Then it goes away even if the failure continues: the chat runs via our server" },
  { key: "net_ok_time", type: "int", def: 3, min: 0, max: 30, group: "net", showIf: "net_note",
    label: "Держать «Связь восстановлена» (сек)", en: "Keep “Connection restored” (sec)",
    hint: "0 — не показывать", hint_en: "0 — don't show" },

  // --- служебное ---
  // Версия настроек (CP.migrate): сайт пишет её в каждую ссылку, в т.ч. в
  // короткую. Нет в ссылке — ссылка старая. На странице не показывается.
  { key: "sv", type: "int", def: 3, min: 0, max: 999, group: "meta", noForm: true },
  { key: "preview", type: "bool", def: false, group: "hidden" },
  // Розыгрыш (22.11): страница розыгрыша (chat.eblo.id/chat/give/) вставляет этот чат рамкой и через cp-settings
  // передаёт слово: засчитанные сообщения — с «✓», mark_only — только они (вкладка «Участники»).
  { key: "mark_words", type: "list", def: [], group: "hidden" },
  { key: "mark_exact", type: "bool", def: false, group: "hidden" },
  { key: "mark_any", type: "bool", def: false, group: "hidden" },
  { key: "mark_only", type: "bool", def: false, group: "hidden" },
  { key: "config", type: "str", def: "", group: "hidden" },
];

/* Обрезать ли длинные ники (см. nick_cut): выбор человека или, по умолчанию,
 * только в «Сообщениях в центре». */
CP.nickCut = function (s) {
  if (s.nick_cut === "on") return true;
  if (s.nick_cut === "off") return false;
  return !!(s.center || s.center_slide);
};

CP.SCHEMA_BY_KEY = {};
CP.SCHEMA_ALIAS = {};
CP.SCHEMA.forEach(function (s) {
  CP.SCHEMA_BY_KEY[s.key] = s;
  (s.alias || []).forEach(function (a) { CP.SCHEMA_ALIAS[a.toLowerCase()] = s.key; });
});

/* Значения по умолчанию (копия). */
CP.defaults = function () {
  var out = {};
  CP.SCHEMA.forEach(function (s) {
    out[s.key] = Array.isArray(s.def) ? s.def.slice() : s.def;
  });
  return out;
};

CP.coerce = function (s, raw) {
  if (raw === undefined || raw === null) return undefined;
  switch (s.type) {
    case "bool":
      if (typeof raw === "boolean") return raw;
      raw = String(raw).toLowerCase();
      if (raw === "true" || raw === "1" || raw === "yes" || raw === "on") return true;
      if (raw === "false" || raw === "0" || raw === "no" || raw === "off") return false;
      return undefined;
    case "int":
    case "float": {
      var n = s.type === "int" ? parseInt(raw, 10) : parseFloat(raw);
      if (!isFinite(n)) return undefined;
      if (s.min != null) n = Math.max(s.min, n);
      if (s.max != null) n = Math.min(s.max, n);
      return n;
    }
    case "enum": {
      var ok = s.options.filter(function (o) { return String(o[0]) === String(raw); })[0];
      return ok ? ok[0] : undefined;
    }
    case "color": {
      var hex = String(raw).trim();
      if (hex[0] !== "#") hex = "#" + hex;
      return CP.parseHex(hex) ? hex.toLowerCase() : undefined;
    }
    case "list": {
      var arr = Array.isArray(raw) ? raw : String(raw).split(",");
      return arr.map(function (x) { return String(x).trim().toLowerCase(); })
        .filter(function (x) { return x; }).slice(0, 500);
    }
    case "json": {
      if (Array.isArray(raw)) return raw;
      try { var v = JSON.parse(raw); return Array.isArray(v) ? v : undefined; }
      catch (e) { return undefined; }
    }
    default:
      return String(raw).slice(0, 2000);
  }
};

/* Особые случаи старых ссылок cyan-chat: смысл параметра другой. */
CP.legacy = function (key, raw, out) {
  switch (key) {
    case "disable_pruning":
      // У cyan это «не удалять ушедшие за край»; у нас строки всё равно
      // держатся в пределах — смысл сохраняется через запас строк.
      if (String(raw).toLowerCase() === "true") out.max_lines = 100;
      return true;
    case "stroke": {
      // У jChat и ChatIS обводка 1–4; у нас две ступени.
      var st = parseInt(raw, 10);
      if (st > 2) { out.stroke = 2; return true; }
      return false;
    }
    case "link_urls":
      // У cyan-chat true/false; у нас по умолчанию «Выделить», false — «Как текст».
      if (raw === "true") { out.link_urls = "highlight"; return true; }
      if (raw === "false") { out.link_urls = "plain"; return true; }
      return false;
    case "regex":
      // Прежний «regex» — одно выражение на скрытие.
      if (raw) out.filters = (out.filters || []).concat([{ pattern: raw, type: "regex", action: "hide" }]);
      return true;
    case "show_redeems":
    case "gigantify":
    case "disable_sync":
    case "platform_indicator":
    case "pi_sides": case "pi_style": case "pi_thickness": case "pi_radius":
    case "yt": case "yt_emotes": case "streamer_chat": case "img": case "cn":
    case "pronouns": case "plus_paints":  // убраны 25.09
    case "pronoun_color_mode": case "pronoun_single_color1":
    case "pronoun_single_color2": case "pronoun_custom_colors":
      return true;  // понятно, но у нас не нужно (или вне этапа Twitch)
    default:
      return false;
  }
};

/* Дополнительные каналы: как основной (логин Twitch или «kick:имя»), без
 * повторов и без основного, не больше трёх (всего 4). Основного нет, а
 * дополнительные есть — первый становится основным: чат без основного канала
 * не запускается. */
CP.MAX_EXTRA_CHANNELS = 3;
CP.cleanChannels = function (out) {
  var seen = {};
  out.channel = CP.normChan(out.channel);
  if (out.channel) seen[out.channel] = true;
  out.channels = (Array.isArray(out.channels) ? out.channels : []).map(function (c) {
    return CP.normChan(c);
  }).filter(function (c) {
    if (!c || seen[c]) return false;
    seen[c] = true;
    return true;
  }).slice(0, CP.MAX_EXTRA_CHANNELS);
  if (!out.channel && out.channels.length) out.channel = out.channels.shift();
  return out;
};

/* Настройки старых ссылок (без sv или с меньшей) — к нынешним правилам.
 * Версия 2 (владелец 26.09): «Крупные смайлики в сообщениях без текста» и «Без
 * двоеточия после ника» включены у всех, в том числе в уже стоящих в OBS
 * ссылках (у многих их выключил перенос из jChat/ChatIS). Выключить можно и
 * дальше — такая ссылка уже со sv=2, и её выбор соблюдается. */
/* Версия 3 (владелец 26.09): цвет подсветки упоминаний по умолчанию — лаванда
 * вместо жёлтого. Сайт прежнее умолчание в ссылку не писал, но старые ссылки
 * (перенос из других чатов, ручные) могли нести его явно — это тот же
 * «не менявший цвет» человек. Свой цвет (любой другой) остаётся. */
CP.SETTINGS_VERSION = 3;
CP.migrate = function (out, ver) {
  if (!(ver >= 2)) { out.big_emotes = true; out.hide_colon = true; }
  var mc = CP.parseHex(out.highlight_mention_color);          // и #ffff00, и #ff0
  if (!(ver >= 3) && mc && mc[0] === 255 && mc[1] === 255 && mc[2] === 0) {
    out.highlight_mention_color = CP.SCHEMA_BY_KEY.highlight_mention_color.def;
  }
  out.sv = CP.SETTINGS_VERSION;
  return out;
};

/* Разбор ссылки → настройки. Неизвестное и испорченное молча отбрасывается:
 * чат обязан открыться с любой, даже битой, ссылкой. */
CP.parseQuery = function (search) {
  var out = CP.defaults();
  var q = new URLSearchParams(search || "");
  q.forEach(function (raw, name) {
    var lk = name.toLowerCase();
    if (CP.legacy(lk, raw, out)) return;
    var key = CP.SCHEMA_BY_KEY[name] ? name : (CP.SCHEMA_ALIAS[lk] || (CP.SCHEMA_BY_KEY[lk] ? lk : null));
    if (!key) return;
    var v = CP.coerce(CP.SCHEMA_BY_KEY[key], raw);
    if (v !== undefined) out[key] = v;
  });
  // Канал (Twitch или «kick:имя») приводит к виду настроек CP.cleanChannels.
  return CP.migrate(CP.cleanChannels(out), parseInt(q.get("sv"), 10) || 0);
};

/* Настройки из короткой ссылки (объект с сервера). */
CP.parseObject = function (obj) {
  var out = CP.defaults();
  Object.keys(obj || {}).forEach(function (k) {
    var s = CP.SCHEMA_BY_KEY[k];
    if (!s) return;
    var v = CP.coerce(s, obj[k]);
    if (v !== undefined) out[k] = v;
  });
  return CP.migrate(CP.cleanChannels(out), parseInt((obj || {}).sv, 10) || 0);
};

/* Настройки → ссылка: только то, что отличается от умолчаний (канал и версия
 * настроек — всегда: без sv ссылка считалась бы старой, см. CP.migrate). */
CP.toQuery = function (settings) {
  var d = CP.defaults();
  var parts = [];
  CP.SCHEMA.forEach(function (s) {
    if (s.group === "hidden") return;
    var v = settings[s.key];
    if (v === undefined) return;
    var same = Array.isArray(v) ? JSON.stringify(v) === JSON.stringify(d[s.key]) : v === d[s.key];
    if (same && s.key !== "channel" && s.key !== "sv") return;
    var enc = s.type === "json" ? JSON.stringify(v) : Array.isArray(v) ? v.join(",") : String(v);
    parts.push(encodeURIComponent(s.key) + "=" + encodeURIComponent(enc));
  });
  return parts.join("&");
};

/* ==== src/common/15_stv.js ==== */
/* 7TV напрямую или через наше зеркало (владелец 26.09).
 *
 * У многих стримеров и зрителей из России 7TV открывается через раз:
 * смайлики не грузятся, пейнты и бейджи слетают. Сервер chat.eblo.id до 7TV
 * достаёт всегда и держит у себя зеркало (chatoverlay.py, «7TV: зеркало»):
 * картинки, списки смайликов, зрителей и живые обновления.
 *
 * Как чат решает — по ФАКТУ, а не по догадке:
 *  • сначала всё идёт к 7TV напрямую;
 *  • каждая картинка 7TV (смайлик, бейдж, пейнт): не загрузилась или не
 *    успела за IMG_WAIT — тут же перезапрашивается с зеркала (частичный
 *    сбой лечится поштучно, на экране пусто не остаётся);
 *  • FAIL_LIMIT таких сбоев за FAIL_WINDOW, или не ответил список смайликов /
 *    запрос о зрителях, или не держатся живые обновления — чат целиком
 *    переходит на зеркало;
 *  • раз в PROBE_MS тихо проверяет 7TV и, если ожил, возвращается к нему;
 *  • переход помнится REMEMBER_MS (в OBS хранилище переживает перезапуск):
 *    после перезапуска OBS не ждём сбоев заново.
 * `?stv=mirror` в ссылке — всегда через зеркало (для проверки).
 *
 * На зеркале картинки 4x берём как 3x: у сервера только 1x–3x (владелец). */
CP.Stv = (function () {
  var CDN = "https://cdn.7tv.app/";
  var API = "https://7tv.io/v3/";
  var FAIL_WINDOW = 60000, FAIL_LIMIT = 3, IMG_WAIT = 10000, API_WAIT = 8000, API_HEDGE = 2000;
  var PROBE_MS = 600000, REMEMBER_MS = 3600000;
  var KEY = "cp.stv.mirror";
  var forced = /(?:^|[?&])stv=mirror(?:&|$)/.test(location.search);
  var remembered = +(CP.store.get(KEY) || 0) > Date.now();
  var mode = forced || remembered ? "mirror" : "direct";
  var fails = [], listeners = [], probeT = 0;
  var stats = { img: 0, api: 0, events: 0, swaps: 0 };

  function isCdn(u) { return typeof u === "string" && u.indexOf(CDN) === 0; }

  /* Адрес картинки на зеркале. 4x → 3x (у сервера только 1x–3x). */
  function mirrorUrl(u) {
    if (!isCdn(u)) return u;
    return CP.OWN + "/7tv/cdn/" + u.slice(CDN.length).replace(/\/4x(_static)?\.webp$/, "/3x$1.webp");
  }

  /* Адрес картинки для показа в нынешнем режиме. */
  function src(u) { return mode === "mirror" ? mirrorUrl(u) : u; }

  function on(fn) { listeners.push(fn); }

  function set(m, why) {
    if (m === mode) return;
    mode = m;
    if (m === "mirror") {
      CP.store.set(KEY, Date.now() + REMEMBER_MS);
      if (window.console) console.info("chat: 7TV не отвечает (" + why + ") — дальше через наш сервер");
    } else {
      CP.store.set(KEY, 0);
      if (window.console) console.info("chat: 7TV снова отвечает — дальше напрямую");
    }
    listeners.forEach(function (fn) { try { fn(m); } catch (e) { /* мимо */ } });
    schedule();
  }

  /* Сбой при обращении к 7TV. Картинки — счётом (одна сломанная — ещё не
   * повод), список смайликов и живые обновления — сразу. */
  function fail(kind) {
    stats[kind] = (stats[kind] || 0) + 1;
    if (mode === "mirror") return;
    var now = Date.now();
    fails.push(now);
    fails = fails.filter(function (t) { return now - t < FAIL_WINDOW; });
    if (kind !== "img" || fails.length >= FAIL_LIMIT) set("mirror", kind);
  }

  /* Повтор через 3 с (разовый сбой по дороге), не пришла и тогда — onDead:
   * картинки нет совсем, вызывающий покажет вместо неё текст. */
  function retryOnce(img, url, onDead) {
    if (CP.imgPath(url) !== null) { viaDoors(img, url, onDead); return; }
    img.addEventListener("error", function () {
      setTimeout(function () {
        if (img.getAttribute("src") !== url) return;   // адрес уже сменили (застывание и т.п.)
        img.addEventListener("error", function () {
          if (onDead && img.getAttribute("src") === url + (url.indexOf("?") < 0 ? "?" : "&") + "retry=1") onDead();
        }, { once: true });
        img.src = url + (url.indexOf("?") < 0 ? "?" : "&") + "retry=1";
      }, 3000);
    }, { once: true });
    img.src = url;
  }

  /* Наша картинка (значок PLUS, копия 7TV с зеркала) — через двери (CP.imgTry): не пришла через одну —
   * сразу следующая. Не пришла ни через одну — как и раньше, ещё раз через 3 с, потом onDead. */
  function viaDoors(img, url, onDead) {
    var path = CP.imgPath(url);
    // Адрес картинки сменил кто-то другой (застывание и т.п.) — дальше не наше дело.
    var ours = function () { return CP.imgPath(img.getAttribute("src") || "") === path; };
    CP.imgTry(url, function (u, done) {
      // Дверь молчит дольше IMG_DOOR_WAIT (повисший Cloudflare у зрителя) — тоже отказ: следующая дверь сменит
      // адрес картинки и тем оборвёт этот запрос.
      var t = setTimeout(function () { off(); if (img.getAttribute("src") === u) done(false); }, CP.IMG_DOOR_WAIT);
      function off() {
        clearTimeout(t);
        img.removeEventListener("load", onLoad);
        img.removeEventListener("error", onErr);
      }
      function onLoad() { off(); done(true); }
      function onErr() { off(); if (img.getAttribute("src") === u) done(false); }
      img.addEventListener("load", onLoad);
      img.addEventListener("error", onErr);
      img.src = u;
    }, function (got) {
      if (got || !ours()) return;
      setTimeout(function () {
        if (!ours()) return;
        var last = CP.imgVia(url, CP.imgDoorNow());
        last += (last.indexOf("?") < 0 ? "?" : "&") + "retry=1";
        img.addEventListener("error", function () {
          if (onDead && img.getAttribute("src") === last) onDead();
        }, { once: true });
        img.src = last;
      }, 3000);
    });
  }

  /* Картинка с зеркала. Не пришла — ещё раз через 3 с: иначе в строке так и
   * осталась бы пустышка. */
  function fromMirror(img, u, onDead) {
    retryOnce(img, mirrorUrl(u), onDead);
  }

  /* Показать картинку 7TV. Напрямую не пришла (ошибка или IMG_WAIT) — берём
   * с зеркала. Не 7TV — адрес как есть, с одним повтором.
   * onDead (необязательно) — картинки нет и после всех попыток: вызывающий
   * покажет вместо неё текст (смайлик без связи с сервисом был пустым местом). */
  function watch(img, u, onDead) {
    if (!isCdn(u)) { retryOnce(img, u, onDead); return; }
    if (mode === "mirror") { fromMirror(img, u, onDead); return; }
    var done = false;
    var t = setTimeout(function () {
      if (!done && !(img.complete && img.naturalWidth)) retry();
    }, IMG_WAIT);
    function retry() {
      if (done) return;
      done = true;
      clearTimeout(t);
      fail("img");
      stats.swaps++;
      fromMirror(img, u, onDead);
    }
    img.addEventListener("load", function () { done = true; clearTimeout(t); }, { once: true });
    img.addEventListener("error", retry, { once: true });
    img.src = u;
  }

  /* Загрузить картинку заранее (пейнты: правило стиля ставим только
   * загруженной). cb(адрес, который загрузился, сама картинка) или cb(null).
   * Наша картинка — через двери (CP.imgTry). */
  function loadOne(url, done) {
    var im = new Image(), fin = false;
    var t = setTimeout(function () { finish(false); }, IMG_WAIT);
    function finish(ok) {
      if (fin) return;
      fin = true;
      clearTimeout(t);
      im.onload = im.onerror = null;
      done(ok, im);
    }
    im.decoding = "async";
    im.onload = function () { finish(true); };
    im.onerror = function () { finish(false); };
    im.src = url;
  }
  function preload(u, cb) {
    var tries = isCdn(u) && mode === "direct" ? [u, mirrorUrl(u)] : [src(u)];
    var i = 0;
    (function next() {
      if (i >= tries.length) { cb(null); return; }
      CP.imgTry(tries[i++], loadOne, function (got, im) {
        if (got) { cb(got, im); return; }
        if (i < tries.length) fail("img");
        next();
      });
    })();
  }

  /* Запрос к API 7TV: напрямую, при сбое — через зеркало (и переход на него).
   * direct — путь у 7TV, mirror — у нас; opts — как у CP.fetchJSON.
   * opts.hedge (только списки при запуске чата, 10_data.js load7tv): 7TV
   * молчит дольше API_HEDGE — тот же список параллельно спрашиваем у зеркала
   * и берём, что придёт первым (30.09: у стримеров из РФ запрос к 7TV то и
   * дело висит все 8 с, и весь чат ждал его на заставке). Прямой запрос при
   * этом дожидаемся: его сбой, как и раньше, переводит чат на зеркало; пришёл
   * он первым — запрос к зеркалу отменяется. Пустой ответ зеркала («у 7TV
   * нет», или его прошлая копия) прямой ответ не перебивает — ждём прямой. */
  function api(direct, mirror, opts) {
    // Зеркалу — время с запасом: впервые оно само качает список у 7TV (у
    // больших каналов 2,5 МБ), а это последний рубеж.
    var viaMirror = function (signal) {
      return CP.fetchJSON(CP.OWN + "/7tv/" + mirror, Object.assign({}, opts || {}, { timeout: 25000, signal: signal }));
    };
    if (mode === "mirror") return viaMirror();
    var o = Object.assign({ timeout: API_WAIT }, opts || {});
    if (!(opts && opts.hedge)) {
      return CP.fetchJSON(API + direct, o).then(function (d) {
        if (d !== null) return d;
        fail("api");
        return viaMirror();
      });
    }
    return new Promise(function (resolve) {
      var done = false, directNull = false, mirrorP = null, mirrorDone = false, weak = null;
      var mctl = typeof AbortController !== "undefined" ? new AbortController() : null;
      function finish(d) {
        if (done) return;
        done = true;
        clearTimeout(hedge);
        resolve(d);
      }
      function askMirror() {
        if (mirrorP || done) return;
        mirrorP = viaMirror(mctl ? mctl.signal : undefined).then(function (d) {
          if (d !== null && Object.keys(d).length) { finish(d); return; }
          mirrorDone = true;
          weak = d;
          if (directNull) finish(weak);
        });
      }
      var hedge = setTimeout(askMirror, API_HEDGE);
      CP.fetchJSON(API + direct, o).then(function (d) {
        if (d !== null) {
          finish(d);
          if (mctl) mctl.abort();
          return;
        }
        directNull = true;
        fail("api");
        if (!mirrorP) { clearTimeout(hedge); askMirror(); }
        else if (mirrorDone) finish(weak);
      });
    });
  }

  /* Зрители пачкой (пейнт, бейдж, роли, наборы). Возвращает объект как у
   * GraphQL 7TV: {data: {a0: …, a1: …}} — разбор в 10_data.js общий.
   * platform "kick" (15.11) — номера зрителей Kick. */
  function who(ids, platform) {
    // Площадки зрителей: Kick (15.11) и YouTube (18.11) — свои ряды номеров у 7TV.
    var pf = platform === "kick" || platform === "youtube" ? platform : "";
    var viaMirror = function () {
      return CP.fetchJSON(CP.OWN + "/7tv/who?" + (pf ? "platform=" + pf + "&" : "") +
                          ids.map(function (i) { return "id=" + encodeURIComponent(i); }).join("&"),
                          { timeout: 25000 }).then(function (d) {
        if (!d || !d.users) return null;
        var data = {};
        ids.forEach(function (tid, n) { data["a" + n] = d.users[tid] || {}; });
        return { data: data };
      });
    };
    if (mode === "mirror") return viaMirror();
    var q = "{" + ids.map(function (t, i) {
      return "a" + i + ":userByConnection(platform:" + (pf ? pf.toUpperCase() : "TWITCH") + ',id:"' + t +
        '"){style{paint_id badge_id} roles emote_sets(entitled:true){id flags}}';
    }).join(" ") + "}";
    return CP.fetchJSON(API + "gql", { method: "POST", body: { query: q }, timeout: API_WAIT }).then(function (d) {
      if (d && d.data) return d;
      fail("api");
      return viaMirror();
    });
  }

  /* Адрес живых обновлений: 7TV или наша пересылка по каналу (канал Kick —
   * platform "kick", 15.11). */
  function eventsUrl(channelId, platform) {
    return mode === "mirror"
      ? CP.ownWs("/chat/internal/7tv/events?channel=" + encodeURIComponent(channelId) +
                 (platform === "kick" || platform === "youtube" ? "&platform=" + platform : ""))
      : "wss://events.7tv.io/v3";
  }

  /* На зеркале — раз в PROBE_MS тихо проверить 7TV: ответил список и
   * загрузилась картинка — возвращаемся к нему. sample() — адрес маленькой
   * картинки 7TV для проверки (даёт 10_data.js). */
  var sample = null;
  // Проверяет только сам чат (он даёт sample): на страницах настройки общий
  // модуль тоже есть, но ходить к 7TV им незачем.
  function schedule() {
    clearTimeout(probeT);
    probeT = 0;
    if (mode === "mirror" && !forced && sample) probeT = setTimeout(probe, PROBE_MS);
  }
  function probe() {
    probeT = 0;
    var img = sample && sample();
    CP.fetchJSON(API + "emote-sets/global", { timeout: API_WAIT }).then(function (d) {
      if (!d || !d.id) { schedule(); return; }
      if (!isCdn(img)) { set("direct", "проверка"); return; }
      var im = new Image(), done = false;
      var t = setTimeout(function () { end(false); }, API_WAIT);
      function end(ok) {
        if (done) return;
        done = true;
        clearTimeout(t);
        if (ok) set("direct", "проверка"); else schedule();
      }
      im.onload = function () { end(true); };
      im.onerror = function () { end(false); };
      im.src = img + (img.indexOf("?") < 0 ? "?" : "&") + "probe=" + Date.now();
    });
  }

  return { isCdn: isCdn, src: src, mirrorUrl: mirrorUrl, watch: watch, preload: preload,
           api: api, who: who, eventsUrl: eventsUrl, fail: fail, on: on,
           setSample: function (fn) { sample = fn; schedule(); },
           probe: probe,                 // проверить 7TV сейчас (из консоли, для проверки)
           mode: function () { return mode; }, stats: function () { return stats; } };
})();

/* ==== src/common/20_paint.js ==== */
/* Пейнты ников: PLUS (наш формат) и 7TV — в CSS.
 *
 * Правила, ради которых модуль устроен так:
 *  • ОДНО правило стиля на пейнт (класс), общее для всех ников с ним —
 *    не встроенные стили в каждом сообщении;
 *  • заливка — background-clip:text; ТЕНИ — отдельным НЕПОДВИЖНЫМ слоем
 *    (::before с text-shadow) под ником. `filter: drop-shadow` на анимируемом
 *    нике пересчитывал бы размытие каждый кадр;
 *  • движение (перелив, вращение, пульс) — анимация зарегистрированных
 *    переменных (--cp-t, --cp-k, --cp-a), фаза от РЕАЛЬНОГО времени, как на
 *    сайте PLUS: у всех зрителей и в редакторе перелив идёт в лад;
 *  • формулы — те же, что у клиента и сайта PLUS (plus/index.html: buildStops,
 *    paintFill): CSS linear-gradient(угол) = их длина |w·cos|+|h·sin|, радиальный
 *    = circle farthest-side, повтор полос — период 1/tiles, замыкание зеркалом.
 */
CP.Paints = (function () {
  var sheet = null;
  var made = {};          // класс → true
  var imgs = {};          // адрес картинки → {state, got, pstate, users: [{rule, css, preview}], tries}

  function ensureSheet() {
    if (sheet) return sheet;
    var st = document.createElement("style");
    st.id = "cp-paints";
    document.head.appendChild(st);
    sheet = st.sheet;
    // Ключевые кадры — один раз на всех.
    add("@keyframes cp-t{from{--cp-t:0}to{--cp-t:1}}");
    add("@keyframes cp-a{from{--cp-a:0deg}to{--cp-a:360deg}}");
    // Пульс ≈ 1 + 0.25·sin(2πt): четыре точки с плавными переходами.
    add("@keyframes cp-k{0%{--cp-k:1}25%{--cp-k:1.25}50%{--cp-k:1}75%{--cp-k:0.75}100%{--cp-k:1}}");
    return sheet;
  }

  function add(rule) {
    try { sheet.insertRule(rule, sheet.cssRules.length); return true; }
    catch (e) { return false; }
  }

  function num(x) { return Math.round(x * 10000) / 10000; }

  /* ⚠️БЕЗОПАСНОСТЬ. Правила пейнтов собираются СТРОКОЙ и вставляются в лист
   * стилей, а описания пейнтов пишут чужие люди (PLUS — подписчики в кабинете,
   * 7TV — их сервис). Значение с «;», «"» или «)» дописало бы к нику свои
   * свойства: растянуло бы ник на весь экран стримера с чужой картинкой или
   * надписью. Сервер PLUS такое не пропускает (цвета по образцу, адрес
   * картинки собирает сам), но здесь — второй рубеж: в правило идут только
   * числа, цвета в виде #rrggbb и адреса, прошедшие CP.safeImg. */
  function color(c) { var rgb = CP.parseHex(c); return rgb ? CP.hex(rgb) : null; }
  function cssUrl(u) { return CP.safeImg(u) ? "url(\"" + u + "\")" : null; }

  /* ---- PLUS ---- */
  function tilesOf(spec) {
    var n = +(spec.tiles || 0);
    if (n > 0) return Math.min(6, Math.round(n));
    return spec.repeat ? 3 : 1;
  }
  function animOf(spec) {
    var a = spec.anim;
    if (!a || typeof a !== "object") return { kind: "none", speed: 6 };
    var speed = +a.speed > 0.5 ? Math.min(600, num(+a.speed)) : 6;
    return { kind: String(a.kind || "none"), speed: speed };
  }

  /* Точки одного периода. Замкнутый рисунок (несколько полос или перелив) —
   * зеркалом: от первого цвета к последнему и обратно, без шва. */
  function ringStops(spec) {
    var src = (Array.isArray(spec.stops) ? spec.stops : []).filter(function (s) {
      return Array.isArray(s) && color(s[1]);
    }).slice(0, 16).map(function (s) { return [CP.clamp(+s[0] || 0, 0, 1), color(s[1])]; })
      .sort(function (a, b) { return a[0] - b[0]; });
    if (src.length < 2) return null;
    var closed = tilesOf(spec) > 1 || animOf(spec).kind === "slide";
    if (!closed) return { stops: src, closed: false };
    var ring = src.map(function (s) { return [s[0] / 2, s[1]]; })
      .concat(src.slice(0, -1).reverse().map(function (s) { return [1 - s[0] / 2, s[1]]; }))
      .sort(function (a, b) { return a[0] - b[0]; });
    var lo = ring[ring.length - 1], hi = ring[0];
    var gap = (1 - lo[0]) + hi[0];
    var edge = CP.mixHex(lo[1], hi[1], gap > 0.00001 ? (1 - lo[0]) / gap : 0);
    return { stops: [[0, edge]].concat(ring, [[1, edge]]), closed: true };
  }

  /* Позиция точки в CSS с учётом движения. p — 0..1 внутри периода. */
  function stopPos(p, tiles, kind, radial, animated) {
    var base = num(p / tiles);
    var t = animated && kind === "slide" ? " + var(--cp-t) / " + tiles : "";
    var x = "(" + base + t + ")";
    if (animated && kind === "pulse") {
      x = radial ? x + " * var(--cp-k)" : "(0.5 + (" + x + " - 0.5) * var(--cp-k))";
    }
    return (t || (animated && kind === "pulse")) ? "calc(" + x + " * 100%)" : num(base * 100) + "%";
  }

  function plusGradient(spec, animated) {
    var r = ringStops(spec);
    if (!r) return null;
    var tiles = r.closed ? tilesOf(spec) : 1;
    var a = animOf(spec);
    var radial = spec.type === "radial";
    var parts = r.stops.map(function (s) {
      return s[1] + " " + stopPos(s[0], tiles, a.kind, radial, animated);
    }).join(", ");
    var rep = r.closed ? "repeating-" : "";
    if (radial) return rep + "radial-gradient(circle farthest-side at 50% 50%, " + parts + ")";
    var ang = num((+spec.angle || 0) % 360) || 0;
    var angle = animated && a.kind === "spin" ? "calc(" + ang + "deg + var(--cp-a))" : ang + "deg";
    return rep + "linear-gradient(" + angle + ", " + parts + ")";
  }

  function shadowCss(list, base) {
    return list.map(function (s) {
      return num(s[0] / base) + "em " + num(s[1] / base) + "em " + num(Math.max(0, s[2]) / base) +
        "em " + s[3];
    }).join(", ");
  }

  function plusShadows(spec) {
    return (Array.isArray(spec.shadows) ? spec.shadows : []).filter(function (s) {
      return Array.isArray(s) && s.length >= 4 && color(s[3]);
    }).slice(0, 3).map(function (s) {
      return [CP.clamp(+s[0] || 0, -4, 4), CP.clamp(+s[1] || 0, -4, 4), CP.clamp(+s[2] || 0, 0, 8), color(s[3])];
    });
  }

  /* ---- 7TV ---- */
  function rgbaInt(c) {
    if (c == null) return null;
    c = c >>> 0;
    var a = (c & 255) / 255;
    return "rgba(" + ((c >>> 24) & 255) + "," + ((c >>> 16) & 255) + "," +
      ((c >>> 8) & 255) + "," + num(a) + ")";
  }

  function stvGradient(p) {
    var stops = (p.stops || []).map(function (s) {
      return rgbaInt(s.color) + " " + num((+s.at || 0) * 100) + "%";
    }).join(", ");
    if (!stops) return null;
    var rep = p.repeat ? "repeating-" : "";
    if (p.function === "RADIAL_GRADIENT") {
      return rep + "radial-gradient(" + (p.shape === "ellipse" ? "ellipse" : "circle") + ", " + stops + ")";
    }
    return rep + "linear-gradient(" + (+p.angle || 0) + "deg, " + stops + ")";
  }

  /* ---- общее ---- */
  // Без isolation: слой теней (::before, z-index:-1) должен лечь в слой
  // строки — над её фоном, но ПОД заливкой ника. В собственном слое ника он
  // рисовался бы поверх заливки и затемнял пейнт.
  var BASE_RULE = "position:relative;white-space:nowrap;" +
    "-webkit-background-clip:text;background-clip:text;" +
    "-webkit-text-fill-color:transparent;text-shadow:none;";

  /* Слой теней под ником. Ответ — правило (у пейнта-картинки его прячут, пока картинки нет). */
  function shadowRule(cls, shadows) {
    if (!shadows) return null;
    var idx = sheet.cssRules.length;
    return add("." + cls + "::before{content:attr(data-text);position:absolute;left:0;top:0;" +
        "z-index:-1;pointer-events:none;background:none;" +
        "-webkit-text-fill-color:transparent;color:transparent;text-shadow:" + shadows +
        ",var(--cp-shadow,0 0 0 transparent)}") ? sheet.cssRules[idx] : null;
  }

  /* Пейнт-картинка. Ник ВСЕГДА виден и картинка ВСЕГДА добирается (16.11, владелец: «пейнты не
   * прогружаются, ник бело-розовый»):
   *  • пока картинки нет — обычный цвет ника (PLAIN). ⚠️Раньше у пейнта без превью (картинки 7TV) на
   *    время загрузки — до 20 с при плохой связи с 7TV — от ника оставались одни тени: заливка уже
   *    была прозрачной, а картинки под ней ещё не было;
   *  • превью (маленький первый кадр, у пейнтов PLUS) ставим, только когда оно само загрузилось;
   *  • картинка не пришла (обрыв сети, перезапуск сервера) — пробуем снова: через 3, 6, 15, 30 с и
   *    дальше раз в минуту (один маленький запрос), и сразу, как только сеть вернулась: после сбоя
   *    пейнт возвращается не позже чем через минуту. ⚠️Раньше один сбой помечал
   *    картинку «сломанной» до перезагрузки источника: OBS открыт сутками, и зритель с пейнтом
   *    «Туманность» так и оставался с белым ником и одними тенями пейнта;
   *  • у класса ОДНО правило состояния, оно переписывается на месте (раньше правила дописывались в
   *    конец листа, и класс, созданный после сбоя, оставался с прозрачной заливкой навсегда).
   * Картинка 7TV не пришла напрямую — берётся с нашего зеркала (15_stv.js); в правило идёт тот
   * адрес, что реально загрузился.
   * 22.11.2026: наша картинка не пришла через один адрес — сразу через другой (двери, CP.imgTry); загруженная
   * держится в памяти страницы (it.im): прослойка хостера отдаёт наши картинки с «просроченным» сроком
   * хранения, и выпавшую из памяти браузер перепроверял бы у неё — а в волну проверки получал бы отказ. Пока
   * картинки нет, тень пейнта спрятана: обычный ник, а не белый ник с одной тенью пейнта (жалоба 22.11). */
  var PLAIN = "-webkit-text-fill-color:currentColor;background:none";
  var NO_PAINT_SHADOW = "var(--cp-shadow,0 0 0 transparent)";
  var RETRY_MS = [3000, 6000, 15000, 30000, 60000];

  function preload(url, cb) {
    if (CP.Stv) { CP.Stv.preload(url, cb); return; }
    var im = new Image();
    im.decoding = "async";
    im.onload = function () { cb(url, im); };
    im.onerror = function () { cb(null); };
    im.src = url;
  }
  function shown(it, u) { return it.state === "ok" || !!(u.preview && it.pstate === "ok"); }
  function stateCss(it, u) {
    if (it.state === "ok") return u.css(it.got);
    if (u.preview && it.pstate === "ok") return u.css(it.pgot || u.preview);
    return PLAIN;
  }
  function paintUser(it, u) {
    try { u.rule.style.cssText = stateCss(it, u); } catch (e) { /* правило не переписалось — остаётся прежнее */ }
    if (u.shadow) {
      // Тени пейнта — только вместе с самим пейнтом; общая тень ника из настроек (--cp-shadow) остаётся всегда.
      try { u.shadow.style.textShadow = shown(it, u) ? u.shadowFull : NO_PAINT_SHADOW; } catch (e) { /* как было */ }
    }
  }
  function repaint(it) {
    it.users.forEach(function (u) { paintUser(it, u); });
  }
  function loadImage(url, it) {
    clearTimeout(it.timer);
    it.timer = 0;
    it.state = "loading";
    preload(url, function (got, im) {
      if (got && CP.safeImg(got)) {
        it.state = "ok";
        it.got = got;
        it.im = im || null;
        it.tries = 0;
      } else {
        it.state = "fail";
        var wait = RETRY_MS[Math.min(it.tries, RETRY_MS.length - 1)] * (0.8 + Math.random() * 0.4);
        it.tries++;
        it.timer = setTimeout(function () { loadImage(url, it); }, wait);
      }
      repaint(it);
    });
  }
  // Сеть вернулась — не ждём конца паузы.
  if (CP.onlineHooks) {
    CP.onlineHooks.push(function () {
      Object.keys(imgs).forEach(function (url) { if (imgs[url].state === "fail") loadImage(url, imgs[url]); });
    });
  }
  /* css(адрес) — свойства заливки картинкой; shadows — тени пейнта (или ""). true — правило состояния заведено. */
  function withImage(url, preview, cls, css, shadows) {
    var idx = sheet.cssRules.length;
    if (!add("." + cls + "{" + PLAIN + "}")) return false;
    var it = imgs[url];
    if (!it) it = imgs[url] = { state: "", got: "", pstate: "", pgot: "", users: [], tries: 0, timer: 0 };
    var u = { rule: sheet.cssRules[idx], css: css, preview: preview, shadow: shadowRule(cls, shadows),
              shadowFull: shadows + "," + NO_PAINT_SHADOW };
    it.users.push(u);
    paintUser(it, u);
    if (preview && !it.pstate) {
      it.pstate = "loading";
      preload(preview, function (got, im) {
        it.pstate = got && CP.safeImg(got) ? "ok" : "fail";
        it.pgot = it.pstate === "ok" ? got : "";
        it.pim = im || null;
        if (it.state !== "ok") repaint(it);
      });
    }
    if (!it.state) loadImage(url, it);
    return true;
  }

  /* Класс для пейнта PLUS. opts: {shadows: bool}. null — пейнт не годится. */
  function plus(id, v, spec, opts) {
    if (!spec || typeof spec !== "object") return null;
    var sh = opts && opts.shadows === false ? "n" : "s";
    var cls = "cpp-" + String(id).replace(/[^0-9]/g, "") + "-" + (parseInt(v, 10) || 0) + sh;
    if (made[cls]) return made[cls] === true ? cls : null;
    ensureSheet();
    var shadows = sh === "s" ? plusShadows(spec) : [];
    var ok = false;
    if (spec.type === "image") {
      var url = String(spec.img || "");
      if (!cssUrl(url)) { made[cls] = false; return null; }
      var fit = spec.fit === "tile" ? "background-size:auto 100%;background-repeat:repeat-x;background-position:left center;"
        : spec.fit === "stretch" ? "background-size:100% 100%;background-repeat:no-repeat;"
        : "background-size:cover;background-position:center;background-repeat:no-repeat;";
      var preview = url.replace(/\.webp$/, ".p.webp");
      ok = add("." + cls + "{" + BASE_RULE + "}") &&
        withImage(url, preview !== url && cssUrl(preview) ? preview : null, cls, function (u) {
          return "background-image:" + cssUrl(u) + ";" + fit;
        }, shadows.length ? shadowCss(shadows, 14) : "");
      shadows = [];        // слой теней уже заведён вместе с картинкой
    } else {
      var a = animOf(spec);
      var anim = a.kind !== "none" && CP.registerProps();
      var g = plusGradient(spec, anim);
      if (!g) { made[cls] = false; return null; }
      var animCss = "";
      if (anim) {
        var kf = a.kind === "spin" ? "cp-a" : a.kind === "pulse" ? "cp-k" : "cp-t";
        var ease = a.kind === "pulse" ? "ease-in-out" : "linear";
        animCss = "animation:" + kf + " " + a.speed + "s " + ease + " infinite;";
      }
      ok = add("." + cls + "{" + BASE_RULE + "background-image:" + g + ";background-size:100% 100%;" +
               animCss + "}");
    }
    if (shadows.length) shadowRule(cls, shadowCss(shadows, 14));
    made[cls] = ok ? true : false;
    return ok ? cls : null;
  }

  /* Класс для пейнта 7TV (описание в формате 7TV API v3). */
  function stv(p, opts) {
    if (!p || !p.id) return null;
    var sh = opts && opts.shadows === false ? "n" : "s";
    var cls = "cp7-" + String(p.id).replace(/[^A-Za-z0-9]/g, "") + sh;
    if (made[cls]) return made[cls] === true ? cls : null;
    ensureSheet();
    var ok, shadows = "";
    if (sh === "s" && Array.isArray(p.shadows) && p.shadows.length) {
      // 7TV рисует тени под свой 13-пиксельный шрифт; как и cyan-chat, берём
      // их в пикселях при размере 20 (ссылка владельца) и масштабируем от него.
      var list = p.shadows.slice(0, 3).map(function (s) {
        return [+s.x_offset || 0, +s.y_offset || 0, +s.radius || 0, rgbaInt(s.color) || "#000"];
      });
      shadows = list.map(function (s) {
        return num(s[0] / 20) + "em " + num(s[1] / 20) + "em " + num(s[2] / 20) + "em " + s[3];
      }).join(", ");
    }
    if (p.function === "URL") {
      var url = String(p.image_url || "");
      if (!cssUrl(url)) { made[cls] = false; return null; }
      ok = add("." + cls + "{" + BASE_RULE + "}") && withImage(url, null, cls, function (u) {
        return "background-image:" + cssUrl(u) + ";background-size:cover;background-position:center;";
      }, shadows);
      shadows = "";        // слой теней уже заведён вместе с картинкой
    } else {
      var g = stvGradient(p);
      if (!g) { made[cls] = false; return null; }
      ok = add("." + cls + "{" + BASE_RULE + "background-image:" + g + ";background-size:100% 100%;}");
    }
    if (shadows) shadowRule(cls, shadows);
    made[cls] = ok ? true : false;
    return ok ? cls : null;
  }

  /* Надеть пейнт на ник: класс + текст для слоя теней + фаза по часам. */
  function wear(nickEl, cls, speed) {
    if (!cls) return;
    nickEl.classList.add("cp-paint", cls);
    nickEl.setAttribute("data-text", nickEl.textContent);
    if (speed) {
      nickEl.style.animationDelay = -((Date.now() / 1000) % speed).toFixed(3) + "s";
    }
  }

  return { plus: plus, stv: stv, wear: wear, animOf: animOf };
})();

/* ==== src/common/30_effects.js ==== */
/* Эффекты смайликов: BTTV («w! h! v! z! c! l! r! p! s!» перед эмоутом), FFZ
 * (эмоуты-модификаторы «ffzSpin …» после эмоута) и наши PLUS («+spin …» перед
 * эмоутом, только у подписчиков PLUS — это решает вызывающий код).
 *
 * ИСТОЧНИК ПРАВДЫ — клиент Chatterino+:
 *   src/messages/EmoteEffects.cpp       — биты, каталог, размеры (effectTargetSize,
 *                                         effectSizeFactor);
 *   src/messages/EmoteEffectRenderer.cpp — ключевые кадры, периоды, цвет
 *                                         (frameGeometry, colorChainFor);
 *   src/providers/plus/PlusService.cpp  — PLUS_EFFECT_CMDS.
 * Числа ниже перенесены оттуда один в один: меняешь там — меняй и здесь.
 *
 * Как устроено и почему:
 *  • Все эффекты эмоута сводятся к ОДНОЙ битовой маске, как в клиенте. Отсюда
 *    те же правила: повороты и зеркала не складываются (r! > l! > v! > h!, и
 *    биты зеркал у BTTV и FFZ общие), а движения складываются.
 *  • Движение — ОДНА анимация transform на обёртке. Две анимации одного
 *    свойства в CSS не складываются (побеждает последняя), а
 *    animation-composition есть только с Chromium 112. Поэтому ключевые кадры
 *    для каждого СОЧЕТАНИЯ собираются здесь по таблицам клиента — один раз на
 *    сочетание, в общий <style id="cp-effects">.
 *  • Цвет — неподвижный filter; у радуги и вечеринки — вторая анимация, в
 *    которой меняется только hue-rotate.
 *  • Бегущая дорожка (ffzSlide) — псевдоэлемент с той же картинкой фоном
 *    (класс fx-strip), едет transform'ом внутри обёртки с overflow:hidden.
 *  • Классы: fx — есть эффект; fx-<имя> — какой (для отладки и модуля perf);
 *    fx-tf / fx-color / fx-anim / fx-strip — что именно включено в стилях.
 *  • Место в строке считается как effectTargetSize клиента и во время
 *    анимации НЕ меняется; запас под движение — scale() внутри той же
 *    анимации (effectSizeFactor). Строка не прыгает.
 *  • Класс cp-noanim на body (или на любом предке, например на старом
 *    сообщении) выключает движение: остаётся неподвижный вид эффекта —
 *    зеркала, повороты, ширина, цвет.
 *
 * ⚠️Обёртка эмоута должна быть «цельной строчной» коробкой (inline-block,
 * inline-flex или inline-grid): у простого inline-элемента не работают ни
 * transform, ни заданные ширина и высота.
 */
CP.Effects = (function () {
  // Биты — как enum EmoteEffect в EmoteEffects.hpp.
  var B = {
    FlipX: 1 << 0, FlipY: 1 << 1, Cursed: 1 << 2, BttvWide: 1 << 3,
    BttvRotateLeft: 1 << 4, BttvRotateRight: 1 << 5, BttvZeroSpace: 1 << 6,
    BttvParty: 1 << 7, BttvShake: 1 << 8, FfzGrowX: 1 << 9, FfzSpin: 1 << 10,
    FfzRainbow: 1 << 11, FfzHyperRed: 1 << 12, FfzShake: 1 << 13,
    FfzJam: 1 << 14, FfzBounce: 1 << 15, FfzSlide: 1 << 16,
    FfzAppear: 1 << 17, FfzLeave: 1 << 18, FfzNoSpace: 1 << 19,
  };

  // Имя эффекта → биты. «hyper» — два бита сразу, как «+hyper» в PLUS_EFFECT_CMDS
  // и битовая маска эмоута ffzHyper: перекраска плюс плавная тряска.
  var BITS = {
    wide: B.BttvWide, grow_x: B.FfzGrowX, flip_x: B.FlipX, flip_y: B.FlipY,
    no_space: B.BttvZeroSpace, cursed: B.Cursed,
    rotate_left: B.BttvRotateLeft, rotate_right: B.BttvRotateRight,
    party: B.BttvParty, shake: B.BttvShake, spin: B.FfzSpin,
    rainbow: B.FfzRainbow, hyper: B.FfzHyperRed | B.FfzShake,
    shake_ffz: B.FfzShake, jam: B.FfzJam, bounce: B.FfzBounce,
    slide: B.FfzSlide, arrive: B.FfzAppear, leave: B.FfzLeave,
  };

  // «Живые» эффекты каталога клиента (animated = true). От этого зависит, как
  // рисуется неподвижный поворот (см. apply).
  var ANIMATED = B.BttvParty | B.BttvShake | B.FfzSpin | B.FfzRainbow |
    B.FfzHyperRed | B.FfzJam | B.FfzBounce | B.FfzSlide | B.FfzAppear | B.FfzLeave;
  var MOTION = B.BttvShake | B.FfzShake | B.FfzJam | B.FfzSpin | B.FfzBounce |
    B.FfzAppear | B.FfzLeave;
  var HUE = B.BttvParty | B.FfzRainbow;
  var COLOR = B.Cursed | B.FfzHyperRed | HUE;

  /* ---- каталог (та же форма, что /api/v1/effects) ---- */
  // ⚠️ffzW и «+wide» — это FfzGrowX клиента (вдвое, с потолком), а не «w!»
  // (жёстко вчетверо), поэтому у них своё имя grow_x.
  // ⚠️«+shake» в клиенте — бит плавной тряски FFZ, но своей строки в каталоге
  // у него нет, и сам по себе клиент его НЕ анимирует (эмоут замирает со
  // сдвигом). Сознательный выбор для веба: «+shake» = тряска как у «s!».
  var CATALOG = [];
  [["w!", "wide"], ["h!", "flip_x"], ["v!", "flip_y"], ["z!", "no_space"],
   ["c!", "cursed"], ["l!", "rotate_left"], ["r!", "rotate_right"],
   ["p!", "party"], ["s!", "shake"]].forEach(function (r) {
    CATALOG.push({ code: r[0], provider: "bttv", position: "before",
      applies_to: "third_party", case_sensitive: true, effect: r[1] });
  });
  [["ffzW", "grow_x"], ["ffzX", "flip_x"], ["ffzY", "flip_y"],
   ["ffzCursed", "cursed"]].forEach(function (r) {
    CATALOG.push({ code: r[0], provider: "ffz", position: "after",
      applies_to: "any", effect: r[1] });
  });
  [["ffzSpin", "spin"], ["ffzRainbow", "rainbow"], ["ffzHyper", "hyper"],
   ["ffzJam", "jam"], ["ffzBounce", "bounce"], ["ffzSlide", "slide"],
   ["ffzArrive", "arrive"], ["ffzLeave", "leave"]].forEach(function (r) {
    CATALOG.push({ code: r[0], provider: "ffz", position: "after",
      applies_to: "any", requires: "ffz_supporter", effect: r[1] });
  });
  [["+spin", "spin"], ["+rainbow", "rainbow"], ["+hyper", "hyper"],
   ["+jam", "jam"], ["+bounce", "bounce"], ["+slide", "slide"],
   ["+arrive", "arrive"], ["+leave", "leave"], ["+wide", "grow_x"],
   ["+flip", "flip_x"], ["+flipv", "flip_y"], ["+cursed", "cursed"],
   ["+shake", "shake"]].forEach(function (r) {
    CATALOG.push({ code: r[0], provider: "plus", position: "before",
      applies_to: "third_party", case_sensitive: false,
      requires: "plus_subscriber", effect: r[1] });
  });

  // Словари без прототипа: иначе bttv("constructor") вернул бы функцию.
  var byBttv = Object.create(null);
  var byFfz = Object.create(null);
  var byPlus = Object.create(null);
  var paid = Object.create(null);
  CATALOG.forEach(function (c) {
    if (c.provider === "bttv") byBttv[c.code] = c.effect;
    else if (c.provider === "ffz") {
      byFfz[c.code] = c.effect;
      if (c.requires) paid[c.effect] = true;
    } else byPlus[c.code] = c.effect;
  });

  // Биты modifier_flags в ответе FFZ (EmoteEffects.cpp, FfzFlag) — на случай
  // модификатора с незнакомым именем. Один эмоут — один эффект: берём главный.
  var FFZ_FLAGS = [[1 << 12, "hyper"], [1 << 7, "spin"], [1 << 11, "rainbow"],
    [1 << 15, "jam"], [1 << 16, "bounce"], [1 << 4, "slide"], [1 << 5, "arrive"],
    [1 << 6, "leave"], [1 << 13, "shake_ffz"], [1 << 3, "grow_x"],
    [1 << 1, "flip_x"], [1 << 2, "flip_y"], [1 << 14, "cursed"],
    [1 << 17, "no_space"]];

  function bttv(word) {
    // Точно и с учётом регистра — как в самом расширении.
    return (typeof word === "string" && byBttv[word]) || null;
  }

  function plus(word) {
    if (typeof word !== "string" || word.charAt(0) !== "+") return null;
    return byPlus[word.toLowerCase()] || null;
  }

  function ffz(emote) {
    if (!emote || !emote.modifier) return null;  // обычный эмоут с похожим именем
    if (typeof emote.name === "string" && byFfz[emote.name]) return byFfz[emote.name];
    var f = +(emote.modifier_flags != null ? emote.modifier_flags : emote.flags) || 0;
    for (var i = 0; i < FFZ_FLAGS.length; i++) {
      if (f & FFZ_FLAGS[i][0]) return FFZ_FLAGS[i][1];
    }
    return null;
  }

  function isPaidFfz(effect) { return !!paid[effect]; }

  function noSpace(effects) {
    return !!effects && effects.indexOf("no_space") >= 0;
  }

  /* ---- размеры (EmoteEffects.cpp: effectTargetSize, effectSizeFactor) ---- */
  function targetSize(w, h, m) {
    if (m & B.BttvWide) w = h * 4;                       // BTTV: жёстко 112×28
    else if (m & B.FfzGrowX) w = Math.min(w * 2, h * 128 / 28);  // FFZ: вдвое, с потолком
    if (m & (B.FfzSpin | B.BttvRotateLeft | B.BttvRotateRight)) {
      var s = Math.min(w, h);                            // площадка поворота — квадрат
      w = s; h = s;
    }
    return { w: w, h: h };
  }

  function sizeFactor(m) {
    var f = 1;
    if (m & B.FfzSpin) f = Math.min(f, 1 / 1.42);
    if (m & B.FfzBounce) f = Math.min(f, 1 / 1.2);
    if (m & (B.FfzAppear | B.FfzLeave)) f = Math.min(f, 0.62);
    if (m & B.FfzJam) f = Math.min(f, 0.86);
    if (m & (B.BttvShake | B.FfzShake)) f = Math.min(f, 0.88);
    return f;
  }

  // Пропорции содержимого ДО поворота (contentAspect в EmoteEffectRenderer.cpp).
  function contentAspect(aspect, m) {
    if (m & B.BttvWide) return 4;
    if (m & B.FfzGrowX) return Math.min(aspect * 2, 128 / 28);
    return aspect;
  }

  /* ---- движение: ключевые кадры клиента [доля цикла, значения] ---- */
  // Тряска BTTV, 500 мс, рывками (translate, px).
  var SHAKE_BTTV = [[0, [0, 1]], [0.1, [2, 0]], [0.2, [1, -2]], [0.3, [-2, 1]],
    [0.4, [0, -1]], [0.5, [2, 2]], [0.6, [-1, -1]], [0.7, [-2, 2]],
    [0.8, [2, 1]], [0.9, [-1, -2]], [1, [1, 0]]];
  // Тряска FFZ (часть ffzHyper), 100 мс, плавно.
  var SHAKE_FFZ = [[0, [1, 1]], [0.1, [-1, -2]], [0.2, [-3, 0]], [0.3, [3, 2]],
    [0.4, [1, -1]], [0.5, [-1, 2]], [0.6, [-3, 1]], [0.7, [3, 1]],
    [0.8, [-1, -1]], [0.9, [1, 2]], [1, [1, -2]]];
  // Покачивание, 600 мс (x, y, угол).
  var JAM = [[0, [-2, -2, -6]], [0.1, [-1.5, -2, -8]], [0.2, [1, -1.5, -8]],
    [0.3, [3, 2.5, -6]], [0.4, [3, 4, -2]], [0.5, [2, 4, 3]], [0.6, [1, 4, 3]],
    [0.7, [-0.5, 3, 2]], [0.8, [-1.25, 1, 0]], [0.9, [-1.75, -0.5, -2]],
    [1, [-2, -2, -5]]];
  // Прыжки, 500 мс (масштаб x, y; минус — намеренный переворот).
  var BOUNCE = [[0, [0.8, 1]], [0.1, [0.9, 0.8]], [0.2, [1, 0.4]],
    [0.25, [1.2, 0.3]], [0.25001, [-1.2, 0.3]], [0.3, [-1, 0.4]],
    [0.4, [-0.9, 0.8]], [0.5, [-0.8, 1]], [0.6, [-0.9, 0.8]], [0.7, [-1, 0.4]],
    [0.75, [-1.2, 0.3]], [0.75001, [1.2, 0.3]], [0.8, [1, 0.4]],
    [0.9, [0.9, 0.8]], [1, [0.8, 1]]];
  // Приход, 3 с (сдвиг x, масштаб, сдвиг y).
  var ARRIVE = [[0, [-18, 0, 0]], [0.1999, [-18, 0, 0]], [0.2, [-18, 0.1, 0]],
    [0.25, [-16, 0.2, 0.6]], [0.3, [-14, 0.3, -4]], [0.35, [-12, 0.4, 0.6]],
    [0.4, [-10, 0.5, -4]], [0.45, [-8, 0.6, 2]], [0.5, [-6, 0.7, -3]],
    [0.55, [-4, 0.8, 2]], [0.6, [-2, 0.9, -3]], [0.65, [0, 1, 0]], [1, [0, 1, 0]]];
  // Уход, 3 с (сдвиг x, масштаб x — со сменой знака, масштаб y, сдвиг y).
  var LEAVE = [[0, [0, 1, 1, 0]], [0.3999, [0, 1, 1, 0]], [0.4, [0, -0.9, 0.9, -3]],
    [0.45, [-2, -0.8, 0.8, 2]], [0.5, [-4, -0.7, 0.7, -3]],
    [0.55, [-6, -0.6, 0.6, 2]], [0.6, [-8, -0.5, 0.5, -4]],
    [0.65, [-10, -0.4, 0.4, 0.6]], [0.7, [-12, -0.3, 0.3, -4]],
    [0.75, [-14, -0.2, 0.2, 0.6]], [0.8, [-16, -0.1, 0.1, 0]],
    [0.85, [-18, -0.01, 0, 0]], [1, [-18, 0, 0, 0]]];

  function cyc(t, ms) { return (t % ms) / ms; }

  // Выборка по кадрам. Ступенчатая (тряска BTTV) держит значение до
  // следующего кадра, плавная — линейно, как браузер при linear.
  function sample(frames, pos, stepped) {
    for (var i = 0; i + 1 < frames.length; i++) {
      var a = frames[i], b = frames[i + 1];
      if (pos >= a[0] && pos < b[0]) {
        if (stepped) return a[1];
        var t = (pos - a[0]) / (b[0] - a[0]);
        return a[1].map(function (v, k) { return v + (b[1][k] - v) * t; });
      }
    }
    return frames[frames.length - 1][1];
  }

  // Неподвижная часть: повороты и зеркала BTTV не складываются — побеждает
  // одно, в том же порядке, что в frameGeometry клиента.
  function staticGeo(m) {
    if (m & B.BttvRotateRight) return { r: 90, sx: 1, sy: 1 };
    if (m & B.BttvRotateLeft) return { r: -90, sx: 1, sy: 1 };
    if (m & B.FlipY) return { r: 0, sx: 1, sy: -1 };
    if (m & B.FlipX) return { r: 0, sx: -1, sy: 1 };
    return { r: 0, sx: 1, sy: 1 };
  }

  // frameGeometry клиента. t — мс от начала цикла. Вращение НЕ сворачивается
  // по 360°: иначе между кадрами браузер крутил бы назад.
  function geometry(m, t) {
    var g = staticGeo(m), x = 0, y = 0, r = g.r, sx = g.sx, sy = g.sy, v;
    if (m & B.BttvShake) { v = sample(SHAKE_BTTV, cyc(t, 500), true); x += v[0]; y += v[1]; }
    if (m & B.FfzShake) { v = sample(SHAKE_FFZ, cyc(t, 100)); x += v[0]; y += v[1]; }
    if (m & B.FfzJam) { v = sample(JAM, cyc(t, 600)); x += v[0]; y += v[1]; r += v[2]; }
    if (m & B.FfzSpin) r += t / 1500 * 360;
    if (m & B.FfzBounce) { v = sample(BOUNCE, cyc(t, 500)); sx *= v[0]; sy *= v[1]; }
    var arrive = null, leave = null;
    if ((m & B.FfzAppear) && (m & B.FfzLeave)) {
      // Оба сразу: приход в первой половине шестисекундного круга, уход во второй.
      var p = cyc(t, 6000);
      if (p < 0.5) arrive = sample(ARRIVE, p * 2);
      else leave = sample(LEAVE, (p - 0.5) * 2);
    } else if (m & B.FfzAppear) arrive = sample(ARRIVE, cyc(t, 3000));
    else if (m & B.FfzLeave) leave = sample(LEAVE, cyc(t, 3000));
    if (arrive) { x += arrive[0]; sx *= arrive[1]; sy *= arrive[1]; y += arrive[2]; }
    if (leave) { x += leave[0]; sx *= leave[1]; sy *= leave[2]; y += leave[3]; }
    return { x: x, y: y, r: r, sx: sx, sy: sy };
  }

  // Дорожки движения: [период мс, доли кадров, ступенчато].
  function tracks(m) {
    var out = [];
    function at(frames) { return frames.map(function (f) { return f[0]; }); }
    if (m & B.BttvShake) out.push([500, at(SHAKE_BTTV), true]);
    if (m & B.FfzShake) out.push([100, at(SHAKE_FFZ)]);
    if (m & B.FfzJam) out.push([600, at(JAM)]);
    if (m & B.FfzSpin) out.push([1500, [0, 1]]);
    if (m & B.FfzBounce) out.push([500, at(BOUNCE)]);
    if ((m & B.FfzAppear) && (m & B.FfzLeave)) {
      out.push([6000, at(ARRIVE).map(function (f) { return f / 2; })
        .concat(at(LEAVE).map(function (f) { return 0.5 + f / 2; }))]);
    } else if (m & B.FfzAppear) out.push([3000, at(ARRIVE)]);
    else if (m & B.FfzLeave) out.push([3000, at(LEAVE)]);
    return out;
  }

  function gcd(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }
  function lcm(a, b) { return a / gcd(a, b) * b; }
  function num(x) { return String(Math.round(x * 1000) / 1000); }
  function pct(x) { return String(Math.round(x * 1e7) / 1e5) + "%"; }

  /* ---- общий лист стилей для собранных ключевых кадров ---- */
  var sheet = null;
  var made = Object.create(null);   // имя кадров → период, мс

  function addRule(text) {
    if (!sheet) {
      var st = document.createElement("style");
      st.id = "cp-effects";
      document.head.appendChild(st);
      sheet = st.sheet;
    }
    try { sheet.insertRule(text, sheet.cssRules.length); } catch (e) { /* старый браузер */ }
  }

  // Кадры движения для сочетания: m — маска, k — px на точку клиента (высота
  // эмоута / 28: размах у клиента задан для эмоута в 28 px). Запас под
  // движение — scale() в каждом кадре. Возвращает [имя, период].
  function motionKeyframes(m, k) {
    k = Math.round(k * 100) / 100 || 1;
    var mm = m & (MOTION | B.FlipX | B.FlipY | B.BttvRotateLeft | B.BttvRotateRight);
    var name = "fxm-" + mm.toString(36) + "-" + Math.round(k * 100);
    if (made[name]) return [name, made[name]];
    var tr = tracks(m), P = 1, i, n;
    for (i = 0; i < tr.length; i++) P = lcm(P, tr[i][0]);
    var eps = P * 1e-5;             // ступенька: за миг до кадра держим прежнее
    var times = [0, P];
    tr.forEach(function (x) {
      for (n = 0; n < P / x[0]; n++) {
        x[1].forEach(function (f) {
          var t = Math.round((n + f) * x[0] * 1000) / 1000;
          times.push(t);
          if (x[2] && t > 0) times.push(t - eps);
        });
      }
    });
    times.sort(function (a, b) { return a - b; });
    var f = sizeFactor(m), seen = Object.create(null), out = [];
    times.forEach(function (t) {
      var key = pct(t / P);
      if (seen[key]) return;
      seen[key] = true;
      var g = geometry(m, t);
      // Одинаковый набор функций во всех кадрах — браузер плавно ведёт каждое
      // число отдельно (а не раскладывает матрицы).
      out.push(key + "{transform:translate(" + num(g.x * k) + "px," + num(g.y * k) +
        "px) rotate(" + num(g.r) + "deg) scale(" + num(g.sx * f) + "," + num(g.sy * f) + ")}");
    });
    addRule("@keyframes " + name + "{" + out.join("") + "}");
    made[name] = P;
    return [name, P];
  }

  // Цепочка фильтров — порядок как в colorChainFor клиента.
  function filterOf(m, party, rainbow) {
    var s = [];
    if (m & B.Cursed) s.push("grayscale(1) brightness(0.7) contrast(2.5)");
    if (m & B.FfzHyperRed) s.push("brightness(0.2) sepia(1) brightness(2.2) contrast(3) saturate(8)");
    if (m & B.BttvParty) s.push("sepia(0.5) hue-rotate(" + num(party) + "deg) saturate(2.5)");
    if (m & B.FfzRainbow) s.push("hue-rotate(" + num(rainbow) + "deg)");
    return s.join(" ");
  }

  // Кадры цвета: меняется только hue-rotate (вечеринка — круг за 1.5 с,
  // радуга — за 2 с), остальная цепочка стоит.
  function hueKeyframes(m) {
    var mm = m & COLOR, name = "fxc-" + mm.toString(36);
    if (made[name]) return [name, made[name]];
    var P = lcm(m & B.BttvParty ? 1500 : 1, m & B.FfzRainbow ? 2000 : 1);
    addRule("@keyframes " + name + "{0%{filter:" + filterOf(m, 0, 0) + "}100%{filter:" +
      filterOf(m, 360 * P / 1500, 360 * P / 2000) + "}}");
    made[name] = P;
    return [name, P];
  }

  function cssUrl(u) {
    return 'url("' + String(u).replace(/["\\\n\r\f]/g, function (c) {
      return "\\" + c.charCodeAt(0).toString(16) + " ";
    }) + '")';
  }

  /* Навесить эффекты на обёртку эмоута.
   * wrap — <span class="emote-wrap"> с <img class="emote"> (и, возможно,
   * наложенными <img class="emote zw">); effects — имена эффектов по порядку
   * появления; box — {w, h} размер эмоута на экране, px. */
  function apply(wrap, effects, box) {
    if (!wrap || !effects || !effects.length) return;
    var m = 0, cls = ["fx"], i;
    for (i = 0; i < effects.length; i++) {
      var bit = BITS[effects[i]];
      if (!bit) continue;
      m |= bit;
      if (cls.indexOf("fx-" + effects[i]) < 0) cls.push("fx-" + effects[i]);
    }
    if (!m) return;

    var st = wrap.style;
    var w0 = box ? +box.w : 0, h0 = box ? +box.h : 0;
    var sized = w0 > 0 && h0 > 0;
    var imgs = [];
    for (i = 0; i < wrap.children.length; i++) {
      var c = wrap.children[i];
      if (c.tagName === "IMG" && !c.classList.contains("zw")) imgs.push(c);
    }

    // Место в строке — один раз и навсегда (движение его не трогает).
    // Картинка заполняет место целиком: растяжение и квадрат — с искажением,
    // как у клиента.
    if (sized) {
      var size = targetSize(w0, h0, m);
      st.width = num(size.w) + "px";
      st.height = num(size.h) + "px";
      imgs.forEach(function (img) {
        img.style.width = num(size.w) + "px";
        img.style.height = num(size.h) + "px";
      });
    }

    // Неподвижный вид: поворот или зеркало.
    var g = staticGeo(m), still = "";
    if (g.r) {
      var cx = 1, cy = 1;
      if (sized && !(m & ANIMATED)) {
        // Точный путь клиента (drawExact): повёрнутая картинка вписывается в
        // квадрат С СОХРАНЕНИЕМ пропорций, а не сплющивается в него.
        var a = contentAspect(w0 / h0, m);
        if (a >= 1) cy = 1 / a; else cx = a;
      }
      still = "rotate(" + g.r + "deg) scale(" + num(cx) + "," + num(cy) + ")";
    } else if (g.sx < 0 || g.sy < 0) {
      still = "scale(" + g.sx + "," + g.sy + ")";
    }

    var names = [], durs = [];
    if (m & MOTION) {
      var kf = motionKeyframes(m, sized ? h0 / 28 : 1);
      names.push(kf[0]); durs.push(kf[1] + "ms");
    }
    if (still || (m & MOTION)) {
      cls.push("fx-tf");
      st.setProperty("--fx-still", still || "none");
    }

    if (m & COLOR) {
      cls.push("fx-color");
      st.setProperty("--fx-filter", filterOf(m, 0, 0));
      if (m & HUE) {
        var hk = hueKeyframes(m);
        names.push(hk[0]); durs.push(hk[1] + "ms");
      }
    }

    if ((m & B.FfzSlide) && imgs.length) {
      var src = imgs[0].currentSrc || imgs[0].src;
      if (src) {
        st.setProperty("--fx-src", cssUrl(src));
        cls.push("fx-strip");
      }
    }

    if (names.length) {
      cls.push("fx-anim");
      st.setProperty("--fx-an", names.join(","));
      st.setProperty("--fx-ad", durs.join(","));
    }
    if (m & (MOTION | HUE | B.FfzSlide)) {
      // Свой сдвиг фазы до 3 с: одинаковые эффекты не ходят строем.
      st.setProperty("--fx-delay", -Math.floor(Math.random() * 3000) + "ms");
    }

    for (i = 0; i < cls.length; i++) wrap.classList.add(cls[i]);
  }

  return {
    CATALOG: CATALOG,
    bttv: bttv,
    plus: plus,
    ffz: ffz,
    isPaidFfz: isPaidFfz,
    apply: apply,
    noSpace: noSpace,
  };
})();

/* ==== src/overlay/00_irc.js ==== */
/* Анонимный клиент чата Twitch (IRC поверх WebSocket).
 *
 * ⚠️Отличия от исходника (cyan-chat), ради которых он переписан:
 *  • значения тегов раскодируются по стандарту (\s → пробел, \: → ; …), пустое
 *    значение — пустая строка, а не true (из-за этого у исходника падал разбор
 *    бейджей у зрителя без бейджей);
 *  • свой сторож тишины: при просадке интернета соединение часто не рвётся,
 *    а «зависает» — браузер о нём не знает. Тишина дольше обычного для
 *    ЭТОГО канала — сами спрашиваем PING; нет ответа — соединение зависло
 *    (у исходника зависание не замечалось никогда);
 *  • переподключение через ровные 5–10 с (решение владельца), а при
 *    возврате сети (событие online) и при зависании — сразу.
 *
 * 🔴26.09, drakeoffc: чат стоял ~30 с и потом выдал всё разом. Twitch в это
 * время доставлял ровно (у recent-messages в том же чате — задержка ≤0,3 с),
 * подвисло соединение самого чата. Сторож ждал 30 с тишины + 10 с ответа —
 * в чате на 4 сообщения в секунду это вечность. Теперь «обычная тишина»
 * меряется по темпу канала (_pace), зависшее соединение сменяется новым СРАЗУ,
 * а старое ещё 30 с дослушивается: отвиснет — дошлёт накопленное (повторы
 * отсекает 40_features по номеру сообщения). На время разрыва — заставка
 * переподключения; пропущенное за разрыв добирается из истории под ней
 * (90_main → Features.fillGap), и чат открывается уже со всеми сообщениями.
 */
var IRC_QUIET_MS = 30000;         // тихий канал: столько тишины ещё нормально
var IRC_ACTIVE_MIN_MS = 6000;     // оживлённый: не меньше этого
var IRC_ACTIVE_GAPS = 8;          // оживлённый: столько обычных промежутков
var IRC_PONG_MS = 10000;          // ждём ответа на PING в тихом канале
var IRC_PONG_ACTIVE_MS = 5000;    // … и в оживлённом
var IRC_ZOMBIE_MS = 30000;        // сколько дослушивать зависшее соединение
CP.parseIrc = function (line) {
  var msg = { tags: {}, prefix: "", command: "", params: [] };
  var i = 0;
  if (line.charCodeAt(0) === 64) {  // '@'
    var sp = line.indexOf(" ");
    var raw = line.slice(1, sp);
    raw.split(";").forEach(function (kv) {
      var eq = kv.indexOf("=");
      var k = eq < 0 ? kv : kv.slice(0, eq);
      var v = eq < 0 ? "" : kv.slice(eq + 1);
      msg.tags[k] = v.replace(/\\(.)?/g, function (_m, c) {
        return c === "s" ? " " : c === ":" ? ";" : c === "r" ? "\r" : c === "n" ? "\n"
          : c === "\\" ? "\\" : c || "";
      });
    });
    i = sp + 1;
  }
  while (line.charCodeAt(i) === 32) i++;
  if (line.charCodeAt(i) === 58) {  // ':'
    var sp2 = line.indexOf(" ", i);
    msg.prefix = line.slice(i + 1, sp2);
    i = sp2 + 1;
  }
  var rest = line.slice(i);
  var trail = rest.indexOf(" :");
  var head = trail >= 0 ? rest.slice(0, trail) : rest;
  var parts = head.split(" ").filter(function (x) { return x; });
  msg.command = parts.shift() || "";
  msg.params = parts;
  if (trail >= 0) msg.params.push(rest.slice(trail + 2));
  else if (rest.charCodeAt(0) === 58) msg.params.push(rest.slice(1));
  return msg;
};

CP.Irc = function (channel, onMessage, onState) {
  this.channel = channel;
  this.onMessage = onMessage;
  this.onState = onState || function () {};
  this.ws = null;
  this.attempt = 0;
  this.lastRx = 0;
  this.pingSent = 0;
  this.closed = false;
  this.retryTimer = 0;
  this.recv = [];                 // когда приходили сообщения чата (минута) — темп канала
  this.timer = setInterval(this._watch.bind(this), 1000);
  var self = this;
  CP.onlineHooks.push(function () { self.reconnectNow(); });
};

/* Сеть вернулась: не ждём паузу. Живое соединение не трогаем. */
CP.Irc.prototype.reconnectNow = function () {
  if (this.closed) return;
  if (this.ws && this.ws.readyState <= 1) {
    // Открыто или открывается — но могло «зависнуть»: проверим сразу.
    if (this.ws.readyState === 1 && !this.pingSent) {
      this.pingSent = Date.now();
      try { this.ws.send("PING :cp"); } catch (e) { /* закрытие придёт само */ }
    }
    return;
  }
  clearTimeout(this.retryTimer);
  this.retryTimer = 0;
  this.connect();
};

CP.Irc.prototype.connect = function () {
  if (this.closed) return;
  if (this.ws && this.ws.readyState <= 1) return;  // уже подключаемся
  var self = this;
  var ws;
  try { ws = new WebSocket("wss://irc-ws.chat.twitch.tv:443"); }
  catch (e) { return this._retry(); }
  this.ws = ws;
  this.connectAt = Date.now();
  ws.onopen = function () {
    self.lastRx = Date.now();
    ws.send("CAP REQ :twitch.tv/tags twitch.tv/commands");
    ws.send("PASS SCHMOOPIIE");
    ws.send("NICK justinfan" + (10000 + Math.floor(Math.random() * 80000)));
    ws.send("JOIN #" + self.channel);
  };
  ws.onmessage = function (ev) {
    // Дослушиваем и зависшее (сменённое) соединение: его накопленное тоже
    // нужно, но состоянием нового оно не управляет.
    var live = self.ws === ws;
    var now = Date.now();
    if (live) {
      self.lastRx = now;
      self.pingSent = 0;
    }
    String(ev.data).split("\r\n").forEach(function (line) {
      if (!line) return;
      var m = CP.parseIrc(line);
      if (m.command === "PING") { ws.send("PONG :" + (m.params[0] || "tmi.twitch.tv")); return; }
      if (m.command === "PONG") return;
      if (!live) {
        if (m.command === "PRIVMSG" || m.command === "CLEARMSG" || m.command === "CLEARCHAT" ||
            m.command === "USERNOTICE") {
          try { self.onMessage(m); } catch (e) { console.error("chat: сообщение", e); }
        }
        return;
      }
      if (m.command === "PRIVMSG") {
        self.recv.push(now);
        if (self.recv.length > 1200) self.recv.splice(0, 600);
      }
      if (m.command === "RECONNECT") {
        // Twitch просит переподключиться (плановые работы) — это не сбой:
        // сразу, без паузы; короткий переход заставка и не покажет.
        ws.onclose = null;
        self.ws = null;
        self.pingSent = 0;
        ws.close();
        self.onState("disconnected");
        self.connect();
        return;
      }
      if (m.command === "001") { self.attempt = 0; self.onState("connected"); }
      if (m.command === "JOIN") self.onState("joined");
      try { self.onMessage(m); } catch (e) { console.error("chat: сообщение", e); }
    });
  };
  ws.onclose = function () {
    if (self.ws !== ws) return;
    self.ws = null;
    self.onState("disconnected");
    self._retry();
  };
  ws.onerror = function () { /* закрытие придёт следом */ };
};

CP.Irc.prototype._retry = function () {
  if (this.closed || this.retryTimer) return;
  var self = this;
  this.retryTimer = setTimeout(function () {
    self.retryTimer = 0;
    self.connect();
  }, CP.backoff());
};

CP.Irc.prototype._drop = function () {
  var ws = this.ws;
  this.pingSent = 0;
  this.ws = null;
  if (ws) { ws.onclose = null; try { ws.close(); } catch (e) { /* уже */ } }
  this.onState("disconnected");
  this._retry();
};

/* Сколько тишины для этого канала ещё нормально. Тихий канал — IRC_QUIET_MS
 * (как было); оживлённый (от 20 сообщений в минуту) — IRC_ACTIVE_GAPS обычных
 * промежутков между сообщениями, но не меньше IRC_ACTIVE_MIN_MS: у drakeoffc
 * (4 в секунду) это 6 с вместо прежних 30. */
CP.Irc.prototype._pace = function (now) {
  var r = this.recv;
  var from = 0;
  while (from < r.length && r[from] < now - 60000) from++;
  if (from) r.splice(0, from);
  if (r.length < 20) return IRC_QUIET_MS;
  return Math.max(IRC_ACTIVE_MIN_MS, Math.min(IRC_QUIET_MS, IRC_ACTIVE_GAPS * 60000 / r.length));
};

CP.Irc.prototype._watch = function () {
  var ws = this.ws;
  var now = Date.now();
  // Попытка подключиться «зависла» (сети нет) — бросаем и пробуем заново.
  if (ws && ws.readyState === 0 && now - this.connectAt > 15000) return this._drop();
  if (!ws || ws.readyState !== 1) return;
  var pace = this._pace(now);
  var pongWait = pace < IRC_QUIET_MS ? IRC_PONG_ACTIVE_MS : IRC_PONG_MS;
  if (this.pingSent && now - this.pingSent > pongWait) {
    // Спросили — не ответили: соединение зависло, хоть браузер и не знает.
    return this._stalled();
  }
  if (!this.pingSent && now - this.lastRx > pace) {
    this.pingSent = now;
    try { ws.send("PING :cp"); } catch (e) { /* закрытие придёт само */ }
  }
};

/* Соединение зависло. Новое — СРАЗУ, без паузы переподключения: в живом чате
 * каждая секунда видна на экране. Старое не бросаем ещё IRC_ZOMBIE_MS: если
 * оно отвиснет, дошлёт накопленное (повторы отсекаются по номеру сообщения),
 * а если зависла вся сеть — новое всё равно не откроется раньше неё. */
CP.Irc.prototype._stalled = function () {
  var old = this.ws;
  this.ws = null;
  this.pingSent = 0;
  if (old) {
    old.onclose = null;
    setTimeout(function () {
      old.onmessage = null;
      try { old.close(); } catch (e) { /* уже */ }
    }, IRC_ZOMBIE_MS);
  }
  this.onState("stalled");       // не «disconnected»: чат уже стоит — заставка сразу
  clearTimeout(this.retryTimer);
  this.retryTimer = 0;
  this.connect();
};

CP.Irc.prototype.close = function () {
  this.closed = true;
  clearInterval(this.timer);
  if (this.ws) try { this.ws.close(); } catch (e) { /* нет */ }
};

/* ==== src/overlay/01_kick.js ==== */
/* Канал Kick (15.11): соединение с чатом Kick и «переводчик» его событий в вид
 * сообщений чата Twitch — таких же, как отдаёт 00_irc.js. Остальной чат
 * (отрисовка, пейнты, эффекты, задержка, схлопывание, фильтры, команды !chat,
 * история, добор после обрыва) работает с ними как с сообщениями Twitch. Своё у
 * Kick — только в полях, которых у Twitch нет: значки (tags["kick-badges"],
 * tags["kick-badges2"]) и номера смайликов Kick в tags.emotes (адрес картинки
 * выбирает 20_message.js по площадке канала).
 *
 * 🔴Сокет чата Kick пускает только страницы kick.com (проверено 15.11: со
 * страницы chat.eblo.id — отказ 403). Поэтому соединение с Kick держит наш
 * сервер — одно на канал — и пересылает события сюда (/chat/internal/kick/events,
 * chatoverlay.py, _kick_relay_run): {"op":"joined"} — вошли в чат канала,
 * {"op":"lost"} — связь сервера с Kick прервалась (он переподключается сам),
 * {"op":"ping"} — пульс (~25 с), {"op":"ev","e":событие,"d":данные} — событие.
 * История — тоже через сервер (/kick/history): Kick отдаёт её только своему сайту.
 */
CP.Kick = (function () {
  var EMOTE_RE = /\[emote:(\d{1,20}):([^\]\s]{1,100})\]/g;
  var SILENCE = 70000;            // мс без пульса (сервер шлёт ~раз в 25 с) — соединение мёртвое
  var n = 0;

  function ts(t) { var v = Date.parse(t || ""); return isFinite(v) ? v : Date.now(); }
  function low(name) { return String(name || "").toLowerCase(); }
  function meta(v) {
    if (v && typeof v === "object") return v;
    try { return JSON.parse(v || "{}") || {}; } catch (e) { return {}; }
  }

  /* Текст Kick: смайлики Kick в нём — «[emote:номер:имя]». Делаем как у
   * Twitch: в тексте — имя, место — в теге emotes (в кодпоинтах). Смайлик
   * вплотную к слову отделяем пробелом (как клиент: «a[emote…]b» — три куска). */
  function parseText(content) {
    var src = String(content || "").replace(/\s+/g, " ").trim();
    var out = "", spans = {}, last = 0, m;
    var len = function (s) { return CP.codepoints(s).length; };
    EMOTE_RE.lastIndex = 0;
    while ((m = EMOTE_RE.exec(src))) {
      out += src.slice(last, m.index);
      if (out && !/\s$/.test(out)) out += " ";
      var a = len(out);
      out += m[2];
      (spans[m[1]] = spans[m[1]] || []).push(a + "-" + (a + len(m[2]) - 1));
      last = m.index + m[0].length;
      if (last < src.length && !/^\s/.test(src.slice(last))) out += " ";
    }
    out += src.slice(last);
    return { text: out, emotes: Object.keys(spans).map(function (id) { return id + ":" + spans[id].join(","); }).join("/") };
  }

  /* Роли — ещё и в виде бейджей Twitch (tags.badges): по ним чат узнаёт
   * стримера и модераторов (команды !chat). Рисуются значки Kick (kick-badges). */
  function roleTags(badges) {
    var out = [];
    (badges || []).forEach(function (b) {
      if (!b || !b.type) return;
      if (b.type === "broadcaster" || b.type === "moderator" || b.type === "vip") out.push(b.type + "/1");
      else if (b.type === "subscriber") out.push("subscriber/" + (+b.count || 1));
    });
    return out.join(",");
  }

  /* ChatMessageEvent и строка истории → PRIVMSG. */
  function chatMessage(d, ch) {
    var s = (d && d.sender) || {}, id = s.identity || {};
    var lg = low(s.username || s.slug);
    if (!lg || !d.id) return null;
    var p = parseText(d.content);
    var tags = {
      id: String(d.id), "user-id": String(s.id || ""), "display-name": String(s.username || lg),
      color: /^#[0-9a-f]{6}$/i.test(id.color || "") ? id.color : "",
      badges: roleTags(id.badges), "room-id": ch ? String(ch.id) : "", "tmi-sent-ts": String(ts(d.created_at)),
      "kick-badges": Array.isArray(id.badges) ? id.badges : [],
      "kick-badges2": Array.isArray(id.badges_v2) ? id.badges_v2 : [],
    };
    if (p.emotes) tags.emotes = p.emotes;
    if (d.type === "reply") {
      var md = meta(d.metadata), os = md.original_sender || {}, om = md.original_message || {};
      if (os.username) {
        tags["reply-parent-display-name"] = String(os.username);
        tags["reply-parent-user-login"] = low(os.username);
        tags["reply-parent-msg-body"] = parseText(om.content).text;
      }
    }
    return { command: "PRIVMSG", prefix: lg + "!" + lg, params: ["#" + (ch ? ch.login : ""), p.text], tags: tags };
  }

  /* Событие (подписка, подарок, хост, Kicks) → USERNOTICE, как у Twitch.
   * text — своё сообщение к событию (со смайликами Kick). */
  function notice(msgId, who, uid, extra, text, ch) {
    var p = parseText(text);
    var tags = { "msg-id": msgId, login: low(who), "display-name": String(who || ""), "user-id": uid ? String(uid) : "",
                 id: "kick-" + msgId + "-" + Date.now() + "-" + (n++), "room-id": ch ? String(ch.id) : "",
                 "tmi-sent-ts": String(Date.now()), badges: "", color: "" };
    Object.keys(extra || {}).forEach(function (k) { tags[k] = String(extra[k]); });
    if (p.emotes) tags.emotes = p.emotes;
    return { command: "USERNOTICE", prefix: "", params: ["#" + (ch ? ch.login : ""), p.text], tags: tags };
  }

  /* Событие Kick → сообщение в виде Twitch (или null — не показываем). Имена
   * событий — как в KickChatServer::onAppEvent клиента. */
  function convert(event, d, ch) {
    d = d || {};
    switch (event) {
      case "ChatMessageEvent":
        return chatMessage(d, ch);
      case "MessageDeletedEvent": {
        var mid = d.message && d.message.id;
        return mid ? { command: "CLEARMSG", prefix: "", params: [], tags: { "target-msg-id": String(mid) } } : null;
      }
      case "UserBannedEvent": {
        var u = d.user || {};
        return u.id ? { command: "CLEARCHAT", prefix: "", params: ["#", low(u.username)], tags: { "target-user-id": String(u.id) } } : null;
      }
      case "ChatroomClearEvent":
        return { command: "CLEARCHAT", prefix: "", params: [], tags: {} };
      case "SubscriptionEvent": {
        var mo = Math.max(1, +d.months || 1), who = String(d.username || "");
        return notice(mo > 1 ? "resub" : "sub", who, "", {
          "msg-param-cumulative-months": mo,
          "system-msg": who + (mo > 1 ? " subscribed for " + mo + " months!" : " subscribed!") }, d.custom_message, ch);
      }
      case "GiftedSubscriptionsEvent": {
        var to = (d.gifted_usernames || []).map(String).filter(Boolean), g = String(d.gifter_username || "");
        if (!to.length) return null;
        if (to.length === 1) {
          return notice("subgift", g, "", { "msg-param-recipient-display-name": to[0], "msg-param-recipient-user-name": low(to[0]),
                                           "system-msg": (g || "Anonymous") + " gifted a sub to " + to[0] + "!" }, "", ch);
        }
        return notice("submysterygift", g, "", { "msg-param-mass-gift-count": to.length,
          "system-msg": (g || "Anonymous") + " is gifting " + to.length + " subs to " + ((ch && ch.display_name) || "the") + "'s community!" }, "", ch);
      }
      case "StreamHostEvent": {
        var h = String(d.host_username || ""), nv = Math.max(0, +d.number_viewers || 0);
        if (!h) return null;
        return notice("raid", h, "", { "msg-param-displayName": h, "msg-param-login": low(h), "msg-param-viewerCount": nv,
                                       "system-msg": h + " is hosting with " + nv + " viewers!" }, "", ch);
      }
      case "KicksGifted": {
        var snd = d.sender || {}, gift = d.gift || {}, amt = Math.max(0, +gift.amount || 0), nm = String(snd.username || "");
        if (!nm || !amt) return null;
        return notice("kicks", nm, snd.id, { "msg-param-kicks": amt, "msg-param-gift": String(gift.name || ""),
          "system-msg": nm + " sent " + amt + " Kicks" + (gift.name ? " (" + gift.name + ")" : "") + "!" }, d.message, ch);
      }
    }
    return null;
  }

  /* История канала (до ~25 последних) → сообщения по порядку, старые первыми.
   * null — не вышло. */
  function history(ch) {
    if (!ch || !ch.channel_id) return Promise.resolve(null);
    return CP.fetchJSON(CP.OWN + "/kick/history/" + encodeURIComponent(ch.channel_id), { timeout: 8000 }).then(function (d) {
      if (!d || !Array.isArray(d.messages)) return null;
      return d.messages.slice().sort(function (a, b) { return ts(a && a.created_at) - ts(b && b.created_at); })
        .map(function (x) { return chatMessage(x, ch); }).filter(Boolean);
    });
  }

  /* Соединение с пересылкой чата Kick на нашем сервере — с тем же поведением
   * для 90_main.js, что у CP.Irc: connect(), close(), reconnectNow(), lastRx;
   * onState — "connected" / "joined" (вошли в чат канала) / "stalled" /
   * "disconnected". Правила те же (владелец): переподключение через ровные
   * 5–10 с, при возврате сети — сразу; пульса нет — соединение новое сразу. */
  function Conn(ch, onMessage, onState) {
    this.ch = ch;
    this.onMessage = onMessage;
    this.onState = onState || function () {};
    this.ws = null;
    this.lastRx = 0;
    this.closed = false;
    this.retryTimer = 0;
    this.timer = setInterval(this._watch.bind(this), 1000);
    var self = this;
    CP.onlineHooks.push(function () { self.reconnectNow(); });
  }
  Conn.prototype.connect = function () {
    if (this.closed || (this.ws && this.ws.readyState <= 1)) return;
    var self = this, ws, opened = false;
    // Через дверь для сокетов (CP.ownWs): по адресу страницы не открылся — следующая попытка через запасной.
    var url = CP.ownWs("/chat/internal/kick/events?room=" + encodeURIComponent(this.ch.chatroom_id) +
                       "&channel=" + encodeURIComponent(this.ch.channel_id));
    var door = CP.wsDoorOf(url);
    this.door = door;
    try { ws = new WebSocket(url); } catch (e) { this._retry(CP.wsDoorFailed(door)); return; }
    this.ws = ws;
    this.connectAt = Date.now();
    ws.onopen = function () {
      opened = true;
      self.lastRx = Date.now();
      self.onState("connected");
    };
    ws.onmessage = function (ev) {
      if (self.ws !== ws) return;
      self.lastRx = Date.now();
      var j;
      try { j = JSON.parse(ev.data); } catch (e) { return; }
      if (!j || typeof j !== "object") return;
      if (j.op === "joined") { self.onState("joined"); return; }
      // Сервер потерял связь с Kick и переподключается сам: для чата это
      // обрыв (заставка после паузы, потом добор пропущенного).
      if (j.op === "lost") { self.onState("disconnected"); return; }
      if (j.op !== "ev") return;
      var data = j.d;
      if (typeof data === "string") { try { data = JSON.parse(data); } catch (e) { return; } }
      var m = null;
      try { m = convert(String(j.e || ""), data, self.ch); } catch (e) { if (window.console) console.error("chat: событие Kick", e); }
      if (m) {
        try { self.onMessage(m); } catch (e2) { if (window.console) console.error("chat: сообщение", e2); }
      }
    };
    ws.onclose = function () {
      var fast = !opened && CP.wsDoorFailed(door);
      if (self.ws !== ws) return;
      self.ws = null;
      // Первая дверь не открылась, а запасная на ходу — это не обрыв чата: пробуем её сразу, заставку не трогаем.
      if (!fast) self.onState("disconnected");
      self._retry(fast);
    };
    ws.onerror = function () { /* закрытие придёт следом */ };
  };
  Conn.prototype._retry = function (fast) {
    if (this.closed || this.retryTimer) return;
    var self = this;
    this.retryTimer = setTimeout(function () {
      self.retryTimer = 0;
      self.connect();
    }, fast ? CP.WS_FAST_MS : CP.backoff());
  };
  Conn.prototype._watch = function () {
    var ws = this.ws, now = Date.now();
    if (!ws) return;
    // Попытка подключиться «зависла» (сети нет) — бросаем и пробуем заново.
    var stuck = ws.readyState === 0 && now - this.connectAt > 15000;
    // Пульса нет — соединение зависло (браузер о нём не знает): новое сразу.
    var silent = ws.readyState === 1 && now - this.lastRx > SILENCE;
    if (!stuck && !silent) return;
    var fast = stuck && CP.wsDoorFailed(this.door);
    ws.onclose = null;
    ws.onmessage = null;
    try { ws.close(); } catch (e) { /* уже */ }
    this.ws = null;
    if (silent) {
      this.onState("stalled");
      clearTimeout(this.retryTimer);
      this.retryTimer = 0;
      this.connect();
    } else {
      this.onState("disconnected");
      this._retry(fast);
    }
  };
  /* Сеть вернулась — не ждём паузу (живое соединение не трогаем). */
  Conn.prototype.reconnectNow = function () {
    if (this.closed || (this.ws && this.ws.readyState <= 1)) return;
    clearTimeout(this.retryTimer);
    this.retryTimer = 0;
    this.connect();
  };
  Conn.prototype.close = function () {
    this.closed = true;
    clearInterval(this.timer);
    if (this.ws) { try { this.ws.close(); } catch (e) { /* нет */ } }
  };

  return { Conn: Conn, convert: convert, history: history, parseText: parseText };
})();

/* ==== src/overlay/01_youtube.js ==== */
/* Канал YouTube (18.11.2026): соединение с чатом трансляции и «переводчик» его
 * сообщений в вид сообщений чата Twitch — таких же, как отдаёт 00_irc.js
 * (устроено как Kick, 01_kick.js). Своё у YouTube — только в полях, которых у
 * Twitch нет: значки (tags["yt-badges"]) и номера своих смайликов канала в
 * tags.emotes (адрес картинки — CP.YouTube.emote, выбирает 20_message.js).
 *
 * 🔴Чат трансляции YouTube отдаёт только своим страницам, а из России соединения
 * с YouTube рвутся. Поэтому чат читает наш второй сервер (ytreader.py), основной
 * пересылает его сюда (/chat/internal/youtube/events?t=<цель>, chatoverlay.py):
 * {"op":"info","d":{…}} — данные канала и state: live / offline (эфира нет —
 * тихо ждём начала, это не обрыв), {"op":"joined"}, {"op":"lost"} — связь с
 * YouTube прервалась, {"op":"ping"}, {"op":"msgs","d":[…]} — сообщения.
 * Цель (channel в настройках — «yt:<цель>»): номер трансляции (11 знаков),
 * «@имя» или номер канала «UC…»; для канала сервер сам находит каждый новый эфир.
 * История — тоже через сервер (/youtube/history): последние до 100 сообщений.
 */
CP.YouTube = (function () {
  var SILENCE = 70000;            // мс без пульса (сервер шлёт ~раз в 20 с) — соединение мёртвое
  var n = 0;
  // Свои смайлики канала: адрес картинки → короткий номер для tags.emotes (там «:», «/», «,» — разделители).
  var emoByUrl = Object.create(null), emoById = Object.create(null), emoN = 0;
  // Цвет ника, как на самом YouTube: владелец — жёлтый, модератор — синий, спонсор — зелёный.
  var ROLE_COLOR = { owner: "#FFD600", mod: "#5E84F1", member: "#2BA640" };

  function emoId(url, name) {
    var id = emoByUrl[url];
    if (!id) {
      id = "y" + (++emoN);
      emoByUrl[url] = id;
      emoById[id] = { url: url, name: name };
    }
    return id;
  }
  function emote(id) { return emoById[id] || null; }

  function nameOf(a) { return String((a && a.n) || "").replace(/^@/, ""); }
  function loginOf(a) { return nameOf(a).toLowerCase().replace(/\s+/g, "_"); }

  /* Сообщение YouTube ([["t", текст] | ["e", подпись, адрес]]) → текст и tags.emotes, как у Twitch: смайлик в
   * тексте — своей подписью, место — в теге emotes (в кодпоинтах); вплотную к слову — через пробел (как Kick). */
  function parseRuns(runs) {
    var out = "", spans = {}, sep = false;
    var len = function (s) { return CP.codepoints(s).length; };
    (Array.isArray(runs) ? runs : []).forEach(function (r) {
      if (!Array.isArray(r)) return;
      if (r[0] === "t") {
        var s = String(r[1] || "").replace(/\s+/g, " ");
        if (sep && s && !/^\s/.test(s)) out += " ";
        out += s;
        sep = false;
      } else if (r[0] === "e" && CP.safeImg(r[2])) {
        var name = String(r[1] || "").trim() || ":emoji:";
        if (out && !/\s$/.test(out)) out += " ";
        var id = emoId(r[2], name), a = len(out);
        out += name;
        (spans[id] = spans[id] || []).push(a + "-" + (a + len(name) - 1));
        sep = true;
      }
    });
    out = out.replace(/\s+$/, "");
    var lead = out.length - out.replace(/^\s+/, "").length;
    if (lead) {                       // позиции считались с начальными пробелами — сдвигаем вместе с текстом
      out = out.slice(lead);
      Object.keys(spans).forEach(function (id) {
        spans[id] = spans[id].map(function (p) { var ab = p.split("-"); return (ab[0] - lead) + "-" + (ab[1] - lead); });
      });
    }
    return { text: out, emotes: Object.keys(spans).map(function (id) { return id + ":" + spans[id].join(","); }).join("/") };
  }

  /* Роли — ещё и в виде бейджей Twitch (tags.badges): по ним чат узнаёт стримера и модераторов (команды !chat). */
  function roleTags(b) {
    var out = [];
    (b || []).forEach(function (x) {
      if (!Array.isArray(x)) return;
      if (x[0] === "owner") out.push("broadcaster/1");
      else if (x[0] === "mod") out.push("moderator/1");
      else if (x[0] === "member") out.push("subscriber/1");
    });
    return out.join(",");
  }
  function roleColor(b) {
    var c = "";
    ["member", "mod", "owner"].forEach(function (r) {
      (b || []).forEach(function (x) { if (Array.isArray(x) && x[0] === r) c = ROLE_COLOR[r]; });
    });
    return c;
  }
  function baseTags(x, ch) {
    var a = x.a || {}, b = Array.isArray(a.b) ? a.b : [];
    return {
      id: String(x.id), "user-id": String(a.id || ""), "display-name": nameOf(a), login: loginOf(a),
      color: roleColor(b), badges: roleTags(b), "yt-badges": b,
      "room-id": ch ? String(ch.id || "") : "", "tmi-sent-ts": String(+x.ts || Date.now()),
    };
  }

  /* Событие (Super Chat, спонсорство, подарок) → USERNOTICE, как у Twitch. */
  function notice(msgId, x, extra, runs, ch) {
    var tags = baseTags(x, ch), p = parseRuns(runs);
    tags["msg-id"] = msgId;
    Object.keys(extra || {}).forEach(function (k) { tags[k] = String(extra[k]); });
    if (p.emotes) tags.emotes = p.emotes;
    return { command: "USERNOTICE", prefix: "", params: ["#" + (ch ? ch.login : ""), p.text], tags: tags };
  }

  /* Сообщение в нашем компактном виде (ytreader.py) → сообщение в виде Twitch или null. */
  function convert(x, ch) {
    if (!x || typeof x !== "object" || !x.id) return null;
    switch (x.k) {
      case "chat": {
        var lg = loginOf(x.a);
        if (!lg) return null;
        var p = parseRuns(x.r), tags = baseTags(x, ch);
        if (!p.text) return null;
        if (p.emotes) tags.emotes = p.emotes;
        return { command: "PRIVMSG", prefix: lg + "!" + lg, params: ["#" + (ch ? ch.login : ""), p.text], tags: tags };
      }
      case "paid": case "sticker": {
        var amt = String(x.amt || "");
        return notice("ytsuper", x, {
          "msg-param-amount": amt, "msg-param-sticker": x.k === "sticker" ? "1" : "",
          "msg-param-color": /^#[0-9A-F]{6}$/i.test(x.hc || x.bc || "") ? (x.hc || x.bc) : "",
          "system-msg": nameOf(x.a) + " sent a Super " + (x.k === "sticker" ? "Sticker" : "Chat") + (amt ? " " + amt : "") + "!" },
          x.k === "paid" ? x.r : null, ch);
      }
      case "member": {
        // «Спонсор уже 6 месяцев» / «Member for 6 months» — продление; иначе — новый спонсор.
        var mo = parseInt((String(x.hdr || "").match(/\d+/) || ["0"])[0], 10) || 0;
        return notice(mo > 0 ? "resub" : "sub", x, mo > 0 ? {
          "msg-param-cumulative-months": mo, "msg-param-yt": "1",
          "system-msg": nameOf(x.a) + " has been a member for " + mo + " months!" } : {
          "msg-param-yt": "1", "system-msg": nameOf(x.a) + " became a member!" }, x.r, ch);
      }
      case "gift": {
        var cnt = Math.max(1, +x.n || 1);
        return notice("submysterygift", x, { "msg-param-mass-gift-count": cnt, "msg-param-yt": "1",
          "system-msg": nameOf(x.a) + " gifted " + cnt + " membership" + (cnt > 1 ? "s" : "") + "!" }, null, ch);
      }
      case "del":
        return x.tgt ? { command: "CLEARMSG", prefix: "", params: [], tags: { "target-msg-id": String(x.tgt) } } : null;
      case "ban":
        return x.uid ? { command: "CLEARCHAT", prefix: "", params: ["#", ""], tags: { "target-user-id": String(x.uid) } } : null;
    }
    return null;
  }

  function listOf(items, ch) {
    var out = [];
    (Array.isArray(items) ? items : []).forEach(function (x) {
      var m = null;
      try { m = convert(x, ch); } catch (e) { if (window.console) console.error("chat: сообщение YouTube", e); }
      if (m) out.push(m);
    });
    return out;
  }

  /* История трансляции (до ~100 последних) → сообщения по порядку, старые первыми. null — не вышло. */
  function history(ch) {
    if (!ch || !ch.login) return Promise.resolve(null);
    return CP.fetchJSON(CP.OWN + "/youtube/history/" + encodeURIComponent(ch.login), { timeout: 9000 }).then(function (d) {
      if (!d || !Array.isArray(d.items)) return null;
      return listOf(d.items.slice().sort(function (a, b) { return (+a.ts || 0) - (+b.ts || 0); }), ch);
    });
  }

  /* Соединение с пересылкой чата YouTube на нашем сервере — с тем же поведением для 90_main.js, что у CP.Irc и
   * CP.Kick.Conn: connect(), close(), reconnectNow(), lastRx; onState — "connected" / "joined" / "stalled" /
   * "disconnected". Эфира нет (info.state "offline") — это «в чате», просто тихо: на стриме не заставка. */
  function Conn(ch, onMessage, onState) {
    this.ch = ch;
    this.onMessage = onMessage;
    this.onState = onState || function () {};
    this.ws = null;
    this.lastRx = 0;
    this.closed = false;
    this.retryTimer = 0;
    this.inChat = false;
    this.timer = setInterval(this._watch.bind(this), 1000);
    var self = this;
    CP.onlineHooks.push(function () { self.reconnectNow(); });
  }
  Conn.prototype.connect = function () {
    if (this.closed || (this.ws && this.ws.readyState <= 1)) return;
    var self = this, ws, opened = false;
    // Через дверь для сокетов (CP.ownWs): по адресу страницы не открылся — следующая попытка через запасной.
    var url = CP.ownWs("/chat/internal/youtube/events?t=" + encodeURIComponent(this.ch.login));
    var door = CP.wsDoorOf(url);
    this.door = door;
    try { ws = new WebSocket(url); } catch (e) { this._retry(CP.wsDoorFailed(door)); return; }
    this.ws = ws;
    this.inChat = false;
    this.connectAt = Date.now();
    var join = function () {
      if (self.inChat) return;
      self.inChat = true;
      self.onState("joined");
    };
    ws.onopen = function () {
      opened = true;
      self.lastRx = Date.now();
      self.onState("connected");
    };
    ws.onmessage = function (ev) {
      if (self.ws !== ws) return;
      self.lastRx = Date.now();
      var j;
      try { j = JSON.parse(ev.data); } catch (e) { return; }
      if (!j || typeof j !== "object") return;
      if (j.op === "joined") { join(); return; }
      if (j.op === "info") {
        var d = j.d || {};
        if (d.state === "offline" || d.state === "live") join();   // эфира нет — тихо ждём начала, это не обрыв
        if (d.video) self.ch.video = d.video;
        return;
      }
      if (j.op === "lost") {
        if (self.inChat) { self.inChat = false; self.onState("disconnected"); }
        return;
      }
      if (j.op !== "msgs") return;
      if (!self.inChat) join();
      listOf(j.d, self.ch).forEach(function (m) {
        try { self.onMessage(m); } catch (e2) { if (window.console) console.error("chat: сообщение", e2); }
      });
    };
    ws.onclose = function () {
      var fast = !opened && CP.wsDoorFailed(door);
      if (self.ws !== ws) return;
      self.ws = null;
      self.inChat = false;
      if (!fast) self.onState("disconnected");
      self._retry(fast);
    };
    ws.onerror = function () { /* закрытие придёт следом */ };
  };
  Conn.prototype._retry = function (fast) {
    if (this.closed || this.retryTimer) return;
    var self = this;
    this.retryTimer = setTimeout(function () {
      self.retryTimer = 0;
      self.connect();
    }, fast ? CP.WS_FAST_MS : CP.backoff());
  };
  Conn.prototype._watch = function () {
    var ws = this.ws, now = Date.now();
    if (!ws) return;
    var stuck = ws.readyState === 0 && now - this.connectAt > 15000;
    var silent = ws.readyState === 1 && now - this.lastRx > SILENCE;
    if (!stuck && !silent) return;
    var fast = stuck && CP.wsDoorFailed(this.door);
    ws.onclose = null;
    ws.onmessage = null;
    try { ws.close(); } catch (e) { /* уже */ }
    this.ws = null;
    this.inChat = false;
    if (silent) {
      this.onState("stalled");
      clearTimeout(this.retryTimer);
      this.retryTimer = 0;
      this.connect();
    } else {
      this.onState("disconnected");
      this._retry(fast);
    }
  };
  Conn.prototype.reconnectNow = function () {
    if (this.closed || (this.ws && this.ws.readyState <= 1)) return;
    clearTimeout(this.retryTimer);
    this.retryTimer = 0;
    this.connect();
  };
  Conn.prototype.close = function () {
    this.closed = true;
    clearInterval(this.timer);
    if (this.ws) { try { this.ws.close(); } catch (e) { /* нет */ } }
  };

  return { Conn: Conn, convert: convert, history: history, parseRuns: parseRuns, emote: emote };
})();

/* ==== src/overlay/02_twreserve.js ==== */
/* Резервная связь с чатом Twitch через наш сервер (25.11.2026) — только каналы, чей владелец с PLUS
 * (метка reserve в данных канала, сервер: chatoverlay.py, h_twr_events).
 *
 * Зачем: в ноябре 2026 у стримеров из России связь OBS с чатом Twitch то подвисает, то рвётся, и чат раз за разом
 * уходил на заставку переподключения. Наш сервер держит связь с Twitch ровно (замер 25.11).
 *
 * Как: чат по-прежнему читает Twitch сам (CP.Irc), а рядом держит спокойный сокет к нашему серверу — тот сидит в
 * чате канала и помнит последние ~3 минуты. Прямая связь подвела (обрыв или подвисание) — сразу «go»: сервер
 * досылает пропущенное после нашего последнего сообщения и дальше шлёт новое; для 90_main.js чат так и остаётся
 * «в канале» — заставки нет. Прямая связь вернулась и проработала BACK_MS без сбоев — «stop». Повторы (оба пути
 * разом, отвисшее соединение дослало накопленное) отсекает 40_features по номеру сообщения. Подвёл и наш сервер —
 * всё как раньше: заставка, переподключение, добор из истории.
 * Плашку о сбое ведёт 36_netnote.js: trouble() — прямая связь упала и чат идёт через нас, calm() — прямая
 * вернулась, recovered() — проработала BACK_MS, lost() — нет ни того, ни другого.
 *
 * Тот же вид для 90_main.js, что у CP.Irc: connect(), close(), reconnectNow(), lastRx; onState — "joined" /
 * "stalled" / "disconnected". */
CP.TwReserve = (function () {
  var START_WAIT = 6000;      // прямая связь не вошла в канал за столько после запуска — чат идёт через нас
  var BACK_MS = 20000;        // прямая связь без сбоев столько — резерв выключаем
  var SILENCE = 50000;        // от сервера ничего столько (пульс — раз в 20 с) — сокет мёртв
  var LATER_MS = 60000;       // сервер «не знаем» (Twitch или список PLUS не ответили) — спросить снова через минуту

  function Conn(login, onMessage, onState, settings) {
    this.login = login;
    this.onMessage = onMessage;
    this.onState = onState || function () {};
    this.S = settings || {};
    this.closed = false;
    this.lastRx = 0;
    this.out = false;           // что сказано 90_main: в канале или нет
    this.dIn = false;           // прямая связь в канале
    this.dSince = 0;            // с какого момента прямая в канале
    this.dLost = 0;             // когда прямая замолчала (0 — в порядке)
    this.dEver = false;         // прямая хоть раз входила в канал
    this.startAt = 0;
    this.rWs = null;            // сокет к нашему серверу
    this.rReady = false;        // сервер в чате канала
    this.rGo = false;           // просили сервер слать сообщения
    this.rOff = false;          // канал не PLUS — больше не пробуем
    this.rRetry = 0;
    this.rRx = 0;
    this.lastId = "";
    this.lastTs = 0;
    var self = this;
    this.direct = new CP.Irc(login, function (m) { self._msg(m); }, function (st) { self._dState(st); });
    this.timer = setInterval(this._watch.bind(this), 1000);
    CP.onlineHooks.push(function () { self.reconnectNow(); });
    // Страницу закрывают (OBS перезагрузил источник): прямая связь закроется первой — без этого чат успевал попросить
    // у сервера «go» и тот слал сообщения уходящей странице (стенд 25.11).
    window.addEventListener("pagehide", function () { self.hidden = true; });
    window.addEventListener("pageshow", function () { self.hidden = false; });   // вернули из кэша браузера
  }

  Conn.prototype.connect = function () {
    if (this.closed) return;
    this.startAt = Date.now();
    this.direct.connect();
    this._rConnect();
  };
  Conn.prototype.reconnectNow = function () {
    if (this.closed) return;
    // Прямую CP.Irc переподключает сам (свой обработчик возврата сети). Наш сокет — сразу, без паузы.
    if (!this.rWs && !this.rOff) {
      clearTimeout(this.rRetry);
      this.rRetry = 0;
      this._rConnect();
    }
  };
  Conn.prototype.close = function () {
    this.closed = true;
    clearInterval(this.timer);
    clearTimeout(this.rRetry);
    this.direct.close();
    if (this.rWs) try { this.rWs.close(); } catch (e) { /* уже */ }
    this.rWs = null;
  };

  /* Резерв нужен: настройка не выключена. */
  Conn.prototype._want = function () { return !this.rOff && this.S.reserve !== false; };

  Conn.prototype._msg = function (m) {
    if ((m.command === "PRIVMSG" || m.command === "USERNOTICE") && m.tags && m.tags.id) {
      this.lastId = m.tags.id;
      var ts = +m.tags["tmi-sent-ts"] || 0;
      if (ts > this.lastTs) this.lastTs = ts;
    }
    this.onMessage(m);
  };

  Conn.prototype._emit = function (state) {
    var inChat = state === "joined";
    if (inChat === this.out) return;
    this.out = inChat;
    if (!inChat) {
      // Момент обрыва для добора (90_main → noteLost): последнее, что слышали, — по любому из путей.
      this.lastRx = Math.max(this.direct.lastRx || 0, this.rRx || 0) || this.lastRx;
      CP.NetNote.lost();
    }
    this.onState(state);
  };

  /* Состояние прямой связи. */
  Conn.prototype._dState = function (st) {
    if (this.closed || this.hidden) return;
    var now = Date.now();
    if (st === "joined") {
      this.dIn = true;
      this.dEver = true;
      this.dSince = now;
      this.dLost = 0;
      CP.NetNote.calm();
      this._emit("joined");
      return;
    }
    if (st !== "stalled" && st !== "disconnected") return;
    var was = this.dIn;
    this.dIn = false;
    if (!this.dLost) this.dLost = this.direct.lastRx || now;
    if (!this._takeover() && (was || this.out)) this._emit(st);
  };

  /* Прямая связь не в канале — переключиться на наш сервер, если он готов. true — чат идёт через нас. */
  Conn.prototype._takeover = function () {
    if (this.closed || this.hidden || !this._want() || !this.rReady || !this.rWs || this.rWs.readyState !== 1) return false;
    if (!this.rGo) {
      this.rGo = true;
      var ago = this.dLost ? Math.max(0, (Date.now() - this.dLost) / 1000) : 0;
      this._rSend({ op: "go", id: this.lastId, ts: this.lastTs, ago: Math.round(ago * 10) / 10 });
    }
    this._emit("joined");
    CP.NetNote.trouble();
    return true;
  };

  Conn.prototype._stop = function () {
    if (!this.rGo) return;
    this.rGo = false;
    this._rSend({ op: "stop" });
  };

  Conn.prototype._watch = function () {
    if (this.closed) return;
    var now = Date.now();
    this.lastRx = Math.max(this.direct.lastRx || 0, this.rGo ? this.rRx : 0);
    // Настройку резерва выключили на лету (короткая ссылка) — отпустить сервер; прямая сама.
    if (!this._want()) {
      if (this.rGo) {
        this._stop();
        if (!this.dIn) this._emit("disconnected");
      }
      if (this.rWs) this._rClose();
      return;
    }
    if (!this.rWs && !this.rRetry && !this.rOff) this._rConnect();   // резерв включили на лету
    // Прямая не в канале: после обрыва — или на запуске дольше START_WAIT — пробуем через нас.
    if (!this.dIn && !this.rGo && (this.dLost || (!this.dEver && this.startAt && now - this.startAt > START_WAIT))) {
      this._takeover();
    }
    // Прямая вернулась и держится — резерв больше не нужен.
    if (this.rGo && this.dIn && now - this.dSince > BACK_MS) {
      this._stop();
      CP.NetNote.recovered();
    }
    // «Я жив» серверу раз в 30 с: страницу, которая ушла, а сокет остался, сервер отпустит сам (TWR_CLIENT_QUIET).
    if (this.rWs && this.rWs.readyState === 1 && now - (this.rSent || 0) > 30000) this._rSend({ op: "k" });
    // Наш сокет молчит дольше пульса — мёртв: новый.
    var ws = this.rWs;
    if (ws && ((ws.readyState === 1 && now - this.rRx > SILENCE) || (ws.readyState === 0 && now - this.rAt > 15000))) {
      ws.onclose = null;
      ws.onmessage = null;
      try { ws.close(); } catch (e) { /* уже */ }
      this.rWs = null;
      this._rDown();
      this._rRetryLater(ws.readyState === 0 && CP.wsDoorFailed(this.rDoor));
    }
  };

  /* ---- сокет к нашему серверу ---- */
  Conn.prototype._rSend = function (obj) {
    var ws = this.rWs;
    if (ws && ws.readyState === 1) try { ws.send(JSON.stringify(obj)); this.rSent = Date.now(); } catch (e) { /* закрытие придёт само */ }
  };

  Conn.prototype._rConnect = function () {
    if (this.closed || !this._want() || (this.rWs && this.rWs.readyState <= 1)) return;
    var self = this, ws, opened = false;
    // Через дверь для сокетов (CP.ownWs): по адресу страницы не открылся — следующая попытка через запасной.
    var url = CP.ownWs("/chat/internal/twitch/events?c=" + encodeURIComponent(this.login));
    var door = CP.wsDoorOf(url);
    this.rDoor = door;
    try { ws = new WebSocket(url); } catch (e) { this._rRetryLater(CP.wsDoorFailed(door)); return; }
    this.rWs = ws;
    this.rAt = Date.now();
    ws.onopen = function () { opened = true; self.rRx = Date.now(); };
    ws.onmessage = function (ev) {
      if (self.rWs !== ws) return;
      self.rRx = Date.now();
      var j;
      try { j = JSON.parse(ev.data); } catch (e) { return; }
      if (!j || typeof j !== "object") return;
      if (j.op === "l") {
        if (!self.rGo || !Array.isArray(j.d)) return;
        j.d.forEach(function (line) {
          if (typeof line !== "string") return;
          try { self._msg(CP.parseIrc(line)); } catch (e2) { if (window.console) console.error("chat: сообщение", e2); }
        });
      } else if (j.op === "ready") {
        self.rReady = true;
        // Прямая уже лежит — сразу через нас (сокет переподключился или сервер снова вошёл в канал). ⚠️На запуске —
        // только после START_WAIT: сервер, уже сидящий в канале (второй чат того же канала), отвечает «готов»
        // раньше, чем прямая связь успевает войти, — без этого чат 20 с шёл через нас без всякого сбоя (стенд 25.11).
        if (!self.dIn) {
          self.rGo = false;               // у нового сокета сервер «go» не помнит — спросить заново, с добором
          if (self.dLost || (!self.dEver && Date.now() - self.startAt > START_WAIT)) self._takeover();
        }
      } else if (j.op === "n") {
        // Подсказка сервера: в канале была строка a мс назад (не моложе 1,5 с — до нас она уже должна была дойти).
        // Прямая связь молчит дольше — подвисла: сменить её сразу, не дожидаясь, пока она заметит это сама по тишине
        // (в свежем чате — через 30–40 с). Часы не сравниваются — только длительности.
        var dws = self.direct.ws, a = +j.a || 0;
        if (self.dIn && !self.rGo && a >= 1500 && dws && dws.readyState === 1 &&
            Date.now() - (self.direct.lastRx || 0) > a + 1500) {
          self.direct._stalled();
        }
      } else if (j.op === "lost") {
        // У сервера оборвалась связь с Twitch (переподключается сам). Чат шёл через него — теперь ни так, ни так.
        self.rReady = false;
        if (self.rGo && !self.dIn) self._emit("disconnected");
      } else if (j.op === "no") {
        self.rOff = true;                 // канал не PLUS: до перезагрузки чата не спрашиваем
        self._rClose();
      } else if (j.op === "later") {
        self._rClose();
        self._rRetryLater(false, LATER_MS);
      }
    };
    ws.onclose = function () {
      var fast = !opened && CP.wsDoorFailed(door);
      if (self.rWs !== ws) return;
      self.rWs = null;
      self._rDown();
      self._rRetryLater(fast);
    };
    ws.onerror = function () { /* закрытие придёт следом */ };
  };

  Conn.prototype._rClose = function () {
    var ws = this.rWs;
    this.rWs = null;
    if (ws) {
      ws.onclose = null;
      ws.onmessage = null;
      try { ws.close(); } catch (e) { /* уже */ }
    }
    this._rDown();
  };

  /* Сокет к нам пропал: если чат шёл через него и прямой нет — теперь заставка (как раньше). */
  Conn.prototype._rDown = function () {
    var was = this.rGo;
    this.rReady = false;
    this.rGo = false;
    if (was && !this.dIn) this._emit("disconnected");
  };

  Conn.prototype._rRetryLater = function (fast, ms) {
    if (this.closed || this.rOff || this.rRetry) return;
    var self = this;
    this.rRetry = setTimeout(function () {
      self.rRetry = 0;
      self._rConnect();
    }, ms || (fast ? CP.WS_FAST_MS : CP.backoff()));
  };

  return { Conn: Conn, START_WAIT: START_WAIT, BACK_MS: BACK_MS };
})();

/* ==== src/overlay/05_filters.js ==== */
/* Фильтры слов: скрыть сообщение, закрыть звёздочками, заменить.
 *
 * Движок перенесён из cyan-chat (utils.js: compileFilters/applyFilters,
 * GPL-3.0) почти без изменений. Разница одна: у исходника маска и замена
 * применялись ко всему тексту ДО разбора эмоутов — позиции эмоутов Twitch
 * уезжали. Здесь «скрыть» проверяется по всему сообщению, а маска/замена —
 * только по кускам обычного текста (applyFilters(..., textOnly=true)).
 *
 * Правило: {pattern, type: "wildcard"|"regex", action: "hide"|"mask"|"replace",
 *           replacement, match_case}. В wildcard: * — любые символы слова,
 * ? — один символ, запятая разделяет варианты, \ — буквальный символ.
 */
(function () {
  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

  function splitTerms(pattern) {
    return pattern.split(/(?<!\\),/).map(function (t) { return t.trim(); })
      .filter(function (t) { return t.length > 0; });
  }

  function wildcardTerm(term, capture) {
    var re = "", n = 0, esc = false;
    Array.from(term).forEach(function (ch) {
      if (esc) { re += escapeRe(ch); esc = false; }
      else if (ch === "\\") esc = true;
      else if (ch === "*") { if (capture) { re += "(\\S*)"; n++; } else re += "(?:\\S*)"; }
      else if (ch === "?") re += "\\S";
      else re += escapeRe(ch);
    });
    return { source: re, count: n };
  }

  CP.compileFilters = function (list) {
    if (!Array.isArray(list)) return [];
    var out = [];
    list.slice(0, 100).forEach(function (f) {
      if (!f || typeof f.pattern !== "string" || !f.pattern.trim()) return;
      var type = f.type === "regex" ? "regex" : "wildcard";
      var action = ["hide", "mask", "replace"].indexOf(f.action) >= 0 ? f.action : "hide";
      var repl = typeof f.replacement === "string" ? f.replacement : "";
      var terms = splitTerms(f.pattern);
      if (!terms.length) return;
      // «u» — только для шаблонов: в регулярках от пользователя он меняет
      // смысл и ломает выражения, которые работали в cyan-chat.
      // match_case — имя из конфигуратора, caseSensitive — из cyan-chat.
      var flags = (f.match_case || f.caseSensitive ? "" : "i") + (action !== "hide" ? "g" : "") +
                  (type === "wildcard" ? "u" : "");
      try {
        if (type === "regex") {
          out.push({ action: action, repl: repl,
                     re: new RegExp(terms.map(function (t) { return "(?:" + t + ")"; }).join("|"), flags) });
        } else if (action === "replace") {
          out.push({ action: action, repl: repl, list: terms.map(function (t) {
            var c = wildcardTerm(t, true);
            return { re: new RegExp("(?<!\\S)(?:" + c.source + ")(?!\\S)", flags), count: c.count };
          }) });
        } else {
          var src = terms.map(function (t) { return "(?:" + wildcardTerm(t, false).source + ")"; }).join("|");
          out.push({ action: action, repl: repl, re: new RegExp("(?<!\\S)(?:" + src + ")(?!\\S)", flags) });
        }
      } catch (e) { /* кривое правило пропускаем, чат не падает */ }
    });
    return out;
  };

  function wildcardReplace(repl, count, args) {
    var caps = args.slice(1, 1 + count), res = "", esc = false, i = 0;
    Array.from(repl).forEach(function (ch) {
      if (esc) { res += ch; esc = false; }
      else if (ch === "\\") esc = true;
      else if (ch === "*") res += i < caps.length ? caps[i++] : "*";
      else res += ch;
    });
    return res;
  }

  CP.applyFilters = function (text, compiled, textOnly) {
    var cur = text;
    for (var k = 0; k < compiled.length; k++) {
      var f = compiled[k];
      if (f.action === "hide") {
        if (!textOnly) { f.re.lastIndex = 0; if (f.re.test(cur)) return { hidden: true, message: cur }; }
      } else if (f.action === "mask") {
        cur = cur.replace(f.re, function (m) { return "*".repeat(Array.from(m).length); });
      } else if (f.list) {
        f.list.forEach(function (e) {
          cur = cur.replace(e.re, function () { return wildcardReplace(f.repl, e.count, Array.from(arguments)); });
        });
      } else {
        cur = cur.replace(f.re, function () { return f.repl; });
      }
    }
    return { hidden: false, message: cur };
  };
})();

/* ==== src/overlay/10_data.js ==== */
/* Источники данных: наш API, смайлики 7TV/BTTV/FFZ (с живыми обновлениями),
 * бейджи, пейнты 7TV и PLUS.
 *
 * ⚠️Про нагрузку. Исходник на КАЖДОГО нового зрителя слал 4–6 запросов (FFZ,
 * FFZ:AP, 7TV REST + GQL, местоимения) и повторял их каждые 5 минут. Здесь:
 *  • общие списки (бейджи FFZ/BTTV/Chatterino/FFZ:AP, PLUS) — один раз при
 *    запуске; изменения PLUS приходят сами по нашему соединению;
 *  • 7TV по зрителю — один запрос за сессию, очередью по 3 с кэшем; изменения
 *    приходят событиями 7TV (EventAPI), повторных «проверок» нет;
 *  • описания пейнтов/бейджей 7TV — пачками с нашего сервера (он держит весь
 *    каталог 7TV — 6 МБ — у себя и отдаёт только нужное).
 */
CP.Data = (function () {
  var D = {
    // Площадка канала (15.11): "twitch" или "kick". У Kick номера зрителей и
    // канала — свои (не Twitch): 7TV спрашиваем с platform KICK, сторонние
    // бейджи (их списки — по номерам Twitch) не показываем, PLUS — по
    // привязанным аккаунтам Kick (/chat/internal/plus/kick).
    platform: "twitch",
    // канал: {id, login, display_name, avatar, badges, cheermotes}; у Kick ещё
    // channel_id, chatroom_id, sub_badges, а id — номер пользователя Kick.
    ch: null,
    globalBadges: {},
    layers: { stvCh: new Map(), bttvCh: new Map(), ffzCh: new Map(),
              stvGl: new Map(), bttvGl: new Map(), ffzGl: new Map() },
    emotes: new Map(),            // имя → эмоут (слои сведены по приоритету)
    ffzMods: new Map(),           // имя модификатора FFZ → эмоут-модификатор
    ffzPaid: new Set(),           // логины, которым FFZ разрешает платные эффекты
    ffzRoom: {},                  // бейджи модератора/VIP канала в FFZ
    personal: new CP.LRU(2000),   // twitch id → Map личных эмоутов 7TV (все его наборы сведены)
    globalEmotes: new Map(),      // только глобальные (для сообщений общего чата от партнёров)
    rooms: new Map(),             // id канала-партнёра общего чата → Map его смайликов | null (грузится)
    badges3p: new Map(),          // twitch id → {источник: [бейджи]} (bttv, chatterino, ffz, ffzap, homies1..3)
    ffzRoomBadges: {},            // бейджи FFZ этого канала: id бейджа → [twitch id]
    stvUsers: new CP.LRU(5000),   // twitch id → {paint, badge} | null (нет 7TV)
    stvPaints: new Map(),         // id → описание пейнта 7TV
    stvBadges: new Map(),         // id → {title, url1, url2, url4}
    plusUsers: new Map(),         // twitch id → {login, badge, paint, paint_v}
    plusPaints: new Map(),        // номер → {v, spec}
    plusBadge: null,
    plusBadgeSet: {}, // значки перед ником по месяцам подписки: номер → {title, urls}
    plusVersion: "",
    listeners: [],                // кто перерисовывает при изменениях
  };

  var S = null;                   // настройки

  function changed(kind) {
    D.listeners.forEach(function (fn) { try { fn(kind); } catch (e) { /* мимо */ } });
  }

  /* Размер картинки под размер показа: 1x до 32 px, 2x до 64, дальше 4x.
   * Исходник брал всегда максимальный — в 16 раз больше пикселей на кадр. */
  D.scaleFor = function (px) {
    var d = px * (window.devicePixelRatio || 1);
    return d <= 32 ? 1 : d <= 64 ? 2 : 4;
  };

  /* --- эмоуты --- */
  var BTTV_ZW = { SoSnowy: 1, IceCold: 1, SantaHat: 1, TopHat: 1, ReinDeer: 1,
                  CandyCane: 1, cvMask: 1, cvHazmat: 1 };

  function stvEmote(e) {
    var data = e.data || {};
    var host = data.host || {};
    if (!host.url || !data.id && !e.id) return null;
    var base = (host.url.indexOf("//") === 0 ? "https:" : "") + host.url + "/";
    var files = (host.files || []).filter(function (f) { return f.format === "WEBP"; });
    var one = files.filter(function (f) { return f.name === "1x.webp"; })[0] || {};
    var has = function (n) { return files.some(function (f) { return f.name === n; }); };
    return {
      name: e.name || data.name, provider: "7tv", id: data.id || e.id,
      urls: { 1: base + "1x.webp", 2: base + (has("2x.webp") ? "2x.webp" : "1x.webp"),
              4: base + (has("4x.webp") ? "4x.webp" : has("3x.webp") ? "3x.webp" : "2x.webp") },
      stat: data.animated ? { 1: base + "1x_static.webp", 2: base + "2x_static.webp",
                              4: base + "4x_static.webp" } : null,
      animated: !!data.animated,
      zeroWidth: ((e.flags || 0) & 1) === 1 || ((data.flags || 0) & 256) === 256,
      w: one.width || 0, h: one.height || 0,
    };
  }

  function bttvEmote(e) {
    var u = "https://cdn.betterttv.net/emote/" + e.id + "/";
    return {
      name: e.code, provider: "bttv", id: e.id,
      urls: { 1: u + "1x.webp", 2: u + "2x.webp", 4: u + "3x.webp" },
      stat: e.animated ? { 1: u + "static/1x.webp", 2: u + "static/2x.webp", 4: u + "static/3x.webp" } : null,
      animated: !!e.animated, zeroWidth: !!BTTV_ZW[e.code],
      w: e.width || 0, h: e.height || 0,
    };
  }

  function ffzEmote(e) {
    var urls = e.urls || {};
    var an = e.animated || null;
    var pick = function (src) {
      var one = src["1"] || src[1];
      if (!one) return null;
      return { 1: one, 2: src["2"] || one, 4: src["4"] || src["2"] || one };
    };
    var st = pick(urls);
    var anim = an ? pick(an) : null;
    if (!st && !anim) return null;
    return {
      name: e.name, provider: "ffz", id: e.id,
      urls: anim || st, stat: anim ? st : null, animated: !!anim,
      zeroWidth: false, modifier: !!e.modifier, modifier_flags: e.modifier_flags || 0,
      w: e.width || 0, h: e.height || 0,
    };
  }

  function rebuild() {
    // Приоритет — как parseEmote клиента: канал раньше глобальных; внутри
    // FFZ > BTTV > 7TV (позже записанный перекрывает). ⚠️Раньше было наоборот
    // (7TV > BTTV > FFZ): при одинаковом имени показывался не тот смайлик, что
    // в Chatterino+.
    var g = new Map();
    ["stvGl", "bttvGl", "ffzGl"].forEach(function (k) {
      D.layers[k].forEach(function (e, name) { g.set(name, e); });
    });
    var m = new Map(g);
    ["stvCh", "bttvCh", "ffzCh"].forEach(function (k) {
      D.layers[k].forEach(function (e, name) { m.set(name, e); });
    });
    D.globalEmotes = g;
    D.emotes = m;
    changed("emotes");
  }

  /* Сбой загрузки набора (сеть, «слишком много запросов», сбой сервиса) —
   * отмечаем и потом дозагружаем (retryMissing), иначе чат до перезапуска
   * OBS остался бы без смайликов этого сервиса. */
  D.missing = {};
  function got(key, d) {
    if (d === null) { D.missing[key] = 1; return false; }
    delete D.missing[key];
    return true;
  }

  function setLayer(k, list) {
    var mp = new Map();
    list.forEach(function (e) {
      if (!e || !e.name) return;
      if (e.provider === "ffz" && e.modifier) { D.ffzMods.set(e.name, e); return; }
      mp.set(e.name, e);
    });
    D.layers[k] = mp;
  }

  /* --- 7TV --- */
  var stvSetId = "", stvOwner = "";
  var stvOrigins = [];            // наборы, из которых набор канала берёт смайлики (как в cyan-chat)

  // 7TV — напрямую, при сбое через наше зеркало (common/15_stv.js). Канал
  // Kick — users/kick/<номер пользователя Kick> (так же у клиента).
  function load7tv() {
    var gl = CP.Stv.api("emote-sets/global", "emote-sets/global", { hedge: true }).then(function (d) {
      if (got("stvGl", d)) setLayer("stvGl", (d.emotes || []).map(stvEmote));
    });
    var up = "users/" + D.platform + "/" + D.ch.id;
    var ch = CP.Stv.api(up, up, { missingOk: true, hedge: true }).then(function (d) {
      if (!got("stvCh", d)) return;
      stvSetId = (d.emote_set && d.emote_set.id) || "";
      stvOwner = (d.user && d.user.id) || "";
      stvOrigins = ((d.emote_set && d.emote_set.origins) || []).map(function (o) { return o && o.id; }).filter(Boolean);
      setLayer("stvCh", ((d.emote_set && d.emote_set.emotes) || []).map(stvEmote));
    });
    return Promise.all([gl, ch]);
  }

  /* 7TV EventAPI: смена набора эмоутов, косметика и выдачи. Выдачи приходят
   * только для зрителей, чей клиент 7TV отметил присутствие в канале —
   * остальных добираем запросом по зрителю (lookup7tv). */
  var stvSock = null, stvSockAt = 0;
  function stvEvents() {
    if (!D.ch || stvSock) return;
    stvSockAt = Date.now();
    // Адрес — функцией: при переходе на зеркало переподключение идёт уже к
    // нашей пересылке (тот же протокол, подписки делает сервер).
    stvSock = new CP.LiveSocket({
      url: function () { return CP.Stv.eventsUrl(D.ch.id, D.platform); },
      // Сервер 7TV шлёт сердцебиение (~раз в 25 с): три пропуска — мёртвое.
      silence: 90000,
      onmessage: function (ev, ws) {
        var m;
        try { m = JSON.parse(ev.data); } catch (e) { return; }
        var sub = function (type, cond) {
          ws.send(JSON.stringify({ op: 35, d: { type: type, condition: cond } }));
        };
        if (m.op === 1) {          // hello — подписки заново на каждом подключении
          var cond = { ctx: "channel", platform: D.platform === "twitch" ? "TWITCH" : D.platform.toUpperCase(), id: D.ch.id };
          // emote_set.* по каналу — как клиент: так приходят содержимое и
          // правки ЛИЧНЫХ наборов зрителей, присутствующих в канале.
          ["cosmetic.create", "entitlement.create", "entitlement.delete", "emote_set.*"].forEach(function (t) { sub(t, cond); });
          if (stvSetId) sub("emote_set.update", { object_id: stvSetId });
          stvOrigins.forEach(function (id) { sub("emote_set.update", { object_id: id }); });
          if (stvOwner) sub("user.update", { object_id: stvOwner });
        } else if (m.op === 0 && m.d) {
          on7tv(m.d.type, m.d.body || {});
        } else if (m.op === 4 || m.op === 7) {  // reconnect / end of stream
          stvSock.reconnect();
        }
      },
    });
    // Сторож: напрямую 7TV ни разу не ответил за 25 с или молчит дольше 100 с
    // (пульс у него ~раз в 30 с) — живые обновления не держатся, на зеркало.
    setInterval(function () {
      if (CP.Stv.mode() !== "direct" || !stvSock) return;
      var now = Date.now(), last = Math.max(stvSock.last || 0, stvSockAt);
      if ((!stvSock.last && now - stvSockAt > 25000) || now - last > 100000) CP.Stv.fail("events");
    }, 10000);
  }

  // Переход напрямую ↔ зеркало: живые обновления — к новому адресу; что не
  // догрузилось (смайлики канала/глобальные) — сразу заново, не ждать круга.
  CP.Stv.on(function () {
    if (stvSock) { stvSockAt = Date.now(); stvSock.reconnect(); }
    if (D.ch && (D.missing.stvCh || D.missing.stvGl)) load7tv().then(rebuild);
  });
  // Картинка для проверки «ожил ли 7TV» — маленький глобальный смайлик.
  CP.Stv.setSample(function () {
    var e = null;
    D.layers.stvGl.forEach(function (x) { if (!e) e = x; });
    return e ? e.urls[1] : null;
  });

  /* Правки набора 7TV (канала или личного) — как клиент (eventapi/Client.cpp).
   *  • 7TV кладёт правки одной транзакции в ОДНО событие, и переименование
   *    (тот же id, другое имя), и подмена (то же имя, другой смайлик) приходят
   *    парой «убрали + добавили». ⚠️Раньше пар не было, а вставки шли ДО
   *    снятий: снятие по id/имени сносило только что вставленную запись —
   *    переименованный или подменённый смайлик пропадал совсем.
   *  • Порядок: снятия и правки, потом вставки.
   *  • `data: null` — смайлик удалён в самом 7TV: добавлять нечего.
   *  • Правка может прийти неполной (только новое имя) — картинка прежняя.
   * Меняет mp на месте. Возвращает новые под своими именами смайлики (для
   * показа) и reload — правку из события не собрать, набор надо перечитать. */
  function applySetChanges(mp, body) {
    var res = { added: [], reload: false };
    function list(arr, k) {
      return (arr || []).filter(function (x) { return x && x.key === "emotes" && x[k]; })
                        .map(function (x) { return x[k]; });
    }
    var pushed = list(body.pushed, "value"), pulled = list(body.pulled, "old_value"), used = [];
    function full(v) { return v.data && v.data.host && (v.data.host.files || []).length > 0; }
    // Снять запись: по имени (если это тот же смайлик), иначе по id.
    function take(o) {
      var cur = o.name ? mp.get(o.name) : null;
      if (cur && (!o.id || cur.id === o.id)) { mp.delete(o.name); return cur; }
      var hit = null;
      if (o.id) mp.forEach(function (e, n) { if (!hit && e.id === o.id) { hit = e; mp.delete(n); } });
      return hit;
    }
    // Поставить запись; без картинок — прежняя картинка под новым именем.
    function put(v, prev) {
      var e = full(v) ? stvEmote(v) : null;
      if (!e && prev && v.name && (!v.id || v.id === prev.id)) e = Object.assign({}, prev, { name: v.name });
      if (!e) { if (v.data !== null) res.reload = true; return null; }
      mp.set(e.name, e);
      return e;
    }
    pulled.forEach(function (o) {
      // Пара: сначала по id (переименование), потом по имени (подмена).
      var i = -1;
      pushed.forEach(function (p, j) { if (i < 0 && !used[j] && p.id && p.id === o.id) i = j; });
      if (i < 0) pushed.forEach(function (p, j) { if (i < 0 && !used[j] && p.name && p.name === o.name) i = j; });
      var prev = take(o);
      if (i < 0) return;
      used[i] = true;
      var e = put(pushed[i], prev);
      if (e && e.id !== o.id) res.added.push(e);   // подмена: под именем теперь другой смайлик
    });
    (body.updated || []).forEach(function (u) {
      if (!u) return;
      if (u.key === "origins") { res.reload = true; return; }
      if (u.key !== "emotes") return;
      var o = u.old_value || {}, v = u.value || {};
      var nv = Object.assign({}, v, { id: v.id || o.id, name: v.name || o.name });
      var prev = take(o);
      var e = put(nv, prev && nv.id === prev.id ? prev : null);
      if (e && o.id && e.id !== o.id) res.added.push(e);
    });
    pushed.forEach(function (p, j) {
      if (used[j]) return;
      var e = put(p, null);
      if (e) res.added.push(e);
    });
    return res;
  }

  /* Перечитать набор канала целиком (смена набора, наборы-источники, правка,
   * которую из события не собрать). Пачка событий — одним запросом;
   * переподписка — только если набор или его источники и правда сменились. */
  var stvReloadT = 0;
  function reloadStv() {
    clearTimeout(stvReloadT);
    stvReloadT = setTimeout(function () {
      var was = stvSetId + "|" + stvOrigins.join(",");
      load7tv().then(function () {
        rebuild();
        if (stvSock && was !== stvSetId + "|" + stvOrigins.join(",")) stvSock.reconnect();
      });
    }, 1500);
  }

  // Новый смайлик канала объявляем, только если он и правда работает под
  // этим именем (одноимённый смайлик FFZ/BTTV канала важнее — как у клиента).
  function announce(list) {
    if (!D.onEmoteAdded) return;
    list.forEach(function (e) { if (D.emotes.get(e.name) === e) D.onEmoteAdded(e); });
  }

  function on7tv(type, body) {
    if (type === "emote_set.update" && body.id === stvSetId) {
      // Правки действуют с этой минуты; уже показанные строки не трогаем.
      var layer = new Map(D.layers.stvCh);
      var res = applySetChanges(layer, body);
      D.layers.stvCh = layer;
      rebuild();
      announce(res.added);
      if (res.reload) reloadStv();
    } else if (type === "emote_set.update" && stvOrigins.indexOf(body.id) >= 0) {
      reloadStv();                             // набор-источник: смайлики канала — из него
    } else if (type === "emote_set.update") {
      personalUpdate(body);
    } else if (type === "user.update") {
      // Стример сменил активный набор (или что-то в профиле) — перечитать.
      reloadStv();
    } else if (type === "cosmetic.create") {
      var o = body.object || {};
      if (o.kind === "PAINT" && o.data) D.stvPaints.set(o.data.id, normalizePaint(o.data));
      if (o.kind === "BADGE" && o.data) D.stvBadges.set(o.data.id, normalizeBadge(o.data));
      // ⚠️Строки, ждавшие это описание, — перерисовать. Раньше не звали: новый
      // пейнт/бейдж (его ещё нет в нашем каталоге) приходил событием, а ник так
      // и оставался без пейнта («пейнты слетают», 26.09).
      if ((o.kind === "PAINT" || o.kind === "BADGE") && o.data) changed("cosmetics");
    } else if (type === "entitlement.create" || type === "entitlement.delete") {
      var ob = body.object || {};
      var tid = twitchIdOf(ob.user);
      if (!tid) return;
      var cur = D.stvUsers.get(tid) || { paint: null, badge: null };
      var on = type === "entitlement.create";
      if (ob.kind === "PAINT") cur.paint = on ? ob.ref_id : (cur.paint === ob.ref_id ? null : cur.paint);
      if (ob.kind === "BADGE") cur.badge = on ? ob.ref_id : (cur.badge === ob.ref_id ? null : cur.badge);
      if (ob.kind === "EMOTE_SET" && on) assignSet(tid, ob.ref_id);
      D.stvUsers.set(tid, cur);
      needCosmetics([cur.paint, cur.badge]);
    }
  }

  // Номер зрителя на площадке канала (на Kick — его номер Kick, 15.11).
  function twitchIdOf(u) {
    var pf = D.platform === "twitch" ? "TWITCH" : D.platform.toUpperCase();
    var c = ((u && u.connections) || []).filter(function (x) { return x.platform === pf; })[0];
    return c ? String(c.id) : "";
  }

  /* Личные наборы 7TV. Как у клиента, у зрителя их может быть НЕСКОЛЬКО:
   * личный (флаг набора 4) и наборы событий 7TV — «коммерческие» (флаг 8,
   * например NNYS 2025). ⚠️Раньше брали только флаг 4 и только ОДИН набор.
   * Откуда узнаём, что набор выдан зрителю:
   *  • выдача из EventAPI (entitlement.create) — как клиент; приходит, когда
   *    клиент зрителя отметился в канале (Chatterino+ — при отправке);
   *  • наш пакетный запрос по зрителю (lookBatch) — как cyan-chat: роль
   *    подписчика 7TV + наборы зрителя. ⚠️Без него чат, запущенный ПОСЛЕ
   *    отметки зрителя, личных смайликов не видел вовсе (7TV не повторяет
   *    выдачу, пока зритель «присутствует» в канале).
   * Содержимое набора — одним запросом на набор, дальше его правки приходят
   * событиями emote_set.update. */
  var SET_PERSONAL = 4, SET_COMMERCIAL = 8;
  var SUB_ROLE = "01F37R3RFR0000K96678WEQT01";   // роль «Subscriber» 7TV (как в cyan-chat)
  var setCache = new CP.LRU(300);                // id набора → Map смайликов | null (не личный)
  var setLoading = {};
  var userSets = new CP.LRU(3000);               // twitch id → [id наборов]
  function usableSet(flags) { return (flags & (SET_PERSONAL | SET_COMMERCIAL)) !== 0; }

  function assignSet(tid, setId) {
    if (!tid || !setId) return;
    var list = userSets.get(tid) || [];
    if (list.indexOf(setId) < 0) userSets.set(tid, list.concat([setId]));
    if (setCache.has(setId)) { rebuildPersonal(tid); return; }
    if (setLoading[setId]) return;
    setLoading[setId] = true;
    // 404 — набор удалён: это «нет такого», а не «7TV лежит». Без пометки один
    // зритель с удалённым набором уводил весь чат на наше зеркало на час.
    CP.Stv.api("emote-sets/" + setId, "emote-sets/" + setId, { missingOk: true }).then(function (d) {
      delete setLoading[setId];
      if (!d) return;                           // сбой — попробуем при следующей выдаче
      if (d.flags != null && !usableSet(d.flags)) { setCache.set(setId, null); return; }
      var mp = new Map();
      (d.emotes || []).forEach(function (e) { var x = stvEmote(e); if (x) mp.set(x.name, x); });
      setCache.set(setId, mp);
      usersOf(setId).forEach(rebuildPersonal);
    });
  }

  function usersOf(setId) {
    var out = [];
    userSets.map.forEach(function (list, tid) { if (list.indexOf(setId) >= 0) out.push(tid); });
    return out;
  }

  // Сводный словарь зрителя из всех его наборов (первый набор важнее);
  // строки перерисовываются, только если словарь и правда изменился.
  var personalSig = new CP.LRU(3000);
  function rebuildPersonal(tid) {
    var merged = new Map(), sig = [];
    (userSets.get(tid) || []).forEach(function (sid) {
      var mp = setCache.get(sid);
      if (!mp) return;
      sig.push(sid + ":" + mp.size + ":" + (mp._v || 0));
      mp.forEach(function (e, name) { if (!merged.has(name)) merged.set(name, e); });
    });
    var key = sig.join(",");
    if (personalSig.get(tid) === key) return;
    personalSig.set(tid, key);
    if (merged.size) D.personal.set(tid, merged); else D.personal.delete(tid);
    changed("personal:" + tid);
  }

  // Правка личного набора (добавили, убрали, переименовали смайлик).
  function personalUpdate(body) {
    var mp = setCache.get(body.id);
    if (!mp) return;                            // набор нам не нужен или ещё грузится
    var res = applySetChanges(mp, body);
    mp._v = (mp._v || 0) + 1;
    if (res.reload) {
      // Правку не собрать — перечитать набор (assignSet загрузит его заново).
      setCache.delete(body.id);
      usersOf(body.id).forEach(function (tid) { assignSet(tid, body.id); });
      return;
    }
    usersOf(body.id).forEach(rebuildPersonal);
  }

  function normalizePaint(p) {
    return { id: p.id, function: p.function || (p.image_url ? "URL" : "LINEAR_GRADIENT"),
             angle: p.angle, shape: p.shape, repeat: p.repeat, image_url: p.image_url,
             stops: p.stops || [], shadows: p.shadows || [] };
  }
  function normalizeBadge(b) {
    var host = b.host || {};
    var base = host.url ? (host.url.indexOf("//") === 0 ? "https:" : "") + host.url + "/" : "";
    var has = function (n) { return (host.files || []).some(function (f) { return f.name === n; }); };
    var f = function (n, alt) { return base + (has(n) ? n : alt); };
    return { title: b.tooltip || b.name || "7TV",
             1: f("1x.webp", "1x.webp"), 2: f("2x.webp", "1x.webp"), 4: f("3x.webp", "2x.webp") };
  }

  /* Описания пейнтов/бейджей 7TV — пачкой с нашего сервера. */
  var cosmWant = new Set(), cosmTimer = 0;
  function needCosmetics(ids) {
    ids.forEach(function (id) {
      if (id && !D.stvPaints.has(id) && !D.stvBadges.has(id)) cosmWant.add(id);
    });
    if (!cosmWant.size || cosmTimer) return;
    cosmTimer = setTimeout(function () {
      cosmTimer = 0;
      var ids = Array.from(cosmWant).slice(0, 50);
      ids.forEach(function (i) { cosmWant.delete(i); });
      CP.fetchJSON(CP.OWN + "/7tv/cosmetics?" + ids.map(function (i) {
        return "id=" + encodeURIComponent(i);
      }).join("&")).then(function (d) {
        if (!d) return;
        Object.keys(d.paints || {}).forEach(function (k) { D.stvPaints.set(k, d.paints[k]); });
        Object.keys(d.badges || {}).forEach(function (k) { D.stvBadges.set(k, d.badges[k]); });
        changed("cosmetics");
        if (cosmWant.size) needCosmetics([]);
      });
    }, 250);
  }

  /* 7TV по зрителю: один раз за сессию, ПАЧКОЙ до 50 зрителей одним запросом
   * GraphQL и только нужные поля. Раньше (и у исходника) — отдельный запрос
   * на каждого нового зрителя с полным профилем и наборами смайликов: на
   * быстром чате это ~900 запросов в минуту из OBS. */
  var lookQueue = [], lookPending = new Set(), lookTimer = 0, lookBusy = false, lookFails = 0;
  D.lookup7tv = function (tid) {
    if (!tid || !/^\d{1,20}$/.test(tid) || D.stvUsers.has(tid) || lookPending.has(tid)) return;
    lookPending.add(tid);
    lookQueue.push(tid);
    // Первая пауза на сбор пачки — 0,6 с (16.11; было 1,5 с): пейнт и бейдж 7TV нового зрителя появляются
    // на секунду раньше. Запросов больше не станет: следующая пачка по-прежнему уходит не раньше чем
    // через 1,5 с после ответа на прошлую (lookBatch), а в тихом чате и так запрос на зрителя.
    schedule(lookQueue.length >= 50 ? 0 : 600);
  };
  function schedule(ms) {
    if (lookTimer || lookBusy || !lookQueue.length) return;
    lookTimer = setTimeout(function () { lookTimer = 0; lookBatch(); }, ms);
  }
  function lookBatch() {
    var ids = lookQueue.splice(0, 50);
    if (!ids.length) return;
    lookBusy = true;
    // Запрос тот же (userByConnection пачкой); не ответил 7TV — наше зеркало.
    CP.Stv.who(ids, D.platform).then(function (d) {
      lookBusy = false;
      var data = d && d.data;
      if (!data) {
        // Сбой или предел запросов: вернём в очередь и подождём подольше.
        lookFails++;
        if (lookFails <= 3) lookQueue = ids.concat(lookQueue);
        else ids.forEach(function (t) { lookPending.delete(t); });
        lookTimer = setTimeout(function () { lookTimer = 0; lookBatch(); }, 5000 * lookFails);
        return;
      }
      lookFails = 0;
      var want = [];
      ids.forEach(function (tid, i) {
        lookPending.delete(tid);
        var u = data["a" + i] || {};
        var st = u.style || {};
        // Личные наборы и наборы событий — только подписчику 7TV (как cyan-chat):
        // личный набор числится и у тех, чья подписка кончилась.
        if ((u.roles || []).indexOf(SUB_ROLE) >= 0) {
          (u.emote_sets || []).forEach(function (s) { if (s && usableSet(+s.flags || 0)) assignSet(tid, s.id); });
        }
        // Выдача из EventAPI свежее запроса — не затираем её.
        if (!D.stvUsers.has(tid)) D.stvUsers.set(tid, { paint: st.paint_id || null, badge: st.badge_id || null });
        if (st.paint_id || st.badge_id) { want.push(st.paint_id, st.badge_id); changed("user:" + tid); }
      });
      needCosmetics(want);
      schedule(lookQueue.length >= 50 ? 0 : 1500);
    });
  }

  /* --- BTTV --- */
  var bttvSock = null;
  // BTTV и FFZ каналов Kick не знают (15.11) — там только их глобальные
  // смайлики (так и у клиента).
  function loadBttv() {
    var gl = CP.fetchJSON("https://api.betterttv.net/3/cached/emotes/global").then(function (d) {
      if (got("bttvGl", d) && Array.isArray(d)) setLayer("bttvGl", d.map(bttvEmote));
    });
    if (D.platform !== "twitch") return gl;
    var ch = CP.fetchJSON("https://api.betterttv.net/3/cached/users/twitch/" + D.ch.id, { missingOk: true }).then(function (d) {
      if (got("bttvCh", d)) setLayer("bttvCh", (d.channelEmotes || []).concat(d.sharedEmotes || []).map(bttvEmote));
    });
    return Promise.all([gl, ch]);
  }
  function bttvEvents() {
    if (bttvSock || D.platform !== "twitch") return;
    bttvSock = new CP.LiveSocket({
      url: "wss://sockets.betterttv.net/ws",
      silence: 0,   // своего пульса у BTTV нет
      onopen: function (ws) {
        ws.send(JSON.stringify({ name: "join_channel", data: { name: "twitch:" + D.ch.id } }));
      },
      onmessage: function (ev) {
        var m;
        try { m = JSON.parse(ev.data); } catch (e) { return; }
        var d = m.data || {};
        var layer = new Map(D.layers.bttvCh), added = [];
        if (m.name === "emote_create" && d.emote) {
          var e = bttvEmote(d.emote); layer.set(e.name, e); added.push(e);
        } else if (m.name === "emote_update" && d.emote) {
          var base = null;
          layer.forEach(function (x, n) { if (x.id === d.emote.id) { base = x; layer.delete(n); } });
          if (base) { var c = Object.assign({}, base, { name: d.emote.code }); layer.set(c.name, c); }
        } else if (m.name === "emote_delete") {
          layer.forEach(function (x, n) { if (x.id === d.emoteId) layer.delete(n); });
        } else return;
        D.layers.bttvCh = layer;
        rebuild();
        announce(added);
      },
    });
  }

  /* --- FFZ --- */
  function loadFfz() {
    var gl = CP.fetchJSON("https://api.frankerfacez.com/v1/set/global").then(function (d) {
      if (!got("ffzGl", d)) return;
      var list = [];
      Object.keys(d.sets || {}).forEach(function (sid) {
        (d.sets[sid].emoticons || []).forEach(function (e) { list.push(ffzEmote(e)); });
      });
      setLayer("ffzGl", list);
      D.ffzPaid = new Set();
      // Платные эффекты FFZ — по логину Twitch: на Kick (15.11) — только подписчикам PLUS.
      if (D.platform !== "twitch") return;
      Object.keys(d.users || {}).forEach(function (sid) {
        (d.users[sid] || []).forEach(function (l) { D.ffzPaid.add(String(l).toLowerCase()); });
      });
    });
    if (D.platform !== "twitch") return gl;
    var ch = CP.fetchJSON("https://api.frankerfacez.com/v1/room/id/" + D.ch.id, { missingOk: true }).then(function (d) {
      if (!got("ffzCh", d)) return;
      var list = [];
      Object.keys(d.sets || {}).forEach(function (sid) {
        (d.sets[sid].emoticons || []).forEach(function (e) { list.push(ffzEmote(e)); });
      });
      setLayer("ffzCh", list);
      var room = d.room || {};
      D.ffzRoom = { mod: room.mod_urls || null, vip: room.vip_badge || null };
      D.ffzRoomBadges = room.user_badge_ids || {};
    });
    return Promise.all([gl, ch]);
  }

  /* --- общий чат (shared chat): смайлики канала-партнёра ---
   * Сообщение из другого канала сессии показываем с ЕГО смайликами канала
   * (7TV, BTTV, FFZ) и глобальными — как клиент (если тот канал у него
   * открыт) и cyan-chat. Грузим один раз при первом сообщении оттуда; пока
   * грузится — глобальные, потом строки этого канала перерисовываются. */
  D.roomEmotes = function (roomId) {
    if (!roomId || !/^\d{1,20}$/.test(roomId) || (D.ch && roomId === D.ch.id) || D.platform !== "twitch") return null;
    if (D.rooms.has(roomId)) return D.rooms.get(roomId);
    if (D.rooms.size >= 20) return null;        // сессия общего чата — до 6 каналов; с запасом
    D.rooms.set(roomId, null);
    var stv = [], bttv = [], ffz = [];
    Promise.all([
      CP.Stv.api("users/twitch/" + roomId, "users/twitch/" + roomId, { missingOk: true }).then(function (d) {
        stv = ((d && d.emote_set && d.emote_set.emotes) || []).map(stvEmote);
      }),
      CP.fetchJSON("https://api.betterttv.net/3/cached/users/twitch/" + roomId, { missingOk: true }).then(function (d) {
        bttv = ((d && d.channelEmotes) || []).concat((d && d.sharedEmotes) || []).map(bttvEmote);
      }),
      CP.fetchJSON("https://api.frankerfacez.com/v1/room/id/" + roomId, { missingOk: true }).then(function (d) {
        Object.keys((d && d.sets) || {}).forEach(function (sid) {
          (d.sets[sid].emoticons || []).forEach(function (e) {
            var x = ffzEmote(e);
            if (x && !x.modifier) ffz.push(x);
          });
        });
      }),
    ].map(function (p) { return p.catch(function () {}); })).then(function () {
      var m = new Map();
      // Тот же порядок, что у своего канала: FFZ > BTTV > 7TV.
      [stv, bttv, ffz].forEach(function (list) {
        list.forEach(function (e) { if (e && e.name) m.set(e.name, e); });
      });
      D.rooms.set(roomId, m);
      changed("room:" + roomId);
    });
    return null;
  };

  /* --- сторонние бейджи ---
   * Каждый источник грузится один раз — когда его включили (при запуске или
   * позже, правкой настроек: короткая ссылка, настройщик). Выключенный не
   * грузится вовсе: список Homies — 9,4 тыс. бейджей (≈0,5 МБ по сети).
   * ⚠️Раньше все источники грузились разом и бейджи вставали в порядке
   * ответов серверов — у одного и того же зрителя каждый раз по-разному.
   * Теперь каждый источник — в своей ячейке, порядок задаёт отрисовка. */
  function addBadge(tid, src, b) {
    tid = String(tid);
    var all = D.badges3p.get(tid);
    if (!all) D.badges3p.set(tid, all = {});
    (all[src] || (all[src] = [])).push(b);
  }
  // Формат Chatterino и Homies: {tooltip, image1..3, users[] | userId}.
  function chatterinoLike(src, d) {
    ((d && d.badges) || []).forEach(function (b) {
      if (!b || !b.image1) return;
      var x = { title: b.tooltip, 1: b.image1, 2: b.image2 || b.image1, 4: b.image3 || b.image2 || b.image1, src: src };
      if (b.userId) addBadge(b.userId, src, x);
      (b.users || []).forEach(function (u) { addBadge(u, src, x); });
    });
  }
  var ffzBadgeDefs = {};          // id бейджа FFZ → бейдж (нужны и для бейджей канала)
  var BADGE_SOURCES = {
    bttv: function () {
      return CP.fetchJSON("https://api.betterttv.net/3/cached/badges").then(function (d) {
        if (!d) return null;
        (Array.isArray(d) ? d : []).forEach(function (b) {
          if (!b.badge || !b.badge.svg) return;
          addBadge(b.providerId, "bttv", { title: b.badge.description, 1: b.badge.svg, 2: b.badge.svg, 4: b.badge.svg, src: "bttv" });
        });
        return true;
      });
    },
    chatterino: function () {
      return CP.fetchJSON("https://api.chatterino.com/badges").then(function (d) {
        if (!d) return null;
        chatterinoLike("chatterino", d);
        return true;
      });
    },
    ffz: function () {
      return CP.fetchJSON("https://api.frankerfacez.com/v1/badges/ids").then(function (d) {
        if (!d) return null;
        (d.badges || []).forEach(function (b) {
          if (!b || !b.urls) return;
          ffzBadgeDefs[b.id] = { id: b.id, title: b.title, color: b.color || null, src: "ffz",
                                 1: b.urls["1"], 2: b.urls["2"] || b.urls["1"], 4: b.urls["4"] || b.urls["2"] || b.urls["1"] };
        });
        Object.keys(d.users || {}).forEach(function (bid) {
          var x = ffzBadgeDefs[bid];
          if (x) (d.users[bid] || []).forEach(function (u) { addBadge(u, "ffz", x); });
        });
        return true;
      });
    },
    ffzap: function () {
      return CP.fetchJSON("https://api.ffzap.com/v1/supporters").then(function (d) {
        if (!d) return null;
        (Array.isArray(d) ? d : []).forEach(function (s) {
          var u = "https://api.ffzap.com/v1/user/badge/" + s.id + "/";
          addBadge(s.id, "ffzap", { title: "FFZ:AP Supporter", 1: u + "1", 2: u + "2", 4: u + "3",
                                    color: s.badge_is_colored ? null : (s.badge_color || null), src: "ffzap" });
        });
        return true;
      });
    },
    // Chatterino Homies — как их клиент (itzAlex/chatterino7, HomiesBadges.cpp):
    // три ячейки — свой загруженный бейдж и два официальных списка.
    homies1: function () {
      return CP.fetchJSON("https://chatterinohomies.com/api/badges/list", { timeout: 30000 }).then(function (d) {
        if (!d) return null;
        chatterinoLike("homies1", d);
        return true;
      });
    },
    homies2: function () {
      return CP.fetchJSON("https://itzalex.github.io/badges").then(function (d) {
        if (!d) return null;
        chatterinoLike("homies2", d);
        return true;
      });
    },
    homies3: function () {
      return CP.fetchJSON("https://itzalex.github.io/badges2").then(function (d) {
        if (!d) return null;
        chatterinoLike("homies3", d);
        return true;
      });
    },
  };
  var badgeJobs = {}, badgeTries = {};
  function wantedBadges() {
    // Списки BTTV, Chatterino, FFZ и Homies — по номерам Twitch: у зрителей
    // Kick (свои номера) по ним вышли бы чужие бейджи (15.11).
    if (!S || S.hide_badges || D.platform !== "twitch") return [];
    var w = [];
    if (S.third_party_badges) w.push("bttv");
    if (S.chatterino_badges) w.push("chatterino");
    if (S.ffz_badges) w.push("ffz", "ffzap");
    if (S.homies_badges) w.push("homies1", "homies2", "homies3");
    return w;
  }
  /* Догрузить включённые источники. Сбой (сеть, лимит) — ещё попытка через
   * 1–2 мин, до 5 раз: иначе бейджи пропали бы до перезапуска OBS. */
  D.ensureBadges = function () {
    return Promise.all(wantedBadges().map(function (k) {
      if (!badgeJobs[k]) {
        badgeJobs[k] = BADGE_SOURCES[k]().catch(function () { return null; }).then(function (ok) {
          if (ok) { changed("badges:" + k); return; }
          badgeTries[k] = (badgeTries[k] || 0) + 1;
          if (badgeTries[k] >= 5) return;
          setTimeout(function () { delete badgeJobs[k]; D.ensureBadges(); }, 60000 * (1 + Math.random()));
        });
      }
      return badgeJobs[k];
    }));
  };
  // Бейджи FFZ этого канала (room.user_badge_ids): того же бейджа из общего
  // списка у зрителя может уже быть — не дублируем.
  D.ffzChannelBadges = function (tid, have) {
    var out = [];
    Object.keys(D.ffzRoomBadges).forEach(function (bid) {
      var x = ffzBadgeDefs[bid];
      if (!x || (have || []).indexOf(x) >= 0) return;
      if ((D.ffzRoomBadges[bid] || []).some(function (u) { return String(u) === tid; })) out.push(x);
    });
    return out;
  };
  // Образец бейджа источника — для примеров в настройщике (у вымышленных
  // зрителей своих бейджей нет).
  var badgeSamples = {};
  D.sampleBadge = function (src) {
    if (!badgeJobs[src]) return null;
    if (badgeSamples[src]) return badgeSamples[src];
    D.badges3p.forEach(function (all) { if (!badgeSamples[src] && all[src] && all[src][0]) badgeSamples[src] = all[src][0]; });
    return badgeSamples[src] || null;
  };

  /* --- PLUS --- */
  function applyRoster(d) {
    if (!d || !Array.isArray(d.users)) return false;
    var users = new Map();
    d.users.forEach(function (u) { if (u.id) users.set(String(u.id), u); });
    D.plusUsers = users;
    Object.keys(d.paints || {}).forEach(function (k) { D.plusPaints.set(+k, d.paints[k]); });
    D.plusBadge = d.badges && d.badges.plus ? d.badges.plus : D.plusBadge;
    if (d.badges && d.badges.set) D.plusBadgeSet = d.badges.set;
    D.plusVersion = d.version || "";
    changed("plus");
    return true;
  }
  /* Правка одного человека: кадр «user» живых правок или запись «только изменений». user: null — больше не
   * подписчик (номера уже нет — убираем по логину). */
  function applyUser(m) {
    var id = m.user ? String(m.user.id) : "";
    D.plusUsers.forEach(function (u, k) { if (u.login === m.login) D.plusUsers.delete(k); });
    if (m.user && id) D.plusUsers.set(id, m.user);
    if (m.paint) D.plusPaints.set(m.paint.id, { v: m.paint.v, spec: m.paint.spec });
  }
  /* Свой значок ивента, загруженный владельцем после открытия страницы (19.11), — в нашем каталоге его нет:
   * переспросить каталог (не чаще раза в минуту). До ответа у человека стандартный значок, дальше — свой. */
  var setAskAt = 0;
  D.askBadgeSet = function () {
    var now = Date.now();
    if (now - setAskAt < 60000) return;
    setAskAt = now;
    CP.apiJSON("/plus/badges", { timeout: 15000 }).then(function (d) {
      if (d && d.badges && typeof d.badges === "object") D.plusBadgeSet = d.badges;
    });
  };
  var plusBusy = null;
  /* Список PLUS не пришёл (22.11.2026: старт или «перезагрузка» чата попали в волну «проверки браузера»
   * хостера) — повторяем сами: через 10, 20, 30 с, дальше раз в минуту, и сразу, как вернулась сеть.
   * Раньше повтора не было вовсе: до чьей-нибудь правки пейнта (или до следующего переподключения) в чате не
   * было ни одного пейнта и значка PLUS — «у одних работает, у других нет, потом само проходит». */
  var plusRetryT = 0, plusFails = 0;
  function plusFailed() {
    clearTimeout(plusRetryT);
    var wait = [10, 20, 30, 60][Math.min(plusFails, 3)] * 1000 * (0.8 + Math.random() * 0.4);
    plusFails++;
    plusRetryT = setTimeout(loadPlus, wait);
  }
  function plusOk() {
    plusFails = 0;
    clearTimeout(plusRetryT);
    plusRetryT = 0;
  }
  CP.onlineHooks.push(function () { if (plusFails) loadPlus(); });
  function loadPlus() {
    // Уже грузится (старт и «hello» нашего соединения совпали) — ждём тот же.
    if (plusBusy) return plusBusy;
    // YouTube (18.11): привязки аккаунта YouTube к PLUS нет — оформления PLUS у зрителей YouTube не бывает.
    if (D.platform === "youtube") return Promise.resolve(false);
    // Канал Kick (15.11): подписчики PLUS с привязанным аккаунтом Kick — по
    // номеру Kick, со своими пейнтами и каталогом значков. Список маленький —
    // всегда целиком.
    if (D.platform === "kick") {
      plusBusy = CP.fetchJSON(CP.OWN + "/plus/kick", { timeout: 15000 }).then(function (d) {
        plusBusy = null;
        if (!d || !d.users || typeof d.users !== "object") { plusFailed(); return false; }
        plusOk();
        var users = new Map();
        Object.keys(d.users).forEach(function (k) { if (/^\d{1,20}$/.test(k)) users.set(k, d.users[k]); });
        D.plusUsers = users;
        Object.keys(d.paints || {}).forEach(function (k) { D.plusPaints.set(+k, d.paints[k]); });
        D.plusBadge = d.badges && d.badges.plus ? d.badges.plus : D.plusBadge;
        if (d.badges && d.badges.set) D.plusBadgeSet = d.badges.set;
        D.plusVersion = d.version || "";
        changed("plus");
        return true;
      });
      return plusBusy;
    }
    // Список уже есть — просим только изменения с его версии (09.11): после переподключения это несколько записей
    // вместо всего списка; изменений сервер не помнит — сам отдаст весь список.
    var since = D.plusVersion;
    // Через двери (CP.apiJSON): адрес страницы в волну проверки хостера не ответил — через запасной.
    plusBusy = CP.apiJSON("/plus/roster" + (since ? "?since=" + encodeURIComponent(since) : ""),
                          { timeout: 15000 }).then(function (d) {
      plusBusy = null;
      if (d && Array.isArray(d.changes)) {
        // Ответ не про нашу версию (чужая прослойка по пути) — весь список заново.
        if (d.since !== since) { D.plusVersion = ""; return loadPlus(); }
        plusOk();
        d.changes.forEach(applyUser);
        D.plusVersion = d.version || D.plusVersion;
        if (d.changes.length) changed("plus");
        return true;
      }
      var ok = applyRoster(d);
      if (ok) plusOk(); else plusFailed();
      return ok;
    });
    return plusBusy;
  }

  /* Наше лёгкое соединение: правки PLUS + (для короткой ссылки) настройки.
   * Сервер шлёт ping каждые 20 с; 50 с тишины — соединение мёртвое. */
  var ourSock = null, kickPlusT = 0;
  D.onSettings = null;
  function ourEvents(configId) {
    if (ourSock) return;
    ourSock = new CP.LiveSocket({
      // Адрес — функцией: дверь для сокетов может смениться между попытками (CP.ownWs).
      url: function () {
        return CP.ownWs("/api/v1/plus/events" + (configId ? "?config=" + encodeURIComponent(configId) : ""));
      },
      silence: 50000,
      onmessage: function (ev) {
        var m;
        try { m = JSON.parse(ev.data); } catch (e) { return; }
        if (m.op === "hello") {
          // Сменился каталог значков (выкладка сервера) — весь список заново: каталог приходит в нём.
          var newSet = m.badges && D.plusBadgesSig && m.badges !== D.plusBadgesSig;
          if (m.badges) D.plusBadgesSig = m.badges;
          if (newSet) D.plusVersion = "";
          // После переподключения могли пропустить правки — сверяем версию.
          if (m.version && m.version !== D.plusVersion && S && (!S.hide_paints || S.plus_badges || S.effects)) loadPlus();
        } else if (m.op === "user") {
          // Канал Kick: правка приходит по логину Twitch, а нам нужен номер
          // Kick — перечитать маленький список Kick (пачка правок — один раз).
          if (D.platform === "youtube") return;
          if (D.platform === "kick") {
            clearTimeout(kickPlusT);
            kickPlusT = setTimeout(loadPlus, 2000 + Math.random() * 2000);
            return;
          }
          if (m.prev && m.prev !== D.plusVersion) { loadPlus(); return; }
          applyUser(m);
          D.plusVersion = m.version || D.plusVersion;
          changed("plus");
        } else if (m.op === "settings" && D.onSettings) {
          D.onSettings(m.settings);
        }
      },
    });
  }

  /* --- запуск --- */
  /* Чат открывается, когда пришли смайлики и бейджи, но не позже READY_CAP
   * после ответа о канале. 🔴30.09 (замеры на живом): ждали ВСЕХ — 7TV, BTTV,
   * FFZ, бейджи Twitch, PLUS, Chatterino, FFZ, Homies — и любой подвисший
   * сервис держал чат на заставке весь свой срок (FFZ 7–12 с, 7TV 8 с,
   * Homies до 30 с): 10–15 с вместо ~2. Опоздавшее досыпается само: строки,
   * показанные до полной загрузки (D.early), перерисовываются (20_message.js,
   * событие "late"). */
  var READY_CAP = 3000;
  D.early = false;
  D.init = function (settings, channelLogin, configId) {
    S = settings;
    // Канал Kick — «kick:имя» (15.11): данные канала с нашего сервера, бейджей
    // Twitch не нужно (у Kick свои значки — 20_message.js).
    var cc = CP.chan(channelLogin);
    D.platform = cc.platform;
    // Канал YouTube (18.11) — «yt:<цель>»: данные канала от нашего сервера (его читает второй сервер, ytreader.py).
    var chPath = { kick: "/kick/channel/", youtube: "/youtube/channel/" }[cc.platform] || "/twitch/channel/";
    var chP = CP.fetchJSON(CP.OWN + chPath + encodeURIComponent(cc.name), { timeout: 20000 }).then(function (ch) {
      if (ch && cc.platform === "youtube") {
        ch.id = ch.id || ch.login;                       // номер канала «UC…»; не знаем — цель (7TV просто не найдётся)
        ch.login = cc.name;
        ch.badges = {};
        ch.cheermotes = [];
      }
      if (ch && cc.platform === "kick") {
        if (!ch.chatroom_id || !ch.channel_id) return null;   // без чата канала подключаться не к чему
        ch.badges = {};
        ch.cheermotes = [];
      }
      return ch;
    });
    var glP = cc.platform !== "twitch" ? Promise.resolve() :
      CP.fetchJSON(CP.OWN + "/twitch/badges/global", { timeout: 15000 }).then(function (d) {
        if (d && d.badges) D.globalBadges = d.badges;
      });
    var plusP = (!S.hide_paints || S.plus_badges || S.effects) ? loadPlus() : Promise.resolve();
    ourEvents(configId);
    return chP.then(function (ch) {
      if (!ch || !ch.id) return false;
      D.ch = ch;
      if (D.onChannel) D.onChannel(ch);           // заставке — имя и аватарку, не ждём смайликов
      D.early = true;
      var released = false;
      var quiet = function () {};
      var safe = function (fn) {
        return function () { try { fn(); } catch (e) { if (window.console) console.error("chat: запуск", e); } };
      };
      // Пришло уже после открытия чата — дорисовать ранние строки. Одним
      // проходом на пачку (setTimeout): смайлики — текст и ник/бейджи
      // ("late"), только бейджи/PLUS — ник/бейджи ("late-info"). Последний
      // проход снимает D.early — после него строки больше не трогаем.
      var lateT = 0, lateText = false, lateLast = false;
      var late = function (text, last) {
        if (!released) return;
        if (text) lateText = true;
        if (last) lateLast = true;
        if (lateT) return;
        lateT = setTimeout(function () {
          lateT = 0;
          var tx = lateText;
          lateText = false;
          if (lateLast) D.early = false;
          if (tx) rebuild();
          changed(tx ? "late" : "late-info");
        }, 50);
      };
      // Живые обновления сервиса — как только пришёл его список, не дожидаясь остальных.
      var emoteJobs = [
        load7tv().catch(quiet).then(safe(stvEvents)),
        loadBttv().catch(quiet).then(safe(bttvEvents)),
        loadFfz().catch(quiet),
      ];
      var infoJobs = [glP, plusP, D.ensureBadges()].map(function (p) { return p.catch(quiet); });
      var jobs = emoteJobs.concat(infoJobs);
      emoteJobs.forEach(function (p) { p.then(function () { late(true); }); });
      infoJobs.forEach(function (p) { p.then(function () { late(false); }); });
      Promise.all(emoteJobs).then(function () { retryMissing(0); });
      Promise.all(jobs).then(function () {
        // Всё успело до открытия — ранних строк нет, снимаем сразу.
        if (!released) D.early = false;
        else late(false, true);
      });
      return new Promise(function (resolve) {
        var cap = setTimeout(release, READY_CAP);
        Promise.all(jobs).then(release);
        function release() {
          if (released) return;
          released = true;
          clearTimeout(cap);
          rebuild();
          resolve(true);
        }
      });
    });
  };

  /* Дозагрузка того, что не пришло при запуске: через 30–60 с, дальше реже
   * (до ~5 мин), до 10 попыток. Разброс — чтобы сотни OBS после сбоя
   * сервиса не пришли к нему в одну секунду. */
  function retryMissing(n) {
    var keys = Object.keys(D.missing);
    if (!keys.length || n >= 10) return;
    var wait = Math.min(300, 30 * Math.pow(1.5, n)) * (1 + Math.random());
    setTimeout(function () {
      var jobs = [], k = Object.keys(D.missing).join(" ");
      var hadSet = stvSetId;
      if (/stv/.test(k)) jobs.push(load7tv());
      if (/bttv/.test(k)) jobs.push(loadBttv());
      if (/ffz/.test(k)) jobs.push(loadFfz());
      Promise.all(jobs.map(function (p) { return p.catch(function () {}); })).then(function () {
        rebuild();
        // Набор канала 7TV узнали только сейчас — подписаться на его правки.
        if (!hadSet && stvSetId && stvSock) stvSock.reconnect();
        retryMissing(n + 1);
      });
    }, wait * 1000);
  }

  /* Команда !chat refresh: перечитать эмоуты. */
  D.refresh = function () {
    if (!D.ch) return Promise.resolve();
    return Promise.all([load7tv(), loadBttv(), loadFfz()]).then(rebuild);
  };

  D.needCosmetics = needCosmetics;
  // Для проверки из консоли (как CP.irc): подать событие 7TV/BTTV как с сервера.
  D.sockets = function () { return { stv: stvSock, bttv: bttvSock }; };
  return D;
})();

/* ==== src/overlay/20_message.js ==== */
/* Сборка строки чата из сообщения Twitch.
 *
 * ⚠️БЕЗОПАСНОСТЬ: никаких HTML-строк из пользовательских данных. Текст — только
 * textContent, адреса картинок — только с известных доменов. У исходника
 * текст зрителя мог попасть в разметку через подсчёт позиций эмоутов.
 * ⚠️ПОЗИЦИИ эмоутов и гифок — в кодпоинтах (эмодзи = один кодпоинт, но два
 * символа JS). Исходник путал это, и после «—», «…» и эмодзи эмоуты пропадали.
 */
CP.Msg = (function () {
  var D = CP.Data;
  var S = null;
  var sizeRow = CP.SIZES[1];
  var BOTS = { streamelements: 1, streamlabs: 1, nightbot: 1, moobot: 1, fossabot: 1 };
  var PRIORITY = ["predictions", "admin", "global_mod", "staff", "twitchbot",
                  "broadcaster", "lead_moderator", "moderator", "vip"];
  var URL_RE = /^(?:https?:\/\/)?(?:[a-z0-9¡-￿-]+\.)+[a-z¡-￿]{2,}(?:[/?#]\S*)?$/i;
  /* Хвост «против повтора» (владелец 26.09). Twitch не пускает одинаковое
   * сообщение дважды за 30 с, и клиенты дописывают в конец невидимое:
   * Chatterino (с 2.5.4), 7TV (с 3.1.10), DankChat, Supibot — «пробел + U+034F»,
   * их прежние версии — «пробел + U+E0000» (бывает в истории); DankChat на
   * третьем повторе ставит два пробела и т.д. Без среза второй смайлик
   * подряд не был «сообщением из одних смайликов» (невидимка — отдельное
   * «слово» текста) и не становился крупным, а ×N не схлопывал повторы.
   * Режем ТОЛЬКО с конца: там его ставят все, и позиции смайликов Twitch
   * (тег emotes) не сдвигаются. ⚠️U+E0001–U+E007F не трогаем — это части
   * флагов Англии/Шотландии/Уэльса (флаг и кончается на U+E007F); U+2800
   * («пустой брайль») — видимая пустота ASCII-арта, тоже не трогаем. */
  var DUPE_TAIL_RE = /(?:\s|͏|​|⁠|᠎|󠀀)+$/;
  function dupeTail(text) { return String(text || "").replace(DUPE_TAIL_RE, ""); }
  var EMOJI_RE = /(\p{Regional_Indicator}\p{Regional_Indicator}|[#*0-9]️?⃣|\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier})?(?:‍\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier})?)*)/gu;
  var filters = [];
  var blocked = new Set(), allowed = new Set();

  /* Ник, двоеточие и бейджи строки собираются по настройкам на момент
   * сообщения. Сменили то, от чего они зависят (конфигуратор, короткая ссылка
   * на лету), — пересобираем их и в уже стоящих строках. 🔴Стенд 27.09:
   * двоеточие теперь в самом нике, и после перехода в «Сообщения в центре»
   * у старых строк пропадал ник целиком (правило «без двоеточия» прятало его). */
  var lookSig = null, lookVer = 0;
  function lookSignature() {
    return JSON.stringify([S.center, S.sms, S.hide_colon, S.nick_name, S.hide_badges, S.hide_paints,
      S.paint_shadows, S.plus_paint_shadows, S.chatterino_badges, S.ffz_badges, S.third_party_badges,
      S.homies_badges, S.plus_badges, S.shared_chat, S.size, S.scale]);
  }

  /* Розыгрыш (22.11): отметить «✓» сообщения, которые засчитает розыгрыш (то же сравнение, что на сервере,
   * giveaways.py _word_hit: без скрытых символов и регистра; слово — отдельным словом, «!» по краям не важен
   * при «сообщение целиком из слова»). */
  var markWords = [], markKey = "";
  var MARK_INVIS = /[\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0]|\udb40[\udc00-\udc7f]|\udb40[\udd00-\uddef]/g;
  function markNorm(t) { return String(t || "").replace(MARK_INVIS, "").normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim(); }
  function markBare(t) { return t.replace(/^[^\p{L}\p{N}_]+|[^\p{L}\p{N}_]+$/gu, ""); }
  function markHit(text) {
    if (S.mark_any) return true;
    if (!markWords.length) return false;
    var t = markNorm(text);
    if (S.mark_exact) {
      var bare = markBare(t);
      return markWords.some(function (w) { return t === w || bare === markBare(w); });
    }
    return markWords.some(function (w) {
      for (var i = t.indexOf(w); i >= 0; i = t.indexOf(w, i + 1)) {
        var a = i ? t.charAt(i - 1) : "", b = t.charAt(i + w.length);
        if (!/[\p{L}\p{N}_]/u.test(a) && !/[\p{L}\p{N}_]/u.test(b)) return true;
      }
      return false;
    });
  }

  function configure(settings) {
    S = settings;
    var mk = JSON.stringify(S.mark_words || []);
    if (mk !== markKey) {
      markKey = mk;
      markWords = (S.mark_words || []).map(markNorm).filter(Boolean).slice(0, 5);
    }
    sizeRow = CP.SIZES[S.size] || CP.SIZES[1];
    filters = CP.compileFilters(S.filters || []);
    blocked = new Set((S.block || []).map(function (x) { return x.toLowerCase(); }));
    allowed = new Set((S.allow || []).map(function (x) { return x.toLowerCase(); }));
    var sig = lookSignature();
    if (lookSig !== null && sig !== lookSig) {
      lookVer++;
      CP.Render.recent(Infinity).forEach(refreshInfo);
    }
    lookSig = sig;
  }

  var safeImg = CP.safeImg;   // список доменов — в 00_core.js (он же в заголовке страницы)

  /* Какой ник показать (настройка nick_name). Отображаемый отличается от
   * логина не только заглавными (иероглифы, кириллица…) — по настройке логин
   * или отображаемый; иначе это тот же ник — показываем отображаемый (с
   * заглавными, как в Twitch). ⚠️До 27.09 такой ник всегда шёл «имя (логин)». */
  function pickName(display, login) {
    display = String(display || "").trim();
    login = String(login || "").trim();
    if (!display) return login;
    if (!login || display.toLowerCase() === login.toLowerCase()) return display;
    return S && S.nick_name === "display" ? display : login;
  }

  /* Высота показа эмоута в px (для выбора 1x/2x/4x). */
  function emoteHeight(big) {
    var h = sizeRow.emote * (S.emote_scale || 1);
    if (big) h = sizeRow.font * 2.2 * (S.emote_scale || 1);
    return h * (S.scale || 1);
  }

  /* --- эмоут --- */
  function emoteImg(e, big, zw, onDead) {
    var sc = D.scaleFor(emoteHeight(big));
    var img = document.createElement("img");
    img.className = zw ? "emote zw" : "emote";
    img.alt = e.name;
    img.decoding = "async";
    var src = e.urls[sc] || e.urls[1];
    if (!safeImg(src)) return null;
    // 7TV: не пришла напрямую — с нашего зеркала; нет и там (и после
    // повтора) — onDead.
    CP.Stv.watch(img, src, onDead);
    if (e.animated && e.stat) {
      img.setAttribute("data-anim", src);
      img.setAttribute("data-static", e.stat[sc] || e.stat[1]);
    }
    if (e.w && e.h) {
      // Размер известен заранее — строка не прыгает, когда картинка догрузится.
      img.width = e.w;
      img.height = e.h;
    } else {
      // Размера в каталоге нет (у BTTV — чаще всего): запоминаем его по первой загрузке. Следующий
      // такой смайлик сразу встаёт нужной ширины, и текст за ним не сдвигается, когда картинка
      // догрузится (16.11).
      img.addEventListener("load", function () {
        if (!e.w && img.naturalWidth > 1 && img.naturalHeight > 1) { e.w = img.naturalWidth; e.h = img.naturalHeight; }
      }, { once: true });
    }
    return img;
  }

  function twitchEmote(id, name) {
    // Канал YouTube (18.11): в tags.emotes — короткие номера своих смайликов канала (01_youtube.js хранит адреса).
    if (D.platform === "youtube") {
      var ye = CP.YouTube.emote(id), yu = ye && CP.safeImg(ye.url) ? ye.url : "";
      if (!yu) return null;
      return { name: name, provider: "youtube", id: id, animated: false, w: 28, h: 28,
               urls: { 1: yu, 2: yu, 4: yu }, stat: null };
    }
    // Канал Kick (15.11): в tags.emotes — номера смайликов Kick (01_kick.js).
    // У Kick одна картинка на смайлик; рамка квадратная, как у Twitch.
    if (D.platform === "kick") {
      var ku = "https://files.kick.com/emotes/" + encodeURIComponent(id) + "/fullsize";
      return { name: name, provider: "kick", id: id, animated: false, w: 28, h: 28,
               urls: { 1: ku, 2: ku, 4: ku }, stat: null };
    }
    var base = "https://static-cdn.jtvnw.net/emoticons/v2/" + encodeURIComponent(id) + "/";
    // Смайлики Twitch всегда квадратные (112×112): размер известен заранее —
    // строка и связка с наложенным смайликом не сдвигаются при загрузке.
    return { name: name, provider: "twitch", id: id, animated: true, w: 28, h: 28,
             urls: { 1: base + "default/dark/1.0", 2: base + "default/dark/2.0", 4: base + "default/dark/3.0" },
             stat: { 1: base + "static/dark/1.0", 2: base + "static/dark/2.0", 4: base + "static/dark/3.0" },
             w: 28, h: 28 };
  }

  /* --- эмодзи --- */
  /* Картинка эмодзи с НАШЕГО сервера (сборка кладёт набор Twemoji в
   * /chat/emoji/). Внешнее хранилище из России открывалось с перебоями, и
   * зависшая картинка стояла пустым квадратом. Пусто — картинки нет (♡, ☆,
   * ✦ и т. п.): показываем символ текстом, без битой картинки. */
  function twemojiUrl(seq) {
    var key = Array.from(seq.replace(/️/g, ""))
      .map(function (c) { return c.codePointAt(0).toString(16); }).join("-");
    var idx = CP.TWEMOJI;
    if (!idx) return "/chat/emoji/" + key + ".svg";
    var v = idx[key];
    if (!v) return "";
    return "/chat/emoji/" + (v === 1 ? key : v) + ".svg";
  }

  function pushText(out, text) {
    if (!text) return;
    if (S.emoji === "native") { out.push({ t: "text", v: text }); return; }
    var last = 0, m;
    EMOJI_RE.lastIndex = 0;
    while ((m = EMOJI_RE.exec(text))) {
      var seq = m[0];
      // ©, ®, ™ без знака «эмодзи» — обычные символы текста.
      if (/^[©®™]$/.test(seq)) continue;
      // Картинки нет — символ остаётся текстом.
      if (!twemojiUrl(seq)) continue;
      if (m.index > last) out.push({ t: "text", v: text.slice(last, m.index) });
      out.push({ t: "emoji", v: seq });
      last = m.index + seq.length;
    }
    if (last < text.length) out.push({ t: "text", v: text.slice(last) });
  }

  /* --- разбор текста в куски --- */
  /* skip — сколько кодпоинтов с начала пропустить (упоминание в ответе, см.
   * build): места смайликов Twitch считаются от начала ПОЛНОГО текста. */
  function tokenize(text, tags, uid, login, skip) {
    var cps = CP.codepoints(text);
    var spans = [];                    // [начало, конец, кусок] в кодпоинтах
    if (tags.emotes) {
      tags.emotes.split("/").forEach(function (part) {
        var c = part.indexOf(":");
        if (c < 0) return;
        var id = part.slice(0, c);
        part.slice(c + 1).split(",").forEach(function (r) {
          var dash = r.indexOf("-");
          var a = parseInt(r.slice(0, dash), 10), b = parseInt(r.slice(dash + 1), 10);
          if (isFinite(a) && isFinite(b) && a >= 0 && b < cps.length && a <= b) {
            // Смайлик YouTube без картинки (18.11: адрес не прошёл проверку) — остаётся словом.
            var em = twitchEmote(id, cps.slice(a, b + 1).join(""));
            if (em) spans.push([a, b + 1, { t: "emote", e: em }]);
          }
        });
      });
    }
    if (S.gifs && tags.gifs) {
      tags.gifs.split(",").forEach(function (g) {
        var p = g.split("|");
        if (p.length < 3) return;
        var r = p[0].split("-"), a = +r[0], b = +r[1];
        var id = p[1], url = p.slice(2).join("|");
        var mm = /^https:\/\/media[0-9]*\.giphy\.com\/media\/([A-Za-z0-9]+)\//.exec(url);
        if (!mm || mm[1] !== id || !(a >= 0 && b < cps.length && a <= b)) return;
        spans.push([a, b + 1, { t: "gif", id: id, base: url.slice(0, url.indexOf("/media/") + 7) + id + "/",
                                caption: cps.slice(a, b + 1).join("") }]);
      });
    }
    spans.sort(function (x, y) { return x[0] - y[0]; });
    var out = [];
    var pos = skip > 0 && skip <= cps.length ? skip : 0;
    var personal = D.personal.get(uid);
    // Общий чат: сообщение из канала-партнёра — с ЕГО смайликами канала и
    // глобальными (наши смайлики канала там не действуют — как у клиента).
    var srcRoom = tags["source-room-id"];
    var shared = srcRoom && tags["room-id"] && srcRoom !== tags["room-id"];
    var room = shared ? D.roomEmotes(srcRoom) : null;
    var common = shared ? D.globalEmotes : D.emotes;   // канал+глобальные или только глобальные
    var bits = +tags.bits > 0;
    var isPlus = D.plusUsers.has(uid);
    var pendingMods = [];              // модификаторы BTTV/PLUS перед эмоутом
    function flushMods() {
      // Модификатор без смайлика после него: у BTTV «w!», «h!»… заведены и
      // как обычные смайлики-картинки — показываем картинку, иначе текст.
      pendingMods.forEach(function (w) {
        var me = common.get(w);
        if (me) out.push({ t: "emote", e: me }, { t: "text", v: " " });
        else out.push({ t: "text", v: w + " " });
      });
      pendingMods = [];
    }
    function words(seg) {
      // Режем по пробелам, сохраняя пробелы как текст.
      seg.split(/(\s+)/).forEach(function (w) {
        if (!w) return;
        if (/^\s+$/.test(w)) { if (!pendingMods.length) pushText(out, w); return; }
        // Порядок как у клиента: личные 7TV → канал → глобальные.
        var e = (personal && personal.get(w)) || (room && room.get(w)) || common.get(w);
        if (S.effects && CP.Effects) {
          // Модификатор — ДО поиска смайлика: у BTTV «w!» и т.п. есть и как
          // смайлики, но перед другим смайликом это эффект.
          if (CP.Effects.bttv(w) || (isPlus && CP.Effects.plus(w))) {
            pendingMods.push(w);
            return;
          }
          // Эффект FFZ — к смайлику ПЕРЕД ним; пробелы между не в счёт (у клиента
          // пробел — не элемент, там this->back()). ⚠️Раньше смотрели на
          // последний кусок как есть — а это пробел, и «Kappa ffzW» не
          // срабатывал никогда. Стопке с наложенными смайликами эффект не
          // достаётся (у клиента это другой элемент) — слово остаётся текстом.
          var mod = D.ffzMods.get(w);
          if (mod) {
            var eff = CP.Effects.ffz(mod);
            var target = lastEmote();
            // Платные эффекты FFZ открывает и наша подписка PLUS (как у клиента).
            if (eff && target && !target.zw &&
                (!CP.Effects.isPaidFfz(eff) || D.ffzPaid.has(login) || isPlus)) {
              while (out[out.length - 1] !== target) out.pop();   // пробелы до слова-эффекта
              (target.fx = target.fx || []).push(eff);
              return;
            }
          }
        }
        if (e) {
          // Смайлик нулевой ширины ложится на предыдущий. Но если перед ним
          // коды эффектов — он сам получает их отдельным смайликом (как клиент:
          // иначе код пропал бы, применить его не к чему).
          if (e.zeroWidth && !pendingMods.length) {
            var base = lastEmote();
            if (base) { (base.zw = base.zw || []).push(e); return; }
          }
          var tok = { t: "emote", e: e };
          flushModsInto(tok);
          out.push(tok);
          return;
        }
        flushMods();
        if (bits) {
          var ch = cheer(w);
          if (ch) { out.push(ch); return; }
        }
        if (w[0] === "@" && w.length > 1) { out.push({ t: "mention", v: w }); return; }
        if (URL_RE.test(w) && w.indexOf(".") > 0) { out.push({ t: "link", v: w }); return; }
        pushText(out, w);
      });
    }
    function lastEmote() {
      for (var i = out.length - 1; i >= 0; i--) {
        if (out[i].t === "emote") return out[i];
        if (out[i].t !== "text" || !/^\s*$/.test(out[i].v)) return null;
      }
      return null;
    }
    function plusOnly() {
      return pendingMods.filter(function (w) { return !CP.Effects.bttv(w) && CP.Effects.plus(w); });
    }
    function takePlus(target) {
      var plus = plusOnly();
      if (!plus.length) return;
      target.fx = (target.fx || []).concat(plus.map(function (w) { return CP.Effects.plus(w); }));
      pendingMods = pendingMods.filter(function (w) { return plus.indexOf(w) < 0; });
    }
    function flushModsInto(tok) {
      if (!pendingMods.length) return;
      // BTTV — только на сторонних эмоутах (так делает сам BTTV). Наши коды
      // PLUS — эффекты FFZ, а те ложатся и на эмоуты Twitch (как у клиента) —
      // и на родные смайлики Kick так же.
      if (tok.e.provider === "twitch" || tok.e.provider === "kick" || tok.e.provider === "youtube") { takePlus(tok); flushMods(); return; }
      tok.fx = (tok.fx || []).concat(pendingMods.map(function (w) {
        return CP.Effects.bttv(w) || CP.Effects.plus(w);
      }));
      pendingMods = [];
    }
    spans.forEach(function (sp) {
      if (sp[0] < pos) return;         // пересечение — берём первое
      words(cps.slice(pos, sp[0]).join(""));
      if (sp[2].t === "emote") flushModsInto(sp[2]); else flushMods();
      out.push(sp[2]);
      pos = sp[1];
    });
    words(cps.slice(pos).join(""));
    // «Kappa +spin» в самом конце — наш код достаётся эмоуту слева (как у
    // клиента: справа ничего нет — берём левого).
    if (pendingMods.length) {
      var tail = lastEmote();
      if (tail && !tail.zw) takePlus(tail);
    }
    flushMods();
    return out;
  }

  function cheer(word) {
    var ch = D.ch && D.ch.cheermotes;
    if (!ch) return null;
    var m = /^([a-z]+)(\d+)$/i.exec(word);
    if (!m) return null;
    var pre = m[1].toLowerCase(), n = +m[2];
    var c = ch.filter(function (x) { return x.prefix.toLowerCase() === pre; })[0];
    if (!c || !c.tiers.length) return null;
    var tier = c.tiers[0];
    c.tiers.forEach(function (t) { if (t.min <= n) tier = t; });
    return { t: "cheer", n: n, tier: tier };
  }

  /* Навесить эффекты. Место считается по НАСТОЯЩИМ пропорциям смайлика: у
   * BTTV размера в ответе API чаще нет (86 из 110 на проверенном канале) —
   * тогда ждём картинку. ⚠️Раньше такой смайлик считался квадратным: вытянутый
   * сплющивался в квадрат, и вокруг оставалась пустота. До загрузки картинки
   * показывать всё равно нечего — эффект появляется вместе с ней. */
  function fxOn(wrap, img, tk, h) {
    var go = function (aspect) {
      try { CP.Effects.apply(wrap, tk.fx, { w: h * (aspect > 0 && isFinite(aspect) ? aspect : 1), h: h }); }
      catch (e) { /* эффект не сломает строку */ }
      // Эффект задаёт обёртке ширину основного смайлика. С наложенным слоем
      // ширину ведёт сама связка (самый широкий слой, overlay.css), иначе
      // широкий наложенный вылез бы на соседей. Бегущей дорожке нужна ровно
      // ширина смайлика — её не трогаем.
      if (wrap.classList.contains("has-zw") && !wrap.classList.contains("fx-strip")) wrap.style.width = "";
    };
    if (tk.e.w && tk.e.h) { go(tk.e.w / tk.e.h); return; }
    if (img.complete && img.naturalWidth) { go(img.naturalWidth / img.naturalHeight); return; }
    var done = false;
    var once = function () {
      if (done) return;
      done = true;
      go(img.naturalWidth / img.naturalHeight);
    };
    img.addEventListener("load", once);
    img.addEventListener("error", once);
  }

  /* --- DOM --- */
  function render(tokens, msgEl, color, big) {
    // 🔴Фильтр — по ВСЕМУ подряд идущему тексту, а не по слову: слова режутся
    // на отдельные куски, и правило из нескольких слов не срабатывало никогда.
    var buf = "";
    var flushText = function () {
      if (!buf) return;
      msgEl.appendChild(document.createTextNode(filters.length ? CP.applyFilters(buf, filters, true).message : buf));
      buf = "";
    };
    var filtered = function (v) { return filters.length ? CP.applyFilters(v, filters, true).message : v; };
    tokens.forEach(function (tk) {
      if (tk.t === "text") { buf += tk.v; return; }
      flushText();
      if (tk.t === "emote") {
        var wrap = CP.el("span", "emote-wrap");
        // 🔴Картинки нет и после зеркала и повтора (нет связи с сервисом) —
        // название смайлика текстом, как у эмодзи. Раньше на его месте
        // оставалось пустое место (скриншот владельца 27.09: ответ из одного
        // смайлика 7TV выглядел пустым).
        var img = emoteImg(tk.e, big, false, function () {
          if (wrap.parentNode) wrap.parentNode.replaceChild(document.createTextNode(tk.e.name), wrap);
        });
        if (!img) { msgEl.appendChild(document.createTextNode(tk.e.name)); return; }
        wrap.appendChild(img);
        (tk.zw || []).forEach(function (z) {
          var zi = emoteImg(z, big, true, function () {
            if (zi && zi.parentNode) zi.parentNode.removeChild(zi);   // наложение без картинки — просто нет
          });
          if (zi) { wrap.classList.add("has-zw"); wrap.appendChild(zi); }
        });
        if (tk.fx && tk.fx.length && CP.Effects) {
          // z! — смайлик вплотную к предыдущему.
          var prevNode = msgEl.lastChild;
          if (CP.Effects.noSpace(tk.fx) && prevNode && prevNode.nodeType === 3) {
            prevNode.data = prevNode.data.replace(/\s+$/, "");
          }
          fxOn(wrap, img, tk, emoteHeight(big) / (S.scale || 1));
        }
        msgEl.appendChild(wrap);
      } else if (tk.t === "emoji") {
        var em = document.createElement("img");
        em.className = "emoji";
        em.alt = tk.v;
        em.decoding = "async";
        em.src = twemojiUrl(tk.v);
        // Нет такой картинки — показываем сам символ.
        em.onerror = function () { em.replaceWith(document.createTextNode(tk.v)); };
        msgEl.appendChild(em);
      } else if (tk.t === "mention") {
        // Маска и замена действуют и на упоминания («@слово» её обходило).
        var mn = CP.el("span", "mention", filtered(tk.v));
        msgEl.appendChild(mn);
      } else if (tk.t === "link") {
        if (S.link_urls === "hide") { msgEl.appendChild(CP.el("span", "chat-url hidden-url", "🔗")); return; }
        msgEl.appendChild(CP.el("span", S.link_urls === "highlight" ? "chat-url" : "chat-url-plain", filtered(tk.v)));
      } else if (tk.t === "cheer") {
        var ci = document.createElement("img");
        ci.className = "cheer_emote";
        var cu = D.scaleFor(emoteHeight(false)) > 1 ? tk.tier["2x"] : tk.tier["1x"];
        if (safeImg(cu)) { ci.src = cu; ci.alt = "cheer"; msgEl.appendChild(ci); }
        var cb = CP.el("span", "cheer_bits", String(tk.n));
        if (tk.tier.color) cb.style.color = tk.tier.color;
        msgEl.appendChild(cb);
      } else if (tk.t === "gif") {
        var gw = CP.el("span", "gif-wrap gif-" + (S.gif_size || "twitch"));
        var gi = document.createElement("img");
        gi.className = "gif";
        gi.alt = tk.caption;
        gi.decoding = "async";
        var small = tk.base + "200w.webp";
        gi.src = small;
        gi.setAttribute("data-anim", small);
        gi.setAttribute("data-static", tk.base + "200w_s.gif");
        gi.onerror = function () { gw.replaceWith(document.createTextNode(tk.caption)); };
        // Высота гифки заранее неизвестна (Twitch шлёт только адрес): строка появлялась без неё, а догрузившись,
        // гифка разом раздвигала чат на ~100 px (замер на живых каналах 27.11). Место раскрывается плавно, когда
        // размер известен (30_render.js, unfold); загрузилась раньше, чем строка показана, — раскрыто сразу.
        gw.style.height = "0px";
        gw.style.overflow = "hidden";
        gi.addEventListener("load", function opened() {
          gi.removeEventListener("load", opened);          // застывший кадр потом меняет адрес — уже не наше дело
          CP.Render.unfold(gw);
        });
        gw.appendChild(gi);
        msgEl.appendChild(gw);
      }
    });
    flushText();
  }

  /* 🔴19.11.2026 — значки больше не сдвигают ник (владелец: «сообщение сразу прыгает в сторону»).
   * Замер на живых каналах (настоящий Chrome, _memstudy/deploy/stv_1118b/overlay_jump.py): на xqc прыгала каждая
   * пятая строка, на Kick — каждая четвёртая, и каждая восьмая-десятая у ЗНАКОМОГО чату человека. Причина одна:
   * значок, картинка которого ещё не готова, был спрятан и места не занимал (display: none), а появлялся, когда
   * картинка приходила, — и ник уезжал вправо. Знакомому человеку картинку приходилось ждать снова: браузер держит в
   * памяти только картинки, которые где-то на странице ещё есть, а строки с прошлыми значками уже ушли из чата (и
   * прослойка хостера отдаёт наши значки с «просроченным» сроком хранения — браузер их перепроверяет).
   * Теперь:
   *  • загруженная в сеансе картинка значка остаётся в памяти страницы (keepBadge, не больше KEEP_MAX адресов):
   *    у следующей строки того же человека (и любого с тем же значком) она готова в ту же миллисекунду;
   *  • место под значок занято сразу — у него постоянный размер (overlay.css, .badge): пока картинка в пути, место
   *    пустое, ник уже на своём месте; пришла — значок проявляется, ничего не двигается;
   *  • не пришла совсем (ошибка после повтора — onDead у CP.Stv.watch) или не пришла за PENDING_MAX — место
   *    убираем, как и раньше «бейджа будто и не было» (владелец 27.09); пришла позже — появится;
   *  • не пришедший значок DEAD_MS не просим вовсе: ни места, ни запроса. Иначе при лежащем сайте значков каждая
   *    новая строка быстрого чата (живёт на экране ~2 с, а картинка «умирает» через 3 с — ошибка, повтор, ошибка)
   *    показывала пустое место и слала два запроса (стенд: сайт значков Twitch закрыт, xqc). */
  var KEEP_MAX = 300;
  var PENDING_MAX = 15000;     // с запасом на 7TV: напрямую 10 с, потом зеркало (15_stv.js, IMG_WAIT)
  var DEAD_MS = 120000;
  var OWN_DEAD_MS = 20000;
  var DEAD_MAX = 500;
  var kept = new Map();        // адрес картинки → Image, держит её в памяти страницы
  var dead = new Map();        // адрес значка → до какого времени его не просить (картинка не пришла)

  function keepBadge(img) {
    var url = img.currentSrc || img.src;
    if (!url) return;
    var k = kept.get(url);
    if (k) { kept.delete(url); kept.set(url, k); return; }   // недавно нужная — в конец очереди на вытеснение
    k = new Image();
    k.decoding = "async";
    k.src = url;               // картинка уже в памяти: сети это не стоит
    kept.set(url, k);
    if (kept.size > KEEP_MAX) kept.delete(kept.keys().next().value);
  }

  function badgeImg(url2x, url1x, title, cls) {
    var sc = sizeRow.badge * (S.scale || 1) * (window.devicePixelRatio || 1) > 18 ? url2x : url1x;
    if (!safeImg(sc)) return null;
    var until = dead.get(sc);
    if (until) {
      if (until > Date.now()) return null;
      dead.delete(sc);
    }
    var img = document.createElement("img");
    img.className = "badge" + (cls ? " " + cls : "");
    img.alt = "";
    img.decoding = "async";
    // Бейдж 7TV: не пришёл напрямую — с зеркала. Не пришёл совсем — места не занимает.
    CP.Stv.watch(img, sc, function () { dropBadge(img, sc); });
    if (img.complete && img.naturalWidth) {
      keepBadge(img);
    } else {
      img.classList.add("pending");
      var giveUp = setTimeout(function () { dropBadge(img, sc); }, PENDING_MAX);
      img.addEventListener("load", function () {
        clearTimeout(giveUp);
        if (!img.naturalWidth) return;
        var was = img.classList.contains("gone");
        img.classList.remove("pending", "gone");
        dead.delete(sc);
        keepBadge(img);
        if (was) markLastBadge(img.parentNode);
      });
    }
    if (title) img.setAttribute("data-name", title);
    return img;
  }

  /* Картинка значка так и не пришла — место убираем, адрес DEAD_MS не просим. */
  function dropBadge(img, url) {
    if (!img.classList.contains("pending") || img.classList.contains("gone")) return;
    img.classList.add("gone");
    markLastBadge(img.parentNode);
    // Наш значок (PLUS) уже перебран через все двери (CP.imgTry) — просим снова через OWN_DEAD_MS: волна
    // проверки хостера кончается, и значок не должен пропадать ещё на две минуты (22.11).
    dead.set(url, Date.now() + (CP.imgPath(url) !== null ? OWN_DEAD_MS : DEAD_MS));
    if (dead.size > DEAD_MAX) dead.delete(dead.keys().next().value);
  }

  /* Отступ побольше — у последнего бейджа перед ником. Значок, чья картинка ещё в пути, место уже занимает — он
   * в счёт; убранные (картинка не пришла) — нет: :last-of-type указал бы на убранный. */
  function markLastBadge(box) {
    if (!box) return;
    var last = null;
    Array.prototype.forEach.call(box.querySelectorAll("img.badge"), function (b) {
      b.classList.remove("badge-last");
      if (!b.classList.contains("gone")) last = b;
    });
    if (last) last.classList.add("badge-last");
  }

  function twitchBadge(set, ver) {
    var ch = (D.ch && D.ch.badges && D.ch.badges[set]) || {};
    var b = ch[ver] || (D.globalBadges[set] || {})[ver];
    if (!b) return null;
    // У FFZ бывают свои картинки модератора/VIP канала.
    if (set === "moderator" && D.ffzRoom.mod) {
      var u = D.ffzRoom.mod;
      return badgeImg(u["2"] || u["1"], u["1"], b.title);
    }
    return badgeImg(b["2x"], b["1x"], b.title);
  }

  /* --- значки Kick (15.11) ---
   * Как у клиента (KickMessageBuilder.cpp, KickBadges.cpp): сначала выбранный
   * зрителем «новый» значок (badges_v2, selected), потом роли по sort_order.
   * Картинки ролей и «подарил подписки» — из клиента (/chat/static/kick-*),
   * значок подписчика — свой у канала (по стажу), нет своего — общий Kick. */
  var KICK_ROLES = { bot: "Bot", broadcaster: "Broadcaster", founder: "Founder", moderator: "Moderator", og: "OG",
                     sidekick: "Sidekick", staff: "Staff", subscriber: "Subscriber", trainwreckstv: "TrainwrecksTV",
                     verified: "Verified", vip: "VIP", sub_gifter: "Sub Gifter" };
  var KICK_GIFTS = [1, 5, 10, 25, 50, 100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700, 750, 800,
                    850, 900, 950, 1000, 2000, 3000, 4000, 5000];
  function kickStatic(name) { return ["/chat/static/kick-" + name + "-36.webp", "/chat/static/kick-" + name + "-18.webp"]; }
  function kickBadges(box, tags) {
    (tags["kick-badges2"] || []).forEach(function (b) {
      if (!b || !b.selected || !b.image_url) return;
      var title = b.name === "level" && b.metadata ? "Level " + b.metadata.level : String(b.name || "");
      var i2 = badgeImg(b.image_url, b.image_url, title);
      if (i2) box.appendChild(i2);
    });
    (tags["kick-badges"] || []).slice().sort(function (a, b) { return (+a.sort_order || 0) - (+b.sort_order || 0); })
      .forEach(function (b) {
        if (!b || !KICK_ROLES[b.type]) return;
        var u = null, count = +b.count || 1;
        if (b.type === "subscriber") {
          (D.ch && D.ch.sub_badges || []).forEach(function (x) { if (x.months <= count) u = [x.src, x.src]; });
        } else if (b.type === "sub_gifter") {
          var fix = 0;
          KICK_GIFTS.forEach(function (g) { if (g <= count) fix = g; });
          if (fix) u = kickStatic("gift-" + fix);
        }
        u = u || kickStatic(b.type);
        var img = badgeImg(u[0], u[1], KICK_ROLES[b.type]);
        if (img) box.appendChild(img);
      });
  }

  /* --- значки YouTube (18.11) ---
   * Владелец канала, модератор, подтверждённый канал — свои картинки (/chat/static/yt-*.svg); спонсор — значок
   * канала по стажу (картинка от YouTube). Порядок — как на YouTube: спонсор, потом роли. */
  var YT_ICONS = { owner: "yt-owner.svg", mod: "yt-mod.svg", verified: "yt-verified.svg" };
  function ytBadges(box, tags) {
    var list = Array.isArray(tags["yt-badges"]) ? tags["yt-badges"] : [];
    list.filter(function (b) { return Array.isArray(b) && b[0] === "member"; }).concat(
      list.filter(function (b) { return Array.isArray(b) && YT_ICONS[b[0]]; })).forEach(function (b) {
      var u = b[0] === "member" ? b[2] : "/chat/static/" + YT_ICONS[b[0]];
      if (!u || !CP.safeImg(u)) return;
      var img = badgeImg(u, u, String(b[1] || ({ owner: "Owner", mod: "Moderator", verified: "Verified", member: "Member" })[b[0]]));
      if (img) box.appendChild(img);
    });
  }

  function buildBadges(box, tags, uid) {
    if (S.hide_badges) return;
    if (D.platform === "youtube") {
      ytBadges(box, tags);
      // Сторонние бейджи на YouTube — только 7TV (у 7TV своя площадка YOUTUBE; списки остальных — по номерам Twitch).
      if (S.third_party_badges) {
        var yst = D.stvUsers.get(uid);
        if (yst && yst.badge && D.stvBadges.has(yst.badge)) {
          var ysb = D.stvBadges.get(yst.badge);
          var y7 = badgeImg(ysb["2"], ysb["1"], ysb.title);
          if (y7) box.appendChild(y7);
        }
      }
      return;
    }
    if (D.platform === "kick") {
      kickBadges(box, tags);
      // Сторонние бейджи на Kick — только 7TV (списки остальных — по номерам Twitch).
      if (S.third_party_badges) {
        var kst = D.stvUsers.get(uid);
        if (kst && kst.badge && D.stvBadges.has(kst.badge)) {
          var ksb = D.stvBadges.get(kst.badge);
          var k7 = badgeImg(ksb["2"], ksb["1"], ksb.title);
          if (k7) box.appendChild(k7);
        }
      }
      plusBadge(box, uid);
      return;
    }
    var list = (tags.badges || "").split(",").filter(function (x) { return x; })
      .map(function (x) { var p = x.split("/"); return [p[0], p[1] || "1"]; });
    var pri = list.filter(function (b) { return PRIORITY.indexOf(b[0]) >= 0; });
    var rest = list.filter(function (b) { return PRIORITY.indexOf(b[0]) < 0; });
    pri.concat(rest).forEach(function (b) {
      var img = twitchBadge(b[0], b[1]);
      if (img) box.appendChild(img);
    });
    // Сторонние бейджи — в порядке клиентов семейства Chatterino (Chatterino
    // → FFZ → 7TV → Homies); BTTV и FFZ:AP у нас сверх того, рядом с родными.
    var tp = D.badges3p.get(uid) || {};
    var add = function (b) {
      var i3 = badgeImg(b["2"], b["1"], b.title, b.src);
      if (!i3) return;
      if (b.color) i3.style.backgroundColor = b.color;   // у FFZ картинка — белый знак на цвете
      box.appendChild(i3);
    };
    if (S.chatterino_badges) (tp.chatterino || []).forEach(add);
    if (S.ffz_badges) {
      (tp.ffz || []).forEach(add);
      D.ffzChannelBadges(uid, tp.ffz).forEach(add);
      (tp.ffzap || []).forEach(add);
    }
    if (S.third_party_badges) {
      var st = D.stvUsers.get(uid);
      if (st && st.badge && D.stvBadges.has(st.badge)) {
        var sb = D.stvBadges.get(st.badge);
        var i7 = badgeImg(sb["2"], sb["1"], sb.title);
        if (i7) box.appendChild(i7);
      }
      (tp.bttv || []).forEach(add);
    }
    if (S.homies_badges) ["homies1", "homies2", "homies3"].forEach(function (k) { (tp[k] || []).forEach(add); });
    plusBadge(box, uid);
  }

  function plusBadge(box, uid) {
    // Бейдж PLUS — последним, вплотную к нику (как в Chatterino+). На Kick
    // D.plusUsers — по номерам Kick (10_data.js).
    if (S.plus_badges && D.plusBadge) {
      var pu = D.plusUsers.get(uid);
      if (pu && pu.badge) {
        // Значка нет в нашем каталоге — его загрузили после открытия страницы: переспросить (10_data.js).
        if (pu.badge_id && D.plusBadgeSet && !D.plusBadgeSet[pu.badge_id] && D.askBadgeSet) D.askBadgeSet();
        // Надетый у человека значок; нет в каталоге — стандартный из того же каталога (m1), прежний «plus» — последним.
        var bd = (pu.badge_id && D.plusBadgeSet[pu.badge_id]) || D.plusBadgeSet.m1 || D.plusBadge;
        var pb = badgeImg(bd.urls["2x"], bd.urls["1x"], bd.title, "plus-badge");
        if (pb) box.appendChild(pb);
      }
    }
  }

  function nickColor(tags, login) {
    var c = tags.color || CP.defaultColor(login);
    return S.readable ? CP.readableColor(c) : c;
  }

  /* Пузыри (sms): плашка ника — цвет ника, затемнённый до читаемости белого
   * текста; пузырь — тот же оттенок, очень светлый (как у исходника). */
  function smsColors(line, color) {
    var rgb = CP.parseHex(color) || [119, 119, 119];
    var white = CP.luminance([255, 255, 255]);
    var dark = rgb;
    for (var i = 0; i < 30 && (white + 0.05) / (CP.luminance(dark) + 0.05) < 4.5; i++) {
      dark = dark.map(function (v) { return v * 0.9; });
    }
    var r = rgb[0] / 255, g = rgb[1] / 255, b = rgb[2] / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), h = 0, s = 0, l = (mx + mn) / 2;
    if (mx !== mn) {
      var d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60;
    }
    line.style.setProperty("--sms-pill", CP.hex(dark));
    line.style.setProperty("--sms-bubble", "hsl(" + Math.round(h) + "," + (s < 0.1 ? 0 : 50) + "%,90%)");
  }

  /* Пейнт ника: PLUS важнее 7TV (как в клиенте). hide_paints — все сразу.
   * true — пейнт наложен. */
  function paintNick(nick, uid) {
    if (S.hide_paints) return false;
    var pu = D.plusUsers.get(uid);
    if (pu && pu.paint) {
      var p = D.plusPaints.get(pu.paint);
      if (p) {
        var cls = CP.Paints.plus(pu.paint, p.v, p.spec, { shadows: S.plus_paint_shadows });
        if (cls) {
          var a = CP.Paints.animOf(p.spec);
          CP.Paints.wear(nick, cls, a.kind !== "none" && p.spec.type !== "image" ? a.speed : 0);
          return true;
        }
      }
    }
    var st = D.stvUsers.get(uid);
    if (st && st.paint) {
      var sp = D.stvPaints.get(st.paint);
      var stv = sp && CP.Paints.stv(sp, { shadows: S.paint_shadows });
      if (stv) { CP.Paints.wear(nick, stv, 0); return true; }
    }
    return false;
  }

  /* Косметика 7TV зрителя ещё в пути: не знаем, есть ли у него пейнт/бейдж,
   * или знаем номер, но описание не пришло. */
  function cosmPending(uid) {
    if (!uid || !/^\d+$/.test(uid)) return false;
    var st = D.stvUsers.get(uid);
    if (!st) return true;
    return !!((st.paint && !D.stvPaints.has(st.paint)) || (st.badge && !D.stvBadges.has(st.badge)));
  }

  /* Бейджи, ник и двоеточие строки — по сохранённому в ней исходному
   * (line._cp). Отдельно от build: пейнт и бейдж 7TV зрителя обычно
   * становятся известны ПОСЛЕ его сообщения — тогда эту часть собираем заново
   * (см. D.listeners ниже). ⚠️До 25.09 её никто не пересобирал: у первого
   * сообщения зрителя пейнта и бейджа 7TV не было вовсе. */
  function userInfoEl(c) {
    var tags = c.tags, uid = c.uid, login = c.login, color = c.color;
    var srcRoom = tags["source-room-id"];
    var info = CP.el("span", "user_info");
    if (c.shared && S.shared_chat === "show") {
      var av = CP.Msg.sourceAvatar(srcRoom);
      if (av) { var ai = badgeImg(av, av, "", "shared-source"); if (ai) info.appendChild(ai); }
    }
    buildBadges(info, tags, uid);
    markLastBadge(info);
    var nick = CP.el("span", "nick", pickName(tags["display-name"], login));
    nick.style.color = color;
    var painted = !S.sms && paintNick(nick, uid);
    var colon = !c.action && (!S.hide_colon || S.center);
    if (colon && !painted && !S.center && !S.sms) {
      // 🔴Двоеточие — в том же куске текста, что и ник: обводка отдельного
      // куска рисовалась поверх последней буквы ника («legendaafk:» читалось
      // как «legendaafl:», стенд 27.09). Цвет у них и так один.
      nick.textContent += ":";
      colon = false;
      nick.classList.add("colon");
    }
    // /me — текст идёт за ником через обычный пробел (ниже), без отступа
    // «как после двоеточия»: иначе зазор был двойной (стенд 27.09).
    if (S.hide_colon && !S.center && !c.action) nick.classList.add("colon");
    // Ник — в рамке: при обрезке (nick_cut) многоточие рисует она, её цветом.
    // Владелец 27.09: у ника без пейнта многоточие — цвета ника с Twitch, с
    // любым пейнтом (7TV, PLUS) — белое. В остальных режимах рамка ни на что
    // не влияет (строчная, без стилей).
    var box = CP.el("span", "nick-box");
    if (!painted) box.style.color = color;
    if (nick.classList.contains("colon")) box.classList.add("has-gap");
    box.appendChild(nick);
    info.appendChild(box);
    if (colon) {
      var col = CP.el("span", "colon", ":");
      // С пейнтом двоеточие — цвета текста чата (белое): цвет ника с Twitch
      // рядом с переливом пейнта смотрится чужим (просьба владельца 25.09).
      // Слоем НИЖЕ заливки пейнта (under): иначе его обводка ложилась на
      // последнюю букву ника.
      if (!painted) col.style.color = color;
      else col.classList.add("under");
      info.appendChild(col);
    } else if (c.action) {
      info.classList.add("is-action");
      info.appendChild(document.createTextNode(" "));
    }
    c.cosm = cosmPending(uid);
    c.look = lookVer;
    c.painted = painted;
    c.split = false;
    return info;
  }
  function refreshInfo(line) {
    var old = line && line._cp && line.querySelector(".user_info");
    if (!old) return;
    old.parentNode.replaceChild(userInfoEl(line._cp), old);
    // Ник стал с пейнтом (или пейнт сменился) в уже показанной строке — проверить, влезает ли.
    if (line._cp.painted && line.isConnected) CP.Render.fitSoon(line);
  }

  /* Длинный ник с пейнтом, который не влезает в строку (узкий источник, крупный шрифт), —
   * переносится ТАК ЖЕ, как ник без пейнта (16.11). ⚠️Раньше ник с пейнтом шёл одной строкой и
   * уезжал за правый край источника — хвост ника и двоеточие срезались (стенд: ник в 23 буквы,
   * размер «Крупный», источник 480 px — за краем 66 px), а когда пейнт 7TV приходил через пару
   * секунд после сообщения, строка на глазах перестраивалась.
   * Перенести сам ник браузеру нельзя: слой теней пейнта (::before) — отдельная однострочная
   * надпись, она не переносится вместе с буквами. Поэтому: на миг разрешаем нику перенос, смотрим,
   * где браузер его разорвал, и собираем ник из кусков — у каждого свой слой теней; между кусками —
   * перевод строки. Раскладка получается та же, что у ника без пейнта: пейнт пришёл позже —
   * строка не прыгает. Влезает — ничего не трогаем (так у всех обычных ников; замер — только у
   * строк с пейнтом). С обрезкой многоточием, в «Сообщениях в центре» и в пузырях — свои правила.
   * again — ник уже разложен, а ширина источника изменилась: собрать заново и разложить. */
  function fit(line, again) {
    var c = line && line._cp;
    if (!c || !c.painted || !line.isConnected) return;
    if (S.center || S.sms || CP.nickCut(S)) return;
    if (again && c.split) { refreshInfo(line); return; }      // пересборка сама закажет проверку
    var nick = line.querySelector(".user_info .nick.cp-paint");
    if (!nick || c.split || !nick.firstChild || nick.firstChild.nodeType !== 3) return;
    var edge = line.getBoundingClientRect().right -
      (parseFloat(getComputedStyle(line).paddingRight) || 0) * (S.scale || 1);
    if (nick.getBoundingClientRect().right <= edge + 0.5) return;
    nick.style.whiteSpace = "normal";
    var text = nick.firstChild, chars = Array.from(text.data), range = document.createRange();
    var parts = [], cur = "", top = null, at = 0;
    chars.forEach(function (ch) {
      range.setStart(text, at);
      range.setEnd(text, at + ch.length);
      at += ch.length;
      var r = range.getBoundingClientRect();
      // Новая строка — буква заметно ниже предыдущей (на долю пикселя буквы ходят и в одной строке).
      if (top !== null && r.height && r.top > top + r.height / 2) { parts.push(cur); cur = ""; }
      if (r.height) top = r.top;
      cur += ch;
    });
    parts.push(cur);
    nick.style.whiteSpace = "";
    if (parts.length < 2) return;                 // не влезает и по буквам (или мешает не ник) — как было
    var box = nick.parentNode, frag = document.createDocumentFragment();
    parts.forEach(function (p, i) {
      var piece = nick.cloneNode(false);
      piece.textContent = p;
      piece.setAttribute("data-text", p);
      if (i) frag.appendChild(document.createElement("br"));
      frag.appendChild(piece);
    });
    box.replaceChild(frag, nick);
    c.split = true;
  }

  /* Текст сообщения (смайлики, эмодзи, ссылки) по сохранённому в строке
   * исходному (line._cp). Отдельно от build — чтобы перерисовать ТОЛЬКО текст,
   * когда смайлики зрителя стали известны позже. */
  function messageEl(line) {
    var c = line._cp;
    var msg = CP.el("span", "message");
    if (c.action) msg.style.color = c.color;
    var tokens = tokenize(c.text, c.tags, c.uid, c.login, c.skip);
    var onlyEmotes = tokens.length > 0 && tokens.every(function (t) {
      return t.t === "emote" || t.t === "emoji" || (t.t === "text" && !t.v.trim());
    });
    var big = onlyEmotes && S.big_emotes;
    line.classList.toggle("emote-only", !!big);
    line.classList.toggle("has-gif", tokens.some(function (t) { return t.t === "gif"; }));
    render(tokens, msg, c.color, big);
    if (big) msg.classList.add("large-emotes");
    return msg;
  }

  /* Перерисовать текст строки по нынешним смайликам. Как клиент
   * (Channel::upsertPersonalSeventvEmotes): личный набор 7TV часто приходит
   * чуть ПОЗЖЕ сообщения — первое сообщение зрителя иначе осталось бы со
   * словами вместо его смайликов. */
  var dataVer = 0;
  // batch — перерисовка многих строк подряд: «заморозку» вызывающий делает
  // один раз после цикла (возвращается true, если она нужна).
  function rerender(line, batch) {
    if (!line || !line._cp) return false;
    line._cp.ver = dataVer;
    var old = line.querySelector(".message");
    if (!old) return false;
    old.parentNode.replaceChild(messageEl(line), old);
    // Старая строка была «заморожена» (анимации — первым кадром): новые
    // картинки заморозить заново.
    if (line.classList.contains("frozen")) {
      line.classList.remove("frozen");
      if (batch) return true;
      CP.Render.freezeOld();
    }
    return false;
  }
  /* Строка ждала показа (задержка или очередь кадра) — смайлики, бейджи,
   * опоздавшее к открытию чата (lateVer) за это время могли прийти. */
  var lateVer = 0;
  function refreshStale(line) {
    var c = line && line._cp;
    if (!c) return;
    if (c.ver !== dataVer) rerender(line);
    // Пейнт/бейдж 7TV пришли, сменили настройки ника или опоздавшие бейджи.
    if (c.cosm || c.look !== lookVer || (c.early && c.late !== lateVer)) refreshInfo(line);
    c.late = lateVer;
    if (!D.early) c.early = false;
  }
  D.listeners.push(function (kind) {
    // Смайлики/бейджи, не успевшие к открытию чата (10_data.js, READY_CAP),
    // пришли — дорисовать строки, показанные до этого: "late" — текст и
    // ник/бейджи, "late-info" — только ник/бейджи. D.early снят — последний
    // проход, дальше строки не трогаем. Строки, ещё ждущие показа, дорисует
    // refreshStale (очередь кадра — 30_render.js, задержка — 40_features.js).
    if (kind === "late" || kind === "late-info") {
      var text = kind === "late";
      if (text) dataVer++;
      lateVer++;
      var refreeze = false;
      CP.Render.recent(Infinity).forEach(function (l) {
        var c = l._cp;
        if (!c || !c.early) return;
        if (text && c.ver !== dataVer && rerender(l, true)) refreeze = true;
        refreshInfo(l);
        c.late = lateVer;
        if (!D.early) c.early = false;
      });
      if (refreeze) CP.Render.freezeOld();
      return;
    }
    // Пейнт/бейдж 7TV зрителя (user:<id>) или их описания (cosmetics) стали
    // известны — пересобрать ник и бейджи в последних строках, где они ждали.
    var u = /^user:(\d+)$/.exec(kind);
    if (u || kind === "cosmetics") {
      CP.Render.recent(30).forEach(function (l) {
        if (!l._cp || !l._cp.cosm) return;
        if (u && l._cp.uid !== u[1]) return;
        if (cosmPending(l._cp.uid)) return;
        var st = D.stvUsers.get(l._cp.uid);
        // Косметики 7TV у зрителя нет — строка уже верная, пересобирать нечего.
        if (!st || (!st.paint && !st.badge)) { l._cp.cosm = false; return; }
        refreshInfo(l);
      });
      return;
    }
    var m = /^(personal|room):(\d+)$/.exec(kind);
    if (!m) return;
    dataVer++;
    // Личный набор — последние 5 строк зрителя (как клиент); канал-партнёр —
    // последние 20 строк оттуда.
    var attr = m[1] === "personal" ? "data-user-id" : "data-room";
    CP.Render.recent(m[1] === "personal" ? 5 : 20).forEach(function (l) {
      if (l.getAttribute(attr) === m[2]) rerender(l);
    });
  });

  /* Сообщение → строка. null — сообщение не показываем. */
  function build(m) {
    var tags = m.tags;
    var login = (m.prefix.split("!")[0] || "").toLowerCase();
    var uid = tags["user-id"] || "";
    var text = m.params[1] || "";
    if (!login) return null;
    if (!S.bots && BOTS[login]) return null;
    if (blocked.has(login)) return null;
    if (allowed.size && !allowed.has(login)) return null;
    if (S.hide_commands && (text[0] === "!" || text.indexOf("#presence") === 0)) return null;
    var srcRoom = tags["source-room-id"];
    var shared = srcRoom && tags["room-id"] && srcRoom !== tags["room-id"];
    if (shared && S.shared_chat === "hide") return null;
    // Общий чат: одно и то же сообщение приходит из каждого канала сессии.
    if (tags["source-id"] && tags["source-id"] !== tags.id && CP.Msg.seenSource(tags["source-id"])) return null;

    var action = /^\x01ACTION (.*)\x01$/.exec(text);
    if (action) text = action[1];
    text = dupeTail(text);
    // Ответ: Twitch дописывает «@автор » в начало — строка «кому ответ» и так
    // его покажет. Ник там бывает и отображаемый (иероглифами), и логин.
    // 🔴До 27.09 сравнивали только с логином и не трогали сообщения со
    // смайликами Twitch — у зрителя с ником иероглифами упоминание
    // повторялось (скриншот владельца). Теперь текст не режем: разбор
    // начинается после упоминания (skip), и места смайликов Twitch — от начала
    // полного текста, как их считает Twitch.
    var full = text, skip = 0;
    var replyLogin = tags["reply-parent-user-login"] || "";
    var replyDisplay = tags["reply-parent-display-name"] || "";
    var replyTo = replyDisplay || replyLogin;
    if (replyTo && S.replies) {
      [replyDisplay, replyLogin].some(function (nm) {
        if (!nm) return false;
        var lead = "@" + nm;
        if (text.slice(0, lead.length).toLowerCase() !== lead.toLowerCase()) return false;
        var rest = text.slice(lead.length);
        var gap = /^\s+/.exec(rest);
        // «@ник» целиком и после него пробел; ответ из одного упоминания
        // оставляем как есть — иначе строка пустая.
        if (!gap || !rest.slice(gap[0].length).trim()) return false;
        skip = CP.codepoints(text.slice(0, lead.length + gap[0].length)).length;
        text = rest.slice(gap[0].length);          // для фильтров и подсветки упоминаний
        return true;
      });
    }
    if (filters.length && CP.applyFilters(text, filters, false).hidden) return null;
    var giveHit = (S.mark_any || markWords.length) && markHit(text);
    if (S.mark_only && !giveHit) return null;

    var color = nickColor(tags, login);
    var line = CP.el("div", "chat_line");
    line.setAttribute("data-id", tags.id || "");
    line.setAttribute("data-user-id", uid);
    line.setAttribute("data-nick", login);
    line.setAttribute("data-time", String(Date.now()));
    if (shared) line.setAttribute("data-room", srcRoom);
    if (tags["first-msg"] === "1" && S.first_message) line.classList.add("first-message");
    if (tags["msg-id"] === "highlighted-message" && S.highlight) line.classList.add("highlighted-message");

    if (replyTo && S.replies) {
      var rp = CP.el("div", "reply");
      rp.appendChild(CP.el("span", "reply-icon", "↩ "));
      var body = tags["reply-parent-msg-body"] || "";
      // «@ник:» одним куском: обводка отдельного «: …» ложилась на последнюю
      // букву ника («@legendaafk:», стенд 27.09).
      rp.appendChild(CP.el("span", "reply-name", "@" + pickName(replyDisplay, replyLogin) + (body ? ":" : "")));
      if (body) rp.appendChild(CP.el("span", "reply-body", " " + (body.length > 80 ? body.slice(0, 80) + "…" : body)));
      line.appendChild(rp);
    }

    line._cp = { text: full, skip: skip, tags: tags, uid: uid, login: login, color: color, action: !!action,
                 ver: dataVer, shared: !!shared, early: D.early, late: lateVer };
    if (giveHit) { line.classList.add("give-hit"); line.appendChild(CP.el("span", "give-mark", "✓")); }
    line.appendChild(userInfoEl(line._cp));
    line.appendChild(messageEl(line));

    if (S.highlight_mentions && D.ch) {
      var low = text.toLowerCase();
      // На Kick упоминают по нику (он может отличаться от имени в адресе канала).
      var dn = String(D.ch.display_name || "").toLowerCase();
      if (low.indexOf("@" + D.ch.login) >= 0 || (dn && low.indexOf("@" + dn) >= 0)) line.classList.add("mention-highlight");
    }
    if (S.sms) smsColors(line, color);
    if (uid) D.lookup7tv(uid);
    return line;
  }

  return { configure: configure, build: build, badgeImg: badgeImg, render: render, refreshStale: refreshStale, fit: fit,
           tokenize: tokenize, nickColor: nickColor, paintNick: paintNick, twemojiUrl: twemojiUrl,
           dupeTail: dupeTail, pickName: pickName };
})();

/* Общий чат: одно сообщение приходит по разу из каждого канала сессии. */
(function () {
  var seen = new CP.LRU(500);
  CP.Msg.seenSource = function (id) {
    if (seen.has(id)) return true;
    seen.set(id, 1);
    return false;
  };
  var avatars = new CP.LRU(50), asking = {};
  CP.Msg.sourceAvatar = function (roomId) {
    var a = avatars.get(roomId);
    if (a !== undefined) return a;
    if (!asking[roomId]) {
      asking[roomId] = 1;
      CP.fetchJSON(CP.OWN + "/twitch/users?id=" + encodeURIComponent(roomId)).then(function (d) {
        var u = d && d.users && d.users[0];
        avatars.set(roomId, u ? u.avatar : "");
        delete asking[roomId];
      });
    }
    return "";
  };
})();

/* ==== src/overlay/30_render.js ==== */
/* Отрисовка: вставка строк, уборка, застывание старых анимаций, бюджет кадра.
 *
 * ⚠️Отличия от исходника (всё ради нагрузки на OBS):
 *  • вставка пачкой раз в кадр (requestAnimationFrame), а не таймером 200 мс
 *    с замером высоты скрытого блока (тот заставлял браузер пересчитывать
 *    раскладку всей страницы);
 *  • ушедшие за край строки убирает IntersectionObserver — без замеров в JS;
 *  • появление — transform/opacity, а не анимация высоты через jQuery;
 *  • «анимировать последние N»: старые эмоуты и гифки застывают на первом
 *    кадре (статичные версии есть у 7TV, BTTV, Twitch, GIPHY);
 *  • бюджет кадра: при перегрузке по очереди гасим тяжёлое.
 */
CP.Render = (function () {
  var S = null, box = null, info = null;
  var queue = [], rafId = 0, toId = 0;
  var io = null, ro = null;
  var perfLevel = 0;

  function init(settings) {
    S = settings;
    box = document.getElementById("chat_container");
    info = document.getElementById("info_text");
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(onVisibility, { root: null, threshold: 0 });
    }
    if ("ResizeObserver" in window) ro = new ResizeObserver(onResize);
    setInterval(tick, 1000);
    watchVisibility();
    if (S.perf_auto) startPerfMonitor();
  }

  function onVisibility(entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) return;
      var r = en.boundingClientRect, root = en.rootBounds;
      if (!root) return;
      // Ушла за верх (обычный режим) или за низ (новые сверху) — не нужна.
      var gone = S.invert ? r.top >= root.bottom : r.bottom <= root.top;
      if (gone) removeLine(en.target);
    });
  }

  function removeLine(el) {
    if (io) io.unobserve(el);
    if (ro) ro.unobserve(el);
    if (el.parentNode) el.parentNode.removeChild(el);
  }

  /* ---- Целые пиксели (16.11, владелец: «чат и элементы прыгают на пиксель-другой») ----
   * Высота строки у браузера дробная: строка со смайликом — 30,5 px при обычных 30, строка ответа —
   * ещё +18,2 px, свой шрифт или масштаб — любая доля. Чат прижат к низу, и с каждым новым
   * сообщением все строки сдвигались на нецелое число пикселей: буквы браузер ставит на целый
   * пиксель, картинки — по-своему, и бейджи со смайликами «ходили» относительно текста на пиксель.
   * Теперь каждая строка добирается до целого числа пикселей ЭКРАНА (с учётом масштаба) нижним
   * отступом (--snap, overlay.css). Высоту сообщает ResizeObserver — после раскладки и до
   * отрисовки, без замеров в скрипте и без лишнего пересчёта; он же зовёт, когда строка изменилась
   * позже (догрузилась гифка, пришёл пейнт, сменился шрифт, сузили источник). */
  function snap(l, h, sc) {
    var px = h * sc;
    // Браузер считает раскладку в 1/64 px и лишнее отбрасывает — отступ даём сразу в этих долях:
    // при масштабе 1 высота с отступом выходит целой точно, без накопления ошибки от строки к строке.
    var m = Math.round((Math.ceil(px - 0.01) - px) / sc * 64) / 64;
    if (m < 0.01) m = 0;
    if (Math.abs((l._snap || 0) - m) < 0.004) return;
    l._snap = m;
    if (m) l.style.setProperty("--snap", m.toFixed(6) + "px");
    else l.style.removeProperty("--snap");
  }
  var pend = null;                    // доезд, ждущий целых высот: {ref, top, dur, n}
  function onResize(entries) {
    var sc = S.scale || 1;
    for (var i = 0; i < entries.length; i++) {
      var en = entries[i], l = en.target;
      if (!l.isConnected) continue;
      var bb = en.borderBoxSize;
      bb = bb && (bb[0] || bb);
      var h = bb ? bb.blockSize : l.getBoundingClientRect().height / sc;
      var w = bb ? bb.inlineSize : en.contentRect.width;
      if (!h) continue;
      // Источник сузили или расширили — длинный ник с пейнтом раскладываем заново (20_message.js).
      if (l._w && Math.abs(l._w - w) > 0.5 && l._cp && l._cp.painted) fitSoon(l, true);
      l._w = w;
      snap(l, h, sc);
    }
    if (pend) {
      var p = pend;
      pend = null;
      if (p.ref.isConnected) startGlide(p.top - refTop(p.ref), p.dur, p.n);
      else stopGlide();
    }
  }
  /* Сменили размер, масштаб или шрифт — пересчитать отступы всех строк (наблюдатель сообщает
   * высоту заново при повторной подписке). */
  function resnap() {
    if (!ro || !box) return;
    Array.prototype.forEach.call(box.children, function (l) { ro.unobserve(l); ro.observe(l); });
  }
  /* Ник строки пересобран или изменилась ширина — проверить, влезает ли ник с пейнтом (одним
   * проходом в ближайшем кадре: замеры — пачкой). again — ник уже разложен, собрать заново. */
  var fitQ = [], fitRaf = 0;
  function fitSoon(l, again) {
    if (again) l._refit = true;
    if (fitQ.indexOf(l) < 0) fitQ.push(l);
    if (!fitRaf) fitRaf = requestAnimationFrame(runFit);
  }
  function runFit() {
    fitRaf = 0;
    var q = fitQ;
    fitQ = [];
    q.forEach(function (l) {
      if (!l.isConnected) return;
      var again = l._refit;
      l._refit = false;
      CP.Msg.fit(l, again);
    });
  }

  /* Добавить строку (отрисуется в ближайшем кадре). */
  function push(line) {
    queue.push(line);
    if (!rafId) rafId = requestAnimationFrame(flush);
    // В скрытом источнике кадров может не быть — не держим очередь вечно.
    if (!toId) toId = setTimeout(flush, 300);
  }

  /* «Сообщения выезжают к центру» (center_slide): новая строка въезжает
   * справа к своему месту и проявляется; остальные сдвигаются сразу — как в
   * примере владельца (25.09). Под поток чата:
   *  • спокойно — 320 мс, пачка из одного кадра выезжает лесенкой (45 мс);
   *  • больше 6 строк в секунду — 200 мс, без лесенки (не копим очередь);
   *  • больше 15 в секунду — сразу, без выезда: читать всё равно нельзя, а
   *    десятки одновременных движений только грузят OBS.
   * Пока чат спрятан (заставка подключения, история при запуске) — без
   * выезда. Двигаются только transform и opacity. */
  var arrivals = [];
  /* Поток чата: строк в секунду за последние 2 с (для выезда и плавности). */
  function noteArrivals(n) {
    var now = Date.now();
    for (var i = 0; i < n; i++) arrivals.push(now);
    while (arrivals.length && arrivals[0] < now - 2000) arrivals.shift();
  }
  function rate() { return arrivals.length / 2; }
  function slidePlan() {
    var r = rate();
    if (r > 15 || document.body.classList.contains("cp-chat-wait")) return null;
    return r > 6 ? { dur: 200, step: 0 } : { dur: 320, step: 45 };
  }

  /* ---- Плавность (smooth, 1–10) ----
   * Новая пачка сообщений сдвигает раскладку сразу, а чат визуально остаётся на месте и «доезжает»:
   * двигается ОДИН transform всего контейнера (работа видеокарты, без пересчёта раскладки и
   * перерисовки текста), в спокойном чате новая строка ещё и проявляется.
   *
   * 🔴27.11.2026 — переделано (владелец: «при очень-очень быстром чате чат дёргается и выглядит
   * отвратительно», плавность 5). Замер стендом (`_memstudy/deploy/smooth_1127`) нашёл три причины:
   *  1. каждый доезд начинался заново с быстрого старта и тормозил до нуля — в потоке скорость
   *     пульсировала (шаги кадров 17, 55, 31, 8, 2, 0, 0, 17… вместо ровных);
   *  2. перезапущенная анимация первый кадр стоит на месте (браузер назначает ей время старта только
   *     со следующего кадра) — при сообщении на каждом кадре чат не ехал вовсе, отставание копилось
   *     до половины экрана и сбрасывалось скачками;
   *  3. быстрее 40 строк/с плавность молча выключалась — у порога чат прыгал между двумя видами
   *     движения, а недоехавший доезд при этом не отменялся.
   * Теперь доезд — «пружина без колебаний»: x(t) = (A + B·t)·e^(−w·t). Новая пачка продолжает движение
   * с того места И С ТОЙ ЖЕ СКОРОСТЬЮ, с какой чат ехал (место и скорость считаем по формуле — они
   * известны точно), время старта задаём сами (кадр не теряется). В ровном потоке это ровная
   * прокрутка, в спокойном чате — мягкий доезд на длительность уровня; порогов и смены режимов нет.
   *  • жёсткость w — по уровню (6,2 ÷ длительность уровня); в быстром потоке больше — чтобы новые
   *    строки отставали от края не больше ~3,5 строки (и 22% высоты источника);
   *  • подъезжаем к месту быстрее, чем пружина успевает остановить, — жёстче пружина на этот
   *    отрезок: перелёта и возврата не бывает;
   *  • отставание не больше половины высоты источника (пачка истории после обрыва связи доезжает
   *    с середины, а не из-за края);
   *  • без движения: уровень 1, заставка подключения и история при запуске (cp-chat-wait),
   *    источник скрыт, ступень 3 экономии, «меньше движения» в системе. */
  var GLIDE_MS = [0, 110, 160, 210, 260, 320, 390, 470, 560, 680];
  var glide = null;                   // идущий доезд: {a, A, B, w, t0, T} — px, px/с, 1/с, мс
  var pxLog = [];                     // [время, px] сдвигов за последнюю секунду — скорость потока
  var lineEma = 0;                    // обычная высота строки, px экрана
  var reduceMotion = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

  /* Длительность доезда по уровню, мс; 0 — сейчас без движения. */
  function glideBase() {
    var base = GLIDE_MS[CP.clamp(Math.round(+S.smooth || 5), 1, 10) - 1];
    if (!base || hidden || reduceMotion || perfLevel >= 3 || !box.animate ||
        document.body.classList.contains("cp-chat-wait")) return 0;
    return base;
  }
  /* Время кадра — по тем же часам, по которым браузер ведёт анимации. */
  function animNow() {
    var tl = document.timeline, t = tl ? tl.currentTime : null;
    return typeof t === "number" ? t : performance.now();
  }
  /* Где чат сейчас в пути и с какой скоростью едет (px и px/с, по формуле доезда). */
  function glideState(now) {
    var g = glide;
    if (!g) return { x: 0, v: 0 };
    var s = Math.max(0, now - g.t0);
    if (s >= g.T) return { x: 0, v: 0 };
    s /= 1000;
    var e = Math.exp(-g.w * s), p = g.A + g.B * s;
    return { x: p * e, v: (g.B - g.w * p) * e };
  }
  /* Сдвиг, который сейчас НАРИСОВАН (px экрана): по нему из места строки на экране получаем её место
   * в раскладке. */
  function glideOffset() {
    if (!glide) return 0;
    var m = /matrix\(([^)]+)\)/.exec(getComputedStyle(box).transform || "");
    return m ? parseFloat(m[1].split(",")[5]) || 0 : 0;
  }
  /* Место строки без учёта идущего доезда (px экрана). */
  function refTop(el) { return el.getBoundingClientRect().top - glideOffset(); }
  function stopGlide() {
    if (glide) glide.a.cancel();
    glide = null;
  }
  /* 🔴Доезд — только по ЦЕЛЫМ пикселям (16.11, владелец: «чат будто плывёт, и за ним плывут тени»):
   * на дробных позициях слой чата рисуется со сглаживанием между пикселями — буквы, обводка и тень
   * размываются. Путь — лесенка: каждый кадр чат стоит ровно на пикселе и выглядит как в покое.
   * Ступеньки ставим по сетке времени: первая через 1 мс, каждая следующая на 5% реже (в начале
   * пути, где скорость большая и где доезд чаще всего перебивает следующая пачка, — точность до
   * 1–2 мс; в медленном хвосте — по ступеньке на пиксель). Это 40–80 ступенек на доезд, а не
   * сотни: перезапуск стоит ~0,1 мс даже на каждом кадре. */
  function glideFrames(g, sc) {
    var times = [0], vals = [Math.round(g.A)], last = vals[0];
    var t = 0, dt = 1, s, x, q;
    while (t < 4000) {
      t += dt;
      dt *= 1.05;
      s = t / 1000;
      x = (g.A + g.B * s) * Math.exp(-g.w * s);
      if (Math.abs(x) < 0.5) break;
      q = Math.round(x);
      if (q !== last) { times.push(t); vals.push(q); last = q; }
    }
    g.T = t;
    var frames = [];
    for (var i = 0; i < times.length; i++) {
      frames.push({ transform: "translateY(" + vals[i] + "px)" + sc, offset: times[i] / t, easing: "steps(1, end)" });
    }
    frames.push({ transform: "translateY(0px)" + sc, offset: 1 });
    return frames;
  }
  /* moved — на сколько (px экрана) сдвинулось содержимое: >0 — вверх (новые снизу), <0 — вниз (новые
   * сверху); n — сколько строк добавилось. Чат ставим туда, где его видели, и ведём на место, не
   * теряя набранной скорости. */
  function startGlide(moved, base, n) {
    if (!base) { stopGlide(); return; }
    if (!moved) return;                                 // раскладка на месте — идущий доезд продолжается
    var now = animNow(), st = glideState(now);
    // Предел отставания: одиночная большая пачка (история после обрыва связи) доезжает с середины источника, а не
    // из-за края; залп посреди идущей прокрутки (15 сообщений за 0,1 с) — до целого экрана: быстрая прокрутка
    // лучше скачка.
    var am = Math.abs(moved), H = window.innerHeight, cap = Math.abs(st.x) > 1 ? H : H * 0.5;
    // Скорость потока: px за последнюю секунду. Обычная высота строки — для предела отставания.
    pxLog.push([now, am]);
    while (pxLog.length && pxLog[0][0] < now - 1000) pxLog.shift();
    var V = 0, Vq = 0, i;
    for (i = 0; i < pxLog.length; i++) {
      V += pxLog[i][1];
      if (pxLog[i][0] >= now - 250) Vq += pxLog[i][1];
    }
    V = Math.max(V, Vq * 4);                            // наплыв начался только что — секунда ещё «не знает»
    if (n > 0) lineEma = lineEma ? lineEma * 0.8 + am / n * 0.2 : am / n;
    var lag = Math.max(24, Math.min(H * 0.22, Math.max(48, lineEma * 3.5)));
    var x0 = CP.clamp(st.x + moved, -cap, cap), v0 = st.v;
    if (Math.abs(x0) < 0.5) { stopGlide(); return; }
    // Жёсткость: по уровню; под поток (отставание в ровном потоке = 2·V/w); и чем дальше отстали — тем жёстче
    // (как корень: резкий наплыв догоняем быстрее, но без рывка скорости — замеры стенда, варианты 0–3).
    var w0 = 6200 / base;
    var w = Math.max(w0 * Math.max(1, Math.sqrt(Math.abs(x0) / lag)), 2 * V / lag);
    if (v0 * x0 > 0) v0 = 0;                            // ехали «от места» (сменилось направление) — с нуля
    if (-v0 / x0 > w) w = -v0 / x0;                     // иначе проскочили бы место и вернулись
    var g = { a: null, A: x0, B: v0 + w * x0, w: w, t0: now, T: 0 };
    var frames = glideFrames(g, " scale(" + (S.scale || 1) + ")");    // scale — основной transform контейнера
    var old = glide && glide.a;
    var a = box.animate(frames, { duration: g.T, easing: "linear" });
    // Время старта — этот кадр. Без этого анимация первый кадр стоит на месте, и в быстром чате
    // (перезапуск на каждом кадре) чат не ехал бы совсем.
    try { if (document.timeline && typeof document.timeline.currentTime === "number") a.startTime = now; } catch (e) { /* старый браузер */ }
    if (old) old.cancel();
    g.a = a;
    glide = g;
    a.onfinish = function () { if (glide === g) glide = null; };
  }
  function slideDone(e) {
    if (e.target !== this || e.animationName !== "cp-slide-in") return;
    this.classList.remove("slide-in");            // слой больше не нужен
    this.style.removeProperty("--slide-dur");
    this.style.removeProperty("--slide-delay");
    this.removeEventListener("animationend", slideDone);
  }
  /* Проявилась (или прервана ступенью 3 экономии) — класс долой: иначе снятие
   * cp-noanim заново проиграло бы появление всех строк на экране разом. */
  function smoothDone(e) {
    if (e.target !== this || e.animationName !== "cp-smooth-in") return;
    this.classList.remove("smooth-in");
    this.style.removeProperty("--smooth-dur");
    this.removeEventListener("animationend", smoothDone);
    this.removeEventListener("animationcancel", smoothDone);
  }

  function flush() {
    cancelAnimationFrame(rafId); rafId = 0;
    clearTimeout(toId); toId = 0;
    if (!queue.length) return;
    var batch = queue;
    queue = [];
    // Собрана до полной загрузки смайликов/бейджей (10_data.js, D.early), а
    // досылка прошла, пока строка ждала кадра, — дорисовать перед показом.
    batch.forEach(function (l) { if (l._cp && l._cp.early) CP.Msg.refreshStale(l); });
    var frag = document.createDocumentFragment();
    noteArrivals(batch.length);
    var slide = S.center_slide ? slidePlan() : null;
    var dur = glideBase();
    // Проявление новой строки: в спокойном чате — 90% доезда; в потоке короче (1,5 с ÷ строк/с — одновременно
    // проявляются одна-две строки, а не десятки лишних слоёв для видеокарты OBS), короче двух кадров — без него:
    // строка всё равно въезжает из-за края. Без порога: длительность меняется плавно.
    var fadeIn = dur ? Math.round(Math.min(dur * 0.9, 1500 / Math.max(rate(), 0.1))) : 0;
    if (fadeIn < 34) fadeIn = 0;
    batch.forEach(function (l, i) {
      if (slide) {
        l.classList.add("slide-in");
        l.style.setProperty("--slide-dur", slide.dur + "ms");
        if (slide.step && i) l.style.setProperty("--slide-delay", Math.min(i, 5) * slide.step + "ms");
        l.addEventListener("animationend", slideDone);
      } else if (S.animate && !S.center_slide) {
        l.classList.add("animate");
      } else if (fadeIn) {
        // Плавность: строка проявляется, пока чат доезжает (своё появление у
        // «Плавного появления» и выезда к центру — не мешаем им).
        l.classList.add("smooth-in");
        l.style.setProperty("--smooth-dur", fadeIn + "ms");
        l.addEventListener("animationend", smoothDone);
        l.addEventListener("animationcancel", smoothDone);
      }
    });
    // Опорная строка — та, что была крайней со стороны новых: насколько она
    // сдвинулась после вставки, настолько и сдвинулся весь видимый чат (с
    // отступами, пузырями SMS и масштабом — меряем экран, а не считаем).
    var ref = dur ? (S.invert ? box.firstElementChild : box.lastElementChild) : null;
    if (!dur) stopGlide();           // плавность выключилась посреди доезда — чат сразу на месте
    var before = ref ? refTop(ref) : 0;
    (S.invert ? batch.slice().reverse() : batch).forEach(function (l) {
      frag.appendChild(l);
    });
    if (S.invert) box.insertBefore(frag, box.firstChild); else box.appendChild(frag);
    batch.forEach(function (l) { if (io) io.observe(l); if (ro) ro.observe(l); });
    trim();
    // Длинный ник с пейнтом, не влезающий в строку, — разложить по строкам до замеров высоты
    // (20_message.js, fit). Замер раскладки — только если в пачке есть ник с пейнтом.
    batch.forEach(function (l) { if (l._cp && l._cp.painted && l.isConnected) CP.Msg.fit(l); });
    if (ref && ref.isConnected) {
      // Доезд стартует, когда строки добраны до целых пикселей (onResize — в этом же кадре, до
      // отрисовки): сдвиг получается целым, без скачка на долю пикселя в начале.
      if (!ro) startGlide(before - refTop(ref), dur, batch.length);
      else if (pend && pend.ref.isConnected) { pend.dur = dur; pend.n += batch.length; }
      else pend = { ref: ref, top: before, dur: dur, n: batch.length };
    } else if (ref) {
      stopGlide();                   // опорная строка ушла (пачка больше всего чата) — без доезда
    }
    freezeOld();
  }

  function lines() { return box.children; }

  /* Последние n строк на экране (для перерисовки, когда смайлики пришли позже). */
  function recent(n) {
    var ls = Array.prototype.slice.call(lines());
    return S.invert ? ls.slice(0, n) : ls.slice(-n);
  }

  function trim() {
    var max = S.max_lines || 60;
    var ls = lines();
    while (ls.length > max) removeLine(S.invert ? ls[ls.length - 1] : ls[0]);
  }

  /* Застывание старых анимаций. Проходим только ещё не застывшие строки. */
  var gifLive = null;                 // живой список гифок чата (браузер ведёт его сам)
  function freezeOld() {
    var n = S.animate_last || 0;
    if (perfLevel >= 2) n = n ? Math.min(n, 3) : 3;
    var gifN = S.gif_animate == null ? 3 : S.gif_animate;
    if (perfLevel >= 2) gifN = Math.min(gifN, 1);
    // Нечего застывать (предел не задан, гифок в чате нет) — не обходим строки: в быстром чате это вызывалось
    // на каждом кадре и перебирало весь чат (27.11).
    if (!gifLive) gifLive = box.getElementsByClassName("gif");
    if (!n && !gifLive.length) return;
    var ls = Array.prototype.slice.call(lines());
    if (!S.invert) ls.reverse();                     // от новых к старым
    var gifs = 0;
    ls.forEach(function (l, idx) {
      if (n && idx >= n && !l.classList.contains("frozen")) {
        l.querySelectorAll("img.emote[data-static]").forEach(still);
        l.classList.add("frozen");
      }
      l.querySelectorAll("img.gif").forEach(function (g) {
        gifs++;
        if (gifs > gifN) still(g);
      });
    });
  }
  function still(img) {
    var s = img.getAttribute("data-static");
    // Отметка, а не сравнение адресов: на зеркале 7TV img.src ≠ data-static.
    if (!s || img.getAttribute("data-still")) return;
    img.setAttribute("data-still", "1");
    CP.Stv.watch(img, s);        // застывший кадр 7TV — тоже с подстраховкой зеркалом
  }

  /* Раз в секунду: исчезновение по времени (fade). */
  function tick() {
    if (!S.fade) return;
    var edge = Date.now() - S.fade * 1000;
    Array.prototype.slice.call(lines()).forEach(function (l) {
      if (l.classList.contains("fading")) return;
      if (+l.getAttribute("data-time") < edge) {
        l.classList.add("fading");
        setTimeout(function () { removeLine(l); }, 600);
      }
    });
  }

  /* Модерация: удалённые и забаненные пропадают с экрана. */
  /* 27.11 (замер на живых каналах, `_memstudy/deploy/smooth_1127/live.py`): строка, удалённая модератором, исчезала
   * мгновенно, и весь чат над ней проваливался на её высоту — в большом чате с модераторами и ботами это рывки по
   * 30–90 px несколько раз в минуту. Теперь строка схлопывается (высота по целым пикселям + растворение), соседние
   * смыкаются плавно. soft=false (очистка чата) и всё, что без движения (уровень 1, источник скрыт, ступень 3
   * экономии), — сразу, как раньше. Замеры и запись стилей — двумя проходами: бан с десятком строк не заставляет
   * браузер пересчитывать раскладку на каждой. */
  function removeWhere(fn, soft) {
    var base = soft ? glideBase() : 0, H = window.innerHeight, sc = S.scale || 1, go = [];
    Array.prototype.slice.call(lines()).forEach(function (l) {
      if (!fn(l)) return;
      if (!base) { removeLine(l); return; }
      if (l._gone) return;
      var r = l.getBoundingClientRect();
      if (r.height < 1 || r.bottom <= 0 || r.top >= H) { removeLine(l); return; }
      go.push([l, r.height]);
    });
    queue = queue.filter(function (l) { return !fn(l); });
    if (!go.length) return;
    var dur = Math.round(CP.clamp(base * 0.8, 120, 280));
    go.forEach(function (g) {
      var l = g[0], st = l.style;
      l._gone = true;
      if (ro) ro.unobserve(l);                           // добор до целого пикселя схлопыванию не нужен
      st.boxSizing = "border-box";
      st.overflow = "hidden";
      st.height = (g[1] / sc).toFixed(3) + "px";
    });
    void box.offsetHeight;                               // стартовая точка переходов — одним пересчётом
    go.forEach(function (g) {
      var l = g[0], st = l.style, n = Math.max(1, Math.round(g[1]));
      var tf = dur + "ms steps(" + n + ", end)";
      st.transition = "height " + tf + ", padding-top " + tf + ", padding-bottom " + tf + ", margin-top " + tf +
                      ", margin-bottom " + tf + ", opacity " + Math.round(dur * 0.6) + "ms linear";
      st.height = st.paddingTop = st.paddingBottom = st.marginTop = st.marginBottom = "0px";
      st.opacity = "0";
      setTimeout(function () { removeLine(l); }, dur + 50);
    });
  }
  /* Блок, чей размер стал известен после показа строки (гифка догрузилась), раскрывается плавно: высота по целым
   * пикселям за время схлопывания. Строка ещё не показана, чат без движения или блок пуст — раскрыт сразу. */
  function unfold(wrap) {
    var st = wrap.style, line = wrap.closest ? wrap.closest(".chat_line") : null;
    function open() { st.transition = ""; st.height = ""; st.overflow = ""; }
    var base = line && line.isConnected && line.parentNode === box && !line._gone ? glideBase() : 0;
    var h = base ? wrap.scrollHeight : 0;
    if (h < 2) { open(); return; }
    var dur = Math.round(CP.clamp(base * 0.8, 120, 280));
    st.transition = "height " + dur + "ms steps(" + Math.max(1, Math.round(h * (S.scale || 1))) + ", end)";
    st.height = h + "px";
    setTimeout(open, dur + 50);
  }
  function removeById(id) { removeWhere(function (l) { return l.getAttribute("data-id") === id; }, true); }
  function removeByUser(uid) { removeWhere(function (l) { return l.getAttribute("data-user-id") === uid; }, true); }
  function clearAll() { removeWhere(function () { return true; }, false); }

  /* Схлопывание одинаковых подряд: вместо новой строки — «×N» у прошлой. */
  function collapse(line) {
    if (!S.collapse_spam) return false;
    // Пробелы — одним: повтор из нескольких слов Chatterino и DankChat
    // пропускают через Twitch, удваивая пробел («а  б»), — это тот же повтор.
    var key = ((line.querySelector(".message") || {}).textContent || "").replace(/\s+/g, " ").trim();
    if (!key) {
      key = Array.prototype.map.call(line.querySelectorAll(".message img"), function (i) { return i.alt; }).join(" ");
    }
    if (!key) return false;
    var ls = lines();
    for (var k = 0; k < Math.min(6, ls.length); k++) {
      var l = S.invert ? ls[k] : ls[ls.length - 1 - k];
      if (l.getAttribute("data-key") === key && Date.now() - +l.getAttribute("data-time") < 30000) {
        var c = l.querySelector(".spam-count");
        if (!c) { c = CP.el("span", "spam-count"); l.appendChild(c); l.setAttribute("data-count", "1"); }
        var n = +l.getAttribute("data-count") + 1;
        l.setAttribute("data-count", String(n));
        l.setAttribute("data-time", String(Date.now()));
        c.textContent = " ×" + n;
        return true;
      }
    }
    line.setAttribute("data-key", key);
    return false;
  }

  /* Короткое служебное сообщение внизу. */
  var infoTimer = 0;
  function say(text, ms) {
    if (!info) return;
    info.textContent = text;
    info.classList.add("show");
    clearTimeout(infoTimer);
    if (ms !== 0) infoTimer = setTimeout(function () { info.classList.remove("show"); }, ms || 4000);
  }

  /* Источник скрыт в OBS или вкладка не видна — анимации на паузу. */
  var hidden = false;
  function setHidden(h) {
    hidden = h;
    document.body.classList.toggle("cp-paused", h);
    if (CP.Tts) CP.Tts.pause(h);
  }
  function watchVisibility() {
    window.addEventListener("obsSourceVisibleChanged", function (e) {
      setHidden(!(e && e.detail && e.detail.visible));
    });
    document.addEventListener("visibilitychange", function () {
      setHidden(document.visibilityState === "hidden");
    });
  }

  /* Бюджет кадра: раз в 15 с меряем 60 кадров. Больше четверти опоздавших
   * (>1.6× обычного кадра) два замера подряд — шаг вниз; 5 минут спокойно —
   * шаг обратно. Шаги: 1 — без теней пейнтов; 2 — анимируются только
   * последние 3 строки и 1 гифка; 3 — без движения эффектов и пейнтов. */
  function startPerfMonitor() {
    var bad = 0, calmSince = Date.now();
    function sample() {
      if (hidden) return setTimeout(sample, 15000);
      var times = [], last = 0;
      function frame(t) {
        if (last) times.push(t - last);
        last = t;
        if (times.length < 60) return requestAnimationFrame(frame);
        var sorted = times.slice().sort(function (a, b) { return a - b; });
        var med = sorted[Math.floor(sorted.length / 2)] || 16;
        var late = times.filter(function (d) { return d > med * 1.6 + 4; }).length / times.length;
        if (late > 0.25) {
          bad++;
          if (bad >= 2 && perfLevel < 3) { setPerf(perfLevel + 1); bad = 0; calmSince = Date.now(); }
        } else {
          bad = 0;
          if (perfLevel > 0 && Date.now() - calmSince > 300000) { setPerf(perfLevel - 1); calmSince = Date.now(); }
        }
        setTimeout(sample, 15000);
      }
      requestAnimationFrame(frame);
    }
    setTimeout(sample, 20000);
  }
  function setPerf(level) {
    perfLevel = level;
    document.body.classList.toggle("cp-noshadow", level >= 1);
    document.body.classList.toggle("cp-noanim", level >= 3);
    if (level >= 2) Array.prototype.forEach.call(lines(), function (l) { l.classList.remove("frozen"); });
    freezeOld();
    if (window.console) console.info("chat: бюджет кадра — ступень " + level);
  }

  return { init: init, push: push, removeById: removeById, removeByUser: removeByUser,
           clearAll: clearAll, collapse: collapse, say: say, freezeOld: freezeOld, recent: recent,
           resnap: resnap, fitSoon: fitSoon, unfold: unfold,
           perf: function () { return perfLevel; }, setPerf: setPerf };
})();

/* ==== src/overlay/35_splash.js ==== */
/* Заставка подключения: по центру — аватарка канала и его имя (как на Twitch).
 *
 *  • подключение и переподключение — вокруг аватарки крутятся кружочки, чат
 *    спрятан (при обрыве заставка встаёт ВМЕСТО чата);
 *  • вошли в канал — кружочки схлопываются за аватарку, вокруг появляется
 *    зелёное кольцо; через миг заставка плавно уходит, и появляется чат.
 * Вместо прежних строк «Подключаюсь к #…» / «Чат подключён» / «Нет связи…».
 *
 * ⚠️Нагрузка: двигаются только transform и opacity; кружочки крутятся, только
 * пока заставка на экране; спрятанная заставка — display: none, ноль работы.
 * ⚠️Короткий обрыв (переподключились быстрее GRACE) заставку не показывает —
 * чат не мигает. Кружочки крутятся хотя бы MIN_SPIN, иначе при быстром
 * подключении успех промелькнул бы незаметно.
 */
CP.Splash = (function () {
  var GRACE = 2000, MIN_SPIN = 700, HOLD = 400, OUT = 550, DOTS = 8;   // HOLD 900 → 400 (владелец 30.09: чат быстрее)
  var el = null, img = null, letter = null, nameEl = null, note = null;
  var state = "idle";               // idle | spin | done | out
  var shownAt = 0, timers = [], graceT = 0, avatarUrl = "";
  var kick = false;
  var yt = false;                   // канал YouTube (18.11) — красные кружочки (sp-youtube)                 // канал Kick — зелёные кружочки (sp-kick)

  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clearT() { timers.forEach(clearTimeout); timers = []; }

  function build() {
    if (el) return;
    el = CP.el("div", "cp-splash");
    el.setAttribute("aria-hidden", "true");
    var stage = CP.el("div", "sp-stage");
    var orbit = CP.el("div", "sp-orbit");
    var ring = CP.el("div", "sp-ring");
    for (var i = 0; i < DOTS; i++) {
      var d = CP.el("i");
      d.style.transform = "rotate(" + (i * 360 / DOTS) + "deg) translateY(calc(var(--sp-av) * -0.68))";
      d.style.opacity = String(1 - i * 0.1);           // «хвост» кометы
      ring.appendChild(d);
    }
    orbit.appendChild(ring);
    var ok = CP.el("div", "sp-ok");
    var av = CP.el("div", "sp-avatar");
    letter = CP.el("span", "sp-letter");
    img = document.createElement("img");
    img.alt = "";
    img.decoding = "async";
    img.onload = function () { av.classList.add("sp-has-img"); };
    img.onerror = function () { av.classList.remove("sp-has-img"); };
    av.appendChild(letter);
    av.appendChild(img);
    stage.appendChild(orbit);
    stage.appendChild(ok);
    stage.appendChild(av);
    nameEl = CP.el("div", "sp-name");
    note = CP.el("div", "sp-note");
    note.style.display = "none";
    el.appendChild(stage);
    el.appendChild(nameEl);
    el.appendChild(note);
    document.body.appendChild(el);
  }

  function chatShown(on) { document.body.classList.toggle("cp-chat-wait", !on); }

  /* Показать крутящиеся кружочки (подключение / переподключение). */
  function spin() {
    build();
    clearT();
    clearTimeout(graceT);
    graceT = 0;
    chatShown(false);
    if (CP.Showcase) CP.Showcase.hide();        // показ нового смайлика — после заставки
    if (state === "spin") return;
    var fresh = state === "idle";
    state = "spin";
    shownAt = Date.now();
    el.className = "cp-splash sp-on sp-spin" + (kick ? " sp-kick" : "") + (yt ? " sp-youtube" : "");
    if (fresh) {
      void el.offsetWidth;                       // стартовая точка плавного появления
      el.classList.add("sp-vis");
    } else {
      el.classList.add("sp-vis");
    }
  }

  /* Начало подключения: login — из ссылки (имя и аватарку уточнит channel()).
   * Пояснение о сбое не трогаем: при повторе оно остаётся до ответа канала.
   * Канал Kick («kick:имя», 15.11) — кружочки фирменного зелёного Kick (владелец). */
  function connecting(login) {
    build();
    var c = CP.chan(login);
    kick = c.platform === "kick";
    yt = c.platform === "youtube";
    el.classList.toggle("sp-kick", kick);
    el.classList.toggle("sp-youtube", yt);
    if (!nameEl.textContent) {
      nameEl.textContent = c.name;
      letter.textContent = String(c.name || "?").charAt(0).toUpperCase();
    }
    spin();
  }

  /* Данные канала с Twitch или Kick: имя как на площадке (регистр) и аватарка. */
  function channel(ch) {
    if (!ch) return;
    build();
    // Какой ник — по настройке «Какой ник показывать», как в строках чата
    // (до 27.09 локализованное имя шло «имя (логин)»).
    var name = CP.Msg.pickName(ch.display_name, ch.login);
    if (name) {
      nameEl.textContent = name;
      letter.textContent = name.charAt(0).toUpperCase();
    }
    if (ch.avatar && ch.avatar !== avatarUrl &&
        /^https:\/\/(static-cdn\.jtvnw\.net|files\.kick\.com|kick\.com|yt[34]\.ggpht\.com|yt[34]\.googleusercontent\.com)\//.test(ch.avatar) && CP.safeImg(ch.avatar)) {
      avatarUrl = ch.avatar;
      img.src = ch.avatar;
    }
    setNote("");                                 // канал нашёлся — сбоя больше нет
  }

  /* Пояснение под именем (канал не найден, нет связи) — только при сбоях. */
  function setNote(text) {
    build();
    note.textContent = text || "";
    note.style.display = text ? "" : "none";
  }

  /* Вошли в канал: кружочки схлопываются, зелёное кольцо, заставка уходит. */
  function connected() {
    clearTimeout(graceT);
    graceT = 0;
    if (state !== "spin") {
      // Обрыв был короче GRACE — заставку и не показывали.
      if (state === "idle") chatShown(true);
      return;
    }
    setNote("");
    var wait = Math.max(0, MIN_SPIN - (Date.now() - shownAt));
    clearT();
    later(function () {
      state = "done";
      el.classList.add("sp-done");
      // Кружочки уже за аватаркой — вращение больше не нужно.
      later(function () { el.classList.remove("sp-spin"); }, 500);
      later(function () {
        state = "out";
        el.classList.add("sp-out");
        chatShown(true);
        later(function () {
          state = "idle";
          el.className = "cp-splash" + (kick ? " sp-kick" : "") + (yt ? " sp-youtube" : "");
        }, OUT);
      }, HOLD);
    }, wait);
  }

  /* Связь с чатом оборвалась: после паузы GRACE — заставка вместо чата.
   * now — чат уже стоит много секунд (соединение зависло, 00_irc.js
   * _stalled): заставка сразу, без паузы (просьба владельца 26.09). */
  function lost(now) {
    if (now) { spin(); return; }
    if (state === "spin" || graceT) return;
    graceT = setTimeout(function () {
      graceT = 0;
      spin();
    }, GRACE);
  }

  return { connecting: connecting, channel: channel, note: setNote, connected: connected, lost: lost,
           state: function () { return state; } };
})();

/* ==== src/overlay/36_netnote.js ==== */
/* Плашка «связь с Twitch» (25.11.2026, вариант владельца «Строка чата»): сверху чата, в оформлении наших строк
 * событий — подложка, полоса слева, буквы с обводкой как у чата. Только при резервной связи (02_twreserve.js).
 *
 * Плашка — часть виджета: пока она видна, сообщения чата кончаются под ней, а не уходят под неё (владелец 25.11).
 * Для этого чат заранее (prepare, до первых строк — перенос узла перезапустил бы их анимации) кладётся в рамку
 * #cp-clip во весь источник; верх рамки опускается на высоту плашки. Ширина и перенос текста — по источнику,
 * размер — от размера и масштаба чата.
 *
 * Чтобы не раздражать (владелец: «не мигало, не висело постоянно»):
 *  • «нестабильна» — только если сбой длится дольше net_note_delay с; висит net_note_time с и уходит, даже если
 *    сбой продолжается (чат в это время идёт через наш сервер);
 *  • за один сбой — один раз; следующий сбой покажет её не раньше чем через COOLDOWN после прошлой;
 *  • «восстановлена» — только если в этом сбое показывали «нестабильна», и только когда прямая связь проработала
 *    без сбоев 20 с (02_twreserve.js, BACK_MS); висит net_ok_time с (0 — не показывать);
 *  • только плавное появление и исчезновение, без мигания. */
CP.NetNote = (function () {
  var COOLDOWN = 180000;
  var GAP = 6;                   // px между плашкой и чатом
  var S = null, el = null, clip = null;
  var state = "off";             // off | bad | ok — что видно сейчас
  var episode = false;           // идёт сбой (с первого trouble до recovered)
  var shown = false;             // в этом сбое «нестабильна» уже показывали
  var down = false;              // прямая связь сейчас лежит
  var lastBad = -Infinity;       // когда последний раз показывали «нестабильна»
  var pendT = 0, hideT = 0;

  function t(ru, en) { return S && S.lang === "en" ? en : ru; }
  function on() { return !!S && S.reserve !== false && S.net_note !== false; }
  function secs(v, d, lo, hi) { v = +v; return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; }

  var SIG = '<svg class="cp-net-ic" viewBox="0 0 24 24" aria-hidden="true">' +
            '<rect x="2" y="15" width="4" height="6" rx="1"/><rect x="8" y="11" width="4" height="10" rx="1"/>' +
            '<rect x="14" y="7" width="4" height="14" rx="1"/><rect x="20" y="3" width="2.5" height="18" rx="1"/></svg>';

  function configure(s) { S = s; }

  /* Рамка для чата и сама плашка — заранее, пока в чате нет строк. */
  function prepare() {
    if (el) return;
    var box = document.getElementById("chat_container");
    if (!box || !box.parentNode) return;
    clip = document.createElement("div");
    clip.id = "cp-clip";
    box.parentNode.insertBefore(clip, box);
    clip.appendChild(box);
    el = document.createElement("div");
    el.className = "cp-net";
    document.body.appendChild(el);
    // Высота плашки меняется (перенос текста, шрифт, масштаб) — рамка чата следом.
    if (window.ResizeObserver) new ResizeObserver(fit).observe(el);
  }

  function fit() {
    if (!clip) return;
    // По раскладке, а не по экрану: пока плашка въезжает, её сдвигает transform — рамка встаёт сразу на место.
    clip.style.top = state === "off" ? "0px" : Math.ceil(el.offsetTop + el.offsetHeight + GAP) + "px";
  }

  /* Значок слева — по центру всего текста, строки — одной колонкой с общим левым краем (владелец 25.11). */
  function render(kind) {
    el.classList.toggle("cp-net-ok", kind === "ok");
    if (kind === "ok") {
      el.innerHTML = SIG + '<div class="cp-net-tx"><div class="cp-net-t1"></div></div>';
      el.querySelector(".cp-net-t1").textContent = t("Связь с Twitch восстановлена", "Connection to Twitch restored");
    } else {
      el.innerHTML = SIG + '<div class="cp-net-tx"><div class="cp-net-t1"></div><div class="cp-net-t2"><span></span>' +
                     '<b class="cp-net-br">Chatterino+</b></div></div>';
      el.querySelector(".cp-net-t1").textContent = t("Связь с Twitch нестабильна", "Unstable connection to Twitch");
      el.querySelector(".cp-net-t2 span").textContent = t("Сообщения идут через ", "Messages are coming via ");
    }
  }

  function show(kind, ms) {
    prepare();
    if (!el) return;
    clearTimeout(hideT);
    render(kind);
    state = kind;
    el.classList.add("on");
    fit();
    hideT = setTimeout(hide, ms);
  }

  function hide() {
    clearTimeout(hideT);
    hideT = 0;
    if (!el || state === "off") return;
    state = "off";
    el.classList.remove("on");
    fit();
  }

  /* Прямая связь упала, чат идёт через наш сервер. */
  function trouble() {
    if (!episode) { episode = true; shown = false; }
    if (down) return;
    down = true;
    clearTimeout(pendT);
    if (!on() || shown) return;
    pendT = setTimeout(function () {
      pendT = 0;
      if (!down || shown || !on() || Date.now() - lastBad < COOLDOWN) return;
      shown = true;
      lastBad = Date.now();
      show("bad", secs(S.net_note_time, 6, 2, 60) * 1000);
    }, secs(S.net_note_delay, 3, 1, 30) * 1000);
  }

  /* Прямая связь вернулась (ещё не проверена временем): не показанная «нестабильна» уже не нужна. */
  function calm() {
    down = false;
    clearTimeout(pendT);
    pendT = 0;
  }

  /* Прямая связь проработала без сбоев — сбой кончился. */
  function recovered() {
    calm();
    if (!episode) return;
    episode = false;
    var ok = secs(S && S.net_ok_time, 3, 0, 30);
    if (shown && on() && ok > 0) show("ok", ok * 1000);
    else if (state === "bad") hide();
  }

  /* Нет ни прямой связи, ни нашего сервера — чат уходит на заставку: плашку убрать. */
  function lost() {
    clearTimeout(pendT);
    pendT = 0;
    down = false;
    hide();
  }

  /* Предпросмотр на сайте (тронули настройку вкладки «Подключение»): «нестабильна», потом «восстановлена». */
  var demoT = 0;
  function demo() {
    prepare();
    clearTimeout(demoT);
    if (!on()) { hide(); return; }
    var bad = secs(S.net_note_time, 6, 2, 60) * 1000, ok = secs(S.net_ok_time, 3, 0, 30) * 1000;
    show("bad", bad);
    if (ok > 0) demoT = setTimeout(function () { show("ok", ok); }, bad + 500);
  }

  return { configure: configure, prepare: prepare, trouble: trouble, calm: calm, recovered: recovered, lost: lost,
           demo: demo, fit: fit };
})();

/* ==== src/overlay/37_showcase.js ==== */
/* Показ нового смайлика канала: 7TV/BTTV добавили смайлик — чат становится
 * полупрозрачным, по центру крупно появляется смайлик, под ним его имя на
 * этом канале (не исходное имя в 7TV) и подпись «новый смайлик». Через пару
 * секунд показ тает, чат возвращается. Вместо строки «Added: …» cyan-chat.
 *
 *  • Несколько смайликов подряд — по очереди; чем длиннее очередь, тем
 *    короче показ каждого; больше MAX в очереди не держим (смайлики и так
 *    работают, показ — только приятное дополнение).
 *  • Одно и то же событие 7TV приходит по двум подпискам — повтор в течение
 *    SEEN мс не показываем.
 *  • Смайлик успели убрать до своей очереди — не показываем.
 *  • Идёт заставка подключения (35_splash.js) — ждём её конца; заставка
 *    началась во время показа — показ прячем (он вернётся после).
 * ⚠️Нагрузка: двигаются только transform и opacity; спрятанный показ —
 * display: none; картинку показываем, только когда она загрузилась.
 */
CP.Showcase = (function () {
  var HOLD = 3200, HOLD_BUSY = 1800, OUT = 450, SEEN = 15000, MAX = 6, LOAD_WAIT = 5000;
  var S = null, el = null, img = null, nameEl = null, cap = null;
  var queue = [], busy = false, cur = null, timers = [], seen = new Map();

  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clearT() { timers.forEach(clearTimeout); timers = []; }
  function t(ru, en) { return S && S.lang === "en" ? en : ru; }

  function build() {
    if (el) return;
    el = CP.el("div", "cp-showcase");
    el.setAttribute("aria-hidden", "true");
    var stage = CP.el("div", "sc-stage");
    img = document.createElement("img");
    img.alt = "";
    img.className = "sc-emote";
    stage.appendChild(img);
    nameEl = CP.el("div", "sc-name");
    cap = CP.el("div", "sc-cap");
    el.appendChild(cap);
    el.appendChild(stage);
    el.appendChild(nameEl);
    document.body.appendChild(el);
  }

  function init(settings) { S = settings; }

  /* Новый смайлик: e — эмоут из CP.Data (name — имя на канале). */
  function show(e) {
    if (!e || !e.name || !e.urls) return;
    var key = e.provider + ":" + e.id + ":" + e.name, now = Date.now();
    if (now - (seen.get(key) || 0) < SEEN) return;
    seen.set(key, now);
    seen.forEach(function (v, k) { if (now - v > SEEN) seen.delete(k); });
    if (queue.length >= MAX) return;
    queue.push(e);
    next();
  }

  function splashBusy() { return CP.Splash && CP.Splash.state() !== "idle"; }

  function next() {
    if (busy || !queue.length) return;
    if (splashBusy()) { later(next, 1000); return; }
    var e = queue.shift();
    // Успели убрать или заменить — показывать нечего. ⚠️Сравниваем сам
    // смайлик, а не запись: повтор события (вторая подписка) кладёт новую
    // запись того же смайлика, и ждущий в очереди иначе молча пропадал.
    var now = CP.Data.emotes.get(e.name);
    if (!now || now.id !== e.id || now.provider !== e.provider) { next(); return; }
    busy = true;
    cur = e;
    build();
    // Показ всегда крупный (от 72 px) — самая большая картинка; показываем,
    // только когда она загрузилась.
    var url = e.urls[4] || e.urls[2] || e.urls[1];
    if (!CP.safeImg(url)) { finish(); return; }   // адрес не с известного домена — не показываем
    var done = false;
    var go = function (ok) {
      if (done) return;
      done = true;
      img.onload = img.onerror = null;
      if (ok && !splashBusy()) play(e); else finish();
    };
    var mirror = CP.Stv.mirrorUrl(url);
    img.onload = function () { go(true); };
    img.onerror = function () {
      // 7TV напрямую не отдал — ещё попытка с нашего зеркала.
      if (CP.Stv.isCdn(url) && img.src !== mirror) { CP.Stv.fail("img"); img.src = mirror; return; }
      go(false);
    };
    later(function () { go(false); }, LOAD_WAIT);
    img.src = CP.Stv.src(url);
    if (img.complete && img.naturalWidth) go(true);
  }

  function play(e) {
    clearT();
    nameEl.textContent = e.name;
    cap.textContent = t("новый смайлик", "new emote");
    el.className = "cp-showcase sc-on";
    void el.offsetWidth;                           // стартовая точка появления
    el.classList.add("sc-vis");
    document.body.classList.add("cp-emote-show");
    later(function () {
      el.classList.add("sc-out");
      document.body.classList.remove("cp-emote-show");
      later(finish, OUT);
    }, queue.length ? HOLD_BUSY : HOLD);
  }

  function finish() {
    clearT();
    if (img) img.onload = img.onerror = null;     // запоздалая картинка прерванного показа
    if (el) el.className = "cp-showcase";
    document.body.classList.remove("cp-emote-show");
    busy = false;
    cur = null;
    if (queue.length) later(next, 250);
  }

  /* Заставка подключения встала — показ убрать сразу (очередь ждёт). */
  function hide() {
    if (!busy) return;
    var e = cur;
    finish();
    if (e) { queue.unshift(e); clearT(); later(next, 1000); }
  }

  return { init: init, show: show, hide: hide };
})();

/* ==== src/overlay/40_features.js ==== */
/* События, модерация, команды !chat, озвучка, последние сообщения, задержка,
 * местоимения, предпросмотр для конфигуратора. */

/* ---- озвучка: очередь, по одному; пауза, пока источник скрыт ---- */
CP.Tts = (function () {
  var q = [], busy = false, paused = false, cur = null;
  function next() {
    if (busy || paused || !q.length) return;
    var it = q.shift();
    busy = true;
    var a = new Audio(CP.OWN + "/tts?voice=" + encodeURIComponent(it.voice) +
                      "&text=" + encodeURIComponent(it.text));
    cur = a;
    var done = function () { busy = false; cur = null; setTimeout(next, 250); };
    a.onended = done;
    a.onerror = done;
    a.play().catch(done);
  }
  return {
    say: function (text, voice) {
      text = String(text || "").trim().slice(0, 500);
      if (!text) return;
      if (q.length >= 10) q.shift();         // очередь не растёт бесконечно
      q.push({ text: text, voice: voice || "Brian" });
      next();
    },
    pause: function (p) {
      paused = p;
      if (p && cur) { try { cur.pause(); } catch (e) { /* нет */ } cur = null; busy = false; }
      if (!p) next();
    },
    skip: function () { if (cur) { try { cur.pause(); } catch (e) { /* нет */ } } busy = false; cur = null; next(); },
  };
})();

CP.Features = (function () {
  var S = null;
  var pending = [];                 // задержка показа: [{line, at}]

  function configure(settings) { S = settings; }

  function t(ru, en) { return S && S.lang === "en" ? en : ru; }
  function plural(n, one, few, many) {
    var a = Math.abs(n) % 100, b = a % 10;
    return a > 10 && a < 20 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many;
  }

  /* Показ строки: с задержкой (если включена) и схлопыванием спама.
   * whole — не схлопывать (пример к настройке: тот же текст, что у прошлого
   * примера, иначе стал бы «×2» у старой строки, и нового не видно). */
  function show(line, whole) {
    if (!line) return;
    if (S.delay > 0) {
      pending.push({ line: line, at: Date.now() + S.delay * 1000, whole: !!whole });
      if (!pendT) pendT = setTimeout(pumpPending, S.delay * 1000);
      return;
    }
    if (!whole && CP.Render.collapse(line)) return;
    CP.Render.push(line);
  }
  /* Задержанные строки выходят каждая в свой момент (27.11): раньше их выпускал таймер раз в 250 мс — пачками,
   * и чат с задержкой шёл рывками при любой «Плавности». */
  var pendT = 0;
  function pumpPending() {
    pendT = 0;
    var now = Date.now();
    while (pending.length && pending[0].at <= now) {
      var it = pending.shift(), l = it.line;
      CP.Msg.refreshStale(l);   // пока ждала показа, могли прийти смайлики зрителя
      if (it.whole || !CP.Render.collapse(l)) CP.Render.push(l);
    }
    if (pending.length) pendT = setTimeout(pumpPending, Math.max(4, pending[0].at - Date.now()));
  }
  // Страховка: таймер не сработал (источник был скрыт, часы перевели) — очередь не застрянет.
  setInterval(function () { if (pending.length && !pendT) pumpPending(); }, 1000);
  function dropPending(fn) { pending = pending.filter(function (p) { return !fn(p.line); }); }

  /* ---- события (USERNOTICE) ---- */
  // kicks — подарок Kicks на канале Kick (15.11, 01_kick.js): вид «Битсы и Kicks».
  var KIND = { sub: "sub", resub: "sub", subgift: "gift", submysterygift: "gift",
               anonsubgift: "gift", anonsubmysterygift: "gift", raid: "raid",
               announcement: "announcement", kicks: "cheer", ytsuper: "cheer" };

  /* Текст события. По-английски — готовый текст самого Twitch (system-msg,
   * он всегда английский); по-русски — свой, с правильным склонением
   * (⚠️до 25.09 было «дарит 2 подписок», «1 зрителей»). */
  function noticeText(tags) {
    var id = tags["msg-id"];
    // Какой ник — по настройке «Какой ник показывать» (как в строках чата).
    var pick = CP.Msg.pickName;
    var who = pick(tags["display-name"], tags.login);
    var p = function (k) { return tags["msg-param-" + k] || ""; };
    var n = function (k, one, few, many) {
      var v = parseInt(p(k), 10);
      return isFinite(v) ? v + " " + plural(v, one, few, many) : "? " + many;
    };
    if (S.lang === "en") return tags["system-msg"] || "";
    var tier = p("sub-plan") === "Prime" ? "Prime" : ({ "1000": "1", "2000": "2", "3000": "3" }[p("sub-plan")] || "1");
    tier = tier === "Prime" ? " (Prime)" : " (уровень " + tier + ")";
    if (!p("sub-plan")) tier = "";              // Kick (15.11): уровней подписки там нет
    // YouTube (18.11): не «подписка», а спонсорство канала; Super Chat — как битсы.
    if (p("yt")) {
      if (id === "sub") return who + " — новый спонсор канала";
      if (id === "resub") return who + " — спонсор уже " + (p("cumulative-months") || "?") + " мес.";
      if (id === "submysterygift") return (who || "Аноним") + " дарит " + n("mass-gift-count", "спонсорство", "спонсорства", "спонсорств");
    }
    switch (id) {
      case "sub": return who + " подписался" + tier;
      case "resub": return who + " подписан уже " + (p("cumulative-months") || "?") + " мес." + tier;
      case "subgift": case "anonsubgift":
        return (who || "Аноним") + " дарит подписку " + pick(p("recipient-display-name"), p("recipient-user-name")) + tier;
      case "submysterygift": case "anonsubmysterygift":
        return (who || "Аноним") + " дарит " + n("mass-gift-count", "подписку", "подписки", "подписок") + tier;
      case "raid": return (pick(p("displayName"), p("login")) || who) + " устраивает рейд: " + n("viewerCount", "зритель", "зрителя", "зрителей");
      case "kicks":
        return who + " дарит " + n("kicks", "Kick", "Kicks", "Kicks") + (p("gift") ? " («" + p("gift") + "»)" : "");
      case "ytsuper":
        return who + " — Super " + (p("sticker") ? "Sticker" : "Chat") + (p("amount") ? " " + p("amount") : "");
      default: return tags["system-msg"] || "";
    }
  }

  function onNotice(m) {
    var tags = m.tags;
    var kind = KIND[tags["msg-id"]];
    if (!kind || (S.events || []).indexOf(kind) < 0) return;
    if (kind === "announcement") {
      var line = CP.Msg.build({ tags: tags, prefix: (tags.login || "") + "!", params: [m.params[0], m.params[1] || ""] });
      if (!line) return;
      var col = String(tags["msg-param-color"] || "PRIMARY").toLowerCase();
      line.classList.add("announcement-message", "announcement-" + col);
      show(line);
      return;
    }
    var l = CP.el("div", "chat_line event-line event-" + kind);
    l.setAttribute("data-id", tags.id || "");
    l.setAttribute("data-user-id", tags["user-id"] || "");
    l.setAttribute("data-time", String(Date.now()));
    l.appendChild(CP.el("span", "event-icon", kind === "raid" ? "⚑ " : kind === "cheer" ? "◆ " : "★ "));
    l.appendChild(CP.el("span", "event-text", noticeText(tags)));
    // Super Chat (YouTube, 18.11) — полоса цвета суммы, как на самом YouTube.
    if (tags["msg-id"] === "ytsuper") {
      l.classList.add("event-ytsuper");
      if (/^#[0-9A-F]{6}$/i.test(tags["msg-param-color"] || "")) l.style.setProperty("--yt-sc", tags["msg-param-color"]);
    }
    // Своё сообщение к подписке — отдельной строкой как обычное.
    var own = m.params[1] ? CP.Msg.build({ tags: tags, prefix: (tags.login || "") + "!", params: [m.params[0], m.params[1]] }) : null;
    if (own) own.classList.add("event-message");
    // «Новые сверху» (28.11): заголовок события должен стоять НАД своим сообщением, а не под ним — показываем вторым.
    if (S.invert) {
      if (own) show(own);
      show(l);
    } else {
      show(l);
      if (own) show(own);
    }
  }

  /* ---- команды !chat ---- */
  var ytFrame = null, ytTimer = 0, imgTimer = 0;
  function isMod(tags) {
    var b = tags.badges || "";
    return tags.mod === "1" || /(^|,)(broadcaster|moderator|lead_moderator)\//.test(b);
  }
  function command(m) {
    // Повтор команды приходит с невидимым хвостом (20_message.js, dupeTail) —
    // без среза он стал бы лишним словом команды (в озвучке, в числах).
    var text = CP.Msg.dupeTail(m.params[1] || "");
    if (!/^!chat\s/i.test(text) || !isMod(m.tags)) return false;
    // ⚠️Общий чат (shared chat): сообщение из ДРУГОГО канала сессии. Его
    // модератор — не модератор этого стримера: управлять чужим экраном
    // (озвучка, очистка, картинки) он не должен. Показываем как обычную строку.
    var src = m.tags["source-room-id"];
    if (src && m.tags["room-id"] && src !== m.tags["room-id"]) return false;
    var args = text.split(/\s+/).slice(1);
    var cmd = (args.shift() || "").toLowerCase();
    if ((S.off_commands || []).indexOf(cmd) >= 0) return true;
    switch (cmd) {
      case "refresh":
        CP.Data.refresh().then(function () { CP.Render.say(t("Смайлики обновлены", "Emotes refreshed")); });
        break;
      case "reload": location.reload(); break;
      case "clear": CP.Render.clearAll(); break;
      case "tts": {
        var voice = S.voice || "Brian";
        if (args[0] === "-v" || args[0] === "-voice") { args.shift(); voice = args.shift() || voice; }
        CP.Tts.say(args.join(" "), voice);
        break;
      }
      case "skip": CP.Tts.skip(); break;
      case "test": demo(Math.min(50, +args[0] || 5)); break;
      case "img": {
        var name = args[0] || "", dur = 5;
        var di = args.indexOf("-d");
        if (di >= 0) dur = CP.clamp(+args[di + 1] || 5, 1, 30);
        var e = CP.Data.emotes.get(name);
        var eu = e && (e.urls[4] || e.urls[2] || e.urls[1]);
        if (!CP.safeImg(eu)) break;                  // только смайлик канала с известного адреса
        var box = document.getElementById("chat_overlay_img");
        box.textContent = "";
        var img = document.createElement("img");
        CP.Stv.watch(img, eu);
        img.alt = name;
        box.appendChild(img);
        box.classList.add("show");
        clearTimeout(imgTimer);
        imgTimer = setTimeout(function () { box.classList.remove("show"); box.textContent = ""; }, dur * 1000);
        break;
      }
      case "ytplay": {
        if (!S.yt_commands) break;
        var id = ytId(args[0] || "");
        if (!id) break;
        var d = args.indexOf("-d"), st = args.indexOf("-s");
        var dur2 = d >= 0 ? +args[d + 1] || 0 : 15;
        var start = st >= 0 ? Math.max(0, +args[st + 1] || 0) : 0;
        ytStop();
        ytFrame = document.createElement("iframe");
        ytFrame.className = "yt-embed";
        ytFrame.allow = "autoplay";
        ytFrame.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&controls=0&start=" + start;
        document.body.appendChild(ytFrame);
        if (dur2 > 0) ytTimer = setTimeout(ytStop, Math.min(dur2, 600) * 1000);
        break;
      }
      case "ytstop": ytStop(); break;
      default: return false;
    }
    return true;
  }
  function ytId(u) {
    var m = /(?:youtu\.be\/|v=|shorts\/|embed\/)([A-Za-z0-9_-]{11})/.exec(u);
    return m ? m[1] : "";
  }
  function ytStop() {
    clearTimeout(ytTimer);
    if (ytFrame && ytFrame.parentNode) ytFrame.parentNode.removeChild(ytFrame);
    ytFrame = null;
  }

  /* ---- разбор входящего ----
   * Одно и то же сообщение может прийти дважды: зависшее соединение отвисло
   * и дослало накопленное, а его уже добрали из истории (00_irc.js, fillGap).
   * Отсекаем по номеру сообщения — в любом порядке прихода. */
  var seen = new Map(), lastTs = 0;
  function fresh(m) {
    var id = m.tags && m.tags.id;
    if (!id) return true;
    if (seen.has(id)) return false;
    seen.set(id, 1);
    if (seen.size > 3000) seen.delete(seen.keys().next().value);
    return true;
  }
  /* Сообщение не выводим (на экран всё равно не влезет), но считаем виденным:
   * повтор не покажется, добор пойдёт после него (fillGap, запуск в 90_main). */
  function skipMsg(m) {
    fresh(m);
    var ts = +m.tags["tmi-sent-ts"] || 0;
    if (ts > lastTs) lastTs = ts;
  }
  /* historic: false — живое; true — история при запуске (без команд и
   * событий, приглушённо); "gap" — добор пропущенного за разрыв связи
   * (строки как живые, команды — только свежие: «!chat reload», набранный
   * во время разрыва, должен сработать, а минутной давности — уже нет). */
  function onIrc(m, historic) {
    switch (m.command) {
      case "PRIVMSG": {
        if (!fresh(m)) return;
        var ts = +m.tags["tmi-sent-ts"] || 0;
        if (ts > lastTs) lastTs = ts;
        var gap = historic === "gap";
        if ((!historic || (gap && Date.now() - ts < 60000)) && command(m)) return;
        var line = CP.Msg.build(m);
        if (!line) return;
        if (+m.tags.bits > 0 && (S.events || []).indexOf("cheer") >= 0) line.classList.add("cheer-message");
        if (historic && !gap) { line.classList.add("historic"); CP.Render.push(line); } else show(line);
        return;
      }
      case "USERNOTICE": {
        // Из добора — только свежие (как команды): анонс, сабка или рейд за
        // время обрыва иначе терялись насовсем.
        var nts = +m.tags["tmi-sent-ts"] || 0;
        if ((!historic || (historic === "gap" && Date.now() - nts < 60000)) && fresh(m)) onNotice(m);
        return;
      }
      case "CLEARMSG": {
        var id = m.tags["target-msg-id"];
        if (!id) return;
        CP.Render.removeById(id);
        dropPending(function (l) { return l.getAttribute("data-id") === id; });
        return;
      }
      case "CLEARCHAT": {
        var uid = m.tags["target-user-id"];
        if (uid) {
          CP.Render.removeByUser(uid);
          dropPending(function (l) { return l.getAttribute("data-user-id") === uid; });
        } else {
          CP.Render.clearAll();
          pending = [];
        }
        return;
      }
      case "ROOMSTATE":
        if (!CP.Data.ch && m.tags["room-id"]) CP.Data.roomId = m.tags["room-id"];
        return;
    }
  }

  /* ---- последние сообщения при запуске ----
   * Запрос — сразу при запуске (fetchRecent, параллельно смайликам), вывод —
   * когда смайлики готовы (recent с уже идущим запросом). */
  /* Ответ — список сообщений (уже разобранных) по порядку или null. Канал
   * Kick (15.11) — история Kick через наш сервер (до ~25 последних). */
  function fetchRecent(channel) {
    if (!(S.recent > 0)) return Promise.resolve(null);
    if (CP.Data.platform === "kick") return CP.Kick.history(CP.Data.ch);
    if (CP.Data.platform === "youtube") return CP.YouTube.history(CP.Data.ch);
    return CP.fetchJSON("https://recent-messages.robotty.de/api/v2/recent-messages/" +
                        encodeURIComponent(channel) + "?limit=" + Math.min(50, S.recent * 3), { timeout: 8000 })
      .then(function (d) { return d ? (d.messages || []).map(CP.parseIrc) : null; });
  }
  function recent(channel, pre) {
    if (!(S.recent > 0)) return Promise.resolve();
    return (pre || fetchRecent(channel))
      .then(function (list) {
        var lines = (list || []).filter(function (m) { return m.command === "PRIVMSG"; });
        lines.slice(-S.recent).forEach(function (m) { onIrc(m, true); });
      });
  }

  /* ---- добор пропущенного за разрыв связи с Twitch ----
   * Twitch пропущенное не досылает: без добора сообщения за время разрыва
   * терялись насовсем. Берём из истории всё после последнего увиденного;
   * повторы отсекает fresh(). Разрыв дольше GAP_MAX_MS (ПК спал, сеть
   * лежала) — не добираем: вываливать на экран старое незачем. */
  // GAP_LIMIT — сколько сервис истории вообще отдаёт: limit у него — ПОСЛЕДНИЕ
  // N после after, и при 100 в оживлённом чате терялось НАЧАЛО разрыва (стенд
  // 26.09: 12 с зависания на ohnepixel — больше сотни сообщений). Выводим же
  // только то, что поместится на экран, — остальное всё равно ушло бы за край,
  // а тысячу строк разом строить незачем.
  var GAP_MAX_MS = 5 * 60000, GAP_LIMIT = 800;
  // Когда соединение замолчало (по нему самому, см. 90_main). 🔴Раньше предел
  // «разрыв ≤ 5 мин» считался от последнего СООБЩЕНИЯ: в тихом чате короткий
  // обрыв не добирался вовсе, а до первого сообщения после запуска — никогда.
  var lostAt = 0;
  function noteLost(at) { if (!lostAt) lostAt = at || Date.now(); }
  function fillGap(channel) {
    var from = lostAt || lastTs;
    lostAt = 0;
    if (!from || Date.now() - from > GAP_MAX_MS) return Promise.resolve();
    // После последнего увиденного — если оно недавнее; иначе от обрыва с
    // запасом (старое на экран не вываливаем).
    var after = lastTs && lastTs > from - GAP_MAX_MS ? lastTs : from - 5000;
    // Канал Kick (15.11): история Kick — последние ~25, без «после такого-то»:
    // отбираем сами по времени отправки (события за разрыв Kick не хранит).
    // YouTube (18.11) — так же: история трансляции с нашего сервера (до 100 последних).
    var hist = CP.Data.platform === "kick" ? CP.Kick : CP.Data.platform === "youtube" ? CP.YouTube : null;
    var got = hist
      ? hist.history(CP.Data.ch).then(function (list) {
          return (list || []).filter(function (m) { return +m.tags["tmi-sent-ts"] > after; });
        })
      : CP.fetchJSON("https://recent-messages.robotty.de/api/v2/recent-messages/" +
                     encodeURIComponent(channel) + "?limit=" + GAP_LIMIT + "&after=" + after,
                     { timeout: 8000 })
          .then(function (d) { return ((d && d.messages) || []).map(CP.parseIrc); });
    return got
      .then(function (ms) {
        var privs = ms.filter(function (m) { return m.command === "PRIVMSG"; });
        var skip = privs.length - Math.max(20, S.max_lines || 60);
        ms.forEach(function (m) {
          if (m.command === "PRIVMSG") {
            if (skip-- > 0) {
              // Не выводим, но запоминаем: иначе отвисшее соединение дослало бы
              // их позже — в конец чата, не по порядку.
              skipMsg(m);
              return;
            }
            onIrc(m, "gap");
          } else if (m.command === "CLEARMSG" || m.command === "CLEARCHAT" ||
                     m.command === "USERNOTICE") {
            onIrc(m, "gap");
          }
        });
      })
      .catch(function () { /* нет истории — остаёмся с тем, что есть */ });
  }

  /* ---- демо-сообщения: предпросмотр и !chat test ----
   * Трудные случаи: текст с эмодзи и «—», смайлик Twitch, смайлики
   * 7TV/BTTV/FFZ, эффект PLUS от настоящего подписчика (виден его пейнт и
   * бейдж), длинное слово, ответ, сообщение из одних смайликов. Текст — на
   * языке чата (последний столбец — английский). Каждое четвёртое — событие
   * из включённых в «События в чате» (владелец 28.09: в примерах их не было). */
  var DEMO = [
    ["legendaafk", "#b8a7f0", "broadcaster/1", "Привет — это проверка чата… 👋 Kappa xdd", "Hi — this is a chat test… 👋 Kappa xdd"],
    ["zritel_ru", "#1E90FF", "subscriber/0", "w! catJAM ахахах 😂😂 Clap", "w! catJAM hahaha 😂😂 Clap"],
    ["evelone42", "#2E8B57", "subscriber/0", "ну похуй значит шашлыки", "oh well, barbecue it is then"],
    ["@plus", "#FF69B4", "vip/1", "+spin pepeD а вот и эффект PLUS", "+spin pepeD and here's a PLUS effect"],
    ["moder", "#00FF7F", "moderator/1", "Просьба не спамить 🙏 GIGACHAD ffzW", "Please don't spam 🙏 GIGACHAD ffzW"],
    ["longword", "#DAA520", "", "Ооооооооооооооооооооооооооооооочень_длинное_слово_без_пробелов проверка переноса",
     "Sooooooooooooooooooooooooooooooooo_long_word_without_any_spaces line wrap test"],
    ["emoteonly", "#9ACD32", "", "Sadge Sadge Aware", "Sadge Sadge Aware"],
    ["reply_guy", "#FF4500", "", "@legendaafk согласен 🔥 EZ", "@legendaafk agreed 🔥 EZ"],
    ["kaguya_fan", "#E0A0FF", "subscriber/0", "у меня ник иероглифами 🌸", "my name is in hieroglyphs 🌸", "かぐや様"],
    ["the_longest_nickname_2026", "#40E0D0", "moderator/1,subscriber/0",
     "у меня самый длинный ник на Twitch", "I have the longest name on Twitch"],
  ];
  var demoN = 0, demoTick = 0;
  // Бейджи других клиентов у вымышленных зрителей — образцом из загруженного
  // списка (только если источник включён): иначе в примере галочка «ничего
  // не меняет». Homies — официальный бейдж, не загруженный человеком.
  var DEMO_BADGES = { zritel_ru: ["chatterino"], moder: ["ffz"], emoteonly: ["homies2", "homies3"] };
  function demoBadges(login, uid) {
    var all = {};
    (DEMO_BADGES[login] || []).some(function (src) {   // первый найденный образец
      var b = CP.Data.sampleBadge(src);
      if (b) all[src] = [b];
      return !!b;
    });
    if (Object.keys(all).length) CP.Data.badges3p.set(uid, all); else CP.Data.badges3p.delete(uid);
  }
  function plusDemoUser() {
    var pick = null;
    // На Kick (15.11) в списке PLUS нет логинов — пример под вымышленным ником.
    CP.Data.plusUsers.forEach(function (u, id) { if (!pick && u.paint) pick = { id: id, login: u.login || "plus_fan" }; });
    return pick;
  }

  function roomId() { return (CP.Data.ch && CP.Data.ch.id) || "0"; }
  function chanLogin() { return (CP.Data.ch && CP.Data.ch.login) || "demo"; }
  // Глобальные смайлики Twitch в тексте примера — тегом emotes, как у
  // настоящих сообщений (позиции — в кодпоинтах).
  var TWITCH_EMOTES = { Kappa: "25", LUL: "425618", HeyGuys: "30259", SeemsGood: "64138" };
  function twitchTags(text) {
    var out = {}, pos = 0;
    text.split(" ").forEach(function (w) {
      var len = CP.codepoints(w).length, id = TWITCH_EMOTES[w];
      if (id && len) (out[id] = out[id] || []).push(pos + "-" + (pos + len - 1));
      pos += len + 1;
    });
    return Object.keys(out).map(function (id) { return id + ":" + out[id].join(","); }).join("/");
  }
  var exN = 0;
  /* Строка вымышленного зрителя — как настоящая: через CP.Msg.build, со всеми
   * настройками (фильтры, скрытие ботов и команд, подсветки, бейджи, пейнты).
   * u: {login, color, badges, display, uid}; extra — ещё теги (ответ, gifs…).
   * null — сообщение по настройкам не показывается. */
  function exChat(u, text, extra) {
    var uid = u.uid || "demo-" + u.login;
    if (uid.indexOf("demo-") === 0) demoBadges(u.login, uid);
    var tags = { "display-name": u.display || u.login, color: u.color || "", badges: u.badges || "",
                 id: "demo" + Date.now() + "-" + (exN++), "user-id": uid, "room-id": roomId(),
                 "tmi-sent-ts": String(Date.now()) };
    if (CP.Data.platform === "youtube") {
      // Канал YouTube (18.11): роли примера — значками YouTube; смайликов Twitch нет — остаются словами.
      tags["yt-badges"] = (u.badges || "").split(",").map(function (b) {
        var r = { broadcaster: "owner", moderator: "mod", partner: "verified" }[b.split("/")[0]];
        return r ? [r, "", ""] : null;
      }).filter(Boolean);
    } else if (CP.Data.platform === "kick") {
      // Канал Kick (15.11): роли примера — значками Kick; смайликов Twitch
      // (Kappa…) на Kick нет — остаются словами.
      tags["kick-badges"] = (u.badges || "").split(",").filter(Boolean).map(function (b, i) {
        var p = b.split("/");
        return { type: p[0] === "partner" ? "verified" : p[0], count: +p[1] || 1, sort_order: i };
      });
    } else {
      var em = twitchTags(text);
      if (em) tags.emotes = em;
    }
    Object.keys(extra || {}).forEach(function (k) { tags[k] = extra[k]; });
    var line = CP.Msg.build({ tags: tags, prefix: u.login + "!" + u.login, command: "PRIVMSG", params: ["#" + chanLogin(), text] });
    if (line && +tags.bits > 0 && (S.events || []).indexOf("cheer") >= 0) line.classList.add("cheer-message");
    return line;
  }

  /* Следующая строка из DEMO (по кругу). */
  function demoChat() {
    var d = DEMO[demoN++ % DEMO.length];
    var u = { login: d[0], color: d[1], badges: d[2], display: d[5] };
    if (d[0] === "@plus") {
      var pu = plusDemoUser();
      u.login = pu ? pu.login : "plusfan";
      if (pu) u.uid = pu.id;
    }
    var extra = null;
    if (d[0] === "reply_guy") {
      extra = { "reply-parent-display-name": "legendaafk",
                "reply-parent-msg-body": t("Привет — это проверка чата…", "Hi — this is a chat test…") };
    }
    return exChat(u, t(d[3], d[4]), extra);
  }

  /* ---- события-примеры (USERNOTICE и битсы) ----
   * Идут через onNotice, как настоящие: показываются, только если этот вид
   * включён в «События в чате». У каждого вида несколько вариантов по кругу. */
  var EV_ORDER = ["announcement", "sub", "gift", "raid", "cheer"];
  var evN = { announcement: 0, sub: 0, gift: 0, raid: 0, cheer: 0 }, evTurn = 0;
  function notice(tags, text) {
    tags.id = "demo" + Date.now() + "-" + (exN++);
    tags["tmi-sent-ts"] = String(Date.now());
    tags["room-id"] = roomId();
    tags["user-id"] = tags["user-id"] || "demo-" + tags.login;
    onNotice({ command: "USERNOTICE", tags: tags, params: ["#" + chanLogin(), text || ""] });
  }
  function exEvent(kind) {
    var i = evN[kind]++;
    var chName = (CP.Data.ch && CP.Data.ch.display_name) || chanLogin();
    switch (kind) {
      case "announcement":
        // От самого стримера (его номер — его пейнт и бейджи на настоящем канале).
        notice({ login: chanLogin(), "display-name": chName, color: "#b8a7f0", badges: "broadcaster/1", "user-id": roomId(),
                 "msg-id": "announcement", "msg-param-color": ["PRIMARY", "BLUE", "GREEN", "ORANGE", "PURPLE"][i % 5] },
               t("Сегодня стрим до утра — не пропустите! 📢", "Streaming till morning today — don't miss it! 📢"));
        return;
      case "sub": {
        var v = i % 3;
        if (v === 0) {
          notice({ login: "novichok_tv", "display-name": "novichok_tv", color: "#FF8C00", badges: "subscriber/0",
                   "msg-id": "sub", "msg-param-sub-plan": "1000", "msg-param-cumulative-months": "1",
                   "system-msg": "novichok_tv subscribed at Tier 1." });
        } else if (v === 1) {
          notice({ login: "zritel_ru", "display-name": "zritel_ru", color: "#1E90FF", badges: "subscriber/12",
                   "msg-id": "resub", "msg-param-sub-plan": "1000", "msg-param-cumulative-months": "14",
                   "system-msg": "zritel_ru subscribed at Tier 1. They've subscribed for 14 months!" },
                 t("уже больше года с вами 💜", "over a year with you already 💜"));
        } else {
          notice({ login: "prime_enjoyer", "display-name": "prime_enjoyer", color: "#8A2BE2", badges: "subscriber/0,premium/1",
                   "msg-id": "sub", "msg-param-sub-plan": "Prime", "msg-param-cumulative-months": "1",
                   "system-msg": "prime_enjoyer subscribed with Prime." });
        }
        return;
      }
      case "gift":
        if (i % 2 === 0) {
          notice({ login: "shchedryj", "display-name": "shchedryj", color: "#DAA520", badges: "subscriber/0",
                   "msg-id": "submysterygift", "msg-param-sub-plan": "1000", "msg-param-mass-gift-count": "5",
                   "system-msg": "shchedryj is gifting 5 Tier 1 Subs to " + chName + "'s community!" });
        } else {
          notice({ login: "shchedryj", "display-name": "shchedryj", color: "#DAA520", badges: "subscriber/0",
                   "msg-id": "subgift", "msg-param-sub-plan": "1000", "msg-param-recipient-display-name": "zritel_ru",
                   "msg-param-recipient-user-name": "zritel_ru", "system-msg": "shchedryj gifted a Tier 1 sub to zritel_ru!" });
        }
        return;
      case "raid":
        notice({ login: "drug_kanala", "display-name": "drug_kanala", color: "#FF4500", badges: "",
                 "msg-id": "raid", "msg-param-displayName": "drug_kanala", "msg-param-login": "drug_kanala",
                 "msg-param-viewerCount": String([128, 1234, 42][i % 3]),
                 "system-msg": [128, 1234, 42][i % 3] + " raiders from drug_kanala have joined!" });
        return;
      case "cheer":
        show(exChat({ login: "bitsman", color: "#9146FF", badges: "bits/100" },
                    t("Cheer100 держи на шашлыки 🍢", "Cheer100 here's for the barbecue 🍢"), { bits: "100" }), true);
        return;
    }
  }
  /* Следующее включённое событие по кругу; false — ни одно не включено. */
  function demoEvent() {
    var on = EV_ORDER.filter(function (k) { return (S.events || []).indexOf(k) >= 0; });
    if (!on.length) return false;
    exEvent(on[evTurn++ % on.length]);
    return true;
  }

  function demo(n) {
    for (var i = 0; i < n; i++) {
      if (++demoTick % 4 === 0 && demoEvent()) continue;
      show(demoChat());
    }
  }

  /* ---- примеры к настройкам (конфигуратор, владелец 28.09) ----
   * Человек тронул настройку на странице настройки — страница присылает её
   * имя вместе с настройками (touched, site/30_preview.js), и чат показывает
   * пример: включил гифки — прилетает гифка, «первое сообщение зрителя» —
   * такое сообщение, «Подписки» — подписка… Пример идёт через обычный разбор
   * (exChat → CP.Msg.build, onNotice), поэтому на нём видны и все остальные
   * настройки. Работает и на заглушке, и на настоящем канале — но ТОЛЬКО в
   * предпросмотре (S.preview): в OBS (правки короткой ссылки на лету) примеров
   * не бывает никогда. Выключили что-то — пример, только если выключение
   * видно (показать команды, скрыть бейджи…). Для полей, куда печатают
   * (числа, списки, шрифт), — после паузы в наборе, а не на каждую букву. */
  var EX_TYPED = { scale: 1, font: 1, weight: 1, emote_scale: 1, fade: 1, animate_last: 1, allow: 1, filters: 1,
                   gif_animate: 1, recent: 1, delay: 1, smooth: 1, highlight_mention_color: 1,
                   net_note_delay: 1, net_note_time: 1, net_ok_time: 1 };
  var exTimers = {}, exPrev = {};
  // Гифки Twitch × GIPHY для примера (Twitch кладёт тег gifs и подпись в тексте).
  var GIFS = [["JIX9t2j0ZTN9S", "Cat Typing GIF"], ["5VKbvrjxpVJCM", "Surprised Chris Pratt GIF"],
              ["3o7abKhOpu0NwenH3O", "SpongeBob GIF"], ["YTbZzCkRQCEJa", "Celebrate GIF"], ["111ebonMs90YLu", "Thumbs Up GIF"]];
  var lastGif = -1;
  function gifTags() {
    var k;
    do { k = Math.floor(Math.random() * GIFS.length); } while (k === lastGif && GIFS.length > 1);
    lastGif = k;
    var text = "[" + GIFS[k][1] + "]";
    return { text: text, tags: { gifs: "0-" + (CP.codepoints(text).length - 1) + "|" + GIFS[k][0] +
                                 "|https://media1.giphy.com/media/" + GIFS[k][0] + "/giphy.gif" } };
  }
  // Смайлики для примеров: знакомые из заглушки, если они есть в наборе
  // (канал владельца), иначе — смайлики самого канала (7TV, BTTV, FFZ), и
  // только если своих не хватило — общие.
  var EX_EMOTES = ["catJAM", "pepeD", "GIGACHAD", "EZ", "xdd", "Clap", "Sadge", "Aware"];
  function emotes(n, animated) {
    var ok = function (e, name) {
      return e && !e.zeroWidth && (!animated || e.animated) && /^[A-Za-z0-9]{3,16}$/.test(name) &&
        CP.Data.emotes.get(name) === e;               // действует под этим именем (не перекрыт)
    };
    var have = EX_EMOTES.filter(function (x) { return ok(CP.Data.emotes.get(x), x); });
    var from = function (map) {
      map.forEach(function (e, name) { if (have.length < 24 && ok(e, name) && have.indexOf(name) < 0) have.push(name); });
    };
    if (have.length < n) ["stvCh", "bttvCh", "ffzCh"].forEach(function (k) { if (CP.Data.layers[k]) from(CP.Data.layers[k]); });
    if (have.length < n) from(CP.Data.emotes);
    var out = [];
    while (out.length < n && have.length) out.push(have.splice(Math.floor(Math.random() * have.length), 1)[0]);
    return out.length ? out : ["Kappa"];
  }
  var U = {
    viewer: { login: "zritel_ru", color: "#1E90FF", badges: "subscriber/0" },
    badged: { login: "moder", color: "#00FF7F", badges: "moderator/1,subscriber/12,partner/1" },
    homies: { login: "emoteonly", color: "#9ACD32", badges: "" },
    dark: { login: "temnyj_nik", color: "#191970", badges: "" },
    kaguya: { login: "kaguya_fan", display: "かぐや様", color: "#E0A0FF", badges: "subscriber/0" },
    longnick: { login: "the_longest_nickname_2026", color: "#40E0D0", badges: "moderator/1,subscriber/0" },
    // Пейнт и бейдж 7TV — настоящие (номер зрителя Twitch с косметикой 7TV):
    // у вымышленных зрителей их нет, а без них галочки 7TV «ничего не меняют».
    stv: { login: "stv_fan", color: "#FFD700", badges: "", uid: "71092938" },
    bot: { login: "nightbot", color: "#7C7CE1", badges: "moderator/1" },
  };
  function plusU() {
    var pu = plusDemoUser();
    return pu ? { login: pu.login, uid: pu.id, color: "#FF69B4", badges: "vip/1" }
      : { login: "plusfan", color: "#FF69B4", badges: "vip/1" };
  }
  function say(u, ru, en, extra) { show(exChat(u, t(ru, en), extra), true); }
  function later(fn, ms) { setTimeout(fn, ms); }
  function generic() { show(demoChat(), true); }
  /* Бейдж другого клиента ещё не загружен (список грузится после включения)
   * — подождать его: false значит «ещё не готово, повторить». */
  function sampleReady(src) { return !S[src + "_badges"] || !!CP.Data.sampleBadge(src === "homies" ? "homies2" : src); }

  var EX = {
    // Вид: меняется всё на экране — плюс одна свежая строка, чтобы увидеть и
    // появление (центр, пузыри, сверху, плавное появление).
    size: generic, scale: generic, font: generic, weight: generic, height: generic, shadow: generic,
    stroke: generic, small_caps: generic, hide_colon: generic, center: generic, center_slide: generic,
    sms: generic, invert: generic, normal_chat: generic, animate: generic,
    // Задержка и исчезание: строка появится через N секунд / пропадёт через N.
    delay: generic, fade: generic,
    readable: function () { say(U.dark, "а у меня ник тёмно-синий", "my name is dark blue"); },
    nick_name: function () { say(U.kaguya, "у меня ник иероглифами 🌸", "my name is in hieroglyphs 🌸"); },
    nick_cut: function () { say(U.longnick, "у меня самый длинный ник на Twitch", "I have the longest name on Twitch"); },
    lang: function () {
      // Язык — это подписки, рейды и прочие сообщения самого чата.
      var on = ["sub", "gift", "raid"].filter(function (k) { return (S.events || []).indexOf(k) >= 0; });
      if (on.length) exEvent(on[0]); else generic();
    },
    emote_scale: function () { var e = emotes(3); say(U.viewer, "смайлики: " + e.join(" "), "emotes: " + e.join(" ")); },
    animate_last: function () { var e = emotes(2, true); say(U.viewer, e.join(" ") + " двигаются", e.join(" ") + " moving"); },
    big_emotes: function () { var e = emotes(2).join(" "); say(U.homies, e, e); },
    emoji: function () { say(U.viewer, "эмодзи 😂🔥👍💜", "emoji 😂🔥👍💜"); },
    smooth: function () {
      // Несколько строк подряд — видно, как мягко чат доезжает вверх.
      generic(); later(generic, 180); later(generic, 360);
    },
    hide_badges: function () { say(U.badged, "у меня много бейджей", "I have lots of badges"); },
    hide_paints: function () {
      say(U.stv, "у меня пейнт 7TV", "I have a 7TV paint");
      later(function () { say(plusU(), "а у меня пейнт PLUS", "and I have a PLUS paint"); }, 250);
    },
    paint_shadows: function () { say(U.stv, "у меня пейнт 7TV", "I have a 7TV paint"); },
    plus_paint_shadows: function () { say(plusU(), "у меня пейнт PLUS", "I have a PLUS paint"); },
    plus_badges: function () { say(plusU(), "у меня бейдж PLUS", "I have a PLUS badge"); },
    third_party_badges: function () { say(U.stv, "у меня бейдж 7TV", "I have a 7TV badge"); },
    chatterino_badges: function () {
      if (!sampleReady("chatterino")) return false;
      say(U.viewer, "пишу из Chatterino", "typing from Chatterino");
    },
    ffz_badges: function () {
      if (!sampleReady("ffz")) return false;
      say({ login: "moder", color: "#00FF7F", badges: "moderator/1" }, "у меня бейдж FFZ", "I have an FFZ badge");
    },
    homies_badges: function () {
      if (!sampleReady("homies")) return false;
      say(U.homies, "у меня бейдж Chatterino Homies", "I have a Chatterino Homies badge");
    },
    effects: function () {
      var e = emotes(2, true);
      say(U.viewer, "w! " + e[0] + " z! " + (e[1] || e[0]), "w! " + e[0] + " z! " + (e[1] || e[0]));
      later(function () { say(plusU(), "+spin " + e[0], "+spin " + e[0]); }, 250);
    },
    bots: function () { if (S.bots) say(U.bot, "Не забудьте подписаться на канал! 🎉", "Don't forget to follow the channel! 🎉"); },
    hide_commands: function () { if (!S.hide_commands) say(U.viewer, "!discord", "!discord"); },
    allow: function () {
      var a = (S.allow || [])[0];
      if (a) say({ login: String(a).toLowerCase(), color: "#1E90FF", badges: "" }, "меня видно — я в списке", "you can see me — I'm on the list");
    },
    filters: function () {
      // Слово из последнего правила — в сообщении: видно, как его закроет или
      // заменит. Правило «скрыть» — сообщения не будет (так и задумано).
      var f = (S.filters || []).filter(function (r) { return r && r.pattern && r.type !== "regex"; }).pop();
      if (!f) return;
      var word = String(f.pattern).split(",")[0].replace(/\\(.)/g, "$1").replace(/[*?]/g, "").trim();
      if (word) say(U.viewer, "а вот и " + word + " в сообщении", "here's " + word + " in a message");
    },
    link_urls: function () {
      var u = CP.Data.platform === "youtube" ? "https://youtube.com/" + (/^@/.test(chanLogin()) ? chanLogin() : "watch?v=" + ((CP.Data.ch && CP.Data.ch.video) || chanLogin()))
        : (CP.Data.platform === "kick" ? "https://kick.com/" : "https://twitch.tv/") + chanLogin();
      say(U.viewer, "смотрите: " + u, "look: " + u);
    },
    gifs: function () { if (S.gifs) { var g = gifTags(); show(exChat(U.viewer, g.text, g.tags), true); } },
    gif_size: function () { EX.gifs(); },
    gif_animate: function () { EX.gifs(); },
    replies: function () {
      say({ login: "reply_guy", color: "#FF4500", badges: "" }, "@" + chanLogin() + " согласен 🔥", "@" + chanLogin() + " agreed 🔥",
          { "reply-parent-display-name": (CP.Data.ch && CP.Data.ch.display_name) || chanLogin(),
            "reply-parent-user-login": chanLogin(),
            "reply-parent-msg-body": t("Привет — это проверка чата…", "Hi — this is a chat test…") });
    },
    highlight: function () {
      if (S.highlight) say(U.viewer, "это сообщение выделено за баллы канала ✨", "this message is highlighted with channel points ✨",
                           { "msg-id": "highlighted-message" });
    },
    highlight_mentions: function () {
      if (S.highlight_mentions) say(U.viewer, "@" + chanLogin() + " привет! как дела?", "@" + chanLogin() + " hi! how are you?");
    },
    highlight_mention_color: function () { EX.highlight_mentions(); },
    first_message: function () {
      if (S.first_message) say({ login: "novichok_tv", color: "#FF8C00", badges: "" }, "всем привет, я тут впервые 👋",
                               "hi everyone, first time here 👋", { "first-msg": "1" });
    },
    events: function (prev) {
      var was = prev.events || [];
      (S.events || []).filter(function (k) { return was.indexOf(k) < 0; })
        .forEach(function (k, i) { later(function () { exEvent(k); }, i * 300); });
    },
    shared_chat: function (prev, tries) {
      // Сообщение из канала-партнёра по общему чату (метка — его аватарка:
      // подождать её, иначе первый пример вышел бы без метки).
      if (S.shared_chat === "show" && !CP.Msg.sourceAvatar("12826") && tries < 6) return false;
      if (S.shared_chat !== "hide") {
        say({ login: "gost_iz_kanala", color: "#20B2AA", badges: "" }, "привет из соседнего канала 👋", "hi from the partner channel 👋",
            { "source-room-id": "12826", "source-id": "demo-src-" + Date.now() });
      }
    },
    recent: function () {
      // Последние сообщения при запуске — приглушённые строки «из истории».
      for (var i = 0; i < Math.min(S.recent || 0, 3); i++) {
        var l = demoChat();
        if (l) { l.classList.add("historic"); CP.Render.push(l); }
      }
    },
    // Команды !chat: снятую из «Отключённых» — показать в деле (как если бы
    // модератор её набрал). clear (сотрёт пример) и ytplay (видео со звуком
    // прямо на странице) — без показа.
    off_commands: function (prev) {
      var was = prev.off_commands || [], now = S.off_commands || [];
      was.filter(function (k) { return now.indexOf(k) < 0; }).forEach(function (k) {
        var text = k === "img" ? "!chat img " + emotes(1)[0] + " -d 3" : k === "test" ? "!chat test 3" : "";
        if (text) command({ tags: { badges: "moderator/1", "room-id": roomId() }, params: ["#" + chanLogin(), text] });
      });
    },
    // Вкладка «Подключение» (25.11): плашка о сбое связи — «нестабильна», потом «восстановлена».
    reserve: function () { CP.NetNote.demo(); },
    net_note: function () { CP.NetNote.demo(); },
    net_note_delay: function () { CP.NetNote.demo(); },
    net_note_time: function () { CP.NetNote.demo(); },
    net_ok_time: function () { CP.NetNote.demo(); },
    collapse_spam: function () {
      if (!S.collapse_spam) return;
      var e = emotes(1)[0];
      for (var i = 0; i < 3; i++) later(function () { show(exChat(U.viewer, e + " " + e)); }, i * 200);
    },
  };

  function runEx(key, tries) {
    var prev = exPrev[key] || {};
    if (EX[key](prev, tries) === false && tries < 12) {       // не готово (бейджи ещё грузятся)
      exTimers[key] = setTimeout(function () { runEx(key, tries + 1); }, 500);
      return;
    }
    delete exTimers[key];
    delete exPrev[key];
  }
  /* keys — что тронули; prev — настройки ДО правки (для «что добавили»). */
  function showcase(keys, prev) {
    if (!S || !S.preview || !Array.isArray(keys)) return;
    keys.forEach(function (key) {
      if (typeof key !== "string" || !Object.prototype.hasOwnProperty.call(EX, key)) return;
      if (!exTimers[key]) exPrev[key] = { events: (prev.events || []).slice(), off_commands: (prev.off_commands || []).slice() };
      clearTimeout(exTimers[key]);
      exTimers[key] = setTimeout(function () { runEx(key, 0); }, EX_TYPED[key] ? 800 : 200);
    });
  }

  return { configure: configure, onIrc: onIrc, recent: recent, fetchRecent: fetchRecent, skip: skipMsg, fillGap: fillGap, noteLost: noteLost,
           demo: demo, show: show, showcase: showcase };
})();

/* ==== src/overlay/80_live.js ==== */
/* Несколько каналов (channels, владелец 26.09): основной + до трёх
 * дополнительных. Чат сам стоит на том канале, где идёт эфир:
 *  • при запуске — канал в эфире (основной, если в эфире несколько; иначе
 *    начавший эфир последним); эфира нет нигде — основной;
 *  • дальше раз в ~30 с спрашиваем наш сервер (он проверяет Twitch одной
 *    пачкой за все чаты сразу — сотни OBS не множат запросы к Twitch);
 *  • эфир на текущем канале закончился — остаёмся на нём и ждём; начался эфир
 *    на другом — переходим туда. Если на текущем эфир при нас был, переходим
 *    не раньше чем через GRACE: обрыв стрима на минуту не должен уводить чат
 *    на соседний канал.
 * Переход — перезагрузкой страницы с &active=логин: к каналу привязано всё
 * (смайлики 7TV/BTTV/FFZ и их живые правки, бейджи, история), и чистый старт
 * надёжнее пересборки на лету. Та же ссылка при обновлении источника в OBS
 * остаётся на выбранном канале; после перезапуска OBS (ссылка без active)
 * выбор делается заново. Настройки не трогаем: S.channel — по-прежнему
 * основной (конфигуратор и короткая ссылка сравнивают с ним).
 * Сервер не ответил — остаёмся где были и спрашиваем дальше.
 * Без дополнительных каналов модуль ничего не делает (ни одного запроса). */
CP.Live = (function () {
  var POLL = 30000, JITTER = 5000, GRACE = 90000, FIRST_WAIT = 6000;
  var S = null, active = "", timer = 0, seenLive = false, offSince = 0, gone = false;

  function list() { return S && S.channel ? [S.channel].concat(S.channels || []) : []; }

  /* Каналы Twitch и Kick вперемешку (15.11): Twitch — /twitch/live, Kick —
   * /kick/live (у Kick время начала эфира — в том же виде, сравнивается так
   * же). Ответ — {канал как в настройках: начало эфира}; хоть один не
   * ответил — null (остаёмся где были). */
  function ask(timeout) {
    var tw = [], kk = [], yy = [];
    list().forEach(function (x) {
      var c = CP.chan(x);
      if (c.platform === "kick") kk.push(c.name); else if (c.platform === "youtube") yy.push(c.name); else tw.push(x);
    });
    var one = function (path, key, names, pre) {
      if (!names.length) return Promise.resolve({});
      var q = names.map(function (x) { return key + "=" + encodeURIComponent(x); }).join("&");
      return CP.fetchJSON(CP.OWN + path + "?" + q, { timeout: timeout || 10000 }).then(function (d) {
        if (!(d && d.live && typeof d.live === "object")) return null;
        var out = {};
        Object.keys(d.live).forEach(function (k) { out[pre + k] = d.live[k]; });
        return out;
      });
    };
    // YouTube (18.11) — /youtube/live?t=… (время начала эфира — в том же виде).
    return Promise.all([one("/twitch/live", "login", tw, ""), one("/kick/live", "slug", kk, CP.KICK_PREFIX),
                        one("/youtube/live", "t", yy, CP.YT_PREFIX)]).then(function (r) {
      if (!r[0] || !r[1] || !r[2]) return null;
      return Object.assign({}, r[0], r[1], r[2]);
    });
  }

  // Из тех, кто в эфире (кроме skip), — начавший последним. Время — строка
  // ISO 8601 одного вида, такие сравниваются как строки.
  function newest(live, skip) {
    var best = "", at = "";
    list().forEach(function (x) {
      if (x === skip || !live[x]) return;
      if (!best || String(live[x]) > at) { best = x; at = String(live[x]); }
    });
    return best;
  }

  function wanted() {
    var q = new URLSearchParams(location.search);
    return (q.get("active") || "").toLowerCase();
  }

  /* Какой канал открыть. Возвращает обещание логина. */
  function pick(settings) {
    S = settings;
    var l = list();
    if (l.length < 2) return Promise.resolve(active = S.channel);
    var want = wanted();
    if (want && l.indexOf(want) >= 0) return Promise.resolve(active = want);
    return ask(FIRST_WAIT).then(function (live) {
      active = !live ? S.channel : live[S.channel] ? S.channel : (newest(live, "") || S.channel);
      return active;
    });
  }

  function schedule(ms) {
    clearTimeout(timer);
    timer = 0;
    if (!gone && list().length > 1) timer = setTimeout(check, ms);
  }

  function check() {
    timer = 0;
    ask().then(function (live) {
      if (gone) return;
      if (live) decide(live);
      schedule(POLL + Math.random() * JITTER);
    });
  }

  function decide(live) {
    if (live[active]) { seenLive = true; offSince = 0; return; }
    var now = Date.now();
    if (!offSince) offSince = now;
    var next = newest(live, active);
    if (!next) return;                                  // эфира нигде нет — ждём здесь
    if (seenLive && now - offSince < GRACE) return;     // короткий обрыв эфира
    go(next);
  }

  /* Перейти на канал: та же страница, другой active. login === "" — выбрать
   * заново (основной или тот, где эфир). */
  function go(login) {
    gone = true;
    clearTimeout(timer);
    var q = new URLSearchParams(location.search);
    if (login) q.set("active", login); else q.delete("active");
    // Предпросмотр на сайте получает настройки сообщением уже ПОСЛЕ загрузки:
    // без списка каналов в адресе новая страница выбрала бы основной, а
    // пришедшие следом настройки увели бы её снова — перезагрузка по кругу.
    // (В OBS список и так в ссылке, у короткой — приходит до запуска.)
    if (S && S.preview) {
      if ((S.channels || []).length) q.set("channels", S.channels.join(","));
      else q.delete("channels");
    }
    if (window.console) console.info("chat: канал " + (login || "— выбор заново"));
    location.replace(location.pathname + "?" + q.toString() + location.hash);
  }

  /* Чат запущен на active — следить за эфирами. */
  function watch() { schedule(POLL + Math.random() * JITTER); }

  /* Список каналов поменяли на лету (конфигуратор, короткая ссылка). */
  function changed() {
    if (gone || !S || !active) return;
    var l = list();
    if (l.indexOf(active) < 0) { go(""); return; }       // текущий канал убрали
    if (l.length < 2) { schedule(0); return; }            // остался один — следить не за чем
    schedule(1000);                                       // добавили — спросить сразу
  }

  return { pick: pick, watch: watch, changed: changed,
           active: function () { return active; }, list: list };
})();

/* ==== src/overlay/90_main.js ==== */
/* Запуск экранного чата.
 *
 * Настройки: из ссылки (?channel=…&size=…), из короткой ссылки (?config=ID —
 * сервер присылает настройки и потом их правки на лету) или из конфигуратора
 * (preview=true: настройки приходят сообщением cp-settings из родительской
 * страницы). Во всех случаях объект настроек ОДИН (S) и правится на месте —
 * модули держат ссылку на него.
 */
(function () {
  var S = null;
  var started = false;
  var fontLink = null;

  /* Взаимоисключения — как у исходника: пузыри и колонки несовместимы с
   * анимацией, инверсией и т.п. */
  function normalize(s) {
    // «Выезжают к центру» — та же раскладка в две колонки (+ свой выезд):
    // всё, что смотрит на center (ник без двоеточия и т.п.), работает и тут.
    if (s.center_slide) s.center = true;
    if (s.center) { s.animate = false; s.invert = false; s.sms = false; s.normal_chat = false; }
    if (s.sms) {
      s.center = false; s.invert = false; s.normal_chat = false;
      s.shadow = 0; s.stroke = 0; s.hide_colon = false;
      if (s.max_lines < 100) s.max_lines = 100;
    }
    if (s.normal_chat) { s.center = false; s.sms = false; }
    return s;
  }

  /* Обводка текста: 16 направлений без размытия. Сама тень чата — общий
   * filter на контейнере (--cp-filter), см. overlay.css. */
  function shadowList(s) {
    var out = [];
    if (s.stroke > 0) {
      var k = s.stroke >= 2 ? 1.5 : 1;
      [[1, 3], [2, 2], [3, 1], [3, 0]].forEach(function (p) {
        [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (sg) {
          var x = p[0] * sg[0] * k, y = p[1] * sg[1] * k;
          var v = x + "px " + y + "px 0 #000";
          if (out.indexOf(v) < 0) out.push(v);
        });
      });
      out.push("0 " + 3 * k + "px 0 #000", "0 " + -3 * k + "px 0 #000");
    }
    return out.length ? out.join(", ") : "0 0 0 transparent";
  }

  function fontFamily(s) {
    var f = String(s.font == null ? "1" : s.font).trim();
    if (/^\d+$/.test(f)) {
      var row = CP.FONTS[+f] || CP.FONTS[1];
      loadWebFont(CP.WEB_FONTS[row[0]] || null);
      return row[2];
    }
    // Своё название — берём с Google Fonts (только буквы, цифры, пробелы).
    var name = f.replace(/[^A-Za-z0-9 ]/g, "").slice(0, 60);
    if (!name) return CP.FONTS[1][2];
    loadWebFont(name.replace(/ /g, "+") + ":wght@400;500;600;700;800;900");
    return "'" + name + "', " + CP.FONTS[1][2];
  }
  function loadWebFont(spec) {
    var href = spec ? "https://fonts.googleapis.com/css2?family=" + spec + "&display=swap" : "";
    if (fontLink && fontLink.getAttribute("href") === href) return;
    if (fontLink) { fontLink.parentNode.removeChild(fontLink); fontLink = null; }
    if (!href) return;
    fontLink = document.createElement("link");
    fontLink.rel = "stylesheet";
    fontLink.href = href;
    document.head.appendChild(fontLink);
  }

  function weightOf(w) {
    w = +w || 4;
    if (w >= 100) return Math.min(1000, w);
    return [200, 400, 600, 800, 1000][Math.min(5, Math.max(1, w)) - 1];
  }

  /* Внешний вид из настроек: классы на body и переменные на :root. */
  function applyLook(s) {
    var b = document.body, root = document.documentElement.style;
    document.documentElement.lang = s.lang === "en" ? "en" : "ru";   // переносы, выбор начертаний
    var cls = ["size-" + s.size, "lh-" + s.height];
    if (s.invert) cls.push("invert");
    // «Выезжают к центру» — это раскладка в две колонки + свой выезд
    // (30_render.js); пузыри SMS с ней не сочетаются.
    if (s.center || s.center_slide) cls.push("center");
    if (s.center_slide) cls.push("slide-center");
    if (s.sms && !s.center_slide) cls.push("sms");
    if (s.normal_chat) cls.push("normal-chat");
    if (s.small_caps) cls.push("small-caps");
    // Длинный ник — многоточием (nick_cut; у пузырей SMS своя плашка ника).
    if (CP.nickCut(s) && !s.sms) cls.push("nick-cut");
    // Служебные классы (cp-*) выставляет отрисовка — их не трогаем.
    var keep = Array.prototype.filter.call(b.classList, function (c) { return c.indexOf("cp-") === 0; });
    b.className = keep.concat(cls).join(" ");
    root.setProperty("--scale", String(s.scale || 1));
    // Целые пиксели экрана (30_render.js, «Целые пиксели»): межстрочный интервал, строка «кому
    // ответ» и зазор пузырей — округлённые; остаток у каждой строки добирает отрисовка.
    var sc = +s.scale || 1, fs = (CP.SIZES[s.size] || CP.SIZES[1]).font;
    var whole = function (v) { return (Math.round(v * sc) / sc).toFixed(3) + "px"; };
    var lh = [0, 1.3, 1.4, 1.5, 1.6, 1.7][s.height] || 0;
    if (lh) root.setProperty("--lh", whole(fs * lh)); else root.removeProperty("--lh");
    root.setProperty("--reply-lh", whole(fs * 0.7 * 1.3));
    root.setProperty("--sms-gap", whole(fs * 0.3));
    root.setProperty("--pad", whole(10));          // поля чата: при масштабе 1.15 это 11,5 px экрана
    root.setProperty("--pad-n", whole(8));         // «обычный чат на тёмном фоне»
    root.setProperty("--emote-scale", String(s.emote_scale || 1));
    root.setProperty("--weight", String(weightOf(s.weight)));
    root.setProperty("--ff", fontFamily(s));
    root.setProperty("--cp-shadow", shadowList(s));
    var blur = [0, 2, 4, 6][s.shadow] || 0;
    root.setProperty("--cp-filter", blur ? "drop-shadow(2px 2px " + blur + "px #000)" : "none");
    // Подсветка упоминаний: полоса — сам цвет, фон — он же на четверть.
    // ⚠️Фон считаем здесь, а не color-mix в стилях: в OBS до 30 (Chromium
    // 103) color-mix нет, и фон откатывался на жёлтый при любом выбранном цвете.
    var mrgb = CP.parseHex(s.highlight_mention_color) || CP.parseHex(CP.SCHEMA_BY_KEY.highlight_mention_color.def);
    root.setProperty("--mention-color", CP.hex(mrgb));
    root.setProperty("--mention-bg", "rgba(" + mrgb.join(",") + ",0.25)");
    lookEm = fs * sc;
    fitWidth();
  }

  /* Узкий источник (28.11): в «Сообщениях в центре» каждой половине достаётся половина ширины — при крупном шрифте в
   * узком виджете ник резался до «zrit…», а текст ломался посреди слов («больш|е»). Уже 18 размеров шрифта —
   * раскладка складывается: ник строкой над сообщением, оба по центру (overlay.css, body.center.cp-narrow). Считаем
   * при смене вида и размера источника — один раз, без замеров строк. */
  var lookEm = 20;
  function fitWidth() {
    var w = window.innerWidth || 0;
    document.body.classList.toggle("cp-narrow", w > 0 && w < lookEm * 18);
  }
  window.addEventListener("resize", fitWidth);

  function configureAll() {
    CP.Msg.configure(S);
    CP.Features.configure(S);
    CP.NetNote.configure(S);
    applyLook(S);
    CP.Render.resnap();                // размер, масштаб, шрифт — высоты строк заново к целым пикселям
    CP.Data.ensureBadges();            // включили бейджи Chatterino/FFZ/Homies — догрузить
  }

  /* Новые настройки (короткая ссылка или конфигуратор). */
  function update(next) {
    next = normalize(next);
    if (started && next.channel && next.channel !== S.channel) {
      location.reload();                   // другой канал — начинаем заново
      return;
    }
    var extraWas = JSON.stringify(S.channels || []);
    Object.keys(next).forEach(function (k) { S[k] = next[k]; });
    configureAll();
    // Поменяли дополнительные каналы — следить по-новому (80_live.js).
    if (started && JSON.stringify(S.channels || []) !== extraWas) CP.Live.changed();
  }

  function t(ru, en) { return S.lang === "en" ? en : ru; }

  /* Подключение к каналу. Нет ответа — повтор каждые 5–10 с, без ручных
   * действий; как только сеть вернулась — сразу. Несколько каналов — сначала
   * выбираем, где идёт эфир (80_live.js); S.channel остаётся основным. */
  function start(configId) {
    started = true;
    CP.Live.pick(S).then(function (login) { run(login, configId); });
  }

  function run(login, configId) {
    // Заставка по центру (35_splash.js) вместо строк «Подключаюсь…»/«подключён».
    // login — канал из настроек: логин Twitch или «kick:имя» (15.11).
    CP.Splash.connecting(login);
    // Канал нашёлся — сразу и к чату Twitch: подключение (~1 с) идёт, пока
    // грузятся смайлики, а не после них (30.09). Сообщения до готовности
    // смайликов придерживаются (openIrc). История — тоже сейчас, выводится
    // после смайликов.
    var recentP = null;
    CP.Data.onChannel = function (ch) {
      CP.Splash.channel(ch);
      openIrc(login);
      recentP = CP.Features.fetchRecent(login);
    };
    CP.Data.onEmoteAdded = CP.Showcase.show;     // новый смайлик канала — крупно по центру (37_showcase.js)
    CP.Data.init(S, login, configId).then(function (ok) {
      if (!ok) {
        CP.Splash.note(t("Канал не найден или нет связи — пробую снова",
                         "Channel not found or offline — retrying"));
        var again = setTimeout(retry, CP.backoff());
        var once = function () { clearTimeout(again); retry(); };
        CP.onlineHooks.push(once);
        function retry() {
          var i = CP.onlineHooks.indexOf(once);
          if (i >= 0) CP.onlineHooks.splice(i, 1);
          start(configId);
        }
        return;
      }
      // История — не дольше HIST_WAIT после смайликов: сервис истории завис —
      // открываемся без неё (позже её не выводим: встала бы после новых
      // сообщений). Не разобралась (сбой на старом сообщении) — чат всё равно
      // подключается: без этого он так и висел бы на заставке.
      var histOn = true;
      var histP = (recentP || Promise.resolve(null)).then(function (d) {
        if (histOn) return CP.Features.recent(login, Promise.resolve(d));
      }).catch(function () {});
      var giveUp = new Promise(function (r) { setTimeout(r, HIST_WAIT); });
      Promise.race([histP, giveUp]).then(function () {
        histOn = false;
        chatReady(login);
      });
    });
  }

  /* Соединение с чатом Twitch (одно на страницу). До готовности смайликов
   * (chatReady) сообщения копятся в early, заставка не уходит; dropAt — где
   * в early случился обрыв (до него — старое, после — с нового соединения). */
  var HIST_WAIT = 1500;
  var irc = null, ready = false, early = [], hold = null, dropAt = -1;
  var joinedOnce = false, inChat = false, gapEarly = false;

  /* Разобрать сообщения по очереди: сбой на одном не теряет остальные (как
   * в 00_irc.js) и не оставляет чат под заставкой. */
  function feed(list) {
    list.forEach(function (m) {
      try { CP.Features.onIrc(m, false); } catch (e) { if (window.console) console.error("chat: сообщение", e); }
    });
  }

  function openIrc(login) {
    if (irc) return;
    var onMsg = function (m) {
      if (!ready) early.push(m);
      else if (hold) hold.push(m);
      else CP.Features.onIrc(m, false);
    };
    // Канал Kick (15.11) — соединение с чатом Kick (01_kick.js): сообщения
    // приходят в том же виде, всё остальное ниже — общее.
    // Канал YouTube (18.11) — так же: соединение с пересылкой чата трансляции (01_youtube.js).
    var Conn = CP.Data.platform === "kick" ? CP.Kick.Conn : CP.Data.platform === "youtube" ? CP.YouTube.Conn : CP.Irc;
    // Канал PLUS (25.11): прямая связь с Twitch + резервная через наш сервер (02_twreserve.js) и плашка о сбое
    // (36_netnote.js). Рамку под плашку — сейчас, пока в чате нет строк. Остальным — как было.
    if (Conn === CP.Irc && CP.Data.ch && CP.Data.ch.reserve === true && S.reserve !== false && !S.preview) {
      Conn = CP.TwReserve.Conn;
      CP.NetNote.prepare();
    }
    irc = new Conn(CP.Data.platform === "twitch" ? login : CP.Data.ch, onMsg, function (state) {
      if (state === "joined") {
        inChat = true;
        if (!ready) {
          // Смайлики ещё грузятся — чат откроет chatReady. Переподключились
          // уже под заставкой — пропущенное доберёт он же.
          if (joinedOnce) gapEarly = true;
          joinedOnce = true;
          return;
        }
        // Снова в канале после разрыва — добрать пропущенное (Twitch его
        // не досылает). Первый вход не в счёт: там своя история (recent).
        if (!joinedOnce || hold) {
          joinedOnce = true;
          CP.Splash.connected();
          return;
        }
        if (CP.Splash.state() !== "spin") {
          // Разрыв был короче паузы заставки (плановое переподключение
          // Twitch) — чат на экране, ничего не придерживаем: добранное
          // просто досыпается.
          CP.Splash.connected();
          CP.Features.fillGap(login);
          return;
        }
        // Чат спрятан за заставкой: кружочки крутятся, пока добираем
        // (не дольше 4 с), новое тем временем копится — под заставкой его
        // не видно. Потом зелёное кольцо, и чат открывается уже со всеми
        // сообщениями по порядку (просьба владельца 26.09).
        hold = [];
        holdThenShow(login);
      } else if (state === "stalled" || state === "disconnected") {
        // Момент обрыва — по самому соединению (оно слышит и пульс), а не
        // по последнему сообщению: в тихом чате то было минуты назад.
        inChat = false;
        if (!ready && dropAt < 0) dropAt = early.length;
        CP.Features.noteLost(irc.lastRx);
        CP.Splash.lost(state === "stalled");
      }
    }, S);
    irc.connect();
    CP.irc = irc;                        // для диагностики из консоли
    CP.Live.watch();
  }

  /* Выпустить придержанное (hold) — после добора пропущенного, но не
   * позже 4 с — и открыть чат, если мы в канале. Своё придержанное: поздний
   * ответ добора прошлого обрыва не выпускает придержанное следующего. */
  function holdThenShow(login) {
    var mine = hold;
    var release = function () {
      if (!hold || hold !== mine) return;
      hold = null;
      feed(mine);
      if (inChat) CP.Splash.connected();
    };
    var cap = setTimeout(release, 4000);
    CP.Features.fillGap(login).then(function () { clearTimeout(cap); release(); });
  }

  /* Смайлики готовы (или вышел их срок, 10_data.js) и история выведена —
   * выводим накопленное с подключения и открываем чат. Больше, чем влезет
   * на экран (крупный канал), — старое только помечаем виденным (как добор).
   * Был обрыв под заставкой — сначала то, что до обрыва, потом добор, потом
   * пришедшее с нового соединения. */
  function chatReady(login) {
    ready = true;
    var list = early, cut = dropAt < 0 ? early.length : dropAt;
    early = [];
    var privs = 0;
    list.forEach(function (m) { if (m.command === "PRIVMSG") privs++; });
    var skip = privs - Math.max(20, S.max_lines || 60);
    var before = [], after = [];
    list.forEach(function (m, i) {
      if (m.command === "PRIVMSG" && skip > 0) { skip--; CP.Features.skip(m); return; }
      (i < cut ? before : after).push(m);
    });
    feed(before);
    if (gapEarly) {
      hold = after;
      holdThenShow(login);
      return;
    }
    feed(after);
    if (inChat) CP.Splash.connected();
  }

  function boot() {
    var q = new URLSearchParams(location.search);
    var configId = (q.get("config") || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32);
    S = normalize(CP.parseQuery(location.search));
    CP.registerProps();
    CP.Render.init(S);
    CP.Showcase.init(S);
    configureAll();

    // Конфигуратор: настройки приходят сообщением от родительской страницы.
    if (S.preview) {
      // Схема как у сайта (тёмная): при разных схемах браузер кладёт под
      // рамку предпросмотра непрозрачный белый фон. В OBS не трогаем.
      document.documentElement.style.colorScheme = "dark";
      window.addEventListener("message", function (ev) {
        var d = ev.data;
        if (!d || d.type !== "cp-settings" || typeof d.settings !== "object") return;
        var next = CP.parseObject(d.settings);
        next.preview = true;
        if (!started && next.channel) {
          // Был пример без канала (смайлики владельца) — начинаем с чистой
          // страницы; конфигуратор пришлёт настройки заново по cp-ready.
          location.replace(location.pathname + "?preview=true&channel=" + encodeURIComponent(next.channel));
          return;
        }
        var prev = { events: (S.events || []).slice(), off_commands: (S.off_commands || []).slice() };
        update(next);
        // Человек тронул настройку — пример её в деле (40_features.js, showcase).
        if (Array.isArray(d.touched) && d.touched.length) CP.Features.showcase(d.touched.slice(0, 20), prev);
      });
      if (window.parent !== window) window.parent.postMessage({ type: "cp-ready" }, "*");
      // Без канала — живые примеры, чтобы было видно, как выглядит чат.
      // Смайлики — с канала владельца, чтобы пример был с настоящими.
      if (!S.channel) {
        CP.Data.init(S, "legendaafk", "").then(function () {
          if (started) return;
          CP.Features.demo(4);
          var timer = setInterval(function () {
            if (started) clearInterval(timer); else CP.Features.demo(1);
          }, 2500);
        });
        return;
      }
    }

    if (configId) {
      // Короткая ссылка: настройки с сервера, правки — по нашему соединению.
      CP.Data.onSettings = function (obj) { update(CP.parseObject(obj)); };
      // 🔴«Не найдена» — только на НАСТОЯЩИЙ ответ «нет такой». Сбой сети,
      // перезапуск сервера, отказ «слишком часто» (пачка перезагрузок) — повтор с
      // нарастающей паузой: OBS часто стартует раньше сети, и раньше чат
      // оставался мёртвым до ручного обновления источника.
      var tries = 0;
      var loadCfg = function () {
        CP.fetchJSON(CP.OWN + "/overlay/configs/" + configId, { timeout: 15000, missingOk: true }).then(function (d) {
          if (d === null) {
            tries++;
            if (tries === 1 || tries % 5 === 0) {
              CP.Render.say(t("Нет связи с сервером — пробую снова…", "Can't reach the server — retrying…"), 0);
            }
            // Сеть вернулась — сразу, не дожидаясь конца паузы (она растёт до
            // 30 с, и чат, запущенный OBS без сети, потом столько же стоял).
            var retryCfg = function () {
              var i = CP.onlineHooks.indexOf(once);
              if (i >= 0) CP.onlineHooks.splice(i, 1);
              loadCfg();
            };
            var once = function () { clearTimeout(again); retryCfg(); };
            var again = setTimeout(retryCfg, Math.min(30000, 2000 * tries));
            CP.onlineHooks.push(once);
            return;
          }
          if (!d.settings) {
            CP.Render.say(t("Короткая ссылка не найдена — проверьте адрес", "Short link not found"), 0);
            return;
          }
          update(CP.parseObject(d.settings));
          if (!S.channel) { CP.Render.say(t("В настройках не указан канал", "No channel in settings"), 0); return; }
          start(configId);
        });
      };
      loadCfg();
      return;
    }

    if (!S.channel) {
      CP.Render.say(t("Укажите канал: ?channel=имя_канала или настройте чат на chat.eblo.id/chat",
                      "Set a channel: ?channel=name"), 0);
      return;
    }
    start("");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

})();
