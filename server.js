// Zero-dependency server for any Node host (Render, Railway, Fly, a VPS, your laptop).
//   node server.js      → http://localhost:3000
const http = require("http"), fs = require("fs"), path = require("path");

try { // tiny .env loader (no dotenv needed)
  fs.readFileSync(path.join(__dirname, ".env"), "utf8").split(/\r?\n/).forEach((l) => {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(l);
    if (m && !l.trim().startsWith("#") && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  });
} catch (e) {}

const { handle, corsHeaders } = require("./lib/handler");
// Only these files are ever served (so .env, server.js and lib/ stay private)
const FILES = { "/": "index.html", "/index.html": "index.html", "/404.html": "404.html", "/config.js": "config.js", "/claude-shim.js": "claude-shim.js", "/manifest.webmanifest": "manifest.webmanifest", "/icon.svg": "icon.svg", "/icon-192.png": "icon-192.png", "/icon-512.png": "icon-512.png" };
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png" };

http.createServer(async (req, res) => {
  const url = (req.url || "/").split("?")[0];
  if (url === "/api/claude") {
    const cors = corsHeaders(req.headers.origin);
    if (req.method === "OPTIONS") { res.writeHead(204, cors).end(); return; }
    if (req.method !== "POST") { res.writeHead(405, cors).end(JSON.stringify({ error: "POST only" })); return; }
    let raw = "", big = false;
    req.on("data", (c) => { raw += c; if (raw.length > 12e6) { big = true; req.destroy(); } });
    req.on("end", async () => {
      if (big) return;
      let body = {}; try { body = JSON.parse(raw || "{}"); } catch (e) {}
      const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.socket.remoteAddress || "unknown";
      const out = await handle(body, ip);
      res.writeHead(out.status, Object.assign({ "content-type": "application/json" }, cors)).end(JSON.stringify(out.json));
    });
    return;
  }
  const name = FILES[url];
  if (!name) { fs.readFile(path.join(__dirname, "404.html"), (e, d) => res.writeHead(404, { "content-type": "text/html; charset=utf-8" }).end(e ? "Not found" : d)); return; }
  fs.readFile(path.join(__dirname, name), (e, data) => {
    if (e) { res.writeHead(404).end("Not found"); return; }
    res.writeHead(200, { "content-type": MIME[path.extname(name)] || "application/octet-stream", "cache-control": "no-cache" }).end(data);
  });
}).listen(process.env.PORT || 3000, () => console.log("Learna Pal running on http://localhost:" + (process.env.PORT || 3000)));
