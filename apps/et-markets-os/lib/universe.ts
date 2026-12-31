/**
 * The tracked universe: Nifty 50 constituents whose ET company ids resolve on the live
 * bselivefeeds endpoint. Prices, 52W range, volume and beta come live from ET. The fundamental
 * columns below are a reference snapshot used because the ET_Stats fundamentals host is
 * not reachable from this server; the API labels them so the UI never passes them off as live.
 */
export interface Ref {
  symbol: string; id: string; name: string; sector: string; px: number;
  pe: number; roce: number; de: number; promoter: number; r5y: number; mcap: number; dy: number; sg: number; pg: number;
}

const r = (symbol: string, id: string, name: string, sector: string, px: number, pe: number, roce: number, de: number, promoter: number, r5y: number, mcap: number, dy: number, sg: number, pg: number): Ref =>
  ({ symbol, id, name, sector, px, pe, roce, de, promoter, r5y, mcap, dy, sg, pg });

export const UNIVERSE: Ref[] = [
  r('RELIANCE', '13215', 'Reliance Industries', 'Energy', 1204.1, 24.1, 9.8, 0.41, 50.3, 14.2, 1629000, 0.4, 11.2, 8.1),
  r('TCS', '8345', 'Tata Consultancy Services', 'IT', 2500.55, 19.8, 64.3, 0.08, 71.8, 6.1, 905000, 2.9, 9.4, 8.8),
  r('HDFCBANK', '9195', 'HDFC Bank', 'Banks', 832.0, 18.2, 7.1, 0, 0, 9.8, 1272000, 1.3, 24.5, 19.2),
  r('ICICIBANK', '9194', 'ICICI Bank', 'Banks', 1635.1, 18.9, 7.8, 0, 0, 22.4, 1165000, 0.7, 21.3, 28.4),
  r('INFY', '10960', 'Infosys', 'IT', 1086.9, 17.6, 38.9, 0.09, 14.4, 7.2, 451000, 3.6, 8.7, 7.9),
  r('SBIN', '11984', 'State Bank of India', 'Banks', 1074.6, 11.2, 6.4, 0, 57.4, 27.9, 959000, 1.5, 15.6, 31.2),
  r('BHARTIARTL', '2718', 'Bharti Airtel', 'Telecom', 1951.9, 34.6, 17.9, 1.62, 53.1, 31.4, 1171000, 0.8, 14.9, 62.1),
  r('ITC', '13554', 'ITC', 'FMCG', 294.1, 18.4, 37.6, 0, 0, 12.8, 368000, 4.9, 7.6, 9.4),
  r('LT', '13447', 'Larsen & Toubro', 'Capital Goods', 4178.5, 33.2, 15.1, 1.05, 0, 28.1, 574000, 0.7, 16.8, 19.7),
  r('AXISBANK', '9175', 'Axis Bank', 'Banks', 1390.9, 15.1, 7.2, 0, 8.2, 13.7, 431000, 0.1, 22.1, 41.6),
  r('KOTAKBANK', '12161', 'Kotak Mahindra Bank', 'Banks', 517.2, 20.4, 7.6, 0, 25.9, 4.1, 514000, 0.1, 19.4, 22.7),
  r('BAJFINANCE', '11260', 'Bajaj Finance', 'NBFC', 1085.25, 31.9, 11.4, 3.73, 54.7, 15.3, 674000, 0.5, 29.8, 24.6),
  r('MARUTI', '11890', 'Maruti Suzuki', 'Auto', 12975.5, 27.4, 21.8, 0, 58.3, 17.6, 408000, 1.0, 17.1, 44.3),
  r('ASIANPAINT', '14034', 'Asian Paints', 'Consumer', 2414.8, 52.7, 26.4, 0.11, 52.6, 2.3, 231000, 1.0, 8.9, 4.1),
  r('TITAN', '12903', 'Titan Company', 'Consumer', 4771.85, 88.3, 21.2, 1.21, 52.9, 25.8, 424000, 0.3, 21.6, 18.4),
  r('SUNPHARMA', '9134', 'Sun Pharmaceutical', 'Pharma', 2166.0, 34.1, 18.6, 0.03, 54.5, 30.2, 519000, 0.8, 10.8, 27.9),
  r('WIPRO', '12799', 'Wipro', 'IT', 182.9, 18.1, 17.9, 0.21, 72.8, 3.4, 191000, 3.3, 6.1, 4.2),
  r('HCLTECH', '4291', 'HCL Technologies', 'IT', 1411.05, 22.3, 31.9, 0.08, 60.8, 16.9, 383000, 3.8, 11.9, 9.6),
  r('TECHM', '11221', 'Tech Mahindra', 'IT', 917.45, 29.7, 14.8, 0.08, 35.0, 6.8, 90000, 3.3, 6.4, -6.2),
  r('TMPV', '12934', 'Tata Motors Passenger Vehicles', 'Auto', 241.0, 9.4, 13.9, 0.61, 46.4, 24.6, 88000, 1.2, 18.3, 63.5),
  r('NTPC', '12316', 'NTPC', 'Power', 310.05, 13.9, 10.4, 1.32, 51.1, 27.3, 301000, 2.6, 13.1, 11.8),
  r('POWERGRID', '4628', 'Power Grid Corporation', 'Power', 264.7, 16.2, 12.1, 1.48, 51.3, 22.9, 246000, 4.3, 5.2, 6.9),
  r('ONGC', '11599', 'Oil and Natural Gas Corporation', 'Energy', 213.05, 7.8, 13.6, 0.47, 58.9, 18.4, 268000, 5.7, 14.2, 21.1),
  r('COALINDIA', '11822', 'Coal India', 'Metals & Mining', 376.4, 7.1, 51.8, 0.08, 63.1, 24.7, 232000, 6.9, 9.7, 33.4),
  r('ULTRACEMCO', '3027', 'UltraTech Cement', 'Cement', 11642.4, 49.6, 11.9, 0.32, 59.2, 19.1, 343000, 0.6, 13.4, 9.3),
  r('NESTLEIND', '13330', 'Nestle India', 'FMCG', 1287.7, 67.9, 118.4, 0.21, 62.8, 9.4, 124000, 1.6, 9.8, 11.2),
  r('DRREDDY', '13841', "Dr. Reddy's Laboratories", 'Pharma', 1331.75, 19.6, 24.7, 0.17, 26.6, 9.1, 111000, 0.6, 14.9, 26.8),
  r('CIPLA', '13917', 'Cipla', 'Pharma', 1500.0, 23.8, 22.9, 0.02, 30.9, 21.4, 121000, 1.0, 10.2, 29.7),
  r('M&M', '11898', 'Mahindra & Mahindra', 'Auto', 3411.05, 29.1, 17.8, 1.58, 18.6, 40.2, 424000, 0.7, 19.2, 35.8),
  r('BAJAJ-AUTO', '21430', 'Bajaj Auto', 'Auto', 10375.75, 32.4, 33.1, 0.12, 55.0, 26.7, 290000, 0.8, 15.3, 18.6),
  r('ADANIENT', '9074', 'Adani Enterprises', 'Metals & Mining', 2209.0, 41.7, 9.9, 1.71, 73.9, 48.1, 255000, 0.1, 21.9, 32.4),
  r('TATASTEEL', '12902', 'Tata Steel', 'Metals & Mining', 152.8, 49.2, 8.1, 1.03, 33.2, 29.6, 191000, 2.4, 7.1, -28.9),
  r('HINDALCO', '13637', 'Hindalco Industries', 'Metals & Mining', 875.0, 10.9, 13.2, 0.54, 34.6, 34.8, 197000, 0.6, 12.4, 27.1),
  r('EICHERMOT', '13787', 'Eicher Motors', 'Auto', 8419.45, 37.9, 28.6, 0.02, 49.1, 27.5, 230000, 0.8, 21.4, 29.2),
  r('HEROMOTOCO', '13636', 'Hero MotoCorp', 'Auto', 5256.0, 22.4, 31.4, 0.02, 34.7, 13.9, 105000, 3.1, 9.4, 19.8),
  r('BRITANNIA', '13934', 'Britannia Industries', 'FMCG', 4650.0, 54.1, 52.7, 0.47, 50.5, 8.7, 112000, 1.6, 8.8, 9.1),
];

export const BY_SYMBOL = new Map(UNIVERSE.map((s) => [s.symbol, s]));
export const findRef = (q: string) => {
  const s = q.trim().toUpperCase();
  return BY_SYMBOL.get(s) ?? UNIVERSE.find((u) => u.name.toUpperCase().startsWith(s) || u.id === s);
};

/** Mutual fund top holdings, used by the X-Ray overlap check. Weights in percent of fund. */
export const MF_HOLDINGS: Record<string, Record<string, number>> = {
  'Parag Parikh Flexi Cap': { HDFCBANK: 8.1, BAJFINANCE: 4.2, ITC: 5.6, ICICIBANK: 4.9, COALINDIA: 4.1, POWERGRID: 3.8, HCLTECH: 3.2, MARUTI: 2.6 },
  'Mirae Asset Large Cap': { HDFCBANK: 9.4, ICICIBANK: 7.8, INFY: 5.9, RELIANCE: 5.6, LT: 3.9, AXISBANK: 3.4, SBIN: 3.1, BHARTIARTL: 3.6 },
  'UTI Nifty 50 Index': { HDFCBANK: 13.1, ICICIBANK: 8.6, RELIANCE: 8.4, INFY: 5.1, BHARTIARTL: 4.5, LT: 3.9, ITC: 3.5, TCS: 3.2, SBIN: 2.9, AXISBANK: 2.8 },
  'Axis Bluechip': { HDFCBANK: 9.1, ICICIBANK: 8.4, INFY: 5.2, BAJFINANCE: 4.6, TCS: 4.3, RELIANCE: 4.0, BHARTIARTL: 3.1, SUNPHARMA: 2.9 },
  'SBI Small Cap': { EICHERMOT: 1.1, HEROMOTOCO: 0.9 },
  'HDFC Mid-Cap Opportunities': { HEROMOTOCO: 2.1, TMPV: 1.4, COALINDIA: 1.2 },
};

/** Reference snapshot for assets the ET equity feed does not carry. Marked live:false in every response. */
export const MACRO_REF = [
  { name: 'NIFTY 50', value: 25942.1, changePct: -0.42, kind: 'index' },
  { name: 'SENSEX', value: 84711.6, changePct: -0.38, kind: 'index' },
  { name: 'BANK NIFTY', value: 58934.2, changePct: -0.21, kind: 'index' },
  { name: 'NIFTY IT', value: 37218.4, changePct: -0.66, kind: 'index' },
  { name: 'INDIA VIX', value: 11.84, changePct: 3.1, kind: 'index' },
  { name: 'Gold', value: 132450, changePct: 0.52, unit: 'Rs/10g', kind: 'macro' },
  { name: 'Silver', value: 158200, changePct: 0.91, unit: 'Rs/kg', kind: 'macro' },
  { name: 'Crude', value: 5612, changePct: -1.04, unit: 'Rs/bbl', kind: 'macro' },
  { name: 'USD/INR', value: 89.62, changePct: 0.08, unit: 'Rs', kind: 'macro' },
  { name: 'US 10Y', value: 4.18, changePct: -0.6, unit: '%', kind: 'macro' },
  { name: 'Bitcoin', value: 94850, changePct: 1.7, unit: 'USD', kind: 'macro' },
] as const;
