import type { Stock, StockIQ } from './types.ts';

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Generates deterministic ETStockIQ intelligence, Management Watch, Bull/Bear, Trader Levels, and tier-adapted explainers from live + reference stock data. */
export function buildStockIQ(s: Stock): StockIQ {
  const pivot = r2((s.high + s.low + s.price) / 3);
  const r1 = r2(2 * pivot - s.low);
  const s1 = r2(2 * pivot - s.high);
  const r2Lvl = r2(pivot + (s.high - s.low));
  const s2Lvl = r2(pivot - (s.high - s.low));
  const stop = r2(s.price * (s.risk === 'High' ? 0.94 : 0.965));
  const trend: StockIQ['levels']['trend'] = s.rsi >= 58 ? 'Up' : s.rsi <= 42 ? 'Down' : 'Sideways';

  const story = `${s.name} (${s.sector}) trades at Rs ${s.price.toLocaleString('en-IN')} (${s.pe}x PE, ${s.roce}% ROCE) with ${s.profitGrowth3y}% 3Y profit CAGR. ${
    s.proximity52 < 10 ? 'Trading near its 52-week high with strong institutional sponsorship.' :
    s.proximity52 > 22 ? 'Currently in a drawdown from its 52-week high; watch earnings inflection.' :
    'Consolidating mid-range with balanced risk-reward.'
  }`;

  const management: StockIQ['management'] = [
    {
      promise: s.salesGrowth3y >= 15 ? 'Double-digit revenue expansion across core segments' : 'Steady top-line growth with margin defence',
      delivery: `3Y sales CAGR at ${s.salesGrowth3y}%, profit CAGR at ${s.profitGrowth3y}%`,
      verdict: s.profitGrowth3y >= s.salesGrowth3y ? 'Delivered' : s.profitGrowth3y > 0 ? 'Partly' : 'Missed',
    },
    {
      promise: s.debtEquity < 0.5 ? 'Maintain net-cash or low-leverage balance sheet' : 'De-leverage balance sheet through operating cash flows',
      delivery: `Debt/Equity stands at ${s.debtEquity}x with ${s.roce}% ROCE`,
      verdict: s.debtEquity <= 0.6 ? 'Delivered' : s.debtEquity <= 1.3 ? 'Partly' : 'Missed',
    },
    {
      promise: 'Consistent capital allocation and shareholder payouts',
      delivery: `Dividend yield ${s.dividendYield}%, promoter holding ${s.promoter}%`,
      verdict: s.dividendYield >= 1.5 || s.roce >= 20 ? 'Delivered' : 'Partly',
    },
  ];

  const bull: string[] = [
    s.roce >= 20 ? `High capital efficiency (${s.roce}% ROCE) creates durable compounding.` : `Market leadership in ${s.sector} with Rs ${(s.marketCapCr / 1000).toFixed(0)}k Cr scale.`,
    s.profitGrowth3y >= 15 ? `Strong earnings momentum at ${s.profitGrowth3y}% 3Y profit CAGR.` : `Attractive cash return with ${s.dividendYield}% dividend yield.`,
    s.debtEquity < 0.5 ? `Clean balance sheet (Debt/Eq ${s.debtEquity}x) limits downside in rate shocks.` : `Operating leverage supports margin expansion as utilization rises.`,
  ];

  const bear: string[] = [
    s.pe > 35 ? `Rich valuation at ${s.pe}x PE leaves thin margin of safety if growth slows.` : `Sector cyclicality in ${s.sector} can compress multiples in risk-off phases.`,
    s.debtEquity > 1 ? `Elevated leverage (Debt/Eq ${s.debtEquity}x) increases sensitivity to funding costs.` : `Competitive intensity may cap near-term pricing power.`,
    s.beta > 1.1 ? `Higher beta (${s.beta}) means sharper drawdowns during Nifty pullbacks.` : `Muted near-term triggers could keep the stock range-bound.`,
  ];

  const buffett = Math.min(98, Math.max(25, Math.round(s.roce * 1.4 + (s.debtEquity < 0.5 ? 24 : 8) + (s.pe < 25 ? 18 : 6))));
  const lynch = Math.min(98, Math.max(25, Math.round(s.profitGrowth3y * 1.8 + (s.pe > 0 ? Math.min(35, (s.profitGrowth3y / s.pe) * 28) : 15) + 20)));
  const graham = Math.min(98, Math.max(20, Math.round((s.pe < 18 ? 45 : s.pe < 28 ? 28 : 12) + s.dividendYield * 8 + (s.debtEquity < 0.5 ? 22 : 6))));
  const oNeil = Math.min(98, Math.max(25, Math.round(s.factorMomentum * 0.6 + (s.proximity52 < 10 ? 28 : 12) + Math.min(15, s.volumeShock * 8))));

  const legends: StockIQ['legends'] = [
    { name: 'Warren Buffett', style: 'Quality & Moat', score: buffett },
    { name: 'Peter Lynch', style: 'GARP Growth', score: lynch },
    { name: 'Benjamin Graham', style: 'Deep Value', score: graham },
    { name: 'William O Neil', style: 'CANSLIM Momentum', score: oNeil },
  ];

  return {
    symbol: s.symbol,
    story,
    management,
    bull,
    bear,
    levels: { pivot, r1, r2: r2Lvl, s1, s2: s2Lvl, stop, trend },
    legends,
    scores: { quality: s.factorQuality, valuation: s.factorValue, momentum: s.factorMomentum, overall: s.aiScore },
    explain: {
      Beginner: `${s.name} is a large ${s.sector} company worth Rs ${(s.marketCapCr / 1000).toFixed(0)}k crore. Over the last 5 years it returned about ${s.return5y}% per year. Its risk level is ${s.risk}. Start by watching it in your Paper Portfolio instead of rushing in.`,
      Amateur: `${s.name} trades at ${s.pe}x earnings with ${s.roce}% ROCE and ${s.debtEquity}x debt-to-equity. Profit grew ${s.profitGrowth3y}% a year over 3 years. Compare its PE with sector peers and check whether management meets quarterly guidance.`,
      Pro: `${s.symbol}: LTP ${s.price} (${s.changePct >= 0 ? '+' : ''}${s.changePct}%), ${s.proximity52}% below 52W high (${s.high52}). RSI ${s.rsi}, Vol ${s.volumeShock}x 10D avg, Pivot ${pivot} (R1 ${r1} / S1 ${s1}). ETStockIQ overall ${s.aiScore}/100.`,
      Godmode: `${s.symbol} | PX ${s.price} | CHG ${s.changePct}% | PE ${s.pe} | ROCE ${s.roce}% | D/E ${s.debtEquity} | BETA ${s.beta} | RSI ${s.rsi} | OI ${s.oiChangePct >= 0 ? '+' : ''}${s.oiChangePct}% | IV ${s.iv}% | Q/M/V ${s.factorQuality}/${s.factorMomentum}/${s.factorValue}`,
    },
  };
}

/** Deterministic AI Chart Pattern tag for a stock. */
export function chartPattern(s: Stock): { pattern: string; bias: 'Bullish' | 'Bearish' | 'Neutral'; confidence: number } {
  if (s.proximity52 <= 6 && s.rsi >= 55) return { pattern: 'Cup & Handle Breakout', bias: 'Bullish', confidence: 82 };
  if (s.rsi <= 36) return { pattern: 'Oversold Double Bottom', bias: 'Bullish', confidence: 74 };
  if (s.volumeShock >= 1.5 && s.changePct > 0.8) return { pattern: 'High-Volume Flag Breakout', bias: 'Bullish', confidence: 79 };
  if (s.changePct < -1.2 && s.rsi < 45) return { pattern: 'Lower-High Breakdown', bias: 'Bearish', confidence: 71 };
  return { pattern: 'Tight Volatility Contraction', bias: 'Neutral', confidence: 66 };
}
