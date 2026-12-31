import type { Tier } from './types.ts';

/** 10-Module-to-Purpose Blueprint embedded in the app drawer, ARCHITECTURE.md, and Pitch Deck. */
export const MODULE_BLUEPRINT = [
  { id: 1, tab: 'feed', name: '30-Second Adaptive Onboarding & Tier Switcher', userPurpose: 'Classifies user into Beginner, Amateur, Pro, or Godmode + Investor/Trader + preferred assets to configure the OS instantly.', businessKpi: 'Activation & Day-1 Retention: Eliminates overwhelm for beginners and removes fluff for pros from second 1.' },
  { id: 2, tab: 'feed', name: 'Personalized Multi-Asset News & Data Feed', userPurpose: 'One unified stream across Equities, F&O, Mutual Funds, ETFs, IPOs, Bonds/NPS, Commodities, Forex, US Stocks, and Crypto, rewritten in real time.', businessKpi: 'Daily Active Usage (DAU) & Habit Loop: Replaces juggling 3-4 apps every morning.' },
  { id: 3, tab: 'screener', name: 'AI Techno-Fundamental Screener + Inline ETStockIQ Side-Panel', userPurpose: 'Natural-language + custom filter screener with CSV export and non-blocking ETStockIQ 10-Second Story, Management Watch, Bull/Bear, and Trader Levels.', businessKpi: 'Core Utility & Subscription Purchase: High-intent research workflow that converts Free users to Unified ET Prime.' },
  { id: 4, tab: 'alerts', name: 'Custom Price, Screener & Proactive News Agents', userPurpose: 'Custom price-cross alerts, screener-entry alerts, and user-created boolean news agents delivered via In-App, Push, and WhatsApp previews with deep links.', businessKpi: 'Retention & Re-Engagement: Solves ET Markets #1 missing feature; turns passive readers into daily return visitors.' },
  { id: 5, tab: 'academy', name: 'Learn-by-Doing Academy & Paper-Trading / SIP Sandbox', userPurpose: 'Level-specific investing/trading tracks, inline "Explain at my level" chips on live stocks/news, and a zero-risk virtual portfolio + SIP simulator.', businessKpi: 'Beginner-to-Paid Funnel & Trust: Converts curious readers into confident investors inside the ET ecosystem.' },
  { id: 6, tab: 'xray', name: 'Unified Portfolio X-Ray & Broker Sync', userPurpose: '1-click simulated sync (Zerodha Kite, Groww, CDSL e-CAS) with ETStockIQ Earnings Red-Flag Audit, XIRR, overlap check, and allocation health.', businessKpi: 'High Switching Cost & Lock-In: Once a portfolio is audited here, churn drops sharply.' },
  { id: 7, tab: 'mood', name: 'Live Market Intelligence (Market Mood, Heatmaps & Macro)', userPurpose: 'Advance/Decline breadth, 52W High/Low ratios, sector heatmaps, FII/DII flows, India VIX, US 10Y, Crude, and Gold correlations.', businessKpi: 'Intraday Engagement: Keeps traders and active investors on-platform during 9:15 AM - 3:30 PM IST.' },
  { id: 8, tab: 'hygiene', name: 'Zero-Ad Research Mode & Notification Hygiene', userPurpose: '1-click toggle removing pop-ups, auto-play videos, and F&O promos + granular notification controls with a live Daily Noise Cut meter.', businessKpi: 'Churn Prevention & Trust Recovery: Directly fixes the top complaints on Play Store and Reddit.' },
  { id: 9, tab: 'pricing', name: 'Unified Subscription & Value-First Paywall Engine', userPurpose: 'Single transparent Free vs. ET Markets Pro (Unified Prime) tier with clear lock badges before clicking, contextual 14-day trials, and monthly ROI recap.', businessKpi: 'Subscription Purchase & ARPU: Eliminates double-charging rage and lifts Free-to-Paid conversion.' },
  { id: 10, tab: 'audit', name: 'Interactive ET & ET Markets Platform Audit', userPurpose: 'Live, filterable review of every existing ET & ET Markets feature across 6 pillars scored on Utility, Friction, and Actionability (1-10).', businessKpi: 'Executive Alignment: Documents the exact Before vs. After product thesis for leadership.' },
] as const;

export interface AuditRow {
  id: string;
  pillar: 'Discovery & Screeners' | 'AI & Deep Research' | 'Portfolio, Tracking & Alerts' | 'Live Market Intelligence' | 'Multi-Asset Hubs' | 'ET Editorial & Wealth';
  feature: string;
  utility: number;
  friction: number;
  actionability: number;
  currentGap: string;
  upgradedSolution: string;
  targetTab: string;
}

export const PLATFORM_AUDIT: AuditRow[] = [
  { id: 'a1', pillar: 'Discovery & Screeners', feature: 'Fundamental & Technical Screeners', utility: 8, friction: 7, actionability: 6, currentGap: 'Deep filters exist but split across tabs with heavy ad slots and no natural-language entry.', upgradedSolution: 'Single NL + Boolean Screener with tier presets, live backtest preview, and 1-click CSV export.', targetTab: 'screener' },
  { id: 'a2', pillar: 'Discovery & Screeners', feature: 'Candlestick & Custom/My Screener', utility: 7, friction: 8, actionability: 5, currentGap: 'No alert when a new stock enters a saved custom screen.', upgradedSolution: 'Save any screener query directly as a Screener-Entry Alert with WhatsApp/Push deep links.', targetTab: 'alerts' },
  { id: 'a3', pillar: 'Discovery & Screeners', feature: 'Big Bull Portfolios & Market Stats', utility: 8, friction: 6, actionability: 6, currentGap: 'Gainers, 52W High/Low, and Volume Shockers are passive tables without research side-panels.', upgradedSolution: 'Interactive movers strips wired straight into the non-blocking ETStockIQ side-panel.', targetTab: 'mood' },
  { id: 'a4', pillar: 'AI & Deep Research', feature: 'ETStockIQ (10-Sec Story, Mgmt Watch, Bull/Bear)', utility: 9, friction: 6, actionability: 7, currentGap: 'High-value AI synthesis opens in a separate full-page flow, breaking screener context.', upgradedSolution: 'Inline slide-over ETStockIQ side-panel with Legendary Investor Scores and Trader Levels.', targetTab: 'screener' },
  { id: 'a5', pillar: 'AI & Deep Research', feature: 'Stock Reports Plus (4,000+ PDFs)', utility: 9, friction: 8, actionability: 6, currentGap: 'Surprise secondary paywall even for ET Prime readers triggers double-charging backlash.', upgradedSolution: 'Included inside one Unified ET Markets Pro tier with clear lock badges before clicking.', targetTab: 'pricing' },
  { id: 'a6', pillar: 'AI & Deep Research', feature: 'AI Chart Patterns & In-Built Charts', utility: 7, friction: 6, actionability: 6, currentGap: 'Chart patterns lack beginner-friendly plain English explanation or instant level alerts.', upgradedSolution: 'Live pattern tag inside ETStockIQ + 1-click "Set Alert at Pivot/Breakout".', targetTab: 'screener' },
  { id: 'a7', pillar: 'Portfolio, Tracking & Alerts', feature: 'ET Portfolio & Portfolio X-Ray', utility: 8, friction: 8, actionability: 5, currentGap: 'Manual entry friction; no automated earnings red-flag audit or MF overlap detector.', upgradedSolution: '1-click Zerodha/Groww/CDSL e-CAS sync with XIRR, HHI concentration, red flags, and overlap.', targetTab: 'xray' },
  { id: 'a8', pillar: 'Portfolio, Tracking & Alerts', feature: 'Watchlist & Price-Cross Alerts', utility: 6, friction: 9, actionability: 4, currentGap: 'ET Markets #1 missing feature: no custom price-cross or proactive boolean news agents.', upgradedSolution: 'Full Price-Cross, Screener-Entry, and Proactive News Agent engine with WhatsApp previews.', targetTab: 'alerts' },
  { id: 'a9', pillar: 'Portfolio, Tracking & Alerts', feature: 'Earnings Calendar', utility: 7, friction: 6, actionability: 5, currentGap: 'Not filtered to user holdings; sends generic push blasts.', upgradedSolution: 'Holdings-aware earnings alerts governed by Notification Hygiene controls.', targetTab: 'hygiene' },
  { id: 'a10', pillar: 'Live Market Intelligence', feature: 'Market Mood (A/D, 52W High/Low)', utility: 8, friction: 5, actionability: 7, currentGap: 'Buried inside sub-menus instead of driving intraday decision context.', upgradedSolution: 'Live Market Mood score, Advance/Decline bar, and periodic 52W ratio in one command view.', targetTab: 'mood' },
  { id: 'a11', pillar: 'Live Market Intelligence', feature: 'Market Pulse, Heatmaps & Live Stream', utility: 7, friction: 7, actionability: 6, currentGap: 'Auto-play video overlays obstruct tables and heatmaps during market hours.', upgradedSolution: 'Zero-Ad Research Mode kills auto-play videos; clean sector heatmap + macro correlation grid.', targetTab: 'mood' },
  { id: 'a12', pillar: 'Multi-Asset Hubs', feature: 'Equities, F&O, IPOs (GMP) & Mutual Funds', utility: 8, friction: 7, actionability: 6, currentGap: 'Beginners get F&O nudges while pros wade through generic beginner explainers.', upgradedSolution: '4-Tier Adaptive Engine hides F&O for Beginners and surfaces OI/IV and GMP fundamentals by tier.', targetTab: 'feed' },
  { id: 'a13', pillar: 'Multi-Asset Hubs', feature: 'ETFs, NPS, Bonds, Commodities, Forex, US & Crypto', utility: 7, friction: 7, actionability: 5, currentGap: 'Siloed verticals force users to open 3-4 separate apps each morning.', upgradedSolution: 'Unified Multi-Asset Feed + Asset Hub strip covering all 10 asset classes in one stream.', targetTab: 'feed' },
  { id: 'a14', pillar: 'ET Editorial & Wealth', feature: 'ET Prime Deep Dives, ET Wealth & Mind Over Money', utility: 9, friction: 7, actionability: 6, currentGap: 'Editorial brilliance disconnected from stock research and beginner learning.', upgradedSolution: 'Inline "Explain at my level" chips + Learn-by-Doing Academy tied to live stories and paper trades.', targetTab: 'academy' },
];

export interface Lesson {
  id: string;
  tier: Tier;
  title: string;
  minutes: number;
  summary: string;
  takeaway: string;
  practiceSymbol: string;
  quiz: { q: string; options: string[]; answer: number };
}

export const LESSONS: Lesson[] = [
  { id: 'b1', tier: 'Beginner', title: 'Why SIP Beats Timing the Market', minutes: 3, summary: 'Investing a fixed rupee amount every month buys more units when prices dip and fewer when prices peak.', takeaway: 'Run a monthly virtual SIP in the Sandbox for 12 months to see rupee-cost averaging in action.', practiceSymbol: 'HDFCBANK', quiz: { q: 'What happens to your SIP when the market drops 10%?', options: ['You buy more units for the same rupee amount', 'Your SIP automatically stops', 'You lose all past units'], answer: 0 } },
  { id: 'b2', tier: 'Beginner', title: 'PE Ratio in Plain English', minutes: 3, summary: 'PE tells you how many years of current profit you are paying for a business. Always compare PE inside the same sector.', takeaway: 'Compare IT stocks against IT peers, not against PSU banks.', practiceSymbol: 'INFY', quiz: { q: 'A PE of 20 means you are paying:', options: ['Rs 20 for every Re 1 of annual profit', '20% dividend every year', 'Rs 20 per share'], answer: 0 } },
  { id: 'b3', tier: 'Beginner', title: 'Why Beginners Should Skip F&O', minutes: 2, summary: 'SEBI studies show over 90% of individual F&O traders lose money due to leverage and time decay.', takeaway: 'ET Markets OS hides F&O in Beginner mode so you build core equity habits first.', practiceSymbol: 'ITC', quiz: { q: 'What is the biggest risk in F&O for new investors?', options: ['Leverage magnifies losses fast', 'Too much dividend tax', 'Long lock-in period'], answer: 0 } },
  { id: 'a1', tier: 'Amateur', title: 'ROCE + Low Debt Quality Screen', minutes: 4, summary: 'Businesses with ROCE above 18% and Debt/Equity below 0.5 fund their own growth without diluting shareholders.', takeaway: 'Run the "High ROCE + Low Debt" preset in the Screener and open ETStockIQ on the top 3 rows.', practiceSymbol: 'TCS', quiz: { q: 'High ROCE paired with low Debt/Equity usually signals:', options: ['Strong capital efficiency and moat', 'Imminent bankruptcy', 'High interest expense'], answer: 0 } },
  { id: 'a2', tier: 'Amateur', title: 'Spotting Mutual Fund Overlap', minutes: 4, summary: 'Owning 3 large-cap funds often means holding HDFC Bank, ICICI Bank, and Reliance three times over.', takeaway: 'Sync a sample portfolio in Portfolio X-Ray to check pairwise fund overlap.', practiceSymbol: 'ICICIBANK', quiz: { q: 'Two flexi-cap funds with 65% overlap give you:', options: ['Closet indexing with higher fees', 'Guaranteed double returns', 'Zero equity risk'], answer: 0 } },
  { id: 'p1', tier: 'Pro', title: 'Concall Red Flags & Management Watch', minutes: 5, summary: 'Track what management promised 4 quarters ago against delivered margins, cash flow conversion, and guidance revisions.', takeaway: 'Use the Management Watch tab inside the ETStockIQ side-panel before earnings.', practiceSymbol: 'LT', quiz: { q: 'Which is the sharpest concall red flag?', options: ['Repeated guidance cuts with rising receivables', 'Stable operating margins', 'Higher free cash flow'], answer: 0 } },
  { id: 'p2', tier: 'Pro', title: '52W High Proximity + Volume Shock', minutes: 4, summary: 'Stocks within 8% of a 52-week high on >1.5x 10-day average volume signal institutional accumulation.', takeaway: 'Save "within 8% of 52 week high, volume shock > 1.2" as a Screener-Entry Alert.', practiceSymbol: 'BHARTIARTL', quiz: { q: 'Volume shock of 2.0x near a 52W high indicates:', options: ['Strong institutional participation', 'Low liquidity', 'A stock split'], answer: 0 } },
  { id: 'g1', tier: 'Godmode', title: 'Factor Tilts: Quality, Momentum & Value', minutes: 5, summary: 'Combining Quality (ROCE, low leverage) with 12-1M Momentum reduces single-factor drawdowns across regimes.', takeaway: 'Use the Godmode boolean builder to backtest factor deciles and export JSON.', practiceSymbol: 'SUNPHARMA', quiz: { q: 'Blending Quality and Momentum primarily improves:', options: ['Risk-adjusted returns across market cycles', 'Brokerage commissions', 'Tax-free status'], answer: 0 } },
  { id: 'g2', tier: 'Godmode', title: 'Macro Correlations & FII Flow Regimes', minutes: 4, summary: 'Rising US 10Y yields and USD/INR depreciation historically pressure FII cash flows into Indian financials while cushioning IT.', takeaway: 'Inspect the 8x8 correlation grid in Market Intelligence before sizing sector pairs.', practiceSymbol: 'RELIANCE', quiz: { q: 'Higher US 10Y yields typically correlate with:', options: ['FII outflows from EM equities', 'Instant Nifty 50 rally', 'Zero currency impact'], answer: 0 } },
];

export const GLOSSARY_TERMS: Record<string, string> = {
  PE: 'Price-to-Earnings: how many rupees you pay for Re 1 of annual profit.',
  ROCE: 'Return on Capital Employed: how efficiently a company turns capital into operating profit.',
  XIRR: 'Annualized return that accounts for the exact dates of every buy, sell, and SIP.',
  RSI: 'Relative Strength Index (0-100): below 35 is oversold, above 70 is overbought.',
  Beta: 'How much a stock moves compared to Nifty 50. Below 1 is calmer; above 1 is sharper.',
  GMP: 'Grey Market Premium: unofficial pre-listing price indicator for an IPO.',
  HHI: 'Herfindahl Index: measures portfolio concentration. Lower means better diversified.',
  IV: 'Implied Volatility: option market estimate of how much a stock could swing.',
};

export const MULTI_ASSET_HUBS = {
  ipos: [
    { name: 'Ather Energy Mainboard', priceBand: 'Rs 304 - 321', gmp: '+18%', subscription: '6.4x', verdict: 'Subscribe (Long Term)', note: 'Strong EV two-wheeler brand; path to EBITDA breakeven improving.' },
    { name: 'NSDL Depository Offer', priceBand: 'Rs 760 - 800', gmp: '+24%', subscription: '19.2x', verdict: 'Subscribe', note: 'Duopoly market infrastructure with 42% operating margins.' },
    { name: 'Hexaware Tech Relisting', priceBand: 'Rs 674 - 708', gmp: '+6%', subscription: '2.8x', verdict: 'Neutral', note: 'Pure OFS; fairly valued vs mid-cap IT peers.' },
  ],
  bigBulls: [
    { investor: 'Rekha Jhunjhunwala', topPick: 'TITAN', stake: '5.1%', move: 'Held steady' },
    { investor: 'Vijay Kedia', topPick: 'M&M', stake: 'Theme: Auto/EV', move: 'Added on dip' },
    { investor: 'Ashish Kacholia', topPick: 'CIPLA', stake: 'Theme: Pharma', move: 'Accumulating' },
    { investor: 'Dolly Khanna', topPick: 'COALINDIA', stake: 'Theme: Yield', move: 'Held for dividend' },
  ],
  earningsCalendar: [
    { date: 'Jan 09', symbol: 'TCS', estimate: 'Rev +1.8% QoQ, EBIT margin 24.9%' },
    { date: 'Jan 14', symbol: 'INFY', estimate: 'FY27 CC growth guidance watch' },
    { date: 'Jan 18', symbol: 'HDFCBANK', estimate: 'NIM stability & deposit growth' },
    { date: 'Jan 21', symbol: 'RELIANCE', estimate: 'Jio ARPU & O2C GRM recovery' },
  ],
  etWealthPicks: [
    { tag: 'ET Prime', title: 'Why unified research workflows beat scattered financial apps', proOnly: true },
    { tag: 'ET Wealth', title: 'New vs Old Tax Regime: 5-minute checklist for salaried investors', proOnly: false },
    { tag: 'Mind Over Money', title: 'How notification hygiene cuts panic selling by 40%', proOnly: false },
  ],
};
