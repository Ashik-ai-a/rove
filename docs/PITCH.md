# Rove — investment thesis

**Payments that pay your future.** Rove turns everyday UPI and credit-card payments into real savings, keeps credit cards interest-free, and rewards the habits that build wealth.

---

## 1. The problem (in rupees, not slogans)

**UPI made paying invisible.** India processed **24.07 billion UPI payments worth ₹29.37 lakh crore in September 2026** — about 802 million a day, an average of roughly ₹1,220 each ([NPCI via DD News](https://ddnews.gov.in/en/upi-transactions-surge-23-to-24-07-billion-in-september-npci/), [Outlook Money](https://www.outlookmoney.com/banking/upi-processes-2407-billion-transactions-worth-rs-2937-lakh-crore-in-september)). The friction that used to make people notice spending is gone. Salaried users routinely tell us the same sentence: *"Salary comes on the 1st, it's gone by the 20th, and I don't know where."*

**Credit cards are mainstream — and expensive when misused.** There were **124.05 million credit cards outstanding in August 2026** ([Business Standard on RBI data](https://www.business-standard.com/amp/finance/news/credit-card-spends-fall-2-8-to-2-02-trillion-in-august-shows-rbi-data-126092401492_1.html)) and monthly card spend has held around **₹2 trillion** ([Business Standard](https://www.business-standard.com/finance/news/credit-card-monthly-spends-above-2-trillion-for-third-straight-month-126082501295_1.html)). Paying only the "minimum due" triggers interest of roughly 3.5–3.75% a month plus 18% GST, backdated to the purchase date. Rove's own calculator shows ₹18,640 paid off at the minimum takes ~20 years and costs ~₹87,000 in interest.

**Failed payments quietly cost people money.** When a UPI debit fails, RBI's Turn-Around-Time rules (DPSS.CO.PD No.629/02.01.014/2019-20) require reversal by T+1 and **₹100/day compensation** after that. Almost nobody tracks or claims it.

**Savings sit idle.** Money that does get saved often stays in a savings account, losing to inflation, because "investing" feels like a separate, intimidating project.

## 2. Why existing apps don't solve it

| | What they do well | What's missing |
|---|---|---|
| **CRED** | Rewards for paying card bills; premium brand | Rewards the *act* of paying, not paying *in full*; no savings loop |
| **Round-up / gold apps (e.g. Jar)** | Habit-forming micro-saving | Savings locked into one asset (gold) inside the app's custody; nothing for credit cards |
| **UPI apps (GPay, PhonePe, Paytm)** | Payments | Designed to make spending easier, not to save |
| **Neobanks** | Nice dashboards | Require switching your bank account |

## 3. The product — and the honesty test we put it through

Rove is a PWA (installable on Android and iPhone) with a real backend. We asked of every feature: *would this still help if there were no points?* Anything that failed was cut.

1. **Pay through Rove.** Scan any UPI QR or pay a UPI ID. Rove opens the user's own UPI app with payee and amount prefilled (merchant signatures preserved). The UPI PIN is only ever entered there.
2. **Round-ups that are true.** Each confirmed payment rounds up to the next ₹10/₹50/₹100 (×1–5). The spare change is *set aside* — and labelled as a promise — until one tap **moves it to the user's own savings account by UPI**. Only moved money counts as saved. We never invent savings (an exact ₹100 payment rounds up by ₹0).
3. **Pay yourself first.** On payday Rove prompts a % of income into the pot. We say plainly that round-ups are the on-ramp; payday saving is what builds wealth.
4. **Card Shield.** Every card spend is earmarked: Rove shows how much to keep untouched in the bank so the statement is paid **in full**. Due dates, utilization (kept under 30%), and the real cost of the minimum-due trap. Pay-in-full earns the biggest reward in the app.
5. **Bills that never go late.** Rent, power, broadband, EMIs: due-date tracking, scan-the-bill-QR payment, and a calendar file so reminders work even when Rove is closed.
6. **Failed-payment rights.** Mark "money debited, payment failed" and Rove tracks the RBI deadline, computes the compensation owed, walks through escalation (UPI app → bank/NPCI → RBI Ombudsman) and drafts the complaint.
7. **Grow.** Live AMFI NAVs and real 1/3/5-year CAGR for any mutual fund; users record what they buy and Rove tracks live value beside their goals. A "Future You" projection shows nominal *and* inflation-adjusted outcomes with stated assumptions.
8. **Gamification that rewards the right things.** Coins, six levels, weekly (not daily) streaks with freezes, weekly challenges, badges, scratch cards with **published odds** drawn by a server-side cryptographic RNG. Coins have no cash value and are never needed for a money feature. Deliberately excluded: challenges that reward *not logging* spend — they'd pay people to hide the truth.
9. **Rove Habits Score (300–900).** Bills on time, cards paid in full, utilization, emergency cushion, consistency — clearly labelled as *not* a bureau score.

**Trust by design:** Rove never holds money, never asks for UPI PIN, card number, CVV, OTP or net-banking passwords. Only a card's last four digits are stored (full numbers are rejected server-side). Users can export all data or delete their account at any time.

## 4. What's real today vs. what needs partners

| Capability | Today | Needs |
|---|---|---|
| UPI payments (QR, UPI ID, bills with a UPI ID, card bills to issuer UPI IDs) | **Real** via UPI intent / QR | — |
| Moving round-ups to savings | **Real** UPI transfer, user-confirmed | Auto-sweep via UPI AutoPay needs a PA / bank partner |
| Knowing a payment succeeded | User confirms (web apps can't read UPI results) | PSP/TPAP partnership, or Account Aggregator data |
| Spends made outside Rove | Statement CSV import, manual logging | **Account Aggregator** FIU access (via Setu / Finvu / OneMoney-style partner) |
| Bill fetch & BBPS payments | UPI to biller's ID | BBPS operating-unit partner |
| Fund data, returns, holdings value | **Real** (AMFI NAV via mfapi.in) | — |
| Investing from inside Rove | Not offered | ARN (distribution) or RIA, plus BSE StAR MF / MFU |
| Login | Phone + 6-digit PIN (hashed, lockout) | SMS OTP provider to verify phone ownership |

None of today's features require Rove to hold funds, so none require a payments licence. Each "needs" row is a known, buyable partnership — the roadmap below sequences them.

## 5. Business model (hypotheses to validate, not promises)

1. **Brand-funded rewards** (CRED's proven model): coin redemptions funded by merchants who want high-intent, financially disciplined customers.
2. **Credit-card and savings-account referrals**, gated by the Habits Score so Rove only recommends products to people likely to use them well — aligning revenue with user outcomes.
3. **Rove Plus subscription**: automated sweeps (once AutoPay is live), family/shared goals, higher multipliers, advanced card analytics.
4. **Investment layer** (later, licensed): execution-only direct plans or advisory, priced transparently. We will not push regular plans for trail commissions — the app already tells users direct plans cost less.

## 6. The metrics that prove it isn't a gimmick

| Metric | Why it matters |
|---|---|
| **Sweep rate** — % of set-aside round-ups actually moved | The "is it real?" number. Set-aside money that never moves is a vanity metric. |
| ₹ moved per active user per month | Real savings created |
| Card statements paid in full, on time | Interest avoided |
| Bills paid on time | Late fees avoided |
| D30 / D90 retention, weekly streak length | Habit formation |
| Compensation recovered on failed payments | Tangible money back |

## 7. Roadmap

- **Now (this build):** PWA, accounts, payments via UPI intent, true round-ups and sweeps, Card Shield, bills, failed-payment tracker, live fund data, full gamification, data export/delete.
- **Next 3 months:** HTTPS deployment, SMS OTP, closed beta with 200 salaried users, measure sweep rate; Android wrapper (TWA) for Play Store presence.
- **3–9 months:** Account Aggregator integration for automatic spend capture; UPI AutoPay auto-sweeps via a partner; BBPS bill fetch; first brand rewards.
- **9–18 months:** Investing via a licensed partner; Plus subscription; Habits-Score-gated referrals.

## 8. Risks we're watching

- **Confirmation friction:** users may not confirm payment results. Mitigation: confirm-on-return prompts, AA data later.
- **UPI app restrictions:** some UPI apps limit prefilled-amount payments to personal UPI IDs. Mitigation: copy-ID and QR fallbacks; merchant QRs pass through untouched.
- **Regulatory change** on prize-like mechanics: coins are non-monetary; scratch-card odds are published; no paid entry.
- **Competition** from incumbents adding round-ups. Rove's edge is the combination — own-account savings, card health and payment rights in one honest loop.

---

*Market figures cited from NPCI and RBI data as reported by the linked publications. Projections in the app are illustrative and labelled as such. Mutual fund investments are subject to market risks.*
