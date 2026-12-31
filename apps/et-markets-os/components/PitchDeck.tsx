'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { MODULE_BLUEPRINT } from '@/lib/content';

export function PitchDeck({ embedded = false, onOpenApp }: { embedded?: boolean; onOpenApp?: (tab?: string) => void }) {
  const [slide, setSlide] = useState(0);

  // Slide 5: Live Before vs After Impact Calculator state
  const [mauLakhs, setMauLakhs] = useState(120); // 12M MAU = 120 Lakhs
  const [baseConv, setBaseConv] = useState(1.2); // 1.2% Free-to-Paid
  const [baseChurn, setBaseChurn] = useState(5.5); // 5.5% monthly paid churn
  const [arpu, setArpu] = useState(299); // Rs/month unified Pro
  const [convLift, setConvLift] = useState(22); // +22% relative lift
  const [churnCut, setChurnCut] = useState(25); // -25% relative reduction

  const mau = mauLakhs * 100_000;
  const beforePaid = Math.round(mau * (baseConv / 100));
  const afterConv = baseConv * (1 + convLift / 100);
  const afterChurn = baseChurn * (1 - churnCut / 100);
  const retentionMultiplier = (1 - afterChurn / 100) / Math.max(0.1, 1 - baseChurn / 100);
  const afterPaid = Math.round(mau * (afterConv / 100) * Math.pow(retentionMultiplier, 6));
  const beforeArrCr = (beforePaid * arpu * 12) / 1e7;
  const afterArrCr = (afterPaid * arpu * 12) / 1e7;
  const deltaArrCr = afterArrCr - beforeArrCr;

  const totalSlides = 6;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') setSlide((s) => Math.min(totalSlides - 1, s + 1));
      if (e.key === 'ArrowLeft') setSlide((s) => Math.max(0, s - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const jumpBtn = (label: string, tab = 'feed') =>
    onOpenApp ? (
      <button type="button" onClick={() => onOpenApp(tab)} className="rounded-lg px-3.5 py-2 text-xs font-semibold text-white cursor-pointer" style={{ background: 'var(--accent)' }}>
        {label}
      </button>
    ) : (
      <Link href={`/et-markets-os?tab=${tab}`} className="rounded-lg px-3.5 py-2 text-xs font-semibold text-white" style={{ background: 'var(--accent)' }}>
        {label}
      </Link>
    );

  const slides = [
    {
      kicker: 'Slide 1 of 6 | The Core Problem',
      title: 'Why ET Markets Leaks Active Users Despite Institutional-Grade Data',
      body: (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="card p-4 space-y-2">
            <div className="text-xs font-bold uppercase" style={{ color: 'var(--accent)' }}>The Paradox</div>
            <p className="leading-relaxed">
              ET Markets already owns 4,000+ Stock Reports Plus PDFs, unlimited free technicals, and ETStockIQ. Yet active retail investors read headlines on ET and switch to Screener.in, Trendlyne, or Tickertape to make decisions.
            </p>
          </div>
          <div className="card p-4 space-y-2">
            <div className="text-xs font-bold uppercase" style={{ color: 'var(--down)' }}>Three Root Causes</div>
            <ul className="list-disc pl-4 space-y-1.5 text-xs">
              <li><strong>Fragmented Paywalls:</strong> ET Prime subscribers hit secondary paywalls on Stock Reports Plus, triggering double-charging backlash.</li>
              <li><strong>Missing Last-Mile Triggers:</strong> No custom price-cross, screener-entry, or proactive WhatsApp/Push news agents.</li>
              <li><strong>Low Signal-to-Noise Ratio:</strong> Pop-ups, auto-play videos, F&O promos, and minor index alert spam erode trust.</li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      kicker: 'Slide 2 of 6 | The Solution',
      title: 'ET Markets OS: Adaptive Multi-Asset Research & Learning OS',
      body: (
        <div className="space-y-4 text-sm">
          <p style={{ color: 'var(--muted)' }}>
            Transform ET Markets from a static news-and-tables portal into a single adaptive OS powered by live ET APIs across all 10 asset classes (Equities, F&O, Mutual Funds, ETFs, IPOs, Bonds/NPS, Commodities, Forex, US Stocks, Crypto).
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {[
              ['Beginner', 'Light, calm cards. Plain-English news bullets, inline glossary tooltips, F&O hidden, Paper Portfolio + SIP focus.'],
              ['Amateur', 'Balanced cards + fundamental tables. PE/ROCE checks, 10-Second Story, and Mutual Fund overlap audit.'],
              ['Pro', 'Zero-Ad Research Mode. Natural-language screener, inline ETStockIQ side-panel, Management Watch, CSV export.'],
              ['Godmode', 'Dark terminal with monospace numbers, keyboard shortcuts (/, 1-6, Esc), factor backtests, and 8x8 macro correlation grid.'],
            ].map(([tier, desc]) => (
              <div key={tier} className="card p-3.5 space-y-1">
                <div className="font-bold text-sm" style={{ color: 'var(--accent)' }}>{tier}</div>
                <p style={{ color: 'var(--muted)' }}>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      kicker: 'Slide 3 of 6 | Module-to-Purpose Map',
      title: 'Every Module Owns One User Job and One Business KPI',
      body: (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
          {MODULE_BLUEPRINT.map((m) => (
            <div key={m.id} className="card p-3 flex items-start justify-between gap-2">
              <div>
                <div className="font-bold">
                  <span className="num mr-1.5 px-1.5 py-0.5 rounded pill">{m.id}</span>
                  {m.name}
                </div>
                <div className="mt-1" style={{ color: 'var(--up)' }}>{m.businessKpi}</div>
              </div>
              {onOpenApp && (
                <button type="button" onClick={() => onOpenApp(m.tab)} className="shrink-0 rounded px-2 py-1 pill text-[11px] font-semibold cursor-pointer">
                  Open
                </button>
              )}
            </div>
          ))}
        </div>
      ),
    },
    {
      kicker: 'Slide 4 of 6 | Closing the Funnel',
      title: 'The Beginner-to-Paid Growth Engine',
      body: (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="card p-4 space-y-2">
            <div className="font-bold text-sm">1. Capture Early Without Overwhelm</div>
            <p style={{ color: 'var(--muted)' }}>
              30-Second Onboarding hides F&O nudges for first-time investors and adds inline &quot;Explain at my level&quot; chips on live ET news and stocks.
            </p>
          </div>
          <div className="card p-4 space-y-2">
            <div className="font-bold text-sm">2. Build Confidence in the Sandbox</div>
            <p style={{ color: 'var(--muted)' }}>
              Rs 10L Paper-Trading and Virtual SIP Simulator uses live ET prices and real XIRR math. Discipline Streak rewards learning, never over-trading.
            </p>
          </div>
          <div className="card p-4 space-y-2">
            <div className="font-bold text-sm">3. Graduate Into Unified ET Markets Pro</div>
            <p style={{ color: 'var(--muted)' }}>
              As portfolios grow, users sync via Portfolio X-Ray and upgrade cleanly to one Unified Pro tier with zero secondary paywalls.
            </p>
          </div>
        </div>
      ),
    },
    {
      kicker: 'Slide 5 of 6 | Projected Business Impact',
      title: 'Interactive Before vs. After Impact Calculator',
      body: (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="card p-3"><div className="font-bold" style={{ color: 'var(--up)' }}>+25% to +35% D30 Retention</div><div style={{ color: 'var(--muted)' }}>Custom price/screener alerts, WhatsApp agents, and Portfolio X-Ray lock-in.</div></div>
            <div className="card p-3"><div className="font-bold" style={{ color: 'var(--up)' }}>+18% to +25% Paid Conversion</div><div style={{ color: 'var(--muted)' }}>Transparent lock badges, contextual 14-day trials, and Zero-Ad Research Mode.</div></div>
            <div className="card p-3"><div className="font-bold" style={{ color: 'var(--up)' }}>-20% to -30% Paid Churn</div><div style={{ color: 'var(--muted)' }}>Notification Hygiene controls and monthly Subscription Value Recap card.</div></div>
          </div>

          <div className="card p-4 space-y-3 text-xs">
            <div className="font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>Model Incremental ARR (Adjust Assumptions)</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 num">
              <label className="space-y-1">
                <span style={{ color: 'var(--muted)' }}>Baseline MAU (Lakhs): <strong>{mauLakhs}L ({(mauLakhs / 10).toFixed(1)}M)</strong></span>
                <input type="range" min={20} max={300} step={5} value={mauLakhs} onChange={(e) => setMauLakhs(+e.target.value)} className="w-full" />
              </label>
              <label className="space-y-1">
                <span style={{ color: 'var(--muted)' }}>Current Paid Conv %: <strong>{baseConv.toFixed(1)}%</strong></span>
                <input type="range" min={0.4} max={4} step={0.1} value={baseConv} onChange={(e) => setBaseConv(+e.target.value)} className="w-full" />
              </label>
              <label className="space-y-1">
                <span style={{ color: 'var(--muted)' }}>Monthly Churn %: <strong>{baseChurn.toFixed(1)}%</strong></span>
                <input type="range" min={2} max={12} step={0.5} value={baseChurn} onChange={(e) => setBaseChurn(+e.target.value)} className="w-full" />
              </label>
              <label className="space-y-1">
                <span style={{ color: 'var(--muted)' }}>Unified ARPU (Rs/mo): <strong>Rs {arpu}</strong></span>
                <input type="range" min={149} max={599} step={25} value={arpu} onChange={(e) => setArpu(+e.target.value)} className="w-full" />
              </label>
              <label className="space-y-1">
                <span style={{ color: 'var(--muted)' }}>Conversion Lift: <strong>+{convLift}%</strong></span>
                <input type="range" min={10} max={35} step={1} value={convLift} onChange={(e) => setConvLift(+e.target.value)} className="w-full" />
              </label>
              <label className="space-y-1">
                <span style={{ color: 'var(--muted)' }}>Churn Reduction: <strong>-{churnCut}%</strong></span>
                <input type="range" min={10} max={40} step={1} value={churnCut} onChange={(e) => setChurnCut(+e.target.value)} className="w-full" />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t num" style={{ borderColor: 'var(--rule)' }}>
              <div className="rounded-lg p-3" style={{ background: 'var(--surface-2)' }}>
                <div style={{ color: 'var(--muted)' }}>Before (Baseline ARR)</div>
                <div className="text-lg font-bold">Rs {beforeArrCr.toFixed(1)} Cr</div>
                <div className="text-[11px]" style={{ color: 'var(--muted)' }}>{beforePaid.toLocaleString('en-IN')} paid subs</div>
              </div>
              <div className="rounded-lg p-3" style={{ background: 'var(--surface-2)' }}>
                <div style={{ color: 'var(--muted)' }}>After ET Markets OS ARR</div>
                <div className="text-lg font-bold" style={{ color: 'var(--up)' }}>Rs {afterArrCr.toFixed(1)} Cr</div>
                <div className="text-[11px]" style={{ color: 'var(--muted)' }}>{afterPaid.toLocaleString('en-IN')} paid subs</div>
              </div>
              <div className="rounded-lg p-3" style={{ background: 'var(--up-bg)' }}>
                <div style={{ color: 'var(--up)' }}>Incremental ARR Lift</div>
                <div className="text-xl font-bold" style={{ color: 'var(--up)' }}>+Rs {deltaArrCr.toFixed(1)} Cr / yr</div>
                <div className="text-[11px]" style={{ color: 'var(--up)' }}>+{((deltaArrCr / Math.max(0.1, beforeArrCr)) * 100).toFixed(0)}% net revenue expansion</div>
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      kicker: 'Slide 6 of 6 | Phased Rollout & Live Prototype',
      title: '12-Month Delivery Plan & Working Full-Stack Proof',
      body: (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="card p-4 space-y-1.5">
              <div className="font-bold text-sm" style={{ color: 'var(--accent)' }}>Phase 1 (0 - 3 Months)</div>
              <p style={{ color: 'var(--muted)' }}>Ship Custom Price & Screener Alerts, Unified ET Markets Pro entitlements (zero double-charging), and Notification Hygiene controls.</p>
            </div>
            <div className="card p-4 space-y-1.5">
              <div className="font-bold text-sm" style={{ color: 'var(--accent)' }}>Phase 2 (3 - 6 Months)</div>
              <p style={{ color: 'var(--muted)' }}>Roll out Zero-Ad Research Mode, inline non-blocking ETStockIQ side-panel, and the 10-asset Personalized News & Data Feed.</p>
            </div>
            <div className="card p-4 space-y-1.5">
              <div className="font-bold text-sm" style={{ color: 'var(--accent)' }}>Phase 3 (6 - 12 Months)</div>
              <p style={{ color: 'var(--muted)' }}>Full 4-Tier Adaptive Engine (Beginner to Godmode), Learn-by-Doing Academy + Paper/SIP Sandbox, and Broker-Synced Portfolio X-Ray.</p>
            </div>
          </div>
          <div className="card p-4 flex flex-wrap items-center justify-between gap-3" style={{ background: 'var(--surface-2)' }}>
            <div>
              <div className="font-bold text-sm">Live Proof Running Today on Live ET APIs</div>
              <div style={{ color: 'var(--muted)' }}>Every module, API proxy, NL screener, WhatsApp alert simulator, XIRR sandbox, and X-Ray audit is live inside this prototype.</div>
            </div>
            <div className="flex flex-wrap gap-2">
              {jumpBtn('Open Live Prototype', 'feed')}
              {jumpBtn('Try NL Screener', 'screener')}
            </div>
          </div>
        </div>
      ),
    },
  ];

  const current = slides[slide]!;

  return (
    <div className={embedded ? 'space-y-4' : 'max-w-5xl mx-auto p-4 sm:p-8 space-y-4'}>
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>ET Leadership Pitch Deck</span>
          <span className="text-xs" style={{ color: 'var(--muted)' }}>Use Left / Right arrow keys</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => window.print()} className="rounded-lg px-3 py-1.5 text-xs font-semibold pill cursor-pointer">
            Print / Save as PDF
          </button>
          {jumpBtn('Jump to Live Prototype', 'feed')}
        </div>
      </div>

      {/* Slide Progress Dots */}
      <div className="no-print flex gap-1.5">
        {slides.map((s, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setSlide(i)}
            className="flex-1 h-2 rounded-full cursor-pointer transition"
            style={{ background: i === slide ? 'var(--accent)' : 'var(--rule)' }}
            title={s.title}
          />
        ))}
      </div>

      {/* Active Slide Card */}
      <section className="card p-6 sm:p-8 min-h-[420px] flex flex-col justify-between gap-6">
        <div className="space-y-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>{current.kicker}</div>
            <h2 className="mt-1 text-2xl font-bold tracking-tight">{current.title}</h2>
          </div>
          {current.body}
        </div>

        <div className="no-print flex items-center justify-between pt-4 border-t" style={{ borderColor: 'var(--rule)' }}>
          <button
            type="button"
            disabled={slide === 0}
            onClick={() => setSlide((s) => Math.max(0, s - 1))}
            className="rounded-lg px-3.5 py-2 text-xs font-semibold pill disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>
          <span className="num text-xs" style={{ color: 'var(--muted)' }}>{slide + 1} / {totalSlides}</span>
          <button
            type="button"
            disabled={slide === totalSlides - 1}
            onClick={() => setSlide((s) => Math.min(totalSlides - 1, s + 1))}
            className="rounded-lg px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-40 cursor-pointer"
            style={{ background: 'var(--accent)' }}
          >
            Next Slide
          </button>
        </div>
      </section>
    </div>
  );
}
