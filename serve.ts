// Tiny static server for local play-testing: serves game/ at http://localhost:8080
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const gameRoot = join(dirname(fileURLToPath(import.meta.url)), "game");
const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
};

const server = createServer(async (req, res) => {
  const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  const relative = normalize(urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, ""));
  if (relative.startsWith("..")) { res.writeHead(403); res.end("forbidden"); return; }
  try {
    const body = await readFile(join(gameRoot, relative));
    res.writeHead(200, { "content-type": MIME[extname(relative)] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404); res.end("not found");
  }
});

server.listen(8080, () => console.log("Emberfall Duels at http://localhost:8080"));
