import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { X, AlertCircle, CheckCircle2 } from "lucide-react";
import { money } from "../shared/money.js";
import EMOJI from "./emoji/names.js";

// ---------- toasts ----------
const ToastCtx = createContext(() => {});
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((text, tone = "ok") => {
    const id = Math.random().toString(36).slice(2);
    setItems((xs) => [...xs.slice(-2), { id, text, tone }]);
    setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), tone === "bad" ? 5200 : 3200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast ${t.tone === "bad" ? "toast-bad" : ""}`}>
            {t.tone === "bad" ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

// ---------- sheet ----------
const focusable = 'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

export function Sheet({ title, onClose, children, labelledBy, wide }) {
  const ref = useRef(null);
  const titleId = useId();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const before = document.activeElement;
    const el = ref.current;
    const first = el?.querySelector("[autofocus]") ?? el?.querySelector(focusable);
    first?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closeRef.current?.();
      }
      if (e.key === "Tab" && el) {
        const nodes = [...el.querySelectorAll(focusable)].filter((n) => n.offsetParent !== null);
        if (!nodes.length) return;
        const [a, z] = [nodes[0], nodes.at(-1)];
        if (!el.contains(document.activeElement)) {
          e.preventDefault();
          a.focus();
        } else if (e.shiftKey && document.activeElement === a) {
          e.preventDefault();
          z.focus();
        } else if (!e.shiftKey && document.activeElement === z) {
          e.preventDefault();
          a.focus();
        }
      }
    };
    // On the document, so Escape works even after a step change moves focus out of the sheet.
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      before?.focus?.({ preventScroll: true });
    };
  }, []);
  return (
    <div
      className="sheet-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        ref={ref}
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy ?? titleId}
        style={wide ? { maxWidth: 560 } : undefined}
      >
        <div className="sheet-grip" aria-hidden="true" />
        {title !== undefined && (
          <div className="sheet-head">
            <h2 className="h2" id={titleId}>
              {title}
            </h2>
            {onClose && (
              <button className="icon-btn" onClick={onClose} aria-label="Close">
                <X size={18} />
              </button>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

// ---------- form fields ----------
export function Field({ label, hint, error, children }) {
  const id = useId();
  const child = typeof children === "function" ? children({ id, "aria-invalid": error ? "true" : undefined, "aria-describedby": `${id}-d` }) : children;
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      {child}
      <span id={`${id}-d`}>
        {error ? <span className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
      </span>
    </label>
  );
}

export function RupeeInput({ value, onChange, placeholder = "0", ...rest }) {
  return (
    <div className="prefix-input">
      <span>₹</span>
      <input
        className="input num"
        inputMode="decimal"
        autoComplete="off"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ""))}
        {...rest}
      />
    </div>
  );
}

export function Seg({ value, options, onChange, label }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Switch({ checked, onChange, label }) {
  return (
    <span className="switch">
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-label={label} />
    </span>
  );
}

// ---------- display ----------
export function Money({ value, exact, className = "" }) {
  return <span className={`num ${className}`}>{money(value ?? 0, exact)}</span>;
}

export function Bar({ value, tone = "", label }) {
  const pct = Math.max(0, Math.min(1, value || 0)) * 100;
  return (
    <div className={`bar ${tone ? `bar-${tone}` : ""}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label={label}>
      <i style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Ring({ value, size = 64, stroke = 7, color = "var(--accent)", track = "var(--surface-3)", children }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value || 0));
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          style={{ transition: "stroke-dashoffset .7s cubic-bezier(.2,.8,.2,1)" }}
        />
      </svg>
      <div className="ring-label">{children}</div>
    </div>
  );
}

/** Fluent Emoji artwork, identical on every phone. Unknown emoji fall back to the system font. */
export function Emoji({ e, size = 20, label }) {
  const name = e ? EMOJI[e.replace(/️/g, "")] : null;
  if (!name) {
    return (
      <span className="emoji" style={{ fontSize: size * 0.9, lineHeight: 1 }} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : "true"}>
        {e}
      </span>
    );
  }
  return (
    <img
      className="emoji"
      src={`/emoji/${name}.svg`}
      width={size}
      height={size}
      alt={label ?? ""}
      aria-hidden={label ? undefined : "true"}
      loading="lazy"
      decoding="async"
      draggable="false"
    />
  );
}

export function Coin({ size = 18 }) {
  return <i className="coin" style={{ width: size, height: size }} aria-hidden="true" />;
}

export function Empty({ emoji, title, children }) {
  return (
    <div className="empty">
      <Emoji e={emoji} size={52} />
      <b>{title}</b>
      {children && <div className="small">{children}</div>}
    </div>
  );
}

export function Spinner({ label = "Loading" }) {
  return <div className="spinner" role="status" aria-label={label} />;
}

// ---------- celebration ----------
const BurstCtx = createContext(() => {});
export function BurstProvider({ children }) {
  const [bursts, setBursts] = useState([]);
  const fire = useCallback(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const id = Date.now();
    setBursts((b) => [...b, id]);
    setTimeout(() => setBursts((b) => b.filter((x) => x !== id)), 1800);
  }, []);
  return (
    <BurstCtx.Provider value={fire}>
      {children}
      {bursts.map((id) => (
        <Confetti key={id} />
      ))}
    </BurstCtx.Provider>
  );
}
export const useBurst = () => useContext(BurstCtx);

function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 60 }, (_, i) => ({
        left: Math.random() * 100,
        dx: `${(Math.random() - 0.5) * 220}px`,
        r: `${Math.random() * 720 - 360}deg`,
        delay: Math.random() * 0.25,
        color: ["#ff7a4d", "#f2bf4a", "#43c98a", "#7aa0ff", "#ff6b9a"][i % 5],
      })),
    [],
  );
  return (
    <div className="burst" aria-hidden="true">
      {pieces.map((p, i) => (
        <i key={i} style={{ left: `${p.left}%`, background: p.color, "--dx": p.dx, "--r": p.r, animationDelay: `${p.delay}s` }} />
      ))}
    </div>
  );
}

export function useAsync() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const run = useCallback(async (fn) => {
    setBusy(true);
    setError(null);
    try {
      return await fn();
    } catch (e) {
      setError(e);
      throw e;
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, error, setError, run };
}

export function ErrorNote({ error }) {
  if (!error) return null;
  return (
    <div className="alert alert-bad" role="alert">
      <AlertCircle size={18} />
      <span>{error.message}</span>
    </div>
  );
}
