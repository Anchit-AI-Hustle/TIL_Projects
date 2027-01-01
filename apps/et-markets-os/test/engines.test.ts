import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateAlerts } from '../lib/alerts.ts';
import { buildFeed, FALLBACK } from '../lib/feed.ts';
import { holdingsFrom, portfolioXirr, sipFutureValue, sipInstalments, xirr } from '../lib/finance.ts';
import { buildMood } from '../lib/mood.ts';
import { parseQuery } from '../lib/nlq.ts';
import { buildStock } from '../lib/quotes.ts';
import { runScreener, toCsv } from '../lib/screener.ts';
import { buildStockIQ } from '../lib/stockiq.ts';
import { UNIVERSE } from '../lib/universe.ts';
import { BROKER_PRESETS, runXray } from '../lib/xray.ts';

const stocks = UNIVERSE.map((u) => buildStock(u, null));
const src = { live: false, upstream: 'test', cached: false, fetchedAt: new Date().toISOString() };

test('NL screener parses rules, filters rows, and exports valid CSV', () => {
  const parsed = parseQuery('PE < 25, high ROCE, low debt');
  assert.ok(parsed.rules.length >= 3);
  const res = runScreener(stocks, { tier: 'Pro', query: 'PE < 25, high ROCE' }, src);
  assert.ok(res.rows.length > 0);
  for (const s of res.rows) {
    assert.ok(s.pe < 25);
    assert.ok(s.roce > 18);
  }
  const csv = toCsv(res.rows, res.columns);
  assert.ok(csv.startsWith('symbol,'));
  assert.equal(csv.trim().split('\n').length, res.rows.length + 1);
});

test('Beginner screener hides High risk stocks', () => {
  const res = runScreener(stocks, { tier: 'Beginner' }, src);
  assert.ok(res.rows.every((s) => s.risk !== 'High'));
});

test('XIRR and Virtual SIP math compute valid positive returns', () => {
  const r = xirr([
    { amount: -100000, date: new Date('2025-01-01') },
    { amount: 115000, date: new Date('2026-01-01') },
  ]);
  assert.ok(r !== null && Math.abs(r - 0.15) < 0.005);

  const instalments = sipInstalments({ symbol: 'TCS', amount: 10000, months: 12, livePrice: 2500, cagrPct: 12, idPrefix: 't' });
  assert.equal(instalments.length, 12);
  const holdings = holdingsFrom(instalments, () => ({ price: 2500, name: 'TCS', sector: 'IT' }));
  assert.equal(holdings.length, 1);
  const annual = portfolioXirr(instalments, holdings[0]!.value);
  assert.ok(annual !== null && Number.isFinite(annual));

  const fv = sipFutureValue(10000, 12, 10);
  assert.ok(fv.value > fv.invested);
});

test('Feed hides F&O for Beginner and adapts copy across tiers', () => {
  const beg = buildFeed(FALLBACK, { tier: 'Beginner', mode: 'Investor', assets: ['Equities', 'F&O', 'Mutual Funds'], stocks });
  assert.ok(beg.every((i) => i.asset !== 'F&O'));
  assert.equal(beg[0]?.framing.heading, 'Why this matters to your money');

  const pro = buildFeed(FALLBACK, { tier: 'Pro', mode: 'Trader', assets: ['Equities', 'F&O'], stocks });
  assert.ok(pro.some((i) => i.framing.heading === 'Catalyst and levels'));
});

test('Alerts evaluator produces WhatsApp & Push payloads on simulation', () => {
  const feed = buildFeed(FALLBACK, { tier: 'Pro', mode: 'Trader', assets: ['Equities'], stocks });
  const fires = evaluateAlerts(
    [
      { id: 'a1', kind: 'price', name: 'RELIANCE dip', symbol: 'RELIANCE', direction: 'below', price: 900, channels: ['inapp', 'whatsapp'], createdAt: src.fetchedAt, lastFired: null, fireCount: 0 },
      { id: 'a2', kind: 'agent', name: 'IT guidance', expression: 'Alert me if Nifty IT cuts FY27 guidance', channels: ['inapp', 'whatsapp'], createdAt: src.fetchedAt, lastFired: null, fireCount: 0 },
    ],
    stocks,
    feed,
    { simulateId: 'a1' },
  );
  assert.ok(fires.length >= 1);
  assert.ok(fires[0]!.whatsapp.includes('ET Markets OS Alert'));
  assert.ok(fires[0]!.deepLink.includes('/et-markets-os'));
});

test('Portfolio X-Ray detects sector weights, red flags, and MF overlap', () => {
  const report = runXray({ broker: 'Zerodha Kite', holdings: BROKER_PRESETS.zerodha.holdings, mfs: BROKER_PRESETS.zerodha.mfs }, stocks, src);
  assert.ok(report.value > 0);
  assert.ok(report.sectors.length > 0);
  assert.ok(report.overlap.length > 0);
  assert.ok(report.health >= 25 && report.health <= 96);
});

test('Market Mood and StockIQ build cleanly', () => {
  const mood = buildMood(stocks, src);
  assert.equal(mood.breadth.universe, stocks.length);
  assert.ok(mood.quotes && 'RELIANCE' in mood.quotes);
  const iq = buildStockIQ(stocks[0]!);
  assert.equal(iq.legends.length, 4);
  assert.ok(iq.explain.Beginner.length > 20);
});

test('Nifty IT agent only triggers IT stocks and SBI Capital does not tag SBIN', () => {
  const feed = buildFeed(
    [{ title: 'Shriram Food IPO managed by SBI Capital Markets booked 6x', description: 'Retail portion subscribed.', link: 'https://economictimes.indiatimes.com/markets/ipos', pubDate: new Date().toUTCString(), section: 'IPOs/FPOs', asset: 'IPOs' }],
    { tier: 'Pro', mode: 'Investor', assets: ['IPOs'], stocks },
  );
  assert.deepEqual(feed[0]?.symbols, []);

  const fires = evaluateAlerts(
    [{ id: 'it-1', kind: 'agent', name: 'Nifty IT guidance watch', expression: 'Alert me if any Nifty IT stock drops 3% on high volume or cuts FY27 guidance', channels: ['inapp', 'whatsapp'], createdAt: src.fetchedAt, lastFired: null, fireCount: 0 }],
    stocks,
    feed,
    { simulateId: 'it-1' },
  );
  assert.equal(fires.length, 1);
  const hit = stocks.find((s) => s.symbol === fires[0]!.symbol);
  assert.equal(hit?.sector, 'IT');
});
