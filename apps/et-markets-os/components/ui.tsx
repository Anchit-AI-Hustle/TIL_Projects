'use client';

import React, { useState } from 'react';
import { GLOSSARY_TERMS, MODULE_BLUEPRINT } from '@/lib/content';
import { ASSETS, MODES, TIERS, type Asset, type Mode, type Profile, type Tier } from '@/lib/types';

export const inr = (n: number, dp = 2) =>
  `Rs ${n.toLocaleString('en-IN', { minimumFractionDigits: dp, maximumFractionDigits: dp })}`;

export const pct = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`;

export function Delta({ value, suffix = '%' }: { value: number; suffix?: string }) {
  const up = value >= 0;
  return (
    <span
      className="num inline-flex items-center rounded px-1.5 py-0.5 text-xs font-semibold"
      style={{
        color: up ? 'var(--up)' : 'var(--down)',
        background: up ? 'var(--up-bg)' : 'var(--down-bg)',
      }}
    >
      {value >= 0 ? '+' : ''}
      {value.toFixed(2)}
      {suffix}
    </span>
  );
}

export function GlossaryChip({ term, showTooltip }: { term: keyof typeof GLOSSARY_TERMS | string; showTooltip: boolean }) {
  const [open, setOpen] = useState(false);
  const def = GLOSSARY_TERMS[term];
  if (!showTooltip || !def) return <span>{term}</span>;
  return (
    <span className="relative inline-block">
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        className="underline decoration-dotted underline-offset-2 cursor-help"
        title={def}
      >
        {term}
      </button>
      {open && (
        <span
          className="absolute z-40 left-0 top-full mt-1 w-56 rounded-lg p-2 text-xs font-normal shadow-lg text-left"
          style={{ background: 'var(--surface)', border: '1px solid var(--rule)', color: 'var(--ink)' }}
        >
          <strong className="block mb-0.5">{term}</strong>
          <span style={{ color: 'var(--muted)' }}>{def}</span>
        </span>
      )}
    </span>
  );
}

export function LockBadge({ unlocked }: { unlocked: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
      style={{
        background: unlocked ? 'var(--up-bg)' : 'var(--warn-bg)',
        color: unlocked ? 'var(--up)' : 'var(--warn)',
      }}
    >
      {unlocked ? 'Pro Unlocked' : 'Pro'}
    </span>
  );
}

export function Metric({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: 'up' | 'down' | 'neutral' }) {
  const color = accent === 'up' ? 'var(--up)' : accent === 'down' ? 'var(--down)' : 'var(--ink)';
  return (
    <div className="card p-3">
      <div className="text-[11px] font-medium uppercase tracking-wide" style={{ color: 'var(--muted)' }}>{label}</div>
      <div className="num mt-1 text-lg font-bold" style={{ color }}>{value}</div>
      {sub && <div className="mt-0.5 text-xs" style={{ color: 'var(--muted)' }}>{sub}</div>}
    </div>
  );
}

/** Realistic simulation of current ET Markets friction when Zero-Ad Research Mode is toggled OFF. */
export function FrictionOverlay({ onEnableResearch }: { onEnableResearch: () => void }) {
  return (
    <div className="space-y-2 mb-4">
      <div className="rounded-lg border-2 border-amber-500 bg-amber-50 p-3 text-amber-950 flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs">
          <span className="font-bold uppercase bg-amber-500 text-white px-1.5 py-0.5 rounded mr-2">Sponsored Ad</span>
          <strong>Zero Brokerage F&O Scalping!</strong> Trade Nifty Weekly Options with 5x margin today.
        </div>
        <button
          type="button"
          onClick={onEnableResearch}
          className="rounded bg-amber-900 text-white px-2.5 py-1 text-xs font-semibold hover:opacity-90"
        >
          Turn ON Research Mode (Remove Ads)
        </button>
      </div>
      <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-900 flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong>Auto-Play Video Widget (Muted):</strong> &quot;Sensex slips 42 points in early trade, 3 stocks in focus...&quot; + ET Prime Pop-Up Banner
        </span>
        <span className="text-[11px] font-semibold">Research Mode is OFF (Legacy ET Friction Demo)</span>
      </div>
    </div>
  );
}

/** Contextual Value-First Paywall Modal: shows exact output unlocked + 1-click 14-day simulated trial. */
export function PaywallModal({
  feature,
  benefit,
  onClose,
  onStartTrial,
}: {
  feature: string;
  benefit: string;
  onClose: () => void;
  onStartTrial: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div
        className="card w-full max-w-lg p-6 shadow-2xl"
        style={{ background: 'var(--surface)', color: 'var(--ink)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-block rounded px-2 py-0.5 text-[11px] font-semibold uppercase" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
              Unified ET Markets Pro (Zero Double-Charging)
            </span>
            <h3 className="mt-2 text-xl font-bold">Unlock {feature}</h3>
          </div>
          <button type="button" onClick={onClose} className="text-sm px-2 py-1 rounded pill">Esc</button>
        </div>

        <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>{benefit}</p>

        <div className="mt-4 rounded-lg p-3 text-xs space-y-1.5" style={{ background: 'var(--surface-2)' }}>
          <div className="font-semibold">One transparent subscription includes everything:</div>
          <div>1. Zero-Ad Research Mode across web and app (no pop-ups, no auto-play videos).</div>
          <div>2. Full Stock Reports Plus (4,000+ PDFs) + ETStockIQ Management Watch.</div>
          <div>3. Unlimited Price-Cross, Screener-Entry, and Proactive WhatsApp/Push Agents.</div>
          <div>4. Full Portfolio Red-Flag X-Ray, CSV/JSON Exports, and Godmode Terminal.</div>
          <div className="pt-1 font-semibold" style={{ color: 'var(--up)' }}>Zero secondary upsells. Existing ET Prime members get this unified automatically.</div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs" style={{ color: 'var(--muted)' }}>
            <strong className="text-sm" style={{ color: 'var(--ink)' }}>Rs 299 / month</strong> after 14-day free trial (cancel anytime)
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="rounded-lg px-3 py-2 text-xs font-semibold pill">
              Stay Free
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => { setBusy(true); await onStartTrial(); setBusy(false); onClose(); }}
              className="rounded-lg px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              style={{ background: 'var(--accent)' }}
            >
              {busy ? 'Activating...' : 'Start 14-Day Free Trial (Simulated)'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** 30-Second Adaptive Onboarding Modal. */
export function OnboardingModal({
  profile,
  onSave,
  onClose,
}: {
  profile: Profile;
  onSave: (patch: Partial<Profile>) => Promise<void>;
  onClose: () => void;
}) {
  const [tier, setTier] = useState<Tier>(profile.tier);
  const [mode, setMode] = useState<Mode>(profile.mode);
  const [assets, setAssets] = useState<Asset[]>(profile.assets.length ? profile.assets : ['Equities', 'Mutual Funds', 'IPOs']);
  const [busy, setBusy] = useState(false);

  const toggleAsset = (a: Asset) =>
    setAssets((prev) => (prev.includes(a) ? (prev.length > 1 ? prev.filter((x) => x !== a) : prev) : [...prev, a]));

  const tierDesc: Record<Tier, string> = {
    Beginner: 'Plain English, glossary tooltips, F&O hidden, Paper Portfolio + SIP focus.',
    Amateur: 'Balanced cards + fundamental tables, PE/ROCE checks, 10-Second Story.',
    Pro: 'High-density Zero-Ad Research Mode, NL Screener, Management Watch, CSV export.',
    Godmode: 'Dark terminal, monospace numbers, keyboard shortcuts, factor scores & macro grid.',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="card w-full max-w-2xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto" style={{ background: 'var(--surface)' }}>
        <div className="flex items-start justify-between">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>
              30-Second Adaptive Setup
            </div>
            <h2 className="mt-1 text-xl font-bold">Configure ET Markets OS to Your Skill Level</h2>
            <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
              You can switch tiers anytime from the top bar. Every feed, screener, and learning track adapts instantly.
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded px-2 py-1 text-xs pill cursor-pointer">
            {profile.onboarded ? 'Close' : 'Skip'}
          </button>
        </div>

        <div className="mt-4">
          <div className="text-xs font-semibold uppercase mb-2" style={{ color: 'var(--muted)' }}>1. Experience Tier</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {TIERS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTier(t)}
                className="text-left rounded-lg p-3 border transition cursor-pointer"
                style={{
                  borderColor: tier === t ? 'var(--accent)' : 'var(--rule)',
                  background: tier === t ? 'var(--accent-soft)' : 'var(--surface-2)',
                }}
              >
                <div className="font-bold text-sm">{t}</div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>{tierDesc[t]}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4">
          <div className="text-xs font-semibold uppercase mb-2" style={{ color: 'var(--muted)' }}>2. Primary Style</div>
          <div className="flex gap-2">
            {MODES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className="flex-1 rounded-lg py-2 px-3 text-xs font-semibold border cursor-pointer"
                style={{
                  borderColor: mode === m ? 'var(--accent)' : 'var(--rule)',
                  background: mode === m ? 'var(--accent-soft)' : 'var(--surface-2)',
                }}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4">
          <div className="text-xs font-semibold uppercase mb-2" style={{ color: 'var(--muted)' }}>3. Asset Classes to Follow</div>
          <div className="flex flex-wrap gap-1.5">
            {ASSETS.map((a) => {
              const active = assets.includes(a);
              const disabled = tier === 'Beginner' && a === 'F&O';
              return (
                <button
                  key={a}
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleAsset(a)}
                  className="rounded-full px-3 py-1 text-xs font-medium border cursor-pointer disabled:opacity-40"
                  style={{
                    borderColor: active && !disabled ? 'var(--accent)' : 'var(--rule)',
                    background: active && !disabled ? 'var(--accent-soft)' : 'var(--surface-2)',
                  }}
                >
                  {a}{disabled ? ' (Hidden in Beginner)' : ''}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onSave({ onboarded: true, tier, mode, assets: tier === 'Beginner' ? assets.filter((a) => a !== 'F&O') : assets });
                onClose();
              } finally {
                setBusy(false);
              }
            }}
            className="rounded-lg px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
            style={{ background: 'var(--accent)' }}
          >
            {busy ? 'Applying...' : 'Launch My ET Markets OS'}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Architecture & Growth Map Drawer showing all 10 modules mapped to user job & business KPI. */
export function ArchitectureDrawer({ onJump, onClose }: { onJump: (tab: string) => void; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onClick={onClose}>
      <div className="w-full max-w-2xl h-full overflow-y-auto p-6 shadow-2xl" style={{ background: 'var(--surface)' }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: 'var(--rule)' }}>
          <div>
            <div className="text-xs font-semibold uppercase" style={{ color: 'var(--accent)' }}>Architecture & Growth Map</div>
            <h3 className="text-lg font-bold">10-Module Blueprint: User Purpose to Business KPI</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded px-2.5 py-1 text-xs pill">Close</button>
        </div>
        <div className="mt-4 space-y-2.5">
          {MODULE_BLUEPRINT.map((m) => (
            <div key={m.id} className="card p-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="text-sm font-bold">
                  <span className="num mr-1.5 text-xs px-1.5 py-0.5 rounded pill">{m.id}</span>
                  {m.name}
                </div>
                <div className="text-xs" style={{ color: 'var(--muted)' }}><strong>User Purpose:</strong> {m.userPurpose}</div>
                <div className="text-xs" style={{ color: 'var(--up)' }}><strong>Business KPI:</strong> {m.businessKpi}</div>
              </div>
              <button
                type="button"
                onClick={() => { onJump(m.tab); onClose(); }}
                className="shrink-0 rounded px-2.5 py-1 text-xs font-semibold pill hover:opacity-80 cursor-pointer"
              >
                Open
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Live API Bridge status modal. */
export function ApiBridgeModal({ health, onRefresh, onClose }: { health: Record<string, unknown> | null; onRefresh: () => void; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div className="card w-full max-w-lg p-5 shadow-2xl" style={{ background: 'var(--surface)' }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold">Live ET Markets API Bridge</h3>
          <button type="button" onClick={onClose} className="rounded px-2 py-1 text-xs pill">Close</button>
        </div>
        <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
          Proxies live NSE/BSE equity quotes from <code>json.bselivefeeds.indiatimes.com</code> and 9 live ET RSS feeds with 45-60s TTL caching and automatic fallback.
        </p>
        <pre className="mt-3 rounded-lg p-3 text-[11px] overflow-x-auto num" style={{ background: 'var(--surface-2)' }}>
          {JSON.stringify(health ?? { status: 'checking...' }, null, 2)}
        </pre>
        <div className="mt-3 flex justify-end gap-2">
          <button type="button" onClick={onRefresh} className="rounded px-3 py-1.5 text-xs font-semibold pill cursor-pointer">Re-probe Upstream</button>
        </div>
      </div>
    </div>
  );
}
