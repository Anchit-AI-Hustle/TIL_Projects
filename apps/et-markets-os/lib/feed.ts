import type { Asset, FeedItem, Mode, Source, Stock, Tier } from './types.ts';
import { cachedFetch, nowIso } from './upstream.ts';

/** ET RSS sections and the asset class each one feeds. All verified to return 200. */
export const FEEDS: { id: string; section: string; asset: Asset }[] = [
  { id: '2146842', section: 'Stocks', asset: 'Equities' },
  { id: '1977021501', section: 'Markets', asset: 'Equities' },
  { id: '14655708', section: 'IPOs/FPOs', asset: 'IPOs' },
  { id: '359241701', section: 'Mutual Funds', asset: 'Mutual Funds' },
  { id: '1808152121', section: 'Commodities', asset: 'Commodities' },
  { id: '1150221130', section: 'Forex', asset: 'Forex' },
  { id: '82519373', section: 'Crypto', asset: 'Crypto' },
  { id: '837555174', section: 'ET Wealth', asset: 'Bonds/NPS' },
  { id: '1373380680', section: 'Economy & Policy', asset: 'Bonds/NPS' },
];
export const RSS_URL = (id: string) => `https://economictimes.indiatimes.com/rssfeeds/${id}.cms`;

export interface RawItem { title: string; link: string; description: string; pubDate: string; section: string; asset: Asset }

const decode = (s: string) => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
  .replace(/[\u2013\u2014]/g, ', ')
  .replace(/\s+/g, ' ')
  .trim();

export function parseRss(xml: string, section: string, asset: Asset): RawItem[] {
  const items: RawItem[] = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const body = m[1]!;
    const tag = (t: string) => decode(body.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`))?.[1] ?? '');
    const title = tag('title');
    if (!title) continue;
    items.push({ title, link: tag('link'), description: tag('description'), pubDate: tag('pubDate'), section, asset });
  }
  return items;
}

const KW: [RegExp, Asset][] = [
  [/\b(f&o|futures|options|expiry|open interest|call writers?|put writers?|derivatives?|straddle|pcr)\b/i, 'F&O'],
  [/\b(etfs?|exchange traded fund)\b/i, 'ETFs'],
  [/\b(wall street|nasdaq|dow jones|s&p 500|us stocks?|fed(eral reserve)?|nvidia|apple|tesla|microsoft)\b/i, 'US Stocks'],
  [/\b(bitcoin|crypto|ethereum|stablecoin)\b/i, 'Crypto'],
  [/\b(ipo|gmp|grey market premium|listing|anchor investors?|subscribed)\b/i, 'IPOs'],
  [/\b(gold|silver|crude|brent|copper|mcx)\b/i, 'Commodities'],
  [/\b(rupee|usd\/inr|dollar index|forex)\b/i, 'Forex'],
  [/\b(nps|bonds?|g-?sec|yields?|debentures?|ppf|epf|fixed deposits?|fd rates?)\b/i, 'Bonds/NPS'],
  [/\b(mutual funds?|sip|nav|amfi|amc|flexi ?cap|elss)\b/i, 'Mutual Funds'],
];

export function classify(text: string, fallback: Asset): Asset {
  if (fallback !== 'Equities') return fallback;
  for (const [re, a] of KW) if (re.test(text)) return a;
  return 'Equities';
}

const POS = /\b(surges?|jumps?|rall(y|ies)|gains?|soars?|record high|beats?|upgrades?|rises?|climbs?|buy|outperform|bullish|strong|higher|boost)\b/i;
const NEG = /\b(falls?|drops?|slumps?|crash(es)?|plunges?|tanks?|misses?|downgrades?|cuts?|sell|bearish|weak|lower|slides?|declines?|probe|penalty|default)\b/i;
const HIGH = /\b(rbi|fed|policy|results?|q[1-4]|guidance|crash|record|ban|sebi|budget|gdp|inflation|rate cut|rate hike|merger|acquisition|block deal|default)\b/i;

const ALIASES: Record<string, string> = {
  RELIANCE: 'reliance industries|\\bril\\b|reliance', TCS: '\\btcs\\b|tata consultancy', HDFCBANK: 'hdfc bank', ICICIBANK: 'icici bank', INFY: 'infosys|\\binfy\\b',
  SBIN: '\\bsbi\\b(?!\\s+(?:capital|mutual|mf|cards|life|general|securities))|state bank of india', BHARTIARTL: 'bharti airtel|\\bairtel\\b', ITC: '\\bitc\\b', LT: 'larsen|\\bl&t\\b', AXISBANK: 'axis bank',
  KOTAKBANK: 'kotak', BAJFINANCE: 'bajaj finance', MARUTI: 'maruti', ASIANPAINT: 'asian paints', TITAN: '\\btitan\\b', SUNPHARMA: 'sun pharma',
  WIPRO: 'wipro', HCLTECH: 'hcl tech|hcltech', TECHM: 'tech mahindra', TMPV: 'tata motors', NTPC: '\\bntpc\\b', POWERGRID: 'power grid', ONGC: '\\bongc\\b',
  COALINDIA: 'coal india', ULTRACEMCO: 'ultratech', NESTLEIND: 'nestle', DRREDDY: "dr\\.? reddy", CIPLA: '\\bcipla\\b', 'M&M': 'mahindra & mahindra|\\bm&m\\b',
  'BAJAJ-AUTO': 'bajaj auto', ADANIENT: 'adani enterprises', TATASTEEL: 'tata steel', HINDALCO: 'hindalco', EICHERMOT: 'eicher|royal enfield',
  HEROMOTOCO: 'hero motocorp', BRITANNIA: 'britannia',
};
const ALIAS_RE = Object.entries(ALIASES).map(([s, re]) => [s, new RegExp(re, 'i')] as const);
export const symbolsIn = (text: string) => ALIAS_RE.filter(([, re]) => re.test(text)).map(([s]) => s).slice(0, 3);

const GLOSSARY: [RegExp, string][] = [
  [/\bbps\b/gi, 'basis points (hundredths of a percent)'],
  [/\bFIIs?\b/g, 'foreign investors'],
  [/\bDIIs?\b/g, 'Indian funds'],
  [/\bQ([1-4])\b/g, 'the latest quarter'],
  [/\bYoY\b/gi, 'versus last year'],
  [/\bQoQ\b/gi, 'versus last quarter'],
  [/\bEBITDA\b/g, 'operating profit'],
  [/\bPAT\b/g, 'net profit'],
  [/\bGMP\b/g, 'grey market premium (unofficial pre-listing price)'],
  [/\bNAV\b/g, 'fund unit price'],
  [/\bcapex\b/gi, 'spending on new capacity'],
];
export const plain = (s: string) => GLOSSARY.reduce((acc, [re, rep]) => acc.replace(re, rep), s);

const firstSentence = (s: string, max = 190) => {
  const t = (s.split(/(?<=[.!?])\s/)[0] ?? s).trim();
  return t.length > max ? `${t.slice(0, max - 1).trim()}...` : t;
};

const BEGINNER_MEANING: Record<Asset, string> = {
  Equities: 'Single-day moves rarely change a long-term plan. Your SIP or index fund does not need a reaction.',
  'F&O': 'This is about short-term bets. It does not affect long-term investors.',
  'Mutual Funds': 'If you run a SIP, keep it going. Funds are built to ride out news like this.',
  ETFs: 'ETFs track an index, so the whole basket moves together. Low cost, low effort.',
  IPOs: 'New listings can swing a lot on day one. Read the business before applying.',
  'Bonds/NPS': 'This can change what fixed income pays you. Check your FD, PPF or NPS mix once a year.',
  Commodities: 'Gold and silver often rise when markets worry. A small slice can steady a portfolio.',
  Forex: 'A weaker rupee makes foreign holidays, fees and imported goods cost more.',
  'US Stocks': 'US markets often set the mood for Indian markets the next morning.',
  Crypto: 'Crypto is very volatile and lightly regulated in India. Treat it as money you can lose.',
};

export interface FrameCtx { tier: Tier; mode: Mode; stocks: Map<string, Stock>; sectorPe: Map<string, number>; breadth: { advances: number; declines: number } }

export function frame(item: RawItem & { asset: Asset; symbols: string[]; sentiment: FeedItem['sentiment'] }, ctx: FrameCtx): FeedItem['framing'] {
  const s = item.symbols[0] ? ctx.stocks.get(item.symbols[0]) : undefined;
  const lead = firstSentence(item.description || item.title);
  const trader = ctx.mode === 'Trader';
  const pivot = s ? Math.round(((s.high + s.low + s.price) / 3) * 100) / 100 : 0;
  switch (ctx.tier) {
    case 'Beginner':
      return {
        heading: 'Why this matters to your money',
        tag: 'Plain English',
        bullets: [
          `What happened: ${plain(lead)}`,
          `What it means for you: ${BEGINNER_MEANING[item.asset]}`,
          s ? `Try it safely: add ${s.name} to your paper portfolio and watch it for a week before using real money.` : 'Try it safely: tap "Explain at my level" to learn the one idea behind this story.',
        ],
      };
    case 'Amateur': {
      const peAvg = s ? ctx.sectorPe.get(s.sector) : undefined;
      const val = s && peAvg ? `Valuation check: ${s.symbol} trades at ${s.pe}x earnings vs ${peAvg.toFixed(1)}x for ${s.sector}. ${s.pe < peAvg ? 'Cheaper than peers.' : 'Priced above peers, so growth has to deliver.'}` : `Context: ${item.section} story, ${item.sentiment.toLowerCase()} tone.`;
      return {
        heading: 'ETStockIQ 10-Second Story',
        tag: item.sentiment,
        bullets: [lead, val, s ? `Quality check: ROCE ${s.roce}%, debt/equity ${s.debtEquity}, 5Y return ${s.return5y}% a year.` : 'What to watch: follow-up data or management comments in the next session.'],
      };
    }
    case 'Pro':
      return {
        heading: trader ? 'Catalyst and levels' : 'Catalyst brief',
        tag: HIGH.test(item.title) ? 'Catalyst' : 'Context',
        bullets: [
          `Catalyst: ${lead}`,
          s ? `Management Watch: check the next concall for follow-through on ${s.salesGrowth3y > 12 ? 'growth guidance' : 'margin repair'}; 3Y profit growth is ${s.profitGrowth3y}%.` : `Red flag scan: ${item.sentiment === 'Negative' ? 'negative tone, check for guidance cuts or regulatory follow-ups.' : 'no red-flag keywords in the story.'}`,
          s ? `Levels: LTP ${s.price}, pivot ${pivot}, day range ${s.low} to ${s.high}, 52W high ${s.high52} (${s.proximity52}% away), volume ${s.volumeShock}x 10D avg.` : `Tape: ${ctx.breadth.advances} advancing vs ${ctx.breadth.declines} declining in the Nifty 50 tracker.`,
        ],
      };
    default:
      return {
        heading: 'Raw tape',
        tag: 'RAW',
        bullets: [
          item.description ? item.description.slice(0, 260) : item.title,
          s ? `${s.symbol} ${s.price} ${s.changePct >= 0 ? '+' : ''}${s.changePct}% | vol ${s.volumeShock}x | beta ${s.beta} | RSI~${s.rsi} | OI ${s.oiChangePct}% | IV ${s.iv}` : `A/D ${ctx.breadth.advances}:${ctx.breadth.declines} | sentiment ${item.sentiment} | section ${item.section}`,
          `Source ${item.section} | ${item.pubDate || 'time n/a'} | ${item.link.includes('/prime/') ? 'ET Prime' : 'ET open'}`,
        ],
      };
  }
}

export function sectorPe(stocks: Stock[]) {
  const acc = new Map<string, number[]>();
  for (const s of stocks) acc.set(s.sector, [...(acc.get(s.sector) ?? []), s.pe]);
  return new Map([...acc].map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length]));
}

export function buildFeed(raw: RawItem[], opts: { tier: Tier; mode: Mode; assets: Asset[]; stocks: Stock[]; watchlist?: string[] }): FeedItem[] {
  const map = new Map(opts.stocks.map((s) => [s.symbol, s]));
  const ctx: FrameCtx = {
    tier: opts.tier, mode: opts.mode, stocks: map, sectorPe: sectorPe(opts.stocks),
    breadth: { advances: opts.stocks.filter((s) => s.changePct > 0).length, declines: opts.stocks.filter((s) => s.changePct < 0).length },
  };
  const seen = new Set<string>();
  const out: FeedItem[] = [];
  for (const r of raw) {
    const key = r.link || r.title;
    if (seen.has(key)) continue;
    seen.add(key);
    const text = `${r.title} ${r.description}`;
    const asset = classify(text, r.asset);
    if (opts.assets.length && !opts.assets.includes(asset)) continue;
    if (opts.tier === 'Beginner' && asset === 'F&O') continue;
    if (opts.mode === 'Investor' && opts.tier !== 'Godmode' && asset === 'F&O' && opts.tier !== 'Pro') continue;
    const symbols = symbolsIn(text);
    const pos = POS.test(r.title), neg = NEG.test(r.title);
    const sentiment: FeedItem['sentiment'] = pos && !neg ? 'Positive' : neg && !pos ? 'Negative' : 'Neutral';
    const watch = symbols.some((s) => opts.watchlist?.includes(s));
    const impact: FeedItem['impact'] = HIGH.test(text) || watch ? 'High' : symbols.length ? 'Medium' : 'Low';
    const item = { ...r, asset, symbols, sentiment };
    out.push({
      id: hashId(key), title: r.title, link: r.link, published: r.pubDate ? new Date(r.pubDate).toISOString() : nowIso(),
      asset, section: r.section, original: r.description, impact, sentiment, symbols,
      framing: frame(item, ctx), proOnly: r.link.includes('/prime/'),
    });
  }
  const rank = { High: 0, Medium: 1, Low: 2 };
  return out.sort((a, b) => (opts.tier === 'Godmode' ? 0 : rank[a.impact] - rank[b.impact]) || b.published.localeCompare(a.published));
}

const hashId = (s: string) => [...s].reduce((h, c) => (h * 33 + c.charCodeAt(0)) >>> 0, 5381).toString(36);

export async function fetchRaw(): Promise<{ items: RawItem[]; source: Source }> {
  const results = await Promise.allSettled(FEEDS.map((f) => cachedFetch(RSS_URL(f.id), async (res) => parseRss(await res.text(), f.section, f.asset), 60_000)));
  const items: RawItem[] = [];
  let ok = 0, cached = true;
  results.forEach((r) => { if (r.status === 'fulfilled') { ok++; items.push(...r.value.value.slice(0, 14)); if (!r.value.cached) cached = false; } });
  if (!items.length) return { items: FALLBACK, source: { live: false, upstream: 'economictimes.indiatimes.com/rssfeeds', cached: false, fetchedAt: nowIso(), note: 'ET RSS unreachable. Showing fallback stories.' } };
  return { items, source: { live: true, upstream: 'economictimes.indiatimes.com/rssfeeds', cached, fetchedAt: nowIso(), note: `${ok} of ${FEEDS.length} ET sections live.` } };
}

const F = (title: string, description: string, section: string, asset: Asset): RawItem => ({ title, description, section, asset, link: 'https://economictimes.indiatimes.com/markets', pubDate: new Date().toUTCString() });
export const FALLBACK: RawItem[] = [
  F('Nifty IT slips as TCS and Infosys trade lower on weak deal commentary', 'IT stocks fell for a second session as brokerages flagged slower deal ramp-ups and cautious FY27 guidance.', 'Stocks', 'Equities'),
  F('HDFC Bank gains after loan growth beats estimates', 'HDFC Bank shares rose after the lender reported loan growth ahead of street estimates and stable deposit costs.', 'Stocks', 'Equities'),
  F('Nifty options: call writers add positions at 26,000 ahead of weekly expiry', 'Open interest data shows heavy call writing at 26,000 while put writers defend 25,800.', 'Markets', 'Equities'),
  F('SIP inflows hold above Rs 28,000 crore for the month', 'AMFI data shows SIP contributions stayed strong while flexi cap funds drew the most money.', 'Mutual Funds', 'Mutual Funds'),
  F('Gold climbs as rate cut bets firm up', 'Gold prices rose on MCX as traders priced in a softer rate path from the US Fed.', 'Commodities', 'Commodities'),
  F('Rupee steady near 89.6 against the dollar', 'The rupee traded in a narrow band as importers and RBI dollar sales balanced flows.', 'Forex', 'Forex'),
  F('IPO GMP signals strong listing for upcoming mainboard issue', 'Grey market premium rose to 32% as the issue was subscribed 48 times on the final day.', 'IPOs/FPOs', 'IPOs'),
  F('10-year G-Sec yield eases on softer inflation print', 'Bond yields fell 6 bps after CPI inflation came in below estimates.', 'Economy & Policy', 'Bonds/NPS'),
  F('Bitcoin rebounds above $94,000 as ETF inflows return', 'Crypto markets recovered after spot ETF inflows turned positive for the week.', 'Crypto', 'Crypto'),
];
