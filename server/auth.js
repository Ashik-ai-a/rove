import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { ApiError } from "./service.js";

const scryptAsync = promisify(scrypt);
const SESSION_DAYS = 30;
const MAX_FAILS = 5;
const LOCK_MS = 15 * 60_000;
export const COOKIE = "rove_session";

export const PHONE_RE = /^[6-9]\d{9}$/;

export function weakPin(pin) {
  if (!/^\d{6}$/.test(pin)) return "Use exactly 6 digits";
  if (/^(\d)\1{5}$/.test(pin)) return "Avoid repeating one digit";
  const asc = "0123456789012";
  const desc = "9876543210987";
  if (asc.includes(pin) || desc.includes(pin)) return "Avoid sequences like 123456";
  if (["121212", "112233", "123123", "696969", "007007", "147258", "159753", "101010"].includes(pin)) return "That PIN is too common";
  return null;
}

async function hashPin(pin, salt) {
  return (await scryptAsync(pin, salt, 32, { N: 16384, r: 8, p: 1 })).toString("hex");
}

const tokenHash = (t) => createHash("sha256").update(t).digest("hex");

export function createAuth(db, { now = Date.now } = {}) {
  const get = (sql, ...p) => db.prepare(sql).get(...p);
  const run = (sql, ...p) => db.prepare(sql).run(...p);

  function newSession(userId) {
    const token = randomBytes(32).toString("base64url");
    run("DELETE FROM sessions WHERE expires_at < ?", now());
    run(
      "INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
      tokenHash(token), userId, now(), now() + SESSION_DAYS * 86_400_000,
    );
    return token;
  }

  /**
   * Counts a PIN attempt before the slow hash runs, so guesses sent at the same
   * time can't all slip past the limit. A correct PIN clears the count again.
   */
  function takeAttempt(user) {
    if (user.locked_until > now()) return { locked: true };
    const fails = user.failed_attempts + 1;
    const lock = fails >= MAX_FAILS;
    run(
      "UPDATE users SET failed_attempts = ?, locked_until = ? WHERE id = ?",
      lock ? 0 : fails, lock ? now() + LOCK_MS : 0, user.id,
    );
    return { locked: false, left: MAX_FAILS - fails };
  }

  function lockedError(user) {
    const until = get("SELECT locked_until FROM users WHERE id = ?", user.id)?.locked_until ?? 0;
    const mins = Math.max(1, Math.ceil((until - now()) / 60_000));
    return new ApiError(429, `Too many wrong PINs. Try again in ${mins} minute${mins === 1 ? "" : "s"}.`);
  }

  const clearAttempts = (id) => run("UPDATE users SET failed_attempts = 0, locked_until = 0 WHERE id = ?", id);

  async function register({ phone, name, pin }) {
    phone = String(phone ?? "").replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
    if (!PHONE_RE.test(phone)) throw new ApiError(400, "Enter a 10-digit Indian mobile number", "phone");
    name = String(name ?? "").trim().replace(/\s+/g, " ");
    if (!name || [...name].length > 40 || /[\u0000-\u001f<>]/.test(name)) throw new ApiError(400, "Enter your first name", "name");
    const weak = weakPin(String(pin ?? ""));
    if (weak) throw new ApiError(400, weak, "pin");
    if (get("SELECT id FROM users WHERE phone = ?", phone)) {
      throw new ApiError(409, "This number already has a Rove account. Log in instead.", "phone");
    }
    const salt = randomBytes(16).toString("hex");
    const hash = await hashPin(pin, salt);
    const r = run(
      "INSERT INTO users (phone, name, pin_hash, pin_salt, created_at) VALUES (?, ?, ?, ?, ?)",
      phone, name, hash, salt, now(),
    );
    const id = Number(r.lastInsertRowid);
    return { userId: id, token: newSession(id) };
  }

  async function login({ phone, pin }) {
    phone = String(phone ?? "").replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
    pin = String(pin ?? "");
    const user = PHONE_RE.test(phone) ? get("SELECT * FROM users WHERE phone = ? AND demo = 0", phone) : null;
    // Hash even for unknown numbers so timing doesn't reveal who has an account.
    const attempt = user ? takeAttempt(user) : null;
    const salt = user?.pin_salt ?? "0".repeat(32);
    const hash = await hashPin(/^\d{6}$/.test(pin) ? pin : "000000", salt);
    if (!user) throw new ApiError(401, "Wrong number or PIN");
    if (attempt.locked) throw lockedError(user);
    const ok = timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(user.pin_hash, "hex"));
    if (!ok) {
      const { left } = attempt;
      throw new ApiError(401, left > 0 ? `Wrong number or PIN. ${left} attempt${left === 1 ? "" : "s"} left.` : "Too many wrong PINs. Locked for 15 minutes.");
    }
    clearAttempts(user.id);
    return { userId: user.id, token: newSession(user.id) };
  }

  async function changePin(userId, { currentPin, newPin }) {
    const user = get("SELECT * FROM users WHERE id = ?", userId);
    if (takeAttempt(user).locked) throw lockedError(user);
    const hash = await hashPin(String(currentPin ?? ""), user.pin_salt);
    if (!timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(user.pin_hash, "hex"))) {
      throw new ApiError(401, "Your current PIN is wrong", "currentPin");
    }
    clearAttempts(userId);
    const weak = weakPin(String(newPin ?? ""));
    if (weak) throw new ApiError(400, weak, "newPin");
    const salt = randomBytes(16).toString("hex");
    run("UPDATE users SET pin_hash = ?, pin_salt = ? WHERE id = ?", await hashPin(newPin, salt), salt, userId);
    run("DELETE FROM sessions WHERE user_id = ?", userId);
    return newSession(userId);
  }

  function userFor(token) {
    if (!token) return null;
    const row = get(
      "SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?",
      tokenHash(token), now(),
    );
    return row ?? null;
  }

  function logout(token) {
    if (token) run("DELETE FROM sessions WHERE token_hash = ?", tokenHash(token));
  }

  function createDemoUser() {
    const salt = randomBytes(16).toString("hex");
    const r = run(
      "INSERT INTO users (phone, name, pin_hash, pin_salt, demo, onboarded, created_at) VALUES (?, ?, ?, ?, 1, 1, ?)",
      `demo-${randomBytes(8).toString("hex")}`, "Aarav", randomBytes(32).toString("hex"), salt, now(),
    );
    const id = Number(r.lastInsertRowid);
    return { userId: id, token: newSession(id) };
  }

  /** Demo accounts are throwaway: removed a day after creation. */
  function purgeDemos() {
    run("DELETE FROM users WHERE demo = 1 AND created_at < ?", now() - 86_400_000);
  }

  return { register, login, logout, changePin, userFor, createDemoUser, purgeDemos, newSession };
}
