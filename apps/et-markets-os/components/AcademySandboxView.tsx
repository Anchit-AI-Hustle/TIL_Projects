'use client';

import React, { useEffect, useState } from 'react';
import { LESSONS } from '@/lib/content';
import { sipFutureValue } from '@/lib/finance';
import type { Profile, SandboxPortfolio } from '@/lib/types';
import { UNIVERSE } from '@/lib/universe';
import { Delta, inr, Metric } from './ui';

export function AcademySandboxView({
  profile,
  onSelectSymbol,
  onCompleteLesson,
  onToast,
}: {
  profile: Profile;
  onSelectSymbol: (sym: string) => void;
  onCompleteLesson: (lessonId: string) => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [portfolio, setPortfolio] = useState<SandboxPortfolio | null>(null);
  const [symbol, setSymbol] = useState('HDFCBANK');
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [qty, setQty] = useState('10');
  const [sipSymbol, setSipSymbol] = useState('TCS');
  const [sipAmount, setSipAmount] = useState('10000');
  const [sipMonths, setSipMonths] = useState('12');
  const [calcMonthly, setCalcMonthly] = useState(15000);
  const [calcRate, setCalcRate] = useState(13);
  const [calcYears, setCalcYears] = useState(10);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);

  const saveLocal = (p: SandboxPortfolio) => {
    setPortfolio(p);
    try { localStorage.setItem('et_markets_os_sandbox_v1', JSON.stringify(p)); } catch {}
  };

  const load = () => {
    fetch('/api/et/sandbox/portfolio')
      .then((r) => r.json())
      .then((d: SandboxPortfolio) => {
        if (d.holdings?.length > 0 || d.trades?.length > 0) {
          saveLocal(d);
          return;
        }
        try {
          const cached = localStorage.getItem('et_markets_os_sandbox_v1');
          if (cached) {
            const parsed = JSON.parse(cached) as SandboxPortfolio;
            if (parsed.holdings?.length > 0) { setPortfolio(parsed); return; }
          }
        } catch {}
        setPortfolio(d);
      });
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const tierLessons = LESSONS.filter((l) => l.tier === profile.tier);
  const otherLessons = LESSONS.filter((l) => l.tier !== profile.tier);

  const submitTrade = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch('/api/et/sandbox/trade', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'trade', symbol, side, qty: Number(qty) }),
      });
      const d = await res.json();
      if (!res.ok) onToast(d.error || 'Trade failed');
      else {
        onToast(`${side} ${qty} ${symbol} at ${inr(d.trade.price)}`);
        if (d.portfolio) saveLocal(d.portfolio); else load();
      }
    } finally {
      setBusy(false);
    }
  };

  const submitSip = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch('/api/et/sandbox/trade', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'sip', symbol: sipSymbol, amount: Number(sipAmount), months: Number(sipMonths) }),
      });
      const d = await res.json();
      if (!res.ok) onToast(d.error || 'SIP failed');
      else {
        onToast(`Simulated ${sipMonths}m Virtual SIP of Rs ${Number(sipAmount).toLocaleString('en-IN')}/mo in ${sipSymbol}.`);
        if (d.portfolio) saveLocal(d.portfolio); else load();
      }
    } finally {
      setBusy(false);
    }
  };

  const resetSandbox = async () => {
    const res = await fetch('/api/et/sandbox/trade', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'reset' }) });
    const d = await res.json();
    try { localStorage.removeItem('et_markets_os_sandbox_v1'); } catch {}
    if (d.portfolio) setPortfolio(d.portfolio); else load();
    onToast('Paper portfolio reset to Rs 10,00,000 virtual cash.');
  };

  const fv = sipFutureValue(calcMonthly, calcRate, calcYears);

  return (
    <div className="space-y-4">
      {/* Portfolio Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <Metric label="Virtual Cash" value={inr(portfolio?.cash ?? 1_000_000, 0)} sub="Starting Rs 10,00,000" />
        <Metric label="Invested" value={inr(portfolio?.invested ?? 0, 0)} sub={`${portfolio?.holdings.length ?? 0} holdings`} />
        <Metric label="Current Value" value={inr(portfolio?.currentValue ?? 0, 0)} sub="Live ET prices" />
        <Metric
          label="Unrealized P&L"
          value={`${(portfolio?.pnl ?? 0) >= 0 ? '+' : ''}${inr(portfolio?.pnl ?? 0, 0)}`}
          sub={`${(portfolio?.pnlPct ?? 0).toFixed(2)}%`}
          accent={(portfolio?.pnl ?? 0) >= 0 ? 'up' : 'down'}
        />
        <Metric
          label="Annualized XIRR"
          value={portfolio?.xirr !== null && portfolio?.xirr !== undefined ? `${portfolio.xirr}%` : 'Run SIP'}
          sub={`Streak: ${profile.learning.streak}d`}
          accent="up"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Paper Trading & Virtual SIP Controls */}
        <div className="space-y-4">
          <div className="card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>
                Zero-Risk Paper Trade (Live ET Prices)
              </div>
              <button type="button" onClick={resetSandbox} className="text-[11px] underline cursor-pointer" style={{ color: 'var(--muted)' }}>
                Reset Rs 10L
              </button>
            </div>
            <form onSubmit={submitTrade} className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <select
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                className="rounded-lg px-2 py-2 border"
                style={{ background: 'var(--surface-2)', borderColor: 'var(--rule)' }}
              >
                {UNIVERSE.map((u) => <option key={u.symbol} value={u.symbol}>{u.symbol}</option>)}
              </select>
              <select
                value={side}
                onChange={(e) => setSide(e.target.value as 'BUY' | 'SELL')}
                className="rounded-lg px-2 py-2 border"
                style={{ background: 'var(--surface-2)', borderColor: 'var(--rule)' }}
              >
                <option value="BUY">BUY</option>
                <option value="SELL">SELL</option>
              </select>
              <input
                type="number"
                min={1}
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="num rounded-lg px-2.5 py-2 border"
                style={{ background: 'var(--surface-2)', borderColor: 'var(--rule)' }}
              />
              <button type="submit" disabled={busy} className="rounded-lg px-3 py-2 font-semibold text-white cursor-pointer" style={{ background: 'var(--up)' }}>
                Execute
              </button>
            </form>
          </div>

          <div className="card p-4 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>
              Virtual SIP Simulator (Backfilled Live XIRR)
            </div>
            <form onSubmit={submitSip} className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <select
                value={sipSymbol}
                onChange={(e) => setSipSymbol(e.target.value)}
                className="rounded-lg px-2 py-2 border"
                style={{ background: 'var(--surface-2)', borderColor: 'var(--rule)' }}
              >
                {UNIVERSE.map((u) => <option key={u.symbol} value={u.symbol}>{u.symbol}</option>)}
              </select>
              <input
                type="number"
                min={500}
                step={500}
                value={sipAmount}
                onChange={(e) => setSipAmount(e.target.value)}
                placeholder="Rs / month"
                className="num rounded-lg px-2.5 py-2 border"
                style={{ background: 'var(--surface-2)', borderColor: 'var(--rule)' }}
              />
              <select
                value={sipMonths}
                onChange={(e) => setSipMonths(e.target.value)}
                className="rounded-lg px-2 py-2 border"
                style={{ background: 'var(--surface-2)', borderColor: 'var(--rule)' }}
              >
                <option value="6">6 Months</option>
                <option value="12">12 Months</option>
                <option value="24">24 Months</option>
              </select>
              <button type="submit" disabled={busy} className="rounded-lg px-3 py-2 font-semibold text-white cursor-pointer" style={{ background: 'var(--accent)' }}>
                Start SIP
              </button>
            </form>

            {/* Holdings Table */}
            {portfolio && portfolio.holdings.length > 0 ? (
              <div className="overflow-x-auto pt-2 border-t" style={{ borderColor: 'var(--rule)' }}>
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="text-[11px] uppercase" style={{ color: 'var(--muted)' }}>
                      <th className="py-1.5">Stock</th>
                      <th className="py-1.5">Qty</th>
                      <th className="py-1.5">Avg</th>
                      <th className="py-1.5">LTP</th>
                      <th className="py-1.5 text-right">P&L</th>
                    </tr>
                  </thead>
                  <tbody>
                    {portfolio.holdings.map((h) => (
                      <tr key={h.symbol} className="border-t" style={{ borderColor: 'var(--rule)' }}>
                        <td className="py-2 font-bold">
                          <button type="button" onClick={() => onSelectSymbol(h.symbol)} className="underline cursor-pointer">{h.symbol}</button>
                        </td>
                        <td className="py-2 num">{h.qty}</td>
                        <td className="py-2 num">{inr(h.avgPrice)}</td>
                        <td className="py-2 num">{inr(h.price)}</td>
                        <td className="py-2 text-right num">
                          <Delta value={h.pnlPct} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="rounded-lg p-3 text-xs" style={{ background: 'var(--surface-2)', color: 'var(--muted)' }}>
                No holdings yet. Execute a paper buy or start a 12-month Virtual SIP to see live P&L and annualized XIRR persist across page reloads.
              </div>
            )}
          </div>

          {/* SIP Wealth Compounding Calculator */}
          <div className="card p-4 space-y-2.5 text-xs">
            <div className="font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>SIP Wealth Goal Calculator</div>
            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1">
                <span style={{ color: 'var(--muted)' }}>Monthly Rs</span>
                <input type="number" step={1000} value={calcMonthly} onChange={(e) => setCalcMonthly(Number(e.target.value) || 0)} className="w-full num rounded px-2 py-1.5 border" style={{ background: 'var(--surface-2)', borderColor: 'var(--rule)' }} />
              </label>
              <label className="space-y-1">
                <span style={{ color: 'var(--muted)' }}>Return %</span>
                <input type="number" step={0.5} value={calcRate} onChange={(e) => setCalcRate(Number(e.target.value) || 0)} className="w-full num rounded px-2 py-1.5 border" style={{ background: 'var(--surface-2)', borderColor: 'var(--rule)' }} />
              </label>
              <label className="space-y-1">
                <span style={{ color: 'var(--muted)' }}>Years</span>
                <input type="number" min={1} max={35} value={calcYears} onChange={(e) => setCalcYears(Number(e.target.value) || 1)} className="w-full num rounded px-2 py-1.5 border" style={{ background: 'var(--surface-2)', borderColor: 'var(--rule)' }} />
              </label>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2 num">
              <div className="rounded p-2 pill"><div className="text-[10px]" style={{ color: 'var(--muted)' }}>Invested</div><div className="font-bold">{inr(fv.invested, 0)}</div></div>
              <div className="rounded p-2 pill"><div className="text-[10px]" style={{ color: 'var(--muted)' }}>Est. Gain</div><div className="font-bold" style={{ color: 'var(--up)' }}>{inr(fv.gain, 0)}</div></div>
              <div className="rounded p-2 pill"><div className="text-[10px]" style={{ color: 'var(--muted)' }}>Future Value</div><div className="font-bold">{inr(fv.value, 0)}</div></div>
            </div>
          </div>
        </div>

        {/* Learn-by-Doing Academy Track */}
        <div className="card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>
                Learn-by-Doing Academy ({profile.tier} Track)
              </div>
              <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
                Completed {profile.learning.completed.length} of {LESSONS.length} lessons. Each quiz extends your Discipline Streak.
              </p>
            </div>
            <span className="rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: 'var(--up-bg)', color: 'var(--up)' }}>
              {profile.learning.streak}d Streak
            </span>
          </div>

          <div className="space-y-3">
            {tierLessons.map((l) => {
              const done = profile.learning.completed.includes(l.id);
              const picked = answers[l.id];
              return (
                <div key={l.id} className="rounded-lg p-3 border space-y-2 text-xs" style={{ borderColor: done ? 'var(--up)' : 'var(--rule)', background: 'var(--surface-2)' }}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold text-sm">{l.title}</div>
                    <span className="text-[11px] font-semibold" style={{ color: done ? 'var(--up)' : 'var(--muted)' }}>
                      {done ? 'Completed' : `${l.minutes} min`}
                    </span>
                  </div>
                  <p style={{ color: 'var(--muted)' }}>{l.summary}</p>
                  <div className="rounded p-2" style={{ background: 'var(--surface)' }}>
                    <strong>Action:</strong> {l.takeaway}{' '}
                    <button type="button" onClick={() => onSelectSymbol(l.practiceSymbol)} className="underline font-semibold ml-1 cursor-pointer" style={{ color: 'var(--accent)' }}>
                      Inspect {l.practiceSymbol}
                    </button>
                  </div>
                  <div className="space-y-1.5 pt-1">
                    <div className="font-semibold">Quick Check: {l.quiz.q}</div>
                    {l.quiz.options.map((opt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={async () => {
                          setAnswers((prev) => ({ ...prev, [l.id]: idx }));
                          if (idx === l.quiz.answer) {
                            await onCompleteLesson(l.id);
                            onToast(`Correct! Completed "${l.title}".`);
                          } else {
                            onToast('Not quite. Try another answer.');
                          }
                        }}
                        className="block w-full text-left rounded px-2.5 py-1.5 border cursor-pointer"
                        style={{
                          borderColor: picked === idx ? (idx === l.quiz.answer ? 'var(--up)' : 'var(--down)') : 'var(--rule)',
                          background: picked === idx ? (idx === l.quiz.answer ? 'var(--up-bg)' : 'var(--down-bg)') : 'var(--surface)',
                        }}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2 border-t text-xs" style={{ borderColor: 'var(--rule)' }}>
            <div className="font-semibold mb-1.5" style={{ color: 'var(--muted)' }}>Other Tracks (Switch Tier to Unlock Full Track)</div>
            <div className="flex flex-wrap gap-1.5">
              {otherLessons.map((l) => (
                <span key={l.id} className="rounded px-2 py-1 text-[11px] pill">
                  [{l.tier}] {l.title}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
