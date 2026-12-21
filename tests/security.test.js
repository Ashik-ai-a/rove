import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../server/app.js";

async function start(t) {
  const { server } = createApp({ trustProxy: true });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  t.after(() => new Promise((r) => { server.close(r); server.closeAllConnections(); }));
  const base = `http://127.0.0.1:${server.address().port}`;
  let n = 0;
  return (path, body, { cookie, ip = `10.0.0.${++n}` } = {}) => fetch(base + path, {
    method: "POST",
    headers: { "content-type": "application/json", "x-rove": "1", "x-forwarded-for": ip, ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(body),
  });
}
const phone = "9876501234";
const register = async (post) =>
  (await post("/api/auth/register", { phone, name: "Asha", pin: "482913" })).headers.get("set-cookie").split(";")[0];
const count = (list, status) => list.filter((r) => r.status === status).length;

test("PIN guesses sent at the same time still hit the lock", async (t) => {
  const post = await start(t);
  await register(post);
  const all = await Promise.all(Array.from({ length: 30 }, (_, i) => post("/api/auth/login", { phone, pin: String(300100 + i) })));
  assert.equal(count(all, 401), 5);
  assert.equal(count(all, 429), 25);
  assert.equal((await post("/api/auth/login", { phone, pin: "482913" })).status, 429);
});

test("a correct PIN clears earlier wrong attempts", async (t) => {
  const post = await start(t);
  await register(post);
  for (let round = 0; round < 2; round++) {
    for (let i = 0; i < 4; i++) assert.equal((await post("/api/auth/login", { phone, pin: "300100" })).status, 401);
    assert.equal((await post("/api/auth/login", { phone, pin: "482913" })).status, 200);
  }
});

test("changing the PIN limits wrong guesses of the current one", async (t) => {
  const post = await start(t);
  const cookie = await register(post);
  const seen = [];
  for (let i = 0; i < 7; i++) seen.push((await post("/api/auth/pin", { currentPin: "300100", newPin: "592716" }, { cookie })).status);
  assert.deepEqual(seen, [401, 401, 401, 401, 401, 429, 429]);
});

test("a faked X-Forwarded-For prefix doesn't dodge the login limit", async (t) => {
  const post = await start(t);
  const all = [];
  for (let i = 0; i < 25; i++) all.push(await post("/api/auth/login", { phone: "9000000000", pin: "300100" }, { ip: `8.8.8.${i}, 5.5.5.5` }));
  assert.equal(count(all, 401), 20);
  assert.equal(count(all, 429), 5);
});
