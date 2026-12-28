// AI Scheduling Assistant: site API routes.
// Contract (backend-contract.md): free scheduling never leaves the browser;
// the only metered cloud job is POST /api/rewrite for signed-in buyers.
import { handleShipsiteAuth } from "../lib/shipsite-auth.mjs";

const SESSION_COOKIE = "shipsite_session";
const REWRITE_ROUTE = "/api/rewrite";
const REWRITE_MAX_CHARS = 16000;
// Per-account caps per plan (backend contract): monthly cloud rewrites.
const PLAN_CAPS = { plus: 40, studio: 120 };
// 14-Day Pass: 12 rewrites inside a 14-day window from activation.
const PASS_CAP = { count: 12, days: 14 };
const HOURLY_LIMIT = 30;
const BLOCKED_EVENTS = new Set(["purchase", "refund", "paid_task", "checkout_started", "checkout_completed"]);

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers } });
}

function cookieValue(request, name) {
  const header = request.headers.get("Cookie") ?? "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return "";
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function sessionFor(request, env) {
  const token = cookieValue(request, SESSION_COOKIE);
  if (!token || !env.DB) return null;
  const tokenHash = await sha256Hex(token);
  try {
    const row = await env.DB.prepare("SELECT id, user_sub, user_email, expires_at FROM shipsite_sessions WHERE token_hash=?").bind(tokenHash).first();
    if (!row?.user_sub) return null;
    if (row.expires_at && new Date(row.expires_at).getTime() < Date.now()) return null;
    return row;
  } catch {
    return null;
  }
}

async function activePlan(env, subject) {
  if (!subject || !env.DB) return { tier: "free" };
  try {
    const row = await env.DB.prepare("SELECT tier, current_period_end FROM shipsite_plans WHERE client_ref=? AND status='active' ORDER BY current_period_end DESC LIMIT 1").bind(subject).first();
    if (!row?.tier) return { tier: "free" };
    return { tier: row.tier, currentPeriodEnd: row.current_period_end ?? null };
  } catch {
    return { tier: "free" };
  }
}

function passWindowValid(plan, nowMs) {
  if (plan.tier !== "pass" || !plan.currentPeriodEnd) return false;
  return new Date(plan.currentPeriodEnd).getTime() > nowMs;
}

function monthWindowStart(now = new Date()) {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}-01`;
}

function planRewriteCap(plan, nowMs) {
  if (plan.tier === "pass") {
    if (!passWindowValid(plan, nowMs)) return 0;
    return PASS_CAP.count;
  }
  return PLAN_CAPS[plan.tier] ?? 0;
}

// Reserve one rewrite with a conditional UPDATE so parallel requests cannot
// both take the last credit. Returns true when a credit was reserved.
async function reserveRewrite(env, subject, plan, nowMs) {
  if (plan.tier === "pass") {
    const start = plan.activatedAt ?? new Date(nowMs).toISOString();
    const end = new Date(new Date(start).getTime() + PASS_CAP.days * 86400000).toISOString();
    const res = await env.DB.prepare(
      "UPDATE usage_allowances SET count=count+1 WHERE subject=? AND route=? AND window_start=? AND count<?"
    ).bind(subject, REWRITE_ROUTE, start, PASS_CAP.count).run();
    if (res.meta?.changes) return true;
    const row = await env.DB.prepare(
      "SELECT window_end FROM usage_allowances WHERE subject=? AND route=? AND window_start=?"
    ).bind(subject, REWRITE_ROUTE, start).first().catch(() => null);
    if (!row) {
      await env.DB.prepare("INSERT INTO usage_allowances (subject, route, window_start, window_end, count) VALUES (?,?,?,?,1)")
        .bind(subject, REWRITE_ROUTE, start, end).run();
      return true;
    }
    return false;
  }
  const windowStart = monthWindowStart();
  const windowEnd = monthWindowStart(new Date(Date.now() + 32 * 86400000));
  const cap = PLAN_CAPS[plan.tier] ?? 0;
  const res = await env.DB.prepare(
    "UPDATE usage_allowances SET count=count+1 WHERE subject=? AND route=? AND window_start=? AND count<?"
  ).bind(subject, REWRITE_ROUTE, windowStart, cap).run();
  if (res.meta?.changes) return true;
  const row = await env.DB.prepare("SELECT count FROM usage_allowances WHERE subject=? AND route=? AND window_start=?")
    .bind(subject, REWRITE_ROUTE, windowStart).first().catch(() => null);
  if (!row) {
    await env.DB.prepare("INSERT INTO usage_allowances (subject, route, window_start, window_end, count) VALUES (?,?,?,?,1)")
      .bind(subject, REWRITE_ROUTE, windowStart, windowEnd).run();
    return true;
  }
  return false;
}

async function releaseRewrite(env, subject, nowMs) {
  const windowStart = monthWindowStart();
  await env.DB.prepare("UPDATE usage_allowances SET count=count-1 WHERE subject=? AND route=? AND window_start=? AND count>0")
    .bind(subject, REWRITE_ROUTE, windowStart).run().catch(() => {});
}

async function rewriteRemaining(env, subject, plan, nowMs) {
  const cap = planRewriteCap(plan, nowMs);
  if (cap <= 0) return 0;
  const windowStart = plan.tier === "pass" ? plan.activatedAt ?? monthWindowStart() : monthWindowStart();
  try {
    const row = await env.DB.prepare("SELECT count FROM usage_allowances WHERE subject=? AND route=? AND window_start=?")
      .bind(subject, REWRITE_ROUTE, windowStart).first();
    return Math.max(0, cap - (row?.count ?? 0));
  } catch {
    return cap;
  }
}

async function callModel(env, text) {
  const base = String(env.LLM_BASE_URL || "https://generativelanguage.googleapis.com");
  const url = `${base}/v1beta/openai/chat/completions`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.LLM_API_KEY}` },
    body: JSON.stringify({
      model: env.LLM_MODEL || "gemini-flash-latest",
      max_tokens: 4096,
      messages: [
        { role: "system", content: "You rewrite the user's schedule notes into clearer, better-structured notes for a week planner. Keep every fact, time and priority. Reply with the rewritten notes only." },
        { role: "user", content: text },
      ],
    }),
  });
  if (!response.ok) {
    const error = new Error(`llm_status_${response.status}`);
    error.releaseable = response.status === 502;
    throw error;
  }
  const data = await response.json();
  const message = data?.choices?.[0]?.message?.content;
  if (typeof message !== "string" || !message.trim()) throw new Error("llm_empty_response");
  return message;
}

async function handleRewrite(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!env.LLM_API_KEY) return json({ error: "api_key_missing", detail: "LLM_API_KEY is not set" }, 503);
  const session = await sessionFor(request, env);
  if (!session) return json({ error: "auth_required" }, 401);
  const nowMs = Date.now();
  const plan = await activePlan(env, session.user_sub);
  const remaining = await rewriteRemaining(env, session.user_sub, plan, nowMs);
  if (remaining <= 0) return json({ error: "quota_exhausted", tier: plan.tier }, 403);
  // Hourly rate limit per account.
  const hourWindow = new Date(nowMs - (nowMs % 3600000)).toISOString().slice(0, 13);
  try {
    const rateRow = await env.DB.prepare("SELECT count FROM usage_allowances WHERE subject=? AND route=? AND window_start=?")
      .bind(session.user_sub, `${REWRITE_ROUTE}/hour`, hourWindow).first();
    if ((rateRow?.count ?? 0) >= HOURLY_LIMIT) return json({ error: "rate_limited", detail: "hourly" }, 429);
  } catch { /* first hit this hour */ }

  let text = "";
  try {
    const body = await request.json();
    text = typeof body?.text === "string" ? body.text : "";
  } catch {
    return json({ error: "invalid_body" }, 400);
  }
  if (!text.trim()) return json({ error: "empty_text" }, 400);
  if (text.length > REWRITE_MAX_CHARS) return json({ error: "text_too_long", limit: REWRITE_MAX_CHARS }, 413);

  // Rate-limit counter and monthly/passthrough reservation happen only after
  // validation so malformed requests never spend a credit.
  const reserved = await reserveRewrite(env, session.user_sub, plan, nowMs);
  if (!reserved) return json({ error: "quota_exhausted", tier: plan.tier }, 403);
  await env.DB.prepare(
    "INSERT INTO usage_allowances (subject, route, window_start, window_end, count) VALUES (?,?,?,?,'1') " +
    "ON CONFLICT(subject, route, window_start) DO UPDATE SET count=count+1"
  ).bind(session.user_sub, `${REWRITE_ROUTE}/hour`, hourWindow, new Date(nowMs + 3600000).toISOString()).run().catch(() => {});

  try {
    const textOut = await callModel(env, text);
    return json({ text: textOut });
  } catch (error) {
    if (error.releaseable) await releaseRewrite(env, session.user_sub, nowMs);
    return json({ error: "rewrite_failed", detail: String(error?.message ?? "unknown") }, 502);
  }
}

async function handleContact(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  let body;
  try { body = await request.json(); } catch { return json({ error: "invalid_body" }, 400); }
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!email || !message) return json({ error: "missing_fields" }, 400);
  const path = typeof body?.path === "string" ? body.path.slice(0, 200) : "/contact/";
  const payload = JSON.stringify({ email: email.slice(0, 200), message: message.slice(0, 5000) });
  // Rate limit: 5 distinct messages an hour per address. The key includes a digest of
  // the message, so a repeated test submission of different texts is not blocked.
  const digest = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload.toLowerCase())))].slice(0, 6).map((b) => b.toString(16).padStart(2, "0")).join("");
  const subject = `${email.toLowerCase()}:${digest}`;
  const hourWindow = new Date(Date.now() - (Date.now() % 3600000)).toISOString().slice(0, 13);
  try {
    const row = await env.DB.prepare("SELECT count FROM usage_allowances WHERE subject=? AND route=? AND window_start=?")
      .bind(subject, "/api/_site/contact", hourWindow).first();
    if ((row?.count ?? 0) >= 5) return json({ error: "rate_limited", stored: false }, 429);
    await env.DB.prepare("INSERT INTO usage_allowances (subject, route, window_start, window_end, count) VALUES (?,?,?,?,'1') " +
      "ON CONFLICT(subject, route, window_start) DO UPDATE SET count=count+1")
      .bind(subject, "/api/_site/contact", hourWindow, new Date(Date.now() + 3600000).toISOString()).run();
  } catch { /* allowance table is the rate limiter only */ }
  const id = `msg_${[...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
  await env.DB.prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?,?,?,?)")
    .bind(id, path, payload, new Date().toISOString()).run();
  return json({ stored: true, id });
}

async function handleEvents(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  let body;
  try { body = await request.json(); } catch { return json({ error: "invalid_body" }, 400); }
  const name = typeof body?.name === "string" ? body.name.slice(0, 80) : "";
  const path = typeof body?.path === "string" ? body.path.slice(0, 200) : "/";
  if (!name) return json({ error: "missing_fields" }, 400);
  if (BLOCKED_EVENTS.has(name)) return json({ error: "event_not_accepted" }, 400);
  let props = body?.props && typeof body.props === "object" ? body.props : {};
  if (request.headers.get("x-shipsite-probe")) props = { ...props, probe: 1 };
  const id = `evt_${[...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
  const sid = typeof body?.sid === "string" && body.sid ? body.sid.slice(0, 64) : null;
  await env.DB.prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?,?,?,?,?,?)")
    .bind(id, name, path, JSON.stringify(props), new Date().toISOString(), sid).run();
  return json({ ok: true });
}

export async function handleSiteApi(request, env, ctx) {
  const { pathname } = new URL(request.url);
  if (pathname === "/api/rewrite") return handleRewrite(request, env);
  if (pathname.startsWith("/api/auth/")) {
    const response = await handleShipsiteAuth(request, env, { siteOrigin: new URL(request.url).origin });
    return response ?? json({ error: "not_found" }, 404);
  }
  if (pathname === "/api/_site/contact") return handleContact(request, env);
  if (pathname === "/api/_site/events") return handleEvents(request, env);
  if (pathname === "/api/pay/plan") {
    const session = await sessionFor(request, env);
    const nowMs = Date.now();
    if (!session) {
      return json({ signedIn: false, tier: "free", limits: { rewritePerMonth: 0 }, plans: Object.fromEntries(Object.entries(PLAN_CAPS).map(([tier, cap]) => [tier, { rewritePerMonth: cap }])) });
    }
    const plan = await activePlan(env, session.user_sub);
    return json({ signedIn: true, tier: plan.tier, limits: { rewritePerMonth: planRewriteCap(plan, nowMs), rewriteRemaining: await rewriteRemaining(env, session.user_sub, plan, nowMs) } });
  }
  if (pathname.startsWith("/api/pay/")) {
    return json({ error: "payments_not_set_up", detail: "Checkout is not connected for this site yet." }, 503);
  }
  if (pathname === "/api/pay/status") {
    return json({ ready: false, mode: "setup", project: env.SHIPSITE_PROJECT_ID ?? null, products: [] });
  }
  return json({ error: "not_found" }, 404);
}
