import { useEffect, useId, useRef, useState } from "react";
import jsQR from "jsqr";
import { money } from "./savings.js";
import { parseUpiQr } from "./upiQr.js";
import "./upiScan.css";

const SAMPLE = "upi://pay?pa=corner-store@demo&pn=Corner%20Store&am=447&cu=INR";
const MAX_PIXELS = 16_000_000;
const MAX_DIMENSION = 8192;

function decodeImage(source, width, height, camera = false) {
  if (
    !width ||
    !height ||
    width > MAX_DIMENSION ||
    height > MAX_DIMENSION ||
    width * height > MAX_PIXELS
  ) {
    throw new Error(
      "Image is too large or has invalid dimensions. Use at most 16 megapixels and 8192 pixels per side.",
    );
  }
  const scale = camera ? Math.min(1, 1280 / Math.max(width, height)) : 1;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.floor(width * scale));
  canvas.height = Math.max(1, Math.floor(height * scale));
  try {
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context)
      throw new Error(
        "Image scanning is unavailable here. Paste the UPI text instead.",
      );
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    return jsQR(pixels.data, pixels.width, pixels.height)?.data ?? null;
  } finally {
    canvas.width = canvas.height = 0;
  }
}

// Contents only: the parent Modal owns close/focus and the payment review.
export function UpiScan({ onReview }) {
  const id = useId();
  const video = useRef(null);
  const mounted = useRef(false);
  const attempt = useRef(0);
  const stream = useRef(null);
  const timer = useRef(null);
  const upload = useRef(null);
  const resultHeading = useRef(null);
  const [camera, setCamera] = useState("idle");
  const [uploading, setUploading] = useState(false);
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  function stopWork() {
    // Invalidate even a permission prompt or file read that has not resolved yet.
    attempt.current += 1;
    clearTimeout(timer.current);
    timer.current = null;
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
    if (upload.current) {
      const { image, url } = upload.current;
      image.onload = image.onerror = null;
      image.src = "";
      URL.revokeObjectURL(url);
      upload.current = null;
    }
  }

  function begin() {
    stopWork();
    setCamera("idle");
    setUploading(false);
    setResult(null);
    setError("");
    setStatus("");
    return attempt.current;
  }

  function current(token) {
    return mounted.current && attempt.current === token;
  }

  function fail(message, token) {
    if (!current(token)) return;
    stopWork();
    setCamera("idle");
    setUploading(false);
    setStatus("");
    setError(message);
  }

  function accept(value, token) {
    if (!current(token)) return;
    try {
      const parsed = parseUpiQr(value);
      stopWork();
      setCamera("idle");
      setUploading(false);
      setText("");
      setError("");
      setStatus(
        "QR details read. Check the unverified details before continuing.",
      );
      setResult(parsed);
    } catch (err) {
      fail(err.message, token);
    }
  }

  useEffect(() => {
    mounted.current = true;
    const hide = () => {
      if (document.visibilityState !== "hidden") return;
      stopWork();
      setCamera("idle");
      setUploading(false);
      setStatus(
        "Scanning stopped while this page was hidden. Start again when ready.",
      );
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      mounted.current = false;
      stopWork();
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);

  useEffect(() => {
    if (result) resultHeading.current?.focus();
  }, [result]);

  async function startCamera() {
    const token = begin();
    if (!window.isSecureContext) {
      fail(
        "Camera access needs HTTPS or localhost. Upload a PNG/JPG or paste UPI text instead.",
        token,
      );
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      fail(
        "This browser does not support camera scanning. Upload a PNG/JPG or paste UPI text instead.",
        token,
      );
      return;
    }
    if (document.visibilityState === "hidden") return;
    setCamera("requesting");
    setStatus(
      "Waiting for camera permission. You can stop or use another input below.",
    );
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      if (!current(token)) {
        media.getTracks().forEach((track) => track.stop());
        return;
      }
      stream.current = media;
      const preview = video.current;
      if (!preview) throw new Error("Camera preview is unavailable.");
      preview.srcObject = media;
      await preview.play();
      if (!current(token)) return;
      setCamera("active");
      setStatus("Camera active. Hold a UPI QR code steady inside the preview.");
      media.getVideoTracks().forEach((track) => {
        track.onended = () =>
          fail(
            "Camera disconnected. Start again, upload a PNG/JPG, or paste UPI text.",
            token,
          );
      });
      const scan = () => {
        if (!current(token)) return;
        try {
          if (
            preview.readyState >= 2 &&
            preview.videoWidth &&
            preview.videoHeight
          ) {
            const value = decodeImage(
              preview,
              preview.videoWidth,
              preview.videoHeight,
              true,
            );
            if (value !== null) {
              accept(value, token);
              return;
            }
          }
        } catch {
          fail(
            "Could not read camera frames. Try a PNG/JPG upload or paste UPI text instead.",
            token,
          );
          return;
        }
        // At most five decodes per second, with no queued frame after teardown.
        if (current(token)) timer.current = setTimeout(scan, 200);
      };
      scan();
    } catch (err) {
      fail(
        err.name === "NotAllowedError" || err.name === "SecurityError"
          ? "Camera permission was denied or blocked. Allow it in browser settings, upload a PNG/JPG, or paste UPI text."
          : "Camera could not start. It may be unavailable or in use. Upload a PNG/JPG or paste UPI text instead.",
        token,
      );
    }
  }

  async function readFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const token = begin();
    if (
      !["image/png", "image/jpeg"].includes(file.type) ||
      !/\.(png|jpe?g)$/i.test(file.name)
    ) {
      fail(
        "Choose a PNG or JPG image. SVG and other file types are not supported.",
        token,
      );
      return;
    }
    if (!file.size || file.size > 5 * 1024 * 1024) {
      fail("Choose a non-empty PNG/JPG no larger than 5 MB.", token);
      return;
    }
    setUploading(true);
    setStatus("Reading the image on this device...");
    try {
      const header = new Uint8Array(await file.slice(0, 24).arrayBuffer());
      if (!current(token)) return;
      const png =
        header.length >= 24 &&
        [137, 80, 78, 71, 13, 10, 26, 10].every(
          (byte, index) => header[index] === byte,
        );
      const jpg = header[0] === 255 && header[1] === 216 && header[2] === 255;
      if (
        (file.type === "image/png" && !png) ||
        (file.type === "image/jpeg" && !jpg)
      ) {
        fail(
          "This file is not a valid PNG/JPG image. Choose another image.",
          token,
        );
        return;
      }
      if (png) {
        const dimensions = new DataView(header.buffer);
        const width = dimensions.getUint32(16);
        const height = dimensions.getUint32(20);
        if (
          !width ||
          !height ||
          width > MAX_DIMENSION ||
          height > MAX_DIMENSION ||
          width * height > MAX_PIXELS
        ) {
          fail(
            "Use an image of at most 16 megapixels and 8192 pixels per side.",
            token,
          );
          return;
        }
      }
      const image = new Image();
      const url = URL.createObjectURL(file);
      upload.current = { image, url };
      image.onload = () => {
        if (!current(token)) return;
        try {
          const value = decodeImage(
            image,
            image.naturalWidth,
            image.naturalHeight,
          );
          if (value === null) {
            fail(
              "No QR code found. Try a clearer, tightly cropped PNG/JPG or paste UPI text.",
              token,
            );
          } else {
            accept(value, token);
          }
        } catch (err) {
          fail(
            err.message ||
              "Could not read this image. Try another PNG/JPG or paste UPI text.",
            token,
          );
        }
      };
      image.onerror = () =>
        fail(
          "Could not open this image. Choose a valid PNG/JPG or paste UPI text.",
          token,
        );
      image.src = url;
    } catch {
      fail(
        "Could not read this file. Try another PNG/JPG or paste UPI text.",
        token,
      );
    }
  }

  return (
    <div className="upi-scan">
      <p className="upi-scan-intro">
        <strong>Demo only. Scanning never pays.</strong> Read a UPI QR, then
        check its details in the payment review.
      </p>
      {result ? (
        <section className="upi-scan-result" aria-labelledby={`${id}-result`}>
          <h3 id={`${id}-result`} tabIndex={-1} ref={resultHeading}>
            Review unverified QR details
          </h3>
          <p>
            Anyone can put a name or UPI ID in a QR. This payee is not
            bank-verified; QR signatures are not checked.
          </p>
          <dl>
            <div>
              <dt>Name from QR</dt>
              <dd>{result.name || "Not provided"}</dd>
            </div>
            <div>
              <dt>UPI ID (VPA)</dt>
              <dd>{result.vpa}</dd>
            </div>
            <div>
              <dt>Amount</dt>
              <dd>
                {result.amount === null
                  ? "Not provided; enter in review"
                  : money(result.amount)}
              </dd>
            </div>
          </dl>
          <div className="upi-scan-actions">
            <button
              type="button"
              className="upi-scan-primary"
              onClick={() => {
                stopWork();
                onReview({
                  name: result.name,
                  vpa: result.vpa,
                  amount: result.amount,
                });
              }}
            >
              Continue to payment review
            </button>
            <button
              type="button"
              onClick={() => {
                begin();
                setText("");
              }}
            >
              Scan another QR
            </button>
          </div>
        </section>
      ) : (
        <>
          <div className="upi-scan-camera">
            <video
              ref={video}
              playsInline
              muted
              aria-label="Live QR camera preview"
              hidden={camera === "idle"}
            />
            {camera === "idle" && (
              <p>Use your camera, choose an image, or paste QR text.</p>
            )}
            <div className="upi-scan-actions">
              <button
                type="button"
                className="upi-scan-primary"
                onClick={startCamera}
                disabled={camera !== "idle"}
              >
                Start camera
              </button>
              {camera !== "idle" && (
                <button
                  type="button"
                  onClick={() => {
                    begin();
                    setStatus("Camera stopped.");
                  }}
                >
                  Stop camera
                </button>
              )}
            </div>
          </div>
          <div className="upi-scan-upload">
            <label htmlFor={`${id}-file`}>Choose a QR image</label>
            <input
              id={`${id}-file`}
              type="file"
              accept="image/png,image/jpeg,.png,.jpg,.jpeg"
              onChange={readFile}
              aria-describedby={`${id}-file-help`}
            />
            <p id={`${id}-file-help`}>
              PNG/JPG only, up to 5 MB, 16 megapixels, and 8192 pixels per side.
              Images stay on this device.
            </p>
            {uploading && (
              <button
                type="button"
                onClick={() => {
                  begin();
                  setStatus("Image reading cancelled.");
                }}
              >
                Cancel image
              </button>
            )}
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const token = begin();
              accept(text, token);
            }}
          >
            <label htmlFor={`${id}-text`}>Paste UPI QR text</label>
            <textarea
              id={`${id}-text`}
              value={text}
              onChange={(event) => {
                begin();
                setText(event.target.value);
              }}
              rows={3}
              maxLength={4096}
              placeholder="upi://pay?pa=someone@handle"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
            />
            <div className="upi-scan-actions">
              <button type="submit">Read UPI text</button>
              <button
                type="button"
                onClick={() => {
                  const token = begin();
                  accept(SAMPLE, token);
                }}
              >
                Try sample code
              </button>
            </div>
          </form>
        </>
      )}
      <p className="upi-scan-status" role="status" aria-live="polite">
        {status}
      </p>
      {error && (
        <p className="upi-scan-error" role="alert">
          {error}
        </p>
      )}
      <p className="upi-scan-privacy">
        This scanner processes QR text and images locally. It makes no API
        calls, logs no QR data, and writes nothing to localStorage. Continuing
        passes only the name, UPI ID, and amount to this demo's payment review,
        not a bank or payment app.
      </p>
    </div>
  );
}
