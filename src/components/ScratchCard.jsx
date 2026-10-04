import { useEffect, useRef, useState } from "react";
import { post } from "../api.js";
import { Coin, Sheet, Spinner, useBurst } from "../ui.jsx";

const REASONS = { sweep: "Earned for moving savings", "card-full": "Earned for paying your card in full", welcome: "A welcome gift" };

export function ScratchSheet({ data, id, onClose, refresh }) {
  const card = data.rewards.scratch.find((s) => s.id === id);
  const [prize, setPrize] = useState(null);
  const [error, setError] = useState("");
  const [revealed, setRevealed] = useState(false);
  const canvas = useRef(null);
  const drawing = useRef(false);
  const burst = useBurst();

  // The server already drew the prize when the card was earned; claiming it here is idempotent.
  useEffect(() => {
    post(`/scratch/${id}`)
      .then((r) => setPrize(r.coins))
      .catch((e) => setError(e.message));
  }, [id]);

  useEffect(() => {
    const c = canvas.current;
    if (!c || prize == null) return;
    const rect = c.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    c.width = rect.width * dpr;
    c.height = rect.height * dpr;
    const ctx = c.getContext("2d");
    ctx.scale(dpr, dpr);
    const g = ctx.createLinearGradient(0, 0, rect.width, rect.height);
    g.addColorStop(0, "#d9a441");
    g.addColorStop(0.5, "#f5d78e");
    g.addColorStop(1, "#b9822a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, rect.width, rect.height);
    ctx.fillStyle = "rgba(60,40,0,.55)";
    ctx.font = "700 18px Lato, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Scratch here", rect.width / 2, rect.height / 2 + 6);
  }, [prize]);

  const finish = () => {
    if (revealed) return;
    setRevealed(true);
    burst();
    navigator.vibrate?.([20, 40, 20]);
  };

  const scratch = (e) => {
    if (!drawing.current || revealed) return;
    const c = canvas.current;
    const rect = c.getBoundingClientRect();
    const ctx = c.getContext("2d");
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(e.clientX - rect.left, e.clientY - rect.top, 22, 0, Math.PI * 2);
    ctx.fill();
    // Check how much is cleared every so often.
    if (Math.random() < 0.15) {
      const { data: px } = ctx.getImageData(0, 0, c.width, c.height);
      let clear = 0;
      for (let i = 3; i < px.length; i += 64) if (px[i] === 0) clear += 1;
      if (clear / (px.length / 64) > 0.45) finish();
    }
  };

  const close = async () => {
    await refresh();
    onClose();
  };

  return (
    <Sheet title="Scratch card" onClose={close}>
      <div className="stack" style={{ textAlign: "center" }}>
        <p className="muted small">{REASONS[card?.reason] ?? "Your reward"}</p>
        {error && <div className="alert alert-bad">{error}</div>}
        <div className="scratch">
          {prize == null && !error ? (
            <Spinner />
          ) : (
            <div className="scratch-prize">
              <Coin size={40} />
              <b className="num">{prize}</b>
              <span className="muted">Rove Coins</span>
            </div>
          )}
          {prize != null && !revealed && (
            <canvas
              ref={canvas}
              aria-label="Scratch to reveal"
              onPointerDown={(e) => {
                drawing.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                scratch(e);
              }}
              onPointerMove={scratch}
              onPointerUp={() => (drawing.current = false)}
            />
          )}
        </div>
        {!revealed ? (
          <button className="link-btn" onClick={finish} disabled={prize == null}>Reveal without scratching</button>
        ) : (
          <>
            <h3 className="h2">+{prize} coins added</h3>
            {data.rewards.scratch.length > 1 && <p className="faint">{data.rewards.scratch.length - 1} more waiting in Rewards.</p>}
            <button className="btn btn-primary btn-block" onClick={close}>Collect</button>
          </>
        )}
      </div>
    </Sheet>
  );
}
