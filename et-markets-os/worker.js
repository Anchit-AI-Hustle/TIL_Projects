const CACHE_TTL = 45;
const SESSION_COOKIE = "etmos_session";
const SESSION_TTL = 31_536_000;
const TIERS = ["Explorer", "Beginner", "Amateur", "Intermediate", "Advanced", "Pro", "Expert", "Godmode"];
const APP_ROUTES = new Set([
  "/et-markets-os/discovery", "/et-markets-os/research", "/et-markets-os/portfolio",
  "/et-markets-os/intelligence", "/et-markets-os/assets", "/et-markets-os/wealth",
]);

const TICKERS = [
  { symbol: "RELIANCE", company: "Reliance Industries", price: 1468.2, change: 0.84, pe: 24.1, roce: 10.8, debt: 0.42, promoter: 50.3, sector: "Energy", rsi: 54, return5y: 81, risk: "Moderate" },
  { symbol: "TCS", company: "Tata Consultancy Services", price: 3241.5, change: -0.48, pe: 25.8, roce: 62.1, debt: 0.01, promoter: 71.7, sector: "IT", rsi: 47, return5y: 92, risk: "Low" },
  { symbol: "INFY", company: "Infosys", price: 1582.4, change: 1.13, pe: 23.2, roce: 38.4, debt: 0.04, promoter: 14.7, sector: "IT", rsi: 59, return5y: 102, risk: "Low" },
  { symbol: "HDFCBANK", company: "HDFC Bank", price: 1742.8, change: 0.32, pe: 19.6, roce: 7.2, debt: 5.8, promoter: 0, sector: "Banking", rsi: 51, return5y: 72, risk: "Moderate" },
  { symbol: "ITC", company: "ITC", price: 418.75, change: -0.21, pe: 26.8, roce: 35.4, debt: 0.02, promoter: 0, sector: "FMCG", rsi: 43, return5y: 74, risk: "Low" },
  { symbol: "LT", company: "Larsen & Toubro", price: 3628.6, change: 1.72, pe: 34.2, roce: 15.6, debt: 1.12, promoter: 0, sector: "Industrials", rsi: 63, return5y: 179, risk: "Moderate" },
  { symbol: "TATAMOTORS", company: "Tata Motors", price: 642.3, change: -1.08, pe: 8.7, roce: 18.2, debt: 0.91, promoter: 46.4, sector: "Auto", rsi: 39, return5y: 245, risk: "High" },
  { symbol: "SUNPHARMA", company: "Sun Pharmaceutical", price: 1711.9, change: 0.67, pe: 37.6, roce: 16.2, debt: 0.06, promoter: 54.5, sector: "Pharma", rsi: 57, return5y: 133, risk: "Moderate" },
];
const ASSETS = ["Equities", "F&O", "Mutual Funds", "ETFs", "IPOs", "Bonds/NPS", "Commodities", "Forex", "US Stocks", "Crypto"];
const MODULES = [
  ["Adaptive onboarding and tier switcher", "Configure skill level, investing mode and assets", "Activation and Day-1 retention"],
  ["Personalized multi-asset feed", "Read relevant news and data across ten asset classes", "Daily active use and habit loop"],
  ["AI screener and ETStockIQ panel", "Turn research questions into inspectable filters and a stock story", "Research utility and paid conversion"],
  ["Custom price, screener and news agents", "Return to meaningful market changes with alerts", "Retention and re-engagement"],
  ["Learn-by-doing academy and paper sandbox", "Learn concepts and practice with virtual trades and SIPs", "Beginner trust and paid funnel"],
  ["Portfolio X-Ray and broker sync preview", "Review allocation, performance and sample risk flags", "Switching cost and churn prevention"],
  ["Market intelligence", "Review breadth, flows, sector and macro context", "Intraday engagement"],
  ["Research mode and notification hygiene", "Reduce interruptions and tune alert preferences", "Churn prevention and trust recovery"],
  ["Unified subscription and value recap", "Compare Free and Pro before a contextual trial", "Conversion and ARPU"],
  ["ET platform audit", "Review utility, friction and actionability", "Executive alignment"],
];
const QUOTE_CACHE = new Map();

function defaultState() {
  return {
    profile: { tier: "Amateur", mode: "Investor", assets: ["Equities", "Mutual Funds", "ETFs"], subscription: "Free", researchMode: true, notifications: { market: true, watchlist: true, editorial: false }, learningProgress: 2, streak: 3, onboarded: false },
    watchlist: ["RELIANCE", "TCS", "HDFCBANK"], alerts: [], trades: [], sips: [], learning: [],
    value: { alertsFired: 14, redFlags: 3, noiseBlocked: 420 },
  };
}

function stock(symbol) {
  const row = TICKERS.find((item) => item.symbol === String(symbol).toUpperCase());
  return row ? { ...row } : null;
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });
}

function getSessionId(request) {
  const cookies = request.headers.get("cookie") || "";
  const match = cookies.match(/(?:^|;\s*)etmos_session=([a-f0-9-]{36})/i);
  return match?.[1] || crypto.randomUUID();
}

function setSessionCookie(response, sessionId, request) {
  const headers = new Headers(response.headers);
  if (!(request.headers.get("cookie") || "").includes(`${SESSION_COOKIE}=`)) {
    headers.append("set-cookie", `${SESSION_COOKIE}=${sessionId}; Path=/; Max-Age=${SESSION_TTL}; HttpOnly; Secure; SameSite=Lax`);
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

async function readState(env, sessionId) {
  const stored = await env.STATE.get(sessionId);
  if (!stored) return defaultState();
  const state = JSON.parse(stored);
  return { ...defaultState(), ...state };
}

async function saveState(env, sessionId, state) {
  await env.STATE.put(sessionId, JSON.stringify(state), { expirationTtl: SESSION_TTL });
}

function findNumber(value, keys) {
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findNumber(item, keys);
      if (found !== null) return found;
    }
  } else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      const normalized = key.toLowerCase().replace(/[^a-z]/g, "");
      if (keys.includes(normalized)) {
        const parsed = Number(String(item).replace(/[,%]/g, ""));
        if (Number.isFinite(parsed)) return parsed;
      }
    }
    for (const item of Object.values(value)) {
      const found = findNumber(item, keys);
      if (found !== null) return found;
    }
  }
  return null;
}

async function quote(symbol) {
  const row = stock(symbol);
  if (!row) return [null, "fallback"];
  const cached = QUOTE_CACHE.get(row.symbol);
  if (cached && Date.now() - cached.at < CACHE_TTL * 1000) return [{ ...cached.row }, "live-cache"];
  const params = new URLSearchParams({ company: row.company, symbol: row.symbol });
  const urls = [
    `https://json.bselivefeeds.indiatimes.com/ET_Community/getCompanyData?${params}`,
    `https://etmarketsapis.indiatimes.com/ET_Stats/getCompanyDetails?${params}`,
  ];
  for (const url of urls) {
    try {
      const response = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; ETMarketsOS/1.0)",
          Accept: "application/json,text/plain,*/*",
          Referer: "https://economictimes.indiatimes.com/markets",
        },
        signal: AbortSignal.timeout(4_000),
      });
      if (!response.ok) continue;
      const data = await response.json();
      const livePrice = findNumber(data, ["price", "ltp", "lastprice", "lasttradedprice", "currentprice", "cmp"]);
      if (livePrice > 0) {
        row.price = livePrice;
        const liveChange = findNumber(data, ["changepercent", "percentchange", "change"]);
        if (liveChange !== null) row.change = liveChange;
        row.dataStatus = "live";
        QUOTE_CACHE.set(row.symbol, { row, at: Date.now() });
        return [row, "live"];
      }
    } catch {
      // Upstream failures intentionally fall through to the labeled sample quote.
    }
  }
  row.dataStatus = "fallback";
  return [row, "fallback"];
}

function applyScreener(query) {
  let rows = TICKERS.map((row) => ({ ...row }));
  const q = String(query || "").toLowerCase();
  if (q.includes("bluechip") || q.includes("safe")) rows = rows.filter((r) => r.risk === "Low" && r.return5y > 60);
  if (q.includes("roce") && (q.includes("high") || q.includes(">"))) {
    const cutoff = Number(q.match(/roce\s*(?:>|above|over)?\s*(\d+(?:\.\d+)?)/)?.[1] || 18);
    rows = rows.filter((r) => r.roce > cutoff);
  }
  if (q.includes("debt") && (q.includes("low") || q.includes("<"))) {
    const cutoff = Number(q.match(/debt(?:\/eq)?\s*(?:<|below|under)?\s*(\d+(?:\.\d+)?)/)?.[1] || 0.5);
    rows = rows.filter((r) => r.debt < cutoff);
  }
  for (const [field, pattern, compare] of [
    ["pe", /\bpe\s*<\s*(\d+(?:\.\d+)?)/, (x, y) => x < y],
    ["roce", /\broce\s*>\s*(\d+(?:\.\d+)?)/, (x, y) => x > y],
    ["rsi", /\brsi\s*<\s*(\d+(?:\.\d+)?)/, (x, y) => x < y],
  ]) {
    const match = q.match(pattern);
    if (match) rows = rows.filter((row) => compare(row[field], Number(match[1])));
  }
  return rows;
}

function calculateXirr(flows) {
  if (!flows.length) return null;
  const start = Math.min(...flows.map(([date]) => date.getTime()));
  const end = Math.max(...flows.map(([date]) => date.getTime()));
  if (end - start < 86_400_000) return null;
  const npv = (rate) => flows.reduce((sum, [date, amount]) => sum + amount / (1 + rate) ** ((date.getTime() - start) / 31_536_000_000), 0);
  if (Math.abs(npv(0)) < 1e-8) return 0;
  let low = -0.999, high = 10;
  if (npv(low) * npv(high) > 0) return null;
  for (let i = 0; i < 100; i += 1) {
    const mid = (low + high) / 2;
    if (npv(low) * npv(mid) <= 0) high = mid;
    else low = mid;
  }
  return ((low + high) / 2) * 100;
}

function portfolioSummary(state) {
  const positions = new Map();
  for (const trade of state.trades || []) {
    const symbol = String(trade.symbol || "").toUpperCase();
    const position = positions.get(symbol) || { quantity: 0, invested: 0 };
    const quantity = Number(trade.quantity || 0), price = Number(trade.price || 0);
    const sign = trade.side === "sell" ? -1 : 1;
    position.quantity += sign * quantity;
    position.invested += sign * quantity * price;
    positions.set(symbol, position);
  }
  const holdings = [];
  for (const [symbol, position] of positions) {
    const row = stock(symbol);
    if (!row || position.quantity <= 0) continue;
    const currentValue = position.quantity * row.price;
    holdings.push({ ...row, ...position, currentValue, pnl: currentValue - position.invested });
  }
  const invested = holdings.reduce((sum, item) => sum + Math.max(0, item.invested), 0);
  const currentValue = holdings.reduce((sum, item) => sum + item.currentValue, 0);
  const flows = [];
  for (const trade of state.trades || []) {
    const amount = Number(trade.quantity) * Number(trade.price);
    const date = new Date(trade.createdAt);
    if (Number.isFinite(date.getTime()) && Number.isFinite(amount)) flows.push([date, trade.side === "sell" ? amount : -amount]);
  }
  if (currentValue && flows.length) flows.push([new Date(), currentValue]);
  const now = new Date();
  const sipModels = (state.sips || []).flatMap((sip) => {
    const created = new Date(sip.createdAt);
    if (!Number.isFinite(created.getTime())) return [];
    const months = Math.max(1, (now.getUTCFullYear() - created.getUTCFullYear()) * 12 + now.getUTCMonth() - created.getUTCMonth() + 1);
    const amount = Number(sip.amount), rate = 0.01;
    const value = amount * (((1 + rate) ** months - 1) / rate) * (1 + rate);
    return [{ symbol: sip.symbol, amountPerMonth: amount, months, invested: amount * months, modeledValue: Math.round(value * 100) / 100, assumedMonthlyReturn: rate * 100 }];
  });
  return { holdings, invested, currentValue, pnl: currentValue - invested, xirr: calculateXirr(flows), sipModels };
}

function marketMood() {
  return {
    advances: 1421, declines: 987, unchanged: 86, high52w: 63, low52w: 21,
    indices: [
      { name: "NIFTY 50", value: 25241.8, change: 0.62 }, { name: "SENSEX", value: 82756.4, change: 0.54 },
      { name: "BANK NIFTY", value: 56870.2, change: 0.31 }, { name: "INDIA VIX", value: 14.2, change: -2.8 },
      { name: "GOLD", value: 72840, change: 0.42 }, { name: "USD/INR", value: 83.51, change: 0.06 },
    ],
    fii: -1820, dii: 2460, dataStatus: "fallback-sample",
  };
}

async function readBody(request) {
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 1_000_000) throw new Error("Request body is too large.");
  const body = await request.json();
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("JSON body must be an object.");
  return body;
}

async function api(request, env, sessionId) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const method = request.method.toUpperCase();
  const state = await readState(env, sessionId);

  if (method === "OPTIONS") return new Response(null, { status: 204 });
  if (method === "GET") {
    if (path === "/api/et/health") return json({ status: "ok", upstream: "ET quote endpoints checked on demand; sample fallback available", cache: { entries: QUOTE_CACHE.size, ttlSeconds: CACHE_TTL }, storage: "Cloudflare KV · private browser session" });
    if (path === "/api/et/quote") {
      const [data, dataStatus] = await quote(url.searchParams.get("symbol") || "RELIANCE");
      return data ? json({ quote: data, dataStatus }) : json({ error: "Unknown symbol", dataStatus }, 404);
    }
    if (path === "/api/et/screener") return json({ rows: applyScreener(url.searchParams.get("query") || ""), tier: url.searchParams.get("tier") || "Amateur", query: url.searchParams.get("query") || "", dataStatus: "fallback-sample" });
    if (path === "/api/et/market-mood") return json(marketMood());
    if (path === "/api/et/feed") {
      const tier = url.searchParams.get("tier") || "Amateur", mode = url.searchParams.get("mode") || "Investor";
      const framing = {
        Explorer: ["Start with the basics", "One idea to take away", "Learn the key term"],
        Beginner: ["Why this matters to your money", "One idea to take away", "Learn the key term"],
        Amateur: ["Fundamental context", "Valuation check", "10-second story"],
        Intermediate: ["Fundamental context", "Valuation check", "What to watch"],
        Advanced: ["Catalyst and positioning", "Management watch", "Technical levels"],
        Pro: ["Catalyst and positioning", "Management watch", "Trader levels"],
        Expert: ["Filing and flow deltas", "Positioning and risk", "Macro correlation"],
        Godmode: ["Filing and flow deltas", "Market breadth", "Macro correlation"],
      }[tier] || ["Context", "What changed", "What to watch"];
      return json({
        stories: [
          { symbol: "TCS", title: "IT stocks firm as global technology spending outlook improves", time: "12 min ago", impact: "Sector signal", summary: `${framing[0]}: TCS is up 0.8% as large-cap IT holds steady. ${framing[1]}: watch deal wins and margin commentary.`, asset: "Equities" },
          { symbol: "HDFCBANK", title: "Private banks lead early advances; deposit growth in focus", time: "38 min ago", impact: "Watchlist", summary: `${framing[0]}: HDFC Bank is up 0.3%. ${framing.at(-1)}: quarterly deposit mix and credit growth.`, asset: "Equities" },
          { symbol: "GOLD", title: "Gold holds gains as traders weigh rate path and rupee moves", time: "1 hr ago", impact: "Macro", summary: `Mode: ${mode}. Gold is up 0.4%; currency and global yields remain key drivers.`, asset: "Commodities" },
        ],
        tier, mode, assets: ASSETS, dataStatus: "curated-prototype",
      });
    }
    if (path === "/api/et/alerts") return json({ alerts: state.alerts || [] });
    if (path === "/api/et/watchlist") return json({ symbols: state.watchlist || [] });
    if (path === "/api/et/sandbox/portfolio") return json({ ...portfolioSummary(state), sips: state.sips || [] });
    if (path === "/api/et/user/profile") return json(state.profile);
    if (path === "/api/et/architecture") return json({ modules: MODULES.map(([name, purpose, kpi]) => ({ name, purpose, kpi })) });
  }

  if (method === "POST") {
    let body;
    try { body = await readBody(request); } catch (error) { return json({ error: error.message || "Request body must be valid JSON." }, 400); }
    if (path === "/api/et/user/profile") {
      const allowed = ["tier", "mode", "assets", "subscription", "researchMode", "notifications", "learningProgress", "streak", "onboarded"];
      const update = Object.fromEntries(Object.entries(body).filter(([key]) => allowed.includes(key)));
      if ("tier" in update && !TIERS.includes(update.tier)) return json({ error: `Tier must be one of: ${TIERS.join(", ")}.` }, 400);
      if ("mode" in update && !["Investor", "Trader", "Both"].includes(update.mode)) return json({ error: "Mode must be Investor, Trader or Both." }, 400);
      if ("subscription" in update && !["Free", "Pro"].includes(update.subscription)) return json({ error: "Subscription must be Free or Pro." }, 400);
      if ("assets" in update && (!Array.isArray(update.assets) || update.assets.some((asset) => !ASSETS.includes(asset)))) return json({ error: "Assets must be selected from the supported asset list." }, 400);
      if ("researchMode" in update && typeof update.researchMode !== "boolean") return json({ error: "researchMode must be true or false." }, 400);
      Object.assign(state.profile, update);
      await saveState(env, sessionId, state);
      return json(state.profile);
    }
    if (path === "/api/et/alerts") {
      if (body.type === "price") {
        const threshold = Number(body.threshold);
        if (!stock(body.symbol) || !["above", "below"].includes(body.condition) || !Number.isFinite(threshold) || threshold <= 0) return json({ error: "Price alerts need a supported symbol, above/below condition and positive price." }, 400);
        body.threshold = threshold;
      } else if (body.type === "news-agent") {
        body.prompt = String(body.prompt || "").trim();
        if (!body.prompt || body.prompt.length > 500 || (body.symbol && !stock(body.symbol))) return json({ error: "News-agent rules need 1 to 500 characters and a supported optional symbol." }, 400);
      } else if (body.type === "screener") {
        body.query = String(body.query || "").trim();
        if (!body.query || body.query.length > 300) return json({ error: "Screener alerts need a query between 1 and 300 characters." }, 400);
      } else return json({ error: "Alert type must be price, screener or news-agent." }, 400);
      const alert = { ...body, id: crypto.randomUUID(), createdAt: new Date().toISOString(), active: true };
      state.alerts.push(alert);
      await saveState(env, sessionId, state);
      return json({ alert }, 201);
    }
    if (path === "/api/et/watchlist") {
      const symbol = String(body.symbol || "").toUpperCase();
      if (!stock(symbol)) return json({ error: "Choose a supported sample symbol." }, 400);
      if (!state.watchlist.includes(symbol)) state.watchlist.push(symbol);
      await saveState(env, sessionId, state);
      return json({ symbols: state.watchlist }, 201);
    }
    if (path === "/api/et/alerts/evaluate") {
      const fired = [];
      for (const alert of state.alerts) {
        if (!alert.active) continue;
        if (alert.type === "news-agent") {
          if (body.simulatePrompt) {
            const symbol = String(body.symbol || alert.symbol || "TCS").toUpperCase();
            fired.push({ alert, symbol, push: `Simulated news agent matched: ${body.simulatePrompt}`, whatsapp: `ET Markets OS simulated alert: ${body.simulatePrompt}. Review ${symbol}: /et-markets-os?symbol=${symbol}` });
          }
          continue;
        }
        if (alert.type === "screener") {
          const symbols = applyScreener(alert.query).map((row) => row.symbol);
          const entered = symbols.filter((symbol) => !alert.matchedSymbols?.includes(symbol));
          alert.matchedSymbols = symbols;
          if (entered.length) fired.push({ alert, symbol: entered[0], matches: entered, push: `${entered.length} companies entered your saved screen.`, whatsapp: `ET Markets OS: ${entered.length} companies entered your screen. Review ${entered[0]}: /et-markets-os?symbol=${entered[0]}` });
          continue;
        }
        const row = stock(alert.symbol);
        if (!row) continue;
        const hit = alert.condition === "above" ? row.price >= alert.threshold : row.price <= alert.threshold;
        if (!hit) { alert.triggered = false; continue; }
        if (!alert.triggered) {
          fired.push({ alert, symbol: row.symbol, price: row.price, push: `${row.symbol} crossed your ${alert.condition} level of ₹${Number(alert.threshold).toLocaleString("en-IN")}.`, whatsapp: `ET Markets OS alert: ${row.symbol} is at ₹${row.price.toLocaleString("en-IN")}. Review your alert context: /et-markets-os?symbol=${row.symbol}` });
          alert.triggered = true;
        }
      }
      if (body.simulatePrompt && !state.alerts.some((item) => item.type === "news-agent")) {
        const symbol = String(body.symbol || "TCS").toUpperCase();
        fired.push({ symbol, push: `Simulated news agent matched: ${body.simulatePrompt}`, whatsapp: `ET Markets OS simulated alert: ${body.simulatePrompt}. Review ${symbol}: /et-markets-os?symbol=${symbol}` });
      }
      state.value.alertsFired += fired.length;
      await saveState(env, sessionId, state);
      return json({ fired, evaluated: state.alerts.length });
    }
    if (path === "/api/et/sandbox/trade") {
      const symbol = String(body.symbol || "").toUpperCase(), quantity = Number(body.quantity), row = stock(symbol);
      if (!row || !Number.isFinite(quantity) || quantity <= 0 || quantity > 1_000_000) return json({ error: "Choose a listed sample symbol and a quantity above zero." }, 400);
      const [currentQuote] = await quote(symbol);
      const trade = { id: crypto.randomUUID(), symbol, quantity, price: currentQuote?.price || row.price, side: "buy", createdAt: new Date().toISOString() };
      state.trades.push(trade);
      await saveState(env, sessionId, state);
      return json({ trade, portfolio: portfolioSummary(state) }, 201);
    }
    if (path === "/api/et/sandbox/sip") {
      const symbol = String(body.symbol || "NIFTYBEES").toUpperCase(), amount = Number(body.amount);
      if (!["NIFTYBEES", "GOLDBEES"].includes(symbol) || !Number.isFinite(amount) || amount < 100 || amount > 10_000_000) return json({ error: "Choose a supported virtual fund and an amount from ₹100 to ₹1 crore." }, 400);
      const sip = { id: crypto.randomUUID(), symbol, amount, frequency: "monthly", createdAt: new Date().toISOString() };
      state.sips.push(sip);
      await saveState(env, sessionId, state);
      return json({ sip }, 201);
    }
    if (path === "/api/et/portfolio/xray") {
      const holdings = body.holdings?.length ? body.holdings : portfolioSummary(state).holdings;
      const invested = holdings.reduce((sum, item) => sum + Number(item.invested ?? item.currentValue ?? 0), 0);
      const sectors = new Map();
      for (const item of holdings) {
        const row = stock(item.symbol);
        if (row) sectors.set(row.sector, (sectors.get(row.sector) || 0) + Number(item.currentValue || 0));
      }
      const totalValue = [...sectors.values()].reduce((sum, value) => sum + value, 0);
      const concentration = Math.max(0, ...sectors.values()) / Math.max(1, totalValue) * 100;
      const totalHoldingsValue = holdings.reduce((sum, item) => sum + Number(item.currentValue || 0), 0);
      const weightedPE = holdings.reduce((sum, item) => sum + (stock(item.symbol)?.pe || 0) * Number(item.currentValue || 0), 0) / Math.max(1, totalHoldingsValue);
      return json({
        holdings, invested, sectorConcentration: Math.round(concentration * 10) / 10, weightedPE: Math.round(weightedPE * 10) / 10,
        redFlags: holdings.filter((item) => stock(item.symbol)?.debt > 1).map((item) => ({ symbol: item.symbol, flag: "Sample diagnostic: validate latest results and filings." })),
        mutualFundOverlap: "Add fund holdings to calculate overlap.", dataStatus: "sample-diagnostics",
      });
    }
  }

  if (method === "DELETE" && path === "/api/et/alerts") {
    const id = url.searchParams.get("id") || "";
    state.alerts = state.alerts.filter((alert) => alert.id !== id);
    await saveState(env, sessionId, state);
    return json({ alerts: state.alerts });
  }
  return json({ error: "Route not found" }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/et/")) {
      const sessionId = getSessionId(request);
      try {
        const response = await api(request, env, sessionId);
        return setSessionCookie(response, sessionId, request);
      } catch (error) {
        console.error("ET Markets OS API request failed:", error);
        return setSessionCookie(json({ error: "The ET Markets OS service could not complete this request." }, 500), sessionId, request);
      }
    }
    if (url.pathname === "/et-markets-os") url.pathname = "/et-markets-os/";
    else if (APP_ROUTES.has(url.pathname)) url.pathname = "/et-markets-os/";
    return env.ASSETS.fetch(new Request(url, request));
  },
};

export { api, applyScreener, calculateXirr, portfolioSummary };
