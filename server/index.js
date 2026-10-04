import { stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 3001);
const host = process.env.HOST ?? "127.0.0.1";
if (!Number.isInteger(port) || port < 0 || port > 65535) {
  throw new RangeError("PORT must be an integer between 0 and 65535");
}
const production = process.env.NODE_ENV === "production";
const dist = fileURLToPath(new URL("../dist/", import.meta.url));
let staticDir;
try {
  if ((await stat(dist)).isDirectory()) staticDir = dist;
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const dbFile = process.env.DATABASE_FILE ?? fileURLToPath(new URL("../data/rove.db", import.meta.url));
const { server } = createApp({
  dbFile,
  staticDir,
  // Behind HTTPS in production, cookies must be Secure and the proxy's client IP trusted.
  secureCookies: production || process.env.SECURE_COOKIES === "1",
  trustProxy: process.env.TRUST_PROXY === "1",
  // e.g. PUBLIC_ORIGIN=https://rove.example.com when a proxy rewrites the Host header.
  allowedOrigins: (process.env.PUBLIC_ORIGIN ?? "").split(",").map((s) => s.trim()).filter(Boolean),
});
server.listen(port, host, () => {
  const address = server.address();
  const hostname = address.address.includes(":") ? `[${address.address}]` : address.address;
  console.log(`Rove API on http://${hostname}:${address.port}${staticDir ? " (serving dist/)" : ""}`);
});

let stopping = false;
function shutdown() {
  if (stopping) return;
  stopping = true;
  const deadline = setTimeout(() => server.closeAllConnections(), 5000);
  deadline.unref();
  server.close(() => clearTimeout(deadline));
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
