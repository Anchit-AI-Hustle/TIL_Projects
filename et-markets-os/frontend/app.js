const API = "/api/et";
const tiers = ["Explorer", "Beginner", "Amateur", "Intermediate", "Advanced", "Pro", "Expert", "Godmode"];
const pillarRoutes = {
  discovery: "/et-markets-os/discovery",
  "research-hub": "/et-markets-os/research",
  "portfolio-hub": "/et-markets-os/portfolio",
  intelligence: "/et-markets-os/intelligence",
  "asset-hubs": "/et-markets-os/assets",
  wealth: "/et-markets-os/wealth"
};
const views = {
  overview: ["Overview", "A calmer start to the market day. One view, tuned to your decisions."],
  discovery: ["Discovery & screeners", "Find companies, market movers and research ideas with inspectable filters."],
  "research-hub": ["AI & deep research", "Move from a market signal to company context, evidence and learning."],
  "portfolio-hub": ["Portfolio, tracking & alerts", "Track virtual holdings and bring important changes back to you."],
  intelligence: ["Live market intelligence", "Read market breadth, sector moves and macro signals together."],
  "asset-hubs": ["Multi-asset hubs", "Explore ten asset classes in one adaptive research workspace."],
  wealth: ["ET editorial & wealth", "Connect market context with learning and everyday financial decisions."],
  feed: ["Adaptive feed", "Market news and context framed for your experience and investing mode."],
  screener: ["AI screener", "Start with an idea. Refine it with transparent, editable rules."],
  agents: ["Watch & agents", "Let meaningful price and news changes come back to you."],
  sandbox: ["Learn & sandbox", "Build investing confidence with concepts and zero-risk practice."],
  portfolio: ["Portfolio X-Ray", "Review concentration, performance and sample earnings flags."],
  markets: ["Market pulse", "Breadth, indices and macro signals in one live-workspace view."],
  research: ["Research mode", "Control interruptions and notification noise without losing signal."],
  membership: ["Membership", "One plan, no secondary paywalls."],
  audit: ["Platform audit", "A product-user view of the existing ET Markets experience."]
};
let profile = { tier: "Amateur", mode: "Investor", assets: ["Equities", "Mutual Funds", "ETFs"], subscription: "Free", researchMode: true };
let currentView = "overview";
const tierIndex = () => Math.max(0, tiers.indexOf(profile.tier));
const starterTier = () => tierIndex() <= 1;
const fundamentalsTier = () => tierIndex() <= 3;
const themeClass = tier => `theme-${tier.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
const routeView = () => {
  const view = Object.entries(pillarRoutes).find(([, path]) => path === location.pathname)?.[0]
    || new URLSearchParams(location.search).get("view");
  return Object.hasOwn(views, view) ? view : "overview";
};
const money = n => "₹" + Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const toast = message => {
  const el = document.querySelector("#toast");
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2800);
};
const get = async path => {
  const r = await fetch(API + path);
  if (!r.ok) throw Error("API " + r.status);
  return r.json();
};
const post = async (path, data) => {
  const r = await fetch(API + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
  const d = await r.json();
  if (!r.ok) throw Error(d.error || "Request failed");
  return d;
};
const heading = (title, desc, action = "") => `<div class="page-head"><div><span class="eyebrow">ET MARKETS OS / ${currentView.toUpperCase()}</span><h1>${title}</h1><p>${desc}</p></div>${action ? `<div class="head-actions">${action}</div>` : ""}</div>`;
const panelTitle = (title, right = "") => `<div class="section-row"><h2>${title}</h2>${right}</div>`;
function render() {
  document.body.classList.remove(...tiers.map(themeClass));
  document.body.classList.add(themeClass(profile.tier));
  document.querySelector("#section-label").textContent = views[currentView][0];
  document.querySelector("#tier-control").innerHTML = `${profile.tier}<span>⌄</span>`;
  document.querySelector("#research-state").textContent = profile.researchMode ? "ON" : "OFF";
  document.querySelector("#member-label").textContent = profile.subscription === "Pro" ? "ET Markets Pro" : "Free workspace";
  document.querySelectorAll(".nav-item[data-view]").forEach(b => b.classList.toggle("active", b.dataset.view === currentView));
  const fn = {
    overview: renderOverview, discovery: renderDiscovery, "research-hub": renderResearchHub,
    "portfolio-hub": renderPortfolioHub, intelligence: renderIntelligence, "asset-hubs": renderAssetHubs,
    wealth: renderWealth, feed: renderFeed, screener: renderScreener, agents: renderAgents,
    sandbox: renderSandbox, portfolio: renderPortfolio, markets: renderMarkets, research: renderResearch,
    membership: renderMembership, audit: renderAudit
  }[currentView];
  fn();
}
function statCards(items) {
  return `<div class="grid stat-grid">${items.map(x => `<div class="panel stat"><label>${x[0]}</label><strong class="${x[3] || ""}">${x[1]}</strong><small>${x[2]}</small></div>`).join("")}</div>`;
}
function makeRows(rows, includeActions = true) {
  const columns = starterTier()
    ? [["company", "COMPANY"], ["price", "PRICE"], ["return5y", "5Y RETURN"], ["risk", "RISK TAG"], ["action", "LEARN MORE"]]
    : fundamentalsTier()
      ? [["company", "COMPANY"], ["price", "PRICE"], ["change", "DAY"], ["pe", "PE"], ["roce", "ROCE"], ["debt", "DEBT / EQ"], ["promoter", "PROMOTER %"], ["risk", "RISK"], ["action", "RESEARCH"]]
      : [["company", "COMPANY"], ["price", "PRICE"], ["change", "DAY"], ["pe", "PE"], ["roce", "ROCE"], ["rsi", "RSI"], ["proximity", "52W PROX."], ["volume", "VOL SHOCK"], ["score", "AI SCORE"], ["risk", "RISK"], ["action", "RESEARCH"]];
  return `<div class="panel table-wrap"><table class="data-table"><thead><tr>${columns.map(([, label]) => `<th>${label}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${columns.map(([key]) => {
    if (key === "company") return `<td class="company">${escapeHTML(r.company)}<small>${escapeHTML(r.symbol)}</small></td>`;
    if (key === "price") return `<td>${money(r.price)}</td>`;
    if (key === "change") return `<td class="${r.change >= 0 ? "positive" : "negative"}">${r.change > 0 ? "+" : ""}${r.change}%</td>`;
    if (key === "return5y") return `<td>${r.return5y}%</td>`;
    if (key === "risk") return `<td><span class="tag ${r.risk === "Low" ? "green" : ""}">${escapeHTML(r.risk)}</span></td>`;
    if (key === "action") return `<td>${includeActions ? `<button class="table-action" data-stock="${escapeHTML(r.symbol)}">${starterTier() ? "Learn more" : "StockIQ ↗"}</button>` : "Not available"}</td>`;
    if (key === "pe") return `<td>${r.pe}</td>`;
    if (key === "roce") return `<td>${r.roce}%</td>`;
    if (key === "debt") return `<td>${r.debt}</td>`;
    if (key === "promoter") return `<td>${r.promoter}%</td>`;
    if (key === "rsi") return `<td>${r.rsi}</td>`;
    if (key === "proximity") return `<td>${Math.max(1, 100 - r.rsi)}%</td>`;
    if (key === "volume") return `<td>${(1 + r.rsi / 100).toFixed(1)}×</td>`;
    if (key === "score") return `<td>${Math.min(99, Math.round(r.roce + r.return5y / 10))}</td>`;
    return `<td>Not available</td>`;
  }).join("")}</tr>`).join("")}</tbody></table></div>`;
}
function pillarLinks(items) {
  return `<div class="grid pillar-links">${items.map(([title, detail, view, icon]) => `<button class="panel pillar-link" data-go="${view}"><span class="pillar-icon">${icon}</span><span><b>${title}</b><small>${detail}</small></span><span class="pillar-arrow">↗</span></button>`).join("")}</div>`;
}
async function renderDiscovery() {
  const [screen, mood] = await Promise.all([get(`/screener?tier=${profile.tier}&query=`), get("/market-mood")]);
  const movers = [...screen.rows].sort((a, b) => b.change - a.change);
  document.querySelector("#view").innerHTML = heading("Discover the next signal", "Market movers, company screens and quick routes into deeper research.", `<button class="btn" data-go="screener">Build a screen ↗</button>`) +
    statCards([["ADVANCES", mood.advances.toLocaleString("en-IN"), "Market breadth · sample", "positive"], ["TOP SAMPLE MOVER", `${movers[0]?.change > 0 ? "+" : ""}${movers[0]?.change ?? 0}%`, movers[0]?.company ?? "No matches", "positive"], ["52-WEEK HIGHS", mood.high52w, "Illustrative market count"], ["SCREENABLE COMPANIES", screen.rows.length, "Sample universe"]]) +
    `<div class="section-row"><h2>Start with a market job</h2><span class="tag">DISCOVERY</span></div>` +
    pillarLinks([
      ["Fundamental screens", "ROCE, valuation, leverage and promoter filters", "screener", "◫"],
      ["Technical & candlestick ideas", "Momentum, RSI and pattern watchlist", "screener", "⌁"],
      ["Market statistics", "Gainers, losers, highs, lows and volume shocks", "markets", "▤"],
      ["Big Bull portfolios", "Explore investor holdings as research leads", "portfolio-hub", "◌"],
      ["Custom / My Screener", "Write rules in plain language and inspect matches", "screener", "⌕"],
      ["IPO & new listings", "Track offer details and listing-day research", "asset-hubs", "↗"]
    ]) +
    `<div class="section-row"><h2>Sample market movers</h2><button class="text-link" data-go="screener">Open full screener →</button></div><div class="data-status"><span class="tag">SAMPLE UNIVERSE</span><span>Illustrative prices and filters, not live exchange data.</span></div>${makeRows(movers.slice(0, 5))}`;
  bindView();
}
async function renderResearchHub() {
  const feed = await get(`/feed?tier=${profile.tier}&mode=${profile.mode}&assets=${encodeURIComponent(profile.assets.join(","))}`);
  document.querySelector("#view").innerHTML = heading("Research from signal to decision", "Company context, technical views and editorial depth in one adaptive research flow.", `<button class="btn secondary" data-action="architecture">How research fits together</button>`) +
    `<div class="grid research-hero-grid"><article class="panel research-lead"><span class="tag red">ETSTOCKIQ · SAMPLE STORY</span><h2>${feed.stories[0].title}</h2><p>${feed.stories[0].summary}</p><div class="head-actions"><button class="btn" data-stock="${feed.stories[0].symbol}">Open 10-second story</button><button class="btn secondary" data-action="explain">Explain at my level</button></div></article><aside class="panel side-card"><span class="eyebrow">RESEARCH CHECKLIST</span><h2 class="serif-title">Evidence before conviction</h2><div class="market-row"><span>Business quality</span><b>ROCE · cash flow</b></div><div class="market-row"><span>Valuation</span><b>PE · growth</b></div><div class="market-row"><span>Risk watch</span><b>Debt · delivery</b></div><p>Use the source trail and latest filings before acting. Sample data is not a recommendation.</p></aside></div>` +
    `<div class="section-row"><h2>Research tools</h2><span class="tag">ADAPTS TO ${profile.tier.toUpperCase()}</span></div>` +
    pillarLinks([
      ["ETStockIQ company story", "Bull / bear, management watch and trader levels", "screener", "◉"],
      ["Stock Reports Plus", "Scores, report preview and research checklist", "audit", "▦"],
      ["AI chart patterns", "Pattern watch with sample technical context", "screener", "⌁"],
      ["In-built chart view", "Open a symbol and inspect available market context", "markets", "⌖"],
      ["ET Prime deep dives", "Editorial context paired with company research", "wealth", "▤"],
      ["Explain at my level", "Turn a live market concept into a short lesson", "sandbox", "✦"]
    ]) +
    `<div class="section-row"><h2>On your research feed</h2><button class="text-link" data-go="feed">Open adaptive feed →</button></div><div class="story-list">${feed.stories.map(storyCard).join("")}</div>`;
  bindView();
}
async function renderPortfolioHub() {
  const [portfolio, { alerts }] = await Promise.all([get("/sandbox/portfolio"), get("/alerts")]);
  document.querySelector("#view").innerHTML = heading("Your portfolio, with context", "Virtual positions, alerts and a sample X-Ray. Broker connections remain a simulation.", `<button class="btn secondary" data-go="portfolio">Open portfolio X-Ray</button>`) +
    statCards([["VIRTUAL HOLDINGS", portfolio.holdings.length, "No brokerage linked"], ["PAPER VALUE", money(portfolio.currentValue), "Sample quote marks"], ["ACTIVE ALERTS", alerts.length, "Private browser session"], ["LEARNING STREAK", `${profile.streak || 3} days`, "Rewards deliberate habits"]]) +
    pillarLinks([
      ["Portfolio X-Ray", "Allocation, weighted valuation and sample flags", "portfolio", "◌"],
      ["Price & news agents", "Set a threshold or simulate a proactive alert", "agents", "↗"],
      ["Paper trading & SIP", "Practice with dated trades and contribution math", "sandbox", "▤"],
      ["Earnings calendar", "Review upcoming results before a portfolio event", "feed", "◷"]
    ]) +
    `<div class="grid overview-grid"><div class="panel side-card"><div class="section-row"><h2>Holdings snapshot</h2><span class="tag">SIMULATED</span></div>${portfolio.holdings.length ? makeRows(portfolio.holdings, false) : `<div class="empty">No virtual positions yet. Open the sandbox to add a sample holding.</div>`}</div><div class="panel side-card"><span class="eyebrow">NEXT STEP</span><h2 class="serif-title">${alerts.length ? "Review your alert rules" : "Choose one useful trigger"}</h2><p>Alerts are stored in your private browser session. Delivery previews are simulated.</p><button class="btn" data-go="agents">Manage alerts ↗</button></div></div>`;
  bindView();
}
async function renderIntelligence() {
  const mood = await get("/market-mood");
  const sectors = [["IT", 1.2], ["Banks", 0.7], ["FMCG", 0.3], ["Pharma", 0.2], ["Auto", -0.4], ["Energy", -0.8]];
  document.querySelector("#view").innerHTML = heading("Read the whole market", "Breadth, indices, flows and macro context in a single decision-support page.") +
    statCards([["ADVANCES / DECLINES", `${mood.advances.toLocaleString("en-IN")} / ${mood.declines.toLocaleString("en-IN")}`, "Illustrative breadth"], ["52-WEEK HIGH / LOW", `${mood.high52w} / ${mood.low52w}`, "Sample market counts"], ["FII FLOWS", `₹${mood.fii.toLocaleString("en-IN")} Cr`, "Illustrative"], ["DII FLOWS", `₹${mood.dii.toLocaleString("en-IN")} Cr`, "Illustrative", "positive"]]) +
    `<div class="grid intelligence-grid"><section class="panel side-card"><div class="section-row"><h2>Indices & macro board</h2><span class="tag">SAMPLE FEED</span></div>${mood.indices.map(i => `<div class="market-row"><span>${escapeHTML(i.name)}</span><strong>${i.value.toLocaleString("en-IN")} <em class="${i.change >= 0 ? "positive" : "negative"}">${i.change > 0 ? "+" : ""}${i.change}%</em></strong></div>`).join("")}</section><section class="panel side-card"><div class="section-row"><h2>Sector heatmap</h2><span class="tag">ILLUSTRATIVE</span></div><div class="sector-heatmap">${sectors.map(([name, change]) => `<div class="sector-cell ${change >= 0 ? "up" : "down"}"><b>${name}</b><strong>${change > 0 ? "+" : ""}${change.toFixed(1)}%</strong></div>`).join("")}</div><p>Sector moves are directional sample values. Confirm against the official exchange feed.</p></section></div>` +
    `<div class="section-row"><h2>Choose your depth</h2><button class="text-link" data-action="tier">Adjust tier and density →</button></div><div class="panel side-card"><p>${profile.tier === "Godmode" || profile.tier === "Expert" ? "Raw-flow framing is on. Pair breadth with FII/DII changes and macro correlations." : starterTier() ? "Start with how many shares are rising or falling before reading the headline index." : "Compare index direction with participation, sector leadership and institutional flows."}</p><span class="tag">${profile.tier.toUpperCase()} · ${profile.mode.toUpperCase()}</span></div>`;
  bindView();
}
function renderAssetHubs() {
  const assets = [
    ["Equities", "Companies, indices and market statistics", "NIFTY 50", "₹25,241.80"],
    ["F&O", "Futures, options and derivatives context", "Beginner guardrail", "Learn first"],
    ["Mutual Funds", "SIP plans, trailing returns and overlap", "SIP sandbox", "Available"],
    ["ETFs", "Index, sector and commodity funds", "Virtual SIP", "Available"],
    ["IPOs", "Offer timeline, fundamentals and listing context", "New listings", "Preview"],
    ["Bonds/NPS", "Fixed income, yield and retirement planning", "Wealth planning", "Preview"],
    ["Commodities", "Gold, silver and crude oil context", "GOLD", "₹72,840"],
    ["Forex", "Currency pairs and INR macro signals", "USD/INR", "83.51"],
    ["US Stocks", "Global equities and cross-market context", "US market", "Preview"],
    ["Crypto", "Digital assets with clear risk framing", "Crypto", "Preview"]
  ];
  document.querySelector("#view").innerHTML = heading("One workspace. Every asset class.", "Choose what matters to you. Content, vocabulary and guardrails follow your experience level.") +
    `<div class="data-status"><span class="tag">${profile.tier.toUpperCase()} · ${profile.mode.toUpperCase()}</span><span>Price and market rows are prototypes unless explicitly marked live.</span></div><div class="grid asset-hub-grid">${assets.map(([name, detail, metric, value]) => `<article class="panel asset-hub-card"><div class="asset-hub-top"><span class="tag">${name.toUpperCase()}</span><button class="asset-follow ${profile.assets.includes(name) ? "selected" : ""}" data-asset-hub="${name}" aria-label="${profile.assets.includes(name) ? "Unfollow" : "Follow"} ${name}">${profile.assets.includes(name) ? "Following ✓" : "+ Follow"}</button></div><h2>${name}</h2><p>${detail}</p><div class="market-row"><span>${metric}</span><b>${value}</b></div><button class="text-link" data-open-asset="${name}">Open ${name} hub ↗</button></article>`).join("")}</div>`;
  bindView();
}
async function renderWealth() {
  const feed = await get(`/feed?tier=${profile.tier}&mode=${profile.mode}&assets=${encodeURIComponent(profile.assets.join(","))}`);
  document.querySelector("#view").innerHTML = heading("Markets meet money decisions", "Editorial, wealth education and market context built for the level you choose.") +
    `<div class="grid wealth-feature-grid"><article class="panel wealth-feature"><span class="tag red">ET PRIME · DEEP DIVE</span><h2>What matters when earnings, policy and portfolios meet</h2><p>${starterTier() ? "Start with a plain-language explanation of how market events may affect your household and long-term goals." : "Connect company catalysts with valuation, portfolio exposure and the evidence that could change your view."}</p><button class="btn secondary" data-action="paywall">Preview member research <span class="locked">PRO</span></button></article><article class="panel wealth-feature"><span class="tag">ET WEALTH · LEARN</span><h2>Build financial confidence one concept at a time</h2><p>Tax, insurance, emergency savings and investing basics. Educational examples only; not personal financial advice.</p><button class="btn" data-go="sandbox">Open Learn-by-doing ↗</button></article></div>` +
    pillarLinks([
      ["Personal finance", "Budgeting, goals and financial resilience", "sandbox", "◉"],
      ["Tax & insurance", "Understand trade-offs before choosing a product", "sandbox", "▤"],
      ["Economy & policy", "Track changes with market and household context", "intelligence", "⌁"],
      ["Mind Over Money", "Behavioral finance and investing discipline", "sandbox", "✦"]
    ]) +
    `<div class="section-row"><h2>Today's adaptive market context</h2><button class="text-link" data-go="feed">Open all stories →</button></div><div class="story-list">${feed.stories.slice(0, 2).map(storyCard).join("")}</div><p class="disclaimer">Educational prototype. No personalized investment, tax or insurance advice is provided.</p>`;
  bindView();
}
async function renderOverview() {
  const [feed, mood, port] = await Promise.all([get(`/feed?tier=${profile.tier}&mode=${profile.mode}&assets=${encodeURIComponent(profile.assets.join(","))}`), get("/market-mood"), get("/sandbox/portfolio")]);
  const beginnerCopy = starterTier();
  document.querySelector("#view").innerHTML = heading("Your market, made clearer", `A focused ${profile.mode.toLowerCase()} workspace. Your settings shape the signal, not the substance.`) +
    `<div class="grid overview-grid"><div class="panel hero-panel"><span class="tag">YOUR ${profile.tier.toUpperCase()} VIEW</span><h2>${beginnerCopy ? "Start with what changed, then decide what matters." : profile.tier === "Godmode" ? "Breadth is positive. Follow the flows, not the noise." : "Track the signal. Keep the decision yours."}</h2><p>${beginnerCopy ? "Plain-language market context, clear risk labels and no derivatives prompts." : `${profile.mode} context across ${profile.assets.slice(0, 3).join(", ")}. Learn more when you need to, and keep your shortlist close.`}</p><button class="btn" data-go="discovery">Explore markets <span>↗</span></button></div><div class="panel ritual"><div class="ritual-head"><h3>Market ritual</h3><span class="tag green">PRE-MARKET BRIEF</span></div><div><h2>One good read. One clear next step.</h2><p>${feed.stories[0].title}</p></div><div class="ritual-footer"><span class="streak">Discipline streak <b>${profile.streak || 3} days</b> · read, review, or learn</span><button class="text-link" data-action="learn">Continue learning →</button></div></div></div>` +
    statCards([["NIFTY 50", "25,241.80", "+0.62% today", "positive"], ["ADVANCES / DECLINES", `${mood.advances} / ${mood.declines}`, "Breadth remains constructive"], ["PAPER PORTFOLIO", money(port.currentValue), "Virtual, not real holdings"], ["DAILY NOISE CUT", profile.researchMode ? "18 min" : "0 min", "Estimated from your hygiene settings"]]) +
    `<div class="section-row"><h2>Explore the market workspace</h2><button class="text-link" data-action="tier">Set all-page depth →</button></div>${pillarLinks([["Discover", "Screen companies and market movers", "discovery", "⌕"], ["AI research", "Stories, company context and evidence", "research-hub", "◉"], ["Portfolio & alerts", "Track practice positions and triggers", "portfolio-hub", "◌"], ["Market intelligence", "Breadth, sectors and macro", "intelligence", "⌁"], ["Asset classes", "Equities, funds, IPOs and more", "asset-hubs", "▤"], ["Editorial & wealth", "Learning and personal finance", "wealth", "✦"]])}` +
    `<div class="grid feed-layout"><div>${panelTitle("For your watchlist", `<button class="text-link" data-go="feed">All market stories →</button>`)}<div class="story-list">${feed.stories.slice(0, 2).map(storyCard).join("")}</div></div><div>${panelTitle("Your workspace")}<div class="panel side-card"><span class="eyebrow">INVESTOR PROFILE</span><p><b>${profile.tier} · ${profile.mode}</b><br>${profile.assets.join(" · ")}</p><button class="btn secondary small" data-action="tier">Adjust your view</button></div><div class="panel side-card" style="margin-top:10px"><div class="ritual-head"><b class="panel-title">Daily brief</b><span class="tag">4:00 PM</span></div><p>Post-market wrap: the biggest move, the key driver, and what enters tomorrow.</p></div></div></div>`;
  bindView();
}
function storyCard(s) {
  return `<article class="panel story"><div class="story-symbol">${s.symbol}<br><span class="tag">${s.asset}</span></div><div><h3>${s.title}</h3><p>${s.summary}</p><div class="story-meta"><span>${s.time}</span><span>·</span><span>${s.impact}</span><button class="text-link" data-stock="${s.symbol}">10-second story ↗</button><button class="text-link" data-action="explain">Explain at my level</button></div></div></article>`;
}
async function renderFeed() {
  const feed = await get(`/feed?tier=${profile.tier}&mode=${profile.mode}&assets=${encodeURIComponent(profile.assets.join(","))}`);
  document.querySelector("#view").innerHTML = heading("Your adaptive market brief", "One stream across the assets you follow. Summaries change with your skill tier.") + `<div class="feed-asset-list">${["Equities", "F&O", "Mutual Funds", "ETFs", "IPOs", "Bonds/NPS", "Commodities", "Forex", "US Stocks", "Crypto"].map(a => `<button class="asset-chip ${profile.assets.includes(a) ? "selected" : ""}" data-asset="${a}">${a}</button>`).join("")}</div><div class="grid feed-layout" style="margin-top:16px"><div><div class="story-list">${feed.stories.map(storyCard).join("")}<article class="panel story"><div class="story-symbol">ET PRIME<br><span class="tag red">DEEP DIVE</span></div><div><h3>What investors should track as policy priorities shift</h3><p>${starterTier() ? "A clear explainer on how policy can change prices, household costs and long-term returns." : "Policy catalysts, earnings sensitivity and portfolio implications across sectors."}</p><div class="story-meta"><span>ET Editorial · 2 hr ago</span><button class="text-link" data-action="paywall">Read the full analysis <span class="locked">PRO</span></button></div></div></article></div></div><aside class="side-stack"><div class="panel side-card"><b class="panel-title">Explain at my level</b><p>Every story can become a short lesson at your current tier. No derivatives recommendations.</p><button class="btn secondary small" data-action="explain">Explain a concept</button></div><div class="panel side-card"><b class="panel-title">Your daily discipline</b><p>One lesson today keeps the streak alive. Activity rewards learning, never trading volume.</p><button class="btn secondary small" data-action="learn">Open Academy</button></div></aside></div>`;
  bindView();
}
async function renderScreener() {
  const preset = starterTier() ? "safe bluechips" : fundamentalsTier() ? "high ROCE low debt" : "";
  const data = await get(`/screener?tier=${profile.tier}&query=${encodeURIComponent(preset)}`);
  document.querySelector("#view").innerHTML = heading("Find the signal in the market", "Natural language in. Rules you can inspect, tune and save.", `<button class="btn secondary" data-action="screen-alert">Alert on entry</button><button class="btn secondary" data-action="export">↓ Export CSV <span class="locked">PRO</span></button>`) +
    `<div class="tier-list" style="margin-bottom:14px">${tiers.map(t => `<button class="tier-option ${profile.tier === t ? "active" : ""}" data-tier="${t}">${t}</button>`).join("")}</div><div class="preset-row">${["Safe Bluechips", "Consistent SIP wealth creators", "High ROCE + Low Debt", "Undervalued Growth", "RSI below 40"].map(p => `<button class="preset ${preset.toLowerCase() === p.toLowerCase() ? "active" : ""}" data-query="${p}">${p}</button>`).join("")}</div><form class="screen-tools" id="screen-form"><input class="field" name="query" id="screen-query" value="${preset}" placeholder="Try: PE < 35, ROCE > 18"><button class="btn">Run screen</button><span class="tag">${profile.tier} columns</span></form><div id="screen-results">${makeRows(data.rows)}</div><div class="section-row"><span class="tag">DATA STATUS: ${data.dataStatus.toUpperCase()}</span><button class="text-link" data-action="architecture">How this screen works</button></div>`;
  bindView();
}
async function runScreen(q) {
  const data = await get(`/screener?tier=${profile.tier}&query=${encodeURIComponent(q)}`);
  document.querySelector("#screen-results").innerHTML = data.rows.length ? makeRows(data.rows) : `<div class="panel empty">No matches. Try a broader rule.</div>`;
  bindStockButtons();
}
async function renderAgents() {
  const { alerts } = await get("/alerts");
  document.querySelector("#view").innerHTML = heading("Let the right signal find you", "Set a price level or a one-line news agent. Delivery previews are simulated.") +
    `<div class="grid agent-grid"><form class="panel form-panel" id="alert-form"><b class="panel-title">Create a price alert</b><label for="symbol">Stock</label><select class="field" id="symbol" name="symbol">${["RELIANCE", "TCS", "INFY", "HDFCBANK", "ITC", "LT", "TATAMOTORS", "SUNPHARMA"].map(x => `<option>${x}</option>`).join("")}</select><label for="condition">Notify me when price crosses</label><div class="trade-form"><select class="field" name="condition"><option value="above">rises above</option><option value="below">falls below</option></select><input class="field" type="number" name="threshold" step=".05" placeholder="₹ price"></div><label for="agent-prompt">Or describe a news agent</label><input class="field" id="agent-prompt" name="prompt" placeholder="Alert if Nifty IT drops 3% on high volume"><button class="btn" style="margin-top:14px">Save alert</button><button class="btn secondary" type="button" id="simulate">Simulate trigger</button></form><div class="panel preview-panel"><b class="panel-title">Your alert preview</b><p style="font-size:10px;color:var(--muted)">Private preview · No message is sent to WhatsApp, iMessage or Push.</p><div class="agent-preview"><div class="phone"><div class="phone-top">WHATSAPP PREVIEW · SIMULATED</div><div class="bubble"><b>ET Markets OS · now</b><span id="alert-preview">Your rule is ready. A matching signal will open the stock research panel.</span><br><a href="/et-markets-os" style="color:var(--brand-red)">Review signal ↗</a></div></div></div>${alerts.length ? `<div class="section-row"><h2>Saved alerts (${alerts.length})</h2></div><div>${alerts.map(a => `<div class="market-row"><span><b>${escapeHTML(a.symbol || "NEWS AGENT")}</b> · ${escapeHTML(a.condition || "watches")} ${a.threshold ? money(a.threshold) : escapeHTML(a.prompt || a.query || "")}</span><button class="text-link" data-delete="${escapeHTML(a.id)}">Remove</button></div>`).join("")}</div>` : "<div class='empty'>No alerts yet. Create one to see it here.</div>"}</div></div>`;
  bindView();
}
async function renderSandbox() {
  const p = await get("/sandbox/portfolio");
  document.querySelector("#view").innerHTML = heading("Learn, then practice", "Progress rewards better decisions, not more trades.") + `<div class="grid learn-grid"><article class="panel lesson"><span class="tag">INVESTING BASICS · ${profile.tier.toUpperCase()}</span><h3>What does a price-to-earnings ratio tell you?</h3><p>It compares a share price with the company's earnings per share. A lower number is not automatically a bargain: growth, quality and risk matter too.</p><div class="progress-track"><span style="width:${Math.min(100, (profile.learningProgress || 2) * 12)}%"></span></div><small>${profile.learningProgress || 2} of 8 concepts complete</small><button class="text-link" data-action="complete-lesson">Mark concept complete →</button></article><article class="panel lesson"><span class="tag">DISCIPLINE STREAK</span><h3>${profile.streak || 3} days of deliberate learning</h3><p>Read one idea, review an earnings alert, or keep a virtual SIP plan. No rewards for trading frequency.</p><button class="btn secondary small" data-action="learn">Continue track</button></article></div>${statCards([["INVESTED", money(p.invested), "Virtual capital"], ["CURRENT VALUE", money(p.currentValue), "Sample prices"], ["PAPER P&L", (p.pnl >= 0 ? "+" : "") + money(p.pnl), p.invested ? "Sample market mark" : "Add a simulated position", p.pnl >= 0 ? "positive" : "negative"], ["VIRTUAL XIRR", Number.isFinite(p.xirr) ? `${p.xirr.toFixed(1)}%` : "Pending", Number.isFinite(p.xirr) ? "Annualized from dated virtual trades" : "Needs at least one day of trade history"]])}<div class="panel side-card"><b class="panel-title">Paper trade at sample market price</b><form class="trade-form" id="trade-form"><select class="field" name="symbol">${["RELIANCE", "TCS", "INFY", "HDFCBANK", "ITC", "LT"].map(x => `<option>${x}</option>`).join("")}</select><input class="field" type="number" name="quantity" min="1" value="1" aria-label="Quantity"><button class="btn small">Add virtual position</button></form><p>All marks in this sandbox are sample/fallback data. This is not a broker order.</p></div><div class="section-row"><h2>Paper holdings</h2></div>${p.holdings.length ? makeRows(p.holdings, false) : `<div class="panel empty">Your virtual portfolio is empty. Add a paper position to see invested value, current value and P&L.</div>`}<div class="panel side-card" style="margin-top:14px"><b class="panel-title">Virtual SIP simulator</b><form id="sip-form" class="trade-form"><select class="field" name="symbol"><option>NIFTYBEES</option><option>GOLDBEES</option></select><input class="field" type="number" name="amount" min="100" value="5000" aria-label="Monthly SIP amount"><button class="btn secondary small">Save monthly SIP</button></form><p>Projection assumes a fixed 1% monthly return for illustration. It is not based on historical fund returns.</p>${p.sipModels?.map(s => `<div class="market-row"><span>${escapeHTML(s.symbol)} · ${s.months} contribution(s) · invested ${money(s.invested)}</span><b>Modeled ${money(s.modeledValue)}</b></div>`).join("") || ""}</div>`;
  bindView();
}
async function renderPortfolio() {
  const p = await get("/sandbox/portfolio");
  document.querySelector("#view").innerHTML = heading("Portfolio X-Ray", "A simulated broker sync, transparent portfolio math and flags to investigate.", `<button class="btn secondary" data-action="paywall">Full X-Ray <span class="locked">PRO</span></button>`) + `<div class="panel side-card"><div class="ritual-head"><b class="panel-title">Connect a sample source</b><span class="tag">SIMULATED SYNC</span></div><p>Preview the CDSL e-CAS, Zerodha Kite or Groww experience. No credentials are collected and no account is connected.</p><div class="head-actions"><button class="btn secondary small" data-action="sync">CDSL e-CAS</button><button class="btn secondary small" data-action="sync">Zerodha Kite</button><button class="btn secondary small" data-action="sync">Groww</button></div></div>${statCards([["INVESTED", money(p.invested), "Simulated holdings"], ["CURRENT VALUE", money(p.currentValue), "Sample quote marks"], ["UNREALIZED P&L", (p.pnl >= 0 ? "+" : "") + money(p.pnl), "Before costs and tax", p.pnl >= 0 ? "positive" : "negative"], ["ANNUALIZED RETURN", `${p.xirr.toFixed(1)}%`, "Illustrative, not broker verified"]])}<div class="section-row"><h2>Holdings overview</h2><button class="btn secondary small" data-action="xray">Run sample audit</button></div>${p.holdings.length ? makeRows(p.holdings, false) : `<div class="panel empty">Add virtual holdings in Learn & sandbox, or use Simulated Sync to see the X-Ray flow.</div>`}<div id="xray-output"></div>`;
  bindView();
}
async function renderMarkets() {
  const m = await get("/market-mood");
  document.querySelector("#view").innerHTML = heading("Market pulse", "Breadth first, then the index and macro context. Values clearly marked when illustrative.") + statCards([["ADVANCES", m.advances, "Across tracked companies", "positive"], ["DECLINES", m.declines, "Across tracked companies", "negative"], ["52-WEEK HIGHS", m.high52w, "New highs today"], ["52-WEEK LOWS", m.low52w, "New lows today"]]) + `<div class="grid feed-layout"><div class="panel side-card"><div class="section-row"><h2>Indices & macro</h2><span class="tag">SAMPLE FEED</span></div>${m.indices.map(i => `<div class="market-row"><span>${i.name}</span><strong>${i.value.toLocaleString("en-IN")} <em class="${i.change >= 0 ? "positive" : "negative"}">${i.change > 0 ? "+" : ""}${i.change}%</em></strong></div>`).join("")}</div><div class="panel side-card"><span class="eyebrow">INSTITUTIONAL FLOWS · ₹ CRORE</span><div class="section-row"><h2>FII / DII</h2></div><div class="market-row"><span>Foreign investors</span><strong class="negative">${m.fii.toLocaleString("en-IN")}</strong></div><div class="market-row"><span>Domestic institutions</span><strong class="positive">+${m.dii.toLocaleString("en-IN")}</strong></div><p>Sample data for product demonstration, not a live market feed.</p></div></div><div class="section-row"><h2>Sector heatmap</h2><span class="tag">ILLUSTRATIVE</span></div><div class="grid stat-grid">${[["IT", "+1.2%", "positive"], ["AUTO", "-0.4%", "negative"], ["BANKS", "+0.7%", "positive"], ["PHARMA", "+0.3%", "positive"]].map(x => `<div class="panel stat"><label>${x[0]}</label><strong class="${x[2]}">${x[1]}</strong><small>Relative sector move</small></div>`).join("")}</div>`;
  bindView();
}
function renderResearch() {
  document.querySelector("#view").innerHTML = heading("Less noise. More research.", "Research mode removes simulated interruption patterns and lets you tune what returns.") + `<div class="panel side-card"><div class="ritual-head"><b class="panel-title">Zero-Ad Research Mode</b><button class="research-toggle" id="research-toggle-card"><span class="toggle-dot"></span> ${profile.researchMode ? "ON" : "OFF"}</button></div><p>When ON, this prototype hides upsell interruptions, autoplay video and unrelated F&O prompts. This is a product simulation, not an ET Markets settings change.</p><div class="section-row"><h2>Notification hygiene</h2><span class="tag green">Daily noise cut · ${profile.researchMode ? "18 min" : "0 min"}</span></div>${Object.entries({ market: "Market-wide alerts", watchlist: "Watchlist price and earnings", editorial: "Editorial recommendations" }).map(([k, label]) => `<div class="market-row"><span>${label}</span><input type="checkbox" data-notification="${k}" ${profile.notifications?.[k] ? "checked" : ""} aria-label="${label}"></div>`).join("")}<p>Alert frequency controls are designed around signal priority, not notification volume.</p></div>`;
  document.querySelector("#friction").classList.toggle("hidden", profile.researchMode);
  bindView();
}
function renderMembership() {
  const pro = profile.subscription === "Pro";
  document.querySelector("#view").innerHTML = heading("One plan. One clear value exchange.", "No secondary paywalls for Prime members. Feature locks appear before you invest time.") + `<div class="grid overview-grid"><div class="panel hero-panel"><span class="tag ${pro ? "green" : "red"}">${pro ? "ET MARKETS PRO ACTIVE" : "FREE PLAN"}</span><h2>${pro ? "Your research workspace, without interruptions." : "Upgrade only when the unlocked value is clear."}</h2><p>${pro ? "This month: 14 price alerts fired, 3 sample portfolio flags reviewed, 420 noisy notifications blocked." : "One unified plan for advanced screeners, more agents and the full portfolio audit."}</p>${pro ? `<button class="btn secondary" data-action="value">View value recap</button>` : `<button class="btn" data-action="paywall">See what Pro unlocks</button>`}</div><div class="panel side-card"><span class="eyebrow">YOUR MONTHLY VALUE RECAP</span><h2 style="font:600 23px Newsreader,serif">${pro ? "14 alerts · 3 flags · 420 blocked" : "Know before you upgrade"}</h2><p>All metrics in this prototype are illustrative. No subscription is charged; trial activation is simulated.</p></div></div><div class="section-row"><h2>Two tiers, no surprise gates</h2></div><div class="panel table-wrap"><table class="data-table"><thead><tr><th>FEATURE</th><th>FREE</th><th>ET MARKETS PRO</th></tr></thead><tbody>${[["Personalized multi-asset feed", "✓", "✓"], ["Learning and paper sandbox", "✓", "✓"], ["Price alerts", "3 active", "Unlimited"], ["CSV exports", "Pro locked", "✓"], ["Full portfolio X-Ray", "Preview", "✓"], ["Zero-Ad Research Mode", "✓", "✓"], ["No secondary paywalls", "✓", "✓"]].map(r => `<tr><td class="company">${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join("")}</tbody></table></div>`;
  bindView();
}
async function renderAudit() {
  const { modules } = await get("/architecture");
  const audit = [
    ["Discovery & screeners", 8, 4, 6, "Natural-language query with editable rules and export entitlements."],
    ["AI & deep research", 7, 5, 6, "Inline explainers, research panel and visible data provenance."],
    ["Portfolio, tracking & alerts", 6, 7, 5, "Custom price and screener-entry agents plus simulated X-Ray."],
    ["Live market intelligence", 8, 5, 6, "Breadth, flows and macro signals together."],
    ["Multi-asset hubs", 7, 6, 5, "One adaptive feed across ten asset classes."],
    ["ET editorial & wealth", 8, 4, 6, "Contextual reading with tier-aware explanations."]
  ];
  document.querySelector("#view").innerHTML = heading("A product-user platform audit", "Directional prototype scores, not measured ET user research.") + `<div class="panel table-wrap"><table class="data-table audit-table"><thead><tr><th>ET MARKETS PILLAR</th><th>UTILITY</th><th>FRICTION</th><th>ACTIONABILITY</th><th>UPGRADED SOLUTION</th></tr></thead><tbody>${audit.map(r => `<tr><td>${r[0]}</td><td><span class="score positive">${r[1]}/10</span></td><td><span class="score negative">${r[2]}/10</span></td><td><span class="score">${r[3]}/10</span></td><td style="text-align:left;white-space:normal;min-width:250px">${r[4]}</td></tr>`).join("")}</tbody></table></div><div class="section-row"><h2>10 modules → purpose → KPI</h2><button class="text-link" data-action="architecture">Open the full growth map →</button></div><div class="panel side-card map-list">${modules.map((m, i) => `<div class="map-item"><b>${String(i + 1).padStart(2, "0")} · ${m.name}</b><span>${m.kpi}</span></div>`).join("")}</div><p style="color:var(--muted);font-size:10px;margin-top:14px">Scores are a hypothesis to validate through customer interviews, usage analytics and experiments. KPI projections in the pitch are directional, not forecasts.</p>`;
  bindView();
}
function bindView() {
  document.querySelectorAll("[data-go]").forEach(b => b.onclick = () => go(b.dataset.go));
  document.querySelectorAll("[data-action]").forEach(b => b.onclick = () => action(b.dataset.action));
  document.querySelectorAll("[data-tier]").forEach(b => b.onclick = () => setTier(b.dataset.tier));
  document.querySelectorAll("[data-stock]").forEach(b => b.onclick = () => stockPanel(b.dataset.stock));
  document.querySelectorAll("[data-asset]").forEach(b => b.onclick = () => toggleAsset(b.dataset.asset));
  document.querySelectorAll("[data-asset-hub]").forEach(b => b.onclick = () => toggleAsset(b.dataset.assetHub));
  document.querySelectorAll("[data-open-asset]").forEach(b => b.onclick = () => openAssetHub(b.dataset.openAsset));
  document.querySelectorAll("[data-delete]").forEach(b => b.onclick = () => deleteAlert(b.dataset.delete));
  const f = document.querySelector("#screen-form");
  if (f) f.onsubmit = e => { e.preventDefault(); runScreen(new FormData(f).get("query")); };
  document.querySelectorAll("[data-query]").forEach(b => b.onclick = () => { document.querySelector("#screen-query").value = b.dataset.query; runScreen(b.dataset.query); });
  const af = document.querySelector("#alert-form"); if (af) af.onsubmit = saveAlert;
  const sim = document.querySelector("#simulate"); if (sim) sim.onclick = simulate;
  const tf = document.querySelector("#trade-form"); if (tf) tf.onsubmit = addTrade;
  const sf = document.querySelector("#sip-form"); if (sf) sf.onsubmit = async e => { await saveSip(e); renderSandbox(); };
  document.querySelectorAll("[data-notification]").forEach(c => c.onchange = () => saveProfile({ notifications: { ...profile.notifications, [c.dataset.notification]: c.checked } }));
  const rt = document.querySelector("#research-toggle-card"); if (rt) rt.onclick = toggleResearch;
}
function bindStockButtons() { document.querySelectorAll("[data-stock]").forEach(b => b.onclick = () => stockPanel(b.dataset.stock)); }
function go(view) {
  currentView = view;
  const next = pillarRoutes[view] || (view === "overview" ? "/et-markets-os" : `/et-markets-os?view=${encodeURIComponent(view)}`);
  if (`${location.pathname}${location.search}` !== next) history.pushState({ view }, "", next);
  render();
}
async function setTier(t) { profile.tier = t; await saveProfile({ tier: t }); render(); toast(`${t} view applied across the workspace`); }
async function saveProfile(data) { profile = { ...profile, ...data }; await post("/user/profile", data); }
async function toggleResearch() { profile.researchMode = !profile.researchMode; await saveProfile({ researchMode: profile.researchMode }); render(); }
async function toggleAsset(asset) {
  if (asset === "F&O" && starterTier()) {
    openModal(`<span class="eyebrow">STARTER GUARDRAIL</span><h2>Start with the basics first</h2><p>Futures and options can magnify losses and stay hidden in ${profile.tier} mode. Build confidence with cash equities, funds and the paper sandbox before exploring derivatives.</p><button class="btn" id="beginner-learn">Learn about risk</button>`);
    document.querySelector("#beginner-learn").onclick = () => { document.querySelector("#modal").close(); go("sandbox"); };
    return;
  }
  profile.assets = profile.assets.includes(asset) ? profile.assets.filter(x => x !== asset) : [...profile.assets, asset];
  if (!profile.assets.length) profile.assets = ["Equities"];
  await saveProfile({ assets: profile.assets });
  render();
}
async function openAssetHub(asset) {
  if (asset === "F&O" && starterTier()) return toggleAsset(asset);
  if (!profile.assets.includes(asset)) {
    profile.assets = [...profile.assets, asset];
    await saveProfile({ assets: profile.assets });
  }
  go("feed");
}
async function saveAlert(e) {
  e.preventDefault(); const f = new FormData(e.currentTarget); const symbol = f.get("symbol"), prompt = f.get("prompt");
  if (!prompt && !(Number(f.get("threshold")) > 0)) { toast("Enter a price threshold or a news-agent rule."); return; }
  const payload = prompt ? { type: "news-agent", prompt, symbol } : { type: "price", symbol, condition: f.get("condition"), threshold: Number(f.get("threshold")) };
  await post("/alerts", payload); toast("Alert saved. Delivery is simulated."); renderAgents();
}
async function simulate() {
  const prompt = document.querySelector("#agent-prompt").value.trim();
  const result = await post("/alerts/evaluate", prompt ? { simulatePrompt: prompt, symbol: document.querySelector("#symbol").value } : {});
  document.querySelector("#alert-preview").textContent = result.fired[0]?.whatsapp || "No price condition matched at the current sample quote. Adjust the level and simulate again.";
  toast(result.fired.length ? "Simulated trigger fired" : "Agent evaluation complete. Preview updated.");
}
async function deleteAlert(id) { await fetch(`${API}/alerts?id=${encodeURIComponent(id)}`, { method: "DELETE" }); renderAgents(); toast("Alert removed"); }
async function addTrade(e) { e.preventDefault(); const f = new FormData(e.currentTarget); await post("/sandbox/trade", { symbol: f.get("symbol"), quantity: Number(f.get("quantity")) }); toast("Virtual position saved"); renderSandbox(); }
async function saveSip(e) { e.preventDefault(); const f = new FormData(e.currentTarget); await post("/sandbox/sip", { symbol: f.get("symbol"), amount: Number(f.get("amount")) }); toast("Monthly virtual SIP saved"); }
async function action(name) {
  if (name === "tier") {
    openModal(`<span class="eyebrow">ADAPTIVE SETTINGS</span><h2>Set your market view</h2><p>Switching levels changes feed framing, density, screener presets and guardrails across every page.</p><div class="tier-list">${tiers.map(t => `<button class="tier-option ${profile.tier === t ? "active" : ""}" data-modal-tier="${t}">${t}</button>`).join("")}</div><p>Mode</p><div class="tier-list"><button class="tier-option" data-mode="Investor">Investor</button><button class="tier-option" data-mode="Trader">Trader</button><button class="tier-option" data-mode="Both">Both</button></div><p>Explorer and Beginner hide F&O prompts and use plain-language explanations.</p>`);
    document.querySelectorAll("[data-modal-tier]").forEach(b => b.onclick = async () => { await setTier(b.dataset.modalTier); document.querySelector("#modal").close(); });
    document.querySelectorAll("[data-mode]").forEach(b => b.onclick = async () => { await saveProfile({ mode: b.dataset.mode }); document.querySelector("#modal").close(); render(); });
  }
  if (name === "paywall") {
    openModal(`<span class="eyebrow">ONE UNIFIED PLAN · NO SECONDARY PAYWALLS</span><h2>Unlock ${currentView === "screener" ? "CSV export and advanced screeners" : currentView === "portfolio" ? "the full portfolio red-flag X-Ray" : "ET Markets Pro"}</h2><p>Full company screening, unlimited alert agents, advanced portfolio diagnostics and one quieter research experience.</p><table><tr><th></th><th>Free</th><th>Pro</th></tr><tr><td>Core research</td><td>✓</td><td>✓</td></tr><tr><td>Advanced exports & agents</td><td>Limited</td><td>✓</td></tr><tr><td>Secondary paywalls</td><td>None</td><td>None</td></tr></table><p>14-day free trial · Simulated only · No payment details collected.</p><button id="start-trial" class="btn">Start 14-day free trial (simulated)</button>`);
    document.querySelector("#start-trial").onclick = async () => { await saveProfile({ subscription: "Pro" }); document.querySelector("#modal").close(); render(); toast("ET Markets Pro trial simulated. Pro features unlocked."); };
  }
  if (name === "export") {
    if (profile.subscription !== "Pro") return action("paywall");
    const data = await get(`/screener?tier=${profile.tier}&query=${encodeURIComponent(document.querySelector("#screen-query")?.value || "")}`);
    const keys = Object.keys(data.rows[0] || {}), csv = [keys.join(","), ...data.rows.map(r => keys.map(k => `"${String(r[k]).replaceAll('"', '""')}"`).join(","))].join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "et-markets-screener.csv"; a.click(); URL.revokeObjectURL(a.href); toast("CSV downloaded");
  }
  if (name === "explain") openModal(`<span class="eyebrow">EXPLAIN AT ${profile.tier.toUpperCase()} LEVEL</span><h2>What does market breadth tell you?</h2><p>${starterTier() ? "Breadth compares how many shares rose with how many fell. A rising index can hide weakness if only a few large stocks are up." : "Advance/decline breadth measures participation beyond index-weighted moves. Pair it with sector breadth and volume before drawing conclusions."}</p><button class="btn" id="finish-lesson">Count this as today's lesson</button>`);
  if (name === "learn") go("sandbox");
  if (name === "screen-alert") {
    const query = document.querySelector("#screen-query")?.value.trim();
    if (!query) return toast("Enter a screen query before saving an entry alert.");
    await post("/alerts", { type: "screener", query });
    toast("Screener-entry alert saved");
  }
  if (name === "complete-lesson") { await saveProfile({ learningProgress: (profile.learningProgress || 2) + 1, streak: (profile.streak || 3) + 1 }); render(); }
  if (name === "sync") toast("Sample broker connection preview. No account connected.");
  if (name === "xray") {
    const p = await get("/sandbox/portfolio"), result = await post("/portfolio/xray", { holdings: p.holdings });
    document.querySelector("#xray-output").innerHTML = `<div class="panel side-card" style="margin-top:12px"><div class="section-row"><h2>Sample audit</h2><span class="tag">${result.dataStatus}</span></div><div class="market-row"><span>Top sector concentration</span><b>${result.sectorConcentration}%</b></div><div class="market-row"><span>Weighted P/E</span><b>${result.weightedPE}</b></div><p>${result.redFlags.map(x => `${x.symbol}: ${x.flag}`).join("<br>") || "No sample leverage flags. This is not a complete earnings audit."}</p></div>`;
  }
  if (name === "architecture") openArchitecture();
  if (name === "value") openModal(`<span class="eyebrow">ILLUSTRATIVE MONTHLY VALUE RECAP</span><h2>Your quieter research month</h2><div class="map-list"><div class="map-item"><b>14</b><span>price alerts delivered</span></div><div class="map-item"><b>3</b><span>portfolio flags surfaced</span></div><div class="map-item"><b>420</b><span>noisy notifications blocked</span></div></div><p>Illustrative prototype metrics, not user performance data.</p>`);
}
async function stockPanel(symbol) {
  let d;
  try { d = await get(`/quote?symbol=${encodeURIComponent(symbol)}`); } catch { d = { quote: { symbol, company: symbol, price: 0, change: 0, pe: "Not available", roce: "Not available", sector: "Not available" }, dataStatus: "fallback" }; }
  const q = d.quote;
  openModal(`<span class="eyebrow">ETSTOCKIQ · ${q.symbol} · ${String(d.dataStatus).toUpperCase()}</span><h2>${q.company}</h2><p><b style="font:500 19px 'DM Mono',monospace">${money(q.price)}</b> <span class="${q.change >= 0 ? "positive" : "negative"}">${q.change}% today</span></p><div class="map-list"><div class="map-item"><b>10-second story</b><span>Track valuation and earnings delivery</span></div><div class="map-item"><b>Bull / bear</b><span>Growth outlook / execution risk</span></div><div class="map-item"><b>Management watch</b><span>Review promises against filings</span></div><div class="map-item"><b>Trader levels</b><span>${profile.tier === "Beginner" ? "Hidden for Beginner" : "Sample levels, not a recommendation"}</span></div></div><p>Quotes are marked ${d.dataStatus}. Any fallback values are illustrative and may be stale.</p><button class="btn secondary small" id="panel-alert">Set price alert</button> <button class="btn secondary small" id="panel-watchlist">Add to watchlist</button>`);
  document.querySelector("#panel-alert").onclick = () => { document.querySelector("#modal").close(); go("agents"); document.querySelector("#symbol").value = symbol; };
  document.querySelector("#panel-watchlist").onclick = async () => { await post("/watchlist", { symbol }); toast(`${symbol} added to your watchlist`); };
}
function openArchitecture() {
  const modules = [
    ["01", "Adaptive onboarding", "Set skill, mode and assets", "Activation & Day-1 retention"],
    ["02", "Multi-asset feed", "Follow news and data in one adaptive stream", "DAU & habit loop"],
    ["03", "Screener + StockIQ", "Filter a research question and inspect a stock story", "Utility & paid conversion"],
    ["04", "Custom agents", "Return to price, screen and news changes", "Retention & re-engagement"],
    ["05", "Learn + sandbox", "Build confidence through learning and virtual practice", "Trust & paid funnel"],
    ["06", "Portfolio X-Ray", "Review allocation, performance and sample flags", "Switching cost & churn prevention"],
    ["07", "Market intelligence", "Understand breadth, sector, flows and macro context", "Intraday engagement"],
    ["08", "Research hygiene", "Reduce interruptions and tune notification categories", "Churn prevention & trust"],
    ["09", "Unified membership", "See a single, clear Free-to-Pro value exchange", "Conversion & ARPU"],
    ["10", "Platform audit", "Review utility, friction and upgrade opportunities", "Executive alignment"]
  ];
  openModal(`<span class="eyebrow">ARCHITECTURE & GROWTH MAP</span><h2>Every module earns its place</h2><div class="map-list">${modules.map(x => `<div class="map-item"><b>${x[0]} · ${x[1]}<br><small>${x[2]}</small></b><span>${x[3]}</span></div>`).join("")}</div>`);
}
function openModal(content) {
  document.querySelector("#modal-content").innerHTML = content;
  document.querySelector("#modal").showModal();
  const lesson = document.querySelector("#finish-lesson");
  if (lesson) lesson.onclick = async () => { await saveProfile({ learningProgress: (profile.learningProgress || 2) + 1, streak: (profile.streak || 3) + 1 }); document.querySelector("#modal").close(); toast("Learning progress saved"); };
}
function bindGlobal() {
  document.querySelectorAll("#nav [data-view]").forEach(b => b.onclick = () => go(b.dataset.view));
  document.querySelectorAll("#pillar-nav [data-view]").forEach(b => b.onclick = () => go(b.dataset.view));
  document.querySelector("#pitch-link").onclick = () => location.href = "/et-markets-os/pitch";
  document.querySelector("#architecture-button").onclick = openArchitecture;
  document.querySelector("#tier-control").onclick = () => action("tier");
  document.querySelector("#research-toggle").onclick = toggleResearch;
  document.querySelector("#dismiss-friction").onclick = () => document.querySelector("#friction").classList.add("hidden");
  document.querySelector("#modal .close-modal").onclick = () => document.querySelector("#modal").close();
  document.querySelector("#api-status").onclick = async () => {
    const h = await get("/health");
    openModal(`<span class="eyebrow">API BRIDGE</span><h2>Prototype services are running</h2><p>Upstream: ${h.upstream}. Cache: ${h.cache.entries} entries · ${h.cache.ttlSeconds}s TTL.</p><p>Market mood, sample feed and screener are clearly marked as prototype data. Quote requests try ET endpoints and fall back if unavailable.</p>`);
  };
  const search = document.querySelector("#global-search");
  search.onkeydown = e => {
    if (e.key === "Enter") {
      const s = search.value.trim().toUpperCase(), known = ["RELIANCE", "TCS", "INFY", "HDFCBANK", "ITC", "LT", "TATAMOTORS", "SUNPHARMA"];
      if (known.includes(s)) stockPanel(s);
      else { go("screener"); setTimeout(() => { const field = document.querySelector("#screen-query"); if (field) { field.value = search.value; runScreen(search.value); } }, 0); }
    }
  };
  document.addEventListener("keydown", e => {
    if (e.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) { e.preventDefault(); search.focus(); }
    if (e.key === "Escape" && document.querySelector("#modal").open) document.querySelector("#modal").close();
    if (/^[1-6]$/.test(e.key) && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) go(["discovery", "research-hub", "portfolio-hub", "intelligence", "asset-hubs", "wealth"][Number(e.key) - 1]);
  });
  window.addEventListener("popstate", () => { currentView = routeView(); render(); });
}
async function boot() {
  currentView = routeView();
  try { profile = await get("/user/profile"); } catch { toast("API unavailable. Refresh after starting the backend."); }
  bindGlobal();
  render();
  if (!profile.onboarded) {
    openModal(`<span class="eyebrow">30-SECOND SETUP · PERSONALIZE YOUR WORKSPACE</span><h2>How do you want to use ET Markets?</h2><p>Pick a starting point. You can change this any time.</p><div class="tier-list">${tiers.map(t => `<button class="tier-option ${profile.tier === t ? "active" : ""}" data-onboard-tier="${t}">${t}</button>`).join("")}</div><p>Choose your mode</p><div class="tier-list"><button class="tier-option active" data-onboard-mode="Investor">Investor</button><button class="tier-option" data-onboard-mode="Trader">Trader</button><button class="tier-option" data-onboard-mode="Both">Both</button></div><p>Choose assets to follow</p><div class="tier-list">${["Equities", "Mutual Funds", "ETFs", "IPOs", "Commodities", "Forex", "US Stocks", "Crypto"].map(a => `<button class="tier-option ${profile.assets.includes(a) ? "active" : ""}" data-onboard-asset="${a}">${a}</button>`).join("")}</div><button class="btn" id="finish-onboarding" style="margin-top:18px">Build my workspace →</button>`);
    let pickedTier = profile.tier, pickedMode = profile.mode, pickedAssets = [...profile.assets];
    document.querySelectorAll("[data-onboard-tier]").forEach(b => b.onclick = () => { pickedTier = b.dataset.onboardTier; document.querySelectorAll("[data-onboard-tier]").forEach(x => x.classList.toggle("active", x === b)); });
    document.querySelectorAll("[data-onboard-mode]").forEach(b => b.onclick = () => { pickedMode = b.dataset.onboardMode; document.querySelectorAll("[data-onboard-mode]").forEach(x => x.classList.toggle("active", x === b)); });
    document.querySelectorAll("[data-onboard-asset]").forEach(b => b.onclick = () => { const asset = b.dataset.onboardAsset; pickedAssets = pickedAssets.includes(asset) ? pickedAssets.filter(x => x !== asset) : [...pickedAssets, asset]; b.classList.toggle("active", pickedAssets.includes(asset)); });
    document.querySelector("#finish-onboarding").onclick = async () => {
      await saveProfile({ tier: pickedTier, mode: pickedMode, assets: pickedAssets.length ? pickedAssets : ["Equities"], onboarded: true });
      document.querySelector("#modal").close();
      render();
      const symbol = new URLSearchParams(location.search).get("symbol");
          if (symbol) stockPanel(symbol.toUpperCase());
    };
  }
  else {
    const symbol = new URLSearchParams(location.search).get("symbol");
    if (symbol) stockPanel(symbol.toUpperCase());
  }
}
boot();
