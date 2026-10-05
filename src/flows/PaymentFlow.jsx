import { useMemo, useState } from "react";
import { Landmark, CreditCard, Sparkles, ShieldCheck, AlertTriangle } from "../icons.jsx";
import { CATEGORIES, cappedRoundUp, money, parseRupees, stepFor } from "../../shared/money.js";
import { isVpa } from "../../shared/upi.js";
import { post } from "../api.js";
import { Coin, Emoji, Field, Money, Sheet, Switch, useAsync, useBurst, useToast, ErrorNote } from "../ui.jsx";
import { UpiHandoff } from "../components/UpiHandoff.jsx";

const TITLES = { merchant: "Pay", p2p: "Send money", bill: "Pay bill", card_bill: "Pay card bill" };

/**
 * One flow for every outgoing payment. `preset` carries what we already know:
 * a scanned QR, a contact, a bill or a card.
 */
export function PaymentFlow({ data, preset = {}, onClose, onDone, manual: startManual = false }) {
  const kind = preset.kind ?? "merchant";
  const { settings, cards } = data;
  const [manual, setManual] = useState(startManual);
  const [payeeName, setPayeeName] = useState(preset.payeeName ?? "");
  const [payeeVpa, setPayeeVpa] = useState(preset.payeeVpa ?? "");
  const [amountText, setAmountText] = useState(preset.amount ? String(preset.amount / 100) : "");
  const [instrument, setInstrument] = useState(preset.instrument ?? "bank");
  const [cardId, setCardId] = useState(preset.cardId ?? cards.find((c) => c.network === "rupay")?.id ?? cards[0]?.id ?? null);
  const [category, setCategory] = useState(preset.category ?? null);
  const [note, setNote] = useState("");
  const [saveContact, setSaveContact] = useState(kind === "p2p" && !preset.contactId);
  const [date, setDate] = useState(data.today);
  const [step, setStep] = useState("details");
  const [handoff, setHandoff] = useState(null);
  const [result, setResult] = useState(null);
  const { busy, error, setError, run } = useAsync();
  const toast = useToast();
  const burst = useBurst();

  const amount = parseRupees(amountText);
  const fixedAmount = Boolean(preset.fixedAmount);
  const card = cards.find((c) => c.id === cardId);
  const roundupPreview = useMemo(() => {
    if (!amount || kind === "card_bill") return 0;
    if (instrument === "card" && !settings.roundupOnCard) return 0;
    return cappedRoundUp(amount, {
      step: stepFor(amount, settings),
      multiplier: settings.multiplier,
      monthlyCap: settings.monthlyCap,
      usedThisMonth: data.pot.roundupUsed,
    });
  }, [amount, instrument, kind, settings, data.pot.roundupUsed]);

  const vpaOk = manual ? true : isVpa(payeeVpa);
  const canPay = amount > 0 && vpaOk && (manual ? payeeName.trim() : true) && (instrument === "bank" || cardId);
  const cardOnUpiWarning = !manual && instrument === "card" && card && card.network !== "rupay";

  async function start(e) {
    e.preventDefault();
    if (!canPay) return;
    await run(async () => {
      const body = {
        kind,
        payeeName: payeeName.trim(),
        payeeVpa: payeeVpa.trim(),
        amount,
        note: note.trim(),
        category: category ?? undefined,
        instrument: kind === "card_bill" ? "bank" : instrument,
        cardId: kind === "card_bill" ? preset.cardId : instrument === "card" ? cardId : undefined,
        billId: preset.billId,
        raw: preset.raw,
        source: manual ? "manual" : "rove",
        date: manual ? date : undefined,
      };
      if (saveContact && kind === "p2p" && payeeName.trim() && isVpa(payeeVpa)) {
        await post("/contacts", { name: payeeName.trim(), vpa: payeeVpa.trim() }).catch(() => {});
      }
      const res = await post("/payments", body);
      if (manual) {
        finish({ status: "success", ...res });
      } else {
        setHandoff(res);
        setStep("handoff");
      }
    }).catch(() => {});
  }

  function finish(r) {
    setResult(r);
    setStep("done");
    if (r.status === "success") burst();
    onDone?.();
  }

  async function settle(status, utr) {
    await run(async () => {
      const res = await post(`/payments/${handoff.id}/status`, { status, utr });
      finish({ status, ...res });
    }).catch((e) => toast(e.message, "bad"));
  }

  const title = manual ? "Log a payment" : TITLES[kind];

  if (step === "handoff") {
    return (
      <Sheet title={title} onClose={onClose}>
        <UpiHandoff link={handoff.upiLink} amount={amount} payeeName={payeeName} payeeVpa={payeeVpa || preset.payeeVpa} busy={busy} onResult={settle} />
      </Sheet>
    );
  }

  if (step === "done") {
    return (
      <Sheet title="" onClose={onClose}>
        <Done result={result} amount={amount} payee={payeeName || payeeVpa} kind={kind} onClose={onClose} />
      </Sheet>
    );
  }

  return (
    <Sheet title={title} onClose={onClose}>
      <form className="stack" onSubmit={start}>
        {preset.merchant && (
          <div className="alert alert-info">
            <ShieldCheck size={18} />
            <span>
              Merchant QR. Your UPI app will show the bank-verified name — check it matches <b>{preset.payeeName || preset.payeeVpa}</b> before you enter your PIN.
            </span>
          </div>
        )}

        <div className="amount-input num" aria-label="Amount">
          <span>₹</span>
          <input
            inputMode="decimal"
            autoFocus={!fixedAmount}
            value={amountText}
            readOnly={fixedAmount}
            onChange={(e) => setAmountText(e.target.value.replace(/[^\d.]/g, ""))}
            placeholder="0"
            aria-label="Amount in rupees"
            style={{ width: `${Math.max(2, amountText.length + 1)}ch` }}
          />
        </div>
        {fixedAmount && <p className="faint" style={{ textAlign: "center", marginTop: -8 }}>Amount set by the QR code</p>}

        {!preset.lockPayee && kind !== "card_bill" && (
          <div className="stack-sm">
            <Field label={manual ? "Paid to" : "Name"}>
              {(p) => <input {...p} className="input" value={payeeName} onChange={(e) => setPayeeName(e.target.value)} placeholder={manual ? "Swiggy, auto, landlord…" : "Who are you paying?"} maxLength={60} />}
            </Field>
            {!manual && (
              <Field label="UPI ID" error={payeeVpa && !vpaOk ? "That doesn't look like a UPI ID (name@bank)" : null}>
                {(p) => (
                  <input
                    {...p}
                    className="input"
                    value={payeeVpa}
                    onChange={(e) => setPayeeVpa(e.target.value.trim())}
                    placeholder="name@okaxis, 98xxxxxx@ybl…"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    inputMode="email"
                  />
                )}
              </Field>
            )}
          </div>
        )}
        {preset.lockPayee && (
          <div className="card-flat row">
            <div className="grow">
              <div className="list-title">{payeeName || payeeVpa}</div>
              <div className="list-sub num">{payeeVpa || "No UPI ID saved"}</div>
            </div>
          </div>
        )}

        {kind !== "card_bill" && (
          <div className="stack-sm">
            <span className="h3" style={{ fontSize: 14 }}>Pay with</span>
            <div className="grid-2">
              <button type="button" className="card-flat row" style={{ border: instrument === "bank" ? "2px solid var(--accent)" : "2px solid transparent", textAlign: "left" }} onClick={() => setInstrument("bank")} aria-pressed={instrument === "bank"}>
                <Landmark size={20} />
                <span className="small"><b>Bank account</b><br /><span className="faint">UPI</span></span>
              </button>
              <button
                type="button"
                className="card-flat row"
                style={{ border: instrument === "card" ? "2px solid var(--accent)" : "2px solid transparent", textAlign: "left", opacity: cards.length ? 1 : 0.5 }}
                onClick={() => cards.length && setInstrument("card")}
                aria-pressed={instrument === "card"}
                disabled={!cards.length}
              >
                <CreditCard size={20} />
                <span className="small"><b>Credit card</b><br /><span className="faint">{cards.length ? "RuPay on UPI" : "Add a card first"}</span></span>
              </button>
            </div>
            {instrument === "card" && cards.length > 1 && (
              <select className="select" value={cardId ?? ""} onChange={(e) => setCardId(Number(e.target.value))} aria-label="Card">
                {cards.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nickname} ••{c.last4} ({c.network.toUpperCase()})
                  </option>
                ))}
              </select>
            )}
            {cardOnUpiWarning && (
              <div className="alert alert-warn">
                <AlertTriangle size={18} />
                <span>Only RuPay credit cards can pay over UPI. For a {card.network.toUpperCase()} card, pay by card at the shop and use “Log a payment” so Card Shield still counts it.</span>
              </div>
            )}
            {instrument === "card" && card && !cardOnUpiWarning && (
              <p className="faint">Card Shield will earmark this so your {card.nickname} bill can be paid in full.</p>
            )}
          </div>
        )}

        {kind !== "card_bill" && kind !== "bill" && (
          <div className="stack-sm">
            <span className="h3" style={{ fontSize: 14 }}>Category <span className="faint">(optional)</span></span>
            <div className="chips">
              {CATEGORIES.filter((c) => c.id !== "card").map((c) => (
                <button type="button" key={c.id} className="chip" aria-pressed={category === c.id} onClick={() => setCategory(category === c.id ? null : c.id)}>
                  <Emoji e={c.emoji} size={18} /> {c.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {manual && (
          <Field label="When">
            {(p) => <input {...p} type="date" className="input" value={date} max={data.today} onChange={(e) => setDate(e.target.value)} />}
          </Field>
        )}

        {!manual && kind !== "card_bill" && (
          <Field label="Note (optional)">
            {(p) => <input {...p} className="input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={50} placeholder="Shown in your UPI app" />}
          </Field>
        )}

        {kind === "p2p" && !preset.contactId && !manual && (
          <label className="row-between">
            <span className="small">Save to my contacts</span>
            <Switch checked={saveContact} onChange={setSaveContact} label="Save to my contacts" />
          </label>
        )}

        {roundupPreview > 0 && (
          <div className="alert alert-good">
            <Sparkles size={18} />
            <span>
              <b>+{money(roundupPreview, roundupPreview % 100 !== 0)}</b> round-up goes to your Future Pot
              {settings.multiplier > 1 ? ` (${settings.multiplier}x)` : ""}.
            </span>
          </div>
        )}
        {amount > 0 && roundupPreview === 0 && kind !== "card_bill" && data.pot.roundupUsed >= settings.monthlyCap && settings.monthlyCap > 0 && (
          <p className="faint">You've hit this month's round-up cap of {money(settings.monthlyCap)}. You can raise it in Settings.</p>
        )}

        <ErrorNote error={error} />
        <button className="btn btn-primary btn-block" disabled={!canPay || busy}>
          {busy ? "Preparing…" : manual ? "Save payment" : amount ? `Pay ${money(amount, amount % 100 !== 0)}` : "Enter an amount"}
        </button>
        {!manual && kind !== "card_bill" && (
          <button type="button" className="link-btn" onClick={() => { setManual(true); setError(null); }}>
            Already paid somewhere else? Log it instead
          </button>
        )}
      </form>
    </Sheet>
  );
}

function Done({ result, amount, payee, kind, onClose }) {
  const s = result.status;
  if (s === "debited_failed") {
    return (
      <div className="stack" style={{ textAlign: "center" }}>
        <div><Emoji e="🛟" size={64} /></div>
        <h3 className="h2">We'll help you get it back</h3>
        <p className="muted">
          Under RBI rules your bank must reverse a failed UPI debit by the next day, and pay you ₹100 for every day it's late. Rove is now tracking this in <b>Failed payments</b> with what to do at each step.
        </p>
        <button className="btn btn-primary btn-block" onClick={onClose}>Got it</button>
      </div>
    );
  }
  if (s === "failed") {
    return (
      <div className="stack" style={{ textAlign: "center" }}>
        <div><Emoji e="🙅" size={64} /></div>
        <h3 className="h2">Marked as not paid</h3>
        <p className="muted">No round-up was added. You can try again whenever you're ready.</p>
        <button className="btn btn-primary btn-block" onClick={onClose}>Done</button>
      </div>
    );
  }
  if (s === "pending") {
    return (
      <div className="stack" style={{ textAlign: "center" }}>
        <div><Emoji e="⏳" size={64} /></div>
        <h3 className="h2">Saved as pending</h3>
        <p className="muted">It's waiting on your Home screen. Update it once your UPI app shows the final status.</p>
        <button className="btn btn-primary btn-block" onClick={onClose}>Done</button>
      </div>
    );
  }
  return (
    <div className="stack" style={{ textAlign: "center" }}>
      <div><Emoji e="✅" size={64} /></div>
      <h3 className="h2">
        <Money value={amount} exact={amount % 100 !== 0} /> {kind === "card_bill" ? "paid to your card" : `to ${payee}`}
      </h3>
      {result.roundup > 0 ? (
        <div className="card-flat stack-sm">
          <p className="eyebrow">Future Pot</p>
          <p className="h2 good">+{money(result.roundup, result.roundup % 100 !== 0)} set aside</p>
          <p className="faint">It moves to your savings account the next time you tap “Move to savings”.</p>
        </div>
      ) : null}
      {result.coins > 0 && (
        <p className="tag tag-gold" style={{ justifySelf: "center" }}>
          <Coin size={16} /> +{result.coins} Rove Coins
        </p>
      )}
      <button className="btn btn-primary btn-block" onClick={onClose}>Done</button>
    </div>
  );
}
