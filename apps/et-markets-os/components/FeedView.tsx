'use client';

import React, { useEffect, useState } from 'react';
import { MULTI_ASSET_HUBS } from '@/lib/content';
import { ASSETS, type Asset, type FeedItem, type MarketMood, type Profile } from '@/lib/types';
import { Delta, LockBadge } from './ui';

export function FeedView({
  profile,
  mood,
  onSelectSymbol,
  onSaveProfile,
  onRequirePro,
  onGoTab,
}: {
  profile: Profile;
  mood: MarketMood | null;
  onSelectSymbol: (sym: string) => void;
  onSaveProfile: (patch: Partial<Profile>) => Promise<void>;
  onRequirePro: (feature: string, benefit: string) => void;
  onGoTab: (tab: string) => void;
}) {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [sourceNote, setSourceNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeAsset, setActiveAsset] = useState<Asset | 'All'>('All');
  const [expandedExplain, setExpandedExplain] = useState<Record<string, boolean>>({});
  const [ritual, setRitual] = useState<'pre' | 'post'>('pre');

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const assetParam = activeAsset === 'All' ? profile.assets.join(',') : activeAsset;
    const url = `/api/et/feed?tier=${encodeURIComponent(profile.tier)}&mode=${encodeURIComponent(profile.mode)}&assets=${encodeURIComponent(assetParam)}`;
    fetch(url)
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        setItems(d.items ?? []);
        setSourceNote(d.source?.note ?? '');
      })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [profile.tier, profile.mode, profile.assets, activeAsset]);

  const isPro = profile.plan === 'Pro';
  const isBeginner = profile.tier === 'Beginner';
  const isGodmode = profile.tier === 'Godmode';

  return (
    <div className="space-y-4">
      {/* Daily Rituals: Pre-Market Brief (8:45 AM) & Post-Market Wrap (4:00 PM) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <div className="card p-4 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>Daily Market Ritual</span>
              <span className="text-[11px] px-2 py-0.5 rounded pill">{profile.tier} / {profile.mode}</span>
            </div>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setRitual('pre')}
                className="rounded px-2.5 py-1 text-xs font-semibold cursor-pointer"
                style={{ background: ritual === 'pre' ? 'var(--accent)' : 'var(--surface-2)', color: ritual === 'pre' ? '#fff' : 'var(--ink)' }}
              >
                Pre-Market Brief (8:45 AM)
              </button>
              <button
                type="button"
                onClick={() => setRitual('post')}
                className="rounded px-2.5 py-1 text-xs font-semibold cursor-pointer"
                style={{ background: ritual === 'post' ? 'var(--accent)' : 'var(--surface-2)', color: ritual === 'post' ? '#fff' : 'var(--ink)' }}
              >
                Post-Market Wrap (4:00 PM)
              </button>
            </div>
          </div>

          <div className="mt-3 text-xs space-y-1.5 leading-relaxed">
            {ritual === 'pre' ? (
              <>
                <div className="font-semibold">
                  {isBeginner
                    ? 'Good morning. Here are the 3 calm things to know before markets open:'
                    : `8:45 AM Pre-Market Setup (${mood?.session.istTime ?? 'IST'}): Market Mood ${mood?.mood.score ?? 52}/100 (${mood?.mood.label ?? 'Neutral'})`}
                </div>
                <ul className="list-disc pl-4 space-y-1" style={{ color: 'var(--muted)' }}>
                  <li>
                    Watchlist check: <strong style={{ color: 'var(--ink)' }}>{profile.watchlist.join(', ')}</strong>. Click any ticker below to open the non-blocking ETStockIQ side-panel.
                  </li>
                  <li>
                    Macro pulse: Gold Rs 1,32,450 (+0.52%), Crude Rs 5,612 (-1.04%), USD/INR 89.62, US 10Y 4.18%.
                  </li>
                  <li>
                    {isBeginner
                      ? 'Reminder: ignore intraday noise if you invest via monthly SIPs.'
                      : 'Top focus: check earnings calendar and active screener-entry alerts before 9:15 AM.'}
                  </li>
                </ul>
              </>
            ) : (
              <>
                <div className="font-semibold">
                  4:00 PM Post-Market Wrap: Breadth {mood?.breadth.advances ?? 0} Advances vs {mood?.breadth.declines ?? 0} Declines
                </div>
                <ul className="list-disc pl-4 space-y-1" style={{ color: 'var(--muted)' }}>
                  <li>
                    Leading sector: <strong style={{ color: 'var(--up)' }}>{mood?.sectors[0]?.sector ?? 'Banks'}</strong> ({mood?.sectors[0]?.changePct ?? 0}%).
                    Lagging: <strong style={{ color: 'var(--down)' }}>{mood?.sectors[mood.sectors.length - 1]?.sector ?? 'IT'}</strong>.
                  </li>
                  <li>
                    Institutional tape (prov.): FII -Rs 945 Cr, DII +Rs 1,630 Cr. Net domestic support intact.
                  </li>
                  <li>
                    Your action: review 1 lesson or 1 watchlist stock to extend your Discipline Streak ({profile.learning.streak} days).
                  </li>
                </ul>
              </>
            )}
          </div>
        </div>

        {/* Watchlist + Discipline Streak Card */}
        <div className="card p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>Watchlist Quick-Jump</span>
              <span className="text-xs font-bold" style={{ color: 'var(--up)' }}>{profile.learning.streak}d Discipline Streak</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {profile.watchlist.map((sym) => {
                const st = mood?.quotes?.[sym] ?? mood?.movers.gainers.concat(mood.movers.losers).find((x) => x.symbol === sym);
                return (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => onSelectSymbol(sym)}
                    className="rounded-lg px-2.5 py-1 text-xs font-semibold pill hover:opacity-80 cursor-pointer flex items-center gap-1.5"
                  >
                    <span>{sym}</span>
                    {st && <Delta value={st.changePct} />}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="text-[11px] pt-2 border-t flex items-center justify-between" style={{ borderColor: 'var(--rule)', color: 'var(--muted)' }}>
            <span>Rewards learning & SIP discipline, never over-trading.</span>
            <button type="button" onClick={() => onGoTab('academy')} className="font-semibold underline cursor-pointer" style={{ color: 'var(--accent)' }}>
              Academy
            </button>
          </div>
        </div>
      </div>

      {/* Multi-Asset Filter Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setActiveAsset('All')}
            className="rounded-full px-3 py-1 text-xs font-semibold border cursor-pointer"
            style={{
              borderColor: activeAsset === 'All' ? 'var(--accent)' : 'var(--rule)',
              background: activeAsset === 'All' ? 'var(--accent)' : 'var(--surface)',
              color: activeAsset === 'All' ? '#fff' : 'var(--ink)',
            }}
          >
            My Assets ({profile.assets.length})
          </button>
          {ASSETS.map((a) => {
            const lockedBeginner = isBeginner && a === 'F&O';
            return (
              <button
                key={a}
                type="button"
                disabled={lockedBeginner}
                onClick={() => setActiveAsset(a)}
                className="rounded-full px-3 py-1 text-xs font-medium border cursor-pointer disabled:opacity-40"
                style={{
                  borderColor: activeAsset === a ? 'var(--accent)' : 'var(--rule)',
                  background: activeAsset === a ? 'var(--accent-soft)' : 'var(--surface)',
                }}
                title={lockedBeginner ? 'F&O is hidden in Beginner tier to protect new investors.' : `Filter ${a}`}
              >
                {a}{lockedBeginner ? ' (Guardrail)' : ''}
              </button>
            );
          })}
        </div>
        <span className="text-[11px]" style={{ color: 'var(--muted)' }}>{sourceNote}</span>
      </div>

      {isBeginner && (
        <div className="rounded-lg px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2" style={{ background: 'var(--up-bg)', color: 'var(--up)' }}>
          <span><strong>Beginner Guardrail Active:</strong> F&O noise is hidden and financial jargon is rewritten into plain English.</span>
          <button type="button" onClick={() => onSaveProfile({ tier: 'Amateur' })} className="underline font-semibold cursor-pointer">
            Switch to Amateur
          </button>
        </div>
      )}

      {/* Main Feed + Multi-Asset Hub Sidebar */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 space-y-2.5">
          {loading ? (
            <div className="card p-6 text-xs" style={{ color: 'var(--muted)' }}>Loading live Economic Times multi-asset feed...</div>
          ) : items.length === 0 ? (
            <div className="card p-6 text-xs" style={{ color: 'var(--muted)' }}>
              No stories matched this asset filter. Select &quot;My Assets&quot; or switch tiers.
            </div>
          ) : (
            items.map((item) => {
              const showEx = expandedExplain[item.id];
              return (
                <article key={item.id} className={`card ${isGodmode ? 'p-2.5' : isBeginner ? 'p-5' : 'p-4'} space-y-2`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded px-1.5 py-0.5 font-semibold pill">{item.asset}</span>
                      <span
                        className="rounded px-1.5 py-0.5 font-semibold"
                        style={{
                          background: item.impact === 'High' ? 'var(--accent-soft)' : 'var(--surface-2)',
                          color: item.impact === 'High' ? 'var(--accent)' : 'var(--muted)',
                        }}
                      >
                        {item.impact} Impact
                      </span>
                      <span className="rounded px-1.5 py-0.5 font-semibold" style={{ background: 'var(--surface-2)', color: 'var(--muted)' }}>
                        {item.framing.tag}
                      </span>
                      {item.proOnly && <LockBadge unlocked={isPro} />}
                    </div>
                    <span className="num" style={{ color: 'var(--muted)' }}>{item.section}</span>
                  </div>

                  <h3 className={`font-bold leading-snug ${isGodmode ? 'text-xs' : isBeginner ? 'text-base' : 'text-sm'}`}>
                    {item.proOnly && !isPro ? (
                      <button
                        type="button"
                        className="text-left hover:underline cursor-pointer"
                        onClick={() => onRequirePro('ET Prime Deep-Dive Story', 'Read all ET Prime investigative stories alongside ETStockIQ and Stock Reports Plus under one Unified Pro plan.')}
                      >
                        {item.title}
                      </button>
                    ) : (
                      <a href={item.link} target="_blank" rel="noreferrer" className="hover:underline">
                        {item.title}
                      </a>
                    )}
                  </h3>

                  <div className="rounded-lg p-2.5 text-xs space-y-1" style={{ background: 'var(--surface-2)' }}>
                    <div className="font-semibold text-[11px] uppercase tracking-wide" style={{ color: 'var(--accent)' }}>
                      {item.framing.heading}
                    </div>
                    <ul className="list-disc pl-4 space-y-1">
                      {item.framing.bullets.map((b, idx) => <li key={idx}>{b}</li>)}
                    </ul>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.symbols.map((sym) => (
                        <button
                          key={sym}
                          type="button"
                          onClick={() => onSelectSymbol(sym)}
                          className="rounded px-2 py-0.5 text-xs font-bold pill hover:opacity-80 cursor-pointer"
                          style={{ color: 'var(--accent)' }}
                        >
                          {sym} (ETStockIQ)
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpandedExplain((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                      className="text-xs font-semibold underline cursor-pointer"
                      style={{ color: 'var(--muted)' }}
                    >
                      {showEx ? 'Hide explanation' : `Explain at my level (${profile.tier})`}
                    </button>
                  </div>

                  {showEx && (
                    <div className="rounded-lg p-2.5 text-xs" style={{ background: 'var(--accent-soft)' }}>
                      <strong>{profile.tier} Lens ({profile.mode}):</strong>{' '}
                      {isBeginner
                        ? 'Focus on whether this changes a 5-year business story. If not, treat it as background knowledge and stick to your virtual SIP.'
                        : profile.tier === 'Amateur'
                        ? 'Check how this affects earnings growth and sector PE multiples before making any portfolio change.'
                        : profile.tier === 'Pro'
                        ? 'Cross-check management concall commentary, volume shock, and set a price-cross or news agent if this is a fresh catalyst.'
                        : 'Monitor FII/DII flow delta, India VIX response, and sector correlation drift before sizing.'}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>

        {/* Multi-Asset Hubs & ET Editorial Rail */}
        <div className="space-y-3">
          <div className="card p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>IPO & GMP Hub</h4>
              <span className="text-[11px]" style={{ color: 'var(--muted)' }}>Fundamentals + GMP</span>
            </div>
            {MULTI_ASSET_HUBS.ipos.map((ipo) => (
              <div key={ipo.name} className="rounded-lg p-2.5 text-xs space-y-1" style={{ background: 'var(--surface-2)' }}>
                <div className="flex items-center justify-between font-bold">
                  <span>{ipo.name}</span>
                  <span className="num" style={{ color: 'var(--up)' }}>GMP {ipo.gmp}</span>
                </div>
                <div className="flex justify-between text-[11px]" style={{ color: 'var(--muted)' }}>
                  <span>Band: {ipo.priceBand}</span>
                  <span>Sub: {ipo.subscription}</span>
                  <span className="font-semibold" style={{ color: 'var(--ink)' }}>{ipo.verdict}</span>
                </div>
                <div className="text-[11px]" style={{ color: 'var(--muted)' }}>{ipo.note}</div>
              </div>
            ))}
          </div>

          <div className="card p-4 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>Big Bull Portfolios</h4>
            {MULTI_ASSET_HUBS.bigBulls.map((b) => (
              <div key={b.investor} className="flex items-center justify-between text-xs py-1 border-b last:border-0" style={{ borderColor: 'var(--rule)' }}>
                <div>
                  <div className="font-semibold">{b.investor}</div>
                  <div className="text-[11px]" style={{ color: 'var(--muted)' }}>{b.stake} | {b.move}</div>
                </div>
                <button type="button" onClick={() => onSelectSymbol(b.topPick)} className="rounded px-2 py-0.5 text-xs font-bold pill cursor-pointer">
                  {b.topPick}
                </button>
              </div>
            ))}
          </div>

          <div className="card p-4 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>Earnings Calendar</h4>
            {MULTI_ASSET_HUBS.earningsCalendar.map((e) => (
              <div key={e.symbol} className="flex items-center justify-between text-xs py-1 border-b last:border-0" style={{ borderColor: 'var(--rule)' }}>
                <div>
                  <span className="num font-bold mr-2">{e.date}</span>
                  <button type="button" onClick={() => onSelectSymbol(e.symbol)} className="font-bold underline cursor-pointer">{e.symbol}</button>
                  <div className="text-[11px]" style={{ color: 'var(--muted)' }}>{e.estimate}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="card p-4 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>ET Prime & ET Wealth</h4>
            {MULTI_ASSET_HUBS.etWealthPicks.map((p) => (
              <div key={p.title} className="text-xs py-1.5 border-b last:border-0 space-y-1" style={{ borderColor: 'var(--rule)' }}>
                <div className="flex items-center gap-1.5">
                  <span className="rounded px-1.5 py-0.5 text-[10px] font-bold pill">{p.tag}</span>
                  {p.proOnly && <LockBadge unlocked={isPro} />}
                </div>
                <div className="font-medium">{p.title}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
