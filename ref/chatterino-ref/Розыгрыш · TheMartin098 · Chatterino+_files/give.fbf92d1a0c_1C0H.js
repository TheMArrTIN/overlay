/*! Chatterino+ — розыгрыши 20261123-201546 — https://chat.eblo.id/chat/give/ */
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

CP.VERSION = "20261123-201546";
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

/* ==== src/give/00_mz.js ==== */
/* «Мозаика» страницы розыгрыша — форма панелей с рваным краем (перенос cabinet.js кабинета PLUS, который сам —
 * перенос src/common/09_mzj.js расширения): блок делится на клетки, углы — лесенки разной глубины, по сторонам —
 * редкие выбоины; контур клеток → clip-path (--shape-o кромке, --shape-i заливке). Настройки — из CSS блока:
 * --mz-c (клетка), --mz-steps, --mz-bites, --mz-depth, --mz-glitch (сбитые накладки текстуры).
 * Рисунок постоянный: зерно — от места блока на странице. Украшение: любая ошибка здесь страницу не роняет. */
var MZ = (function () {
  var SEL = ".panel";
  function rng(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
  function num(cs, p, d) { var v = parseFloat(cs.getPropertyValue(p)); return isFinite(v) ? v : d; }

  function carve(cols, rows, r, steps, bites, depth) {
    var m = new Uint8Array(cols * rows).fill(1);
    function off(x, y) { if (x >= 0 && y >= 0 && x < cols && y < rows) m[y * cols + x] = 0; }
    var deep = Math.floor(r() * 4);
    [[0, 0, 1, 1], [cols - 1, 0, -1, 1], [0, rows - 1, 1, -1], [cols - 1, rows - 1, -1, -1]].forEach(function (c, k) {
      var d = steps <= 0 ? 0 : Math.max(1, Math.round(steps * (0.4 + r() * 0.6)));
      if (k === deep && steps > 0) d = steps;
      for (var i = 0; i < d; i++) for (var j = 0; j < d - i; j++) off(c[0] + c[2] * i, c[1] + c[3] * j);
    });
    if (bites > 0) {
      var margin = Math.max(steps, 1) + 2;
      var side = function (len0, place) {
        for (var p = margin; p < len0 - margin; p++) {
          if (r() < bites) {
            var len = 1 + Math.floor(r() * 4);
            var dd = depth > 1 && r() < 0.35 ? 2 : 1;
            for (var a = 0; a < len && p + a < len0 - margin; a++) for (var b = 0; b < dd; b++) place(p + a, b);
            p += len + 2;
          }
        }
      };
      side(cols, function (x, b) { off(x, b); });
      side(cols, function (x, b) { off(x, rows - 1 - b); });
      side(rows, function (y, b) { off(b, y); });
      side(rows, function (y, b) { off(cols - 1 - b, y); });
    }
    return m;
  }
  function trace(m, cols, rows) {
    function on(x, y) { return x >= 0 && y >= 0 && x < cols && y < rows && m[y * cols + x] === 1; }
    var next = new Map(), count = 0;
    function add(x1, y1, x2, y2) { next.set(x1 * 65536 + y1, [x2, y2]); count++; }
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
      if (!on(x, y)) continue;
      if (!on(x, y - 1)) add(x, y, x + 1, y);
      if (!on(x + 1, y)) add(x + 1, y, x + 1, y + 1);
      if (!on(x, y + 1)) add(x + 1, y + 1, x, y + 1);
      if (!on(x - 1, y)) add(x, y + 1, x, y);
    }
    if (next.size !== count) return null;
    var start = null;
    next.forEach(function (_v, k) { var p = [Math.floor(k / 65536), k % 65536]; if (!start || p[1] < start[1] || (p[1] === start[1] && p[0] < start[0])) start = p; });
    var pts = [], cur = start;
    do { pts.push(cur); cur = next.get(cur[0] * 65536 + cur[1]); if (!cur || pts.length > count) return null; } while (cur[0] !== start[0] || cur[1] !== start[1]);
    if (pts.length !== count) return null;
    return pts.filter(function (b, i) {
      var a = pts[(i - 1 + pts.length) % pts.length], c = pts[(i + 1) % pts.length];
      return !((a[0] === b[0] && b[0] === c[0]) || (a[1] === b[1] && b[1] === c[1]));
    });
  }
  function inset(P) {
    var n = P.length;
    return P.map(function (b, i) {
      var a = P[(i - 1 + n) % n], c = P[(i + 1) % n];
      var d1 = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])], d2 = [Math.sign(c[0] - b[0]), Math.sign(c[1] - b[1])];
      return [b[0] - d1[1] - d2[1], b[1] + d1[0] + d2[0]];
    });
  }
  function poly(P, w, h) {
    return "polygon(" + P.map(function (p) {
      function f(v, full) { v = Math.max(0, Math.min(full, v)); return v > full / 2 ? "calc(100% - " + (full - v) + "px)" : v + "px"; }
      return f(p[0], w) + " " + f(p[1], h);
    }).join(",") + ")";
  }
  function decorate(el, w, h, c, r, glitch) {
    Array.prototype.forEach.call(el.querySelectorAll(":scope > .mz-g"), function (g) { g.remove(); });
    var cols = Math.round(w / c), rows = Math.round(h / c);
    if (cols < 12 || rows < 6) return;
    for (var i = 0; i < glitch; i++) {
      var gw = 3 + Math.floor(r() * 9), gh = 1 + Math.floor(r() * 2);
      var x = Math.floor(r() * (cols - gw)), y = Math.floor(r() * (rows - gh));
      if (r() < 0.6) { var sd = Math.floor(r() * 4); if (sd === 0) y = -1; else if (sd === 1) y = rows - gh + 1; else if (sd === 2) x = -1; else x = cols - gw + 1; }
      var g = document.createElement("i");
      g.className = "mz-g mz-shift";
      g.setAttribute("aria-hidden", "true");
      g.style.cssText = "left:" + x * c + "px;top:" + y * c + "px;width:" + gw * c + "px;height:" + gh * c + "px;background-position:" +
        Math.floor(r() * 7) * c + "px " + Math.floor(r() * 7) * c + "px";
      el.appendChild(g);
    }
  }
  function shape(el) {
    var cs = getComputedStyle(el);
    var steps = num(cs, "--mz-steps", -1);
    if (steps < 0) return;
    var w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    var sig = w + "x" + h;
    if (el.__mzSig === sig) return;
    el.__mzSig = sig;
    var c = num(cs, "--mz-c", 8);
    var cols = Math.max(6, Math.round(w / c)), rows = Math.max(4, Math.round(h / c));
    var r = rng(el.__mzSeed || 1);
    var small = w < 200 || h < 90;
    var pts = trace(carve(cols, rows, r, steps, small ? 0 : num(cs, "--mz-bites", 0.06), num(cs, "--mz-depth", 1)), cols, rows);
    if (pts) {
      var P = pts.map(function (p) { return [Math.round((p[0] * w) / cols), Math.round((p[1] * h) / rows)]; });
      el.style.setProperty("--shape-o", poly(P, w, h));
      el.style.setProperty("--shape-i", poly(inset(P), w, h));
      el.setAttribute("data-mz", "");
    }
    if (!small) decorate(el, w, h, c, rng((el.__mzSeed || 1) ^ 0x51ed27), num(cs, "--mz-glitch", 0));
  }
  var ro = typeof ResizeObserver === "function" ? new ResizeObserver(function (es) {
    es.forEach(function (e) { try { shape(e.target); } catch (x) { /* украшение */ } });
  }) : null;
  var seen = typeof WeakSet === "function" ? new WeakSet() : null;
  function scan(root) {
    if (!ro) return;
    Array.prototype.forEach.call((root || document).querySelectorAll(SEL), function (el, i) {
      if (seen.has(el)) return;
      seen.add(el);
      el.__mzSeed = hash((el.id || "") + "|" + el.className + "|" + i);
      ro.observe(el);
    });
  }
  return { scan: scan };
})();

/* ==== src/give/05_util.js ==== */
/* Общие мелочи страницы розыгрыша: построение разметки, числа и время по-русски, значки, подсказки «?», тосты. */
var U = {};

/** h("div.cls#id", {attr}, детки…) — элемент. Текст — только textContent (чужие ники и сообщения). */
U.h = function (sel, attrs) {
  var m = /^([a-z0-9]+)?((?:[.#][\w-]+)*)$/.exec(sel) || [];
  var e = document.createElement(m[1] || "div");
  (m[2] || "").replace(/([.#])([\w-]+)/g, function (_s, k, v) { if (k === ".") e.classList.add(v); else e.id = v; return ""; });
  var kids = Array.prototype.slice.call(arguments, 2);
  if (attrs && (typeof attrs !== "object" || attrs.nodeType || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
  if (attrs) Object.keys(attrs).forEach(function (k) {
    var v = attrs[k];
    if (v === undefined || v === null || v === false) return;
    if (k === "on") Object.keys(v).forEach(function (ev) { e.addEventListener(ev, v[ev]); });
    else if (k === "text") e.textContent = v;
    else if (k === "html") e.innerHTML = v;            // только наши постоянные строки (значки), не чужой текст
    else if (k === "style") e.style.cssText = v;
    else e.setAttribute(k, v === true ? "" : v);
  });
  (function put(list) {
    list.forEach(function (k) {
      if (k === null || k === undefined || k === false) return;
      if (Array.isArray(k)) put(k);
      else e.appendChild(k.nodeType ? k : document.createTextNode(String(k)));
    });
  })(kids);
  return e;
};
U.$ = function (s, root) { return (root || document).querySelector(s); };
U.$$ = function (s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); };

U.plural = function (n, one, few, many) {
  var a = Math.abs(n) % 100, b = a % 10;
  return a > 10 && a < 20 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many;
};
U.num = function (n) { return String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, " "); };
U.pn = function (n, one, few, many) { return U.num(n) + " " + U.plural(n, one, few, many); };
U.pad = function (n) { return (n < 10 ? "0" : "") + n; };
/** Длительность «мм:сс» или «ч:мм:сс». */
U.dur = function (sec) {
  sec = Math.max(0, Math.floor(sec));
  var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return (h ? h + ":" + U.pad(m) : U.pad(m)) + ":" + U.pad(s);
};
U.clock = function (ms) { var d = new Date(ms); return U.pad(d.getHours()) + ":" + U.pad(d.getMinutes()) + ":" + U.pad(d.getSeconds()); };
/** «6 лет», «3 месяца», «12 дней» — давность. */
U.age = function (ms) {
  var d = Math.max(0, (Date.now() - ms) / 86400000);
  if (d >= 365) { var y = Math.floor(d / 365); return U.pn(y, "год", "года", "лет"); }
  if (d >= 30) { var mo = Math.floor(d / 30); return U.pn(mo, "месяц", "месяца", "месяцев"); }
  var dd = Math.floor(d);
  return dd ? U.pn(dd, "день", "дня", "дней") : "сегодня";
};

/* Значки — свои рисунки в клетку (стиль «Мозаики»): подписчик, VIP, модератор, стример, впервые, через C+, PLUS. */
U.ICONS = {
  sub: '<svg viewBox="0 0 16 16"><path fill="#b8a7f0" d="M7 1h2v2h2v2h4v2h-2v2h-1v2h1v4h-2v-2h-2v-2H7v2H5v2H3v-4h1V9H3V7H1V5h4V3h2z"/></svg>',
  vip: '<svg viewBox="0 0 16 16"><path fill="#e87ce0" d="M2 3h3v2h1v2h1v2h2V7h1V5h1V3h3v2h-1v2h-1v2h-1v2h-1v2H7v-2H6V9H5V7H4V5H2z"/></svg>',
  mod: '<svg viewBox="0 0 16 16"><path fill="#3fb950" d="M10 1h5v5h-2v2h-2v2H9v2h2v2H9v-2H7v2H5v-2H3v-2h2v-2H3V8h2v2h2V8h2V6h2V4h2V3h-3z"/></svg>',
  host: '<svg viewBox="0 0 16 16"><path fill="#f24d5c" d="M2 3h9v3h3V4h1v8h-1v-2h-3v3H2z"/></svg>',
  first: '<svg viewBox="0 0 16 16"><path fill="#e0b64a" d="M7 1h2v4h4v2H9v4H7V7H3V5h4zM6 12h4v3H6z"/></svg>',
  btn: '<svg viewBox="0 0 16 16"><path fill="#b8a7f0" d="M6 1h4v2h2v2h2v4h-2v2h-2v2H6v-2H4V9H2V5h2V3h2zm1 4v2H5v2h2v2h2V9h2V7H9V5z"/></svg>',
  plus: '<svg viewBox="0 0 16 16"><path fill="#d9cffd" d="M6 1h4v5h5v4h-5v5H6v-5H1V6h5z"/></svg>',
  check: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M13 3h2v2h-1v2h-1v2h-1v2h-1v2H9v1H7v-1H5v-2H3V9H1V7h3v2h1v1h1v1h2V9h1V7h1V5h1V3z"/></svg>',
  down: '<svg viewBox="0 0 10 6"><path fill="currentColor" d="M0 0h10L5 6z"/></svg>',
  copy: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M5 1h9v10h-2V3H5zM2 4h9v11H2zm2 2v7h5V6z"/></svg>',
  file: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M3 1h7l3 3v11H3zm2 2v10h6V5H9V3zm1 5h4v1H6zm0 2h4v1H6z"/></svg>',
  dice: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M2 2h12v12H2zm2 2v8h8V4zm1 1h2v2H5zm4 4h2v2H9zM7 7h2v2H7z"/></svg>',
  stop: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M3 3h10v10H3z"/></svg>',
  play: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M4 2h2v1h2v1h2v1h2v1h2v4h-2v1h-2v1H8v1H6v1H4z"/></svg>',
  reroll: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M10 1h1v6h-1zM11 2h1v4h-1zM12 3h1v2h-1zM5 3h5v2H5zM3 5h2v2H3zM2 7h2v4H2zM3 11h2v2H3zM5 13h6v2H5zM11 11h2v2h-2zM12 8h2v3h-2z"/></svg>',
  users: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M4 2h4v1h1v4H8v1H4V7H3V3h1zM2 9h8v1h1v4H1v-4h1zm9-6h2v1h1v3h-1v1h-2zm1 6h2v1h1v4h-2v-4h-1z"/></svg>'
};
/** Логотип страниц розыгрыша: ссылкой — только «Chatterino+», подпись рядом — просто текст.
 * 🔴До 22.11 подпись «Розыгрыш» была внутри ссылки и подчёркивалась вместе с ней при наведении. */
U.brand = function (sub) {
  return U.h("div.brand", U.h("a", { href: "/chatterino/" }, U.h("img", { src: "/chat/static/logo.png", alt: "", width: "26", height: "26" }),
    "Chatterino+"), sub ? U.h("span", sub) : null);
};
U.ico = function (name, title) {
  var s = U.h("span.ico", { html: U.ICONS[name] || "", title: title || null });
  return s;
};

/* Подсказки «?»: один плавающий блок на страницу, показ по наведению и фокусу.
   23.11: подсказка не переживает свой элемент. Его убрали или спрятали прямо под мышью («×» у числа в «Фоллоу на
   канал», перерисованный список участников и каналов) — «мышь ушла» с него уже не случится, и подсказка висела
   поверх страницы до прокрутки. Теперь она гаснет, как только элемента нет на странице или он не виден, и когда
   мышь стоит над чем-то другим. */
U.q = function (text) { return U.h("span.q", { tabindex: "0", "data-tip": text, "aria-label": text, role: "img" }, "?"); };
(function () {
  var tip = null, owner = null;
  function seen(el) { return !!(el && el.isConnected && el.getClientRects().length); }
  function show(el) {
    if (!seen(el)) { hide(); return; }
    owner = el;
    if (!tip) { tip = U.h("div.tipbox", { role: "tooltip" }); document.body.appendChild(tip); }
    tip.textContent = el.getAttribute("data-tip");
    tip.hidden = false;
    var r = el.getBoundingClientRect(), tw = Math.min(280, window.innerWidth - 24);
    tip.style.maxWidth = tw + "px";
    var w = tip.offsetWidth || tw;          // короткая подсказка (ник) — по центру над/под элементом
    var x = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), window.innerWidth - w - 12);
    tip.style.left = x + "px";
    var th = tip.offsetHeight;
    tip.style.top = (r.top - th - 8 > 8 ? r.top - th - 8 : r.bottom + 8) + "px";
  }
  function hide(el) { if (tip && (!el || owner === el)) { tip.hidden = true; owner = null; } }
  document.addEventListener("mouseover", function (e) {
    var q = e.target.closest && e.target.closest("[data-tip]");
    if (q) show(q);
    else if (owner && owner !== document.activeElement) hide();   // мышь над другим — подсказка мыши гаснет
  });
  document.addEventListener("mouseout", function (e) { var q = e.target.closest && e.target.closest("[data-tip]"); if (q) hide(q); });
  document.addEventListener("focusin", function (e) { if (e.target.getAttribute && e.target.getAttribute("data-tip")) show(e.target); });
  document.addEventListener("focusout", function (e) { hide(e.target); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") hide(); });
  window.addEventListener("scroll", function () { hide(); }, true);
  window.addEventListener("blur", function () { hide(); });
  // Элемент подсказки убрали или спрятали — гасим сразу, не дожидаясь движения мыши; у него сняли подсказку
  // (условие снова доступно) — тоже; поменяли текст — показываем новый. Пока подсказки нет, проверка ничего не
  // стоит (owner пуст); пока она есть — одна проверка на пачку изменений страницы.
  if (window.MutationObserver) {
    new MutationObserver(function () {
      if (!owner) return;
      var t = owner.getAttribute("data-tip");
      if (!t || !seen(owner)) hide();
      else if (tip.textContent !== t) show(owner);
    }).observe(document.documentElement, { childList: true, subtree: true, attributes: true,
                                           attributeFilter: ["hidden", "class", "style", "data-tip"] });
  }
})();

U.toast = (function () {
  var el = null, t = 0;
  return function (text) {
    if (!el) { el = U.h("div.toast", { role: "status" }); document.body.appendChild(el); }
    el.textContent = text;
    el.hidden = false;
    clearTimeout(t);
    t = setTimeout(function () { el.hidden = true; }, Math.min(6000, 1800 + text.length * 45));
  };
})();

/** Окно «Уверен?»: заголовок, что именно произойдёт (пункты), что останется, кнопка действия.
 * Promise<true|false>. Esc и щелчок мимо — отмена; Enter — действие. */
U.confirm = function (title, items, keep, okText) {
  return new Promise(function (res) {
    var ok = U.h("button.btn.bad", { type: "button" }, okText);
    var no = U.h("button.btn.ghost", { type: "button" }, "Отмена");
    var list = U.h("ul.dlg-list");
    items.forEach(function (t) { list.appendChild(U.h("li", t)); });
    var box = U.h("div.dlg.in", { role: "alertdialog", "aria-modal": "true", "aria-label": title },
      U.h("div.dlg-h", title), list, keep ? U.h("div.note", keep) : null, U.h("div.dlg-b", no, ok));
    var back = U.h("div.dlg-back", box);
    function done(v) { document.removeEventListener("keydown", key, true); back.remove(); res(v); }
    function key(e) {
      if (e.key === "Escape") { e.preventDefault(); done(false); }
      else if (e.key === "Enter") { e.preventDefault(); done(true); }
    }
    ok.addEventListener("click", function () { done(true); });
    no.addEventListener("click", function () { done(false); });
    back.addEventListener("mousedown", function (e) { if (e.target === back) done(false); });
    document.addEventListener("keydown", key, true);
    document.body.appendChild(back);
    if (typeof MZ !== "undefined") MZ.scan(back);
    no.focus();
  });
};

/** Выключатель. onChange(новое значение). */
U.toggle = function (on, onChange, label) {
  var b = U.h("button.tg", { type: "button", role: "switch", "aria-checked": on ? "true" : "false", "aria-label": label || null });
  if (on) b.classList.add("on");
  b.addEventListener("click", function () {
    var v = !b.classList.contains("on");
    b.classList.toggle("on", v);
    b.setAttribute("aria-checked", v ? "true" : "false");
    onChange(v);
  });
  return b;
};
U.setToggle = function (b, on) { b.classList.toggle("on", !!on); b.setAttribute("aria-checked", on ? "true" : "false"); };

/** Переключатель из нескольких: items = [[значение, подпись], …]. */
U.seg = function (items, value, onChange, wide) {
  var s = U.h("div.seg" + (wide ? ".wide" : ""), { role: "radiogroup" });
  items.forEach(function (it) {
    var b = U.h("button", { type: "button", role: "radio", "data-v": String(it[0]), "aria-checked": String(it[0]) === String(value) ? "true" : "false" }, it[1]);
    if (String(it[0]) === String(value)) b.classList.add("on");
    b.addEventListener("click", function () {
      U.$$("button", s).forEach(function (x) { var on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-checked", on ? "true" : "false"); });
      onChange(it[0]);
    });
    s.appendChild(b);
  });
  return s;
};
U.setSeg = function (s, value) {
  U.$$("button", s).forEach(function (x) { var on = x.getAttribute("data-v") === String(value); x.classList.toggle("on", on); x.setAttribute("aria-checked", on ? "true" : "false"); });
};

/** Выпадающий список в поле: items = [[значение, подпись], …]. */
U.select = function (items, value, onChange, fmt) {
  var sel = U.h("select");
  items.forEach(function (it) { sel.appendChild(U.h("option" + (it[0] === "__in" ? ".in" : ""), { value: String(it[0]) }, it[1])); });
  sel.addEventListener("change", function () { onChange(sel.value); });
  var box = U.h("div.field", sel);
  box.__fmt = fmt || null;
  U.selSet(box, value);
  return box;
};
/** Поставить значение выпадающему списку. 🔴До 22.11 значение не из списка (режим чата, выставленный в самом Twitch,
 * например «только с фоллоу 30 мин»; старое значение из базы) показывалось ПУСТЫМ полем. Теперь — отдельной
 * строкой списка с понятной подписью (box.__fmt), и при следующей смене она исчезает. */
U.selSet = function (box, value, force) {
  var sel = box.querySelector("select");
  if (!sel || (!force && document.activeElement === sel)) return;
  var v = String(value);
  var extra = sel.querySelector("option.cur");
  var has = Array.prototype.some.call(sel.options, function (o) { return o.value === v && o !== extra; });
  if (has) { if (extra) extra.remove(); }
  else {
    if (!extra) { extra = U.h("option.cur", { value: v }); sel.insertBefore(extra, sel.querySelector("option.in")); }
    extra.value = v;
    extra.textContent = box.__fmt ? box.__fmt(value) : v;
  }
  sel.value = v;
};

/* ── Сроки и времена (владелец 22.11) ──
 * U.span(сек) — «45 с», «2 мин 30 с», «1 ч 30 мин», «3 дня», «2 года».
 * U.dsel — выпадающий список со временем: готовые варианты + «Ввести…» (число и единица: секунды / минуты / часы /
 * дни — какие подходят), значение не из списка видно как есть. spec: {opts: [[значение, подпись]…], base: секунд в
 * единице значения (1 — секунды, 60 — минуты), units: "smhd" (какие единицы предложить), min, max (в единицах
 * значения), fmt(значение) → подпись, toVal(число) → значение (по умолчанию само число), num(значение) → число,
 * range: подпись границ для подсказки («от 3 с до 2 мин»)}. */
U.span = function (sec, gen) {
  // gen — после «от», «младше»: «от 1 дня», «от 2 дней», «от 1 года», «от 5 лет».
  var g = function (n, one, few, many, gone, gmany) {
    if (!gen) return U.pn(n, one, few, many);
    return U.num(n) + " " + (n % 10 === 1 && n % 100 !== 11 ? gone : gmany);
  };
  sec = Math.max(0, Math.round(+sec || 0));
  if (!sec) return "0 с";
  var y = 365 * 86400;
  if (sec >= y && sec % y === 0) return g(sec / y, "год", "года", "лет", "года", "лет");
  var d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  var parts = [];
  if (d) parts.push(g(d, "день", "дня", "дней", "дня", "дней"));
  if (h) parts.push(h + " ч");
  if (m) parts.push(m + " мин");
  if (s) parts.push(s + " с");
  return parts.slice(0, 2).join(" ");
};
U.UNITS = { s: [1, "секунды"], m: [60, "минуты"], h: [3600, "часы"], d: [86400, "дни"] };
U.dsel = function (spec, value, onChange) {
  var num = spec.num || function (v) { return +v; };
  var toVal = spec.toVal || function (n) { return n; };
  var base = spec.base || 1;
  var items = spec.opts.concat([["__in", "Ввести…"]]);
  var box = U.select(items, value, function (v) {
    if (v !== "__in") { box.__val = v; onChange(v); return; }
    U.selSet(box, box.__val, true);
    edit();
  }, spec.fmt);
  box.classList.add("dsel");
  box.__val = value;
  var units = (spec.units || "smhd").split("");
  function edit() {
    if (box.__ed) return;
    var sec = Math.max(0, num(box.__val) * base) || 0;
    // Пусто (выключено / «вручную») — единица по смыслу поля (spec.unit), иначе — крупнейшая, что делит значение.
    var u = spec.unit && units.indexOf(spec.unit) >= 0 ? spec.unit : units[0];
    for (var i = units.length - 1; i >= 0; i--) { var f = U.UNITS[units[i]][0]; if (sec && sec % f === 0) { u = units[i]; break; } }
    var inp = U.h("input", { type: "number", min: "0", step: "1", inputmode: "numeric", "aria-label": "Число", placeholder: "число",
      value: sec ? String(sec / U.UNITS[u][0]) : "" });
    var us = U.h("select", { "aria-label": "Единица" });
    units.forEach(function (k) { us.appendChild(U.h("option", { value: k }, U.UNITS[k][1])); });
    us.value = u;
    var ok = U.h("button.btn.sm", { type: "button" }, "ОК");
    var no = U.h("button.x", { type: "button", "aria-label": "Отмена", title: "Отмена" }, "×");
    var ed = U.h("div.dsel-ed", U.h("div.field.n", inp), U.h("div.field.u", us), ok, no);
    if (spec.range) ed.setAttribute("data-tip", spec.range);
    box.__ed = ed;
    box.hidden = true;
    box.parentNode.insertBefore(ed, box.nextSibling);
    // Число, единица и кнопки не влезут в узкую колонку — строка настройки переносит их под подпись.
    var row = box.closest(".row, .ovrow");
    if (row) row.classList.add("editing");
    inp.focus();
    inp.select();
    function close() { ed.remove(); box.__ed = null; box.hidden = false; if (row) row.classList.remove("editing"); }
    function apply() {
      var n = parseFloat(String(inp.value).replace(",", "."));
      if (!isFinite(n) || n < 0) { U.toast("Впиши число"); inp.focus(); return; }
      var v = Math.round((n * U.UNITS[us.value][0]) / base);
      if ((spec.min !== undefined && v < spec.min) || (spec.max !== undefined && v > spec.max)) {
        U.toast(spec.range ? "Можно " + spec.range : "Такое время нельзя");
        inp.focus();
        return;
      }
      close();
      var val = toVal(v);
      box.__val = val;
      U.selSet(box, val, true);
      onChange(String(val));
    }
    ok.addEventListener("click", apply);
    no.addEventListener("click", close);
    ed.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); apply(); }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
    });
  }
  box.__set = function (v) { if (box.__ed) return; box.__val = v; U.selSet(box, v); };
  return box;
};

/** Аватарка-заглушка «в клетку» по нику (нет картинки или образцовый режим). */
U.mosaicAva = (function () {
  var cache = {};
  var PAL = [["#b8a7f0", "#7e6fc4", "#2a2442"], ["#85c79d", "#3fb950", "#142219"], ["#f0cd78", "#e0b64a", "#2a2312"],
             ["#ff8a95", "#f24d5c", "#261a1d"], ["#9fd3ff", "#4a8fd6", "#13202d"], ["#e8a8f0", "#c05bd0", "#2a1630"]];
  return function (seed) {
    if (cache[seed]) return cache[seed];
    var h = 2166136261;
    for (var i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
    var pal = PAL[(h >>> 0) % PAL.length];
    var c = document.createElement("canvas");
    c.width = c.height = 8;
    var x = c.getContext("2d");
    x.fillStyle = pal[2]; x.fillRect(0, 0, 8, 8);
    var r = h >>> 0;
    for (var yy = 0; yy < 8; yy++) for (var xx = 0; xx < 4; xx++) {
      r = (Math.imul(r, 1103515245) + 12345) >>> 0;
      var v = (r >>> 16) % 10;
      if (v < 4) { x.fillStyle = v < 1 ? pal[0] : pal[1]; x.fillRect(xx, yy, 1, 1); x.fillRect(7 - xx, yy, 1, 1); }
    }
    return (cache[seed] = c.toDataURL());
  };
})();
U.ava = function (url, seed) { return url && CP.safeImg(url) ? url : U.mosaicAva(seed || "?"); };
/** Картинка аватарки: заглушка «в клетку» — без размытия (класс px). */
U.avaImg = function (url, seed, size, cls) {
  var real = url && CP.safeImg(url);
  return U.h("img" + (cls ? "." + cls : "") + (real ? "" : ".px"), { alt: "", src: real ? url : U.mosaicAva(seed || "?"), width: String(size), height: String(size),
    loading: "lazy", referrerpolicy: "no-referrer" });
};

/** Ник с цветом или пейнтом PLUS. who = {name, login, color, paint: {id, v, spec}}. */
U.nick = function (who, cls) {
  var n = U.h("span" + (cls ? "." + cls : ""), who.name || who.login || "?");
  if (who.paint && who.paint.spec) {
    var pc = CP.Paints.plus(who.paint.id, who.paint.v, who.paint.spec, { shadows: true });
    if (pc) { CP.Paints.wear(n, pc, (CP.Paints.animOf(who.paint.spec) || {}).speed); return n; }
  }
  if (who.color) n.style.color = CP.readableColor ? CP.readableColor(who.color) : who.color;
  return n;
};

/* ==== src/give/10_model.js ==== */
/* Состояние розыгрыша на странице и источник данных.
 *
 * Страница держит ОДНО состояние (St.s) и перерисовывает свои блоки при его смене (St.on). Всё, что меняет
 * розыгрыш, идёт действием St.act(вид, данные) — в источник: настоящий (сервер, 80_live.js) или образцовый (Demo
 * ниже, ?demo=1). Источник присылает новое состояние целиком или частями (St.set). Участники — отдельно, страницами
 * (St.people), потому что их бывают десятки тысяч.
 *
 * Состояние (s):
 *   chan {login, name, avatar}; me {login, name, avatar, role: broadcaster|lead|mod}; plus — создатель PLUS (совместно);
 *   status: draft | open | closed | winner;  collect — идёт ли сбор (и во время выбора победителя);  s — условия (St.DEF);
 *   n {all, ok, btn, first, subs, rate}: всего написали, проходят условия, кнопкой C+, впервые, подписчиков, за минуту;
 *   opened, closes, closed — время (мс);  read {up, of, gaps: [[с, по]…]} — сколько путей читает чат;
 *   commit — отпечаток списка до выбора, seed — зерно (раскрыто после выбора);
 *   winners [{uid, login, name, avatar, color, paint, at, st: wait|ok|skip, why, replied, msgs: [{t, text}], f: {…}}];
 *   editors [{login, name, avatar}];  log [{t, who, text}];  modes {slow, followers, subs, emote, unique, changed}. */
var St = {
  s: null,
  subs: [],
  src: null,
  DEF: {
    entry: "word", words: "", match: "any", button: true,
    subs: "all", follow: "any", first: "allow", age: 0, mods: "allow", vips: "allow", shared: false, plusOnly: false, cplus: false,
    pastWin: false, block: "", luckSub: 1, luckPlus: 1,
    closeIn: 0, warn: true, spin: 7, reply: 0, announce: true,
    ovOpen: true, ovOpenFor: 0, ovClosed: false, ovClosedFor: 15, ovRoll: false, ovWin: false, ovWinFor: 30, ovAnim: "slide"
  },
  set: function (patch) {
    var s = this.s || {};
    Object.keys(patch).forEach(function (k) { s[k] = patch[k]; });
    this.s = s;
    var keys = Object.keys(patch);
    this.subs.forEach(function (f) { try { f(keys); } catch (e) { console.error(e); } });
  },
  on: function (f) { this.subs.push(f); },
  act: function (op, data) { if (this.src) this.src.act(op, data || {}); },
  /** Страница участников: {q, view: all|off|btn, from, count} → Promise {total, rows}. */
  people: function (q) { return this.src ? this.src.people(q) : Promise.resolve({ total: 0, rows: [] }); },
  can: function () { return !!this.s && !!this.s.me; }
};

/** Почему участник не проходит условия ("" — проходит). Те же правила, что на сервере (giveaways.py: _why). */
St.why = function (p, s) {
  if (p.removed) return "убран вручную";
  if (p.host) return "стример канала";
  if (p.bot) return "бот";
  if (s.subs === "only" && !p.sub) return "не подписчик";
  if (s.subs === "no" && p.sub) return "подписчик";
  if (s.first === "deny" && p.first) return "впервые пишет на канале";
  if (s.first === "only" && !p.first) return "пишет не впервые";
  if (s.mods === "deny" && p.mod) return "модератор";
  if (s.vips === "deny" && p.vip) return "VIP";
  if (!s.shared && p.guest) return "гость совместного стрима";
  if (s.plusOnly && !p.plus) return "не саб PLUS";
  if (s.cplus && !s.plusOnly && !p.cp && !p.plus) return "не пользуется Chatterino+";
  if (s.pastWin && p.pastWin) return "уже выигрывал";
  if (p.btn && !p.chat && !s.button) return "только кнопка Chatterino+";
  if (s.age && p.created && Date.now() - p.created < s.age * 86400000) return "аккаунт младше " + s.age + " дн.";
  return "";
};

/* ── Образцовый источник (?demo=1): выдуманный канал и зрители, живой сбор, рулетка, ответ победителя. Те же
   действия и то же состояние, что у сервера. ?scene=draft|open|closed|roll|winner — сразу нужная сцена (снимки). ── */
var Demo = (function () {
  var SYL = ["ko", "ri", "na", "max", "lu", "zor", "ki", "ra", "mi", "do", "vel", "sha", "ten", "fox", "kot", "nya", "bro", "zen",
             "pix", "red", "blu", "neo", "art", "dim", "lex", "tor", "vik", "yas", "ego", "mur"];
  var TAIL = ["", "", "_", "_tv", "228", "_ttv", "2007", "x", "777", "_pro", "_gg", "13", "_no"];
  var COLORS = ["#ff7f50", "#1e90ff", "#9acd32", "#ff69b4", "#daa520", "#5f9ea0", "#b8a7f0", "#00ff7f", "#d2691e", "#8a2be2"];
  var PAINT = { id: 1, v: 1, spec: { type: "linear", angle: 90, tiles: 1, stops: [[0, "#d9cffd"], [0.5, "#b8a7f0"], [1, "#7ee0ff"]], shadows: [], anim: { kind: "slide", speed: 6 } } };
  var OTHER = ["привет чат", "KEKW", "когда розыгрыш?", "ахахах", "го го го", "+", "LUL", "я тут", "удачи всем", "что разыгрываем?",
               "PogChamp", "стример топ", "ну давай же", "в прошлый раз не повезло", "😂😂", "Clap"];
  var rnd = (function (seed) { return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; })(7);
  var pool = [], people = [], byUid = {}, chatSubs = [], timers = [];
  for (var i = 0; i < 9000; i++) {
    var login = SYL[Math.floor(rnd() * SYL.length)] + SYL[Math.floor(rnd() * SYL.length)] + TAIL[Math.floor(rnd() * TAIL.length)];
    var name = rnd() < 0.3 ? login.charAt(0).toUpperCase() + login.slice(1) : login;
    pool.push({ uid: String(100000 + i), login: login + (i % 7 === 0 ? i % 100 : ""), name: name + (i % 7 === 0 ? i % 100 : ""),
      color: COLORS[Math.floor(rnd() * COLORS.length)], sub: rnd() < 0.13, months: 1 + Math.floor(rnd() * 30), first: rnd() < 0.08,
      vip: rnd() < 0.004, mod: rnd() < 0.002, plus: rnd() < 0.03, cp: rnd() < 0.3, guest: rnd() < 0.01, bot: i === 5, created: Date.now() - (30 + rnd() * 3000) * 86400000 });
  }
  pool.forEach(function (p) { if (p.plus && rnd() < 0.5) p.paint = PAINT; });
  var ME = { login: "rish098", name: "rish098", avatar: "", role: "broadcaster" };

  function state0() {
    return {
      chan: { login: "bratishkinoff", name: "bratishkinoff", avatar: "" }, me: ME, plus: true, status: "draft", collect: false,
      s: Object.assign({}, St.DEF, { words: "xbox" }),
      n: { all: 0, ok: 0, btn: 0, first: 0, subs: 0, rate: 0 }, opened: 0, closes: 0, closed: 0,
      read: { up: 2, of: 2, gaps: [] }, commit: "", seed: "", winners: [],
      editors: [ME, { login: "moder_lena", name: "moder_lena", avatar: "" }],
      log: [{ t: Date.now() - 60000, who: "rish098", text: "создал розыгрыш" }],
      modes: { slow: 0, followers: -1, subs: false, emote: false, unique: false, changed: false }, ended: 0, owed: []
    };
  }
  function log(text, who) { var l = St.s.log.slice(); l.unshift({ t: Date.now(), who: who || ME.name, text: text }); St.set({ log: l.slice(0, 200) }); }
  function recount() {
    var s = St.s.s, n = { all: people.length, ok: 0, btn: 0, first: 0, subs: 0, rate: St.s.n.rate };
    people.forEach(function (p) {
      if (!St.why(p, s)) n.ok++;
      if (p.btn) n.btn++;
      if (p.first) n.first++;
      if (p.sub) n.subs++;
    });
    St.set({ n: n });
  }
  function join(p, viaBtn, chatLine) {
    var q = byUid[p.uid];
    if (!q) {
      q = Object.assign({}, p, { at: Date.now(), msgs: 0, chat: !viaBtn, btn: !!viaBtn });
      byUid[p.uid] = q;
      people.push(q);
    }
    if (viaBtn) q.btn = true; else q.chat = true;
    q.msgs++;
    if (chatLine) q.last = chatLine;
    return q;
  }
  function emitChat(p, text, hit) { chatSubs.forEach(function (f) { f({ who: p, text: text, hit: hit, t: Date.now() }); }); }
  function every(ms, f) { var t = setInterval(f, ms); timers.push(t); return t; }

  var chatTimer = 0, joinTimer = 0, tick = 0;
  function startChat() {
    if (chatTimer) return;
    chatTimer = every(70, function () {
      var p = pool[Math.floor(rnd() * pool.length)];
      var open = !!St.s.collect;
      var kw = open && rnd() < 0.62;
      var text = kw ? (rnd() < 0.16 ? "xbox ͏" : rnd() < 0.5 ? "xbox" : "XBOX") : OTHER[Math.floor(rnd() * OTHER.length)];
      var w = St.s.winners[St.s.winners.length - 1];
      if (w && w.st === "wait" && p.uid === w.uid) return;
      emitChat(p, text, kw);
      if (kw) join(p, false, text);
    });
  }
  function startJoins() {
    if (joinTimer) return;
    var t0 = Date.now() - (St.s.opened ? Math.min(240000, Date.now() - St.s.opened) : 0), last = people.length, hist = [];
    joinTimer = every(250, function () {
      if (!St.s.collect) return;
      var el = (Date.now() - t0) / 1000;
      var k = Math.max(1, Math.round(9 * Math.exp(-el / 240) + rnd() * 3));
      for (var i = 0; i < k; i++) {
        var p = pool[Math.floor(rnd() * pool.length)];
        join(p, rnd() < 0.07, null);
      }
      hist.push([Date.now(), people.length]);
      while (hist.length && hist[0][0] < Date.now() - 60000) hist.shift();
      // Темп «за минуту» — по накопленному окну; пока окно короче 5 с — прежнее значение.
      if (hist.length > 1 && Date.now() - hist[0][0] >= 5000) St.s.n.rate = Math.round((people.length - hist[0][1]) * 60000 / (Date.now() - hist[0][0]));
      if (++tick % 2 === 0 || people.length - last > 20) { last = people.length; recount(); }
      if (St.s.closes && Date.now() >= St.s.closes) api.act("stop");
    });
  }
  function hex(n) { var s = ""; for (var i = 0; i < n; i++) s += "0123456789abcdef".charAt(Math.floor(Math.random() * 16)); return s; }

  function pickWinner() {
    var s = St.s.s;
    var ok = people.filter(function (p) {
      return !St.why(p, s) && !St.s.winners.some(function (w) { return w.uid === p.uid; });
    });
    if (!ok.length) return null;
    // Удача: вес подписчику и PLUS.
    var tot = 0, ws = ok.map(function (p) { var w = 1 * (p.sub ? s.luckSub : 1) * (p.plus ? s.luckPlus : 1); tot += w; return w; });
    var r = Math.random() * tot;
    for (var i = 0; i < ok.length; i++) { r -= ws[i]; if (r <= 0) return ok[i]; }
    return ok[ok.length - 1];
  }
  function winnerOf(p, at) {
    return { uid: p.uid, login: p.login, name: p.name, avatar: "", color: p.color, paint: p.paint || null, at: at, st: "wait", why: "",
      replied: 0, msgs: [], f: { created: p.created, follow: p.created + 86400000 * 200, sub: p.sub, months: p.months, plus: p.plus,
        first: p.first, vip: p.vip, mod: p.mod, msgs: p.msgs, joined: p.at, btn: p.btn && !p.chat } };
  }
  var replyTimer = 0;
  function waitReply(w) {
    clearTimeout(replyTimer);
    replyTimer = setTimeout(function () {
      var cur = St.s.winners[St.s.winners.length - 1];
      if (!cur || cur.uid !== w.uid || cur.st !== "wait") return;
      var msg = { t: Date.now(), text: "Я ТУТ!!! 🎉 спасибо!" };
      var ws = St.s.winners.slice();
      ws[ws.length - 1] = Object.assign({}, cur, { msgs: cur.msgs.concat([msg]), replied: Date.now() });
      St.set({ winners: ws });
      emitChat(byUid[w.uid] || w, msg.text, false);
    }, 6500);
  }

  var api = {
    act: function (op, d) {
      var s = St.s;
      if (op === "set") {
        St.set({ s: Object.assign({}, s.s, d) });
        recount();
      } else if (op === "start") {
        var now = Date.now();
        St.set({ status: "open", collect: true, opened: now, closes: s.s.closeIn ? now + s.s.closeIn * 1000 : 0, closed: 0 });
        log("начал набор");
        startJoins();
      } else if (op === "stop") {
        St.set({ status: s.status === "open" ? "closed" : s.status, collect: false, closed: Date.now(), closes: 0 });
        recount();
        log("закончил набор: " + U.pn(St.s.n.ok, "участник", "участника", "участников"));
      } else if (op === "resume") {
        St.set({ status: s.status === "closed" ? "open" : s.status, collect: true, closes: s.s.closeIn ? Date.now() + s.s.closeIn * 1000 : 0, closed: 0 });
        startJoins();
        log("продолжил набор");
      } else if (op === "draw") {
        var cw = s.winners[s.winners.length - 1];
        if (cw && cw.st === "wait") {
          // «Ещё победитель»: этот остаётся победителем (как на сервере, _finalize).
          var wsD = s.winners.slice();
          wsD[wsD.length - 1] = Object.assign({}, cw, { st: "ok" });
          St.set({ winners: wsD });
        }
        var p = pickWinner();
        if (!p) { U.toast("Никто не проходит условия"); return; }
        var w = winnerOf(p, Date.now() + s.s.spin * 1000);
        St.set({ status: "winner", commit: s.commit || hex(64), winners: s.winners.concat([w]) });
        log("выбирает победителя…");
        setTimeout(function () { log("победитель — " + w.name); waitReply(w); }, s.s.spin * 1000);
      } else if (op === "reroll") {
        var ws = s.winners.slice(), cur = ws[ws.length - 1];
        if (!cur) return;
        ws[ws.length - 1] = Object.assign({}, cur, { st: "skip", why: d.why || "" });
        St.set({ winners: ws, ended: 0 });
        log("реролл: " + cur.name + (d.why ? " (" + d.why + ")" : ""));
        api.act("draw");
      } else if (op === "remove") {
        var q = byUid[d.uid];
        if (q) { q.removed = !q.removed; recount(); log((q.removed ? "убрал " : "вернул ") + q.name); }
      } else if (op === "modes") {
        St.set({ modes: Object.assign({}, s.modes, d, { changed: true }) });
        log("изменил режим чата");
      } else if (op === "modesBack") {
        St.set({ modes: { slow: 0, followers: -1, subs: false, emote: false, unique: false, changed: false } });
        log("вернул режимы чата как было");
      } else if (op === "reset") {
        people = []; byUid = {};
        var ov = {};
        Object.keys(s.s).forEach(function (k) { if (k.indexOf("ov") === 0) ov[k] = s.s[k]; });
        St.set({ status: "draft", collect: false, opened: 0, closes: 0, closed: 0, winners: [], commit: "", seed: "",
          s: Object.assign({}, St.DEF, ov), n: { all: 0, ok: 0, btn: 0, first: 0, subs: 0, rate: 0 }, ended: 0, owed: [] });
        log("завершил розыгрыш");
      } else if (op === "autoreroll") {
        var wsA = s.winners.slice(), wA = wsA[wsA.length - 1];
        St.set({ s: Object.assign({}, s.s, { reply: d.sec || 0 }) });
        if (wA && wA.st === "wait") { wsA[wsA.length - 1] = Object.assign({}, wA, { auto_at: d.sec ? Date.now() + d.sec * 1000 : 0 }); St.set({ winners: wsA }); }
      } else if (op === "ovtest") {
        /* образцовый режим: оверлея нет */
      } else if (op === "new") {
        people = []; byUid = {};
        St.set(Object.assign(state0(), { s: s.s }));
      }
    },
    people: function (q) {
      var s = St.s.s, view = q.view || "all", text = (q.q || "").toLowerCase();
      var list = people.filter(function (p) {
        var why = St.why(p, s);
        if (view === "off" && !why) return false;
        if (view === "ok" && why) return false;
        if (view === "btn" && !p.btn) return false;
        if (text && p.login.indexOf(text) < 0 && p.name.toLowerCase().indexOf(text) < 0) return false;
        return true;
      });
      var rows = list.slice().reverse().slice(q.from || 0, (q.from || 0) + (q.count || 50)).map(function (p) {
        return Object.assign({}, p, { why: St.why(p, s) });
      });
      return Promise.resolve({ total: list.length, rows: rows });
    },
    chat: function (f) { chatSubs.push(f); startChat(); },
    channels: function () {
      var c = St.s.chan;
      return Promise.resolve({ partial: false, channels: [
        { login: c.login, name: c.name, avatar: c.avatar, role: "broadcaster", st: St.s.status === "draft" ? "" : St.s.status },
        { login: "dmitry_lixxx", name: "Dmitry_Lixxx", avatar: "", role: "mod", st: "open" },
        { login: "evelone2004", name: "evelone2004", avatar: "", role: "mod" },
        { login: "koreshzy", name: "koreshzy", avatar: "", role: "mod" },
        { login: "mazellovvv", name: "mazellovvv", avatar: "", role: "mod", st: "winner" },
        { login: "buster", name: "buster", avatar: "", role: "mod" },
        { login: "stray228", name: "Stray228", avatar: "", role: "mod" }] });
    },
    avatars: function (n) {
      var out = [];
      for (var i = 0; i < n; i++) { var p = people.length ? people[Math.floor(Math.random() * people.length)] : pool[i]; out.push(p); }
      return out;
    }
  };

  function scene(name) {
    // Сразу нужная сцена — для снимков: набор участников «как за 8 минут сбора».
    var now = Date.now();
    // Время входа — вразброс по ходу сбора (сначала гуще), новые сверху.
    var fill = function (n, from, to) {
      for (var i = 0; i < n; i++) {
        var q = join(pool[(i * 7919) % pool.length], i % 14 === 0, null);
        q.at = Math.round(from + (to - from) * Math.pow(i / n, 1.6));
      }
    };
    if (name === "draft") return;
    if (name === "open") {
      fill(4210, now - 492000, now - 1500);
      St.set({ status: "open", collect: true, opened: now - 8 * 60000 - 12000, closes: now + 2 * 60000 - 12000,
        log: [{ t: now - 492000, who: "rish098", text: "начал набор" }, { t: now - 560000, who: "rish098", text: "создал розыгрыш" }] });
      St.s.n.rate = 312;
      recount();
      startJoins();
      return;
    }
    fill(4868, now - 600000, now - 21000);
    St.set({ status: "closed", collect: false, opened: now - 10 * 60000, closes: 0, closed: now - 20000 });
    St.s.n.rate = 0;
    recount();
    if (name === "closed") return;
    var p = people[1234];
    var w = winnerOf(p, name === "roll" ? now + 3600000 : now - 23000);
    St.set({ status: "winner", winners: [w], commit: hex(64), modes: { slow: 30, followers: -1, subs: false, emote: false, unique: true, changed: true } });
    // ?scene=winneropen — победитель выбран, а сбор продолжается (владелец 22.11).
    if (name === "winneropen") { St.set({ collect: true, closed: 0, closes: now + 3 * 60000 }); startJoins(); }
    if (name === "winner" || name === "winneropen") {
      var ws = [Object.assign({}, w, { msgs: [{ t: now - 4000, text: "ааа я выиграл?! 🎉 спасибо!!!" }], replied: now - 4000 })];
      St.set({ winners: ws });
    }
  }

  return {
    start: function () {
      St.set(state0());
      St.src = api;
      var sc = new URLSearchParams(location.search).get("scene");
      if (sc) scene(sc);
    },
    api: api
  };
})();

/* ==== src/give/20_conditions.js ==== */
/* Левая колонка — условия. На виду только главное: как участвовать (слово), подписчики, фоллоу, когда закрыть
 * сбор. Остальное — под «Ещё настройки» (владелец 22.11: страница была перегружена).
 * Каждое изменение — действие "set" (сервер пересчитывает участников). Слово и способ входа меняются только до
 * старта и пока сбор остановлен: иначе часть людей вошла бы по старому слову. */
var Cond = (function () {
  var root, ui = {};
  function set(k, v) { var d = {}; d[k] = v; St.act("set", d); }
  function row(label, tip, ctl) {
    return U.h("div.row", U.h("div.lbl", label, tip ? U.q(tip) : null), U.h("div.ctl", ctl));
  }
  function sub(text) { return U.h("div.sub-h", text); }
  function lock(el, on, why) {
    el.classList.toggle("locked", on);
    if (on) el.setAttribute("data-tip", why); else el.removeAttribute("data-tip");
  }
  /* Поле с отложенной отправкой (печатают — шлём через паузу). ⚠️Значение берём В МОМЕНТ ВВОДА, а обновления с
   * сервера не перебивают поле, пока правка не дошла (2 с): иначе ввёл и сразу щёлкнул мимо — и пришедшее за эти
   * доли секунды прежнее значение затирало ввод, а отправлялось уже оно (нашла проверка 22.11). */
  function typed(el, key, delay, conv) {
    var t = 0;
    el.addEventListener("input", function () {
      var v = conv(el.value);
      el.__edit = Date.now();
      clearTimeout(t);
      t = setTimeout(function () { el.__edit = Date.now(); set(key, v); }, delay);
    });
  }
  function fill(el, v) { if (document.activeElement !== el && !(el.__edit && Date.now() - el.__edit < 2000)) el.value = v; }
  function build() {
    var s = St.s.s;
    root = U.h("div.panel.in#cond");
    // ── Как участвовать
    ui.entry = U.seg([["word", "Написать слово"], ["any", "Любое сообщение"]], s.entry, function (v) { set("entry", v); }, true);
    ui.wordIn = U.h("input", { type: "text", maxlength: "60", placeholder: "Слово, например !нож", value: s.words, "aria-label": "Слово для участия",
      spellcheck: "false", autocomplete: "off" });
    typed(ui.wordIn, "words", 350, function (v) { return v.trim(); });
    ui.word = U.h("div.field.big", ui.wordIn);
    ui.exact = U.toggle(s.match === "exact", function (v) { set("match", v ? "exact" : "any"); }, "Сообщение целиком из слова");
    ui.exactRow = row("Сообщение целиком из слова", null, ui.exact);
    ui.howBody = U.h("div.stack", ui.entry, ui.word);
    var how = U.h("div.sect", U.h("div.h", "Как участвовать"), ui.howBody, ui.exactRow);
    // ── Кто участвует
    ui.subs = U.seg([["all", "Все"], ["only", "Подписчики"]], s.subs, function (v) { set("subs", v); });
    // Сроки — в секундах; «Ввести…» — любое своё (границы — как у сервера, giveaways.SPANS).
    ui.follow = U.dsel({ opts: [["any", "Не важно"], ["follow", "Есть фоллоу"], ["604800", "От 7 дней"], ["2592000", "От 30 дней"], ["7776000", "От 90 дней"]],
      units: "mhd", unit: "d", min: 60, max: 20 * 31536000, range: "от 1 минуты до 20 лет", toVal: String,
      num: function (v) { return /^\d+$/.test(String(v)) ? +v : 0; },
      fmt: function (v) { return /^\d+$/.test(String(v)) ? "От " + U.span(+v, true) : String(v); } }, s.follow, function (v) { set("follow", v); });
    ui.timer = U.dsel({ opts: [["0", "Пока не остановишь"], ["120", "2 мин"], ["300", "5 мин"], ["600", "10 мин"], ["900", "15 мин"], ["1800", "30 мин"]],
      units: "smh", unit: "m", min: 10, max: 86400, range: "от 10 секунд до 24 часов",
      fmt: function (v) { return +v ? U.span(+v) : "Пока не остановишь"; } }, String(s.closeIn), function (v) { set("closeIn", +v); });
    var who = U.h("div.sect",
      U.h("div.h", "Кто участвует"),
      row("Подписчики канала", null, ui.subs),
      row("Фоллоу на канал", null, ui.follow),
      ui.timerRow = row("Длительность набора", null, ui.timer));
    ui.timer.classList.add("dur");
    // ── Ещё настройки (свёрнуты)
    ui.first = U.select([["allow", "Пускать"], ["deny", "Не пускать"], ["only", "Только их"]], s.first, function (v) { set("first", v); });
    ui.age = U.dsel({ opts: [["0", "Не важно"], ["604800", "От 7 дней"], ["2592000", "От 30 дней"], ["7776000", "От 90 дней"], ["31536000", "От года"]],
      units: "hd", unit: "d", min: 3600, max: 20 * 31536000, range: "от 1 часа до 20 лет",
      fmt: function (v) { return +v ? "От " + U.span(+v, true) : "Не важно"; } }, String(s.age), function (v) { set("age", +v); });
    ui.mods = U.seg([["allow", "Да"], ["deny", "Нет"]], s.mods, function (v) { set("mods", v); });
    ui.vips = U.seg([["allow", "Да"], ["deny", "Нет"]], s.vips, function (v) { set("vips", v); });
    ui.shared = U.toggle(s.shared, function (v) { set("shared", v); }, "Гости совместного стрима");
    ui.plusOnly = U.toggle(s.plusOnly, function (v) { set("plusOnly", v); }, "Только сабы PLUS");
    // «Только с Chatterino+» (п.184): при «Только сабы PLUS» не действует (PLUS строже) — включено и серое.
    ui.cplus = U.toggle(s.cplus || s.plusOnly, function (v) { set("cplus", v); }, "Только с Chatterino+");
    ui.pastWin = U.toggle(s.pastWin, function (v) { set("pastWin", v); }, "Без прошлых победителей");
    ui.blockIn = U.h("textarea", { rows: "2", placeholder: "Не пускать: ники через пробел", "aria-label": "Не пускать этих людей", spellcheck: "false" });
    ui.blockIn.value = s.block;
    typed(ui.blockIn, "block", 500, function (v) { return v; });
    var luck = function (k, v) { return U.select([["1", "Как у всех"], ["2", "×2"], ["3", "×3"], ["5", "×5"], ["10", "×10"]], String(v), function (x) { set(k, +x); }); };
    ui.luckSub = luck("luckSub", s.luckSub);
    ui.luckPlus = luck("luckPlus", s.luckPlus);
    ui.spin = U.dsel({ opts: [["3", "3 с"], ["5", "5 с"], ["7", "7 с"], ["10", "10 с"], ["15", "15 с"]], units: "s", min: 3, max: 60,
      range: "от 3 до 60 секунд", fmt: function (v) { return U.span(+v); } }, String(s.spin), function (v) { set("spin", +v); });
    // Любое число секунд (владелец 22.11); 0 — не перевыбирать (так по умолчанию).
    ui.replyIn = U.h("input", { type: "number", min: "0", max: "3600", step: "5", value: String(s.reply || 0), "aria-label": "Через сколько секунд перевыбрать" });
    typed(ui.replyIn, "reply", 500, function (v) { return Math.max(0, Math.min(3600, Math.round(+v || 0))); });
    ui.reply = U.h("div.field.num", ui.replyIn, U.h("span.unit", "с"));
    ui.announce = U.toggle(s.announce, function (v) { set("announce", v); }, "Объявить победителя в чат");
    ui.btn = U.toggle(s.button, function (v) { set("button", v); }, "Кнопка «Участвовать» в Chatterino+");
    ui.warn = U.toggle(s.warn, function (v) { set("warn", v); }, "«Скоро розыгрыш»");
    ui.moreBtn = U.h("button.more", { type: "button", "aria-expanded": "false" }, "Ещё настройки", U.h("span", { html: U.ICONS.down }));
    ui.more = U.h("div", { hidden: true },
      sub("Кто ещё участвует"),
      row("Впервые пишут на канале", null, ui.first),
      row("Возраст аккаунта", null, ui.age),
      row("Модераторы", null, ui.mods),
      row("VIP", null, ui.vips),
      row("Гости совместного стрима", "Зрители другого канала, когда идёт совместный стрим.", ui.shared),
      row("Только сабы PLUS", null, ui.plusOnly),
      ui.cplusRow = row("Только с Chatterino+", "Участвовать смогут только те, кто за последние 3 дня заходил в Chatterino+: программа на компьютере или телефоне, расширение для браузера. Сервер видит вход сам — даже если человек скрыл, что он в сети. Подписчики PLUS проходят всегда.", ui.cplus),
      row("Без прошлых победителей", "Кто хоть раз стал победителем в любом розыгрыше этого канала, участвовать не сможет и не увидит плашку «Участвовать» в Chatterino+. Список прошлых победителей канала хранится всегда — «Завершить» его не очищает.", ui.pastWin),
      U.h("div.field", { style: "margin-top:10px" }, ui.blockIn),
      sub("Выбор победителя"),
      row("Рулетка крутится", null, ui.spin),
      row("Если победитель молчит", "Не написал в чат за столько секунд — выбираем следующего сами. 0 — не перевыбирать. Можно поменять и прямо в карточке победителя.", ui.reply),
      row("Объявить в чат", null, ui.announce),
      row("Удача подписчикам", "Во сколько раз больше шансов.", ui.luckSub),
      row("Удача подписчикам PLUS", null, ui.luckPlus),
      sub("Chatterino+"),
      row("Кнопка «Участвовать»", "Зрители с нашим клиентом или расширением входят одной кнопкой — даже если Twitch не покажет их сообщение в быстром чате.", ui.btn),
      row("«Скоро розыгрыш»", "Пока набор участников не начат, зрители с Chatterino+ видят, что писать слово ещё рано.", ui.warn));
    ui.moreBtn.addEventListener("click", function () {
      var open = ui.more.hidden;
      ui.more.hidden = !open;
      ui.moreBtn.classList.toggle("open", open);
      ui.moreBtn.setAttribute("aria-expanded", open ? "true" : "false");
      MZ.scan(root);
    });
    root.appendChild(how);
    root.appendChild(who);
    root.appendChild(ui.moreBtn);
    root.appendChild(ui.more);
    return root;
  }
  function update(keys) {
    var st = St.s, s = st.s;
    var locked = !!st.collect || st.status === "winner";
    ui.wordIn.disabled = locked || s.entry !== "word";
    U.$$("button", ui.entry).forEach(function (b) { b.disabled = locked; });
    ui.exact.disabled = locked;
    // Что нельзя менять сейчас — серым, как «только просмотр», и при наведении — почему (владелец 22.11).
    // Слово и способ входа сервер не меняет ни во время сбора, ни во время выбора победителя (иначе часть людей
    // вошла бы по старому слову); «Закрыть сбор» — только пока сбор не идёт.
    var why = st.collect ? "Нельзя менять во время набора — сначала нажми «Стоп»." :
      "Нельзя менять, пока выбирают победителя. Чтобы поменять — «Завершить» этот розыгрыш."
    lock(ui.howBody, locked, why);
    lock(ui.exactRow, locked, why);
    lock(ui.timerRow, !!st.collect, "Нельзя менять во время набора — сначала нажми «Стоп».");
    lock(ui.cplusRow, !!s.plusOnly, "Включено вместе с «Только сабы PLUS»: подписчики PLUS и так пользуются Chatterino+.");
    ui.word.hidden = s.entry !== "word";
    ui.exactRow.hidden = s.entry !== "word";
    if (keys.indexOf("s") >= 0) {
      U.setSeg(ui.entry, s.entry); U.setSeg(ui.subs, s.subs); U.setSeg(ui.mods, s.mods); U.setSeg(ui.vips, s.vips);
      U.setToggle(ui.exact, s.match === "exact"); U.setToggle(ui.btn, s.button); U.setToggle(ui.shared, s.shared); U.setToggle(ui.plusOnly, s.plusOnly);
      U.setToggle(ui.cplus, s.cplus || s.plusOnly);
      U.setToggle(ui.pastWin, s.pastWin); U.setToggle(ui.warn, s.warn); U.setToggle(ui.announce, s.announce);
      fill(ui.wordIn, s.words);
      fill(ui.blockIn, s.block);
      [[ui.follow, s.follow], [ui.age, s.age], [ui.timer, s.closeIn], [ui.spin, s.spin]].forEach(function (p) { p[0].__set(String(p[1])); });
      [[ui.first, s.first], [ui.luckSub, s.luckSub], [ui.luckPlus, s.luckPlus]].forEach(function (p) { U.selSet(p[0], String(p[1])); });
      fill(ui.replyIn, String(s.reply || 0));
    }
    ui.timer.querySelector("select").disabled = !!st.collect;
  }
  return { build: build, update: update };
})();

/* ==== src/give/30_live.js ==== */
/* Центр — сбор: большое число участников, справа — крупный таймер и кнопки; ниже — список участников.
 * Без лишних подписей (владелец 22.11): строка «как читается чат» появляется, только если что-то не так
 * (пропуск, отвалился путь). «Завершить» (до 22.11 — «Начать заново», владелец: красная) — с окном подтверждения:
 * что именно сбросится. Временный VIP при этом снимается сам (раньше кнопка отказывала, пока VIP не снят).
 *
 * Кнопки (владелец 22.11): во время сбора главная — «Выбрать победителя» (сбор при этом НЕ останавливается),
 * рядом — маленькая квадратная «стоп». Сбор закрыт — та же главная и квадратная «продолжить». Пока выбирают
 * победителя, главное действие — в его карточке, здесь — только «Остановить / Продолжить сбор».
 * После первого выбора список участников уходит из середины в окно по кнопке «Все участники» (под режимами чата).
 *
 * ⚠️Компьютер ведущего: счётчик и таймер обновляются кадром (не чаще 4 раз в секунду); список участников —
 * «окном»: в разметке только видимые строки (~15), сам список — страницами с сервера, сколько бы людей ни было. */
var Live = (function () {
  var ui = {}, raf = 0;
  function build() {
    ui.count = U.h("b", "0");
    ui.cap = U.h("div.cap");
    ui.timer = U.h("div.timer", { hidden: true });
    ui.btns = U.h("div.btns");
    ui.bar = U.h("div.bar", { hidden: true }, ui.barFill = U.h("i"));
    ui.reading = U.h("div.reading", { hidden: true });
    ui.reset = U.h("button.btn.end.sm", { type: "button", hidden: true }, "Завершить");
    ui.reset.addEventListener("click", askReset);
    var hero = U.h("div.panel.hot.in#live",
      U.h("div.h", "Участники", ui.word = U.h("span.tag.acc", { hidden: true }), U.h("span.grow"), ui.reset),
      U.h("div.hero", U.h("div.count", ui.count, ui.cap), U.h("div.act", ui.timer, ui.btns)),
      ui.bar, ui.reading);
    // Список
    ui.q = U.h("input", { type: "search", placeholder: "Найти по нику", "aria-label": "Найти участника", spellcheck: "false" });
    ui.view = U.seg([["all", "Все"], ["off", "Не проходят"]], "all", function () { list.reset(); });
    ui.list = U.h("div.plist", { role: "list" }, ui.vs = U.h("div.vs"));
    ui.empty = U.h("div.note.plist-empty");
    ui.total = U.h("span.cnt");
    ui.close = U.h("button.btn.ghost.sm", { type: "button", hidden: true }, "Закрыть");
    ui.close.addEventListener("click", closeList);
    var qt = 0;
    ui.q.addEventListener("input", function () { clearTimeout(qt); qt = setTimeout(function () { list.reset(); }, 250); });
    ui.lp = U.h("div.panel.in#people",
      U.h("div.h", "Список участников", U.h("span.grow"), ui.total, ui.close),
      ui.ptop = U.h("div.plist-top", U.h("div.field", ui.q), ui.view),
      ui.list, ui.empty);
    ui.list.addEventListener("scroll", function () { list.draw(); });
    // Окно со списком (после первого выбора) и кнопка, которая его открывает (90_main.js ставит её под режимы чата).
    ui.back = U.h("div.dlg-back.pl-back", { hidden: true });
    ui.back.addEventListener("mousedown", function (e) { if (e.target === ui.back) closeList(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !ui.back.hidden) closeList(); });
    document.body.appendChild(ui.back);
    ui.allN = U.h("span.n");
    ui.all = U.h("button.btn.allppl", { type: "button", hidden: true }, U.ico("users"), "Все участники", U.h("span.grow"), ui.allN);
    ui.all.addEventListener("click", openList);
    return [hero, ui.lp];
  }

  /* ── Список участников: в середине или в окне ── */
  function openList() {
    if (!ui.moved) return;
    ui.back.hidden = false;
    list.reset();
    MZ.scan(ui.back);
    ui.q.focus();
  }
  function closeList() { ui.back.hidden = true; }
  function place() {
    var moved = (St.s.winners || []).length > 0;
    if (ui.home === undefined) ui.home = ui.lp.parentNode;
    if (moved === ui.moved) return;
    ui.moved = moved;
    ui.all.hidden = !moved;
    ui.close.hidden = !moved;
    if (moved) ui.back.appendChild(ui.lp);
    else { closeList(); if (ui.home) ui.home.appendChild(ui.lp); }
    ui.lp.classList.toggle("in-dlg", moved);
    list.reset();
  }

  /* ── Завершить: сначала спросить, перечислив, что произойдёт ── */
  function custom(s) {
    return Object.keys(St.DEF).some(function (k) { return k.indexOf("ov") !== 0 && s[k] !== St.DEF[k]; });
  }
  function askReset() {
    var st = St.s, items = [];
    items.push(st.collect ? "Набор закончится, плашки розыгрыша у зрителей пропадут." : "Плашки розыгрыша у зрителей пропадут.");
    if ((st.winners || []).some(function (w) { return w.vip; }) || (st.owed || []).length) items.push("Временный VIP с победителя снимем сами.");
    if (st.n.all) items.push("Список участников очистится — " + U.pn(st.n.all, "человек", "человека", "человек") + ".");
    if ((st.winners || []).length) items.push("Победители этого розыгрыша забудутся — " + st.winners.length + ".");
    items.push("Следующий розыгрыш — со стандартными словом и условиями.");
    U.confirm("Завершить розыгрыш?", items, "Режимы чата и оверлей OBS (ссылка и что показывать) останутся как есть.", "Завершить").then(function (yes) {
      if (yes) St.act("reset");
    });
  }

  /* ── Кнопки по состоянию ── */
  function sq(icon, tip, act) {
    var b = U.h("button.btn.big.sq", { type: "button", "aria-label": tip, "data-tip": tip }, U.ico(icon));
    b.addEventListener("click", function () { St.act(act); });
    return b;
  }
  function drawBtn(st) {
    var d = U.h("button.btn.pri.big.go", { type: "button", disabled: st.n.ok ? null : true, title: st.n.ok ? null : "Пока никто не проходит условия" },
      U.ico("dice"), "Выбрать победителя");
    d.addEventListener("click", function () { St.act("draw"); });
    return d;
  }
  function actions() {
    var st = St.s, a = ui.btns;
    var want = st.status + "|" + !!st.collect + "|" + (st.n.ok > 0) + "|" + (st.s.entry === "word" && !st.s.words);
    if (a.__k === want) return;
    a.__k = want;
    a.textContent = "";
    if (st.status === "draft") {
      var noWord = st.s.entry === "word" && !st.s.words;
      var b = U.h("button.btn.pri.big.go", { type: "button", disabled: noWord || null, title: noWord ? "Сначала впиши слово" : "Начать набор участников" }, "Старт");
      b.addEventListener("click", function () { St.act("start"); });
      a.appendChild(b);
    } else if (st.status === "open" || st.status === "closed") {
      a.appendChild(drawBtn(st));
      a.appendChild(st.collect ? sq("stop", "Закончить набор", "stop") : sq("play", "Продолжить набор", "resume"));
    } else if (st.status === "winner") {
      var t = st.collect ? ["stop", "Стоп", "stop", "Закончить набор"] : ["play", "Продолжить", "resume", "Продолжить набор"];
      var g = U.h("button.btn.ghost", { type: "button", title: t[3] }, U.ico(t[0]), t[1]);
      g.addEventListener("click", function () { St.act(t[2]); });
      a.appendChild(g);
    }
  }

  function frame() {
    raf = 0;
    var st = St.s, now = Date.now();
    var shown = +ui.count.getAttribute("data-n") || 0, want = st.n.ok;
    // Счётчик «докручивается» к новому значению за пару кадров — видно живой рост, без мелькания. Шаг — от нуля в обе
    // стороны: 🔴до 22.11 при уменьшении он округлялся К нулю, и счётчик залипал на 2 (после «Начать заново», теперь «Завершить» —
    // «2 участника» при пустом списке), а страница перерисовывала его каждый кадр без конца.
    var d = want - shown;
    var next = d > 0 ? shown + Math.ceil(d / 3) : d < 0 ? shown + Math.floor(d / 3) : want;
    ui.count.setAttribute("data-n", String(next));
    ui.count.textContent = U.num(next);
    if (next !== want) schedule();
    // Подпись — одна строка: сколько написали всего (если не все проходят), темп во время сбора, сколько он длился.
    var parts = [];
    if (st.status === "draft") parts.push("набор ещё не начат");
    else if (st.n.all !== want) parts.push("из " + U.num(st.n.all) + " написавших");
    if (!st.collect && st.status !== "draft" && st.opened) parts.push("набор длился " + U.dur(((st.closed || now) - st.opened) / 1000));
    ui.cap.textContent = parts.join(" · ");
    if (st.collect && st.n.rate) ui.cap.appendChild(U.h("span.up", (parts.length ? " · " : "") + "+" + U.num(st.n.rate) + " за минуту"));
    // Таймер — только пока идёт сбор: до конца (с полоской) или сколько идёт. Без подписи (владелец 22.11).
    if (st.collect && st.closes) {
      ui.timer.hidden = false;
      ui.timer.textContent = U.dur(Math.max(0, st.closes - now) / 1000);
      ui.timer.title = "До конца набора";
      ui.bar.hidden = false;
      ui.barFill.style.width = Math.min(100, (100 * (now - st.opened)) / Math.max(1, st.closes - st.opened)) + "%";
    } else if (st.collect) {
      ui.timer.hidden = false;
      ui.timer.textContent = U.dur(Math.max(0, now - st.opened) / 1000);
      ui.timer.title = "Сколько идёт набор";
      ui.bar.hidden = true;
    } else { ui.timer.hidden = true; ui.bar.hidden = true; }
    reading();
    // Слово
    if (st.s.entry === "word" && st.s.words) { ui.word.hidden = false; ui.word.textContent = "«" + st.s.words + "»"; }
    else if (st.s.entry === "any") { ui.word.hidden = false; ui.word.textContent = "любое сообщение"; }
    else ui.word.hidden = true;
    ui.reset.hidden = st.status === "draft" && !st.n.all && !custom(st.s);
    list.paintTotal();
    ui.ptop.hidden = !st.n.all;          // пустому списку поиск и отбор не нужны — меньше лишнего до начала сбора
    ui.allN.textContent = st.n.all ? U.num(st.n.all) : "";
    actions();
  }

  /** Строка «как читается чат» — только когда есть о чём сказать: путь отвалился или был пропуск. */
  function reading() {
    var st = St.s, r = st.read || { up: 0, of: 0, gaps: [] }, gaps = r.gaps || [];
    var cw = st.winners && st.winners[st.winners.length - 1];
    var live = st.collect || (st.status === "winner" && cw && cw.st === "wait");
    var txt = "", cls = "warn";
    if (live && r.up === 0) {
      txt = st.collect ? "Чат сейчас не читается — переподключаемся" : "Подключаемся к чату, чтобы увидеть ответ победителя";
      cls = st.collect ? "bad" : "warn";
    } else if (live && r.up < r.of) txt = "Чат читается не всеми путями (" + r.up + " из " + r.of + ") — участники не теряются";
    if (gaps.length && st.status !== "draft") {
      var g = gaps[gaps.length - 1];
      txt += (txt ? " · " : "") + Math.max(1, Math.round((g[1] - g[0]) / 1000)) + "с пропущено в " + U.clock(g[0]);
    }
    var k = txt + "|" + cls;
    if (ui.reading.__k === k) return;
    ui.reading.__k = k;
    ui.reading.hidden = !txt;
    ui.reading.className = "reading " + cls;
    ui.reading.textContent = "";
    if (!txt) return;
    ui.reading.appendChild(U.h("i"));
    ui.reading.appendChild(document.createTextNode(txt));
    ui.reading.appendChild(U.q("Мы читаем чат Twitch на своём сервере несколькими независимыми путями: обрыв одного не теряет участников. «Пропуск» — время, когда не читал ни один."));
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(frame); }

  /* ── Список участников «окном» ── */
  var ROW = 34;
  var list = {
    total: 0, rows: [], from: 0, loading: false, seq: 0,
    reset: function () { this.rows = []; this.from = 0; ui.list.scrollTop = 0; this.fetch(0); },
    fetch: function (from) {
      var self = this, my = ++this.seq;
      this.loading = true;
      St.people({ q: ui.q.value.trim(), view: ui.view.querySelector(".on").getAttribute("data-v"), from: from, count: 80 }).then(function (r) {
        if (my !== self.seq) return;
        self.loading = false;
        self.total = r.total;
        self.from = from;
        self.rows = r.rows;
        self.draw();
      });
    },
    draw: function () {
      var top = ui.list.scrollTop, h = ui.list.clientHeight || 340;
      ui.vs.style.height = this.total * ROW + "px";
      ui.list.classList.toggle("empty", !this.total);
      var first = Math.floor(top / ROW), last = Math.min(this.total, Math.ceil((top + h) / ROW) + 1);
      // Нужное окно не загружено — догружаем страницу вокруг него.
      if ((first < this.from || last > this.from + this.rows.length) && !this.loading && this.total) {
        this.fetch(Math.max(0, first - 20));
      }
      ui.vs.textContent = "";
      for (var i = first; i < last; i++) {
        var p = this.rows[i - this.from];
        if (!p) continue;
        ui.vs.appendChild(rowEl(p, i));
      }
      this.paintTotal();
      ui.empty.hidden = !!this.total;
      ui.empty.textContent = St.s.status === "draft" ? "Участники появятся после «Старт»." : "Никого не нашлось.";
    }
  };
  /* Число в заголовке списка: без поиска и отбора — живой счёт сервера (а не то, что успели подгрузить). */
  list.paintTotal = function () {
    var plain = !ui.q.value.trim() && ui.view.querySelector(".on").getAttribute("data-v") === "all";
    var n = plain ? Math.max(this.total, St.s.n.all || 0) : this.total;
    ui.total.textContent = n ? U.num(n) : "";
  };
  function rowEl(p, i) {
    var r = U.h("div.prow" + (p.why ? ".off" : ""), { role: "listitem", style: "top:" + i * ROW + "px", title: p.why ? "Не проходит: " + p.why : null });
    r.appendChild(U.nick(p, "n"));
    if (p.sub) r.appendChild(U.ico("sub", "Подписчик " + (p.months ? p.months + " мес." : "")));
    if (p.vip) r.appendChild(U.ico("vip", "VIP"));
    if (p.mod) r.appendChild(U.ico("mod", "Модератор"));
    if (p.plus) r.appendChild(U.ico("plus", "Chatterino+ PLUS"));
    if (p.btn) r.appendChild(U.ico("btn", p.chat ? "Нажал «Участвовать» в Chatterino+" : "Участвует через Chat+ (в чате его сообщения не видели)"));
    r.appendChild(U.h("span.grow"));
    if (p.why) r.appendChild(U.h("span.tag", p.why));
    else if (p.at) r.appendChild(U.h("time", U.clock(p.at)));
    var x = U.h("button.x", { type: "button", title: p.removed ? "Вернуть в розыгрыш" : "Убрать из розыгрыша", "aria-label": p.removed ? "Вернуть" : "Убрать" },
      p.removed ? "вернуть" : "×");
    x.addEventListener("click", function () { St.act("remove", { uid: p.uid }); setTimeout(function () { list.fetch(list.from); }, 150); });
    r.appendChild(x);
    return r;
  }
  var refreshT = 0;
  function update(keys) {
    schedule();
    if (keys.indexOf("winners") >= 0 || ui.moved === undefined) place();
    // Список в окне, а окно закрыто — его не дёргаем (подтянется при открытии).
    if (ui.moved && ui.back.hidden) return;
    // Список: пока идёт сбор — подтягиваем раз в 2 с (новые сверху), а не на каждое изменение.
    // Сменилось состояние — список с начала; правка условий (в т.ч. соведущим) — обновить на месте, не сбивая прокрутку.
    if (keys.indexOf("status") >= 0) list.reset();
    else if (keys.indexOf("s") >= 0) list.fetch(list.from);
    else if (keys.indexOf("n") >= 0 && !refreshT) refreshT = setTimeout(function () { refreshT = 0; if (ui.list.scrollTop < ROW * 3) list.fetch(0); }, 2000);
  }
  setInterval(function () { if (St.s && St.s.collect) schedule(); }, 250);
  return { build: build, update: update, list: list, allButton: function () { return ui.all; } };
})();

/* ==== src/give/40_winner.js ==== */
/* Победитель: рулетка (ники и аватарки участников проносятся под отметкой и останавливаются на победителе) и
 * карточка победителя — кто он, ждём ли ответа, ВСЕ его сообщения, реролл / ещё победитель / VIP / объявить.
 * ⚠️«Подтвердить» убрали (владелец 22.11): победитель окончательный сам — когда розыгрыш закончился (страницу закрыли,
 * 5 минут не трогали, «Завершить») или ведущий выбрал ещё одного (giveaways.py: _finalize).
 *
 * ⚠️Победителя выбирает СЕРВЕР до начала прокрутки (честность): рулетка лишь показывает уже известный итог и
 * доезжает к моменту w.at. Карточку победителя заранее не подсвечиваем (владелец 22.11: «чтобы азартнее»), отметка
 * может встать у самого края его карточки; подсветка — только когда лента остановилась.
 * ⚠️Сообщения победителя: сервер помнит те, что пришли, пока ждём ответа (w.msgs, с номерами), а страница сама
 * видит в чате и все следующие (addMsg) — склеиваем по номеру. Место под них отведено заранее — карточка не
 * «прыгает», когда он пишет. Рамка — отдельно от прокрутки: 🔴до 22.11 рамка рисовалась на самом прокручиваемом
 * блоке — при прокрутке фон и края уезжали вместе с текстом, а края на миг давали полосы прокрутки.
 * ⚠️Карточка строится один раз на победителя; дальше части (факты, кнопки, «раньше в этом розыгрыше») обновляются
 * на месте. 🔴Раньше любая правка (режим чата, условия) перестраивала её целиком — блок сообщений мигал и терял
 * прокрутку. */
var Win = (function () {
  var ui = {}, cardKey = "", tickT = 0, extra = {};       // extra: uid → [{id, t, text}] — увиденное страницей
  var skipped = "";                                        // чью рулетку пропустили (uid|at): новые данные её не вернут
  var HOLD_MS = 1100;                                      // столько лента стоит с подсветкой, потом — карточка
  function build() {
    ui.panel = U.h("div.panel.in#winner", { hidden: true });
    return ui.panel;
  }
  function cur() { var w = St.s.winners; return w.length ? w[w.length - 1] : null; }

  /* ── Рулетка ── */
  function roulette(w) {
    var CARD = 130;                                  // ширина карточки + зазор
    var N = 64, WIN_AT = 56;
    var pool = St.src && St.src.avatars ? St.src.avatars(N) : [];
    var strip = U.h("div.strip"), winCard = null;
    for (var i = 0; i < N; i++) {
      var p = i === WIN_AT ? w : (pool[i] || pool[0] || w);
      var c = U.h("div.rcard", U.avaImg(p.avatar, p.login, 56), U.nick(p, "nm"));
      if (i === WIN_AT) winCard = c;
      strip.appendChild(c);
    }
    var box = U.h("div.roulette", { "aria-hidden": "true" }, strip, U.h("div.mark"));
    var skip = U.h("button.btn.ghost.sm", { type: "button" }, "Пропустить");
    var wrap = U.h("div", U.h("div.h", "Выбираем победителя", U.h("span.grow"), skip), box);
    var dur = Math.max(0, w.at - Date.now());
    requestAnimationFrame(function () {
      var mid = box.clientWidth / 2;
      // Где на карточке победителя встанет отметка: то ближе к середине, то у самого края (карточка 120 px).
      var jitter = Math.random() < 0.5 ? (Math.random() - 0.5) * 80 : (Math.random() < 0.5 ? -1 : 1) * (42 + Math.random() * 14);
      var target = WIN_AT * CARD + 60 - mid + jitter;
      strip.style.transform = "translateX(0px)";
      strip.getBoundingClientRect();
      strip.style.transition = "transform " + dur + "ms cubic-bezier(.08,.6,.12,1)";
      strip.style.transform = "translateX(" + (-target) + "px)";
    });
    setTimeout(function () { if (winCard) winCard.classList.add("won"); }, dur);
    skip.addEventListener("click", function () { skipped = w.uid + "|" + w.at; render(true); });
    return wrap;
  }

  function fact(text, cls, icon) { return U.h("span.tag" + (cls ? "." + cls : ""), icon ? U.ico(icon) : null, text); }
  /** Мут победителя (п.183): ещё действует? (таймаут кончается сам — по часам). */
  function banOn(w) { return !!(w && w.ban && (!w.ban.until || Date.now() < w.ban.until)); }
  /** Строка истории: мут (на сколько, до какого времени, кто, за что) или его снятие. */
  function evText(e) {
    if (e.k === "unban") return "Мут снят" + (e.by ? " · " + e.by : "");
    var t = e.until ? "Мут " + U.span(Math.max(1, Math.round((e.until - e.t) / 1000))) + ", до " + U.clock(e.until) : "Бан на канале";
    return t + (e.by ? " · выдал " + e.by : "") + (e.reason ? " · «" + e.reason + "»" : "");
  }

  /* ── Сообщения победителя: сервер + увиденное страницей, без повторов ── */
  function msgsOf(w) {
    var seen = {}, out = [];
    // Мут и его снятие — строками между сообщениями, по времени (п.183).
    (w.ev || []).forEach(function (e) { out.push({ t: e.t, ev: e }); });
    (w.msgs || []).concat(extra[w.uid] || []).forEach(function (m) {
      // С номером — сверяем по номеру (победитель может написать одно и то же дважды подряд — это два сообщения);
      // без номера — по тексту и времени.
      var k = m.id ? "i|" + m.id : "t|" + m.text + "|" + Math.round(m.t / 3000);
      if (seen[k]) return;
      seen[k] = 1;
      out.push(m);
    });
    out.sort(function (a, b) { return a.t - b.t; });
    return out;
  }
  function paintMsgs() {
    var w = cur();
    if (!w || !ui.msgs) return;
    var list = msgsOf(w);
    var key = list.length + "|" + JSON.stringify(w.ev || []);           // Twitch дописал, кто замутил, — перерисовать
    if (ui.msgs.__n === key) return;
    var atBottom = ui.msgs.scrollTop + ui.msgs.clientHeight >= ui.msgs.scrollHeight - 4;
    ui.msgs.__n = key;
    ui.msgs.textContent = "";
    if (!list.length) ui.msgs.appendChild(U.h("div.empty", "Пока молчит."));
    list.forEach(function (m) {
      if (m.ev) ui.msgs.appendChild(U.h("div.m.ev." + (m.ev.k === "ban" ? "bad" : "ok"), U.h("time", U.clock(m.t)), U.h("span", evText(m.ev))));
      else ui.msgs.appendChild(U.h("div.m", U.h("time", U.clock(m.t)), U.h("span", m.text)));
    });
    if (atBottom || list.length <= 1) ui.msgs.scrollTop = ui.msgs.scrollHeight;
  }
  /** Сообщение из чата канала (страница читает его сама) — если это победитель, в его карточку. */
  function addMsg(m) {
    var w = cur();
    if (!w || !m.who || m.who.uid !== w.uid || Date.now() < w.at) return;
    var a = extra[w.uid] || (extra[w.uid] = []);
    a.push({ id: m.id || "", t: m.t || Date.now(), text: m.text });
    if (a.length > 200) a.shift();
    paintMsgs();
  }

  /* ── Карточка: каркас один раз, части — на месте ── */
  function card(w) {
    ui.facts = U.h("div.facts");
    ui.facts.__k = null;
    var name = U.h("div.name", U.nick(w, "wn"), U.h("small", "@" + w.login));
    ui.t = U.h("span.t");
    ui.tl = U.h("span.lbl");
    // Рамка — снаружи, прокрутка — внутри (см. шапку файла).
    ui.msgs = U.h("div.wmsgs", { role: "log", "aria-label": "Сообщения победителя" });
    ui.msgs.__n = -1;
    // Перевыбор, если молчит: своё число секунд (владелец 22.11) — и для этого победителя, и для следующих.
    ui.auto = U.h("div.autore");
    ui.auto.__k = null;
    ui.acts = U.h("div.wacts");
    ui.acts.__k = null;
    ui.past = U.h("div");
    ui.past.__k = null;
    ui.no = U.h("span.tag.acc");
    var wrap = U.h("div",
      U.h("div.h", "Победитель", U.h("span.grow"), ui.no),
      U.h("div.winner", U.avaImg(w.avatar, w.login, 96, "ava"),
        U.h("div", name, ui.facts, U.h("div.wait", ui.t, ui.tl, U.h("span.grow"), ui.auto))),
      U.h("div.wbox.mz", ui.msgs), ui.acts, ui.past);
    parts(w);
    paintMsgs();
    return wrap;
  }
  function parts(w) {
    ui.no.textContent = "№ " + St.s.winners.length;
    paintFacts(w);
    paintActs(w);
    paintPast();
  }
  function paintFacts(w) {
    var f = w.f || {};
    var k = JSON.stringify(f) + "|" + (w.warn || "") + "|" + banOn(w) + JSON.stringify(w.ban || null);
    if (ui.facts.__k === k) return;
    ui.facts.__k = k;
    ui.facts.textContent = "";
    var facts = ui.facts;
    // В муте — первым и красным: иначе все ждут, пока он напишет, а написать он не может (владелец 22.11).
    if (banOn(w)) facts.appendChild(fact(w.ban.until ? "в муте до " + U.clock(w.ban.until) : "забанен на канале", "bad"));
    if (f.created) facts.appendChild(fact("Twitch " + U.age(f.created)));
    if (f.follow) facts.appendChild(fact("фоллоу " + U.age(f.follow)));
    else if (f.follow === 0) facts.appendChild(fact("без фоллоу", "bad"));
    if (f.sub) facts.appendChild(fact("подписчик" + (f.months ? " " + f.months + " мес." : ""), "acc", "sub"));
    if (f.vip) facts.appendChild(fact("VIP", "", "vip"));
    if (f.mod) facts.appendChild(fact("модератор", "", "mod"));
    if (f.plus) facts.appendChild(fact("PLUS", "acc", "plus"));
    if (f.first) facts.appendChild(fact("впервые пишет на канале", "warn", "first"));
    // Вошёл одной кнопкой Chatterino+ и в чате его ещё не видели: подписку и роли он назвал сам. Напишет — проверим.
    if (f.btn) facts.appendChild(fact("Участвует через Chat+", "warn"));
    // Сервер заметил неладное: по настоящему сообщению не проходит условия, фоллоу не проверен и т. п.
    if (w.warn) facts.appendChild(fact(w.warn, "warn"));
  }
  function paintActs(w) {
    var f = w.f || {}, me = St.s.me || {}, modes = St.s.modes || {};
    var tight = !!(modes.slow || modes.subs || modes.emote || modes.unique || modes.followers >= 0);
    var canVip = St.canVip ? St.canVip() : me.role === "broadcaster";
    var canBan = St.canBan ? St.canBan() : false;
    var k = [w.st, !!w.vip, tight, !!St.s.s.announce, canVip, !!f.vip, !!f.mod, !!w.replied, !!St.s.ended, banOn(w),
      !!(w.ban && w.ban.until), canBan].join("|");
    if (ui.acts.__k === k) return;
    ui.acts.__k = k;
    var acts = ui.acts;
    acts.textContent = "";
    // Реролл — всегда первым (на месте бывшего «Подтвердить»); сработает и после того, как розыгрыш закончился сам.
    var re = U.h("button.btn", { type: "button" }, U.ico("reroll"), "Реролл");
    re.addEventListener("click", function () { var c = cur(); St.act("reroll", { why: c && c.replied ? "перевыбран ведущим" : "не ответил" }); });
    acts.appendChild(re);
    if (w.replied || w.st === "ok") {
      // Ответил — можно разыграть ещё один приз среди оставшихся; этот остаётся победителем.
      var more = U.h("button.btn", { type: "button" }, U.ico("dice"), "Ещё победитель");
      more.addEventListener("click", function () { St.act("draw"); });
      acts.appendChild(more);
    }
    if (banOn(w)) {
      // Мут или бан — снять отсюда (Twitch: «разбанить» снимает и мут). Нужно право на муты: у вошедших до 22.11 его нет.
      var ub = U.h("button.btn.bad", { type: "button", disabled: canBan ? null : true,
        title: canBan ? null : "Снять мут отсюда можно после повторного входа на этой странице (Twitch спросит новое разрешение). Или в чате: /unban " + w.login },
        w.ban.until ? "Размутить" : "Разбанить");
      ub.addEventListener("click", function () { St.act("unban"); });
      acts.appendChild(ub);
    }
    acts.appendChild(U.h("span.grow"));
    // Настоящий VIP или модератор (и главный) — кнопок VIP нет: ограничения чата ему не мешают, а «временный» потом снял
    // бы его настоящий VIP. Наш временный VIP — «Забрать VIP» есть всегда: 🔴до 22.11 кнопка пропадала, как только
    // победитель писал в чат (его значок VIP принимали за настоящий).
    var give = tight && !f.vip && !f.mod && w.st === "wait" && !St.s.ended;
    if (w.vip || give) {
      // Стример — сам; главный модератор — через расширение Chatterino+ (St.canVip — 80_live.js).
      var vip = U.h("button.btn", { type: "button", disabled: canVip ? null : true,
        title: !canVip ? "Выдать и забрать VIP может стример (или главный модератор с расширением Chatterino+)"
          : w.vip ? "Снимем и сами: при реролле, «Завершить», закрытии страницы и если её 5 минут не трогать."
          : "Победитель сможет писать, несмотря на медленный режим и другие ограничения. Снимем сами: при реролле, «Завершить», закрытии страницы и если её 5 минут не трогать." },
        U.ico("vip"), w.vip ? "Забрать VIP" : "VIP на время");
      vip.addEventListener("click", function () { var c = cur(); St.act("vip", { on: !(c && c.vip) }); });
      acts.appendChild(vip);
    }
    if (!St.s.s.announce) {
      var an = U.h("button.btn.ghost", { type: "button" }, "Объявить в чат");
      an.addEventListener("click", function () { St.act("announce"); });
      acts.appendChild(an);
    }
  }
  function paintPast() {
    var ws = St.s.winners.slice(0, -1).reverse();
    var k = ws.map(function (w) { return w.uid + ":" + w.st + ":" + (w.why || ""); }).join(",");
    if (ui.past.__k === k) return;
    ui.past.__k = k;
    ui.past.textContent = "";
    if (!ws.length) return;
    var box = U.h("div.past", U.h("div.h", "Раньше в этом розыгрыше"));
    ws.forEach(function (w) {
      box.appendChild(U.h("div.p", U.nick(w, "n"), w.st === "ok" ? U.h("span.tag.ok", "победитель") : U.h("span.tag", "реролл"),
        U.h("span.why", w.why || "")));
    });
    ui.past.appendChild(box);
  }

  /* Поле «перевыбрать через … с» + отсчёт. Перестраивается, только когда меняется его состояние. */
  function autoBox(w, now) {
    var waiting = w.st === "wait" && !w.replied;
    var left = waiting && w.auto_at ? Math.max(0, w.auto_at - now) : 0;
    var k = waiting ? (w.auto_at ? "run" : "set") : "none";
    if (ui.auto.__k !== k) {
      ui.auto.__k = k;
      ui.auto.textContent = "";
      if (k === "set") {
        var inp = U.h("input", { type: "number", min: "5", max: "3600", step: "5", value: String(St.s.s.reply || 60), "aria-label": "Через сколько секунд перевыбрать" });
        var go = U.h("button.btn.sm", { type: "button" }, "ОК");
        var apply = function () { var v = Math.max(0, Math.min(3600, Math.round(+inp.value || 0))); if (v) St.act("autoreroll", { sec: v }); };
        go.addEventListener("click", apply);
        inp.addEventListener("keydown", function (e) { if (e.key === "Enter") apply(); });
        ui.auto.appendChild(U.h("span.lbl", "Перевыбрать, если молчит"));
        ui.auto.appendChild(U.h("div.field.num", inp, U.h("span.unit", "с")));
        ui.auto.appendChild(go);
      } else if (k === "run") {
        ui.autoT = U.h("b");
        var off = U.h("button.lnk", { type: "button" }, "отменить");
        off.addEventListener("click", function () { St.act("autoreroll", { sec: 0 }); });
        ui.auto.appendChild(U.h("span.lbl", "сам перевыберу через ", ui.autoT));
        ui.auto.appendChild(off);
      }
    }
    if (k === "run" && ui.autoT) ui.autoT.textContent = U.dur(left / 1000);
  }
  function tick() {
    var w = cur();
    if (!w || !ui.t || !ui.t.isConnected) return;
    var now = Date.now();
    if (w.replied) {
      ui.t.textContent = U.dur((w.replied - w.at) / 1000);
      ui.t.className = "t ok";
      ui.tl.textContent = "ответил в чат";
    } else if (w.st === "wait") {
      ui.t.textContent = U.dur(Math.max(0, now - w.at) / 1000);
      ui.t.className = "t";
      ui.tl.textContent = banOn(w) ? "в муте — написать не может" : "ждём сообщения в чате";
      // Образцовый режим сам перевыбирает; на сайте это делает сервер (работает и без открытой страницы).
      if (St.src === Demo.api && w.auto_at && now > w.auto_at && !w.__auto) { w.__auto = true; St.act("reroll", { why: "молчал" }); }
    } else {
      ui.t.textContent = "";
      ui.tl.textContent = w.st === "ok" ? "Розыгрыш завершён" : "";
    }
    autoBox(w, now);
    // Мут кончился по времени — убрать пометку и кнопку (сервер об этом не скажет: это не событие).
    var on = banOn(w);
    if (ui.banOn !== on) { ui.banOn = on; paintFacts(w); paintActs(w); }
  }
  function render(force) {
    var st = St.s, w = cur();
    var show = st.status === "winner" && w;
    ui.panel.hidden = !show;
    if (!show) { cardKey = ""; ui.t = null; return; }
    var spinning = Date.now() < w.at + HOLD_MS && skipped !== w.uid + "|" + w.at;
    // Каркас — на победителя (и его пейнт); всё остальное обновляется на месте.
    var key = w.uid + "|" + w.at + "|" + (spinning ? "spin" : "card") + "|" + (w.paint ? w.paint.id + ":" + w.paint.v : "") + "|" + w.name;
    if (key === cardKey && !force) {
      if (!spinning) { parts(w); paintMsgs(); tick(); }
      return;
    }
    cardKey = key;
    ui.panel.textContent = "";
    ui.t = null;
    if (spinning) {
      ui.panel.appendChild(roulette(w));
      clearTimeout(ui.spinT);
      ui.spinT = setTimeout(function () { render(true); }, w.at + HOLD_MS - Date.now() + 30);
      return;
    }
    ui.panel.appendChild(card(w));
    tick();
    if (!tickT) tickT = setInterval(tick, 250);
  }
  function update() { render(false); }
  return { build: build, update: update, addMsg: addMsg };
})();

/* ==== src/give/50_chat.js ==== */
/* Правая колонка: чат канала и режимы чата.
 *
 * Чат канала — НАШ экранный чат (/chat/overlay/) рамкой внутри панели (владелец 22.11): пейнты и значки PLUS,
 * 7TV, BTTV, FFZ, эффекты смайликов — ровно как в OBS, без второй копии отрисовки. Подписчику PLUS 7TV — сразу
 * через наше зеркало (stv=mirror), остальным — как у экранного чата (напрямую, при сбоях — зеркало).
 * Настройки рамке — сообщением cp-settings (тот же путь, что у конфигуратора чата): засчитанные сообщения с «✓»
 * (mark_words), вкладка «Участники» — только они (mark_only). ⚠️Экранный чат заменяет настройки ЦЕЛИКОМ — шлём
 * полный набор каждый раз и только после его «cp-ready».
 * Сообщения победителя страница берёт из своего соединения с чатом (80_live.js → accept → Win.addMsg).
 *
 * Режимы чата меняются от имени ведущего (ключ — в браузере), только по нажатию; «Вернуть как было» — к тем, что
 * стояли до первой правки на этой странице, и видна, только пока режимы от них отличаются. */
var Chat = (function () {
  var ui = {}, tab = "all", ready = false, lastSent = "";
  function build() {
    ui.tabs = U.h("div.tabs", { role: "tablist" });
    [["all", "Весь чат"], ["hit", "Участники"]].forEach(function (t) {
      var b = U.h("button", { type: "button", role: "tab", "data-t": t[0] }, t[1]);
      if (t[0] === tab) b.classList.add("on");
      b.addEventListener("click", function () {
        tab = t[0];
        U.$$("button", ui.tabs).forEach(function (x) { x.classList.toggle("on", x === b); });
        send();
      });
      ui.tabs.appendChild(b);
    });
    ui.frameBox = U.h("div.chatframe.mz");
    var chat = U.h("div.panel.in#chatp", U.h("div.h", "Чат канала"), ui.tabs, ui.frameBox);
    return [chat, modesPanel()];
  }

  /* ── Экранный чат рамкой ── */
  function baseSettings() {
    var st = St.s, s = st.s, open = !!st.collect;
    var words = s.entry === "word" ? String(s.words || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean) : [];
    return {
      channel: st.chan.login, preview: true, sv: 3, size: 0, lang: "ru",
      smooth: 1,                          // плавность — на ноль (владелец 22.11): сообщения встают сразу, без доезда
      hide_commands: false,               // «!нож» — обычное слово розыгрыша, прятать нельзя
      // «✓» — только пока идёт сбор: до старта и после закрытия ничего не засчитывается.
      mark_words: open ? words : [], mark_exact: s.match === "exact", mark_any: false,
      mark_only: tab === "hit" && open && words.length > 0
    };
  }
  function frameUrl() {
    var st = St.s;
    var q = "channel=" + encodeURIComponent(st.chan.login) + "&preview=true&sv=3&size=0&hide_commands=false&smooth=1";
    if (st.me && st.me.plus) q += "&stv=mirror";
    return "/chat/overlay/?" + q;
  }
  function mount() {
    if (ui.frame || !St.s || !St.s.chan || !St.s.chan.login) return;
    // Образцовый режим (снимки, проверки) — без настоящего чата канала.
    if (typeof Demo !== "undefined" && St.src === Demo.api) {
      if (!ui.frameBox.firstChild) ui.frameBox.appendChild(U.h("div.note.chatdemo", "Здесь — чат канала с пейнтами, значками и 7TV, как в нашем экранном чате."));
      return;
    }
    ui.frame = U.h("iframe", { src: frameUrl(), title: "Чат канала", loading: "eager", referrerpolicy: "same-origin" });
    ui.frameBox.appendChild(ui.frame);
  }
  window.addEventListener("message", function (e) {
    if (!ui.frame || e.source !== ui.frame.contentWindow || !e.data || e.data.type !== "cp-ready") return;
    ready = true;
    lastSent = "";
    send();
  });
  function send() {
    var st = St.s;
    if (!st) return;
    // Вкладка «Участники» — только когда идёт сбор по слову.
    var hitOk = !!st.collect && st.s.entry === "word";
    ui.tabs.querySelector('[data-t="hit"]').hidden = !hitOk;
    if (!hitOk && tab === "hit") { tab = "all"; U.$$("button", ui.tabs).forEach(function (x) { x.classList.toggle("on", x.getAttribute("data-t") === "all"); }); }
    if (!ready || !ui.frame) return;
    var s = baseSettings(), k = JSON.stringify(s);
    if (k === lastSent) return;
    lastSent = k;
    ui.frame.contentWindow.postMessage({ type: "cp-settings", settings: s }, location.origin);
  }
  /** Сообщение из своего соединения страницы с чатом (80_live.js): победителю — в его карточку. */
  function accept(m) { Win.addMsg(m); }

  /* ── Режимы чата ── */
  function modesPanel() {
    var m = St.s.modes || {};
    // Пределы — как у Twitch (Helix «Update Chat Settings»): медленный режим 3–120 с, «только с фоллоу» — от «любой срок»
    // до 3 месяцев (129 600 мин). Выставленное в самом Twitch вне списка видно как есть (U.selSet).
    ui.slow = U.dsel({ opts: [["0", "Выкл"], ["3", "3 с"], ["10", "10 с"], ["30", "30 с"], ["60", "1 мин"], ["120", "2 мин"]], units: "sm", min: 3, max: 120,
      range: "от 3 секунд до 2 минут (так разрешает Twitch)", fmt: function (v) { return +v ? U.span(+v) : "Выкл"; } },
      String(m.slow || 0), function (v) { St.act("modes", { slow: +v }); });
    ui.fol = U.dsel({ opts: [["-1", "Выкл"], ["0", "Любой срок"], ["10", "От 10 мин"], ["60", "От 1 часа"], ["1440", "От 1 дня"], ["10080", "От недели"]],
      base: 60, units: "mhd", unit: "m", min: 0, max: 129600, range: "от 0 минут до 90 дней (так разрешает Twitch)",
      fmt: function (v) { return +v < 0 ? "Выкл" : +v ? "От " + U.span(+v * 60, true) : "Любой срок"; } },
      String(m.followers === undefined ? -1 : m.followers), function (v) { St.act("modes", { followers: +v }); });
    ui.subs = U.toggle(!!m.subs, function (v) { St.act("modes", { subs: v }); }, "Только подписчики");
    ui.emote = U.toggle(!!m.emote, function (v) { St.act("modes", { emote: v }); }, "Только смайлы");
    ui.uniq = U.toggle(!!m.unique, function (v) { St.act("modes", { unique: v }); }, "Уникальный чат");
    ui.back = U.h("button.btn.ghost.sm", { type: "button", hidden: true }, "Вернуть как было");
    ui.back.addEventListener("click", function () { St.act("modesBack"); });
    function row(label, ctl) { return U.h("div.row", U.h("div.lbl", label), U.h("div.ctl", ctl)); }
    ui.modesNote = U.h("div.note.warnline", { hidden: true });
    return U.h("div.panel.in#modes",
      U.h("div.h", "Режимы чата", U.h("span.grow"), ui.back),
      row("Медленный режим", ui.slow),
      row("Только с фоллоу", ui.fol),
      row("Только подписчики", ui.subs),
      row("Только смайлы", ui.emote),
      row("Уникальный чат", ui.uniq),
      ui.modesNote);
  }
  function sameModes(a, b) {
    if (!a || !b) return false;
    return (a.slow || 0) === (b.slow || 0) && (a.followers === undefined ? -1 : a.followers) === (b.followers === undefined ? -1 : b.followers) &&
      !!a.subs === !!b.subs && !!a.emote === !!b.emote && !!a.unique === !!b.unique;
  }
  function updateModes() {
    var m = St.s.modes || {};
    [[ui.slow, m.slow || 0], [ui.fol, m.followers === undefined ? -1 : m.followers]].forEach(function (p) { p[0].__set(String(p[1])); });
    U.setToggle(ui.subs, m.subs); U.setToggle(ui.emote, m.emote); U.setToggle(ui.uniq, m.unique);
    // «Вернуть как было» — только пока сейчас НЕ как было (вернули руками или через Twitch — кнопки нет).
    ui.back.hidden = !m.changed || sameModes(m, m.before);
    // Предупреждаем, только если режим мешает сбору по слову.
    var warn = !!St.s.collect && St.s.s.entry === "word" && (m.unique || m.emote);
    ui.modesNote.hidden = !warn;
    ui.modesNote.textContent = !warn ? "" : m.emote ? "«Только смайлы» не пропустит слово — участники не смогут войти." :
      "Уникальный чат не пропускает повторы — часть участников может не войти.";
  }
  function update(keys) {
    if (keys.indexOf("modes") >= 0 || keys.indexOf("status") >= 0 || keys.indexOf("collect") >= 0 || keys.indexOf("s") >= 0) updateModes();
    if (keys.indexOf("chan") >= 0 || keys.indexOf("me") >= 0) mount();
    if (keys.indexOf("status") >= 0 || keys.indexOf("collect") >= 0 || keys.indexOf("s") >= 0) send();
  }
  return { build: build, update: update, accept: accept };
})();

/* ==== src/give/60_tools.js ==== */
/* Нижняя полоса: оверлей для OBS (ссылка, «Проверить» и что показывать — владелец 22.11), файл розыгрыша,
 * честность выбора, журнал. И плашка «включи аппаратное ускорение», если браузер рисует страницу без видеокарты
 * (в огромном чате тогда тормозит вкладка, а не наш сервер). Без длинных пояснений — суть и «?» где нужно. */
var Tools = (function () {
  var ui = {};
  function set(k, v) { var d = {}; d[k] = v; St.act("set", d); }

  /* ── Оверлей: что показывать и сколько ──
   * По умолчанию — только «идёт сбор»: закрытый сбор, рулетку и победителя зрители обычно видят на самой
   * странице (она открыта на экране стрима). */
  var OV = [
    ["ovOpen", "Идёт набор", "ovOpenFor", [["0", "Всё время"], ["30", "30 с"], ["60", "1 мин"], ["120", "2 мин"], ["300", "5 мин"]]],
    ["ovClosed", "Набор закрыт", "ovClosedFor", [["10", "10 с"], ["15", "15 с"], ["30", "30 с"], ["60", "1 мин"]]],
    ["ovRoll", "Рулетка", null, null],
    ["ovWin", "Победитель", "ovWinFor", [["15", "15 с"], ["30", "30 с"], ["60", "1 мин"], ["0", "До нового"]]]
  ];
  function overlayPanel() {
    ui.ovlIn = U.h("input", { type: "text", readonly: true, "aria-label": "Ссылка оверлея для OBS" });
    var copy = U.h("button.btn.sm", { type: "button" }, U.ico("copy"), "Скопировать");
    copy.addEventListener("click", function () {
      ui.ovlIn.select();
      (navigator.clipboard ? navigator.clipboard.writeText(ui.ovlIn.value) : Promise.reject()).then(function () { U.toast("Ссылка скопирована"); },
        function () { if (document.execCommand) document.execCommand("copy"); U.toast("Ссылка скопирована"); });
    });
    var test = U.h("button.btn.ghost.sm", { type: "button", title: "Оверлей покажет образец набора и победителя по 5 секунд" }, "Проверить");
    test.addEventListener("click", function () { St.act("ovtest"); U.toast("Смотри в OBS: образец на 10 секунд"); });
    ui.ov = {};
    var rows = U.h("div.ovrows");
    OV.forEach(function (o) {
      var r = { tg: U.toggle(!!St.s.s[o[0]], function (v) { set(o[0], v); }, o[1]) };
      if (o[2]) r.sel = U.dsel({ opts: o[3], units: "sm", min: 5, max: 3600, range: "от 5 секунд до 1 часа",
        fmt: function (v) { return +v ? U.span(+v) : (o[2] === "ovOpenFor" ? "Всё время" : "До нового"); } },
        String(St.s.s[o[2]]), function (v) { set(o[2], +v); });
      ui.ov[o[0]] = r;
      rows.appendChild(U.h("div.ovrow", r.tg, U.h("span.lbl", o[1]), U.h("span.grow"), r.sel || null));
    });
    ui.anim = U.select([["slide", "Выезжает"], ["fade", "Проявляется"], ["none", "Сразу"]], St.s.s.ovAnim, function (v) { set("ovAnim", v); });
    rows.appendChild(U.h("div.ovrow", U.h("span.lbl", "Появление"), U.h("span.grow"), ui.anim));
    return U.h("div.panel.in#obs",
      U.h("div.h", "Оверлей для OBS", U.q("Источник «Браузер» в OBS, фон прозрачный. Карточка подстраивается под размер источника.")),
      U.h("div.ovlink", U.h("div.field", ui.ovlIn), copy, test),
      U.h("div.sub-h", "Что показывать"), rows);
  }

  function build() {
    var obs = overlayPanel();
    // Файл
    var save = U.h("button.btn.sm", { type: "button" }, U.ico("file"), "Сохранить");
    save.addEventListener("click", function () { St.act("save"); });
    var open = U.h("button.btn.ghost.sm", { type: "button" }, "Открыть");
    ui.fileIn = U.h("input", { type: "file", accept: ".json,.c7give,application/json", hidden: true });
    open.addEventListener("click", function () { ui.fileIn.click(); });
    ui.fileIn.addEventListener("change", function () {
      var f = ui.fileIn.files && ui.fileIn.files[0];
      if (f) St.act("load", { file: f });
      ui.fileIn.value = "";
    });
    var file = U.h("div.panel.in#file",
      U.h("div.h", "Файл розыгрыша", U.q("Условия, участники, победители и журнал — одним файлом. Модератор собирает, стример открывает файл и выбирает победителя. Файл подписан сервером: правку вручную будет видно.")),
      U.h("div", { style: "display:flex;gap:8px" }, save, open, ui.fileIn));
    // Честность
    ui.fair = U.h("div.mono.fair");
    var fair = U.h("div.panel.in#fair",
      U.h("div.h", "Честность", U.q("При старте набора сервер загадывает тайное число и сразу показывает его отпечаток. Победитель вычисляется из этого числа и списка участников. Когда розыгрыш закончился или выбран следующий победитель, число раскрывается — любой может пересчитать по файлу розыгрыша.")),
      ui.fair);
    // Журнал: последние строки, остальное — по кнопке.
    ui.log = U.h("div.log");
    ui.logAll = false;
    ui.logMore = U.h("button.more", { type: "button", hidden: true }, "Весь журнал");
    ui.logMore.addEventListener("click", function () { ui.logAll = !ui.logAll; ui.logMore.textContent = ui.logAll ? "Свернуть" : "Весь журнал"; paintLog(); });
    var log = U.h("div.panel.in#log", U.h("div.h", "Журнал"), ui.log, ui.logMore);
    return U.h("div.tools", obs, U.h("div.col", file, fair), log);
  }
  function paintLog() {
    var all = St.s.log || [], list = ui.logAll ? all.slice(0, 100) : all.slice(0, 6);
    ui.log.textContent = "";
    list.forEach(function (l) {
      ui.log.appendChild(U.h("div.l", U.h("time", U.clock(l.t).slice(0, 5)), U.h("span", l.who ? U.h("b", l.who + " ") : null, l.text)));
    });
    ui.logMore.hidden = all.length <= 6;
  }
  function update(keys) {
    var st = St.s;
    if (!ui.ovlIn.value || keys.indexOf("overlay") >= 0) ui.ovlIn.value = st.overlay || (location.origin + "/chat/give/overlay/?k=образец");
    if (keys.indexOf("s") >= 0) {
      OV.forEach(function (o) {
        var r = ui.ov[o[0]];
        U.setToggle(r.tg, st.s[o[0]]);
        if (r.sel) { r.sel.__set(String(st.s[o[2]])); r.sel.querySelector("select").disabled = !st.s[o[0]]; }
      });
      U.selSet(ui.anim, st.s.ovAnim);
    }
    if (keys.indexOf("commit") >= 0 || keys.indexOf("seed") >= 0 || keys.indexOf("status") >= 0) {
      ui.fair.textContent = st.seed ? "Тайное число: " + st.seed.slice(0, 24) + "…" :
        st.commit ? "Отпечаток: " + st.commit.slice(0, 24) + "…" : "Появится после «Старт»";
      ui.fair.title = st.seed || st.commit || "";
    }
    if (keys.indexOf("log") >= 0) paintLog();
  }
  /** Рисует ли браузер видеокартой. Без неё (SwiftShader, «Basic Render Driver», llvmpipe) — плашка. */
  function hwAccelOff() {
    try {
      var c = document.createElement("canvas");
      var gl = c.getContext("webgl") || c.getContext("experimental-webgl");
      if (!gl) return true;
      var ext = gl.getExtension("WEBGL_debug_renderer_info");
      var r = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || "");
      return /swiftshader|basic render|llvmpipe|software|microsoft basic/i.test(r);
    } catch (e) { return false; }
  }
  function hwBar() {
    if (new URLSearchParams(location.search).get("hw") !== "off" && !hwAccelOff()) return null;
    try { if (localStorage.getItem("c7give.hw") === "1") return null; } catch (e) { /* нет хранилища */ }
    var x = U.h("button.btn.ghost.sm", { type: "button" }, "Понятно");
    var bar = U.h("div.hwbar.mz", { role: "note" },
      U.h("span", U.h("b", "Браузер рисует без видеокарты."), " В быстром чате вкладка может тормозить — включи «Аппаратное ускорение» в настройках браузера."),
      U.h("span.grow"), x);
    x.addEventListener("click", function () { bar.remove(); try { localStorage.setItem("c7give.hw", "1"); } catch (e) { /* нет */ } });
    return bar;
  }
  return { build: build, update: update, hwBar: hwBar };
})();

/* ==== src/give/70_notify.js ==== */
/* Уведомления соведущим (владелец 22.11): справа внизу — что сделали ДРУГИЕ ведущие этого розыгрыша
 * («Rish098 — режим чата: медленный режим 2 мин») и кто присоединился/вышел (с аватаркой).
 * Заметно, но без перебора: не больше 3 карточек, каждая — 6 с (наведение мышью держит), одинаковые подряд —
 * одной карточкой; свои действия не показываем (их и так видно); при открытии страницы старый журнал не всплывает. */
var Notify = (function () {
  var box = null, seen = null, eds = null, MAX = 3, LIFE = 6000;
  // «Вышел» — только если не вернулся за GONE_MS: перезагрузка страницы и короткий обрыв связи у соведущего не дают
  // пары «вышел» + «присоединился».
  var gone = {}, GONE_MS = 4000;
  function ensure() {
    if (!box) { box = U.h("div.ntf-stack", { role: "status", "aria-live": "polite" }); document.body.appendChild(box); }
    return box;
  }
  function avatarOf(name, known) {
    var e = known || (St.s.editors || []).filter(function (x) { return x.name === name || x.login === String(name || "").toLowerCase(); })[0];
    return U.avaImg(e && e.avatar, (e && e.login) || name, 28);
  }
  function show(name, text, kind, ed) {
    var b = ensure();
    var last = b.lastElementChild;
    if (last && last.__k === name + "|" + text) { bump(last); return; }
    var card = U.h("div.ntf.mz" + (kind ? "." + kind : ""), avatarOf(name, ed), U.h("div.tx", U.h("b", name), U.h("span", text)));
    card.__k = name + "|" + text;
    b.appendChild(card);
    while (b.children.length > MAX) b.removeChild(b.firstElementChild);
    if (typeof MZ !== "undefined") MZ.scan(b);
    requestAnimationFrame(function () { card.classList.add("on"); });
    card.addEventListener("mouseenter", function () { clearTimeout(card.__t); });
    card.addEventListener("mouseleave", function () { bump(card); });
    bump(card);
  }
  function bump(card) {
    clearTimeout(card.__t);
    card.__t = setTimeout(function () {
      card.classList.remove("on");
      setTimeout(function () { card.remove(); }, 260);
    }, LIFE);
  }
  function me() { return St.s.me || {}; }
  function update(keys) {
    var st = St.s;
    if (!st) return;
    if (keys.indexOf("log") >= 0) {
      var log = st.log || [];
      if (seen === null) seen = {};                // первый раз — только запоминаем
      else {
        log.slice(0, 10).reverse().forEach(function (l) {
          var k = l.t + "|" + l.text;
          if (seen[k] || !l.who || l.who === me().name) return;
          show(l.who, l.text);
        });
      }
      log.slice(0, 30).forEach(function (l) { seen[l.t + "|" + l.text] = 1; });
    }
    if (keys.indexOf("editors") >= 0) {
      var now = {};
      (st.editors || []).forEach(function (e) { now[e.login] = e; });
      if (eds !== null) {
        Object.keys(now).forEach(function (k) {
          if (eds[k] || k === me().login) return;
          if (gone[k]) { clearTimeout(gone[k]); delete gone[k]; return; }    // вернулся сразу — ничего не было
          show(now[k].name, "присоединился к розыгрышу", "join", now[k]);
        });
        Object.keys(eds).forEach(function (k) {
          if (now[k] || k === me().login || gone[k]) return;
          var e = eds[k];
          gone[k] = setTimeout(function () { delete gone[k]; show(e.name, "вышел", "leave", e); }, GONE_MS);
        });
      }
      eds = now;
    }
  }
  return { update: update };
})();

/* ==== src/give/80_live.js ==== */
/* Настоящий источник данных страницы (chat.eblo.id/chat/give/): вход ведущего, связь с сервером (giveaways.py),
 * действия ОТ ИМЕНИ ведущего в Twitch — прямо из его браузера.
 *
 * 🔴Ключ доступа к аккаунту Twitch приходит со страницы возврата Twitch после решётки адреса (#at=…) и хранится
 * только здесь, в браузере (localStorage). На наш сервер он не уходит никогда: сервер знает только, КТО вошёл.
 * Ключом страница меняет режимы чата, выдаёт и снимает VIP победителю (может только стример), проверяет фоллоу
 * кандидата (сервер спрашивает «check») и объявляет победителя в чат (сервер говорит «announce»).
 *
 * ⚠️Временный VIP снимает открытая страница по очереди сервера St.s.owed (реролл, «Ещё победитель», «Завершить»,
 * розыгрыш закончился сам) и при закрытии вкладки (запрос «на выходе» — проверено: Chrome его отправляет и с
 * согласованием CORS). Страницы нет или она не смогла — сервер просит Chatterino+ стримера (п.183, владелец 22.11);
 * ключ на наш сервер по-прежнему не уходит.
 * ⚠️Касания страницы (мышь, клавиши) — серверу «alive» раз в 30 с: 5 минут без касаний, когда победитель уже выбран, —
 * розыгрыш заканчивается сам (сбор стоп, плашки у зрителей гаснут, VIP — к снятию).
 * ⚠️Чат для глаз ведущего страница читает сама, анонимно (CP.Irc), — участников считает сервер. */
var LiveSrc = (function () {
  var P = "/chat/give";
  var HELIX = "https://api.twitch.tv/helix";
  var VALIDATE = "https://id.twitch.tv/oauth2/validate";
  var TOK_KEY = "c7give.tok";
  var NEED = ["moderator:manage:chat_settings", "moderator:read:followers", "moderator:manage:announcements"];
  // Стенд на своём компьютере: свой «Twitch» (localStorage c7give.devTwitch). На сайте не действует.
  if (/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) {
    var dev = null;
    try { dev = localStorage.getItem("c7give.devTwitch"); } catch (e) { /* нет */ }
    if (dev) { HELIX = dev + "/helix"; VALIDATE = dev + "/oauth2/validate"; }
  }
  var tok = null, me = null, ws = null, gid = "", rid = 0, waits = {}, chatF = null, irc = null, built = false, onReady = null;
  var backoff = 1000, chanLogin = "", opened = false, vipBusy = {}, bars = {};

  /* ── Ключ Twitch (только в этом браузере) ── */
  function loadTok() {
    try {
      var t = JSON.parse(localStorage.getItem(TOK_KEY) || "null");
      if (t && t.t && t.exp > Date.now() + 60000) return t;
    } catch (e) { /* нет хранилища */ }
    return null;
  }
  function saveTok(t) {
    try { if (t) localStorage.setItem(TOK_KEY, JSON.stringify(t)); else localStorage.removeItem(TOK_KEY); } catch (e) { /* нет */ }
  }
  function validate(at) {
    return fetch(VALIDATE, { headers: { Authorization: "OAuth " + at } })
      .then(function (r) { return r.ok ? r.json() : null; }, function () { return null; });
  }
  function hasScopes() { return !!tok && NEED.every(function (s) { return (tok.sc || []).indexOf(s) >= 0; }); }
  function tokLost() {
    saveTok(null);
    tok = null;
    send({ op: "hello", tok: false, alive: true });
    paintBars();
  }

  /* ── Запросы к нашему серверу ── */
  function req(method, url, body) {
    var init = { method: method, credentials: "same-origin", headers: {} };
    if (body !== undefined) { init.headers["Content-Type"] = "application/json"; init.body = typeof body === "string" ? body : JSON.stringify(body); }
    return fetch(url, init).then(function (r) {
      return r.json().then(function (j) { j = j || {}; j.__s = r.status; return j; }, function () { return { __s: r.status }; });
    }, function () { return { __s: 0, error: "нет связи с сервером" }; });
  }
  function send(m) {
    if (!ws || ws.readyState !== 1) return false;
    ws.send(JSON.stringify(m));
    return true;
  }

  /* ── Запросы к Twitch от имени ведущего ── */
  function helix(method, path, q, body, keep) {
    if (!tok) return Promise.resolve({ s: 0, j: null });
    var url = HELIX + path + (q ? "?" + new URLSearchParams(q).toString() : "");
    var init = { method: method, headers: { Authorization: "Bearer " + tok.t, "Client-Id": tok.cid }, keepalive: !!keep };
    if (body) { init.headers["Content-Type"] = "application/json"; init.body = JSON.stringify(body); }
    return fetch(url, init).then(function (r) {
      if (r.status === 401) tokLost();
      return r.text().then(function (t) { var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { /* пусто */ } return { s: r.status, j: j }; });
    }, function () { return { s: 0, j: null }; });
  }
  function chan() { return (St.s && St.s.chan) || {}; }
  function cur() { var w = St.s && St.s.winners; return w && w.length ? w[w.length - 1] : null; }
  function note(text) { send({ op: "act", a: "note", d: { text: text } }); }

  /** Фоллоу: мс — с какого времени, 0 — нет фоллоу, null — не узнали. */
  function follow(uid) {
    if (!tok) return Promise.resolve(null);
    return helix("GET", "/channels/followers", { broadcaster_id: chan().id, user_id: uid }).then(function (r) {
      if (r.s !== 200 || !r.j) return null;
      var d = (r.j.data || [])[0];
      return d ? (Date.parse(d.followed_at) || 1) : 0;
    });
  }
  function announce(name) {
    if (!tok) { U.toast("Чтобы объявлять в чат, войди на этой странице через Twitch"); return; }
    var text = "🎉 Победитель розыгрыша — @" + name + "! Напиши в чат, чтобы забрать приз.";
    helix("POST", "/chat/announcements", { broadcaster_id: chan().id, moderator_id: me.uid }, { message: text, color: "purple" }).then(function (r) {
      if (r.s === 204) { note("объявил победителя в чате"); return; }
      // Нет права на объявления — обычным сообщением.
      helix("POST", "/chat/messages", null, { broadcaster_id: chan().id, sender_id: me.uid, message: text }).then(function (r2) {
        if (r2.s === 200) note("написал о победителе в чат");
        else U.toast("Не получилось объявить в чат");
      });
    });
  }

  /* ── Режимы чата ── */
  function curModes() {
    var m = St.s.modes || {};
    return { slow: m.slow || 0, followers: m.followers === undefined ? -1 : m.followers, subs: !!m.subs, emote: !!m.emote, unique: !!m.unique };
  }
  function describe(p) {
    var out = [];
    if ("slow" in p) out.push(p.slow ? "медленный режим " + U.span(p.slow) : "без медленного режима");
    if ("followers" in p) out.push(p.followers > 0 ? "только с фоллоу от " + U.span(p.followers * 60, true) : p.followers === 0 ? "только с фоллоу" : "не только с фоллоу");
    if ("subs" in p) out.push(p.subs ? "только подписчики" : "не только подписчики");
    if ("emote" in p) out.push(p.emote ? "только смайлы" : "не только смайлы");
    if ("unique" in p) out.push(p.unique ? "уникальный чат" : "без уникального чата");
    return "режим чата: " + out.join(", ");
  }
  function modesApply(patch, done) {
    if (!tok) { U.toast("Чтобы менять режимы чата, войди на этой странице через Twitch"); St.set({ modes: St.s.modes }); return; }
    var was = curModes(), next = Object.assign({}, was, patch);
    var body = { slow_mode: next.slow > 0, follower_mode: next.followers >= 0, subscriber_mode: next.subs, emote_mode: next.emote,
      unique_chat_mode: next.unique };
    if (next.slow > 0) body.slow_mode_wait_time = next.slow;
    if (next.followers >= 0) body.follower_mode_duration = next.followers;
    helix("PATCH", "/chat/settings", { broadcaster_id: chan().id, moderator_id: me.uid }, body).then(function (r) {
      if (r.s !== 200) {
        U.toast(r.s === 403 ? "Twitch не дал поменять режим: нужны права модератора" : "Twitch не дал поменять режим чата");
        St.set({ modes: St.s.modes });
        return;
      }
      var d = { cur: next };
      if (done) d.done = true;
      else { if (!(St.s.modes || {}).changed) d.before = was; d.note = describe(patch); }
      send({ op: "act", a: "modes", d: d });
    });
  }
  function roomstate(t) {
    var m = Object.assign({}, St.s.modes || {});
    if ("slow" in t) m.slow = +t.slow || 0;
    if ("followers-only" in t) m.followers = +t["followers-only"];
    if ("subs-only" in t) m.subs = t["subs-only"] === "1";
    if ("emote-only" in t) m.emote = t["emote-only"] === "1";
    if ("r9k" in t) m.unique = t.r9k === "1";
    St.set({ modes: m });
  }

  /* ── Мост к расширению Chatterino+ ──
   * Выдать VIP через открытый способ Twitch может только стример. Главный модератор — через расширение: оно
   * делает это на twitch.tv от его имени (решение владельца 21.11). Протокол (handoff расширению):
   *   расширение → странице: {c7ext: "give-hello", v: 1}          — оно есть (в ответ на {c7give: "ping"});
   *   страница → расширению: {c7give: "vip", rid, on, channelId, channelLogin, userId, userLogin};
   *   расширение → странице: {c7ext: "give-vip", rid, ok, error}  — сделано или почему нет.
   * Только window.postMessage внутри этой же вкладки (источник — сама страница). */
  var ext = null, extWaits = {}, extRid = 0;
  window.addEventListener("message", function (e) {
    var d = e.data;
    if (e.source !== window || !d || typeof d !== "object" || typeof d.c7ext !== "string") return;
    if (d.c7ext === "give-hello" && !ext) {
      ext = { v: +d.v || 1 };
      if (built) { St.set({ me: St.s.me }); vipCleanup(); }     // карточка перерисует кнопку VIP; очередь — снять
    } else if (d.c7ext === "give-vip") {
      var f = extWaits[d.rid];
      if (f) { delete extWaits[d.rid]; f(d); }
    }
  });
  window.postMessage({ c7give: "ping" }, location.origin);
  function extVip(w, on) {
    return new Promise(function (res) {
      var r = ++extRid;
      extWaits[r] = res;
      window.postMessage({ c7give: "vip", rid: r, on: on, channelId: chan().id, channelLogin: chan().login, userId: w.uid, userLogin: w.login },
        location.origin);
      setTimeout(function () { if (extWaits[r]) { delete extWaits[r]; res({ ok: false, error: "расширение не ответило" }); } }, 15000);
    });
  }

  /* ── VIP на время: стример — сам (ключ Twitch), главный модератор — через расширение ── */
  function helixVip() { return hasScopes() && me && me.uid === chan().id && (tok.sc || []).indexOf("channel:manage:vips") >= 0; }
  function canVip() { return helixVip() || (!!ext && !!me && !!St.s && !!St.s.me && St.s.me.role === "mod"); }
  St.canVip = canVip;
  function vipErr(r) {
    var msg = (r.j && r.j.message) || "";
    if (r.s === 409) return "Все места VIP на канале заняты";
    if (r.s === 422) return /moderator/i.test(msg) ? "Победитель — модератор, VIP ему не нужен" : "Победитель уже VIP";
    if (r.s === 425) return "Twitch просит подождать — попробуй через минуту";
    if (r.s === 429) return "Слишком часто — Twitch разрешает 10 VIP за 10 секунд";
    return "Twitch не дал выдать VIP";
  }
  function vipSet(w, on) {
    if (vipBusy[w.uid]) return;
    vipBusy[w.uid] = 1;
    if (!helixVip()) {
      extVip(w, on).then(function (r) {
        delete vipBusy[w.uid];
        if (!r.ok) { U.toast((on ? "VIP не выдан: " : "VIP не снят: ") + (r.error || "Twitch отказал")); return; }
        send({ op: "act", a: "vip", d: { uid: w.uid, on: on } });
      });
      return;
    }
    helix(on ? "POST" : "DELETE", "/channels/vips", { broadcaster_id: chan().id, user_id: w.uid }).then(function (r) {
      delete vipBusy[w.uid];
      // Снять: «он уже не VIP» (422) — тоже снято. Выдать: «уже VIP» — НЕ помечаем, иначе потом сняли бы его настоящий VIP.
      var ok = r.s === 204 || (!on && r.s === 422);
      if (!ok) { U.toast(on ? vipErr(r) : "Не получилось снять VIP — сними вручную: /unvip " + w.login); return; }
      send({ op: "act", a: "vip", d: { uid: w.uid, on: on } });
    });
  }
  function vipCleanup() {
    // Очередь сервера «снять VIP» — снимает любая открытая страница, которая может (стример — ключом, главный
    // модератор — расширением). Сняли — сервер уберёт из очереди (act vip, on:false).
    var owed = (St.s && St.s.owed) || [];
    if (!owed.length || !canVip()) return;
    owed.forEach(function (x) { vipSet(x, false); });
  }
  // 🔴До п.183 при выданном VIP закрытие вкладки спрашивало «Покинуть сайт?» — теперь VIP снимается сам, вопроса нет.
  window.addEventListener("pagehide", function () {
    // Ушли со страницы (закрыли вкладку или перешли на другой адрес) — связь закрываем сразу: сервер поймёт, что страницы
    // нет (победитель выбран — через 15 с розыгрыш закончится сам). 🔴Браузер держит ушедшую страницу «про запас» для
    // кнопки «Назад» вместе с соединением — сервер считал её открытой. Вернулись «Назад» — переподключимся (pageshow).
    if (ws) { var s = ws; ws = null; setConn(true); try { s.close(); } catch (e) { /* уже */ } }
    if (!St.s || !canVip()) return;
    // Ведут вместе с тобой — они на странице: VIP текущего победителя снимет сервер, когда розыгрыш закончится.
    var mine = (St.s.me || {}).login;
    var others = (St.s.editors || []).some(function (e) { return e.login !== mine; });
    var list = (others ? [] : (St.s.winners || []).filter(function (w) { return w.vip; })).concat(St.s.owed || []);
    list.forEach(function (w) {
      // Расширение доделает и после закрытия вкладки: работа идёт в его фоне.
      if (helixVip()) helix("DELETE", "/channels/vips", { broadcaster_id: chan().id, user_id: w.uid }, null, true);
      else if (ext) extVip(w, false);
    });
  });

  window.addEventListener("pageshow", function (e) { if (e.persisted && opened && !ws) connect(); });

  /* ── Касания страницы: серверу «alive» не чаще раза в 30 с (см. шапку файла) ── */
  var aliveAt = 0;
  function poke() {
    var now = Date.now();
    if (now - aliveAt >= 30000 && send({ op: "alive" })) aliveAt = now;
  }
  ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"].forEach(function (t) {
    window.addEventListener(t, poke, { passive: true, capture: true });
  });

  /* ── Мут победителя (п.183, владелец 22.11) ──
   * Чат сам говорит «его замутили» (CLEARCHAT: на сколько — да, кто — нет) — сразу серверу; кто, до какого времени и
   * за что — спрашиваем Twitch. Победителя проверяем и сразу после выбора: он мог быть в муте ещё до розыгрыша; пока
   * мут висит — раз в 30 с (сняли на самом Twitch — узнаем). Право moderator:manage:banned_users просят при входе с
   * 22.11; у вошедших раньше его нет — тогда видно только то, что сказал чат, а «Размутить» подскажет войти заново. */
  var BAN_SC = "moderator:manage:banned_users", banSeen = "";
  function canBan() { return !!tok && !!me && (tok.sc || []).indexOf(BAN_SC) >= 0; }
  St.canBan = canBan;
  function report(a, d) { if (St.s && !St.s.ro) send({ op: "act", a: a, d: d }); }   // только просмотр — сервер не примет
  function banActive(w) { return !!(w && w.ban && (!w.ban.until || Date.now() < w.ban.until)); }
  function banCheck(w) {
    if (!w || !canBan() || !St.s || St.s.ro) return;
    helix("GET", "/moderation/banned", { broadcaster_id: chan().id, user_id: w.uid }).then(function (r) {
      if (r.s !== 200 || !r.j) return;
      var b = (r.j.data || [])[0];
      if (b) report("ban", { uid: w.uid, until: b.expires_at ? Date.parse(b.expires_at) || 0 : 0, at: Date.parse(b.created_at) || Date.now(),
        by: b.moderator_name || b.moderator_login || "", reason: b.reason || "" });
      else if (w.ban) report("unban", { uid: w.uid, by: "" });
    });
  }
  function banFromChat(t) {
    var w = cur();
    if (!w || t["target-user-id"] !== w.uid) return;
    var dur = +t["ban-duration"] || 0, at = +t["tmi-sent-ts"] || Date.now();
    report("ban", { uid: w.uid, until: dur ? at + dur * 1000 : 0, at: at });
    setTimeout(function () { banCheck(cur()); }, 1500);              // Twitch дописывает «кто» чуть позже чата
  }
  function banWatch() {
    var w = cur();
    if (!w) return;
    var k = w.uid + "|" + w.at;
    if (k !== banSeen) { banSeen = k; banCheck(w); }
  }
  setInterval(function () { var w = cur(); if (banActive(w)) banCheck(w); }, 30000);
  function unban() {
    var w = cur();
    if (!w || !w.ban) return;
    if (!canBan()) { U.toast("Снять мут отсюда можно после повторного входа на этой странице (Twitch спросит новое разрешение)"); return; }
    helix("DELETE", "/moderation/bans", { broadcaster_id: chan().id, moderator_id: me.uid, user_id: w.uid }).then(function (r) {
      var msg = (r.j && r.j.message) || "";
      if (r.s === 204 || (r.s === 400 && /not banned/i.test(msg))) { report("unban", { uid: w.uid, by: me.name }); return; }
      U.toast(r.s === 403 ? "Twitch не дал снять мут: нужны права модератора" : r.s === 401 ? "Вход устарел — войди на этой странице ещё раз" : "Twitch не дал снять мут");
    });
  }

  /* ── Своё соединение страницы с чатом: режимы чата (ROOMSTATE) и сообщения победителя. Сам чат на экране — наш
   * экранный чат рамкой (50_chat.js). ── */
  function startIrc() {
    if (irc || !chan().login) return;
    irc = new CP.Irc(chan().login, function (m) {
      if (m.command === "PRIVMSG") {
        var t = m.tags, text = m.params[1] || "";
        if (text.indexOf("\u0001ACTION ") === 0) text = text.slice(8, -1);
        var login = (m.prefix || "").split("!")[0];
        if (chatF) chatF({ who: { uid: t["user-id"] || "", login: login, name: t["display-name"] || login, color: t.color || "" }, text: text, id: t.id || "", t: Date.now() });
      } else if (m.command === "ROOMSTATE") roomstate(m.tags);
      else if (m.command === "CLEARCHAT") banFromChat(m.tags);
    });
    irc.connect();
  }

  /* ── Связь с сервером ──
   * 🔴Сокеты через chat.eblo.id прослойка хостера не пропускает (18.11) — как у экранного чата, сокет идёт
   * «дверями» (CP.WS_DOORS): адрес страницы, затем ws.chat.eblo.id, затем ws.rish098.xyz. Кука входа туда не едет,
   * поэтому перед каждым подключением — одноразовый билет обычным запросом (такие доходят). */
  var doors = /^(127\.0\.0\.1|localhost)$/.test(location.hostname) ?
    [(location.protocol === "https:" ? "wss://" : "ws://") + location.host] : CP.WS_DOORS, door = 0;
  var wsFails = 0;
  function connect() {
    // Соединение не открылось несколько раз подряд — возможно, розыгрыша с этим номером уже нет (пока страница была без
    // связи, его завершили или он завершился сам): спрашиваем текущий розыгрыш канала. 🔴До 22.11 страница стучалась в
    // прежний номер без конца (в журнале сервера — десятки отказов «не найден» за 10 минут).
    var fresh = wsFails && wsFails % 3 === 0 ? req("POST", P + "/api/open", { c: chanLogin }).then(function (o) { if (o && o.g) gid = o.g; })
      : Promise.resolve();
    fresh.then(function () { return req("POST", P + "/api/wsticket", { g: gid }); }).then(function (r) {
      if (r.__s === 401) return loginScreen("Вход устарел — войди ещё раз.");
      if (!r.t) { setTimeout(connect, backoff); backoff = Math.min(15000, backoff * 2); return; }
      openWs(doors[door] + P + "/ws?g=" + encodeURIComponent(gid) + "&t=" + encodeURIComponent(r.t));
    });
  }
  function openWs(url) {
    var s = new WebSocket(url);
    ws = s;
    var wasOpen = false;
    // Зависла попытка (прослойка держит рукопожатие) — бросаем и идём в следующую дверь.
    var hang = setTimeout(function () { if (!wasOpen && ws === s) { try { s.close(); } catch (e) { /* уже */ } } }, 15000);
    s.onopen = function () {
      wasOpen = true;
      wsFails = 0;
      clearTimeout(hang);
      backoff = 1000;
      send({ op: "hello", tok: hasScopes(), alive: true });
      aliveAt = Date.now();               // подключение — уже касание (сервер отметил его сам)
      setConn(true);
    };
    s.onmessage = function (ev) { var m; try { m = JSON.parse(ev.data); } catch (e) { return; } onMsg(m); };
    s.onclose = function () {
      if (ws !== s) return;
      ws = null;
      setConn(false);
      Object.keys(waits).forEach(function (k) { var w = waits[k]; delete waits[k]; w({ total: 0, rows: [], err: "" }); });
      clearTimeout(hang);
      if (!wasOpen) {
        wsFails++;
        // Не открылся — следующей попыткой другая дверь (сразу, если она есть).
        var next = (door + 1) % doors.length, fast = next !== door;
        door = next;
        setTimeout(connect, fast && door !== 0 ? 300 : backoff);
        if (!fast || door === 0) backoff = Math.min(15000, backoff * 2);
        return;
      }
      setTimeout(connect, backoff);
      backoff = Math.min(15000, backoff * 2);
    };
  }
  /* Часы компьютера ведущего могут врать на десятки секунд: рулетка доезжает к моменту, который назначил СЕРВЕР, и
   * таймеры считаются от его времени. Поэтому страница живёт по часам сервера (поправка — при каждом подключении). */
  var realNow = Date.now, skew = 0;
  function syncClock(serverNow) {
    if (!serverNow) return;
    var d = serverNow - realNow.call(Date);
    skew = Math.abs(d) > 1500 ? d : 0;
    if (Date.now === realNow && skew) Date.now = function () { return realNow.call(Date) + skew; };
  }
  function onMsg(m) {
    if (m.op === "state") {
      syncClock(m.d.now);
      gid = m.d.id;
      St.set(m.d);
      if (!built) { built = true; St.src = api; onReady(); afterBuild(); }
      else Live.list.reset();
      vipCleanup();
      banWatch();
      paintBars();
    } else if (m.op === "set") {
      St.set(m.d);
      if (m.d.owed) vipCleanup();
      if (m.d.winners) banWatch();
      if ("ro" in m.d || (St.s.ro && ("editors" in m.d || "status" in m.d || "collect" in m.d || "owner" in m.d || "winners" in m.d))) paintBars();
    } else if (m.op === "people" || m.op === "ack") {
      var w = waits[m.rid];
      if (w) { delete waits[m.rid]; w(m); }
      if (m.op === "ack" && m.err) U.toast(m.err);
    } else if (m.op === "check") {
      follow(m.uid).then(function (f) { send({ op: "checked", rid: m.rid, follow: f }); });
    } else if (m.op === "announce") {
      announce(m.name || m.login);
    }
  }

  /* ── Плашки под верхней строкой: связь, вход в Twitch, только просмотр ── */
  function setConn(ok) { bars.conn = !ok && built; paintBars(); }
  function paintBars() {
    if (!built) return;
    var box = document.getElementById("bars");
    if (!box) return;
    box.textContent = "";
    document.body.classList.toggle("ro", !!St.s.ro);
    if (bars.conn) box.appendChild(U.h("div.hwbar.mz", { role: "status" }, U.h("span", U.h("b", "Нет связи с сервером."), " Переподключаемся — набор при этом идёт."), U.h("span.grow")));
    if (St.s.ro) {
      var own = St.s.owner || {};
      var take = null;
      // Стример забирает всегда; модератор — когда ведущего нет на странице и ничего не идёт (сервер проверит сам).
      var cw = cur(), idle = !St.s.collect && !(St.s.status === "winner" && cw && cw.st === "wait");
      var ownerHere = (St.s.editors || []).some(function (e) { return e.login === own.login; });
      if (St.s.me && (St.s.me.role === "broadcaster" || (idle && !ownerHere))) {
        take = U.h("button.btn.sm", { type: "button" }, "Забрать себе");
        take.addEventListener("click", function () { send({ op: "act", a: "take", d: {} }); });
      }
      box.appendChild(U.h("div.hwbar.mz", { role: "note" },
        U.h("span", U.h("b", "Розыгрыш ведёт " + (own.name || "другой модератор") + "."), " Ты видишь всё, но изменять не можешь — редактировать вместе можно, если розыгрыш создал подписчик PLUS."),
        U.h("span.grow"), take));
    } else if (!hasScopes()) {
      var b = U.h("button.btn.sm", { type: "button" }, "Войти через Twitch");
      b.addEventListener("click", function () { location.href = P + "/login?c=" + encodeURIComponent(chan().login || ""); });
      box.appendChild(U.h("div.hwbar.mz", { role: "note" },
        U.h("span", U.h("b", "Режимы чата, VIP и проверка фоллоу — после входа на этой странице."), " Набор и выбор победителя работают и так."),
        U.h("span.grow"), b));
    }
    MZ.scan(box);
  }
  function afterBuild() {
    var top = document.querySelector("header.top");
    if (top && !document.getElementById("bars")) {
      var box = U.h("div#bars", { style: "padding:0 20px" });
      top.parentNode.insertBefore(box, top.nextSibling);
    }
    // Кнопка «Выйти» у своего имени.
    var meBox = document.querySelector(".top .me");
    if (meBox && !meBox.__out) {
      meBox.__out = true;
      meBox.title = "Выйти";
      meBox.style.cursor = "pointer";
      meBox.addEventListener("click", function () {
        if (!confirm("Выйти из страницы розыгрыша? Розыгрыш и набор участников при этом не остановятся.")) return;
        saveTok(null);
        req("POST", P + "/api/logout").then(function () { location.reload(); });
      });
    }
  }

  /* ── Экраны до розыгрыша: вход и выбор канала ── */
  function gate(title, text, err, body) {
    var app = document.getElementById("app");
    app.textContent = "";
    var box = U.h("div.panel.gate.in",
      U.brand("Розыгрыш"),
      U.h("h1", title), U.h("p.note", text), err ? U.h("p.err", err) : null, body);
    app.appendChild(U.h("main.gatewrap", box));
    MZ.scan(app);
  }
  function chanField() {
    var inp = U.h("input", { type: "text", maxlength: "25", placeholder: "ник канала", value: chanLogin, "aria-label": "Канал", spellcheck: "false", autocomplete: "off" });
    return { el: U.h("div.field", U.h("span.pre", "twitch.tv/"), inp), inp: inp };
  }
  function loginScreen(err) {
    var f = chanField();
    var b = U.h("button.btn.pri.big", { type: "button" }, "Войти через Twitch");
    function go() {
      var c = f.inp.value.trim().toLowerCase().replace(/^@/, "");
      location.href = P + "/login" + (c ? "?c=" + encodeURIComponent(c) : "");
    }
    b.addEventListener("click", go);
    f.inp.addEventListener("keydown", function (e) { if (e.key === "Enter") go(); });
    gate("Розыгрыш среди зрителей", "Вести розыгрыш может стример или модератор канала. Вход — через Twitch: ключ доступа к аккаунту остаётся в твоём браузере, на наш сервер он не попадает.",
      err, U.h("div.stack", f.el, b));
  }
  function chanScreen(err) {
    var f = chanField();
    var b = U.h("button.btn.pri.big", { type: "button" }, "Открыть розыгрыш");
    function go() {
      chanLogin = f.inp.value.trim().toLowerCase().replace(/^@/, "");
      if (!chanLogin) return;
      history.replaceState(null, "", P + "/?c=" + encodeURIComponent(chanLogin));
      open();
    }
    b.addEventListener("click", go);
    f.inp.addEventListener("keydown", function (e) { if (e.key === "Enter") go(); });
    gate("Какой канал?", "Ты вошёл как " + (me ? me.name : "") + ". Впиши канал, где ты стример или модератор.", err, U.h("div.stack", f.el, b));
  }

  /* ── Начало ── */
  function open() {
    var c = chanLogin || (me && me.login) || "";
    chanLogin = c;
    return req("POST", P + "/api/open", { c: c }).then(function (r) {
      if (r.__s === 401) return loginScreen("Вход устарел — войди ещё раз.");
      if (!r.g) return chanScreen(r.error || "Не получилось открыть розыгрыш.");
      gid = r.g;
      if (!opened) { opened = true; connect(); }
    });
  }
  function start(cb) {
    onReady = cb;
    var h = new URLSearchParams((location.hash || "").replace(/^#/, ""));
    var t = h.get("t"), at = h.get("at");
    // Сразу стираем адрес после решётки: ни билет, ни ключ не должны остаться в истории браузера.
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    chanLogin = (new URLSearchParams(location.search).get("c") || "").toLowerCase().replace(/^@/, "");
    (t ? req("POST", P + "/api/session", { t: t }) : req("GET", P + "/api/me")).then(function (r) {
      if (!r || !r.me) return loginScreen(r && r.__s && r.__s !== 401 ? r.error : "");
      me = r.me;
      var step = at ? validate(at).then(function (v) {
        if (v && String(v.user_id) === String(me.uid)) {
          tok = { t: at, uid: me.uid, cid: v.client_id, sc: v.scopes || [], exp: Date.now() + (v.expires_in || 3600) * 1000 };
          saveTok(tok);
        }
      }) : Promise.resolve().then(function () {
        tok = loadTok();
        if (tok && tok.uid !== me.uid) { saveTok(null); tok = null; }
        if (!tok) return;
        // Ключ мог отозваться (вышел из Twitch, сменил пароль) — проверяем раз при открытии.
        return validate(tok.t).then(function (v) { if (!v) { saveTok(null); tok = null; } });
      });
      return step.then(open);
    });
  }

  var api = {
    act: function (op, d) {
      d = d || {};
      if (op === "modes") return modesApply(d, false);
      if (op === "modesBack") { var b = (St.s.modes || {}).before; if (b) modesApply(b, true); return; }
      if (op === "vip") {
        var w = cur();
        if (!w) return;
        if (!canVip()) { U.toast("Выдать VIP может стример (вошедший на этой странице) или главный модератор с расширением Chatterino+"); return; }
        return vipSet(w, !!d.on);
      }
      if (op === "announce") { var w2 = cur(); if (w2) announce(w2.name); return; }
      if (op === "unban") return unban();
      if (op === "save") {
        var a = U.h("a", { href: P + "/api/file?g=" + encodeURIComponent(gid), download: "" });
        document.body.appendChild(a); a.click(); a.remove();
        return;
      }
      if (op === "load") {
        if (!d.file) return;
        d.file.text().then(function (txt) { return req("POST", P + "/api/file", txt); }).then(function (r) {
          if (!r.g) { U.toast(r.error || "Не получилось открыть файл"); return; }
          U.toast(r.tampered ? "Открыт, но подпись не сошлась — файл меняли вручную" : "Розыгрыш открыт из файла");
          setTimeout(function () { location.reload(); }, 900);
        });
        return;
      }
      if (!send({ op: "act", a: op, d: d, rid: ++rid })) U.toast("Нет связи с сервером — попробуй через пару секунд");
    },
    people: function (q) {
      return new Promise(function (res) {
        var r = ++rid;
        waits[r] = function (m) { res({ total: m.total || 0, rows: m.rows || [] }); };
        if (!send({ op: "people", rid: r, q: q.q, view: q.view, from: q.from, count: q.count })) { delete waits[r]; res({ total: 0, rows: [] }); }
      });
    },
    chat: function (f) { chatF = f; startIrc(); },
    /** Каналы, где можно вести розыгрыш (свой и модерируемые) — для переключателя в шапке. */
    channels: function () {
      return req("GET", P + "/api/channels").then(function (r) { return { channels: r.channels || [], partial: !!r.partial || !r.channels }; });
    },
    goChannel: function (login) { location.href = P + "/?c=" + encodeURIComponent(login); },
    avatars: function (n) {
      var pool = (St.s && St.s.pool) || [], out = [], w = cur();
      for (var i = 0; i < n; i++) out.push(pool.length ? pool[i % pool.length] : w);
      return out;
    }
  };
  return { start: start, api: api };
})();

/* ==== src/give/85_chans.js ==== */
/* Переключатель канала в шапке (владелец 22.11): блок «аватарка + канал» по центру — кнопка. По нажатию — поле
 * «twitch.tv/…» и список каналов, где ты можешь вести розыгрыш: свой, те, где ты модератор (их отдаёт сервер —
 * /chat/give/api/channels), и недавно открытые здесь. Список сужается по мере ввода; ника в списке нет — последней
 * строкой «Открыть канал …» (права проверит сервер). Стрелки, Enter, Esc — работают.
 *
 * Переход — обычная загрузка страницы с ?c=…: сбор на прежнем канале идёт на сервере и не прерывается; канал, где
 * что-то идёт, отмечен в списке точкой — вернуться к нему одно нажатие. */
var Chans = (function () {
  var ui = {}, data = null, partial = false, loadedAt = 0, busy = null, hi = 0, shown = [];
  var RECENT = "c7give.recent", LOGIN = /^[a-z0-9_]{1,25}$/;
  var ST = { open: "идёт набор", closed: "набор закрыт", winner: "выбор победителя" };

  function recent() {
    try {
      var a = JSON.parse(localStorage.getItem(RECENT) || "[]");
      return Array.isArray(a) ? a.filter(function (x) { return x && LOGIN.test(x.login || ""); }).slice(0, 8) : [];
    } catch (e) { return []; }
  }
  function remember(c) {
    if (!c || !LOGIN.test(c.login || "")) return;
    var a = recent().filter(function (x) { return x.login !== c.login; });
    a.unshift({ login: c.login, name: String(c.name || c.login).slice(0, 40), avatar: String(c.avatar || "").slice(0, 300) });
    try { localStorage.setItem(RECENT, JSON.stringify(a.slice(0, 8))); } catch (e) { /* нет хранилища */ }
  }
  function load() {
    if (!St.src || !St.src.channels) { data = []; return Promise.resolve(); }
    if (data && Date.now() - loadedAt < 60000) return Promise.resolve();
    if (busy) return busy;
    busy = St.src.channels().then(function (r) {
      busy = null;
      data = r.channels || [];
      partial = !!r.partial;
      loadedAt = Date.now();
    }, function () { busy = null; data = data || []; partial = true; });
    return busy;
  }

  function build() {
    ui.ava = U.h("img", { alt: "", width: "28", height: "28" });
    ui.name = U.h("b");
    ui.btn = U.h("button.chan.chanbtn", { type: "button", "aria-haspopup": "listbox", "aria-expanded": "false", "data-tip": "Сменить канал" },
      ui.ava, ui.name, U.h("span.caret", { html: U.ICONS.down, "aria-hidden": "true" }));
    ui.btn.addEventListener("click", function () { if (ui.pop) close(); else open(); });
    return ui.btn;
  }
  function update(keys) {
    if (keys.indexOf("chan") < 0) return;
    var c = St.s.chan;
    ui.ava.src = U.ava(c.avatar, c.login);
    ui.ava.classList.toggle("px", !(c.avatar && CP.safeImg(c.avatar)));
    ui.name.textContent = c.name;
    if (St.src && St.src.goChannel) remember(c);
  }

  /* ── Что показать под полем ── */
  function typed() {
    return ui.inp.value.trim().toLowerCase().replace(/^(https?:\/\/)?(www\.)?twitch\.tv\//, "").replace(/^@/, "").replace(/[/?#].*$/, "");
  }
  function rows() {
    var q = typed(), seen = {}, all = [];
    function add(c, extra) {
      if (!c || !LOGIN.test(c.login || "") || seen[c.login]) return;
      seen[c.login] = 1;
      all.push({ login: c.login, name: c.name || c.login, avatar: c.avatar || "", role: c.role || "", st: c.st || "", recent: !!extra });
    }
    (data || []).forEach(function (c) { add(c); });
    recent().forEach(function (c) { add(c, true); });
    var out = all.filter(function (c) { return !q || c.login.indexOf(q) >= 0 || c.name.toLowerCase().indexOf(q) >= 0; });
    if (q) {
      // Начинающиеся с введённого — выше; точное совпадение — первым.
      var rank = function (c) { return c.login === q ? 0 : c.login.indexOf(q) === 0 || c.name.toLowerCase().indexOf(q) === 0 ? 1 : 2; };
      out = out.map(function (c, i) { return [rank(c), i, c]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; });
      if (LOGIN.test(q) && !out.some(function (c) { return c.login === q; })) out.push({ login: q, name: q, avatar: "", typed: true });
    }
    return out;
  }
  function rowEl(c, i) {
    var cur = c.login === (St.s.chan || {}).login;
    var b = U.h("button.chanrow" + (cur ? ".cur" : "") + (c.typed ? ".typed" : ""), { type: "button", role: "option", "data-i": String(i), "aria-selected": "false" });
    if (c.typed) {
      b.appendChild(U.h("span.go", { html: U.ICONS.down, "aria-hidden": "true" }));
      b.appendChild(U.h("span.nm", "Открыть канал ", U.h("b", c.login)));
    } else {
      b.appendChild(U.avaImg(c.avatar, c.login, 24));
      b.appendChild(U.h("span.nm", c.name));
      if (c.role === "broadcaster") b.appendChild(U.h("small", "твой канал"));
      else if (c.recent && !c.role) b.appendChild(U.h("small", "недавний"));
      if (cur) b.appendChild(U.h("small.here", "открыт сейчас"));
      else if (ST[c.st]) b.appendChild(U.h("span.st", { "data-s": c.st }, U.h("i"), ST[c.st]));
    }
    b.addEventListener("click", function () { go(c); });
    b.addEventListener("mousemove", function () { if (hi !== i) { hi = i; mark(); } });
    return b;
  }
  function mark() {
    U.$$(".chanrow", ui.list).forEach(function (el, i) {
      el.classList.toggle("hi", i === hi);
      el.setAttribute("aria-selected", i === hi ? "true" : "false");
      if (i === hi && el.scrollIntoView) el.scrollIntoView({ block: "nearest" });
    });
  }
  function paint() {
    if (!ui.pop) return;
    shown = rows();
    if (hi >= shown.length) hi = Math.max(0, shown.length - 1);
    ui.list.textContent = "";
    shown.forEach(function (c, i) { ui.list.appendChild(rowEl(c, i)); });
    ui.list.hidden = !shown.length;
    var q = typed(), note = "";
    if (data === null) note = "Загружаю твои каналы…";
    else if (ui.inp.value.trim() && !LOGIN.test(q)) note = "В нике Twitch — только латинские буквы, цифры и «_».";
    else if (!shown.length) note = "Впиши ник канала, где ты стример или модератор.";
    else if (partial && !q) note = "Twitch не отдал список каналов, где ты модератор, — впиши ник сам.";
    ui.note.hidden = !note;
    ui.note.textContent = note;
    mark();
    MZ.scan(ui.pop);
  }

  /* ── Окошко ── */
  function place() {
    if (!ui.pop) return;
    var r = ui.btn.getBoundingClientRect(), w = ui.pop.offsetWidth;
    var left = Math.round(r.left + r.width / 2 - w / 2);
    ui.pop.style.left = Math.max(12, Math.min(left, window.innerWidth - w - 12)) + "px";
    ui.pop.style.top = Math.round(r.bottom + 10) + "px";
  }
  function away(e) { if (ui.pop && !ui.pop.contains(e.target) && !ui.btn.contains(e.target)) close(); }
  function key(e) {
    if (e.key === "Escape") { e.preventDefault(); close(); ui.btn.focus(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); if (shown.length) { hi = (hi + 1) % shown.length; mark(); } }
    else if (e.key === "ArrowUp") { e.preventDefault(); if (shown.length) { hi = (hi - 1 + shown.length) % shown.length; mark(); } }
    else if (e.key === "Enter") { e.preventDefault(); if (shown[hi]) go(shown[hi]); }
  }
  function open() {
    hi = 0;
    ui.inp = U.h("input", { type: "text", maxlength: "60", placeholder: "ник канала", "aria-label": "Канал", spellcheck: "false", autocomplete: "off",
      autocapitalize: "off", role: "combobox", "aria-expanded": "true", "aria-controls": "chanlist" });
    ui.list = U.h("div.chanlist#chanlist", { role: "listbox", "aria-label": "Каналы" });
    ui.note = U.h("div.note.channote", { hidden: true });
    ui.pop = U.h("div.panel.chanpop.in", { role: "dialog", "aria-label": "Сменить канал" },
      U.h("div.field", U.h("span.pre", "twitch.tv/"), ui.inp), ui.list, ui.note);
    document.body.appendChild(ui.pop);
    ui.btn.setAttribute("aria-expanded", "true");
    ui.inp.addEventListener("input", function () { hi = 0; paint(); });
    ui.inp.addEventListener("keydown", key);
    document.addEventListener("mousedown", away, true);
    window.addEventListener("resize", place);
    paint();
    place();
    ui.inp.focus();
    load().then(function () { paint(); place(); });
  }
  function close() {
    if (!ui.pop) return;
    document.removeEventListener("mousedown", away, true);
    window.removeEventListener("resize", place);
    ui.pop.remove();
    ui.pop = null;
    ui.btn.setAttribute("aria-expanded", "false");
  }
  function go(c) {
    close();
    if (c.login === (St.s.chan || {}).login) return;
    if (!St.src || !St.src.goChannel) { U.toast("Это образец страницы — канал здесь один"); return; }
    St.src.goChannel(c.login);
  }
  return { build: build, update: update };
})();

/* ==== src/give/90_main.js ==== */
/* Сборка страницы: верхняя строка (слева — логотип, по центру — канал и состояние, справа — кто ведёт вместе,
 * инструменты, я), три колонки (условия · сбор и победитель · чат и режимы). Редкое — оверлей OBS, файл,
 * честность, журнал — в выдвижной панели за неприметной кнопкой справа сверху (владелец 22.11).
 * Источник данных: ?demo=1 — образцовый (Demo), иначе — сервер (LiveSrc, 80_live.js). */
(function () {
  var top = {};
  var STATUS = { draft: "Не начат", open: "Идёт набор участников", closed: "Набор закрыт", winner: "Выбор победителя" };
  function statusText(st) {
    // Закончился сам (страницу закрыли или 5 минут не трогали, когда победитель уже выбран) — п.183.
    if (st.ended) return "Розыгрыш завершён";
    // Сбор идёт и во время выбора победителя (владелец 22.11) — это видно и в шапке.
    return st.status === "winner" && st.collect ? "Выбор победителя · набор идёт" : STATUS[st.status] || "";
  }
  function topBar() {
    top.status = U.h("span.status", U.h("i"), top.statusT = U.h("span"));
    top.editors = U.h("div.editors");
    top.me = U.h("div.me");
    top.tools = U.h("button.toolsbtn", { type: "button", title: "Оверлей OBS, файл розыгрыша, честность, журнал", "aria-label": "Инструменты" },
      U.h("span", { html: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M2 3h12v2H2zM2 7h12v2H2zM2 11h12v2H2z"/></svg>' }));
    top.tools.addEventListener("click", Drawer.toggle);
    return U.h("header.top",
      U.h("div.tl", U.brand("Розыгрыш")),
      U.h("div.tc", Chans.build(), top.status),
      U.h("div.tr", top.editors, top.tools, top.me));
  }
  function updateTop(keys) {
    var st = St.s;
    Chans.update(keys);
    if (keys.indexOf("chan") >= 0) document.title = "Розыгрыш · " + st.chan.name + " · Chatterino+";
    top.status.setAttribute("data-s", st.ended ? "closed" : st.status === "winner" && st.collect ? "open" : st.status);
    document.body.setAttribute("data-st", st.status);      // телефон: пока сбор не начат, условия — выше списка
    top.statusT.textContent = statusText(st);
    if (keys.indexOf("editors") >= 0 || keys.indexOf("me") >= 0) {
      top.editors.textContent = "";
      // Себя не показываем — только тех, кто ведёт вместе с тобой.
      var mine = (st.me || {}).login;
      var eds = (st.editors || []).filter(function (e) { return e.login !== mine; });
      top.editors.hidden = !eds.length;
      if (eds.length) {
        top.editors.appendChild(U.h("span.lbl", "Вместе с тобой"));
        // Наведение на аватарку — ник (наша подсказка, как у «?»: заметнее и сразу, без задержки браузера).
        var stack = U.h("span.stack");
        eds.slice(0, 5).forEach(function (e) { var im = U.avaImg(e.avatar, e.login, 24); im.setAttribute("data-tip", e.name); stack.appendChild(im); });
        if (eds.length > 5) stack.appendChild(U.h("span.more", { "data-tip": eds.slice(5).map(function (e) { return e.name; }).join(", ") }, "+" + (eds.length - 5)));
        top.editors.appendChild(stack);
      }
    }
    if (keys.indexOf("me") >= 0 && st.me) {
      top.me.textContent = "";
      top.me.appendChild(U.avaImg(st.me.avatar, st.me.login, 24));
      top.me.appendChild(U.h("span", st.me.name));
    }
  }

  /* Выдвижная панель инструментов: Esc, крестик и щелчок мимо закрывают. */
  var Drawer = (function () {
    var back = null, body = null;
    function make(content) {
      var x = U.h("button.btn.ghost.sm", { type: "button", "aria-label": "Закрыть" }, "Закрыть");
      body = U.h("aside.drawer", { role: "dialog", "aria-label": "Инструменты розыгрыша" }, U.h("div.drawer-h", U.h("b", "Инструменты"), U.h("span.grow"), x), content);
      back = U.h("div.drawer-back", { hidden: true }, body);
      x.addEventListener("click", close);
      back.addEventListener("mousedown", function (e) { if (e.target === back) close(); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !back.hidden) close(); });
      document.body.appendChild(back);
    }
    function open() { back.hidden = false; requestAnimationFrame(function () { back.classList.add("on"); MZ.scan(back); }); }
    function close() { back.classList.remove("on"); setTimeout(function () { back.hidden = true; }, 200); }
    function toggle() { if (back.hidden) open(); else close(); }
    return { make: make, toggle: toggle, open: open };
  })();

  function start() {
    var app = document.getElementById("app");
    app.textContent = "";
    app.appendChild(topBar());
    var hw = Tools.hwBar();
    if (hw) app.appendChild(U.h("div", { style: "padding:0 20px" }, hw));
    var live = Live.build();
    var chat = Chat.build();
    var wrap = U.h("main.wrap",
      U.h("div.col.left", Cond.build()),
      U.h("div.col.mid", live[0], Win.build(), live[1]),
      U.h("div.col.right", chat[0], chat[1], Live.allButton()));
    app.appendChild(wrap);
    Drawer.make(Tools.build());
    var all = ["chan", "me", "status", "s", "n", "read", "winners", "editors", "log", "modes", "commit", "seed", "overlay"];
    function upd(keys) {
      updateTop(keys); Cond.update(keys); Live.update(keys); Win.update(keys); Chat.update(keys); Tools.update(keys); Notify.update(keys);
      MZ.scan(app);
    }
    St.on(upd);
    upd(all);
    Live.list.reset();
    if (St.src && St.src.chat) St.src.chat(function (m) { Chat.accept(m); });
  }
  var demo = new URLSearchParams(location.search).get("demo") === "1";
  // Состояние открыто для проверок — в образцовом режиме и на стенде (свой компьютер); на сайте — нет.
  if (demo || /^(127\.0\.0\.1|localhost)$/.test(location.hostname)) window.C7GIVE = { St: St };
  if (demo) { Demo.start(); start(); }
  else if (typeof LiveSrc !== "undefined") LiveSrc.start(start);
  else { Demo.start(); start(); }
})();

})();
