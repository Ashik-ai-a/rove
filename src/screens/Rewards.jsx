import { Lock } from "lucide-react";
import { BADGES, COIN_RULES, LEVELS, SCRATCH_TABLE, STORE } from "../../shared/rewards.js";
import { patch, post } from "../api.js";
import { Bar, Coin, Emoji, useAsync, useToast } from "../ui.jsx";

const EARN = [
  ["🏦", "Move savings", `${COIN_RULES.sweepPer10} coin per ₹10 moved + a scratch card`],
  ["💳", "Pay a card statement in full, on time", `${COIN_RULES.cardPaidFull} coins + a scratch card`],
  ["⏰", "Pay a bill on or before its due date", `${COIN_RULES.billOnTime} coins`],
  ["🔥", "Keep your weekly streak", `${COIN_RULES.streakBonusPerWeek} × streak weeks (up to ${COIN_RULES.streakBonusCap})`],
  ["🎯", "Finish a weekly challenge", "40–120 coins"],
  ["🪙", "Round up a payment", `${COIN_RULES.roundupPayment} coins (up to ${COIN_RULES.roundupDailyCap} a day)`],
  ["↩️", "Get a failed payment refunded", `${COIN_RULES.disputeResolved} coins`],
  ["📈", "Record your first investment", `${COIN_RULES.firstInvestment} coins`],
];

const NOT_APPLICABLE = {
  billsOnTime: "No bills due this week — add bills in Scan & pay.",
  statementsFresh: "Add a credit card to unlock this one.",
  cardsHealthy: "Add a credit card to unlock this one.",
};

export function Rewards({ data, refresh, open }) {
  const { rewards, settings } = data;
  const { level, streak } = rewards;
  const toast = useToast();
  const { busy, run } = useAsync();
  const freezes = rewards.purchases.freeze ?? 0;
  const owned = new Set(rewards.owned);
  const totalWeight = SCRATCH_TABLE.reduce((n, r) => n + r.weight, 0);
  const earnedCount = rewards.badges.length;

  const buy = (item) =>
    run(async () => {
      await post(`/store/${item.id}`);
      toast(`${item.name} unlocked`);
      await refresh();
    }).catch((e) => toast(e.message, "bad"));
  const applyTheme = (theme) =>
    run(async () => {
      await patch("/me/settings", { theme });
      await refresh();
    }).catch((e) => toast(e.message, "bad"));
  const freeze = () =>
    run(async () => {
      await post("/streak/freeze");
      toast("Streak protected");
      await refresh();
    }).catch((e) => toast(e.message, "bad"));

  return (
    <div className="stack-lg">
      <section className="hero">
        <div className="row-between">
          <div className="row">
            <Emoji e={level.emoji} size={58} metal={level.metal} />
            <div>
              <p className="eyebrow">Level {level.index + 1} of {LEVELS.length}</p>
              <h1 className="h1" style={{ marginTop: 2 }}>{level.name}</h1>
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <p className="eyebrow">Coins</p>
            <p className="h1 num row" style={{ gap: 6, justifyContent: "flex-end", marginTop: 2 }}><Coin size={28} /> {rewards.balance.toLocaleString("en-IN")}</p>
          </div>
        </div>
        <div className="stack-sm" style={{ marginTop: 16 }}>
          <Bar value={level.progress} tone="gold" label="Level progress" />
          <p className="faint">
            {level.next ? `${level.toNext.toLocaleString("en-IN")} XP to ${level.next.name} — ${level.next.perk.toLowerCase()}` : "Top level reached. You're a Legend."}
          </p>
        </div>
        <div className="level-road" aria-label="Levels">
          {LEVELS.map((l, i) => (
            <div key={l.id} className="level-step" data-reached={i <= level.index} title={`${l.name}: ${l.perk}`}>
              <Emoji e={l.emoji} size={40} metal={l.metal} locked={i > level.index} />
              <span>{l.name.split(" ")[0]}</span>
            </div>
          ))}
        </div>
      </section>

      {rewards.scratch.length > 0 && (
        <button className="card row" style={{ textAlign: "left", borderColor: "var(--gold)" }} onClick={() => open("scratch", { id: rewards.scratch[0].id })}>
          <Emoji e="🎟️" size={48} />
          <span className="grow">
            <b>{rewards.scratch.length} scratch card{rewards.scratch.length > 1 ? "s" : ""} waiting</b>
            <br />
            <span className="faint">Earned by saving and paying in full. Tap to scratch.</span>
          </span>
        </button>
      )}

      <section className="card stack">
        <div className="row-between">
          <div className="row">
            <Emoji e="🔥" size={48} metal="bronze" />
            <div>
              <h2 className="h2 num">{streak.weeks}-week streak</h2>
              <p className="faint">{streak.activeThisWeek ? "Saved this week ✓" : "Move savings this week to keep it alive"}</p>
            </div>
          </div>
          <span className="tag tag-info"><Emoji e="❄️" size={14} /> {freezes}</span>
        </div>
        <p className="small muted">A week counts when you move any amount to savings. Weekly, not daily — life happens, and a streak shouldn't punish you for a quiet Tuesday.</p>
        {freezes > 0 && !streak.activeThisWeek && (
          <button className="btn btn-soft btn-sm" disabled={busy} onClick={freeze}>
            <Emoji e="❄️" size={16} /> Use a freeze for last week
          </button>
        )}
      </section>

      <section className="stack">
        <div className="section-head">
          <h2 className="h2">This week's challenges</h2>
          <span className="faint">New every Monday</span>
        </div>
        <div className="list">
          {rewards.challenges.map((c) => (
            <div key={c.id} className="list-item" style={{ alignItems: "flex-start" }}>
              <span className="list-icon"><Emoji e={c.done ? "✅" : c.emoji} size={26} /></span>
              <span className="grow stack-sm" style={{ minWidth: 0 }}>
                <span className="row-between">
                  <b className="small" style={{ textDecoration: c.done ? "line-through" : undefined }}>{c.title}</b>
                  <span className="tag tag-gold"><Coin size={14} /> {c.coins}</span>
                </span>
                {c.applicable ? (
                  <Bar value={c.progress / c.goal} tone={c.done ? "good" : "gold"} label={c.title} />
                ) : (
                  <span className="faint">{NOT_APPLICABLE[c.metric] ?? "Doesn't apply to you this week."}</span>
                )}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="stack">
        <div className="section-head">
          <h2 className="h2">Badges</h2>
          <span className="faint">{earnedCount} of {BADGES.length} earned</span>
        </div>
        <div className="badge-grid">
          {BADGES.map((b) => {
            const has = rewards.badges.includes(b.id);
            return (
              <div key={b.id} className="badge" data-locked={!has} title={b.blurb}>
                <span className="badge-art">
                  <Emoji e={b.emoji} size={56} metal={b.metal} locked={!has} />
                  {!has && <span className="badge-lock"><Lock size={11} strokeWidth={2.2} /></span>}
                </span>
                <b className="small">{b.name}</b>
                <span className="faint" style={{ fontSize: 11.5 }}>{has ? "Earned" : b.blurb}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="stack">
        <h2 className="h2">Spend your coins</h2>
        <div className="list">
          {STORE.filter((i) => i.cost > 0).map((item) => {
            const lockedByLevel = item.level && LEVELS.findIndex((l) => l.id === item.level) > level.index;
            const isTheme = item.kind === "theme";
            const themeId = item.id.replace("theme-", "");
            const has = isTheme && owned.has(item.id);
            return (
              <div key={item.id} className="list-item">
                <span className="list-icon"><Emoji e={item.emoji} size={26} /></span>
                <span className="grow" style={{ minWidth: 0 }}>
                  <span className="list-title" style={{ display: "block" }}>{item.name}</span>
                  <span className="list-sub" style={{ display: "block", whiteSpace: "normal" }}>
                    {lockedByLevel ? `Unlocks at ${LEVELS.find((l) => l.id === item.level).name}` : item.blurb}
                  </span>
                </span>
                {has ? (
                  settings.theme === themeId ? (
                    <button className="btn btn-soft btn-sm" disabled={busy} onClick={() => applyTheme("system")}>Using</button>
                  ) : (
                    <button className="btn btn-dark btn-sm" disabled={busy} onClick={() => applyTheme(themeId)}>Apply</button>
                  )
                ) : (
                  <button className="btn btn-soft btn-sm" disabled={busy || lockedByLevel || rewards.balance < item.cost} onClick={() => buy(item)}>
                    {lockedByLevel ? <Lock size={14} /> : <Coin size={16} />} {item.cost}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="stack">
        <h2 className="h2">How to earn</h2>
        <div className="list">
          {EARN.map(([e, a, b]) => (
            <div key={a} className="list-item">
              <span className="list-icon"><Emoji e={e} size={24} /></span>
              <span className="grow small"><b style={{ display: "block" }}>{a}</b><span className="faint">{b}</span></span>
            </div>
          ))}
        </div>
      </section>

      <section className="card-flat stack-sm">
        <h2 className="h3 row" style={{ gap: 8 }}><Emoji e="⚖️" size={22} /> Fair play</h2>
        <p className="small muted">
          Rove Coins have no cash value, can't be bought or transferred, and are never needed to use a money feature. You earn them for habits that leave you better off — never for spending more.
        </p>
        <p className="small muted row" style={{ gap: 8, alignItems: "flex-start" }}>
          <Emoji e="🎲" size={18} />
          <span>
            Scratch card odds: {SCRATCH_TABLE.map((r) => `${r.coins} coins ${Math.round((r.weight / totalWeight) * 100)}%`).join(" · ")}. Drawn on our server with a cryptographic random number generator.
          </span>
        </p>
      </section>
    </div>
  );
}
