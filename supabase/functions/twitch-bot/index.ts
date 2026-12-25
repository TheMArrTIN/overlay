// Деплой: supabase functions deploy twitch-bot --no-verify-jwt
// Секреты: TWITCH_CLIENT_ID, TWITCH_CLIENT_SECRET, BOT_USER_ID, EVENTSUB_SECRET, PANEL_URL
// Для чтения/отправки чата дополнительно нужен токен аккаунта-бота:
//   BOT_ACCESS_TOKEN  — user access token со scopes user:read:chat, user:write:chat
//   BOT_REFRESH_TOKEN — необязательно, но с ним токен обновляется автоматически
// Получить токен: открой <функция>?bot=1, войди аккаунтом бота и скопируй значения из ответа.
// Чужие каналы: вход через Twitch должен запрашивать scope user:read:moderated_channels
// (см. login.html). Токен панели приходит в body.twitch_token; по нему определяем,
// кто именно вошёл (бродкастер/модератор), и проверяем права на канал.
import { createClient } from "npm:@supabase/supabase-js@2";

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const CID = Deno.env.get("TWITCH_CLIENT_ID")!;
const CSEC = Deno.env.get("TWITCH_CLIENT_SECRET")!;
// Обычно это числовой ID аккаунта бота. Он не меняется при переименовании
// на Twitch, поэтому переименование ничего не ломает. Для совместимости
// принимаем и логин: тогда ID один раз определяется через Helix.
const BOT_ENV = Deno.env.get("BOT_USER_ID")!;
let botIdCache = "";
async function botId(): Promise<string> {
  if (botIdCache) return botIdCache;
  const v = String(BOT_ENV || "").trim();
  if (/^\d+$/.test(v)) return (botIdCache = v);
  if (v) {
    try {
      const r = await helix("/users?login=" + encodeURIComponent(v.toLowerCase()));
      const id = (await r.json())?.data?.[0]?.id;
      if (id) return (botIdCache = String(id));
    } catch (e) {
      console.error("bot id lookup", e);
    }
  }
  return (botIdCache = v);
}
const HOOK_SECRET = Deno.env.get("EVENTSUB_SECRET")!;
// Токен самого аккаунта-бота. App access token не может читать чат и писать от имени
// пользователя, поэтому для channel.chat.message и chat/messages нужен user access token
// со scopes user:read:chat и user:write:chat. Если задан refresh-токен, access обновляется сам.
const BOT_TOKEN_ENV = Deno.env.get("BOT_ACCESS_TOKEN") || Deno.env.get("BOT_TOKEN") || "";
const BOT_REFRESH_ENV = Deno.env.get("BOT_REFRESH_TOKEN") || "";
let botTok = { v: BOT_TOKEN_ENV, exp: 0 };
let botTokPending: Promise<string> | null = null;
let botRefreshErr = "";
async function refreshBotToken() {
  if (!BOT_REFRESH_ENV) throw new Error("BOT_REFRESH_TOKEN не задан");
  const r = await fetch("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: CID, client_secret: CSEC,
      grant_type: "refresh_token", refresh_token: BOT_REFRESH_ENV,
    }),
  });
  const j = await r.json();
  if (!j.access_token) {
    botRefreshErr = String(j.message || ("HTTP " + r.status));
    throw new Error("bot token refresh: " + botRefreshErr);
  }
  botTok = { v: j.access_token, exp: Date.now() + (j.expires_in - 300) * 1000 };
  botRefreshErr = "";
  console.error("bot token refreshed, scopes=" + (j.scope || "").join(" "));
  return botTok.v;
}
// force=true — принудительно обновить (например, Twitch ответил 401).
// Если refresh не удался, возвращаем сохранённый токен: он может быть ещё жив.
async function botToken(force = false): Promise<string> {
  if (!BOT_TOKEN_ENV && !BOT_REFRESH_ENV) return "";
  if (!force && botTok.v && botTok.exp && Date.now() < botTok.exp) return botTok.v;
  if (botTokPending) return botTokPending;
  botTokPending = (async () => {
    try {
      if (BOT_REFRESH_ENV) {
        try { return await refreshBotToken(); }
        catch (e) {
          console.error("bot token refresh failed", e);
          if (botTok.v) return botTok.v;
          throw e;
        }
      }
      return botTok.v;
    } finally {
      botTokPending = null;
    }
  })();
  return botTokPending;
}
// Запросы от имени бота. Если токен не задан, работаем как раньше (app token),
// но чат при этом работать не будет — об этом пишем в лог.
async function helixBot(path: string, init: RequestInit = {}, retried = false): Promise<Response> {
  const t = await botToken();
  if (!t) return helix(path, init);
  const r = await fetch("https://api.twitch.tv/helix" + path, {
    ...init,
    headers: { "Client-Id": CID, Authorization: "Bearer " + t, "Content-Type": "application/json", ...(init.headers || {}) },
  });
  // Токен мог истечь/быть отозван — один раз обновляем и повторяем запрос.
  if (r.status === 401 && BOT_REFRESH_ENV && !retried) {
    try {
      await botToken(true);
      return helixBot(path, init, true);
    } catch (e) {
      console.error("helixBot 401 refresh failed", e);
    }
  }
  return r;
}
const CALLBACK = `${SB_URL}/functions/v1/twitch-bot`;
const db = createClient(SB_URL, SERVICE);
const enc = new TextEncoder();

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });

let tok = { v: "", exp: 0 };
let tokPending: Promise<string> | null = null;
async function appToken() {
  if (tok.v && Date.now() < tok.exp) return tok.v;
  // один запрос токена на все параллельные вызовы: без дублей при холодном старте
  if (tokPending) return tokPending;
  tokPending = (async () => {
    const r = await fetch("https://id.twitch.tv/oauth2/token", {
      method: "POST",
      body: new URLSearchParams({ client_id: CID, client_secret: CSEC, grant_type: "client_credentials" }),
    });
    const j = await r.json();
    if (!j.access_token) throw new Error("twitch token");
    tok = { v: j.access_token, exp: Date.now() + (j.expires_in - 300) * 1000 };
    return tok.v;
  })();
  try {
    return await tokPending;
  } finally {
    tokPending = null;
  }
}
async function helix(path: string, init: RequestInit = {}) {
  const t = await appToken();
  return fetch("https://api.twitch.tv/helix" + path, {
    ...init,
    headers: { "Client-Id": CID, Authorization: "Bearer " + t, "Content-Type": "application/json", ...(init.headers || {}) },
  });
}

async function verify(req: Request, body: string) {
  const id = req.headers.get("twitch-eventsub-message-id");
  const ts = req.headers.get("twitch-eventsub-message-timestamp");
  const sig = req.headers.get("twitch-eventsub-message-signature");
  if (!id || !ts || !sig) return false;
  if (Math.abs(Date.now() - Date.parse(ts)) > 10 * 60 * 1000) return false;
  const key = await crypto.subtle.importKey("raw", enc.encode(HOOK_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, enc.encode(id + ts + body));
  const hex = "sha256=" + [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (hex.length !== sig.length) return false;
  let d = 0;
  for (let i = 0; i < hex.length; i++) d |= hex.charCodeAt(i) ^ sig.charCodeAt(i);
  return d === 0;
}

const RANK: Record<string, number> = { all: 0, sub: 1, vip: 2, mod: 3, broadcaster: 4 };
const BADGE: Record<string, number> = { subscriber: 1, founder: 1, vip: 2, moderator: 3, broadcaster: 4 };

const lastUsed = new Map<string, number>();
const seen = new Set<string>();

// Отправка сообщения в чат. Если это реплай, а исходное сообщение уже удалено,
// Twitch отвечает ошибкой — тогда отправляем обычное сообщение, чтобы команда не пропала.
async function sendChat(broadcasterId: string, message: string, replyTo?: string) {
  const sender = await botId();
  const body: Record<string, string> = { broadcaster_id: broadcasterId, sender_id: sender, message };
  if (replyTo) body.reply_parent_message_id = replyTo;
  const r = await helixBot("/chat/messages", { method: "POST", body: JSON.stringify(body) });
  if (!r.ok && replyTo) {
    console.error("chat reply failed", r.status, await r.text());
    const plain: Record<string, string> = { broadcaster_id: broadcasterId, sender_id: sender, message };
    const r2 = await helixBot("/chat/messages", { method: "POST", body: JSON.stringify(plain) });
    if (!r2.ok) console.error("chat send fallback failed", r2.status, await r2.text());
    return r2;
  }
  if (!r.ok) console.error("chat send", r.status, await r.text());
  return r;
}

// ---- алерты: EventSub -> Realtime-канал оверлея ov:<overlay_key>, событие "alert" ----
const ALERT_SCOPES = "moderator:read:followers channel:read:subscriptions bits:read";
// deno-lint-ignore no-explicit-any
const ALERT_SUBS: { type: string; version: string; cond: (id: string) => Record<string, string> }[] = [
  { type: "channel.follow", version: "2", cond: (id) => ({ broadcaster_user_id: id, moderator_user_id: id }) },
  { type: "channel.raid", version: "1", cond: (id) => ({ to_broadcaster_user_id: id }) },
  { type: "channel.subscribe", version: "1", cond: (id) => ({ broadcaster_user_id: id }) },
  { type: "channel.subscription.message", version: "1", cond: (id) => ({ broadcaster_user_id: id }) },
  { type: "channel.subscription.gift", version: "1", cond: (id) => ({ broadcaster_user_id: id }) },
  { type: "channel.cheer", version: "1", cond: (id) => ({ broadcaster_user_id: id }) },
];
const ALERT_TYPES = new Set(ALERT_SUBS.map((x) => x.type));

// deno-lint-ignore no-explicit-any
function alertPayload(type: string, ev: any) {
  const anon = ev.is_anonymous ? "Аноним" : "";
  switch (type) {
    case "channel.follow": return { k: "follow", n: ev.user_name };
    case "channel.raid": return { k: "raid", n: ev.from_broadcaster_user_name, v: ev.viewers };
    case "channel.subscribe": return ev.is_gift ? null : { k: "sub", n: ev.user_name, v: 1 };
    case "channel.subscription.message":
      return { k: "sub", n: ev.user_name, v: ev.cumulative_months || 1, m: ev.message?.text || "" };
    case "channel.subscription.gift": return { k: "gift", n: anon || ev.user_name, v: ev.total || 1 };
    case "channel.cheer": return { k: "bits", n: anon || ev.user_name, v: ev.bits, m: ev.message || "" };
  }
  return null;
}

async function pushOverlay(owner: string, channel: string, event: string, payload: unknown, key = "") {
  // Ключ оверлея обычно уже лежит в кэше канала — не делаем лишний запрос
  // к scenes на каждом сообщении.
  let overlayKey = key;
  if (!overlayKey) {
    const { data: sc } = await db.from("scenes").select("overlay_key").eq("user_id", owner).eq("name", channel).maybeSingle();
    overlayKey = sc?.overlay_key || "";
  }
  if (!overlayKey) return;
  const r = await fetch(`${SB_URL}/realtime/v1/api/broadcast`, {
    method: "POST",
    headers: { apikey: SERVICE, Authorization: "Bearer " + SERVICE, "Content-Type": "application/json" },
    body: JSON.stringify({ messages: [{ topic: "ov:" + overlayKey, event, payload, private: true }] }),
  });
  if (!r.ok) console.error("push " + event, r.status, await r.text());
}

// deno-lint-ignore no-explicit-any
async function onAlert(type: string, ev: any) {
  const tid = String(ev.broadcaster_user_id || ev.to_broadcaster_user_id || "");
  const p = alertPayload(type, ev);
  if (!tid || !p) return;
  const { data: st } = await db.from("alert_settings").select("owner,channel").eq("twitch_id", tid).eq("enabled", true);
  for (const s of st || []) {
    // Текст уведомления настраивается в панели (модуль «Уведомления»).
    // deno-lint-ignore no-explicit-any
    let text = "";
    const { data: mod } = await db.from("bot_modules").select("notifications").eq("owner", s.owner).eq("channel", s.channel).maybeSingle();
    // deno-lint-ignore no-explicit-any
    const n: any = mod?.notifications;
    if (n && n.enabled !== false && n.texts && n.texts[p.k]) {
      text = String(n.texts[p.k])
        .replaceAll("{user}", p.n || "")
        .replaceAll("{v}", String(p.v ?? ""))
        .slice(0, 200);
    }
    await pushOverlay(s.owner, s.channel, "alert", { ...p, t: text });
  }
}

// deno-lint-ignore no-explicit-any
// Кэш настроек канала в памяти тёплого инстанса: убирает 2-3 запроса к базе
// с каждого сообщения. 10 секунд — компромисс между скоростью и свежестью правок.
type ChanCache = { owner: string; tts: any; cmds: Map<string, any>; overlayKey: string; live: boolean; at: number };
const chanCache = new Map<string, ChanCache>();
const CACHE_MS = 10000;
// Если постоянный бот на Render жив, он отмечается в bot_runtime. Пока отметка
// свежая, Edge Function чат не обрабатывает — иначе бот отвечал бы дважды.
const LIVE_MS = 120000;

async function chanData(channel: string, force = false): Promise<ChanCache | null> {
  const hit = chanCache.get(channel);
  if (!force && hit && Date.now() - hit.at < CACHE_MS) return hit;
  const stR = await db.from("bot_settings").select("owner").eq("channel", channel).eq("enabled", true).limit(1).maybeSingle();
  const owner = stR.data?.owner as string | undefined;
  if (!owner) return null;
  const [cmdR, modR, scR, rtR] = await Promise.all([
    db.from("bot_commands").select("*").eq("channel", channel).eq("enabled", true).eq("owner", owner),
    db.from("bot_modules").select("tts").eq("owner", owner).eq("channel", channel).maybeSingle(),
    db.from("scenes").select("overlay_key").eq("user_id", owner).eq("name", channel).maybeSingle(),
    db.from("bot_runtime").select("hb").eq("id", "chat").maybeSingle(),
  ]);
  const cmds = new Map<string, any>();
  // Основные имена важнее синонимов: сначала заполняем их, потом добавляем
  // синонимы, не перетирая уже существующий ключ.
  for (const row of cmdR.data || []) cmds.set(String(row.name || "").toLowerCase(), row);
  const aliasKey = (v: unknown) => String(v ?? "").trim().replace(/^!+/, "").toLowerCase().slice(0, 25);
  for (const row of cmdR.data || []) {
    const list = Array.isArray(row.aliases) ? row.aliases : [];
    for (const a of list) {
      const key = aliasKey(a);
      if (key && !cmds.has(key)) cmds.set(key, row);
    }
  }
  const out = {
    owner, tts: modR.data?.tts, cmds,
    overlayKey: String(scR.data?.overlay_key || ""),
    live: !!rtR.data?.hb && Date.now() - Date.parse(rtR.data.hb) < LIVE_MS,
    at: Date.now(),
  };
  chanCache.set(channel, out);
  return out;
}

async function onMessage(ev: any) {
  const text = String(ev.message?.text || "").trim();
  if (!text.startsWith("!")) return;
  if (ev.chatter_user_id === await botId()) return;
  const name = text.slice(1).split(/\s+/)[0].toLowerCase();
  const channel = String(ev.broadcaster_user_login || "").toLowerCase();
  if (!name || !channel) return;

  // Включённый бот и его настройки берём из кэша (или одним пакетом запросов).
  const data = await chanData(channel);
  if (!data) return;
  // Постоянный бот на Render в сети — чат обрабатывает он, здесь не дублируем.
  if (data.live) return;
  const st = { owner: data.owner };

  // deno-lint-ignore no-explicit-any
  const rank = Math.max(0, ...(ev.badges || []).map((b: any) => BADGE[b.set_id] ?? 0));
  const args = text.slice(1 + name.length).trim();
  const user = ev.chatter_user_name || ev.chatter_user_login;
  const now = Date.now();

  // ---- TTS-модуль: зритель пишет «!tts текст», оверлей произносит текст ----
  // deno-lint-ignore no-explicit-any
  const tts: any = data.tts;
  if (tts && tts.enabled && String(tts.command || "tts").toLowerCase() === name) {
    if (rank >= (RANK[tts.permission] ?? 0) && args) {
      const cooldown = Math.max(0, Number(tts.cooldown) || 0);
      const key = "tts:" + st.owner + ":" + channel;
      const prev = lastUsed.get(key) ?? 0;
      if (now - prev >= cooldown * 1000) {
        lastUsed.set(key, now);
        await pushOverlay(st.owner, channel, "tts", {
          text: args.slice(0, 300),
          voice: String(tts.voice || ""),
          vol: Math.max(0, Math.min(100, Number(tts.volume ?? 80))),
          rate: Number(tts.rate) || 0.62,
          author: String(ev.chatter_user_login || ""),
          // время получения вебхука: оверлей пишет в консоль, сколько шло
          // сообщение от Twitch до момента воспроизведения
          d: now,
        }, data.overlayKey);
        // Подтверждение в чат больше не отправляем: оно только задерживало
        // обработку и засоряло чат. TTS просто звучит в оверлее.
      }
    }
    return;
  }

  // deno-lint-ignore no-explicit-any
  const cmd = data.cmds.get(name);
  if (!cmd) return;
  if (rank < (RANK[cmd.permission] ?? 0)) return;

  const prev = lastUsed.get(cmd.id) ?? (cmd.last_used ? Date.parse(cmd.last_used) : 0);
  if (now - prev < cmd.cooldown * 1000) return;
  lastUsed.set(cmd.id, now);

  const msg = String(cmd.response).replaceAll("{user}", user).replaceAll("{text}", args).slice(0, 500);
  const chatResult = await sendChat(ev.broadcaster_user_id, msg, cmd.reply ? ev.message_id : undefined);
  // кулдаун в базе обновляем уже после ответа
  if (chatResult.ok) {
    await db.from("bot_commands").update({ last_used: new Date(now).toISOString() }).eq("id", cmd.id);
  }
}

async function webhook(req: Request) {
  const body = await req.text();
  if (!(await verify(req, body))) return new Response("bad signature", { status: 403 });
  const type = req.headers.get("twitch-eventsub-message-type");
  const j = JSON.parse(body);
  if (type === "webhook_callback_verification") {
    return new Response(j.challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  if (type === "notification") {
    const mid = req.headers.get("twitch-eventsub-message-id") || "";
    if (mid && seen.has(mid)) return new Response("ok", { status: 200 });
    if (mid) { seen.add(mid); if (seen.size > 500) seen.delete(seen.values().next().value as string); }
    const st = String(j.subscription?.type || "");
    const task = (ALERT_TYPES.has(st) ? onAlert(st, j.event) : onMessage(j.event)).catch((e) => console.error("notify", st, e));
    // отвечаем Twitch сразу, команда обрабатывается в фоне
    // deno-lint-ignore no-explicit-any
    const rt = (globalThis as any).EdgeRuntime;
    if (rt && rt.waitUntil) rt.waitUntil(task); else await task;
  } else if (type === "revocation") {
    await db.from("bot_settings").update({ enabled: false, sub_id: null }).eq("sub_id", j.subscription?.id);
    const c = j.subscription?.condition || {};
    const rid = c.broadcaster_user_id || c.to_broadcaster_user_id;
    if (ALERT_TYPES.has(String(j.subscription?.type)) && rid) await db.from("alert_settings").update({ enabled: false }).eq("twitch_id", rid);
  }
  return new Response("ok", { status: 200 });
}

function authUrl(scope: string) {
  return "https://id.twitch.tv/oauth2/authorize?client_id=" + encodeURIComponent(CID) +
    "&redirect_uri=" + encodeURIComponent(CALLBACK) + "&response_type=code&force_verify=true&scope=" + encodeURIComponent(scope);
}

// Twitch возвращает пользователя сюда после «Authorize». Разрешение уже записано у Twitch, токен не нужен.
function oauthReturn() {
  const to = Deno.env.get("PANEL_URL");
  if (to) return Response.redirect(to.replace(/#.*$/, "") + "#bot", 302);
  return new Response("Готово. Эту вкладку можно закрыть и вернуться в панель.", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

// ---- авторизация аккаунта-бота: получаем user access token для чата ----
function botAuthUrl() {
  return "https://id.twitch.tv/oauth2/authorize?client_id=" + encodeURIComponent(CID) +
    "&redirect_uri=" + encodeURIComponent(CALLBACK) +
    "&response_type=code&force_verify=true&state=botauth&scope=" +
    // user:bot обязателен для app access token: без него EventSub отвечает 403,
    // даже если бот уже модератор канала.
    encodeURIComponent("user:read:chat user:write:chat user:bot chat:read chat:edit");
}

async function botAuthReturn(req: Request) {
  const u = new URL(req.url);
  const code = u.searchParams.get("code");
  const err = u.searchParams.get("error_description") || u.searchParams.get("error");
  if (!code) {
    return new Response("Twitch не выдал код авторизации: " + (err || "нет code"), {
      status: 400, headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  const r = await fetch("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: CID, client_secret: CSEC, code,
      grant_type: "authorization_code", redirect_uri: CALLBACK,
    }),
  });
  const j = await r.json();
  if (!j.access_token) {
    return new Response("Не удалось обменять код: " + (j.message || r.status), {
      status: 502, headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  let who = "";
  try {
    const vr = await fetch("https://id.twitch.tv/oauth2/validate", {
      headers: { Authorization: "OAuth " + j.access_token },
    });
    const vj = await vr.json();
    if (vr.status === 200) who = "Аккаунт: " + vj.login + " (id " + vj.user_id + ")\n";
  } catch (_) { /* не критично */ }
  return new Response(
    "Готово. Добавьте эти секреты в Supabase (Project Settings → Edge Functions → Secrets):\n\n" +
    who +
    "BOT_ACCESS_TOKEN=" + j.access_token + "\n" +
    "BOT_REFRESH_TOKEN=" + (j.refresh_token || "") + "\n\n" +
    "Права токена: " + (Array.isArray(j.scope) ? j.scope.join(" ") : "неизвестно") + "\n\n" +
    "Теперь вернись в панель и выключи/включи бота заново.",
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
}

// Диагностика: открой ?botstatus=1 — увидишь, чей токен, совпадает ли BOT_USER_ID
// и какие подписки на чат реально есть у Twitch. Секреты не показываются.
async function botStatus() {
  const out: string[] = [];
  out.push("BOT_ACCESS_TOKEN: " + (BOT_TOKEN_ENV ? "задан" : "НЕ ЗАДАН"));
  out.push("BOT_REFRESH_TOKEN: " + (BOT_REFRESH_ENV ? "задан" : "НЕ ЗАДАН"));
  out.push("BOT_USER_ID (секрет): " + (BOT_ENV || "НЕ ЗАДАН"));
  out.push("EVENTSUB_SECRET: " + (HOOK_SECRET ? (HOOK_SECRET.length >= 10 ? "задан (" + HOOK_SECRET.length + " симв.)" : "!!! короче 10 символов — Twitch отклонит подписку") : "НЕ ЗАДАН"));
  out.push("Callback URL: " + CALLBACK);
  out.push("");

  let login = "", uid = "";
  try {
    const tok = await botToken();
    if (!tok) {
      out.push("Итог: без токена аккаунта-бота чат работать не будет.");
      return new Response(out.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }
    if (botRefreshErr) {
      out.push("!!! Не удалось обновить токен через BOT_REFRESH_TOKEN: " + botRefreshErr);
      out.push("    Значит refresh-токен отозван или устарел — получи пару токенов заново через ?bot=1.");
    }
    const vr = await fetch("https://id.twitch.tv/oauth2/validate", { headers: { Authorization: "OAuth " + tok } });
    const vj = await vr.json();
    if (vr.status !== 200) {
      out.push("!!! Токен недействителен: " + (vj?.message || vr.status));
      out.push("    Обнови BOT_ACCESS_TOKEN и BOT_REFRESH_TOKEN через ?bot=1 и сразу перезадай оба секрета.");
    } else {
      login = String(vj.login || "");
      uid = String(vj.user_id || "");
      const scopes = Array.isArray(vj.scopes) ? vj.scopes.join(" ") : "нет";
      out.push("Токен принадлежит аккаунту: " + login + " (id " + uid + ")");
      out.push("Права токена: " + scopes);
      if (!/user:read:chat/.test(scopes) || !/user:write:chat/.test(scopes) || !/user:bot/.test(scopes)) {
        const miss = ["user:read:chat", "user:write:chat", "user:bot"].filter((s) => !scopes.split(" ").includes(s));
        out.push("!!! В токене нет: " + miss.join(", ") + " — получи токен заново через ?bot=1.");
        out.push("    Для webhook-подписок EventSub нужны ВСЕ три scope, особенно user:bot.");
      }
    }
  } catch (e) {
    out.push("!!! Ошибка проверки токена: " + String(e));
  }

  const bid = await botId();
  out.push("ID бота, который использует функция: " + bid);
  if (uid && bid !== uid) {
    out.push("!!! НЕСОВПАДЕНИЕ: BOT_USER_ID=" + bid + ", а токен выдан аккаунту " + login + " (id " + uid + ").");
    out.push("    Исправь секрет BOT_USER_ID на " + uid + " — числовой ID при смене ника не меняется.");
  } else if (uid) {
    out.push("OK: BOT_USER_ID совпадает с владельцем токена.");
  }
  out.push("");

  try {
    // Twitch не разрешает одновременно type и user_id — берём по типу и фильтруем сами.
    const sr = await helix("/eventsub/subscriptions?type=channel.chat.message");
    if (sr.ok) {
      const sj = await sr.json();
      const all = sj?.data || [];
      const subs = all.filter((s: { condition?: { user_id?: string } }) => String(s?.condition?.user_id || "") === bid);
      out.push("Подписок на чат для этого бота: " + subs.length);
      for (const s of subs) {
        out.push("  broadcaster_user_id=" + s?.condition?.broadcaster_user_id + ", статус=" + s?.status);
      }
      if (!subs.length) out.push("  Подписок нет — выключи и снова включи бота в панели.");
    } else {
      out.push("!!! Не удалось получить подписки: HTTP " + sr.status + " " + (await sr.text()).slice(0, 200));
    }
  } catch (e) {
    out.push("!!! Ошибка запроса подписок: " + String(e));
  }
  out.push("");

  try {
    const { data } = await db.from("bot_settings").select("channel,enabled,sub_id").order("channel");
    out.push("Каналов бота в базе: " + (data?.length || 0));
    for (const s of data || []) {
      out.push("  " + s.channel + ": " + (s.enabled ? "ВКЛЮЧЁН" : "выключен") + ", sub_id=" + (s.sub_id || "НЕТ"));
    }
  } catch (e) {
    out.push("!!! Ошибка базы: " + String(e));
  }

  return new Response(out.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

async function dropSub(id: string | null, asBot = false) {
  if (!id) return;
  const url = "/eventsub/subscriptions?id=" + encodeURIComponent(id);
  await (asBot ? helixBot(url, { method: "DELETE" }) : helix(url, { method: "DELETE" }));
}

// ник канала берём у Twitch по ID аккаунта: в метаданных входа его может не быть
// deno-lint-ignore no-explicit-any
async function ownLogin(user: any) {
  const m = user.user_metadata || {};
  const ident = (user.identities || []).find((i: { provider?: string }) => i.provider === "twitch") || {};
  const d = ident.identity_data || {};
  const id = m.provider_id || m.sub || ident.id;
  if (id) {
    try {
      const r = await helix("/users?id=" + encodeURIComponent(String(id)));
      const l = (await r.json())?.data?.[0]?.login;
      if (l) return String(l).toLowerCase();
    } catch (_) { /* fallback ниже */ }
  }
  return String(
    d.preferred_username || d.user_name || d.nickname || d.name ||
    m.preferred_username || m.user_name || m.nickname || m.name || "",
  ).toLowerCase();
}

type TwitchTok = { id: string; login: string; clientId: string; scopes: string[] };

// Проверяем токен через Twitch validate: так не важно, каким Twitch-приложением он выдан.
// Возвращает владельца токена, client_id и выданные scopes.
async function tokenUser(token: string): Promise<TwitchTok | null> {
  const r = await fetch("https://id.twitch.tv/oauth2/validate", {
    headers: { Authorization: "OAuth " + token },
  });
  if (r.status !== 200) return null;
  const j = await r.json();
  if (!j?.user_id || !j?.login) return null;
  return {
    id: String(j.user_id),
    login: String(j.login).toLowerCase(),
    clientId: String(j.client_id || CID),
    scopes: Array.isArray(j.scopes) ? j.scopes : [],
  };
}

// каналы, где пользователь модератор. Возвращает true/false, либо "scope", если токену не хватает прав
async function isModerator(u: TwitchTok, token: string, channel: string): Promise<boolean | "scope" | "api"> {
  if (!u.scopes.includes("user:read:moderated_channels")) return "scope";
  let after = "";
  for (let i = 0; i < 10; i++) {
    const url = "https://api.twitch.tv/helix/moderation/channels?user_id=" + encodeURIComponent(u.id) +
      (after ? "&after=" + encodeURIComponent(after) : "");
    // Client-Id берём из самого токена: панель и бот могут использовать разные Twitch-приложения
    const r = await fetch(url, { headers: { "Client-Id": u.clientId, Authorization: "Bearer " + token } });
    if (r.status === 401 || r.status === 403) return "scope";
    if (r.status !== 200) return "api";
    const j = await r.json();
    // deno-lint-ignore no-explicit-any
    if ((j.data || []).some((c: any) => String(c.broadcaster_login).toLowerCase() === channel)) return true;
    after = j?.pagination?.cursor || "";
    if (!after) break;
  }
  return false;
}

// Все каналы, где пользователь модератор (для синхронизации списка в панели).
// Возвращает список логинов, либо "scope"/"api" при проблемах с токеном или Twitch.
async function moderatedLogins(u: TwitchTok, token: string): Promise<string[] | "scope" | "api"> {
  if (!u.scopes.includes("user:read:moderated_channels")) return "scope";
  const out: string[] = [];
  let after = "";
  for (let i = 0; i < 10; i++) {
    const r = await fetch(
      "https://api.twitch.tv/helix/moderation/channels?user_id=" + encodeURIComponent(u.id) +
        (after ? "&after=" + encodeURIComponent(after) : ""),
      { headers: { "Client-Id": u.clientId, Authorization: "Bearer " + token } },
    );
    if (r.status === 401 || r.status === 403) return "scope";
    if (r.status !== 200) return "api";
    const j = await r.json();
    for (const c of j?.data || []) {
      const l = String(c.broadcaster_login || "").toLowerCase();
      if (l) out.push(l);
    }
    after = j?.pagination?.cursor || "";
    if (!after) break;
  }
  return out;
}

// Права, которые уже записаны в нашей базе: владелец сцены канала или
// назначенный модератор. Тогда повторный вход в Twitch не нужен.
const cleanLogin = (v: unknown) => String(v ?? "").toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 25);

// Ник из метаданных входа и из identities может отличаться от текущего
// Twitch-логина (старые данные JWT, несколько привязанных аккаунтов).
// Поэтому для проверки прав пробуем все известные варианты.
// deno-lint-ignore no-explicit-any
function loginCandidates(user: any, known?: TwitchTok | null): string[] {
  const set = new Set<string>();
  const add = (v: unknown) => { const s = cleanLogin(v); if (s) set.add(s); };
  if (known) add(known.login);
  const m = user?.user_metadata || {};
  [m.preferred_username, m.user_name, m.nickname, m.username, m.login, m.name, m.full_name, m.display_name].forEach(add);
  for (const i of user?.identities || []) {
    if (i?.provider !== "twitch") continue;
    const d = i.identity_data || {};
    [d.preferred_username, d.user_name, d.nickname, d.username, d.login, d.name, d.full_name, d.display_name, d.slug].forEach(add);
  }
  return [...set];
}

async function managedInDb(userId: string, logins: string[], own: string, channel: string) {
  const sc = await db.from("scenes").select("id").eq("user_id", userId).eq("name", channel).limit(1);
  if (sc.data && sc.data.length) return true;
  const candidates = [...new Set([own, ...logins].map(cleanLogin).filter(Boolean))];
  if (!candidates.length) return false;
  // Ники в moderators могли сохранить с другим регистром или лишними символами,
  // поэтому сравниваем нормализованные значения, а не строки как есть.
  const md = await db.from("moderators").select("login").eq("channel", channel);
  if (md.error) {
    console.error("moderators lookup", md.error);
    return false;
  }
  return (md.data || []).some((row) => candidates.includes(cleanLogin(row.login)));
}

// проверка: канал свой, либо пользователь там модератор. Токен панели обязателен только
// для чужого канала, которого нет в нашей базе.
async function canManage(userId: string, own: string, logins: string[], channel: string, token: string, known?: TwitchTok | null) {
  if (own && channel === own) return { ok: true };
  if (await managedInDb(userId, logins, own, channel)) return { ok: true };
  if (!token) return { ok: false, code: "need_twitch", error: "Чтобы добавить чужой канал, подтвердите доступ к Twitch." };
  const u = known || await tokenUser(token);
  if (!u) {
    return {
      ok: false, code: "need_twitch",
      error: "Twitch-токен просрочен или недействителен. Переподключите Twitch и попробуйте снова.",
    };
  }
  // токен может принадлежать бродкастеру канала — тогда модерка не нужна
  if (u.login === channel) return { ok: true };
  if (own && u.login !== own) console.warn("twitch token account differs from panel", { own, login: u.login });
  const mod = await isModerator(u, token, channel);
  if (mod === "scope") {
    return { ok: false, code: "need_scope", error: "Нужно разрешение Twitch «user:read:moderated_channels», чтобы проверить ваши права модератора." };
  }
  if (mod !== true) return { ok: false, code: "no_rights", error: "Вы не бродкастер и не модератор канала " + channel + ". Добавить бота может только владелец канала или его модератор." };
  return { ok: true };
}

// Доступ к чат-боту выдаётся не модерацией Twitch, а галочкой «Чат-бот»
// в настройках команды на сайте (таблица moderators, permissions.bot).
async function botGranted(own: string, logins: string[], channel: string) {
  if (!channel || channel === own) return true;
  const cands = [...new Set([own, ...logins].map(cleanLogin).filter(Boolean))];
  if (cands.includes(channel)) return true; // сам бродкастер канала
  const md = await db.from("moderators").select("login,permissions").eq("channel", channel);
  if (md.error) {
    console.error("moderators bot perm", md.error);
    return false;
  }
  const row = (md.data || []).find((r: { login?: string; permissions?: Record<string, unknown> }) =>
    cands.includes(cleanLogin(r.login))
  );
  return !!(row && row.permissions && row.permissions.bot === true);
}

async function manageAlerts(action: string, owner: string, own: string, logins: string[], channel: string, token: string, known: TwitchTok | null) {
  const { data: cur } = await db.from("alert_settings").select("sub_ids").eq("owner", owner).eq("channel", channel).maybeSingle();
  const old = (cur?.sub_ids || {}) as Record<string, string>;
  if (action === "alerts_disable") {
    for (const id of Object.values(old)) await dropSub(id);
    await db.from("alert_settings").upsert({ owner, channel, enabled: false, sub_ids: {} }, { onConflict: "owner,channel" });
    return json({ ok: true });
  }
  const rights = await canManage(owner, own, logins, channel, token, known);
  if (!rights.ok) return json(rights, 403);
  const ur = await helix("/users?login=" + encodeURIComponent(channel));
  const tid = (await ur.json())?.data?.[0]?.id;
  if (!tid) return json({ ok: false, error: "Канал не найден на Twitch" }, 404);
  const ids: Record<string, string> = {};
  for (const s of ALERT_SUBS) {
    const sr = await helix("/eventsub/subscriptions", {
      method: "POST",
      body: JSON.stringify({
        type: s.type, version: s.version, condition: s.cond(tid),
        transport: { method: "webhook", callback: CALLBACK, secret: HOOK_SECRET },
      }),
    });
    if (sr.status === 202) {
      ids[s.type] = (await sr.json())?.data?.[0]?.id;
    } else if (sr.status === 409) {
      const lj = await (await helix("/eventsub/subscriptions?type=" + s.type)).json();
      // deno-lint-ignore no-explicit-any
      const f = lj?.data?.find((x: any) => (x.condition?.broadcaster_user_id || x.condition?.to_broadcaster_user_id) === tid);
      if (f) ids[s.type] = f.id;
    } else if (sr.status === 401 || sr.status === 403) {
      const detail = await sr.text();
      console.error("alert eventsub", s.type, sr.status, detail);
      for (const id of Object.values(ids)) await dropSub(id);
      return json({
        ok: false, code: "need_perm", auth_url: authUrl(ALERT_SCOPES), detail,
        error: "Нужно разрешение стримера: подтвердите доступ на Twitch и повторите.",
      });
    } else {
      console.error("alert eventsub", s.type, sr.status, await sr.text());
      for (const id of Object.values(ids)) await dropSub(id);
      return json({ ok: false, error: "Twitch не дал подключить события. Повторите позже." }, 502);
    }
  }
  // Все новые подписки созданы успешно — теперь удаляем старые
  for (const id of Object.values(old)) await dropSub(id);
  await db.from("alert_settings").upsert({ owner, channel, enabled: true, twitch_id: tid, sub_ids: ids }, { onConflict: "owner,channel" });
  return json({ ok: true });
}

async function manage(req: Request) {
  const auth = req.headers.get("authorization") || "";
  const uc = createClient(SB_URL, ANON, { global: { headers: { Authorization: auth } } });
  const { data: { user } } = await uc.auth.getUser();
  if (!user) return json({ ok: false, error: "Нужно войти в аккаунт" }, 401);

  let body: { action?: string; channel?: string; twitch_token?: string };
  try { body = await req.json(); } catch { return json({ ok: false, error: "Неверный запрос" }, 400); }
  const token = String(body.twitch_token || "");
  // Если панель прислала Twitch-токен, его владелец и есть текущий Twitch-аккаунт.
  // Это надёжнее метаданных входа (аккаунт мог быть создан по email или привязан позже).
  const tokenUserInfo = token ? await tokenUser(token) : null;
  const logins = loginCandidates(user, tokenUserInfo);
  const own = (tokenUserInfo && tokenUserInfo.login) || await ownLogin(user) || logins[0] || "";

  if (body.action === "whoami") {
    return own ? json({ ok: true, channel: own }) : json({ ok: false, error: "Не удалось определить ваш канал Twitch" }, 404);
  }
  if (body.action === "list") {
    const { data, error } = await db.from("bot_settings")
      .select("channel,enabled,twitch_id").eq("owner", user.id).order("channel");
    if (error) return json({ ok: false, error: "Не удалось загрузить каналы" }, 500);
    return json({ ok: true, own, channels: data || [] });
  }

  if (body.action === "moderated") {
    if (!token) {
      return json({
        ok: false, code: "need_twitch",
        error: "Нужно заново войти через Twitch, чтобы прочитать список каналов с модераторскими правами.",
      });
    }
    if (!tokenUserInfo) {
      return json({ ok: false, code: "need_twitch", error: "Twitch-токен просрочен. Переподключите Twitch." });
    }
    const mods = await moderatedLogins(tokenUserInfo, token);
    if (mods === "scope") {
      return json({
        ok: false, code: "need_scope",
        error: "Нужно разрешение Twitch «user:read:moderated_channels», чтобы получить каналы, где вы модератор.",
      });
    }
    if (mods === "api") {
      return json({ ok: false, code: "twitch_api", error: "Twitch не отдал список каналов. Попробуйте обновить позже." });
    }
    return json({ ok: true, own, moderated: mods });
  }

  if (body.action === "alerts_list") {
    const { data, error } = await db.from("alert_settings").select("channel,enabled").eq("owner", user.id);
    if (error) return json({ ok: false, error: "Не удалось загрузить каналы" }, 500);
    return json({ ok: true, channels: data || [] });
  }
  const channel = String(body.channel || "").toLowerCase();
  if (!/^[a-z0-9_]{1,25}$/.test(channel)) return json({ ok: false, error: "Неверный ник канала" }, 400);
  if (body.action === "alerts_disable" || body.action === "alerts_enable") return await manageAlerts(body.action, user.id, own, logins, channel, token, tokenUserInfo);
  if (body.action === "remove" && channel === own) {
    return json({ ok: false, error: "Свой канал убрать нельзя, его можно только выключить" }, 403);
  }
  if (!["enable", "disable", "remove"].includes(String(body.action))) {
    return json({ ok: false, error: "Неизвестное действие" }, 400);
  }

  const { data: cur } = await db.from("bot_settings").select("sub_id,enabled").eq("owner", user.id).eq("channel", channel).maybeSingle();

  if (body.action === "disable" || body.action === "remove") {
    if (!cur) return json({ ok: false, error: "Бот не подключён к этому каналу" }, 404);
    await dropSub(cur.sub_id ?? null);
    if (body.action === "remove") {
      const { error } = await db.from("bot_settings").delete().eq("owner", user.id).eq("channel", channel);
      if (error) return json({ ok: false, error: "Не удалось убрать канал" }, 500);
    } else {
      await db.from("bot_settings").upsert({ owner: user.id, channel, enabled: false, sub_id: null }, { onConflict: "owner,channel" });
    }
    chanCache.delete(channel);
    return json({ ok: true });
  }

  // enable
  const rights = await canManage(user.id, own, logins, channel, token, tokenUserInfo);
  if (!rights.ok) return json(rights, 403);
  if (!(await botGranted(own, logins, channel))) {
    return json({
      ok: false, code: "bot_forbidden",
      error: "Стример не выдал вам доступ к чат-боту на этом канале. Попросите включить галочку «Чат-бот» в настройках команды.",
    }, 403);
  }

  // один активный бот на канал: не перетираем настройки другого аккаунта
  const { data: other } = await db.from("bot_settings")
    .select("owner").eq("channel", channel).eq("enabled", true).neq("owner", user.id).limit(1);
  if (other && other.length) {
    return json({ ok: false, code: "taken", error: "Бот уже подключён к каналу " + channel + " с другого аккаунта. Сначала выключите его там." }, 409);
  }

  const ur = await helix("/users?login=" + encodeURIComponent(channel));
  const uj = await ur.json();
  const tid = uj?.data?.[0]?.id;
  if (!tid) return json({ ok: false, error: "Канал не найден на Twitch" }, 404);

  const bid = await botId();
  // Для webhook-подписок Twitch требует ИМЕННО app access token (user token даёт
  // 400 "auth must use app access token"). Scope user:read:chat/user:bot выдаёт
  // приложению аккаунт бота через ?bot=1.
  const chatPayload = {
    type: "channel.chat.message", version: "1",
    condition: { broadcaster_user_id: tid, user_id: bid },
    transport: { method: "webhook", callback: CALLBACK, secret: HOOK_SECRET },
  };
  const createChat = () => helix("/eventsub/subscriptions", { method: "POST", body: JSON.stringify(chatPayload) });
  const findChat = async () => {
    const lr = await helix("/eventsub/subscriptions?type=channel.chat.message");
    if (!lr.ok) return null;
    const lj = await lr.json();
    return (lj?.data || []).filter((s: { condition?: { broadcaster_user_id?: string; user_id?: string } }) =>
      s.condition?.broadcaster_user_id === tid && String(s.condition?.user_id || "") === bid
    ) as { id: string; status?: string }[];
  };

  let subId: string | null = null;
  let sr: Response | null = null;
  // Сначала переиспользуем активную подписку, а отозванные/битые удаляем:
  // иначе Twitch отвечает 409 и бот остаётся без событий.
  try {
    const same = await findChat();
    if (same) {
      const en = same.find((s) => s.status === "enabled");
      if (en) subId = en.id;
      else for (const s of same) await dropSub(s.id);
    }
  } catch (e) {
    console.error("eventsub prelist", e);
  }

  if (!subId) {
    sr = await createChat();
    if (sr.status === 409) {
      try {
        const same = await findChat();
        if (same) for (const s of same) await dropSub(s.id);
      } catch (_) { /* ниже покажем понятную ошибку */ }
      sr = await createChat();
    }
  }

  if (subId) {
    // Активная подписка уже есть — создавать новую не нужно.
  } else if (sr && sr.status === 202) {
    subId = (await sr.json())?.data?.[0]?.id ?? null;
    if (!subId) {
      return json({
        ok: false, code: "eventsub_error", status: 202, detail: "Twitch не вернул id подписки.",
        error: "Twitch создал подписку, но не вернул её ID. Включи бота ещё раз.",
      }, 502);
    }
  } else if (sr && sr.status === 409) {
    return json({
      ok: false, code: "eventsub_409", status: 409,
      detail: "Twitch сообщил, что подписка уже есть, но активной среди них нет.",
      error: "Twitch не даёт создать подписку: остались старые отозванные подписки. Попробуй ещё раз через минуту.",
    }, 502);
  } else if (sr && (sr.status === 401 || sr.status === 403)) {
    const detail = await sr.text();
    console.error("eventsub create", sr.status, detail, "bot_id=" + bid, "broadcaster=" + tid);
    const bt = await botToken();
    if (!bt) {
      return json({
        ok: false, code: "need_bot_token",
        auth_url: CALLBACK + "?bot=1", detail,
        error: "Не задан токен аккаунта-бота (BOT_ACCESS_TOKEN). Получи его через ?bot=1.",
      });
    }
    // Для app access token Twitch требует у аккаунта бота scope user:bot.
    // Без него будет 403 даже если бот уже модератор канала.
    let scopes: string[] = [];
    try {
      const vr = await fetch("https://id.twitch.tv/oauth2/validate", { headers: { Authorization: "OAuth " + bt } });
      if (vr.ok) scopes = (await vr.json()).scopes || [];
    } catch (_) { /* проверим по общей ошибке ниже */ }
    const missing = ["user:read:chat", "user:write:chat", "user:bot"].filter((s) => !scopes.includes(s));
    if (missing.length) {
      return json({
        ok: false, code: "need_bot_scope", missing,
        auth_url: CALLBACK + "?bot=1", detail,
        error: "Токену бота не хватает scope: " + missing.join(", ") + ". Это не про модерацию — для webhook EventSub обязателен user:bot. Переавторизуй бота через ?bot=1 и замени BOT_ACCESS_TOKEN и BOT_REFRESH_TOKEN.",
      });
    }
    return json({
      ok: false, code: "need_perm",
      auth_url: authUrl("channel:bot"), detail,
      error: "Twitch отклонил подписку: " + detail.slice(0, 300),
    });
  } else if (sr) {
    const detail = await sr.text();
    console.error("eventsub create", sr.status, detail, "bot_id=" + bid, "broadcaster=" + tid);
    return json({
      ok: false, code: "eventsub_error", status: sr.status, detail,
      error: "Twitch ответил " + sr.status + ": " + detail.slice(0, 400),
    }, 502);
  }
  // Удаляем старую подписку, только если это не та, которую только что оставили активной.
  if (cur?.sub_id && cur.sub_id !== subId) await dropSub(cur.sub_id);
  await db.from("bot_settings").upsert({ owner: user.id, channel, enabled: true, twitch_id: tid, sub_id: subId }, { onConflict: "owner,channel" });
  chanCache.delete(channel);
  return json({ ok: true });
}

// Настройки TTS для оверлея по ключу. Оверлей слушает чат напрямую по IRC,
// поэтому ему нужны только канал, голос, права и кулдаун. Секретных данных
// здесь нет, а доступ закрыт секретным ключом оверлея.
async function ttsConfig(key: string) {
  const k = String(key || "").trim();
  if (!/^[0-9a-f-]{20,40}$/i.test(k)) return json({ ok: false, error: "bad key" }, 400);
  const { data: sc, error } = await db.from("scenes").select("name,user_id").eq("overlay_key", k).maybeSingle();
  if (error) {
    console.error("tts config scenes", error);
    return json({ ok: false, error: "db" }, 500);
  }
  if (!sc?.name) return json({ ok: false, error: "not found" }, 404);
  const [bs, bm] = await Promise.all([
    db.from("bot_settings").select("enabled").eq("owner", sc.user_id).eq("channel", sc.name).maybeSingle(),
    db.from("bot_modules").select("tts").eq("owner", sc.user_id).eq("channel", sc.name).maybeSingle(),
  ]);
  return json({
    ok: true,
    channel: sc.name,
    enabled: !!(bs.data && bs.data.enabled),
    tts: bm.data?.tts || {},
  });
}

// Прогрев: пинг должен не просто поднять инстанс, а сразу подготовить всё,
// что нужно первому сообщению в чат, — токены Twitch и настройки каналов.
// Иначе после простоя первое сообщение ждёт токен и базу и отвечает медленно.
async function warm() {
  try {
    await Promise.allSettled([appToken(), botToken()]);
    const { data: rows } = await db.from("bot_settings").select("channel").eq("enabled", true).limit(50);
    await Promise.allSettled(
      (rows || []).map((r) => chanData(String(r.channel || "").toLowerCase(), true)),
    );
  } catch (e) {
    console.error("warm", e);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  // Бесплатный UptimeRobot умеет только HEAD и без своих заголовков, поэтому
  // отвечаем 200 на HEAD: иначе монитор видел 405 и показывал «Down».
  if (req.method === "HEAD") return new Response(null, { status: 200, headers: cors });
  if (req.method === "GET") {
    const u = new URL(req.url);
    // Лёгкий пинг для внешнего монитора/UptimeRobot и pg_cron: держит тёплый
    // инстанс функции, чтобы первый ответ в чат не ждал холодного старта.
    if (u.searchParams.get("ping") === "1") {
      // Прогрев идёт в фоне: монитор получает 200 сразу и не считает функцию медленной.
      // deno-lint-ignore no-explicit-any
      const rt = (globalThis as any).EdgeRuntime;
      const job = warm();
      if (rt && rt.waitUntil) rt.waitUntil(job); else await job;
      return json({ ok: true, ts: Date.now() });
    }
    if (u.searchParams.get("tts")) return await ttsConfig(u.searchParams.get("tts") || "");
    if (u.searchParams.get("botstatus") === "1") return await botStatus();
    if (u.searchParams.get("bot") === "1") return Response.redirect(botAuthUrl(), 302);
    if (u.searchParams.get("state") === "botauth") return await botAuthReturn(req);
    return oauthReturn();
  }
  if (req.method !== "POST") return new Response("method not allowed", { status: 405 });
  try {
    if (req.headers.get("twitch-eventsub-message-type")) return await webhook(req);
    return await manage(req);
  } catch (e) {
    console.error(e);
    return json({ ok: false, error: "Ошибка сервера" }, 500);
  }
});
