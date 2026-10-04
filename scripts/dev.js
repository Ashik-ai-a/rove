import { spawn } from "node:child_process";
const children = [
  // The Vite proxy targets 3001, so don't inherit a PORT meant for Vite.
  spawn(process.execPath, ["server/index.js"], {
    stdio: "inherit",
    env: { ...process.env, PORT: process.env.API_PORT ?? "3001" },
  }),
  spawn(
    process.execPath,
    ["node_modules/vite/bin/vite.js", ...process.argv.slice(2)],
    { stdio: "inherit" },
  ),
];
let closing = false;
function stop(code = 0) {
  if (closing) return;
  closing = true;
  for (const child of children) child.kill();
  process.exitCode = code;
}
for (const child of children) {
  child.on("error", (error) => {
    console.error(error.message);
    stop(1);
  });
  child.on("exit", (code) => stop(code || 0));
}
process.on("SIGINT", () => stop());
process.on("SIGTERM", () => stop());
