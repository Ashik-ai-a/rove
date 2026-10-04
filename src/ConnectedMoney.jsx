import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowRight,
  Building2,
  Check,
  FileText,
  ShieldCheck,
  Sprout,
} from "lucide-react";
import { money, monthlySaved, parseMoney } from "./savings.js";
import { BankLookup } from "./PublicServices";
import { StatementBreakdown } from "./StatementBreakdown.jsx";
import {
  isValidDemoDate,
  runScheduledContribution,
  parseStatementCSV,
} from "./connections.js";

const TABS = [
  ["bank", "Bank & identity"],
  ["statements", "Statements"],
  ["autopay", "Autopay"],
  ["upi", "UPI"],
];
const EMPTY_CONNECTIONS = { bank: false, identity: false, upi: false };
const SAMPLE =
  'date,description,debit,credit\r\n2026-09-01,"Demo cafe, breakfast",125.50,\r\n2026-09-02,Demo metro,40,\r\n2026-09-03,Fictional allowance,,1000\r\n';

export function LoginScreen({ onEnter }) {
  const [step, setStep] = useState("phone"); // 'phone' | 'otp'
  const [phone, setPhone] = useState("9876543210");
  const [name, setName] = useState("Aarav");
  const [otp, setOtp] = useState(["8", "4", "9", "2", "0", "1"]);
  const [error, setError] = useState("");
  const [timer, setTimer] = useState(30);

  useEffect(() => {
    let interval;
    if (step === "otp" && timer > 0) {
      interval = setInterval(() => setTimer((t) => t - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [step, timer]);

  function handlePhoneSubmit(e) {
    e.preventDefault();
    const cleanPhone = phone.replace(/\D/g, "");
    if (cleanPhone.length !== 10) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }
    setError("");
    setStep("otp");
    setTimer(30);
  }

  function handleOtpSubmit(e) {
    e.preventDefault();
    const entered = otp.join("");
    if (entered.length < 6) {
      setError("Please enter the 6-digit OTP.");
      return;
    }
    onEnter(name.trim() || "Aarav Sharma");
  }

  return (
    <main className="connections-login" style={{ minHeight: "100svh" }}>
      <section
        className="connections-login-story"
        aria-labelledby="rove-welcome"
      >
        <p className="brand">
          rove<span className="brand-dot">.</span>
        </p>
        <p className="eyebrow">EFFORTLESS PAYMENTS</p>
        <h1 id="rove-welcome">
          Real progress.
          <br />
          On your terms.
        </h1>
        <p>
          Pay electricity, rent, recharge, send money to contacts, and watch your spare change grow into travel & gold.
        </p>
        <div className="connections-login-art" aria-hidden="true">
          <span className="login-sticker sticker-trip">
            🌴<small>OFFLINE FOR A BIT</small>
          </span>
          <span className="login-sticker sticker-laptop">
            ⚡<small>INSTANT BILLS</small>
          </span>
          <span className="login-sticker sticker-heart">
            🛟<small>ROOM TO BREATHE</small>
          </span>
        </div>
        <div className="connections-login-promises">
          <span>UPI 2.0 Simulation</span>
          <span>BBPS Bill Pay</span>
          <span>Automatic Round-ups</span>
        </div>
      </section>
      <section className="connections-login-card" aria-labelledby="rove-enter">
        <p className="eyebrow">FAST & SECURE LOGIN</p>
        <h2 id="rove-enter">
          {step === "phone" ? "Enter Mobile Number" : "Verify with OTP"}
        </h2>
        <p>
          {step === "phone"
            ? "Enter your 10-digit mobile number to access your Rove account."
            : `Enter the 6-digit code sent to +91 ${phone}.`}
        </p>

        {step === "phone" ? (
          <form onSubmit={handlePhoneSubmit}>
            <label className="field">
              <span>Your Name</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={30}
                placeholder="e.g. Aarav Sharma"
              />
            </label>

            <label className="field" style={{ marginTop: "12px" }}>
              <span>Indian Mobile Number (+91)</span>
              <div style={{ display: "flex", alignItems: "center", border: "1px solid #cbd5e1", borderRadius: "10px", overflow: "hidden", background: "#ffffff" }}>
                <span style={{ padding: "10px 12px", background: "#f1f5f9", fontWeight: 700, fontSize: "0.95rem" }}>🇮🇳 +91</span>
                <input
                  type="tel"
                  style={{ border: "none", outline: "none", padding: "10px 12px", width: "100%", fontSize: "1rem", fontWeight: 600 }}
                  value={phone}
                  maxLength={10}
                  placeholder="98765 43210"
                  onChange={(e) => {
                    setPhone(e.target.value.replace(/\D/g, ""));
                    setError("");
                  }}
                  required
                />
              </div>
            </label>

            {error && (
              <p role="alert" className="note warning" style={{ marginTop: "8px" }}>
                {error}
              </p>
            )}

            <button className="button full" type="submit" style={{ marginTop: "18px" }}>
              Get OTP <ArrowRight size={18} />
            </button>
          </form>
        ) : (
          <form onSubmit={handleOtpSubmit}>
            <div style={{ display: "flex", gap: "8px", justifyContent: "center", margin: "16px 0" }}>
              {otp.map((digit, i) => (
                <input
                  key={i}
                  type="text"
                  maxLength={1}
                  style={{ width: "42px", height: "48px", textAlign: "center", fontSize: "1.25rem", fontWeight: 800, border: "1.5px solid #cbd5e1", borderRadius: "8px" }}
                  value={digit}
                  onChange={(e) => {
                    const next = [...otp];
                    next[i] = e.target.value.slice(-1);
                    setOtp(next);
                  }}
                />
              ))}
            </div>

            <div style={{ textAlign: "center", marginBottom: "14px" }}>
              <button
                type="button"
                className="text-button"
                style={{ fontSize: "0.82rem" }}
                onClick={() => setOtp(["8", "4", "9", "2", "0", "1"])}
              >
                ✨ Demo Auto-fill OTP (849201)
              </button>
            </div>

            {error && (
              <p role="alert" className="note warning">
                {error}
              </p>
            )}

            <button className="button full" type="submit">
              Verify & Enter <ArrowRight size={18} />
            </button>

            <button
              type="button"
              className="text-button"
              style={{ width: "100%", marginTop: "10px", textAlign: "center" }}
              onClick={() => setStep("phone")}
            >
              Change Mobile Number
            </button>
          </form>
        )}

        <button
          className="button secondary full"
          style={{ marginTop: "12px" }}
          onClick={() => onEnter("Aarav Sharma")}
        >
          Skip & explore sample account
          <ArrowRight size={17} />
        </button>

        <p className="connections-fine-print">
          Everything here is a simulation. No real money moves.
        </p>
      </section>
    </main>
  );
}

// Modal content only. The caller owns the dialog, its heading and focus trap.
export function Connections({
  state,
  setState,
  notify,
  close,
  initialTab = "bank",
}) {
  const [tab, setTab] = useState(
    TABS.some(([key]) => key === initialTab) ? initialTab : "bank",
  );
  const id = useId();
  const connections = state.connections ?? EMPTY_CONNECTIONS;
  const [bankConsent, setBankConsent] = useState(false);
  const [identityConsent, setIdentityConsent] = useState(false);
  const [upiConsent, setUpiConsent] = useState(false);
  const [vpa, setVpa] = useState("corner-store@demo");
  const [preview, setPreview] = useState(null);
  const [statement, setStatement] = useState(null);
  const [fileError, setFileError] = useState("");
  const [reading, setReading] = useState(false);
  const importVersion = useRef(0);
  const fileInput = useRef(null);
  useEffect(
    () => () => {
      importVersion.current += 1;
    },
    [],
  );
  const [amount, setAmount] = useState(
    String((state.schedule?.amount ?? 50000) / 100),
  );
  const [day, setDay] = useState(String(state.schedule?.day ?? 10));
  const [goalId, setGoalId] = useState(
    state.schedule?.goalId ?? state.rules.goalId,
  );
  const [reviewConsent, setReviewConsent] = useState("");
  const [runDate, setRunDate] = useState(state.demoDate);
  const [scheduleMessage, setScheduleMessage] = useState("");
  const goal = state.goals.find((entry) => entry.id === goalId);
  const parsedAmount = parseMoney(amount);
  const validDraft =
    Number.isSafeInteger(parsedAmount) &&
    parsedAmount > 0 &&
    parsedAmount <= 1000000000 &&
    /^\d{1,2}$/.test(day) &&
    Number(day) >= 1 &&
    Number(day) <= 28 &&
    !!goal;
  const review = JSON.stringify([
    amount,
    day,
    goalId,
    goal?.name,
    state.rules.cap,
    state.rules.floor,
    connections.bank,
    connections.identity,
  ]);
  const reviewed = reviewConsent === review;

  function updateConnection(key, value) {
    setState((current) => ({
      ...current,
      connections: {
        ...EMPTY_CONNECTIONS,
        ...current.connections,
        [key]: value,
      },
      ...(!value && (key === "bank" || key === "identity") && current.schedule
        ? { schedule: { ...current.schedule, enabled: false } }
        : {}),
    }));
    if (key === "bank") setBankConsent(false);
    if (key === "identity") setIdentityConsent(false);
    if (key === "upi") setUpiConsent(false);
    notify(
      value
        ? "Demo fixture enabled locally. No real request was made."
        : key === "upi"
          ? "Demo UPI consent removed. The UPI simulator must now remain disabled."
          : "Demo connection removed. Related scheduled contributions are stopped; run history is retained.",
    );
  }

  async function importFile(event) {
    const file = event.target.files?.[0];
    const version = ++importVersion.current;
    setPreview(null);
    setFileError("");
    setReading(false);
    if (!file) return;
    if (file.size > 100000) {
      setFileError("Choose a CSV no larger than 100 kB (100,000 bytes).");
      return;
    }
    setReading(true);
    try {
      const text = await file.text();
      if (version !== importVersion.current) return;
      setPreview(parseStatementCSV(text));
    } catch (error) {
      if (version === importVersion.current)
        setFileError(
          error instanceof Error
            ? error.message
            : "Could not read this CSV. Try another file.",
        );
    } finally {
      if (version === importVersion.current) setReading(false);
    }
  }

  function deleteStatement() {
    importVersion.current += 1;
    setPreview(null);
    setStatement(null);
    setFileError("");
    setReading(false);
    if (fileInput.current) fileInput.current.value = "";
    notify("Imported statement and preview deleted from this session.");
  }

  function downloadSample() {
    const url = URL.createObjectURL(
      new Blob([SAMPLE], { type: "text/csv;charset=utf-8" }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "rove-fictional-statement.csv";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const displayedStatement = preview ?? statement;
  return (
    <div className="connections">
      <p className="note">
        <ShieldCheck size={18} />
        Local demo only. No bank, DigiLocker, identity service or payment
        provider is contacted. No real mandate or payment is created.
      </p>
      <div
        className="segmented four connections-tabs"
        role="tablist"
        aria-label="Money connections"
      >
        {TABS.map(([key, label], index) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`${id}-${key}-tab`}
            aria-controls={`${id}-${key}-panel`}
            aria-selected={tab === key}
            tabIndex={tab === key ? 0 : -1}
            className={tab === key ? "active" : ""}
            onClick={() => setTab(key)}
            onKeyDown={(event) => {
              if (
                !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)
              )
                return;
              event.preventDefault();
              const next =
                event.key === "Home"
                  ? 0
                  : event.key === "End"
                    ? TABS.length - 1
                    : (index +
                        (event.key === "ArrowRight" ? 1 : -1) +
                        TABS.length) %
                      TABS.length;
              setTab(TABS[next][0]);
              document.getElementById(`${id}-${TABS[next][0]}-tab`)?.focus();
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <section
        className="connections-panel"
        role="tabpanel"
        id={`${id}-${tab}-panel`}
        aria-labelledby={`${id}-${tab}-tab`}
        tabIndex={0}
      >
        {tab === "bank" && (
          <>
            <BankLookup />
            <div className="connections-section-heading">
              <p className="eyebrow">Two separate permissions</p>
              <h3>Connect a little confidence.</h3>
              <p>
                Try the connection journey with fictional fixtures. Neither step
                verifies a real person or account.
              </p>
            </div>
            <article className="connections-card">
              <div className="connections-card-heading">
                <Building2 size={24} />
                <h4>01 / Demo bank</h4>
                <span className="connections-status">
                  {connections.bank ? "Sample bank enabled" : "Not connected"}
                </span>
              </div>
              <p>
                ROVE Sandbox Bank / fictional savings account ending 0042. This
                fixture does not fetch a balance or statement.
              </p>
              {connections.bank ? (
                <button
                  className="button secondary"
                  type="button"
                  onClick={() => updateConnection("bank", false)}
                >
                  Disconnect demo bank
                </button>
              ) : (
                <>
                  <label className="connections-consent">
                    <input
                      type="checkbox"
                      checked={bankConsent}
                      onChange={(event) => setBankConsent(event.target.checked)}
                    />
                    I consent to enable this fictional bank fixture locally. No
                    real bank request will be sent.
                  </label>
                  <button
                    className="button"
                    type="button"
                    disabled={!bankConsent}
                    onClick={() => updateConnection("bank", true)}
                  >
                    Connect demo bank <ArrowRight size={16} />
                  </button>
                </>
              )}
            </article>
            <article className="connections-card">
              <div className="connections-card-heading">
                <ShieldCheck size={24} />
                <h4>02 / Demo identity</h4>
                <span className="connections-status">
                  {connections.identity
                    ? "Sample identity enabled"
                    : "Not completed"}
                </span>
              </div>
              <p>
                DigiLocker sandbox document fixture: fictional Demo Resident,
                masked fictional PAN <strong>XXXXX1234X</strong>. This is a
                local illustration, not a DigiLocker integration or real KYC
                verification.
              </p>
              {connections.identity ? (
                <button
                  className="button secondary"
                  type="button"
                  onClick={() => updateConnection("identity", false)}
                >
                  Remove demo identity
                </button>
              ) : (
                <>
                  <label className="connections-consent">
                    <input
                      type="checkbox"
                      checked={identityConsent}
                      onChange={(event) =>
                        setIdentityConsent(event.target.checked)
                      }
                    />
                    I separately consent to use this fictional document fixture.
                    No actual identifiers are requested and no real identity
                    request will be sent.
                  </label>
                  <button
                    className="button"
                    type="button"
                    disabled={!identityConsent}
                    onClick={() => updateConnection("identity", true)}
                  >
                    Complete demo identity <Check size={16} />
                  </button>
                </>
              )}
            </article>
            <p className="note">
              Disconnecting either step disables the demo schedule. Reconnecting
              does not re-enable it; review it again in Autopay.
            </p>
          </>
        )}
        {tab === "statements" && (
          <>
            <div className="connections-section-heading">
              <p className="eyebrow">A snapshot, not a live feed</p>
              <h3>See where the little things go.</h3>
              <p>
                Import a fictional or redacted CSV explicitly. Nothing uploads;
                rows stay in this window and are deleted when you close it.
              </p>
            </div>
            <p className="note warning">
              Source: user-imported CSV, not bank-verified. Historical rows may
              be stale and are not your current balance. This view never changes
              balances, transactions or saving rules and never initiates a
              debit.
            </p>
            <label className="field">
              <span>Choose statement CSV</span>
              <input
                ref={fileInput}
                type="file"
                accept=".csv,text/csv"
                onChange={importFile}
                aria-describedby={`${id}-csv-help`}
              />
              <small id={`${id}-csv-help`}>
                Up to 100 kB and 500 rows. Exact header:
                date,description,debit,credit. Dates: YYYY-MM-DD. Positive rupee
                amounts, up to two decimals. Fill only debit or credit.
                Duplicate rows are rejected.
              </small>
            </label>
            <div className="form-actions">
              <button
                className="button secondary"
                type="button"
                onClick={downloadSample}
              >
                Download fictional sample CSV
              </button>
              {(preview || statement || reading || fileError) && (
                <button
                  className="button secondary"
                  type="button"
                  onClick={deleteStatement}
                >
                  Delete imported data
                </button>
              )}
            </div>
            {reading && (
              <p role="status">Reading your selected file locally...</p>
            )}
            {fileError && (
              <p role="alert" className="note warning">
                {fileError}
              </p>
            )}
            {displayedStatement ? (
              <>
                <div className="connections-statement-heading">
                  <FileText size={22} />
                  <h4>
                    {preview
                      ? "Preview / not confirmed"
                      : "Confirmed / session only"}
                  </h4>
                </div>
                <div className="calculation">
                  <div>
                    <span>Rows in this snapshot</span>
                    <strong>{displayedStatement.rows.length}</strong>
                  </div>
                  <div>
                    <span>Total historical spend</span>
                    <strong>{money(displayedStatement.totalSpend)}</strong>
                  </div>
                  <div>
                    <span>Top spend category (estimated)</span>
                    <strong>
                      {displayedStatement.topCategory ?? "No debit rows"}
                    </strong>
                  </div>
                </div>
                <p className="connections-fine-print">
                  Categories are keyword estimates. Credits are not a verified
                  income or available balance. Descriptions below are displayed
                  only as text.
                </p>
                <StatementBreakdown
                  key={displayedStatement.rows
                    .map((r) => r.date + r.description)
                    .join("|")}
                  statement={displayedStatement}
                />
                <div
                  className="connections-table-wrap"
                  style={{ overflowX: "auto" }}
                  role="region"
                  aria-label="Statement rows"
                  tabIndex={0}
                >
                  <table className="connections-table">
                    <caption>
                      {preview ? "Preview" : "Session statement"}: imported
                      historical rows
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Date</th>
                        <th scope="col">Description</th>
                        <th scope="col">Category</th>
                        <th scope="col">Debit</th>
                        <th scope="col">Credit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {displayedStatement.rows.map((row, index) => (
                        <tr key={index}>
                          <td>{row.date}</td>
                          <td style={{ overflowWrap: "anywhere" }}>
                            {row.description}
                          </td>
                          <td>{row.category}</td>
                          <td>{row.debit ? money(row.debit) : "-"}</td>
                          <td>{row.credit ? money(row.credit) : "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {preview && (
                  <div className="form-actions">
                    <button
                      className="button"
                      type="button"
                      onClick={() => {
                        setStatement(preview);
                        setPreview(null);
                        notify(
                          "Statement confirmed for this session only. No balance or transaction changed.",
                        );
                      }}
                    >
                      Confirm session import
                    </button>
                    <button
                      className="button secondary"
                      type="button"
                      onClick={() => {
                        setPreview(null);
                        if (fileInput.current) fileInput.current.value = "";
                      }}
                    >
                      Discard preview
                    </button>
                  </div>
                )}
              </>
            ) : (
              !reading && (
                <div className="connections-empty">
                  <FileText size={32} />
                  <h4>No statement in this session</h4>
                  <p>
                    Start with the fictional sample. You choose what to bring in
                    and when to delete it.
                  </p>
                </div>
              )
            )}
          </>
        )}
        {tab === "autopay" && (
          <>
            <div className="connections-section-heading">
              <p className="eyebrow">A monthly nudge, on your terms</p>
              <h3>Give your goal a standing date.</h3>
              <p>
                Configure a local demo schedule, not a bank mandate. It only
                runs when you press the contribution button; there is no
                background autopay.
              </p>
            </div>
            <p className="connections-status">
              {state.schedule?.enabled
                ? "Demo schedule enabled"
                : "Demo schedule disabled"}
              {state.paused ? " / all saving paused" : ""}
            </p>
            {(!connections.bank || !connections.identity) && (
              <p className="note warning">
                Both the demo bank and separate demo identity must be completed
                before enabling.{" "}
                <button
                  type="button"
                  className="text-button"
                  onClick={() => setTab("bank")}
                >
                  Review connections
                </button>
              </p>
            )}
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (
                  !validDraft ||
                  !reviewed ||
                  !connections.bank ||
                  !connections.identity
                ) {
                  setScheduleMessage(
                    "Complete connections and consent to the exact schedule shown.",
                  );
                  return;
                }
                setState((current) => {
                  if (
                    !current.connections?.bank ||
                    !current.connections?.identity ||
                    current.rules.cap !== state.rules.cap ||
                    current.rules.floor !== state.rules.floor ||
                    !current.goals.some((entry) => entry.id === goalId)
                  )
                    return current;
                  return {
                    ...current,
                    schedule: {
                      enabled: true,
                      amount: parsedAmount,
                      day: Number(day),
                      goalId,
                      lastRun: current.schedule?.lastRun ?? null,
                    },
                  };
                });
                setReviewConsent("");
                setScheduleMessage(
                  "Demo schedule reviewed and saved. Run it manually when due.",
                );
                notify("Demo schedule saved. No real mandate was created.");
              }}
            >
              <div className="form-grid">
                <label className="field">
                  <span>Monthly amount (INR)</span>
                  <input
                    inputMode="decimal"
                    value={amount}
                    onChange={(event) => {
                      setAmount(event.target.value);
                      setReviewConsent("");
                    }}
                    required
                  />
                  <small>
                    Positive amount, up to two decimals. Maximum INR 10,000,000.
                  </small>
                </label>
                <label className="field">
                  <span>Day of each month</span>
                  <input
                    type="number"
                    min="1"
                    max="28"
                    step="1"
                    value={day}
                    onChange={(event) => {
                      setDay(event.target.value);
                      setReviewConsent("");
                    }}
                    required
                  />
                </label>
              </div>
              <label className="field">
                <span>Destination goal</span>
                <select
                  value={goalId}
                  onChange={(event) => {
                    setGoalId(event.target.value);
                    setReviewConsent("");
                  }}
                >
                  {state.goals.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="calculation">
                <div>
                  <span>Requested monthly contribution</span>
                  <strong>
                    {validDraft
                      ? money(parsedAmount)
                      : "Enter a valid amount and day"}
                  </strong>
                </div>
                <div>
                  <span>Source</span>
                  <strong>Demo spending balance / Sandbox Bank 0042</strong>
                </div>
                <div>
                  <span>Destination</span>
                  <strong>{goal?.name ?? "Choose a goal"}</strong>
                </div>
                <div>
                  <span>Monthly saving cap, shared with round-ups</span>
                  <strong>{money(state.rules.cap * 100)}</strong>
                </div>
                <div>
                  <span>Minimum spending balance buffer</span>
                  <strong>{money(state.rules.floor * 100)}</strong>
                </div>
                <div>
                  <span>Already saved this demo month</span>
                  <strong>{money(monthlySaved(state))}</strong>
                </div>
              </div>
              <label className="connections-consent">
                <input
                  type="checkbox"
                  checked={reviewed}
                  disabled={
                    !validDraft || !connections.bank || !connections.identity
                  }
                  onChange={(event) =>
                    setReviewConsent(event.target.checked ? review : "")
                  }
                />
                I reviewed this amount, source, destination, day, monthly cap
                and balance buffer. I consent to this local monthly simulation
                only; limits may reduce or block it. No real debit request will
                be sent.
              </label>
              <div className="form-actions">
                <button
                  className="button"
                  type="submit"
                  disabled={
                    !validDraft ||
                    !reviewed ||
                    !connections.bank ||
                    !connections.identity
                  }
                >
                  Enable reviewed demo schedule
                </button>
                {state.schedule?.enabled && (
                  <button
                    className="button secondary"
                    type="button"
                    onClick={() => {
                      setState((current) => ({
                        ...current,
                        schedule: { ...current.schedule, enabled: false },
                      }));
                      setReviewConsent("");
                      setScheduleMessage(
                        "Demo schedule disabled. Execution history retained.",
                      );
                      notify("Demo schedule stopped. No real mandate existed.");
                    }}
                  >
                    Disable schedule
                  </button>
                )}
              </div>
            </form>
            <div className="connections-card">
              <h4>Run the saved schedule</h4>
              <p>
                {state.schedule
                  ? `${money(state.schedule.amount)} on or after day ${state.schedule.day}, to ${state.goals.find((entry) => entry.id === state.schedule.goalId)?.name ?? "a missing goal"}.`
                  : "Enable a reviewed schedule first."}{" "}
                Unsaved form edits do not change the saved schedule.
              </p>
              <label className="field">
                <span>Contribution demo date</span>
                <input
                  type="date"
                  min={state.demoDate}
                  value={runDate}
                  onChange={(event) => setRunDate(event.target.value)}
                />
                <small>
                  On or after {state.demoDate} and the latest transaction. A
                  successful run advances the demo date.
                </small>
              </label>
              <button
                className="button"
                type="button"
                disabled={
                  !state.schedule?.enabled ||
                  !connections.bank ||
                  !connections.identity ||
                  state.paused ||
                  !isValidDemoDate(runDate) ||
                  runDate < state.demoDate
                }
                onClick={() => {
                  const result = runScheduledContribution(state, runDate);
                  if (!result.error) setState(result.state);
                  setScheduleMessage(result.reason);
                  notify(result.reason);
                }}
              >
                Run due demo contribution
              </button>
            </div>
            {scheduleMessage && (
              <p className="note" role="status">
                {scheduleMessage}
              </p>
            )}
            <p className="note">
              At most one positive scheduled contribution per calendar month,
              across all goals. Failed attempts can retry. A reduced
              contribution uses that month's occurrence. Reversing it, editing
              or disabling the schedule does not reset run history. Missed
              months are not backfilled.
            </p>
            <p className="connections-fine-print">
              Completed demo months:{" "}
              {state.scheduleRuns?.length
                ? state.scheduleRuns.join(", ")
                : (state.schedule?.lastRun ?? "None")}
            </p>
          </>
        )}
        {tab === "upi" && (
          <>
            <div className="connections-section-heading">
              <p className="eyebrow">Practice, not a payment</p>
              <h3>A familiar flow. Fictional all the way.</h3>
              <p>
                Choose a fixed fictional VPA for illustration. This does not
                link a UPI account, verify a recipient or connect to a PSP.
              </p>
            </div>
            <label className="field">
              <span>Fictional recipient fixture</span>
              <select
                value={vpa}
                disabled={connections.upi}
                onChange={(event) => {
                  setVpa(event.target.value);
                  setUpiConsent(false);
                }}
              >
                <option value="corner-store@demo">corner-store@demo</option>
              </select>
            </label>
            <div className="connections-upi-fixture">
              <span className="eyebrow">Not a payment address to use</span>
              <strong>{vpa}</strong>
              <p>Text-only fixture. No live QR, app intent or payment link.</p>
            </div>
            <p className="connections-status">
              {connections.upi
                ? "Demo UPI simulator consent enabled"
                : "Demo UPI simulator not enabled"}
            </p>
            {connections.upi ? (
              <button
                type="button"
                className="button secondary"
                onClick={() => updateConnection("upi", false)}
              >
                Disconnect demo UPI
              </button>
            ) : (
              <>
                <label className="connections-consent">
                  <input
                    type="checkbox"
                    checked={upiConsent}
                    onChange={(event) => setUpiConsent(event.target.checked)}
                  />
                  I consent to enable the local UPI simulator using fictional
                  fixtures only. No real PSP, UPI request or transfer is
                  involved.
                </label>
                <button
                  type="button"
                  className="button"
                  disabled={!upiConsent}
                  onClick={() => updateConnection("upi", true)}
                >
                  Enable demo UPI simulator
                </button>
              </>
            )}
            <p className="note">
              This permission only sets the demo UPI flag. The recipient choice
              is illustrative and session-only; it is not a payment instruction
              or a saved account.
            </p>
          </>
        )}
      </section>
      <div className="form-actions connections-footer">
        <button className="button secondary" type="button" onClick={close}>
          Done
        </button>
        <small>Demo only. You stay in control.</small>
      </div>
    </div>
  );
}
