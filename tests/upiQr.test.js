import assert from "node:assert/strict";
import test from "node:test";
import { parseUpiQr } from "../src/upiQr.js";

const base = "upi://pay?pa=corner-store@demo";

test("fixed demo sample returns only review fields, in integer paise", () => {
  assert.deepEqual(parseUpiQr(`${base}&pn=Corner%20Store&am=447&cu=INR`), {
    name: "Corner Store",
    vpa: "corner-store@demo",
    amount: 44700,
  });
});

test("optional name, amount and currency; slash path; preserve VPA case", () => {
  assert.deepEqual(parseUpiQr("upi://pay/?pa=Some.One_2-X@Demo.Bank"), {
    name: "",
    vpa: "Some.One_2-X@Demo.Bank",
    amount: null,
  });
  assert.equal(parseUpiQr(`${base}&pn=%20%20`).name, "");
  assert.equal(parseUpiQr(`  ${base}  `).amount, null);
});

test("percent-encoded names and IDs are decoded once and names trimmed", () => {
  assert.deepEqual(
    parseUpiQr("upi://pay?pa=shop%40demo&pn=%20Caf%C3%A9+%26+Co%20&am=12.30"),
    {
      name: "Caf\u00e9 & Co",
      vpa: "shop@demo",
      amount: 1230,
    },
  );
  assert.equal(parseUpiQr(`${base}&pn=%253Cname%253E`).name, "%3Cname%3E");
});

test("decimal amounts remain exact, including limits", () => {
  for (const [input, expected] of [
    ["0.01", 1],
    ["1.1", 110],
    ["1.09", 109],
    ["0002.05", 205],
    ["10000000", 1_000_000_000],
  ]) {
    assert.equal(parseUpiQr(`${base}&am=${input}`).amount, expected);
  }
});

test("standard extras and signatures are ignored, never returned or authenticated", () => {
  assert.deepEqual(
    parseUpiQr(
      `${base}&tn=note&tr=reference&mc=1234&mode=02&orgid=1&sign=not-proof&signs=not-proof&url=https%3A%2F%2Fevil.example&other=javascript%3Aalert(1)`,
    ),
    {
      name: "",
      vpa: "corner-store@demo",
      amount: null,
    },
  );
});

test("names are plain untrusted data, not HTML or executable URLs", () => {
  const name = '<img src=x onerror="alert(1)">';
  assert.equal(parseUpiQr(`${base}&pn=${encodeURIComponent(name)}`).name, name);
});

for (const key of ["pa", "pn", "am", "cu"]) {
  test(`rejects duplicate ${key}, including encoded parameter names`, () => {
    const prefix = key === "pa" ? "upi://pay?" : `${base}&`;
    const value = { pa: "shop@demo", pn: "Store", am: "1", cu: "INR" }[key];
    assert.throws(
      () => parseUpiQr(`${prefix}${key}=${value}&${key}=${value}`),
      /repeats/,
    );
    assert.throws(
      () =>
        parseUpiQr(
          `${prefix}${key}=${value}&%${key.charCodeAt(0).toString(16)}${key.slice(1)}=${value}`,
        ),
      /repeats/,
    );
    assert.throws(
      () => parseUpiQr(`${prefix}${key}=&${key}=${value}`),
      /repeats/,
    );
  });
}

test("rejects unsupported currencies and empty currency", () => {
  for (const currency of ["USD", "inr", "", "INR%20", "INR%00"]) {
    assert.throws(() => parseUpiQr(`${base}&cu=${currency}`), Error);
  }
});

test("rejects zero, negatives, excess precision, overflow and non-decimal amounts", () => {
  for (const amount of [
    "",
    "0",
    "0.00",
    "-1",
    "-0.01",
    "0.001",
    "1.234",
    "10000000.01",
    "10000001",
    "999999999999999999999",
    "1e3",
    "NaN",
    "Infinity",
    "1,000",
    ".50",
    "1.",
    "%2B1",
    "1/2",
  ]) {
    assert.throws(() => parseUpiQr(`${base}&am=${amount}`), /Amount/);
  }
});

test("rejects missing, malformed, overlong or unsafe VPA", () => {
  for (const value of [
    "",
    "a@demo",
    "shop@x",
    "shop",
    "shop@@demo",
    "shop@demo/path",
    "shop@demo:80",
    "shop+tag@demo",
    "shop @demo",
    "shop@de_mo",
    "%E2%82%B9@demo",
    "%20shop@demo",
    "shop@demo%20",
    `${"a".repeat(252)}@demo`,
  ]) {
    assert.throws(() => parseUpiQr(`upi://pay?pa=${value}`), /UPI ID/);
  }
  assert.throws(() => parseUpiQr("upi://pay?pn=Store"), /UPI ID/);
  assert.throws(() => parseUpiQr("upi://pay?PA=shop@demo"), /UPI ID/);
  assert.equal(
    parseUpiQr(`upi://pay?pa=${"a".repeat(251)}@demo`).vpa.length,
    256,
  );
});

test("rejects non-UPI URLs and misleading payment URL structures", () => {
  for (const url of [
    "javascript:alert(1)",
    "https://pay?pa=shop@demo",
    "data:text/html,hello",
    "upi:pay?pa=shop@demo",
    "upi:///pay?pa=shop@demo",
    "upi://collect?pa=shop@demo",
    "upi://pay.evil?pa=shop@demo",
    "upi://evil@pay?pa=shop@demo",
    "upi://pay:80?pa=shop@demo",
    "upi://pay/other?pa=shop@demo",
    "upi://pay/../?pa=shop@demo",
    "upi://pay//?pa=shop@demo",
    `${base}#fragment`,
    `${base}#`,
    "not a URL",
  ]) {
    assert.throws(() => parseUpiQr(url), Error, url);
  }
});

test("rejects raw and encoded controls, including those in ignored fields", () => {
  for (const control of [
    "\n",
    "\t",
    "\r",
    "\0",
    "\u007f",
    "\u0085",
    "\u202e",
    "\u2066",
  ]) {
    assert.throws(
      () => parseUpiQr(`${base}&pn=Store${control}`),
      /control|formatting/,
    );
    assert.throws(
      () => parseUpiQr(`${base}&pn=Store${encodeURIComponent(control)}`),
      /control/,
    );
    assert.throws(
      () => parseUpiQr(`${base}&tn=${encodeURIComponent(control)}`),
      /control/,
    );
  }
  assert.throws(() => parseUpiQr("up\ni://pay?pa=shop@demo"), /control/);
});

test("rejects malformed percent encodings rather than silently repairing them", () => {
  for (const name of ["%", "%GG", "%C3%28", "%FF", "%E0%A4"]) {
    assert.throws(() => parseUpiQr(`${base}&pn=${name}`), /encoding/);
  }
});

test("name length is bounded after decoding and trimming", () => {
  assert.equal(
    parseUpiQr(`${base}&pn=%20${"a".repeat(60)}%20`).name.length,
    60,
  );
  assert.throws(
    () => parseUpiQr(`${base}&pn=${"a".repeat(61)}`),
    /60 characters/,
  );
});

test("4096-byte limit is measured in UTF-8 bytes, not JS character count", () => {
  const prefix = `${base}&tn=`;
  assert.equal(
    parseUpiQr(prefix + "a".repeat(4096 - prefix.length)).vpa,
    "corner-store@demo",
  );
  assert.throws(
    () => parseUpiQr(prefix + "a".repeat(4097 - prefix.length)),
    /4096 bytes/,
  );
  assert.throws(() => parseUpiQr(prefix + "\u00e9".repeat(2048)), /4096 bytes/);
});

test("empty or non-string inputs throw readable errors without leaking input", () => {
  for (const value of [null, undefined, 123, {}, [], "", "   "]) {
    assert.throws(() => parseUpiQr(value), {
      name: "Error",
      message: "Paste a UPI payment QR's text first.",
    });
  }
  assert.throws(
    () => parseUpiQr("secret-invalid-input"),
    (error) =>
      error instanceof Error && !error.message.includes("secret-invalid-input"),
  );
});
