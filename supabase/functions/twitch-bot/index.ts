// Деплой: supabase functions deploy twitch-bot --no-verify-jwt
// Секреты: TWITCH_CLIENT_ID, TWITCH_CLIENT_SECRET, BOT_USER_ID, EVENTSUB_SECRET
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
async function appToken() {
  if (tok.v && Date.now() < tok.exp) return tok.v;
  const r = await fetch("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    body: new URLSearchParams({ client_id: CID, client_secret: CSEC, grant_type: "client_credentials" }),
  });
  const j = await r.json();
  if (!j.access_token) throw new Error("twitch token");
  tok = { v: j.access_token, exp: Date.now() + (j.expires_in - 300) * 1000 };
  return tok.v;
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

// deno-lint-ignore no-explicit-any
async function onMessage(ev: any) {
  if (ev.chatter_user_id === BOT_ID) return;
  const text = String(ev.message?.text || "").trim();
  if (!text.startsWith("!")) return;
  const name = text.slice(1).split(/\s+/)[0].toLowerCase();
  const channel = String(ev.broadcaster_user_login || "").toLowerCase();
  if (!name || !channel) return;

  const { data: st } = await db.from("bot_settings").select("owner").eq("channel", channel).eq("enabled", true).limit(1).maybeSingle();
  if (!st) return;
  const { data: cmd } = await db.from("bot_commands").select("*")
    .eq("owner", st.owner).eq("channel", channel).eq("name", name).eq("enabled", true).maybeSingle();
  if (!cmd) return;

  // deno-lint-ignore no-explicit-any
  const rank = Math.max(0, ...(ev.badges || []).map((b: any) => BADGE[b.set_id] ?? 0));
  if (rank < (RANK[cmd.permission] ?? 0)) return;

  // атомарный кулдаун: обновится только если он уже прошёл
  const cutoff = new Date(Date.now() - cmd.cooldown * 1000).toISOString();
  const { data: upd } = await db.from("bot_commands").update({ last_used: new Date().toISOString() })
    .eq("id", cmd.id).or(`last_used.is.null,last_used.lt.${cutoff}`).select("id");
  if (!upd || !upd.length) return;

  const msg = String(cmd.response).replaceAll("{user}", ev.chatter_user_name || ev.chatter_user_login).slice(0, 500);
  await helix("/chat/messages", {
    method: "POST",
    body: JSON.stringify({ broadcaster_id: ev.broadcaster_user_id, sender_id: BOT_ID, message: msg }),
  });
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
    try { await onMessage(j.event); } catch (e) { console.error("onMessage", e); }
  } else if (type === "revocation") {
    await db.from("bot_settings").update({ enabled: false, sub_id: null }).eq("sub_id", j.subscription?.id);
  }
  return new Response("ok", { status: 200 });
}

async function dropSub(id: string | null) {
  if (id) await helix("/eventsub/subscriptions?id=" + encodeURIComponent(id), { method: "DELETE" });
}

async function manage(req: Request) {
  const auth = req.headers.get("authorization") || "";
  const uc = createClient(SB_URL, ANON, { global: { headers: { Authorization: auth } } });
  const { data: { user } } = await uc.auth.getUser();
  if (!user) return json({ ok: false, error: "Нужно войти в аккаунт" }, 401);

  let body: { action?: string; channel?: string };
  try { body = await req.json(); } catch { return json({ ok: false, error: "Неверный запрос" }, 400); }
  const m = user.user_metadata || {};
  const own = String(m.preferred_username || m.user_name || "").toLowerCase();
  const channel = String(body.channel || "").toLowerCase();
  // v1: бот включается только на собственном канале пользователя
  if (!own || channel !== own) return json({ ok: false, error: "Бота можно включить только на своём канале" }, 403);

  const { data: cur } = await db.from("bot_settings").select("sub_id").eq("owner", user.id).eq("channel", channel).maybeSingle();

  if (body.action === "disable") {
    await dropSub(cur?.sub_id ?? null);
    await db.from("bot_settings").upsert({ owner: user.id, channel, enabled: false, sub_id: null }, { onConflict: "owner,channel" });
    return json({ ok: true });
  }
  if (body.action !== "enable") return json({ ok: false, error: "Неизвестное действие" }, 400);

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
  } else {
    return json({ ok: false, error: "Twitch не дал подключить бота. Добавьте бота в модераторы канала (/mod ник_бота) и повторите." }, 502);
  }
  await db.from("bot_settings").upsert({ owner: user.id, channel, enabled: true, twitch_id: tid, sub_id: subId }, { onConflict: "owner,channel" });
  return json({ ok: true });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return new Response("method not allowed", { status: 405 });
  try {
    if (req.headers.get("twitch-eventsub-message-type")) return await webhook(req);
    return await manage(req);
  } catch (e) {
    console.error(e);
    return json({ ok: false, error: "Ошибка сервера" }, 500);
  }
});
