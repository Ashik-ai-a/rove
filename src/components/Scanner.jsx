import { useEffect, useRef, useState } from "react";
import { Camera, ImageUp } from "lucide-react";
import { parseUpiQr } from "../../shared/upi.js";

const MAX_SIDE = 1280;

// jsQR (~250 KB) loads only when someone opens the scanner.
let jsQR = null;
const loadDecoder = async () => (jsQR ??= (await import("jsqr")).default);

function decodeFrom(source, w, h) {
  const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return jsQR(img.data, img.width, img.height, { inversionAttempts: "attemptBoth" })?.data ?? null;
}

/** Reads a UPI QR from the camera or a photo and returns the parsed payment request. */
export function Scanner({ onScan }) {
  const video = useRef(null);
  const stream = useRef(null);
  const raf = useRef(0);
  const [state, setState] = useState("idle"); // idle | starting | live | denied | unsupported
  const [error, setError] = useState("");
  const [manual, setManual] = useState("");
  const done = useRef(false);

  const stop = () => {
    cancelAnimationFrame(raf.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  };

  const accept = (text) => {
    try {
      const parsed = parseUpiQr(text);
      done.current = true;
      stop();
      navigator.vibrate?.(30);
      onScan(parsed);
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    }
  };

  async function start() {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setState("unsupported");
      return;
    }
    setState("starting");
    try {
      await loadDecoder();
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } },
        audio: false,
      });
      stream.current = s;
      const v = video.current;
      v.srcObject = s;
      await v.play();
      setState("live");
      const detector = "BarcodeDetector" in window ? new window.BarcodeDetector({ formats: ["qr_code"] }) : null;
      let last = 0;
      let lastBad = "";
      const tick = async (t) => {
        if (done.current || !stream.current) return;
        if (t - last > 180 && v.readyState >= 2) {
          last = t;
          let text = null;
          try {
            if (detector) text = (await detector.detect(v))[0]?.rawValue ?? null;
            else text = decodeFrom(v, v.videoWidth, v.videoHeight);
          } catch {
            text = null;
          }
          // Don't flash the same error every frame for a non-UPI QR in view.
          if (text && text !== lastBad && !accept(text)) lastBad = text;
        }
        raf.current = requestAnimationFrame(tick);
      };
      raf.current = requestAnimationFrame(tick);
    } catch (e) {
      setState(e?.name === "NotAllowedError" ? "denied" : "unsupported");
    }
  }

  useEffect(() => {
    start();
    const onVis = () => document.visibilityState === "hidden" && stop();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fromFile = async (file) => {
    if (!file) return;
    setError("");
    if (file.size > 12_000_000) return setError("That image is too large. Use one under 12 MB.");
    try {
      await loadDecoder();
    } catch {
      return setError("Couldn't load the scanner. Check your connection and try again.");
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const text = decodeFrom(img, img.naturalWidth, img.naturalHeight);
      URL.revokeObjectURL(url);
      if (!text) setError("No QR code found in that image. Try a closer, sharper photo.");
      else accept(text);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError("Couldn't open that image.");
    };
    img.src = url;
  };

  return (
    <div className="stack">
      <div className="scanner">
        <video ref={video} playsInline muted aria-label="Camera view" />
        {state === "live" && (
          <>
            <div className="scanner-frame" aria-hidden="true" />
            <div className="scanner-line" aria-hidden="true" />
          </>
        )}
        {state !== "live" && (
          <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "#fff", padding: 24, textAlign: "center" }}>
            {state === "starting" && <span>Starting camera…</span>}
            {state === "denied" && (
              <div className="stack-sm">
                <b>Camera permission is off</b>
                <span className="small">Allow camera access for this site in your browser settings, or upload a photo of the QR.</span>
                <button className="btn btn-light btn-sm" onClick={start}>
                  <Camera size={16} /> Try again
                </button>
              </div>
            )}
            {state === "unsupported" && (
              <div className="stack-sm">
                <b>No camera available here</b>
                <span className="small">Upload a photo or screenshot of the QR code instead.</span>
              </div>
            )}
            {state === "idle" && (
              <button className="btn btn-light" onClick={start}>
                <Camera size={18} /> Start camera
              </button>
            )}
          </div>
        )}
      </div>
      {error && (
        <div className="alert alert-bad" role="alert">
          {error}
        </div>
      )}
      <label className="btn btn-soft btn-block">
        <ImageUp size={18} /> Scan from a photo or screenshot
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => fromFile(e.target.files?.[0])} />
      </label>
      <details>
        <summary className="faint" style={{ cursor: "pointer" }}>Paste QR text instead</summary>
        <form
          className="row"
          style={{ marginTop: 10 }}
          onSubmit={(e) => {
            e.preventDefault();
            accept(manual);
          }}
        >
          <input className="input grow" value={manual} onChange={(e) => setManual(e.target.value)} placeholder="upi://pay?pa=…" aria-label="UPI QR text" />
          <button className="btn btn-dark">Read</button>
        </form>
      </details>
    </div>
  );
}
