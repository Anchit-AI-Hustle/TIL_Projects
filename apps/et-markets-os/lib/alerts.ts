import { matches, parseQuery } from './nlq.ts';
import type { AlertFire, AlertRule, FeedItem, Stock } from './types.ts';
import { nowIso } from './upstream.ts';

/** Evaluates price-cross, screener-entry, and boolean news agent alerts against live quotes and feed stories. */
export function evaluateAlerts(
  alerts: AlertRule[],
  stocks: Stock[],
  feed: FeedItem[],
  opts: { simulateId?: string } = {},
): AlertFire[] {
  const bySym = new Map(stocks.map((s) => [s.symbol, s]));
  const fires: AlertFire[] = [];
  const at = nowIso();

  for (const a of alerts) {
    const force = opts.simulateId === a.id;

    if (a.kind === 'price' && a.symbol && typeof a.price === 'number') {
      const s = bySym.get(a.symbol);
      if (!s) continue;
      const crossed = a.direction === 'below' ? s.price <= a.price : s.price >= a.price;
      if (!crossed && !force) continue;
      const verb = a.direction === 'below' ? 'crossed below' : 'crossed above';
      const title = `${s.symbol} ${verb} Rs ${a.price.toLocaleString('en-IN')}`;
      const body = force && !crossed
        ? `Simulated trigger: ${s.symbol} is currently Rs ${s.price.toLocaleString('en-IN')} (${s.changePct >= 0 ? '+' : ''}${s.changePct}%). Target level: Rs ${a.price.toLocaleString('en-IN')}.`
        : `${s.symbol} is now Rs ${s.price.toLocaleString('en-IN')} (${s.changePct >= 0 ? '+' : ''}${s.changePct}%), passing your Rs ${a.price.toLocaleString('en-IN')} trigger.`;
      const deepLink = `/et-markets-os?tab=screener&symbol=${encodeURIComponent(s.symbol)}&panel=stockiq`;
      fires.push(pack(a, title, body, deepLink, s.symbol, force && !crossed, at));
      continue;
    }

    if (a.kind === 'screener' && a.query) {
      const parsed = parseQuery(a.query);
      const hits = stocks.filter((s) => matches(s, parsed.groups));
      const known = new Set(a.known ?? []);
      const fresh = hits.filter((s) => !known.has(s.symbol));
      const chosen = fresh.length ? fresh : force ? hits.slice(0, 3) : [];
      if (!chosen.length) continue;
      const lead = chosen[0]!;
      const syms = chosen.slice(0, 3).map((s) => s.symbol).join(', ');
      const title = `${chosen.length} stock${chosen.length > 1 ? 's' : ''} matched "${a.name}"`;
      const body = `${syms} now match your rule (${a.query}). Top hit: ${lead.symbol} at Rs ${lead.price} (PE ${lead.pe}, ROCE ${lead.roce}%).`;
      const deepLink = `/et-markets-os?tab=screener&symbol=${encodeURIComponent(lead.symbol)}&panel=stockiq`;
      fires.push(pack(a, title, body, deepLink, lead.symbol, force && !fresh.length, at));
      continue;
    }

    if (a.kind === 'agent' && a.expression) {
      const expr = a.expression.toLowerCase();
      const parsed = parseQuery(a.expression);
      const sectorRule = parsed.rules.find((r) => r.field === 'sector');
      const scopedStocks = sectorRule
        ? stocks.filter((s) => s.sector.toLowerCase() === String(sectorRule.value).toLowerCase())
        : stocks;
      const stockHits = parsed.groups.length ? scopedStocks.filter((s) => matches(s, parsed.groups)) : [];
      // Match feed stories by keywords extracted from the user's natural language rule
      const tokens = expr
        .replace(/[^a-z0-9% ]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length > 3 && !STOP.has(w));
      const storyHit = feed.find((f) => {
        const hay = `${f.title} ${f.original} ${f.symbols.join(' ')} ${f.asset}`.toLowerCase();
        return tokens.filter((t) => hay.includes(t)).length >= Math.min(2, Math.max(1, tokens.length));
      });

      if (!stockHits.length && !storyHit && !force) continue;

      const storyStock = storyHit?.symbols[0] ? bySym.get(storyHit.symbols[0]) : undefined;
      const leadStock =
        stockHits[0] ??
        (storyStock && (!sectorRule || storyStock.sector.toLowerCase() === String(sectorRule.value).toLowerCase()) ? storyStock : undefined) ??
        scopedStocks[0] ??
        stocks[0];
      const title = storyHit
        ? `Agent "${a.name}": ${storyHit.title.slice(0, 72)}`
        : `Agent "${a.name}": ${leadStock?.symbol ?? 'Market'} trigger`;
      const body = storyHit
        ? `${storyHit.framing.bullets[0] ?? storyHit.original.slice(0, 140)} ${leadStock ? `(${leadStock.symbol} Rs ${leadStock.price}, ${leadStock.changePct >= 0 ? '+' : ''}${leadStock.changePct}%)` : ''}`.trim()
        : `${leadStock?.symbol ?? 'INFY'} matched your proactive agent condition "${a.expression}". Live quote: Rs ${leadStock?.price ?? 0} (${(leadStock?.changePct ?? 0) >= 0 ? '+' : ''}${leadStock?.changePct ?? 0}%).`;
      const deepLink = leadStock
        ? `/et-markets-os?tab=screener&symbol=${encodeURIComponent(leadStock.symbol)}&panel=stockiq`
        : `/et-markets-os?tab=feed`;
      fires.push(pack(a, title, body, deepLink, leadStock?.symbol, force && !stockHits.length && !storyHit, at));
    }
  }
  return fires;
}

const STOP = new Set(['alert', 'notify', 'when', 'stock', 'stocks', 'nifty', 'drops', 'rises', 'high', 'volume', 'more', 'than', 'that', 'with', 'from', 'into', 'over', 'under', 'cuts', 'above', 'below']);

function pack(a: AlertRule, title: string, body: string, deepLink: string, symbol: string | undefined, simulated: boolean, at: string): AlertFire {
  const whatsapp = [
    `*ET Markets OS Alert*${simulated ? ' (Simulated)' : ''}`,
    `*${title}*`,
    body,
    `Open ETStockIQ side-panel: https://economictimes.indiatimes.com${deepLink}`,
  ].join('\n');
  return {
    alertId: a.id,
    name: a.name,
    kind: a.kind,
    title,
    body,
    deepLink,
    symbol,
    whatsapp,
    push: { title: `ET Markets OS: ${title}`, body: body.slice(0, 130) },
    simulated,
    at,
  };
}
