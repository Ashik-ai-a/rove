import { stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createApiServer } from "./app.js";

const port = Number(process.env.PORT ?? 3001);
const host = process.env.HOST ?? "127.0.0.1";
if (!Number.isInteger(port) || port < 0 || port > 65535) {
  throw new RangeError("PORT must be an integer between 0 and 65535");
}
const dist = fileURLToPath(new URL("../dist/", import.meta.url));
let staticDir;
try {
  if ((await stat(dist)).isDirectory()) staticDir = dist;
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const server = createApiServer({ staticDir });
server.listen(port, host, () => {
  const address = server.address();
  const hostname = address.address.includes(":")
    ? `[${address.address}]`
    : address.address;
  console.log(`http://${hostname}:${address.port}`);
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
