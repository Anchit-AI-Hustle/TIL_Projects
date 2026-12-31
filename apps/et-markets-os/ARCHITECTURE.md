# ET Markets OS Architecture

Adaptive multi-asset investing, trading, learning, and intelligence platform built inside `TIL_Projects` (`apps/et-markets-os`) on top of live Economic Times data APIs.

## 1. System Overview

- **Frontend:** Next.js App Router (React 19, Tailwind CSS v4) mounted at `/et-markets-os` and `/et-markets-os/pitch`.
- **Backend:** Next.js Route Handlers under `/api/et/*` with browser headers, CORS, 45-60s TTL caching, in-flight request deduplication, and structured fallback snapshots.
- **Persistence:** Atomic JSON-file store (`.data/et-markets-os.json`, configurable via `ET_OS_DATA_DIR`) keyed by an anonymous HttpOnly visitor cookie. Stores user tier, mode, assets, watchlist, custom alerts, alert delivery history, paper trades, virtual SIPs, learning streak, notification hygiene settings, and subscription trial state.
- **Live Upstream Data:**
  - Live NSE/BSE equity quotes, 52W ranges, volume, and beta from `json.bselivefeeds.indiatimes.com/ET_Community/companypagedata`.
  - Live multi-asset news across 9 Economic Times RSS sections (`economictimes.indiatimes.com/rssfeeds/*.cms`).
  - Reference snapshot fallback for fundamentals and macro indices when `etmarketsapis.indiatimes.com` is unreachable, clearly labelled in every API response and the API Bridge modal.

## 2. 10-Module-to-Purpose Blueprint

| # | Module | User Purpose (What the User Gets) | Business Purpose (Growth KPI) |
| :--- | :--- | :--- | :--- |
| 1 | 30-Second Adaptive Onboarding & Tier Switcher | Classifies user into Beginner, Amateur, Pro, or Godmode + Investor/Trader + preferred assets to configure the entire OS instantly. | Activation & Day-1 Retention: Eliminates overwhelm for beginners and removes fluff for pros from second 1. |
| 2 | Personalized Multi-Asset News & Data Feed | Unified stream across Equities, F&O, Mutual Funds, ETFs, IPOs, Bonds/NPS, Commodities, Forex, US Stocks, and Crypto rewritten in real time to match skill level. | Daily Active Usage (DAU) & Habit Loop: Replaces juggling 3-4 apps every morning. |
| 3 | AI Techno-Fundamental Screener + Inline ETStockIQ Side-Panel | Natural-language + boolean screener with CSV/JSON export and a non-blocking slide-over showing ETStockIQ 10-Second Story, Management Watch, Bull/Bear, and Trader Levels. | Core Utility & Subscription Purchase: High-intent research workflow converting Free users to Unified ET Prime. |
| 4 | Custom Price, Screener & Proactive News Agents | Price-cross alerts, screener-entry alerts, and 1-line boolean news agents delivered via In-App, Push, and WhatsApp previews with deep links back into ETStockIQ. | Retention & Re-Engagement: Solves ET Markets #1 missing feature; turns passive readers into daily return visitors. |
| 5 | Learn-by-Doing Academy & Paper-Trading / SIP Sandbox | Tier-specific tracks, inline "Explain at my level" chips on live stories/stocks, and a Rs 10L virtual portfolio + backfilled SIP simulator with live P&L and XIRR. | Beginner-to-Paid Funnel & Trust: Converts curious readers into confident investors inside the ET ecosystem. |
| 6 | Unified Portfolio X-Ray & Broker Sync | 1-click simulated sync (Zerodha Kite, Groww, CDSL e-CAS) with ETStockIQ Earnings Red-Flag Audit, XIRR, sector HHI concentration, and MF overlap check. | High Switching Cost & Lock-In: Once a portfolio is audited here, churn drops sharply. |
| 7 | Live Market Intelligence (Market Mood, Heatmaps & Macro) | Advance/Decline breadth, 52W High/Low ratios, sector heatmaps, FII/DII flows, India VIX, US 10Y, Crude, Gold, and an 8x8 correlation matrix. | Intraday Engagement: Keeps traders and active investors on-platform during 9:15 AM - 3:30 PM IST. |
| 8 | Zero-Ad Research Mode & Notification Hygiene | 1-click toggle removing pop-ups, auto-play videos, and F&O promos + granular notification controls with a live Daily Noise Cut meter. | Churn Prevention & Trust Recovery: Directly fixes top Play Store and Reddit complaints. |
| 9 | Unified Subscription & Value-First Paywall Engine | Single transparent Free vs. ET Markets Pro (Unified Prime) tier with clear lock badges before clicking, contextual 14-day trials, and a monthly ROI Recap card. | Subscription Purchase & ARPU: Eliminates double-charging rage and lifts Free-to-Paid conversion. |
| 10 | Interactive ET & ET Markets Platform Audit | Live, filterable review of 14 existing ET & ET Markets features across 6 pillars scored on Utility, Friction, and Actionability (1-10) with direct jumps to the upgraded solution. | Executive Alignment: Documents the exact Before vs. After product thesis for leadership. |

## 3. API Surface (`/api/et/*`)

- `GET /api/et/health` - Upstream connectivity, cache hit/miss stats, and active visitor count.
- `GET /api/et/quote?symbol={SYMBOL}` - Live quote proxy + ETStockIQ + AI chart pattern.
- `GET /api/et/screener?tier={LEVEL}&query={NL_QUERY}&format=json|csv` - Natural-language parser, server-side filtering, backtest preview, and CSV export.
- `GET /api/et/market-mood` - Live Advance/Decline breadth, 52W High/Low, sector heatmaps, movers, FII/DII, and macro correlations.
- `GET /api/et/feed?tier={LEVEL}&mode={MODE}&assets={CSV}` - Personalized 10-asset feed with real-time 4-tier framing.
- `GET / POST / DELETE /api/et/alerts` and `POST /api/et/alerts/evaluate` - Persisted alert rules and trigger evaluation with WhatsApp/Push payloads.
- `GET / POST /api/et/sandbox/trade` and `GET /api/et/sandbox/portfolio` - Paper buy/sell, backfilled Virtual SIPs, live P&L, and Newton+bisection XIRR.
- `POST /api/et/portfolio/xray` - Portfolio diagnostics across Zerodha, Groww, CDSL e-CAS, or custom holdings.
- `GET / POST /api/et/user/profile` - Full profile, watchlist, notification hygiene, learning streak, and subscription trial persistence.
