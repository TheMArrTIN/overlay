// Постоянный чат-бот Twitch для Render.
//
// Держит WebSocket-соединение с IRC Twitch, читает сообщения и отвечает прямо
// по IRC — без вебхуков, без Supabase Edge Function и без холодного старта.
// Отсюда задержка ответа ~0,15–0,4 с, как у Fossabot.
//
// Настройки (каналы, команды, синонимы, модуль TTS, ключ оверлея) сервис читает
// из Supabase с service-ключом и кэширует на 15 секунд.
//
// Запуск: node index.js (Node 20+).
import http from "node:http";
import { WebSocket } from "ws";

// ---------- окружение ----------
function req(name) {
  const v = String(process.env[name] || "").trim();
  if (!v) {
    console.error(`[bot] не задана переменная ${name}`);
    process.exit(1);
  }
  return v;
}
const SB_URL = req("SUPABASE_URL").replace(/\/+$/, "");
const SB_KEY = req("SUPABASE_SERVICE_ROLE_KEY");
const CID = req("TWITCH_CLIENT_ID");
const CSEC = req("TWITCH_CLIENT_SECRET");
const BOT_LOGIN = req("BOT_USERNAME").toLowerCase();
const PORT = parseInt(process.env.PORT || "8080", 10);
const IRC_URL = "wss://irc-ws.chat.twitch.tv:443";
const CFG_MS = 15000;

// Значения переменных часто копируют вместе с именем, кавычками или префиксом
// «oauth:» — всё это ломает авторизацию. Чистим заранее.
const cleanToken = (v, kind) => String(v || "")
  .replace(/\s+/g, "")
  .replace(/^["']|["']$/g, "")
  .replace(/^oauth:/i, "")
  .replace(new RegExp("^boa?_?" + kind + "_token=", "i"), "")
  .replace(new RegExp("^" + kind + "_token=", "i"), "")
  .replace(/^token=/i, "");
let access = cleanToken(process.env.BOT_ACCESS_TOKEN, "access");
let refresh = cleanToken(process.env.BOT_REFRESH_TOKEN, "refresh");
// NICK для IRC должен совпадать с аккаунтом, которому принадлежит токен.
// Стартовое значение — из переменной, но после проверки токена уточняем.
let nick = BOT_LOGIN;

const log = (...a) => console.log(new Date().toISOString().slice(11, 19), "[bot]", ...a);
const enc = (v) => encodeURIComponent(String(v));

// ---------- Supabase REST ----------
async function rest(path, init = {}) {
  const r = await fetch(`${SB_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SB_KEY,
      Authorization: "Bearer " + SB_KEY,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });
  if (!r.ok) throw new Error(`supabase ${r.status} ${(await r.text()).slice(0, 200)}`);
  const text = await r.text();
  return text ? JSON.parse(text) : null;
}

// ---------- токен бота ----------
// Twitch выдаёт новый refresh-токен при каждом обновлении, поэтому свежую пару
// сохраняем в bot_secrets: иначе после перезапуска старый refresh уже мёртв.
let secretsOk = true;
async function loadSecrets() {
  try {
    const rows = await rest("bot_secrets?id=eq.twitch&select=access,refresh");
    if (rows?.[0]?.access) access = rows[0].access;
    if (rows?.[0]?.refresh) refresh = rows[0].refresh;
    log("токены загружены из bot_secrets");
  } catch (e) {
    secretsOk = false;
    log("таблица bot_secrets недоступна (выполните supabase/bot-runtime.sql):", e.message);
  }
}
async function saveSecrets() {
  if (!secretsOk) return;
  try {
    await rest("bot_secrets?on_conflict=id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify([{ id: "twitch", access, refresh, updated_at: new Date().toISOString() }]),
    });
  } catch (e) {
    secretsOk = false;
    log("не удалось сохранить токены:", e.message);
  }
}
async function refreshToken() {
  if (!refresh) throw new Error("нет refresh-токена: задайте BOT_REFRESH_TOKEN");
  const r = await fetch("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: CID,
      client_secret: CSEC,
      grant_type: "refresh_token",
      refresh_token: refresh,
    }),
  });
  const j = await r.json();
  if (!j.access_token) throw new Error("refresh: " + (j.message || ("HTTP " + r.status)));
  access = j.access_token;
  if (j.refresh_token) refresh = j.refresh_token;
  await saveSecrets();
  log("токен бота обновлён");
  return access;
}

// Проверка токена у Twitch: сразу видно, живой ли он, чей аккаунт и не истёк ли.
// Заодно уточняем NICK — он обязан совпадать с аккаунтом токена.
let tokenScopes = null;
let scopeMissing = false;
let scopeWarned = false;

async function validateToken() {
  if (!access) return false;
  try {
    const r = await fetch("https://id.twitch.tv/oauth2/validate", {
      headers: { Authorization: "OAuth " + access },
    });
    if (r.status !== 200) {
      log("токен недействителен: " + (await r.text()).slice(0, 160));
      return false;
    }
    const j = await r.json();
    if (j.login) nick = String(j.login).toLowerCase();
    tokenScopes = Array.isArray(j.scopes) ? j.scopes : null;
    scopeMissing = !!tokenScopes && (!tokenScopes.includes("chat:read") || !tokenScopes.includes("chat:edit"));
    log(`токен OK: аккаунт ${j.login}, истекает через ${Math.round((j.expires_in || 0) / 3600)} ч`);
    if (tokenScopes && !scopeWarned) {
      log("права токена: " + tokenScopes.join(" "));
    }
    if (scopeMissing && !scopeWarned) {
      scopeWarned = true;
      log("ВНИМАНИЕ: нет прав chat:read/chat:edit — Twitch не пустит в IRC.");
      log("Обновление токена не поможет: нужна НОВАЯ ПАРА через ?bot=1 (после передеплоя функции) и её надо вписать в переменные Render.");
    }
    if (j.client_id && CID && j.client_id !== CID) {
      log(`ВНИМАНИЕ: токен выдан приложению ${j.client_id}, а TWITCH_CLIENT_ID=${CID}. Нужна пара от одного приложения.`);
    }
    if (nick !== BOT_LOGIN) log(`ВНИМАНИЕ: BOT_USERNAME=${BOT_LOGIN}, но токен принадлежит ${nick}. Вхожу как ${nick}.`);
    return true;
  } catch (e) {
    log("проверка токена не удалась:", e.message);
    return false;
  }
}

// ---------- права ----------
const RANK = { all: 0, sub: 1, vip: 2, mod: 3, broadcaster: 4 };
const BADGE = { subscriber: 1, founder: 1, vip: 2, moderator: 3, broadcaster: 4 };
const lastUsed = new Map();
const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
// Ранг зрителя. Одних бейджей мало: Twitch иногда не присылает их в сообщении,
// зато всегда присылает mod=1 и user-type. Плюс владелец канала — всегда высший.
function userRank(tags, channel, login) {
  let rank = 0;
  for (const b of String(tags.badges || "").split(",")) {
    if (!b) continue;
    rank = Math.max(rank, BADGE[b.split("/")[0]] || 0);
  }
  if (String(tags.mod || "") === "1") rank = Math.max(rank, 3);
  const ut = String(tags["user-type"] || "").toLowerCase();
  if (ut === "moderator") rank = Math.max(rank, 3);
  if (ut === "broadcaster") rank = Math.max(rank, 4);
  if (login && channel && login === channel) rank = Math.max(rank, 4);
  return rank;
}

// ---------- настройки канала ----------
const cfgCache = new Map();
async function channelCfg(channel, force = false) {
  const hit = cfgCache.get(channel);
  if (!force && hit && Date.now() - hit.at < CFG_MS) return hit;

  const stR = await rest(
    `bot_settings?channel=eq.${enc(channel)}&enabled=eq.true&select=owner,twitch_id&limit=1`,
  );
  const owner = stR?.[0]?.owner;
  if (!owner) return null;

  const [cmdR, modR, scR, sysR] = await Promise.all([
    rest(
      `bot_commands?channel=eq.${enc(channel)}&enabled=eq.true&owner=eq.${enc(owner)}&select=*`,
    ),
    rest(`bot_modules?owner=eq.${enc(owner)}&channel=eq.${enc(channel)}&select=tts`),
    rest(`scenes?user_id=eq.${enc(owner)}&name=eq.${enc(channel)}&select=overlay_key`),
    // bot_system может ещё не существовать, если SQL не выполнен: это не ошибка.
    rest(`bot_system?owner=eq.${enc(owner)}&channel=eq.${enc(channel)}&select=cmds`).catch(() => []),
  ]);

  const cmds = new Map();
  for (const row of cmdR || []) cmds.set(String(row.name || "").toLowerCase(), row);
  // Синонимы добавляем только если такое имя ещё не занято основной командой.
  const aliasKey = (v) => String(v ?? "").trim().replace(/^!+/, "").toLowerCase().slice(0, 25);
  for (const row of cmdR || []) {
    const list = Array.isArray(row.aliases) ? row.aliases : [];
    for (const a of list) {
      const key = aliasKey(a);
      if (key && !cmds.has(key)) cmds.set(key, row);
    }
  }

  const out = {
    owner,
    twitchId: String(stR?.[0]?.twitch_id || ""),
    tts: modR?.[0]?.tts,
    sys: (sysR?.[0] && sysR[0].cmds) || {},
    cmds,
    overlayKey: String(scR?.[0]?.overlay_key || ""),
    at: Date.now(),
  };
  cfgCache.set(channel, out);
  return out;
}

// ---------- Realtime: TTS в оверлей ----------
async function pushOverlay(key, event, payload) {
  if (!key) {
    log("broadcast: у канала нет overlay_key — TTS/алерты некуда отправить");
    return { ok: false, error: "no overlay_key" };
  }
  try {
    const r = await fetch(`${SB_URL}/realtime/v1/api/broadcast`, {
      method: "POST",
      headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ messages: [{ topic: "ov:" + key, event, payload, private: true }] }),
    });
    if (!r.ok) {
      const t = (await r.text()).slice(0, 200);
      log("broadcast", event, r.status, t);
      return { ok: false, status: r.status, error: t };
    }
    return { ok: true, status: r.status };
  } catch (e) {
    log("broadcast ошибка:", e.message);
    return { ok: false, error: e.message };
  }
}

// ---------- розыгрыш: сбор участников и объявление победителя ----------
// Состояние розыгрыша хранится в bot_give. Бот читает его с коротким кэшем:
// сообщения в чате не должны ждать лишний запрос к базе.
const giveCache = new Map();
let giveWarned = false;
async function giveCfg(channel) {
  const hit = giveCache.get(channel);
  if (hit && Date.now() - hit.at < 2500) return hit.data;
  try {
    const rows = await rest(
      `bot_give?channel=eq.${enc(channel)}&status=eq.open&select=owner,channel,word,subs_only,follow_days&limit=1`,
    );
    const data = rows?.[0] || null;
    giveCache.set(channel, { at: Date.now(), data });
    return data;
  } catch (e) {
    if (!giveWarned) {
      giveWarned = true;
      log("bot_give недоступна (выполните supabase/bot-give.sql):", e.message);
    }
    giveCache.set(channel, { at: Date.now(), data: null });
    return null;
  }
}

// Возраст фоллоу в днях. -1 — проверить не удалось (нет токена/права).
const followCache = new Map();
async function followAgeDays(owner, channel, userId) {
  if (!userId) return -1;
  const key = channel + ":" + userId;
  const hit = followCache.get(key);
  if (hit && Date.now() - hit.at < 120000) return hit.days;
  const tok = await streamerToken(owner);
  if (!tok) return -1;
  const id = await broadcasterId({ owner, twitchId: "" }, channel);
  if (!id) return -1;
  try {
    const r = await fetch(
      `https://api.twitch.tv/helix/channels/followers?broadcaster_id=${enc(id)}&user_id=${enc(userId)}`,
      { headers: { "Client-Id": CID, Authorization: "Bearer " + tok.access } },
    );
    if (r.status === 401) { authCache.delete(owner); return -1; }
    if (!r.ok) return -1;
    const j = await r.json();
    const at = j.data?.[0]?.followed_at;
    const days = at ? Math.floor((Date.now() - Date.parse(at)) / 86400000) : -2;
    followCache.set(key, { at: Date.now(), days });
    return days;
  } catch (e) {
    return -1;
  }
}

async function giveJoin(tags, channel, login, word) {
  const cfg = await giveCfg(channel);
  if (!cfg || !cfg.word) return false;
  if (String(word || "").toLowerCase() !== String(cfg.word).toLowerCase()) return false;
  if (cfg.subs_only && userRank(tags, channel, login) < 1) return false;
  if (Number(cfg.follow_days) > 0) {
    const age = await followAgeDays(cfg.owner, channel, String(tags["user-id"] || ""));
    if (age !== -1 && age < Number(cfg.follow_days)) return false;
  }
  try {
    const r = await rest("rpc/give_join", {
      method: "POST",
      body: JSON.stringify({
        p_channel: channel,
        p_login: login,
        p_name: tags["display-name"] || login,
        p_color: tags.color || "",
      }),
    });
    if (r && r.joined) log(`розыгрыш #${channel}: +${login} (${r.count})`);
    return !!(r && r.ok);
  } catch (e) {
    log("give_join:", e.message);
    return false;
  }
}

async function giveAnnounce() {
  try {
    const now = encodeURIComponent(new Date().toISOString());
    const rows = await rest(
      `bot_give?announced=eq.false&announce_at=not.is.null&announce_at=lte.${now}&select=owner,channel,word,winner`,
    );
    for (const row of rows || []) {
      if (!joined.has(row.channel)) continue;
      const w = row.winner || {};
      const name = w.name || w.login || "победитель";
      ircSay(row.channel, `🎉 Победитель розыгрыша — @${w.login || name}! Напиши в чат, чтобы забрать приз.`);
      await rest(`bot_give?owner=eq.${enc(row.owner)}&channel=eq.${enc(row.channel)}`, {
        method: "PATCH",
        body: JSON.stringify({ announced: true }),
      }).catch(() => {});
      log(`розыгрыш #${row.channel}: победитель ${name}`);
    }
  } catch (e) {
    if (!giveWarned) {
      giveWarned = true;
      log("bot_give недоступна (выполните supabase/bot-give.sql):", e.message);
    }
  }
}

// ---------- Twitch API от имени стримера (!title, !game) ----------
// Токен владельца канала хранится в tw_auth (его кладёт панель при входе).
// Если срок истёк — обновляем по refresh_token.
const authCache = new Map(); // owner -> { access, refresh, exp }
const idCache = new Map();   // channel -> twitch id

async function streamerToken(owner, force = false) {
  const hit = force ? null : authCache.get(owner);
  if (hit && hit.exp > Date.now() + 60000) return hit;
  let rows;
  try {
    rows = await rest(`tw_auth?owner=eq.${enc(owner)}&select=access_token,refresh_token,expires_at`);
  } catch (e) {
    log("tw_auth недоступна (выполните supabase/bot-system.sql):", e.message);
    return null;
  }
  const row = rows?.[0];
  if (!row?.access_token) return null;
  const exp = Date.parse(row.expires_at || 0) || 0;
  if (!force && exp > Date.now() + 60000) {
    const rec = { access: row.access_token, refresh: row.refresh_token || "", exp };
    authCache.set(owner, rec);
    return rec;
  }
  if (!row.refresh_token) return null;
  try {
    const r = await fetch("https://id.twitch.tv/oauth2/token", {
      method: "POST",
      body: new URLSearchParams({
        client_id: CID,
        client_secret: CSEC,
        grant_type: "refresh_token",
        refresh_token: row.refresh_token,
      }),
    });
    const j = await r.json();
    if (!j.access_token) throw new Error(j.message || ("HTTP " + r.status));
    const rec = {
      access: j.access_token,
      refresh: j.refresh_token || row.refresh_token,
      exp: Date.now() + (Number(j.expires_in) || 14000) * 1000,
    };
    authCache.set(owner, rec);
    await rest(`tw_auth?owner=eq.${enc(owner)}`, {
      method: "PATCH",
      body: JSON.stringify({
        access_token: rec.access,
        refresh_token: rec.refresh,
        expires_at: new Date(rec.exp).toISOString(),
        updated_at: new Date().toISOString(),
      }),
    }).catch(() => {});
    log("токен стримера обновлён");
    return rec;
  } catch (e) {
    log("не удалось обновить токен стримера:", e.message);
    return null;
  }
}

async function broadcasterId(data, channel) {
  if (data.twitchId) return data.twitchId;
  if (idCache.has(channel)) return idCache.get(channel);
  const tok = await streamerToken(data.owner);
  if (!tok) return "";
  const r = await fetch(`https://api.twitch.tv/helix/users?login=${enc(channel)}`, {
    headers: { "Client-Id": CID, Authorization: "Bearer " + tok.access },
  });
  if (!r.ok) { log("helix users", r.status, (await r.text()).slice(0, 120)); return ""; }
  const j = await r.json();
  const id = j.data?.[0]?.id || "";
  if (id) idCache.set(channel, id);
  return id;
}

async function findGameId(token, query) {
  const q = String(query || "").trim();
  if (!q) return "";
  const h = { "Client-Id": CID, Authorization: "Bearer " + token };
  try {
    const r = await fetch(`https://api.twitch.tv/helix/games?name=${enc(q)}`, { headers: h });
    if (r.ok) { const j = await r.json(); if (j.data?.[0]?.id) return j.data[0].id; }
  } catch (_) {}
  try {
    const r = await fetch(`https://api.twitch.tv/helix/search/categories?query=${enc(q)}&first=1`, { headers: h });
    if (r.ok) { const j = await r.json(); if (j.data?.[0]?.id) return j.data[0].id; }
  } catch (_) {}
  return "";
}

// action: "title" | "game". Возвращает {ok} или {ok:false,error}.
async function changeChannel(data, channel, action, value) {
  let tok = await streamerToken(data.owner);
  // Срок в базе может быть неверным, поэтому спрашиваем Twitch и при отказе обновляем токен.
  if (tok) {
    const v = await fetch("https://id.twitch.tv/oauth2/validate", { headers: { Authorization: "OAuth " + tok.access } }).catch(() => null);
    if (v && v.status === 401) {
      authCache.delete(data.owner);
      tok = await streamerToken(data.owner, true);
    }
  }
  if (!tok) return { ok: false, error: "нет доступа стримера — войдите через Twitch на сайте" };
  const id = await broadcasterId(data, channel);
  if (!id) return { ok: false, error: "не удалось определить канал" };
  let body;
  if (action === "game") {
    const gid = await findGameId(tok.access, value);
    if (!gid) return { ok: false, error: "игра не найдена: " + value };
    body = { game_id: gid };
  } else {
    body = { title: String(value).slice(0, 140) };
  }
  const r = await fetch(`https://api.twitch.tv/helix/channels?broadcaster_id=${enc(id)}`, {
    method: "PATCH",
    headers: { "Client-Id": CID, Authorization: "Bearer " + tok.access, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (r.ok) return { ok: true };
  const t = (await r.text()).slice(0, 160);
  log("helix channels", action, r.status, t);
  if (r.status === 401) authCache.delete(data.owner);
  return { ok: false, error: "Twitch " + r.status + ": " + t };
}

// Настройки системных команд: значения по умолчанию + то, что сохранила панель.
const SYS_DEF = {
  title: { command: "title", permission: "mod", cooldown: 10, aliases: [], enabled: true },
  game: { command: "game", permission: "mod", cooldown: 10, aliases: [], enabled: true },
};
function sysCfg(data, key) {
  const def = SYS_DEF[key];
  const c = data.sys && data.sys[key];
  return c && typeof c === "object" ? { ...def, ...c } : def;
}
function sysByName(data, name) {
  for (const key of Object.keys(SYS_DEF)) {
    const c = sysCfg(data, key);
    if (c.enabled === false) continue;
    const names = [String(c.command || key).toLowerCase()];
    for (const a of Array.isArray(c.aliases) ? c.aliases : []) names.push(String(a).toLowerCase());
    if (names.includes(name)) return { key, cfg: c };
  }
  return null;
}

// ---------- IRC ----------
let ws = null;
let authed = false;
let reconnectMs = 1000;
let reconnectTimer = 0;
const joined = new Set();

function send(line) {
  try {
    if (ws && ws.readyState === 1) ws.send(line);
  } catch (_) {}
}

// Ограничение Twitch: 20 сообщений за 30 секунд с аккаунта. Держим запас.
const outQ = [];
const sentAt = [];
let pumpTimer = 0;
function ircSay(channel, message, replyId) {
  const text = String(message).replace(/[\r\n]+/g, " ").slice(0, 480);
  if (!text) return;
  outQ.push({ channel, text, replyId });
  pump();
}
function pump() {
  if (pumpTimer) return;
  if (!outQ.length) return;
  const now = Date.now();
  while (sentAt.length && now - sentAt[0] > 30000) sentAt.shift();
  if (!ws || ws.readyState !== 1 || !authed) {
    pumpTimer = setTimeout(() => { pumpTimer = 0; pump(); }, 1000);
    return;
  }
  if (sentAt.length >= 18) {
    const wait = Math.max(500, 30000 - (now - sentAt[0]) + 50);
    pumpTimer = setTimeout(() => { pumpTimer = 0; pump(); }, wait);
    return;
  }
  const job = outQ.shift();
  if (!job) return;
  const tag = job.replyId ? `@reply-parent-msg-id=${job.replyId} ` : "";
  send(`${tag}PRIVMSG #${job.channel} :${job.text}`);
  sentAt.push(Date.now());
  if (outQ.length) pumpTimer = setTimeout(() => { pumpTimer = 0; pump(); }, 120);
}

function parseLine(line) {
  const out = { tags: {}, prefix: "", command: "", params: [] };
  let rest = line;
  if (rest[0] === "@") {
    const i = rest.indexOf(" ");
    const raw = rest.slice(1, i);
    rest = rest.slice(i + 1);
    for (const p of raw.split(";")) {
      const j = p.indexOf("=");
      if (j > 0) out.tags[p.slice(0, j)] = p.slice(j + 1);
    }
  }
  if (rest[0] === ":") {
    const i = rest.indexOf(" ");
    out.prefix = rest.slice(1, i);
    rest = rest.slice(i + 1);
  }
  let head = rest;
  let tail = null;
  const sp = rest.indexOf(" :");
  if (sp >= 0) {
    head = rest.slice(0, sp);
    tail = rest.slice(sp + 2);
  }
  const parts = head.split(" ").filter(Boolean);
  out.command = (parts.shift() || "").toUpperCase();
  out.params = parts;
  if (tail !== null) out.params.push(tail);
  return out;
}

function handleLine(line) {
  if (line.startsWith("PING")) {
    send("PONG " + line.slice(5));
    return;
  }
  // До успешного входа показываем входящие строки Twitch — по ним видна причина.
  if (!authed && line.indexOf("PRIVMSG") < 0) log("<- " + line.slice(0, 200));
  const m = parseLine(line);
  if (m.command === "001") {
    authed = true;
    reconnectMs = 1000;
    log("вошёл в чат как " + nick);
    syncChannels(true);
    return;
  }
  if (m.command === "RECONNECT") {
    try { ws.close(); } catch (_) {}
    return;
  }
  if (m.command === "JOIN") {
    const ch = String(m.params[0] || "").replace(/^#/, "").toLowerCase();
    if (ch) { joined.add(ch); log("канал подключён: #" + ch); }
    return;
  }
  if (m.command === "PART") {
    const ch = String(m.params[0] || "").replace(/^#/, "").toLowerCase();
    if (ch) joined.delete(ch);
    return;
  }
  if (m.command === "NOTICE") {
    const txt = String(m.params[m.params.length - 1] || "");
    // Показываем всё, что говорит Twitch: именно тут видно причину отказа.
    log("Twitch: " + txt.slice(0, 200));
    if (/login authentication failed|improperly formatted auth|login unsuccessful/i.test(txt)) {
      if (scopeMissing) {
        // refresh вернёт токен с теми же правами — только зря ротирует его.
        log("в токене нет chat:read/chat:edit: нужна новая пара через ?bot=1");
        reconnectMs = Math.max(reconnectMs, 60000);
        return;
      }
      log("Twitch отклонил токен, обновляю");
      refreshToken()
        .then(async () => { await validateToken(); reconnectNow(); })
        .catch((e) => log("refresh:", e.message));
    }
    return;
  }
  if (m.command === "PRIVMSG") {
    const channel = String(m.params[0] || "").replace(/^#/, "").toLowerCase();
    const text = m.params[1] || "";
    const login = (m.prefix.split("!")[0] || "").toLowerCase();
    onPrivmsg(m.tags, channel, login, text).catch((e) => log("сообщение:", e.message));
  }
}

function connect() {
  reconnectTimer = 0;
  log("подключаюсь к IRC Twitch");
  try { ws = new WebSocket(IRC_URL); } catch (e) { log("ws:", e.message); scheduleReconnect(); return; }
  ws.on("open", () => {
    authed = false;
    send(`PASS oauth:${access}`);
    send(`NICK ${nick}`);
    send("CAP REQ :twitch.tv/tags twitch.tv/commands");
    log("соединение открыто, жду подтверждения входа");
  });
  ws.on("message", (buf) => {
    for (const line of String(buf).split("\r\n")) if (line) handleLine(line);
  });
  ws.on("close", () => {
    authed = false;
    joined.clear();
    log("соединение закрыто");
    scheduleReconnect();
  });
  ws.on("error", (e) => {
    log("ошибка соединения:", e.message);
    try { ws.close(); } catch (_) {}
  });
}

function scheduleReconnect() {
  if (reconnectTimer) return;
  const wait = reconnectMs;
  reconnectMs = Math.min(reconnectMs * 2, 30000);
  log(`переподключение через ${Math.round(wait / 1000)} с`);
  reconnectTimer = setTimeout(connect, wait);
}
function reconnectNow() {
  if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = 0; }
  try { ws.close(); } catch (_) {}
}

async function listChannels() {
  const rows = await rest("bot_settings?enabled=eq.true&select=channel");
  return [...new Set((rows || []).map((r) => String(r.channel || "").toLowerCase()).filter(Boolean))];
}
async function syncChannels(force = false) {
  let want;
  try { want = await listChannels(); } catch (e) { log("список каналов:", e.message); return; }
  if (!ws || ws.readyState !== 1) return;
  const set = new Set(want);
  for (const ch of set) {
    if (!joined.has(ch)) {
      joined.add(ch); // отметим сразу, подтверждение придёт отдельно
      send("JOIN #" + ch);
    }
  }
  for (const ch of [...joined]) {
    if (!set.has(ch)) { send("PART #" + ch); joined.delete(ch); }
  }
  if (force) log(`каналов в настройках: ${set.size}`);
}

// ---------- обработка сообщений ----------
// Последние команды и причины, по которым они не сработали: /last на Render.
const recent = [];
function remember(channel, login, text, result) {
  recent.push({ at: new Date().toISOString().slice(11, 19), channel, login, text: String(text).slice(0, 80), result });
  if (recent.length > 25) recent.shift();
}
async function onPrivmsg(tags, channel, login, text) {
  if (!channel || login === nick) return;
  const t = String(text || "").trim();
  if (!t) return;
  // Розыгрыш слушает и команды «!слово», и просто слово в начале сообщения.
  giveJoin(tags, channel, login, t.split(/\s+/)[0].replace(/^!/, "")).catch(e => log("give:", e.message));
  if (!t.startsWith("!")) return;
  const name = t.slice(1).split(/\s+/)[0].toLowerCase();
  if (!name) return;
  const args = t.slice(1 + name.length).trim();
  remember(channel, login, t, "получено");

  let data;
  try { data = await channelCfg(channel); } catch (e) { log("настройки канала:", e.message); return; }
  if (!data) return;

  const rank = userRank(tags, channel, login);
  const user = tags["display-name"] || login;
  const now = Date.now();

  // ---- TTS ----
  const tts = data.tts;
  const ttsCmd = String((tts && tts.command) || "tts").toLowerCase();
  if (name === ttsCmd) {
    const no = (why) => { remember(channel, login, t, "TTS: " + why); log("TTS: " + why); };
    if (!tts) return no("модуль не настроен (нет строки bot_modules.tts)");
    if (!tts.enabled) return no("модуль выключен в панели");
    if (!args) return no("нет текста после команды");
    if (rank < (RANK[tts.permission] ?? 0)) return no(`прав недостаточно (нужно ${tts.permission}, у зрителя ${rank}; badges=${tags.badges || "—"}, mod=${tags.mod || "—"}, user-type=${tags["user-type"] || "—"})`);
    const cd = Math.max(0, num(tts.cooldown, 0)) * 1000;
    const key = "tts:" + data.owner + ":" + channel;
    const wait = cd - (now - (lastUsed.get(key) || 0));
    if (wait > 0) return no(`кулдаун, ещё ${Math.ceil(wait / 1000)} с`);
    lastUsed.set(key, now);
    log("TTS #" + channel + " от " + login + ": " + args.slice(0, 60));
    const r = await pushOverlay(data.overlayKey, "tts", {
      text: args.slice(0, 300),
      voice: String(tts.voice || ""),
      vol: Math.max(0, Math.min(100, num(tts.volume, 80))),
      rate: num(tts.rate, 0.62),
      author: login,
      d: now,
    });
    const res = r.ok ? "отправлено в оверлей" : "ошибка отправки: " + (r.error || r.status);
    remember(channel, login, t, "TTS: " + res);
    log("TTS: " + res);
    return;
  }

  // ---- системные команды: меняют название стрима и игру канала ----
  const sys = sysByName(data, name);
  if (sys) {
    const no = (why) => { remember(channel, login, t, "SYS " + sys.key + ": " + why); log("SYS " + sys.key + ": " + why); };
    if (!args) return no("нет текста после команды");
    if (rank < (RANK[sys.cfg.permission] ?? 0)) return no("прав недостаточно");
    const cd = Math.max(0, num(sys.cfg.cooldown, 0)) * 1000;
    const key = "sys:" + data.owner + ":" + channel + ":" + sys.key;
    const wait = cd - (now - (lastUsed.get(key) || 0));
    if (wait > 0) return no(`кулдаун, ещё ${Math.ceil(wait / 1000)} с`);
    lastUsed.set(key, now);
    log("SYS #" + channel + " !" + name + " от " + login + ": " + args.slice(0, 60));
    const r = await changeChannel(data, channel, sys.key, args);
    if (!r.ok) {
      remember(channel, login, t, "SYS " + sys.key + ": " + r.error);
      log("SYS " + sys.key + ": " + r.error);
      ircSay(channel, "Не получилось: " + r.error, tags.id);
      return;
    }
    const ok = sys.key === "game" ? "Категория: " + args.slice(0, 140) : "Название обновлено";
    ircSay(channel, ok, tags.id);
    remember(channel, login, t, "SYS " + sys.key + ": готово");
    return;
  }

  // ---- обычные команды (включая синонимы и русские имена) ----
  const cmd = data.cmds.get(name);
  if (!cmd) { remember(channel, login, t, "нет такой команды"); return; }
  if (rank < (RANK[cmd.permission] ?? 0)) { remember(channel, login, t, "прав недостаточно"); return; }

  const prev = lastUsed.get(cmd.id) || (cmd.last_used ? Date.parse(cmd.last_used) : 0);
  const cd = Math.max(0, num(cmd.cooldown, 0)) * 1000;
  if (now - prev < cd) { remember(channel, login, t, "кулдаун"); return; }
  lastUsed.set(cmd.id, now);

  // Переменные в ответе: [game]/[title] — аргумент зрителя, $(setgame)/$(settitle)
  // — действие с каналом (игра/название). Действия выполняются до ответа.
  // $(setgame Standoff 2) берёт значение из самой команды, $(setgame) из текста зрителя.
  let msg = String(cmd.response || "");
  const acts = [];
  const vals = { game: args, title: args };
  msg = msg.replace(/\$\((setgame|settitle)(?:\s+([^)]*))?\)/gi, (_, a, fixed) => {
    const action = a.toLowerCase() === "settitle" ? "title" : "game";
    vals[action] = String(fixed || "").trim() || args;
    acts.push(action);
    return "";
  });
  msg = msg
    .split("{user}").join(user)
    .split("{text}").join(args)
    .split("[game]").join(vals.game)
    .split("[title]").join(vals.title)
    .replace(/\s{2,}/g, " ")
    .trim()
    .slice(0, 500);
  for (const action of acts) {
    const r = vals[action]
      ? await changeChannel(data, channel, action, vals[action])
      : { ok: false, error: "напишите значение после команды" };
    if (!r.ok) {
      log("действие " + action + ": " + r.error);
      msg = "Не получилось: " + r.error;
    }
  }
  log("команда #" + channel + " !" + name + " от " + login);
  if (msg) ircSay(channel, msg, cmd.reply ? tags.id : undefined);
  remember(channel, login, t, "ответ: " + (msg.slice(0, 60) || "(действие)"));
  rest(`bot_commands?id=eq.${enc(cmd.id)}`, {
    method: "PATCH",
    body: JSON.stringify({ last_used: new Date(now).toISOString() }),
  }).catch(() => {});
}

// ---------- статус и прогрев для панели ----------
// Пока сервис жив, он отмечается в bot_runtime. Edge Function читает эту
// отметку и не дублирует ответы в чат.
let runtimeOk = true;
async function heartbeat() {
  try {
    await rest("bot_runtime?on_conflict=id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify([{
        id: "chat",
        hb: new Date().toISOString(),
        info: { channels: joined.size, connected: authed, uptime: Math.round(process.uptime()) },
      }]),
    });
    runtimeOk = true;
  } catch (e) {
    if (runtimeOk !== false) log("bot_runtime недоступен (выполните supabase/bot-runtime.sql):", e.message);
    runtimeOk = false;
  }
}

// ---------- запуск ----------
// Запоминаем значения из переменных окружения: если в bot_secrets лежит
// устаревшая пара (например, ты обновил токены в Render), вернёмся к env.
const envAccess = access;
const envRefresh = refresh;
await loadSecrets();

// Проверяем токен до подключения: если он мёртв или от другого аккаунта,
// в логах сразу будет понятная причина, а не молчаливые переподключения.
async function ensureToken() {
  // 1) Токен из базы (bot_secrets).
  if (await validateToken()) {
    if (!scopeMissing) { await saveSecrets(); return true; }
    log("в базе токен без IRC-прав, проверяю переменные окружения");
  } else if (refresh) {
    try {
      await refreshToken();
      if (await validateToken() && !scopeMissing) return true;
    } catch (e) {
      log("обновление не удалось:", e.message);
    }
  }

  // 2) Токен из переменных окружения Render. Важно проверять его даже если
  // токен из базы валиден: он может быть старым и без chat:read/chat:edit.
  if (envAccess && envAccess !== access) {
    log("пробую токены из переменных окружения");
    access = envAccess;
    refresh = envRefresh || refresh;
    if (await validateToken()) {
      if (!scopeMissing) { await saveSecrets(); return true; }
      log("в переменных окружения токен тоже без chat:read/chat:edit");
    } else if (refresh) {
      try {
        await refreshToken();
        if (await validateToken() && !scopeMissing) return true;
      } catch (e) {
        log("обновление env-токена не удалось:", e.message);
      }
    }
  }
  return false;
}
if (!(await ensureToken())) log("ТОКЕН НЕ ПРИНЯТ: получите новую пару через ?bot=1");
if (!access) log("НЕТ ТОКЕНА БОТА: задайте BOT_ACCESS_TOKEN или BOT_REFRESH_TOKEN");

http.createServer(async (req, res) => {
  // Проверка TTS без чата: /tts-test?channel=имя_канала
  // Открывать при работающем оверлее — он должен произнести фразу.
  if (req.url && req.url.startsWith("/tts-test")) {
    const u = new URL(req.url, "http://localhost");
    const ch = String(u.searchParams.get("channel") || "").toLowerCase().replace(/^#/, "").trim();
    const out = (code, obj) => {
      res.writeHead(code, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify(obj));
    };
    if (!ch) return out(400, { ok: false, error: "добавьте ?channel=имя_канала" });
    try {
      const data = await channelCfg(ch, true);
      if (!data) return out(404, { ok: false, error: "канал не найден в bot_settings (бот не включён на сайте)" });
      const sent = await pushOverlay(data.overlayKey, "tts", {
        text: "Проверка связи. Раз, два, три. Если вы это слышите, значит оверлей получает звук.",
        voice: String(data.tts?.voice || ""),
        vol: Math.max(0, Math.min(100, num(data.tts?.volume, 80))),
        rate: num(data.tts?.rate, 0.62),
        d: Date.now(),
      });
      log("TTS-тест #" + ch + ": " + (sent.ok ? "успешно" : "ошибка " + (sent.error || sent.status)));
      return out(200, {
        ok: sent.ok,
        channel: ch,
        overlayKey: data.overlayKey ? "есть" : "НЕТ",
        tts: data.tts || null,
        broadcast: sent,
        hint: sent.ok
          ? "Фраза отправлена. Слушайте оверлей в OBS. Если тихо — проблема в самом оверлее/звуке OBS."
          : "Оверлей не получил событие. Смотрите поле broadcast.",
      });
    } catch (e) {
      return out(500, { ok: false, error: e.message });
    }
  }
  if (req.url && req.url.startsWith("/last")) {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok: true, channels: [...joined], recent }, null, 2));
    return;
  }
  if (req.url && req.url.startsWith("/status")) {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({
      ok: true,
      connected: authed,
      channels: [...joined],
      uptime: Math.round(process.uptime()),
    }));
    return;
  }
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("ok");
}).listen(PORT, () => log("health-сервер на порту " + PORT));

setInterval(() => syncChannels(false), 45000);
setInterval(heartbeat, 30000);
setInterval(giveAnnounce, 2000);
heartbeat();

// Render Free (бесплатный план) усыпляет сервис после ~15 минут без входящих
// HTTP-запросов. Спит процесс — спит и IRC-бот: сообщения из чата обрабатывает
// медленный резервный путь через Edge Function (те самые 2–3 секунды ответа).
// Раз в 5 минут дёргаем собственный публичный /health, чтобы Render видел
// входящий запрос и не выключал сервис.
const SELF_URL = String(process.env.SELF_URL || process.env.RENDER_EXTERNAL_URL || "").replace(/\/+$/, "");
if (SELF_URL) {
  const selfPing = () => fetch(SELF_URL + "/health", { method: "GET" }).catch(() => {});
  setInterval(selfPing, 5 * 60 * 1000);
  setTimeout(selfPing, 60 * 1000);
  log("самопинг включён: " + SELF_URL + "/health каждые 5 мин");
} else {
  log("RENDER_EXTERNAL_URL не задан — нужен внешний пинг /health раз в 5–10 мин (cron-job.org)");
}

// Twitch теперь выдаёт access-токен примерно на 4 часа, поэтому обновляем
// заранее — раз в 3 часа (плюс при любом отказе IRC/Helix).
setInterval(() => {
  if (scopeMissing) return; // обновление не добавит прав
  refreshToken().catch((e) => log("плановое обновление:", e.message));
}, 3 * 3600 * 1000);

connect();
log("сервис запущен, бот: " + nick);
