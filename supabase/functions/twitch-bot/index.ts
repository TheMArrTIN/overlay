// Деплой: supabase functions deploy twitch-bot --no-verify-jwt
// Секреты: TWITCH_CLIENT_ID, TWITCH_CLIENT_SECRET, BOT_USER_ID, EVENTSUB_SECRET, PANEL_URL
// Чужие каналы: вход через Twitch должен запрашивать scope user:read:moderated_channels
// (см. login.html). Токен панели приходит в body.twitch_token; по нему определяем,
// кто именно вошёл (бродкастер/модератор), и проверяем права на канал.
import { createClient } from "npm:@supabase/supabase-js@2";

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const CID = Deno.env.get("TWITCH_CLIENT_ID")!;
const CSEC = Deno.env.get("TWITCH_CLIENT_SECRET")!;
const BOT_ID = Deno.env.get("BOT_USER_ID")!;
const HOOK_SECRET = Deno.env.get("EVENTSUB_SECRET")!;
const CALLBACK = `${SB_URL}/functions/v1/twitch-bot`;
const db = createClient(SB_URL, SERVICE);
const enc = new TextEncoder();

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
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
  const body: Record<string, string> = { broadcaster_id: broadcasterId, sender_id: BOT_ID, message };
  if (replyTo) body.reply_parent_message_id = replyTo;
  const r = await helix("/chat/messages", { method: "POST", body: JSON.stringify(body) });
  if (!r.ok && replyTo) {
    console.error("chat reply", r.status, await r.text());
    const plain: Record<string, string> = { broadcaster_id: broadcasterId, sender_id: BOT_ID, message };
    return helix("/chat/messages", { method: "POST", body: JSON.stringify(plain) });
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

async function pushAlert(key: string, payload: unknown) {
  const r = await fetch(`${SB_URL}/realtime/v1/api/broadcast`, {
    method: "POST",
    headers: { apikey: SERVICE, Authorization: "Bearer " + SERVICE, "Content-Type": "application/json" },
    body: JSON.stringify({ messages: [{ topic: "ov:" + key, event: "alert", payload, private: true }] }),
  });
  if (!r.ok) console.error("alert push", r.status, await r.text());
}

// deno-lint-ignore no-explicit-any
async function onAlert(type: string, ev: any) {
  const tid = String(ev.broadcaster_user_id || ev.to_broadcaster_user_id || "");
  const p = alertPayload(type, ev);
  if (!tid || !p) return;
  const { data: st } = await db.from("alert_settings").select("owner,channel").eq("twitch_id", tid).eq("enabled", true);
  for (const s of st || []) {
    const { data: sc } = await db.from("scenes").select("overlay_key").eq("user_id", s.owner).eq("name", s.channel).maybeSingle();
    if (sc?.overlay_key) await pushAlert(sc.overlay_key, p);
  }
}

// deno-lint-ignore no-explicit-any
async function onMessage(ev: any) {
  if (ev.chatter_user_id === BOT_ID) return;
  const text = String(ev.message?.text || "").trim();
  if (!text.startsWith("!")) return;
  const name = text.slice(1).split(/\s+/)[0].toLowerCase();
  const channel = String(ev.broadcaster_user_login || "").toLowerCase();
  if (!name || !channel) return;

  // всё параллельно: настройки, команда и токен Twitch
  const [stR, cmdR] = await Promise.all([
    db.from("bot_settings").select("owner").eq("channel", channel).eq("enabled", true).limit(1).maybeSingle(),
    db.from("bot_commands").select("*").eq("channel", channel).eq("name", name).eq("enabled", true),
    appToken().catch(() => ""),
  ]);
  const st = stR.data;
  if (!st) return;
  // deno-lint-ignore no-explicit-any
  const cmd = (cmdR.data || []).find((c: any) => c.owner === st.owner);
  if (!cmd) return;

  // deno-lint-ignore no-explicit-any
  const rank = Math.max(0, ...(ev.badges || []).map((b: any) => BADGE[b.set_id] ?? 0));
  if (rank < (RANK[cmd.permission] ?? 0)) return;

  const now = Date.now();
  const prev = lastUsed.get(cmd.id) ?? (cmd.last_used ? Date.parse(cmd.last_used) : 0);
  if (now - prev < cmd.cooldown * 1000) return;
  lastUsed.set(cmd.id, now);

  const msg = String(cmd.response).replaceAll("{user}", ev.chatter_user_name || ev.chatter_user_login).slice(0, 500);
  await helix("/chat/messages", {
    method: "POST",
    body: JSON.stringify({ broadcaster_id: ev.broadcaster_user_id, sender_id: BOT_ID, message: msg }),
  });
  // кулдаун в базе обновляем уже после ответа
  await db.from("bot_commands").update({ last_used: new Date(now).toISOString() }).eq("id", cmd.id);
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

async function dropSub(id: string | null) {
  if (id) await helix("/eventsub/subscriptions?id=" + encodeURIComponent(id), { method: "DELETE" });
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

// Права, которые уже записаны в нашей базе: владелец сцены канала или
// назначенный модератор. Тогда повторный вход в Twitch не нужен.
async function managedInDb(userId: string, own: string, channel: string) {
  const sc = await db.from("scenes").select("id").eq("user_id", userId).eq("name", channel).limit(1);
  if (sc.data && sc.data.length) return true;
  if (!own) return false;
  const md = await db.from("moderators").select("id").eq("channel", channel).eq("login", own).limit(1);
  return !!(md.data && md.data.length);
}

// проверка: канал свой, либо пользователь там модератор. Токен панели обязателен только
// для чужого канала, которого нет в нашей базе.
async function canManage(userId: string, own: string, channel: string, token: string, known?: TwitchTok | null) {
  if (own && channel === own) return { ok: true };
  if (await managedInDb(userId, own, channel)) return { ok: true };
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

async function manageAlerts(action: string, owner: string, own: string, channel: string, token: string, known: TwitchTok | null) {
  const { data: cur } = await db.from("alert_settings").select("sub_ids").eq("owner", owner).eq("channel", channel).maybeSingle();
  const old = (cur?.sub_ids || {}) as Record<string, string>;
  if (action === "alerts_disable") {
    for (const id of Object.values(old)) await dropSub(id);
    await db.from("alert_settings").upsert({ owner, channel, enabled: false, sub_ids: {} }, { onConflict: "owner,channel" });
    return json({ ok: true });
  }
  const rights = await canManage(owner, own, channel, token, known);
  if (!rights.ok) return json(rights, 403);
  const ur = await helix("/users?login=" + encodeURIComponent(channel));
  const tid = (await ur.json())?.data?.[0]?.id;
  if (!tid) return json({ ok: false, error: "Канал не найден на Twitch" }, 404);
  for (const id of Object.values(old)) await dropSub(id);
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
  const own = (tokenUserInfo && tokenUserInfo.login) || await ownLogin(user);

  if (body.action === "whoami") {
    return own ? json({ ok: true, channel: own }) : json({ ok: false, error: "Не удалось определить ваш канал Twitch" }, 404);
  }
  if (body.action === "list") {
    const { data, error } = await db.from("bot_settings")
      .select("channel,enabled,twitch_id").eq("owner", user.id).order("channel");
    if (error) return json({ ok: false, error: "Не удалось загрузить каналы" }, 500);
    return json({ ok: true, own, channels: data || [] });
  }

  if (body.action === "alerts_list") {
    const { data, error } = await db.from("alert_settings").select("channel,enabled").eq("owner", user.id);
    if (error) return json({ ok: false, error: "Не удалось загрузить каналы" }, 500);
    return json({ ok: true, channels: data || [] });
  }
  const channel = String(body.channel || "").toLowerCase();
  if (!/^[a-z0-9_]{1,25}$/.test(channel)) return json({ ok: false, error: "Неверный ник канала" }, 400);
  if (body.action === "alerts_disable" || body.action === "alerts_enable") return await manageAlerts(body.action, user.id, own, channel, token, tokenUserInfo);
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
    return json({ ok: true });
  }

  // enable
  const rights = await canManage(user.id, own, channel, token, tokenUserInfo);
  if (!rights.ok) return json(rights, 403);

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

  await dropSub(cur?.sub_id ?? null);
  const sr = await helix("/eventsub/subscriptions", {
    method: "POST",
    body: JSON.stringify({
      type: "channel.chat.message", version: "1",
      condition: { broadcaster_user_id: tid, user_id: BOT_ID },
      transport: { method: "webhook", callback: CALLBACK, secret: HOOK_SECRET },
    }),
  });
  let subId: string | null = null;
  if (sr.status === 202) {
    subId = (await sr.json())?.data?.[0]?.id ?? null;
  } else if (sr.status === 409) {
    const lr = await helix("/eventsub/subscriptions?type=channel.chat.message&user_id=" + BOT_ID);
    const lj = await lr.json();
    subId = lj?.data?.find((s: { condition: { broadcaster_user_id: string }; id: string }) => s.condition?.broadcaster_user_id === tid)?.id ?? null;
  } else if (sr.status === 401 || sr.status === 403) {
    // у бота нет прав на канале: нужна авторизация стримера (channel:bot) или модерка
    const detail = await sr.text();
    console.error("eventsub create", sr.status, detail, "bot_id=" + BOT_ID, "broadcaster=" + tid);
    return json({
      ok: false, code: "need_perm", auth_url: authUrl("channel:bot"), detail,
      error: "Боту нужны права на вашем канале: выдайте их кнопкой или добавьте бота в модераторы (/mod ник_бота).",
    });
  } else {
    return json({ ok: false, error: "Twitch не дал подключить бота. Повторите позже." }, 502);
  }
  await db.from("bot_settings").upsert({ owner: user.id, channel, enabled: true, twitch_id: tid, sub_id: subId }, { onConflict: "owner,channel" });
  return json({ ok: true });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method === "GET") return oauthReturn();
  if (req.method !== "POST") return new Response("method not allowed", { status: 405 });
  try {
    if (req.headers.get("twitch-eventsub-message-type")) return await webhook(req);
    return await manage(req);
  } catch (e) {
    console.error(e);
    return json({ ok: false, error: "Ошибка сервера" }, 500);
  }
});
