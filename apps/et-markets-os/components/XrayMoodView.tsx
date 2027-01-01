'use client';

import React, { useEffect, useState } from 'react';
import type { MarketMood, Profile, XrayReport } from '@/lib/types';
import { Delta, inr, LockBadge, Metric } from './ui';

export function XrayView({
  profile,
  broker,
  onBrokerChange,
  onSelectSymbol,
  onRequirePro,
  onToast,
}: {
  profile: Profile;
  broker: 'zerodha' | 'groww' | 'cdsl';
  onBrokerChange: (b: 'zerodha' | 'groww' | 'cdsl') => void;
  onSelectSymbol: (sym: string) => void;
  onRequirePro: (feature: string, benefit: string) => void;
  onToast: (msg: string) => void;
}) {
  const [report, setReport] = useState<XrayReport | null>(null);
  const [loading, setLoading] = useState(false);

  const sync = async (b: 'zerodha' | 'groww' | 'cdsl', notify = true) => {
    onBrokerChange(b);
    setLoading(true);
    try {
      const res = await fetch('/api/et/portfolio/xray', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ broker: b }),
      });
      const d = await res.json();
      setReport(d);
      if (notify) onToast(`Synced ${d.broker} portfolio and ran ETStockIQ Red-Flag Audit.`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { sync(broker, false); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const isPro = profile.plan === 'Pro';

  return (
    <div className="space-y-4">
      {/* 1-Click Broker Sync Bar */}
      <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>
            Unified Portfolio X-Ray & 1-Click Broker Sync
          </div>
          <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
            Simulated 1-click import from Zerodha Kite, Groww, or CDSL e-CAS with automated ETStockIQ Earnings Red-Flag Audit, XIRR, and MF overlap check.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {([
            ['zerodha', 'Sync Zerodha Kite'],
            ['groww', 'Sync Groww'],
            ['cdsl', 'Import CDSL e-CAS'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              disabled={loading}
              onClick={() => sync(id)}
              className="rounded-lg px-3 py-2 text-xs font-semibold border cursor-pointer"
              style={{
                borderColor: broker === id ? 'var(--accent)' : 'var(--rule)',
                background: broker === id ? 'var(--accent)' : 'var(--surface-2)',
                color: broker === id ? '#fff' : 'var(--ink)',
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {report && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <Metric label="Portfolio Value" value={inr(report.value, 0)} sub={`Invested ${inr(report.invested, 0)}`} />
            <Metric
              label="Total P&L / XIRR"
              value={`${report.pnl >= 0 ? '+' : ''}${inr(report.pnl, 0)}`}
              sub={`Est. XIRR ${report.xirr ?? 0}%`}
              accent={report.pnl >= 0 ? 'up' : 'down'}
            />
            <Metric label="Health Score" value={`${report.health}/100`} sub={`Concentration: ${report.concentration.level}`} accent={report.health >= 70 ? 'up' : 'down'} />
            <Metric label="Weighted PE / ROCE" value={`${report.weightedPe}x / ${report.weightedRoce}%`} sub={`Top: ${report.concentration.top} (${report.concentration.topWeight}%)`} />
            <Metric label="Red Flags Found" value={`${report.redFlags.length}`} sub="ETStockIQ Earnings Audit" accent={report.redFlags.length > 2 ? 'down' : 'up'} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Red-Flag Audit */}
            <div className="card p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>ETStockIQ Red-Flag Audit</h4>
                <LockBadge unlocked={isPro} />
              </div>
              {report.redFlags.slice(0, isPro ? 12 : 2).map((rf, i) => (
                <div key={i} className="rounded-lg p-2.5 text-xs border flex items-start justify-between gap-2" style={{ borderColor: 'var(--rule)', background: 'var(--surface-2)' }}>
                  <div>
                    <button type="button" onClick={() => onSelectSymbol(rf.symbol)} className="font-bold underline cursor-pointer">{rf.symbol}</button>
                    <div className="mt-0.5" style={{ color: 'var(--muted)' }}>{rf.flag}</div>
                  </div>
                  <span
                    className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold"
                    style={{
                      background: rf.severity === 'High' ? 'var(--down-bg)' : 'var(--warn-bg)',
                      color: rf.severity === 'High' ? 'var(--down)' : 'var(--warn)',
                    }}
                  >
                    {rf.severity}
                  </span>
                </div>
              ))}
              {!isPro && report.redFlags.length > 2 && (
                <button
                  type="button"
                  onClick={() => onRequirePro('Full Portfolio Red-Flag Audit', `View all ${report.redFlags.length} earnings, valuation, and leverage warnings across your synced ${report.broker} portfolio.`)}
                  className="w-full rounded-lg py-2 text-xs font-semibold text-white cursor-pointer"
                  style={{ background: 'var(--accent)' }}
                >
                  Unlock {report.redFlags.length - 2} More Red Flags (14-Day Trial)
                </button>
              )}
            </div>

            {/* Sector Concentration & Allocation */}
            <div className="card p-4 space-y-3 text-xs">
              <h4 className="font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>Sector Concentration (HHI {report.concentration.hhi})</h4>
              <div className="space-y-2">
                {report.sectors.map((sec) => (
                  <div key={sec.sector}>
                    <div className="flex justify-between">
                      <span>{sec.sector}</span>
                      <span className="num font-semibold">{sec.weight}%</span>
                    </div>
                    <div className="h-1.5 rounded-full mt-1 overflow-hidden" style={{ background: 'var(--surface-2)' }}>
                      <div className="h-full rounded-full" style={{ width: `${Math.min(100, sec.weight)}%`, background: sec.weight > 35 ? 'var(--down)' : 'var(--up)' }} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="pt-2 border-t space-y-1.5" style={{ borderColor: 'var(--rule)' }}>
                <div className="font-bold">Asset Allocation vs Target</div>
                {report.allocation.map((a) => (
                  <div key={a.bucket} className="flex justify-between num">
                    <span>{a.bucket}</span>
                    <span><strong>{a.weight}%</strong> <span style={{ color: 'var(--muted)' }}>(target {a.target}%)</span></span>
                  </div>
                ))}
              </div>
            </div>

            {/* Mutual Fund Overlap */}
            <div className="card p-4 space-y-2.5 text-xs">
              <h4 className="font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>Mutual Fund Overlap Check</h4>
              {report.overlap.length === 0 ? (
                <div style={{ color: 'var(--muted)' }}>Low overlap across your synced funds.</div>
              ) : (
                report.overlap.map((o, i) => (
                  <div key={i} className="rounded-lg p-2.5 space-y-1" style={{ background: 'var(--surface-2)' }}>
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span>{o.a} + {o.b}</span>
                      <span className="num" style={{ color: o.overlapPct > 50 ? 'var(--down)' : 'var(--warn)' }}>{o.overlapPct}%</span>
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--muted)' }}>Common stocks: {o.common.join(', ')}</div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Holdings Table */}
          <div className="card overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b text-[11px] uppercase" style={{ borderColor: 'var(--rule)', color: 'var(--muted)', background: 'var(--surface-2)' }}>
                  <th className="px-3 py-2">Holding</th>
                  <th className="px-3 py-2">Sector</th>
                  <th className="px-3 py-2">Qty</th>
                  <th className="px-3 py-2">LTP</th>
                  <th className="px-3 py-2">Weight</th>
                  <th className="px-3 py-2">PE / ROCE</th>
                  <th className="px-3 py-2 text-right">P&L</th>
                </tr>
              </thead>
              <tbody>
                {report.holdings.map((h) => (
                  <tr key={h.symbol} onClick={() => onSelectSymbol(h.symbol)} className="border-b last:border-0 cursor-pointer" style={{ borderColor: 'var(--rule)' }}>
                    <td className="px-3 py-2 font-bold">{h.symbol}</td>
                    <td className="px-3 py-2">{h.sector}</td>
                    <td className="px-3 py-2 num">{h.qty}</td>
                    <td className="px-3 py-2 num">{inr(h.price)}</td>
                    <td className="px-3 py-2 num">{h.weight}%</td>
                    <td className="px-3 py-2 num">{h.pe}x / {h.roce}%</td>
                    <td className="px-3 py-2 text-right"><Delta value={h.pnlPct} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export function MoodView({
  mood,
  profile,
  onSelectSymbol,
}: {
  mood: MarketMood | null;
  profile: Profile;
  onSelectSymbol: (sym: string) => void;
}) {
  if (!mood) return <div className="card p-6 text-xs" style={{ color: 'var(--muted)' }}>Loading live Market Intelligence...</div>;

  const advPct = Math.round((mood.breadth.advances / Math.max(1, mood.breadth.universe)) * 100);

  return (
    <div className="space-y-4">
      {/* Top Strip: Market Mood, Breadth, 52W Ratio */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <Metric label="Market Mood Index" value={`${mood.mood.score} / 100`} sub={`${mood.mood.label} | ${mood.session.istTime}`} accent={mood.mood.score >= 50 ? 'up' : 'down'} />
        <div className="card p-3">
          <div className="text-[11px] font-medium uppercase" style={{ color: 'var(--muted)' }}>Advance / Decline Breadth</div>
          <div className="num mt-1 text-base font-bold">
            <span style={{ color: 'var(--up)' }}>{mood.breadth.advances} Adv</span> / <span style={{ color: 'var(--down)' }}>{mood.breadth.declines} Dec</span>
          </div>
          <div className="h-2 rounded-full mt-2 overflow-hidden flex" style={{ background: 'var(--down-bg)' }}>
            <div style={{ width: `${advPct}%`, background: 'var(--up)' }} />
          </div>
        </div>
        <Metric label="52W High / Low Ratio" value={`${mood.periodic.near52High} : ${mood.periodic.near52Low}`} sub={`Ratio ${mood.periodic.ratio}x (within 5%)`} />
        <Metric label="Session Status" value={mood.session.open ? 'LIVE IST' : 'AFTER HOURS'} sub={mood.session.label} accent={mood.session.open ? 'up' : 'neutral'} />
      </div>

      {/* Indices + Macro Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {mood.indices.map((idx) => (
          <div key={idx.name} className="card p-2.5 text-xs">
            <div className="flex items-center justify-between text-[10px]" style={{ color: 'var(--muted)' }}>
              <span>{idx.name}</span>
              <span>{idx.live ? 'Live' : 'Ref'}</span>
            </div>
            <div className="num font-bold text-sm mt-0.5">{idx.value.toLocaleString('en-IN')}</div>
            <div className="mt-1"><Delta value={idx.changePct} /></div>
          </div>
        ))}
        {mood.macro.slice(0, 6).map((m) => (
          <div key={m.name} className="card p-2.5 text-xs">
            <div className="flex items-center justify-between text-[10px]" style={{ color: 'var(--muted)' }}>
              <span>{m.name}</span>
              <span>{m.unit}</span>
            </div>
            <div className="num font-bold text-sm mt-0.5">{m.value.toLocaleString('en-IN')}</div>
            <div className="mt-1"><Delta value={m.changePct} /></div>
          </div>
        ))}
      </div>

      {/* Sector Heatmap + FII/DII Flows */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card p-4 lg:col-span-2 space-y-2.5">
          <h4 className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>Live Sector Heatmap</h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {mood.sectors.map((s) => {
              const up = s.changePct >= 0;
              return (
                <div
                  key={s.sector}
                  className="rounded-lg p-3 text-xs border"
                  style={{
                    background: up ? 'var(--up-bg)' : 'var(--down-bg)',
                    borderColor: 'var(--rule)',
                  }}
                >
                  <div className="font-bold">{s.sector}</div>
                  <div className="num text-base font-bold mt-0.5" style={{ color: up ? 'var(--up)' : 'var(--down)' }}>
                    {s.changePct >= 0 ? '+' : ''}{s.changePct.toFixed(2)}%
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {s.leaders.map((sym) => (
                      <button key={sym} type="button" onClick={() => onSelectSymbol(sym)} className="text-[10px] underline font-semibold cursor-pointer">
                        {sym}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card p-4 space-y-2.5 text-xs">
          <h4 className="font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>FII / DII Cash Flows (Rs Cr)</h4>
          <div className="space-y-1">
            {mood.flows.map((f) => (
              <div key={f.date} className="grid grid-cols-3 items-center py-1.5 border-b last:border-0 num" style={{ borderColor: 'var(--rule)' }}>
                <span style={{ color: 'var(--muted)' }}>{f.date}</span>
                <span className="text-right" style={{ color: f.fii >= 0 ? 'var(--up)' : 'var(--down)' }}>FII {f.fii >= 0 ? '+' : ''}{f.fii}</span>
                <span className="text-right" style={{ color: f.dii >= 0 ? 'var(--up)' : 'var(--down)' }}>DII {f.dii >= 0 ? '+' : ''}{f.dii}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Market Stats: Gainers, Losers, Volume Shockers */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        {([
          ['Top Gainers', mood.movers.gainers],
          ['Top Losers', mood.movers.losers],
          ['Volume Shockers', mood.movers.volumeShockers],
        ] as const).map(([title, list]) => (
          <div key={title} className="card p-4 space-y-2">
            <h4 className="font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>{title}</h4>
            {list.map((s) => (
              <button
                key={s.symbol}
                type="button"
                onClick={() => onSelectSymbol(s.symbol)}
                className="w-full flex items-center justify-between py-1.5 border-b last:border-0 hover:opacity-80 cursor-pointer"
                style={{ borderColor: 'var(--rule)' }}
              >
                <span className="font-bold">{s.symbol}</span>
                <span className="num">{inr(s.price)}</span>
                {title === 'Volume Shockers' ? <span className="num font-bold">{s.volumeShock}x</span> : <Delta value={s.changePct} />}
              </button>
            ))}
          </div>
        ))}
      </div>

      {/* Cross-Asset Correlation Matrix (highlighted in Pro / Godmode) */}
      <div className="card p-4 overflow-x-auto">
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>
            Macro & Cross-Asset Correlation Matrix ({profile.tier})
          </h4>
          <span className="text-[11px]" style={{ color: 'var(--muted)' }}>NIFTY vs VIX, Gold, Crude, USD/INR, US 10Y</span>
        </div>
        <table className="w-full text-[11px] num text-center border-collapse">
          <thead>
            <tr>
              <th className="p-1.5 text-left">Asset</th>
              {mood.correlations.labels.map((l) => <th key={l} className="p-1.5">{l}</th>)}
            </tr>
          </thead>
          <tbody>
            {mood.correlations.labels.map((rowLabel, rIdx) => (
              <tr key={rowLabel} className="border-t" style={{ borderColor: 'var(--rule)' }}>
                <td className="p-1.5 text-left font-bold">{rowLabel}</td>
                {mood.correlations.matrix[rIdx]!.map((val, cIdx) => (
                  <td
                    key={cIdx}
                    className="p-1.5 font-semibold"
                    style={{
                      background: val >= 0.5 ? 'var(--up-bg)' : val <= -0.4 ? 'var(--down-bg)' : 'transparent',
                      color: val >= 0.5 ? 'var(--up)' : val <= -0.4 ? 'var(--down)' : 'var(--ink)',
                    }}
                  >
                    {val.toFixed(2)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
