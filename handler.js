// Shared by Vercel, Netlify and server.js. Holds the API key server-side.
const API = "https://api.anthropic.com/v1/messages";
const hits = new Map();

const err = (status, message) => ({ status, json: { error: message } });

// Only needed when the app (e.g. GitHub Pages) and this server are on DIFFERENT addresses.
function corsHeaders(origin) {
  const allow = (process.env.ALLOWED_ORIGIN || "").split(",").map((x) => x.trim()).filter(Boolean);
  if (!allow.length || !origin) return {};
  if (allow.includes("*") || allow.includes(origin))
    return { "access-control-allow-origin": allow.includes("*") ? "*" : origin, vary: "Origin", "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type" };
  return {};
}

function limited(ip) {
  const now = Date.now(), WINDOW = 10 * 60 * 1000;
  const MAX = parseInt(process.env.RATE_LIMIT_PER_10MIN, 10) || 60;
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW);
  if (recent.length >= MAX) { hits.set(ip, recent); return true; }
  recent.push(now); hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return false;
}

async function handle(body, ip) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return err(500, "The server has no ANTHROPIC_API_KEY set.");
  if (process.env.ACCESS_CODE && (!body || body.code !== process.env.ACCESS_CODE)) return err(401, "Access code required.");
  if (!body || typeof body.prompt !== "string" || !body.prompt.trim()) return err(400, "Missing prompt.");
  if (body.prompt.length > 40000) return err(413, "That message is too long.");
  if (limited(ip || "unknown")) return err(429, "Too many requests. Please wait a few minutes and try again.");

  const content = [];
  const images = Array.isArray(body.images) ? body.images.slice(0, 2) : [];
  for (const im of images) {
    if (!im || !/^image\/(png|jpeg|webp|gif)$/.test(im.media_type) || typeof im.data !== "string" || im.data.length > 7e6)
      return err(400, "That image can’t be used.");
    content.push({ type: "image", source: { type: "base64", media_type: im.media_type, data: im.data } });
  }
  content.push({ type: "text", text: body.prompt });

  const maxTokens = Math.min(Math.max(parseInt(body.maxTokens, 10) || 1500, 100), 2500);
  let r;
  try {
    r = await fetch(process.env.ANTHROPIC_API_URL || API, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5", max_tokens: maxTokens, messages: [{ role: "user", content }] }),
    });
  } catch (e) { return err(502, "Couldn’t reach the AI service."); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return err(r.status === 429 ? 429 : 502, (j.error && j.error.message) || "The AI service returned an error.");
  return { status: 200, json: { text: (j.content || []).filter((b) => b.type === "text").map((b) => b.text).join("") } };
}

module.exports = { handle, corsHeaders };
