'use client';

import React, { useState } from 'react';
import { PLATFORM_AUDIT } from '@/lib/content';
import type { NotificationPrefs, Profile } from '@/lib/types';
import { LockBadge, Metric } from './ui';

export function HygieneView({
  profile,
  onSaveProfile,
}: {
  profile: Profile;
  onSaveProfile: (patch: Partial<Profile>) => Promise<void>;
}) {
  const n = profile.notifications;
  const noisyBlocked = (!n.marketOpenClose ? 4 : 0) + (!n.minorIndexMoves ? 12 : 0) + (!n.fnoPromos ? 6 : 0) + (n.quietHours ? 5 : 0);
  const noiseCutPct = Math.round((noisyBlocked / 27) * 100);

  const toggle = (key: keyof NotificationPrefs) =>
    onSaveProfile({ notifications: { ...n, [key]: !n[key] } });

  const items: { key: keyof NotificationPrefs; label: string; desc: string; kind: 'Noise' | 'Signal' }[] = [
    { key: 'minorIndexMoves', label: 'Minor Index Move Pings ("Sensex up 48 pts")', desc: 'Top Play Store & Reddit complaint. Turning OFF removes ~12 pings/day.', kind: 'Noise' },
    { key: 'fnoPromos', label: 'F&O Margin & Derivatives Promos', desc: 'Promotional nudges that drive churn among long-term investors.', kind: 'Noise' },
    { key: 'marketOpenClose', label: 'Generic Market Open / Close Blasts', desc: 'Replaced by your personalized 8:45 AM Brief & 4:00 PM Wrap.', kind: 'Noise' },
    { key: 'quietHours', label: 'Quiet Hours (9:00 PM - 7:30 AM IST)', desc: 'Holds non-critical pings overnight.', kind: 'Signal' },
    { key: 'watchlistMoves', label: 'Watchlist >3% Move Alerts', desc: 'High-signal moves only on stocks you actually follow.', kind: 'Signal' },
    { key: 'earningsAlerts', label: 'Holdings Earnings & Guidance Alerts', desc: 'Instant concall red-flag summaries for your portfolio.', kind: 'Signal' },
    { key: 'agentAlerts', label: 'Custom Price, Screener & News Agents', desc: 'Your user-created WhatsApp and Push rules.', kind: 'Signal' },
    { key: 'dailyBriefs', label: '8:45 AM Pre-Market & 4:00 PM Wrap', desc: 'Two calm daily rituals replacing dozens of scattered pings.', kind: 'Signal' },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Metric label="Daily Noise Cut Meter" value={`${noiseCutPct}%`} sub={`${noisyBlocked} noisy pings blocked / day`} accent="up" />
        <Metric label="Monthly Noise Blocked" value={`${noisyBlocked * 22}`} sub="Estimated across 22 trading days" />
        <div className="card p-3 flex flex-col justify-between">
          <div className="text-[11px] uppercase font-medium" style={{ color: 'var(--muted)' }}>Zero-Ad Research Mode</div>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-sm font-bold">{profile.researchMode ? 'ON (Zero Ads / Zero Pop-ups)' : 'OFF (Legacy ET Friction)'}</span>
            <button
              type="button"
              onClick={() => onSaveProfile({ researchMode: !profile.researchMode })}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
              style={{ background: profile.researchMode ? 'var(--up)' : 'var(--down)' }}
            >
              Toggle {profile.researchMode ? 'OFF' : 'ON'}
            </button>
          </div>
        </div>
      </div>

      <div className="card p-4 space-y-2.5">
        <div className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>
          Granular Notification Hygiene Controls
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {items.map((it) => (
            <label
              key={it.key}
              className="rounded-lg p-3 border flex items-start justify-between gap-3 text-xs cursor-pointer"
              style={{ borderColor: 'var(--rule)', background: 'var(--surface-2)' }}
            >
              <div>
                <div className="flex items-center gap-1.5 font-bold">
                  <span>{it.label}</span>
                  <span
                    className="rounded px-1.5 py-0.5 text-[10px]"
                    style={{
                      background: it.kind === 'Signal' ? 'var(--up-bg)' : 'var(--warn-bg)',
                      color: it.kind === 'Signal' ? 'var(--up)' : 'var(--warn)',
                    }}
                  >
                    {it.kind}
                  </span>
                </div>
                <div className="mt-0.5" style={{ color: 'var(--muted)' }}>{it.desc}</div>
              </div>
              <input type="checkbox" checked={n[it.key]} onChange={() => toggle(it.key)} className="mt-1 h-4 w-4" />
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PricingView({
  profile,
  onStartTrial,
  onSwitchFree,
}: {
  profile: Profile;
  onStartTrial: () => Promise<void>;
  onSwitchFree: () => Promise<void>;
}) {
  const isPro = profile.plan === 'Pro';
  const blocked = ((!profile.notifications.marketOpenClose ? 4 : 0) + (!profile.notifications.minorIndexMoves ? 12 : 0) + (!profile.notifications.fnoPromos ? 6 : 0)) * 22;

  return (
    <div className="space-y-4">
      {/* Subscription Value Recap Card (Churn Prevention) */}
      {isPro && (
        <div className="card p-4 border-2" style={{ borderColor: 'var(--up)', background: 'var(--up-bg)' }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--up)' }}>
                Monthly Subscription Value Recap (Churn Prevention Engine)
              </div>
              <h3 className="text-base font-bold mt-0.5">Your Unified ET Markets Pro ROI This Month</h3>
            </div>
            <button type="button" onClick={onSwitchFree} className="rounded px-2.5 py-1 text-xs font-semibold pill cursor-pointer">
              Simulate Downgrade to Free
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3 text-xs num">
            <div className="rounded-lg p-2.5" style={{ background: 'var(--surface)' }}>
              <div style={{ color: 'var(--muted)' }}>Alerts Fired</div>
              <div className="text-lg font-bold">{Math.max(14, profile.stats.alertsFired)}</div>
            </div>
            <div className="rounded-lg p-2.5" style={{ background: 'var(--surface)' }}>
              <div style={{ color: 'var(--muted)' }}>Red Flags Caught</div>
              <div className="text-lg font-bold">{Math.max(3, profile.stats.redFlagsCaught)}</div>
            </div>
            <div className="rounded-lg p-2.5" style={{ background: 'var(--surface)' }}>
              <div style={{ color: 'var(--muted)' }}>Noisy Pings Blocked</div>
              <div className="text-lg font-bold">{Math.max(420, blocked)}</div>
            </div>
            <div className="rounded-lg p-2.5" style={{ background: 'var(--surface)' }}>
              <div style={{ color: 'var(--muted)' }}>Secondary Paywalls Hit</div>
              <div className="text-lg font-bold" style={{ color: 'var(--up)' }}>0</div>
            </div>
          </div>
        </div>
      )}

      {/* Single Transparent Tier Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold">Free</h3>
            <span className="num font-bold text-sm">Rs 0 / month</span>
          </div>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            Generous habit-building tier with clear lock badges before you ever click a Pro feature.
          </p>
          <ul className="text-xs space-y-1.5 list-disc pl-4">
            <li>30-Second Adaptive Onboarding + Beginner & Amateur tiers</li>
            <li>Personalized Multi-Asset News Feed across all 10 asset classes</li>
            <li>AI Screener with tier presets + inline ETStockIQ 10-Second Story</li>
            <li>Up to 3 active Price-Cross or News Agent alerts</li>
            <li>Full Learn-by-Doing Academy + Rs 10L Paper-Trading & Virtual SIP Sandbox</li>
            <li>Notification Hygiene controls + basic Portfolio X-Ray preview</li>
          </ul>
        </div>

        <div className="card p-5 space-y-3 border-2" style={{ borderColor: 'var(--accent)' }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-bold">ET Markets Pro (Unified Prime)</h3>
              <LockBadge unlocked={isPro} />
            </div>
            <span className="num font-bold text-sm" style={{ color: 'var(--accent)' }}>Rs 299 / month</span>
          </div>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            One single subscription. Eliminates the double-charging perception between ET Prime, Stock Reports Plus, and ET Markets.
          </p>
          <ul className="text-xs space-y-1.5 list-disc pl-4">
            <li>Zero-Ad Research Mode everywhere (no pop-ups, no auto-play video, no F&O promos)</li>
            <li>All 4,000+ Stock Reports Plus PDFs + ET Prime deep dives included</li>
            <li>Unlimited Price-Cross, Screener-Entry & Proactive WhatsApp/Push Agents</li>
            <li>Full Portfolio X-Ray Red-Flag Audit + CSV / JSON / Webhook Exports</li>
            <li>Godmode dark terminal, factor backtests & macro correlation grid</li>
            <li><strong>Zero secondary paywalls. Ever.</strong></li>
          </ul>
          <div className="pt-2">
            {isPro ? (
              <div className="rounded-lg p-2.5 text-xs font-semibold text-center" style={{ background: 'var(--up-bg)', color: 'var(--up)' }}>
                Active: 14-Day Free Trial (Unified Pro Unlocked)
              </div>
            ) : (
              <button
                type="button"
                onClick={onStartTrial}
                className="w-full rounded-lg py-2.5 text-xs font-semibold text-white cursor-pointer"
                style={{ background: 'var(--accent)' }}
              >
                Start 14-Day Free Trial (Simulated)
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AuditView({ onGoTab }: { onGoTab: (tab: string) => void }) {
  const pillars = ['All', ...new Set(PLATFORM_AUDIT.map((r) => r.pillar))];
  const [pillar, setPillar] = useState('All');
  const rows = pillar === 'All' ? PLATFORM_AUDIT : PLATFORM_AUDIT.filter((r) => r.pillar === pillar);

  const avg = (k: 'utility' | 'friction' | 'actionability') =>
    (rows.reduce((a, r) => a + r[k], 0) / Math.max(1, rows.length)).toFixed(1);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Metric label="Avg Utility Score" value={`${avg('utility')} / 10`} sub="ET already owns institutional-grade data" accent="up" />
        <Metric label="Avg Friction Score" value={`${avg('friction')} / 10`} sub="Paywall splits, ad clutter & missing alerts" accent="down" />
        <Metric label="Avg Actionability Score" value={`${avg('actionability')} / 10`} sub="Upgraded across all 10 ET Markets OS modules" />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {pillars.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setPillar(p)}
            className="rounded-full px-3 py-1 text-xs font-semibold border cursor-pointer"
            style={{
              borderColor: pillar === p ? 'var(--accent)' : 'var(--rule)',
              background: pillar === p ? 'var(--accent)' : 'var(--surface)',
              color: pillar === p ? '#fff' : 'var(--ink)',
            }}
          >
            {p}
          </button>
        ))}
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="border-b text-[11px] uppercase" style={{ borderColor: 'var(--rule)', color: 'var(--muted)', background: 'var(--surface-2)' }}>
              <th className="px-3 py-2.5">Pillar & Feature</th>
              <th className="px-3 py-2.5 text-center">Utility</th>
              <th className="px-3 py-2.5 text-center">Friction</th>
              <th className="px-3 py-2.5 text-center">Action</th>
              <th className="px-3 py-2.5">Current Gap (Before)</th>
              <th className="px-3 py-2.5">ET Markets OS Solution (After)</th>
              <th className="px-3 py-2.5 text-right">Live</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b last:border-0" style={{ borderColor: 'var(--rule)' }}>
                <td className="px-3 py-2.5">
                  <div className="font-bold">{r.feature}</div>
                  <div className="text-[11px]" style={{ color: 'var(--muted)' }}>{r.pillar}</div>
                </td>
                <td className="px-3 py-2.5 text-center num font-bold" style={{ color: 'var(--up)' }}>{r.utility}</td>
                <td className="px-3 py-2.5 text-center num font-bold" style={{ color: r.friction >= 7 ? 'var(--down)' : 'var(--warn)' }}>{r.friction}</td>
                <td className="px-3 py-2.5 text-center num font-bold">{r.actionability}</td>
                <td className="px-3 py-2.5 max-w-xs" style={{ color: 'var(--muted)' }}>{r.currentGap}</td>
                <td className="px-3 py-2.5 max-w-xs font-medium">{r.upgradedSolution}</td>
                <td className="px-3 py-2.5 text-right">
                  <button type="button" onClick={() => onGoTab(r.targetTab)} className="rounded px-2.5 py-1 text-[11px] font-semibold pill cursor-pointer">
                    Try
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
