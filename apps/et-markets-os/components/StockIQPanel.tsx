'use client';

import React, { useEffect, useState } from 'react';
import type { Plan, Stock, StockIQ, Tier } from '@/lib/types';
import { Delta, GlossaryChip, inr, LockBadge } from './ui';

interface QuotePayload {
  stock: Stock;
  stockIQ: StockIQ;
  pattern: { pattern: string; bias: 'Bullish' | 'Bearish' | 'Neutral'; confidence: number };
}

export function StockIQPanel({
  symbol,
  tier,
  plan,
  inWatchlist,
  onClose,
  onToggleWatchlist,
  onPaperBuy,
  onCreateAlert,
  onRequirePro,
}: {
  symbol: string | null;
  tier: Tier;
  plan: Plan;
  inWatchlist: boolean;
  onClose: () => void;
  onToggleWatchlist: (sym: string) => void;
  onPaperBuy: (sym: string) => void;
  onCreateAlert: (sym: string, price: number) => void;
  onRequirePro: (feature: string, benefit: string) => void;
}) {
  const [data, setData] = useState<QuotePayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [section, setSection] = useState<'story' | 'mgmt' | 'bullbear' | 'trader' | 'report'>('story');
  const [showExplain, setShowExplain] = useState(tier === 'Beginner');

  useEffect(() => {
    if (!symbol) return;
    let active = true;
    setLoading(true);
    fetch(`/api/et/quote?symbol=${encodeURIComponent(symbol)}`)
      .then((r) => r.json())
      .then((d) => { if (active && d.stock) setData(d); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [symbol]);

  useEffect(() => { setShowExplain(tier === 'Beginner'); }, [tier]);

  if (!symbol) return null;
  const s = data?.stock;
  const iq = data?.stockIQ;
  const isPro = plan === 'Pro';
  const showGlossary = tier === 'Beginner' || tier === 'Amateur';

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/45 lg:hidden" onClick={onClose} aria-hidden="true" />
      <aside
        className="fixed inset-y-0 lg:top-[96px] right-0 z-50 lg:z-40 w-full max-w-md shadow-2xl overflow-y-auto border-l flex flex-col"
        style={{ background: 'var(--surface)', borderColor: 'var(--rule)' }}
      >
      <div className="sticky top-0 z-10 p-4 border-b flex items-start justify-between gap-2" style={{ background: 'var(--surface)', borderColor: 'var(--rule)' }}>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>ETStockIQ Side-Panel</span>
            {s && <span className="text-[10px] px-1.5 py-0.5 rounded pill">{s.live ? 'Live ET' : 'Ref'}</span>}
          </div>
          <h3 className="text-lg font-bold mt-0.5">{s ? `${s.symbol} - ${s.name}` : symbol}</h3>
          {s && (
            <div className="flex items-center gap-2 mt-1">
              <span className="num text-base font-bold">{inr(s.price)}</span>
              <Delta value={s.changePct} />
              <span className="text-xs" style={{ color: 'var(--muted)' }}>{s.sector}</span>
            </div>
          )}
        </div>
        <button type="button" onClick={onClose} className="rounded px-2.5 py-1 text-xs font-semibold pill cursor-pointer">Esc</button>
      </div>

      {loading && !s ? (
        <div className="p-6 text-xs" style={{ color: 'var(--muted)' }}>Loading live ET quote & ETStockIQ...</div>
      ) : s && iq ? (
        <div className="p-4 space-y-4 flex-1">
          {/* Quick Actions */}
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => onToggleWatchlist(s.symbol)} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold pill cursor-pointer">
              {inWatchlist ? 'In Watchlist' : '+ Watchlist'}
            </button>
            <button type="button" onClick={() => onPaperBuy(s.symbol)} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white cursor-pointer" style={{ background: 'var(--up)' }}>
              + Paper Portfolio
            </button>
            <button
              type="button"
              onClick={() => onCreateAlert(s.symbol, Math.round(s.price * 0.97))}
              className="rounded-lg px-2.5 py-1.5 text-xs font-semibold pill cursor-pointer"
            >
              Set Price/WhatsApp Alert
            </button>
            <button
              type="button"
              onClick={() => setShowExplain((v) => !v)}
              className="rounded-lg px-2.5 py-1.5 text-xs font-semibold pill cursor-pointer"
            >
              Explain at my level
            </button>
          </div>

          {showExplain && (
            <div className="rounded-lg p-3 text-xs leading-relaxed" style={{ background: 'var(--accent-soft)', border: '1px solid var(--rule)' }}>
              <div className="font-bold mb-1" style={{ color: 'var(--accent)' }}>Explained for {tier}</div>
              <div>{iq.explain[tier]}</div>
            </div>
          )}

          {/* Core Metrics Strip */}
          <div className="grid grid-cols-4 gap-2 text-center">
            <div className="rounded-lg p-2 pill">
              <div className="text-[10px]" style={{ color: 'var(--muted)' }}><GlossaryChip term="PE" showTooltip={showGlossary} /></div>
              <div className="num text-xs font-bold mt-0.5">{s.pe}x</div>
            </div>
            <div className="rounded-lg p-2 pill">
              <div className="text-[10px]" style={{ color: 'var(--muted)' }}><GlossaryChip term="ROCE" showTooltip={showGlossary} /></div>
              <div className="num text-xs font-bold mt-0.5">{s.roce}%</div>
            </div>
            <div className="rounded-lg p-2 pill">
              <div className="text-[10px]" style={{ color: 'var(--muted)' }}>AI Score</div>
              <div className="num text-xs font-bold mt-0.5" style={{ color: 'var(--up)' }}>{iq.scores.overall}/100</div>
            </div>
            <div className="rounded-lg p-2 pill">
              <div className="text-[10px]" style={{ color: 'var(--muted)' }}>52W Dist</div>
              <div className="num text-xs font-bold mt-0.5">-{s.proximity52}%</div>
            </div>
          </div>

          {/* Sub-navigation */}
          <div className="flex flex-wrap gap-1 border-b pb-2" style={{ borderColor: 'var(--rule)' }}>
            {([
              ['story', '10-Sec Story'],
              ['mgmt', 'Mgmt Watch'],
              ['bullbear', 'Bull / Bear'],
              ['trader', 'Trader Levels'],
              ['report', 'SRP PDF'],
            ] as const).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setSection(k)}
                className="rounded px-2.5 py-1 text-xs font-semibold cursor-pointer"
                style={{
                  background: section === k ? 'var(--accent)' : 'var(--surface-2)',
                  color: section === k ? '#fff' : 'var(--ink)',
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {section === 'story' && (
            <div className="space-y-3">
              <div className="card p-3 text-xs leading-relaxed">
                <div className="font-bold mb-1">ETStockIQ 10-Second Story</div>
                <p>{iq.story}</p>
              </div>
              <div className="card p-3">
                <div className="text-xs font-bold mb-2">Legendary Investor Scores</div>
                <div className="space-y-2">
                  {iq.legends.map((l) => (
                    <div key={l.name} className="text-xs">
                      <div className="flex justify-between">
                        <span><strong>{l.name}</strong> <span style={{ color: 'var(--muted)' }}>({l.style})</span></span>
                        <span className="num font-bold">{l.score}/100</span>
                      </div>
                      <div className="h-1.5 rounded-full mt-1 overflow-hidden" style={{ background: 'var(--surface-2)' }}>
                        <div className="h-full rounded-full" style={{ width: `${l.score}%`, background: l.score >= 70 ? 'var(--up)' : 'var(--accent)' }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {section === 'mgmt' && (
            <div className="space-y-2">
              <div className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>Management Watch: Promises vs. Delivery</div>
              {iq.management.map((m, i) => (
                <div key={i} className="card p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <strong>{m.promise}</strong>
                    <span
                      className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold"
                      style={{
                        background: m.verdict === 'Delivered' ? 'var(--up-bg)' : m.verdict === 'Missed' ? 'var(--down-bg)' : 'var(--warn-bg)',
                        color: m.verdict === 'Delivered' ? 'var(--up)' : m.verdict === 'Missed' ? 'var(--down)' : 'var(--warn)',
                      }}
                    >
                      {m.verdict}
                    </span>
                  </div>
                  <div style={{ color: 'var(--muted)' }}>{m.delivery}</div>
                </div>
              ))}
            </div>
          )}

          {section === 'bullbear' && (
            <div className="space-y-3 text-xs">
              <div className="card p-3">
                <div className="font-bold mb-1.5" style={{ color: 'var(--up)' }}>Bull Case</div>
                <ul className="list-disc pl-4 space-y-1">
                  {iq.bull.map((b, i) => <li key={i}>{b}</li>)}
                </ul>
              </div>
              <div className="card p-3">
                <div className="font-bold mb-1.5" style={{ color: 'var(--down)' }}>Bear Case</div>
                <ul className="list-disc pl-4 space-y-1">
                  {iq.bear.map((b, i) => <li key={i}>{b}</li>)}
                </ul>
              </div>
            </div>
          )}

          {section === 'trader' && (
            <div className="space-y-3 text-xs">
              {tier === 'Beginner' ? (
                <div className="card p-3" style={{ background: 'var(--warn-bg)' }}>
                  <strong>Beginner Guardrail:</strong> Short-term pivot levels and intraday F&O triggers are simplified in Beginner mode. Switch to Amateur or Pro when ready to study technical levels.
                </div>
              ) : null}
              <div className="card p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold">AI Chart Pattern</span>
                  <span className="rounded px-2 py-0.5 text-[11px] font-bold" style={{ background: 'var(--surface-2)' }}>
                    {data.pattern.pattern} ({data.pattern.confidence}%)
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 num">
                  <div className="p-2 rounded pill"><div className="text-[10px]" style={{ color: 'var(--muted)' }}>R2 / R1</div><div className="font-bold">{iq.levels.r2} / {iq.levels.r1}</div></div>
                  <div className="p-2 rounded pill"><div className="text-[10px]" style={{ color: 'var(--muted)' }}>Pivot</div><div className="font-bold">{iq.levels.pivot}</div></div>
                  <div className="p-2 rounded pill"><div className="text-[10px]" style={{ color: 'var(--muted)' }}>S1 / S2</div><div className="font-bold">{iq.levels.s1} / {iq.levels.s2}</div></div>
                </div>
                <div className="mt-2 flex items-center justify-between" style={{ color: 'var(--muted)' }}>
                  <span>Trend: <strong style={{ color: 'var(--ink)' }}>{iq.levels.trend}</strong></span>
                  <span><GlossaryChip term="RSI" showTooltip={showGlossary} />: <strong className="num" style={{ color: 'var(--ink)' }}>{s.rsi}</strong></span>
                  <span>Stop: <strong className="num" style={{ color: 'var(--down)' }}>{iq.levels.stop}</strong></span>
                </div>
              </div>
            </div>
          )}

          {section === 'report' && (
            <div className="card p-3 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <strong>Stock Reports Plus (Refinitiv-grade PDF)</strong>
                <LockBadge unlocked={isPro} />
              </div>
              <p style={{ color: 'var(--muted)' }}>
                Consensus earnings revisions, 5-year peer valuation bands, and institutional ownership trend for {s.name}.
              </p>
              <div className="grid grid-cols-3 gap-2 num text-center">
                <div className="p-2 rounded pill"><div className="text-[10px]" style={{ color: 'var(--muted)' }}>Quality</div><div className="font-bold">{iq.scores.quality}/100</div></div>
                <div className="p-2 rounded pill"><div className="text-[10px]" style={{ color: 'var(--muted)' }}>Value</div><div className="font-bold">{iq.scores.valuation}/100</div></div>
                <div className="p-2 rounded pill"><div className="text-[10px]" style={{ color: 'var(--muted)' }}>Momentum</div><div className="font-bold">{iq.scores.momentum}/100</div></div>
              </div>
              {isPro ? (
                <div className="rounded p-2.5" style={{ background: 'var(--up-bg)', color: 'var(--up)' }}>
                  <strong>Unified Pro Active:</strong> Full Stock Reports Plus PDF unlocked with zero secondary paywall. Overall score: {iq.scores.overall}/100.
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onRequirePro(`Stock Reports Plus PDF (${s.symbol})`, `Download the complete 12-page Stock Reports Plus institutional dossier for ${s.name} and 4,000+ NSE stocks with zero double-charging.`)}
                  className="w-full rounded-lg py-2 text-xs font-semibold text-white cursor-pointer"
                  style={{ background: 'var(--accent)' }}
                >
                  Unlock Stock Reports Plus PDF (14-Day Free Trial)
                </button>
              )}
            </div>
          )}
        </div>
      ) : null}
      </aside>
    </>
  );
}
