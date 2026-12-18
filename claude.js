// Vercel serverless function  →  /api/claude
const { handle, corsHeaders } = require("../lib/handler");
module.exports = async (req, res) => {
  const cors = corsHeaders(req.headers.origin);
  Object.keys(cors).forEach((k) => res.setHeader(k, cors[k]));
  if (req.method === "OPTIONS") { res.status(204).end(); return; }
  if (req.method !== "POST") { res.status(405).json({ error: "POST only" }); return; }
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || (req.socket && req.socket.remoteAddress) || "unknown";
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const out = await handle(body, ip);
  res.status(out.status).json(out.json);
};
