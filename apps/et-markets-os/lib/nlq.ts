import type { Rule, Stock, Tier } from './types.ts';

/** Natural-language screener parser. Turns "high roce, PE under 25 and near 52 week high" into rules. */

type Field = keyof Stock;
const FIELDS: [RegExp, Field][] = [
  [/\b(p\/?e|pe ratio|price to earnings|pe)\b/, 'pe'],
  [/\broce\b/, 'roce'],
  [/\b(d\/e|debt to equity|debt\/eq(?:uity)?|debt equity|debt)\b/, 'debtEquity'],
  [/\bpromoter( holding)?\b/, 'promoter'],
  [/\brsi\b/, 'rsi'],
  [/\b(52 ?w(eek)?|52-week)( high)?( proximity| distance)?\b/, 'proximity52'],
  [/\bvolume (shock|spike|ratio)\b/, 'volumeShock'],
  [/\bbeta\b/, 'beta'],
  [/\b(dividend yield|yield|dividend)\b/, 'dividendYield'],
  [/\b(5 ?y(ear)?|five year) return\b/, 'return5y'],
  [/\b(market cap|mcap|m-cap)\b/, 'marketCapCr'],
  [/\bai score\b/, 'aiScore'],
  [/\b(sales|revenue) growth\b/, 'salesGrowth3y'],
  [/\b(profit|earnings) growth\b/, 'profitGrowth3y'],
  [/\b(oi|open interest)( change)?\b/, 'oiChangePct'],
  [/\b(iv|implied volatility)\b/, 'iv'],
  [/\b(change|move|today)\b/, 'changePct'],
  [/\bquality( factor| score)?\b/, 'factorQuality'],
  [/\bmomentum( factor| score)?\b/, 'factorMomentum'],
  [/\bvalue( factor| score)\b/, 'factorValue'],
  [/\bprice\b/, 'price'],
];

const OPS: [RegExp, Rule['op']][] = [
  [/(<=|=<|at most|no more than|up to)/, '<='],
  [/(>=|=>|at least|no less than)/, '>='],
  [/(<|below|under|less than|lower than|cheaper than|within)/, '<'],
  [/(>|above|over|more than|greater than|higher than|exceeds?)/, '>'],
  [/(=|equals?|is)/, '='],
];

const SECTORS: [RegExp, string][] = [
  [/\b(banks?|banking|psu banks?)\b/, 'Banks'],
  [/\b(it|tech|software|nifty it)\b/, 'IT'],
  [/\b(pharma|healthcare)\b/, 'Pharma'],
  [/\b(auto|autos|automobile)\b/, 'Auto'],
  [/\bfmcg\b/, 'FMCG'],
  [/\b(power|utilities)\b/, 'Power'],
  [/\b(energy|oil|gas)\b/, 'Energy'],
  [/\b(metals?|mining)\b/, 'Metals & Mining'],
  [/\b(nbfc|lenders?)\b/, 'NBFC'],
  [/\bcement\b/, 'Cement'],
  [/\b(consumer|discretionary)\b/, 'Consumer'],
  [/\btelecom\b/, 'Telecom'],
  [/\b(capital goods|infra|infrastructure)\b/, 'Capital Goods'],
];

const KEYWORDS: [RegExp, Rule[]][] = [
  [/\bdebt[- ]free\b/, [{ field: 'debtEquity', op: '<=', value: 0.1, label: 'Debt/Eq <= 0.1' }]],
  [/\blow debt\b/, [{ field: 'debtEquity', op: '<', value: 0.5, label: 'Debt/Eq < 0.5' }]],
  [/\bhigh roce\b/, [{ field: 'roce', op: '>', value: 18, label: 'ROCE > 18%' }]],
  [/\b(undervalued|cheap|value stocks?)\b/, [{ field: 'pe', op: '<', value: 20, label: 'PE < 20' }]],
  [/\b(near|close to) (52 ?w(eek)?|yearly) highs?\b|\bnear highs\b|\bbreakouts?\b/, [{ field: 'proximity52', op: '<', value: 10, label: '52W high within 10%' }]],
  [/\b(near|close to) (52 ?w(eek)?|yearly) lows?\b|\bnear lows\b/, [{ field: 'proximity52', op: '>', value: 25, label: '25%+ below 52W high' }]],
  [/\boversold\b/, [{ field: 'rsi', op: '<', value: 35, label: 'RSI < 35' }]],
  [/\boverbought\b/, [{ field: 'rsi', op: '>', value: 70, label: 'RSI > 70' }]],
  [/\b(volume shock|volume spike|high volume|unusual volume)\b/, [{ field: 'volumeShock', op: '>', value: 1.5, label: 'Volume > 1.5x 10D avg' }]],
  [/\b(gainers|up today|rising|green)\b/, [{ field: 'changePct', op: '>', value: 0, label: 'Up today' }]],
  [/\b(losers|down today|falling|red|dropp?ing|drops?)\b/, [{ field: 'changePct', op: '<', value: 0, label: 'Down today' }]],
  [/\b(low risk|safe|defensive)\b/, [{ field: 'risk', op: '=', value: 'Low', label: 'Risk: Low' }]],
  [/\bhigh dividend\b/, [{ field: 'dividendYield', op: '>', value: 3, label: 'Div yield > 3%' }]],
  [/\b(large ?caps?|bluechips?)\b/, [{ field: 'marketCapCr', op: '>', value: 200000, label: 'M-cap > Rs 2L Cr' }]],
  [/\bstrong momentum\b/, [{ field: 'factorMomentum', op: '>', value: 60, label: 'Momentum > 60' }]],
  [/\bhigh quality\b/, [{ field: 'factorQuality', op: '>', value: 60, label: 'Quality > 60' }]],
  [/\blow beta\b/, [{ field: 'beta', op: '<', value: 0.9, label: 'Beta < 0.9' }]],
  [/\bhigh beta\b/, [{ field: 'beta', op: '>', value: 1.2, label: 'Beta > 1.2' }]],
  [/\bhigh promoter\b/, [{ field: 'promoter', op: '>', value: 50, label: 'Promoter > 50%' }]],
  [/\b(compounders?|wealth creators?)\b/, [{ field: 'return5y', op: '>', value: 15, label: '5Y return > 15%' }]],
];

const LABEL: Partial<Record<Field, string>> = {
  pe: 'PE', roce: 'ROCE', debtEquity: 'Debt/Eq', promoter: 'Promoter %', rsi: 'RSI', proximity52: '52W high distance %',
  volumeShock: 'Volume shock', beta: 'Beta', dividendYield: 'Div yield', return5y: '5Y return', marketCapCr: 'M-cap Cr',
  aiScore: 'AI score', salesGrowth3y: 'Sales growth 3Y', profitGrowth3y: 'Profit growth 3Y', oiChangePct: 'OI change %',
  iv: 'IV', changePct: 'Change %', factorQuality: 'Quality', factorMomentum: 'Momentum', factorValue: 'Value', price: 'Price',
};
export const fieldLabel = (f: Field) => LABEL[f] ?? String(f);

function parseNumber(s: string): number | null {
  const m = s.match(/(-?\d+(?:\.\d+)?)\s*(k|l|lakh|cr|crore|x|%)?/i);
  if (!m) return null;
  let n = parseFloat(m[1]!);
  const unit = (m[2] ?? '').toLowerCase();
  if (unit === 'k') n *= 1e3;
  if (unit === 'l' || unit === 'lakh') n *= 1e5;
  return n;
}

function parseClause(raw: string): Rule[] | null {
  const c = raw.toLowerCase().trim();
  if (!c) return [];
  const out: Rule[] = [];
  const within = c.match(/within\s*(\d+(?:\.\d+)?)\s*%\s*(?:of)?\s*(?:its\s*)?(?:52 ?w(?:eek)?|yearly|52-week)\s*high/);
  if (within) return [{ field: 'proximity52', op: '<', value: +within[1]!, label: `52W high within ${within[1]}%` }];
  // field + operator + number
  for (const [fre, field] of FIELDS) {
    const fm = c.match(fre);
    if (!fm) continue;
    const rest = c.slice((fm.index ?? 0) + fm[0].length);
    const before = c.slice(0, fm.index ?? 0);
    for (const [ore, op] of OPS) {
      const om = rest.match(new RegExp(`^\\s*${ore.source}\\s*`));
      if (!om) continue;
      const n = parseNumber(rest.slice(om[0].length));
      if (n === null) continue;
      out.push({ field, op, value: n, label: `${fieldLabel(field)} ${op} ${n}` });
      break;
    }
    // "rsi 30 to 50" / "pe between 10 and 20"
    if (!out.length) {
      const range = rest.match(/(?:between\s*)?(-?\d+(?:\.\d+)?)\s*(?:to|-|and)\s*(-?\d+(?:\.\d+)?)/);
      if (range) {
        out.push({ field, op: '>=', value: +range[1]!, label: `${fieldLabel(field)} >= ${range[1]}` });
        out.push({ field, op: '<=', value: +range[2]!, label: `${fieldLabel(field)} <= ${range[2]}` });
      }
    }
    if (!out.length && before.trim()) {
      // "under 25 pe"
      for (const [ore, op] of OPS) {
        const bm = before.match(new RegExp(`${ore.source}\\s*(-?\\d+(?:\\.\\d+)?)\\s*%?\\s*$`));
        if (bm) { const n = +bm[bm.length - 1]!; out.push({ field, op, value: n, label: `${fieldLabel(field)} ${op} ${n}` }); break; }
      }
    }
    if (out.length) return out;
  }
  // "drops 3%" / "falls more than 2%"
  const drop = c.match(/\b(drops?|falls?|down|declines?)\s*(?:more than|over|by)?\s*(\d+(?:\.\d+)?)\s*%/);
  if (drop) out.push({ field: 'changePct', op: '<=', value: -parseFloat(drop[2]!), label: `Change <= -${drop[2]}%` });
  const rise = c.match(/\b(rises?|gains?|up|jumps?|surges?)\s*(?:more than|over|by)?\s*(\d+(?:\.\d+)?)\s*%/);
  if (rise) out.push({ field: 'changePct', op: '>=', value: parseFloat(rise[2]!), label: `Change >= ${rise[2]}%` });
  for (const [re, rules] of KEYWORDS) if (re.test(c)) out.push(...rules);
  for (const [re, sector] of SECTORS) if (re.test(c)) { out.push({ field: 'sector', op: '=', value: sector, label: `Sector: ${sector}` }); break; }
  return out.length ? out : null;
}

export interface Parsed { groups: Rule[][]; rules: Rule[]; unparsed: string[] }

/** Top-level OR splits groups; AND, commas, "with" and "&" split clauses inside a group. */
export function parseQuery(query: string): Parsed {
  const groups: Rule[][] = [];
  const unparsed: string[] = [];
  const q = query.replace(/\b(show me|find|stocks?|companies|shares|with|that have|having|which are|where|list|in nifty|nifty 50)\b/gi, ' ');
  for (const part of q.split(/\s+\bor\b\s+|\s*\|\|\s*/i)) {
    const rules: Rule[] = [];
    for (const clause of part.split(/\s*(?:,|;|&&|&|\band\b|\bplus\b)\s*/i)) {
      if (!clause.trim()) continue;
      const r = parseClause(clause);
      if (r === null) unparsed.push(clause.trim()); else rules.push(...r);
    }
    if (rules.length) groups.push(dedupe(rules));
  }
  return { groups, rules: groups.flat(), unparsed };
}

function dedupe(rules: Rule[]) {
  const seen = new Set<string>();
  return rules.filter((r) => { const k = `${r.field}${r.op}${r.value}`; if (seen.has(k)) return false; seen.add(k); return true; });
}

export function test(stock: Stock, rule: Rule): boolean {
  const v = stock[rule.field];
  if (typeof rule.value === 'string') return String(v).toLowerCase() === rule.value.toLowerCase();
  const n = Number(v);
  switch (rule.op) {
    case '<': return n < rule.value;
    case '<=': return n <= rule.value;
    case '>': return n > rule.value;
    case '>=': return n >= rule.value;
    default: return n === rule.value;
  }
}

export const matches = (stock: Stock, groups: Rule[][]) => groups.length === 0 || groups.some((g) => g.every((r) => test(stock, r)));
