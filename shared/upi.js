import { paiseToRupeeString, parseRupees } from "./money.js";

const controls = new RegExp("[" + [[0x00, 0x1f], [0x7f, 0x9f], [0x200b, 0x200f], [0x2028, 0x202e], [0x2060, 0x206f], [0xfeff, 0xfeff]].map(([a, b]) => `\\u${a.toString(16).padStart(4, "0")}-\\u${b.toString(16).padStart(4, "0")}`).join("") + "]");
export const VPA_RE = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,63}$/;

export function isVpa(s) {
  return typeof s === "string" && VPA_RE.test(s.trim());
}

/**
 * Reads a UPI payment QR (upi://pay?...). The name inside a QR is not proof of
 * identity — the UPI app shows the bank-verified name before the user approves.
 */
export function parseUpiQr(text) {
  if (typeof text !== "string" || !text.trim()) throw new Error("That QR code is empty.");
  if (text.length > 4096) throw new Error("This QR code is too large to be a UPI payment code.");
  if (controls.test(text)) throw new Error("This QR code contains hidden characters. Don't pay it.");
  const source = text.trim();
  let url;
  try {
    url = new URL(source);
  } catch {
    throw new Error("This isn't a UPI payment QR code.");
  }
  if (url.protocol.toLowerCase() !== "upi:" || !/^upi:\/\/pay\/?(?:\?|$)/i.test(source)) {
    throw new Error("This isn't a UPI payment QR code. Only upi://pay codes can be paid.");
  }
  const params = url.searchParams;
  for (const key of ["pa", "pn", "am", "cu"]) {
    if (params.getAll(key).length > 1) throw new Error("This QR repeats a payment field. Don't pay it.");
  }
  const vpa = (params.get("pa") ?? "").trim();
  if (!isVpa(vpa)) throw new Error("This QR has no valid UPI ID.");
  const name = (params.get("pn") ?? "").trim().slice(0, 80);
  if (controls.test(name)) throw new Error("This QR's payee name contains hidden characters.");
  if (params.has("cu") && params.get("cu").toUpperCase() !== "INR") {
    throw new Error("Only rupee (INR) QR codes are supported.");
  }
  let amount = null;
  if (params.has("am") && params.get("am") !== "") {
    amount = parseRupees(params.get("am"));
    if (!amount || amount <= 0) throw new Error("This QR has an invalid amount.");
  }
  const merchant = params.has("mc") || params.has("tr") || params.has("sign");
  return { vpa, name, amount, note: (params.get("tn") ?? "").slice(0, 80), merchant, raw: source };
}

/**
 * Builds the upi://pay link the phone hands to the user's own UPI app. For merchant
 * QRs we keep every original field (signature, merchant code, reference) so the
 * merchant's verification still holds, and only add the amount if the QR had none.
 */
export function buildUpiLink({ vpa, name, amount, note, raw }) {
  let params;
  if (raw) {
    params = new URL(raw).searchParams;
    if (!params.get("am") && amount) params.set("am", paiseToRupeeString(amount));
    if (!params.get("cu")) params.set("cu", "INR");
  } else {
    params = new URLSearchParams();
    params.set("pa", vpa);
    if (name) params.set("pn", name.slice(0, 50));
    if (amount) params.set("am", paiseToRupeeString(amount));
    params.set("cu", "INR");
    if (note) params.set("tn", note.slice(0, 50));
  }
  // Spaces as %20 and a literal "@": some UPI apps reject "+" or "%40" in the payee address.
  return `upi://pay?${params.toString().replace(/\+/g, "%20").replace(/%40/g, "@")}`;
}

// iOS has no shared upi:// handler, so each app gets its own scheme with the same query.
export const UPI_APPS = [
  { id: "any", name: "Any UPI app", scheme: "upi://pay" },
  { id: "gpay", name: "Google Pay", scheme: "tez://upi/pay" },
  { id: "phonepe", name: "PhonePe", scheme: "phonepe://pay" },
  { id: "paytm", name: "Paytm", scheme: "paytmmp://pay" },
  { id: "bhim", name: "BHIM", scheme: "bhim://pay" },
];

export function appLink(link, appId) {
  const app = UPI_APPS.find((a) => a.id === appId) ?? UPI_APPS[0];
  return link.replace(/^upi:\/\/pay/, app.scheme);
}
