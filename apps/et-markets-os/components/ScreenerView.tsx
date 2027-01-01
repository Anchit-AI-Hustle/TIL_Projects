'use client';

import React, { useEffect, useState } from 'react';
import type { Profile, Rule, Stock } from '@/lib/types';
import { Delta, GlossaryChip, inr, LockBadge } from './ui';

interface Preset { id: string; name: string; blurb: string; query: string; tier: string }
interface Backtest { basket5y: number; universe5y: number; basketToday: number; universeToday: number; hitRate: number; n: number }
interface ScreenerResp {
  rows: Stock[];
  columns: (keyof Stock)[];
  rules: Rule[];
  unparsed: string[];
  total: number;
  presets: Preset[];
  backtest: Backtest;
  source: { live: boolean; note?: string };
}

const COL_LABEL: Partial<Record<keyof Stock, string>> = {
  symbol: 'Symbol', name: 'Company', price: 'Price', changePct: '1D %', pe: 'PE', roce: 'ROCE',
  debtEquity: 'Debt/Eq', promoter: 'Promoter %', return5y: '5Y CAGR', rsi: 'RSI',
  proximity52: '52W Dist', volumeShock: 'Vol Shock', beta: 'Beta', oiChangePct: 'OI Chg',
  iv: 'IV', factorQuality: 'Qual', factorMomentum: 'Mom', factorValue: 'Val', aiScore: 'AI Score', risk: 'Risk',
};

export function ScreenerView({
  profile,
  onSelectSymbol,
  onPaperBuy,
  onSaveScreenerAlert,
  onRequirePro,
  onToast,
}: {
  profile: Profile;
  onSelectSymbol: (sym: string) => void;
  onPaperBuy: (sym: string) => void;
  onSaveScreenerAlert: (name: string, query: string) => Promise<void>;
  onRequirePro: (feature: string, benefit: string) => void;
  onToast: (msg: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [data, setData] = useState<ScreenerResp | null>(null);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState<keyof Stock>('aiScore');
  const [dir, setDir] = useState<'asc' | 'desc'>('desc');

  const run = (q: string, preset?: string | null, s = sort, d = dir) => {
    setLoading(true);
    const params = new URLSearchParams({ tier: profile.tier, sort: String(s), dir: d });
    if (q.trim()) params.set('query', q.trim());
    if (preset) params.set('preset', preset);
    fetch(`/api/et/screener?${params}`)
      .then((r) => r.json())
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    setActivePreset(null);
    run(query, null, profile.tier === 'Beginner' ? 'return5y' : 'aiScore', 'desc');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.tier]);

  const isPro = profile.plan === 'Pro';
  const showGlossary = profile.tier === 'Beginner' || profile.tier === 'Amateur';
  const tierPresets = (data?.presets ?? []).filter((p) => p.tier === profile.tier);

  const handleCsv = () => {
    if (!isPro) {
      onRequirePro('Screener CSV Export', 'Download clean CSV spreadsheets of your filtered techno-fundamental screener results for offline Excel or Python analysis.');
      return;
    }
    const params = new URLSearchParams({ tier: profile.tier, format: 'csv', sort: String(sort), dir });
    if (query.trim()) params.set('query', query.trim());
    if (activePreset) params.set('preset', activePreset);
    window.location.href = `/api/et/screener?${params}`;
    onToast('Downloading screener CSV...');
  };

  const handleJson = () => {
    if (!isPro) {
      onRequirePro('Godmode JSON / Webhook Export', 'Export structured JSON payloads for custom trading scripts or webhooks.');
      return;
    }
    const blob = new Blob([JSON.stringify(data?.rows ?? [], null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `et-markets-os-${profile.tier.toLowerCase()}.json`;
    a.click();
    onToast('Exported JSON payload.');
  };

  const renderCell = (s: Stock, col: keyof Stock) => {
    switch (col) {
      case 'name':
        return (
          <div>
            <div className="font-bold">{s.symbol}</div>
            <div className="text-[11px]" style={{ color: 'var(--muted)' }}>{s.name}</div>
          </div>
        );
      case 'symbol':
        return <span className="font-bold">{s.symbol}</span>;
      case 'price':
        return <span className="num font-semibold">{inr(s.price)}</span>;
      case 'changePct':
        return <Delta value={s.changePct} />;
      case 'return5y':
      case 'roce':
      case 'promoter':
        return <span className="num">{Number(s[col]).toFixed(1)}%</span>;
      case 'proximity52':
        return <span className="num">-{s.proximity52}%</span>;
      case 'volumeShock':
        return <span className="num">{s.volumeShock}x</span>;
      case 'risk':
        return (
          <span
            className="rounded px-1.5 py-0.5 text-[11px] font-semibold"
            style={{
              background: s.risk === 'Low' ? 'var(--up-bg)' : s.risk === 'High' ? 'var(--down-bg)' : 'var(--warn-bg)',
              color: s.risk === 'Low' ? 'var(--up)' : s.risk === 'High' ? 'var(--down)' : 'var(--warn)',
            }}
          >
            {s.risk}
          </span>
        );
      case 'aiScore':
        return <span className="num font-bold" style={{ color: s.aiScore >= 70 ? 'var(--up)' : 'var(--ink)' }}>{s.aiScore}</span>;
      default:
        return <span className="num">{String(s[col])}</span>;
    }
  };

  return (
    <div className="space-y-4">
      {/* NL Query + Presets Bar */}
      <div className="card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>
              AI Techno-Fundamental Screener ({profile.tier})
            </div>
            <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
              {profile.tier === 'Beginner'
                ? 'Pick a safe starter list or type plain English like "low debt and 5y return > 15". High-risk stocks are hidden.'
                : profile.tier === 'Godmode'
                ? 'Boolean / factor builder (supports AND, OR, ranges). Click any row for non-blocking ETStockIQ side-panel.'
                : 'Type natural-language rules like "PE < 25, high ROCE, within 10% of 52 week high" and click any row for ETStockIQ.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCsv}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold pill flex items-center gap-1.5 cursor-pointer"
            >
              <span>Export CSV</span>
              <LockBadge unlocked={isPro} />
            </button>
            {profile.tier === 'Godmode' && (
              <button type="button" onClick={handleJson} className="rounded-lg px-3 py-1.5 text-xs font-semibold pill flex items-center gap-1.5 cursor-pointer">
                <span>Export JSON</span>
                <LockBadge unlocked={isPro} />
              </button>
            )}
            <button
              type="button"
              onClick={async () => {
                const q = query.trim() || tierPresets[0]?.query || 'pe < 25, high roce';
                await onSaveScreenerAlert(`Screen: ${q.slice(0, 32)}`, q);
              }}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
              style={{ background: 'var(--accent)' }}
            >
              Save as Screener Alert
            </button>
          </div>
        </div>

        <form
          className="flex flex-col sm:flex-row gap-2"
          onSubmit={(e) => { e.preventDefault(); setActivePreset(null); run(query, null); }}
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              profile.tier === 'Godmode'
                ? 'e.g. momentum score > 60 and beta < 1.1 or dividend yield > 4'
                : 'e.g. PE < 25, high ROCE, low debt, within 10% of 52 week high'
            }
            className="flex-1 rounded-lg px-3 py-2 text-xs border"
            style={{ background: 'var(--surface-2)', borderColor: 'var(--rule)' }}
          />
          <button type="submit" className="rounded-lg px-4 py-2 text-xs font-semibold text-white cursor-pointer" style={{ background: 'var(--accent)' }}>
            Run Screen
          </button>
          {query && (
            <button type="button" onClick={() => { setQuery(''); setActivePreset(null); run('', null); }} className="rounded-lg px-3 py-2 text-xs font-semibold pill cursor-pointer">
              Clear
            </button>
          )}
        </form>

        {/* Tier Presets */}
        <div className="flex flex-wrap gap-1.5">
          {tierPresets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => { setActivePreset(p.id); setQuery(p.query); run(p.query, p.id); }}
              className="rounded-lg px-3 py-1.5 text-xs border text-left cursor-pointer"
              style={{
                borderColor: activePreset === p.id ? 'var(--accent)' : 'var(--rule)',
                background: activePreset === p.id ? 'var(--accent-soft)' : 'var(--surface-2)',
              }}
            >
              <span className="font-semibold">{p.name}</span>
              <span className="ml-1.5 text-[11px]" style={{ color: 'var(--muted)' }}>{p.blurb}</span>
            </button>
          ))}
        </div>

        {/* Parsed Rules + Backtest Preview */}
        {data && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1 border-t" style={{ borderColor: 'var(--rule)' }}>
            <div className="flex flex-wrap items-center gap-1.5">
              <span style={{ color: 'var(--muted)' }}>Showing <strong className="num" style={{ color: 'var(--ink)' }}>{data.rows.length}</strong> of {data.total} stocks</span>
              {data.rules.map((r, i) => (
                <span key={i} className="rounded px-2 py-0.5 text-[11px] font-semibold" style={{ background: 'var(--up-bg)', color: 'var(--up)' }}>
                  {r.label}
                </span>
              ))}
              {data.unparsed.map((u, i) => (
                <span key={i} className="rounded px-2 py-0.5 text-[11px]" style={{ background: 'var(--warn-bg)', color: 'var(--warn)' }}>
                  Ignored: {u}
                </span>
              ))}
            </div>
            {(profile.tier === 'Pro' || profile.tier === 'Godmode') && data.backtest && (
              <div className="num text-[11px] flex flex-wrap gap-3" style={{ color: 'var(--muted)' }}>
                <span>Backtest 5Y CAGR: <strong style={{ color: 'var(--up)' }}>{data.backtest.basket5y}%</strong> vs {data.backtest.universe5y}% Nifty avg</span>
                <span>Hit Rate: <strong style={{ color: 'var(--ink)' }}>{data.backtest.hitRate}%</strong></span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Results Table */}
      <div className="card overflow-x-auto">
        {loading && !data ? (
          <div className="p-6 text-xs" style={{ color: 'var(--muted)' }}>Running live screener...</div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b text-[11px] uppercase tracking-wide" style={{ borderColor: 'var(--rule)', color: 'var(--muted)', background: 'var(--surface-2)' }}>
                {(data?.columns ?? []).map((col) => (
                  <th key={String(col)} className="px-3 py-2.5 font-semibold whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        const nextDir = sort === col && dir === 'desc' ? 'asc' : 'desc';
                        setSort(col);
                        setDir(nextDir);
                        run(query, activePreset, col, nextDir);
                      }}
                      className="inline-flex items-center gap-1 cursor-pointer hover:underline"
                    >
                      <GlossaryChip term={COL_LABEL[col] ?? String(col)} showTooltip={showGlossary} />
                      {sort === col ? (dir === 'desc' ? ' v' : ' ^') : ''}
                    </button>
                  </th>
                ))}
                <th className="px-3 py-2.5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {(data?.rows ?? []).map((s) => (
                <tr
                  key={s.symbol}
                  onClick={() => onSelectSymbol(s.symbol)}
                  className="border-b last:border-0 text-xs hover:opacity-95 cursor-pointer transition"
                  style={{ borderColor: 'var(--rule)' }}
                >
                  {(data?.columns ?? []).map((col, idx) => (
                    <td
                      key={String(col)}
                      className={`px-3 py-2.5 whitespace-nowrap ${idx === 0 ? 'sticky left-0 z-10' : ''}`}
                      style={idx === 0 ? { background: 'var(--surface)' } : undefined}
                    >
                      {idx === 0 ? (
                        <button type="button" onClick={(e) => { e.stopPropagation(); onSelectSymbol(s.symbol); }} className="text-left hover:underline cursor-pointer">
                          {renderCell(s, col)}
                        </button>
                      ) : renderCell(s, col)}
                    </td>
                  ))}
                  <td className="px-3 py-2.5 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                    {profile.tier === 'Beginner' ? (
                      <button
                        type="button"
                        onClick={() => onPaperBuy(s.symbol)}
                        className="rounded px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                        style={{ background: 'var(--up)' }}
                      >
                        + Paper Portfolio
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectSymbol(s.symbol)}
                        className="rounded px-2.5 py-1 text-[11px] font-semibold pill cursor-pointer"
                      >
                        ETStockIQ
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {data && data.rows.length === 0 && (
                <tr>
                  <td colSpan={(data.columns.length || 4) + 1} className="p-6 text-center text-xs" style={{ color: 'var(--muted)' }}>
                    No stocks matched all filters. Try loosening one constraint or clearing the query.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
