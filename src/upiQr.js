import { parseMoney } from "./savings.js";

const controls =
  /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/;

// Parse data only. A QR's name, notes, and signature are not identity proof.
export function parseUpiQr(text) {
  if (typeof text !== "string" || !text.trim()) {
    throw new Error("Paste a UPI payment QR's text first.");
  }
  if (new TextEncoder().encode(text).length > 4096) {
    throw new Error("This QR text is too large. The limit is 4096 bytes.");
  }
  if (controls.test(text)) {
    throw new Error(
      "QR text must not contain control or hidden formatting characters.",
    );
  }
  const source = text.trim();
  let url;
  try {
    // URLSearchParams otherwise silently repairs invalid percent encodings.
    if (controls.test(decodeURIComponent(source))) {
      throw new Error();
    }
    url = new URL(source);
  } catch {
    throw new Error(
      "QR text contains an invalid URL, encoding, or control character.",
    );
  }
  if (
    !/^upi:\/\/pay\/?(?:\?|$)/i.test(source) ||
    url.protocol !== "upi:" ||
    url.hostname.toLowerCase() !== "pay" ||
    url.username ||
    url.password ||
    url.port ||
    source.includes("#") ||
    (url.pathname !== "" && url.pathname !== "/")
  ) {
    throw new Error(
      "Only upi://pay payment QR codes are supported, not web links or other URLs.",
    );
  }
  const params = url.searchParams;
  for (const key of ["pa", "pn", "am", "cu"]) {
    if (params.getAll(key).length > 1) {
      throw new Error(
        `QR text repeats the ${key} field. Use a QR with one value per payment field.`,
      );
    }
  }
  const vpa = params.get("pa");
  if (
    !vpa ||
    vpa.length > 256 ||
    !/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$/.test(vpa)
  ) {
    throw new Error(
      "Enter a valid UPI ID (pa), such as corner-store@demo, up to 256 characters.",
    );
  }
  const name = (params.get("pn") ?? "").trim();
  if ([...name].length > 60 || controls.test(name)) {
    throw new Error(
      "The payee name must be at most 60 characters without control characters.",
    );
  }
  if (params.has("cu") && params.get("cu") !== "INR") {
    throw new Error("Only INR currency is supported.");
  }
  const amount = params.has("am") ? parseMoney(params.get("am")) : null;
  if (
    params.has("am") &&
    (amount === null || amount <= 0 || amount > 1_000_000_000)
  ) {
    throw new Error(
      "Amount must be greater than zero, at most INR 1,00,00,000, with up to two decimal places.",
    );
  }
  // Extra parameters (including tn, tr, and signatures) are deliberately ignored.
  return { name, vpa, amount };
}
