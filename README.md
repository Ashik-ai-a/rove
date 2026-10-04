# Rove

**Spend like you do. Save like you mean it.**

Rove turns everyday UPI and credit-card payments into real savings, keeps credit cards interest-free, and rewards the habits that build wealth. It's an installable web app (PWA) for Android and iPhone with a Node.js + SQLite backend.

For the problem, product thesis, business model and regulatory path, see **[docs/PITCH.md](docs/PITCH.md)**.

## What it does

| | |
|---|---|
| **Scan & pay** | Scan any UPI QR (camera or photo) or pay a UPI ID. Rove opens the user's own UPI app (GPay, PhonePe, Paytm, BHIM, bank apps) with payee and amount filled in; on desktop it shows a QR to scan with a phone. Merchant QR signatures are passed through untouched. |
| **Smart round-ups** | Round-ups scale with the person (student, professional, business owner, HNI) and the payment size, or use a fixed ₹10–₹1,000 step, ×1–5, with a monthly cap. |
| **Move to savings** | Set-aside round-ups and payday savings move by a real UPI transfer to the user's **own** savings account. Only moved money counts as saved. |
| **Card Shield** | Credit cards (last 4 digits only): statement, due date, utilization, the amount to keep aside to pay in full, the cost of the minimum-due trap, and pay-in-full rewards. RuPay credit cards can pay UPI QRs. |
| **Bills** | Monthly bills with due-date status, scan-the-bill-QR payment, on-time rewards, and an `.ics` calendar export with alarms. |
| **Failed payments** | RBI T+1 reversal deadline, ₹100/day compensation owed, an escalation path and a ready-to-send complaint. |
| **Grow** | Goals, live AMFI NAVs and 1/3/5-year CAGR for any mutual fund, recorded holdings valued live, and an inflation-adjusted "Future you" projection. |
| **Rewards** | Coins, 6 levels, weekly streaks with freezes, weekly challenges, 12 badges, scratch cards with published odds (server-side crypto RNG), a coin store with unlockable themes, and a 300–900 Habits Score. |
| **Onboarding** | Four quick questions (who you are, income range, biggest money worry, how serious) build a personal plan; Home then shows a "next best step" for that worry. |

## Run locally

Requires **Node.js 22.5+** (uses the built-in `node:sqlite`). On Windows PowerShell, use `npm.cmd` instead of `npm`.

```bash
npm install
```

```bash
npm run dev
```

Open http://127.0.0.1:5173. This starts the API on port 3001 and Vite on 5173 (Vite proxies `/api`). Data is stored in `data/rove.db`.

Try **Explore a sample account first** on the landing page for a lived-in account with six weeks of history (deleted after 24 hours), or create a real account with a mobile number and a 6-digit PIN.

To test on a phone on the same Wi-Fi, run `npm run dev:phone` and open the Network URL Vite prints. Camera scanning needs HTTPS or localhost, so on a LAN IP use the photo upload instead.

## Tests

```bash
npm test
```

```bash
npm run test:e2e
```

`npm test` runs unit tests for all money rules (round-ups, cards, bills, RBI TAT, rewards, fund maths, UPI parsing, statement import) and API tests (auth and lockout, CSRF, isolation between users, the full pay → round-up → sweep → rewards loop, card and bill flows, import de-duplication, export and deletion). `npm run test:e2e` drives the real app in Chromium at phone and desktop sizes (install browsers first with `npx playwright install chromium`).

## Production

```bash
npm run build
```

```bash
NODE_ENV=production PORT=3001 node server/index.js
```

The Node server serves the built app from `dist/` and the API on the same origin, with gzip, long-lived caching for hashed assets and a strict Content-Security-Policy. Put it behind HTTPS (a reverse proxy or a platform like Render, Railway or Fly.io) and keep `data/` on a persistent disk.

| Variable | Default | Purpose |
|---|---|---|
| `PORT` / `HOST` | `3001` / `127.0.0.1` | Listener. Use `HOST=0.0.0.0` in containers. |
| `NODE_ENV=production` | — | Secure cookies and HSTS |
| `DATABASE_FILE` | `data/rove.db` | SQLite file location |
| `TRUST_PROXY=1` | off | Use `X-Forwarded-For`/`-Host` from your proxy for rate limits and origin checks |
| `PUBLIC_ORIGIN` | — | Extra allowed origin(s), comma-separated, e.g. `https://rove.example.com` |

## Architecture

```
shared/    Pure, tested money rules used by both server and browser
           money (round-ups, personas), cards, bills, disputes (RBI TAT),
           rewards, returns (CAGR, projections), upi (QR parse/links), statement (CSV import)
server/    node:http API + static server
           app.js (routes, CSRF, rate limits, CSP), service.js (all domain operations),
           auth.js (scrypt PINs, sessions, lockout), db.js (SQLite schema), mf.js (AMFI NAV client),
           demo.js (sample account)
src/       React 19 app: screens/ (5 tabs + landing + onboarding), flows/ (pay, move to savings),
           sheets/ (forms, details, profile), components/ (scanner, UPI hand-off, scratch card)
src/glyphs.jsx  Rove's icon system: line icons in six brand tones, metal medallions for badges
                and levels, and the minted Rove coin. No emoji are rendered anywhere.
```

**Money:** every amount is integer paise. **Security:** PINs hashed with scrypt; 5 wrong PINs lock the account for 15 minutes; sessions are random 256-bit tokens stored as SHA-256 hashes in HttpOnly SameSite cookies; every write requires an `X-Rove` header plus a same-origin check; full card numbers are rejected server-side; users can export or delete all their data.

## What's real and what needs partners

Payments, savings transfers, QR scanning, fund data and all tracking are real today. A web app cannot read a UPI app's result, so users confirm each payment. Automatic spend capture (Account Aggregator), automatic sweeps (UPI AutoPay), BBPS bill fetch, investing from inside the app, and SMS OTP all need partner integrations. The table and roadmap in [docs/PITCH.md](docs/PITCH.md#4-whats-real-today-vs-what-needs-partners) cover each one.

The original prototype's documents are kept in [docs/archive](docs/archive).
