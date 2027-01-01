'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { MODES, TIERS, type AlertFire, type MarketMood, type Mode, type Profile, type Tier } from '@/lib/types';
import { UNIVERSE } from '@/lib/universe';
import { AcademySandboxView } from './AcademySandboxView';
import { AlertsView } from './AlertsView';
import { FeedView } from './FeedView';
import { AuditView, HygieneView, PricingView } from './HygienePricingAuditView';
import { PitchDeck } from './PitchDeck';
import { ScreenerView } from './ScreenerView';
import { StockIQPanel } from './StockIQPanel';
import { ApiBridgeModal, ArchitectureDrawer, FrictionOverlay, LockBadge, OnboardingModal, PaywallModal } from './ui';
import { MoodView, XrayView } from './XrayMoodView';

type Tab = 'feed' | 'screener' | 'alerts' | 'academy' | 'xray' | 'mood' | 'hygiene' | 'pricing' | 'audit' | 'pitch';

const NAV_ITEMS: { id: Tab; label: string; keyHint?: string }[] = [
  { id: 'feed', label: 'Feed', keyHint: '1' },
  { id: 'screener', label: 'Screener', keyHint: '2' },
  { id: 'alerts', label: 'Alerts & Agents', keyHint: '3' },
  { id: 'academy', label: 'Academy & Sandbox', keyHint: '4' },
  { id: 'xray', label: 'Portfolio X-Ray', keyHint: '5' },
  { id: 'mood', label: 'Market Intel', keyHint: '6' },
  { id: 'hygiene', label: 'Hygiene' },
  { id: 'pricing', label: 'Unified Pro' },
  { id: 'audit', label: 'Platform Audit' },
  { id: 'pitch', label: 'Exec Pitch' },
];

const FALLBACK_PROFILE: Profile = {
  onboarded: true,
  name: '',
  tier: 'Amateur',
  mode: 'Investor',
  assets: ['Equities', 'Mutual Funds', 'IPOs', 'Commodities'],
  plan: 'Free',
  trialEndsAt: null,
  researchMode: true,
  notifications: { marketOpenClose: false, minorIndexMoves: false, fnoPromos: false, watchlistMoves: true, earningsAlerts: true, agentAlerts: true, dailyBriefs: true, quietHours: true },
  watchlist: ['RELIANCE', 'TCS', 'HDFCBANK', 'INFY'],
  learning: { completed: [], streak: 0, lastActive: null, history: [] },
  stats: { alertsFired: 0, redFlagsCaught: 0, csvExports: 0, conceptsLearned: 0 },
  createdAt: new Date().toISOString(),
};

export function MarketsOS() {
  const sp = useSearchParams();
  const [profile, setProfile] = useState<Profile>(FALLBACK_PROFILE);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [tab, setTabState] = useState<Tab>('feed');
  const [xrayBroker, setXrayBrokerState] = useState<'zerodha' | 'groww' | 'cdsl'>('zerodha');
  const [mood, setMood] = useState<MarketMood | null>(null);
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showArch, setShowArch] = useState(false);
  const [showBridge, setShowBridge] = useState(false);
  const [health, setHealth] = useState<Record<string, unknown> | null>(null);
  const [paywall, setPaywall] = useState<{ feature: string; benefit: string } | null>(null);
  const [toast, setToast] = useState<{ title: string; body?: string; symbol?: string } | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const setTab = useCallback((next: Tab) => {
    setTabState(next);
    try { localStorage.setItem('et_markets_os_tab_v1', next); } catch {}
  }, []);

  const setXrayBroker = useCallback((b: 'zerodha' | 'groww' | 'cdsl') => {
    setXrayBrokerState(b);
    try { localStorage.setItem('et_markets_os_broker_v1', b); } catch {}
  }, []);

  const showToast = useCallback((title: string, body?: string, symbol?: string) => {
    setToast({ title, body, symbol });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5500);
    return () => clearTimeout(t);
  }, [toast]);

  // Read URL query params (?tab=..., ?symbol=...) or restored localStorage tab/broker
  useEffect(() => {
    const qTab = sp.get('tab') as Tab | null;
    if (qTab && NAV_ITEMS.some((n) => n.id === qTab)) {
      setTabState(qTab);
    } else {
      try {
        const savedTab = localStorage.getItem('et_markets_os_tab_v1') as Tab | null;
        if (savedTab && NAV_ITEMS.some((n) => n.id === savedTab)) setTabState(savedTab);
      } catch {}
    }
    try {
      const savedBroker = localStorage.getItem('et_markets_os_broker_v1') as 'zerodha' | 'groww' | 'cdsl' | null;
      if (savedBroker && ['zerodha', 'groww', 'cdsl'].includes(savedBroker)) setXrayBrokerState(savedBroker);
    } catch {}
    const qSym = sp.get('symbol');
    if (qSym) setSelectedSymbol(qSym.toUpperCase());
  }, [sp]);

  // Initial load: profile + market mood + health
  const loadHealth = useCallback(() => {
    fetch('/api/et/health')
      .then((r) => r.json())
      .then((d) => setHealth(d))
      .catch(() => setHealth({ ok: false }));
  }, []);

  useEffect(() => {
    let localProfile: Profile | null = null;
    try {
      const raw = localStorage.getItem('et_markets_os_profile_v1');
      if (raw) {
        localProfile = JSON.parse(raw) as Profile;
        setProfile(localProfile);
      }
    } catch {}

    fetch('/api/et/user/profile')
      .then((r) => r.json())
      .then((d) => {
        if (d.profile) {
          if (!d.profile.onboarded && localProfile?.onboarded) {
            // Re-sync local profile into cold serverless isolate
            setProfile(localProfile);
            fetch('/api/et/user/profile', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({
                onboarded: localProfile.onboarded,
                tier: localProfile.tier,
                mode: localProfile.mode,
                assets: localProfile.assets,
                plan: localProfile.plan,
                researchMode: localProfile.researchMode,
                watchlist: localProfile.watchlist,
                notifications: localProfile.notifications,
              }),
            }).catch(() => {});
          } else {
            setProfile(d.profile);
            try { localStorage.setItem('et_markets_os_profile_v1', JSON.stringify(d.profile)); } catch {}
            if (!d.profile.onboarded) setShowOnboarding(true);
          }
        }
      })
      .finally(() => setProfileLoaded(true));

    fetch('/api/et/market-mood')
      .then((r) => r.json())
      .then((d) => setMood(d))
      .catch(() => {});

    loadHealth();
  }, [loadHealth]);

  const saveProfile = useCallback(async (patch: Record<string, unknown>) => {
    const res = await fetch('/api/et/user/profile', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const d = await res.json();
    if (d.profile) {
      setProfile(d.profile);
      try { localStorage.setItem('et_markets_os_profile_v1', JSON.stringify(d.profile)); } catch {}
    }
  }, []);

  const handleTierSwitch = (nextTier: Tier) => {
    if (nextTier === 'Godmode' && profile.plan !== 'Pro') {
      setPaywall({
        feature: 'Godmode Dark Terminal',
        benefit: 'Unlock the ultra-dense dark terminal with monospace numbers, keyboard shortcuts (/, 1-6, Esc), factor backtests, and raw macro correlation grid.',
      });
      return;
    }
    saveProfile({ tier: nextTier });
    showToast(`Switched to ${nextTier} tier`, 'Feed, screener columns, guardrails, and learning tracks updated.');
  };

  const startTrial = async () => {
    await saveProfile({ startTrial: true });
    showToast('Unified ET Markets Pro Unlocked (14-Day Trial)', 'Zero ads, zero secondary paywalls, CSV exports, and Godmode enabled.');
  };

  const handlePaperBuy = async (sym: string) => {
    const res = await fetch('/api/et/sandbox/trade', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'trade', symbol: sym, side: 'BUY', qty: 5 }),
    });
    const d = await res.json();
    if (res.ok) showToast(`Added 5 ${sym} to Paper Portfolio`, `Executed at Rs ${d.trade?.price}. View in Academy & Sandbox.`, sym);
    else showToast(d.error || 'Paper buy failed');
  };

  const handleCreatePriceAlert = async (sym: string, targetPrice: number) => {
    const res = await fetch('/api/et/alerts', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: 'price', name: `${sym} below Rs ${targetPrice}`, symbol: sym, direction: 'below', price: targetPrice, channels: ['inapp', 'whatsapp'] }),
    });
    if (res.ok) showToast(`Price/WhatsApp Alert Created for ${sym}`, `Trigger set below Rs ${targetPrice}. Simulate it in Alerts & Agents.`, sym);
  };

  const handleSaveScreenerAlert = async (name: string, query: string) => {
    const res = await fetch('/api/et/alerts', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: 'screener', name, query, channels: ['inapp', 'push', 'whatsapp'] }),
    });
    if (res.ok) showToast('Screener-Entry Alert Saved', `Rule: ${query}`);
  };

  // Global keyboard shortcuts: / focus search, 1-6 switch modules, Esc close overlays
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedSymbol(null);
        setPaywall(null);
        setShowArch(false);
        setShowBridge(false);
        return;
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
      if (e.key === '/') {
        e.preventDefault();
        searchRef.current?.focus();
        return;
      }
      const idx = Number(e.key);
      if (idx >= 1 && idx <= 6) {
        const target = NAV_ITEMS[idx - 1];
        if (target) setTab(target.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const searchMatches = search.trim()
    ? UNIVERSE.filter((u) => u.symbol.includes(search.trim().toUpperCase()) || u.name.toLowerCase().includes(search.trim().toLowerCase())).slice(0, 6)
    : [];

  return (
    <div data-tier={profile.tier} className="min-h-screen transition-colors" style={{ background: 'var(--bg)', color: 'var(--ink)' }}>
      {/* Top Executive Header */}
      <header className="sticky top-0 z-30 border-b" style={{ background: 'var(--surface)', borderColor: 'var(--rule)' }}>
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          {/* Brand + Live Bridge Badge */}
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={() => setTab('feed')} className="text-left cursor-pointer">
              <div className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: 'var(--accent)' }} />
                <span className="font-bold text-base tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>ET Markets OS</span>
              </div>
            </button>
            <button
              type="button"
              onClick={() => { loadHealth(); setShowBridge(true); }}
              className="rounded-full px-2 py-0.5 text-[10px] font-semibold pill cursor-pointer"
              title="Inspect Live ET API Bridge status"
            >
              {health?.quoteLive ? 'Live ET API' : 'API Bridge'}
            </button>
            <button
              type="button"
              onClick={() => setShowArch(true)}
              className="hidden sm:inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold pill cursor-pointer"
            >
              Growth Map (10 Modules)
            </button>
          </div>

          {/* Global Stock Search (/) */}
          <div className="relative w-full sm:w-56 order-last sm:order-none">
            <input
              ref={searchRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search stock (press /)"
              className="w-full rounded-lg px-2.5 py-1.5 text-xs border"
              style={{ background: 'var(--surface-2)', borderColor: 'var(--rule)' }}
            />
            {searchMatches.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 z-40 card shadow-xl overflow-hidden">
                {searchMatches.map((u) => (
                  <button
                    key={u.symbol}
                    type="button"
                    onClick={() => { setSelectedSymbol(u.symbol); setSearch(''); }}
                    className="w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:opacity-80 border-b last:border-0 cursor-pointer"
                    style={{ borderColor: 'var(--rule)', background: 'var(--surface)' }}
                  >
                    <span><strong>{u.symbol}</strong> <span style={{ color: 'var(--muted)' }}>{u.name}</span></span>
                    <span className="text-[10px]" style={{ color: 'var(--muted)' }}>{u.sector}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Tier Switcher + Mode + Research Mode Toggle */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex rounded-lg p-0.5 border" style={{ background: 'var(--surface-2)', borderColor: 'var(--rule)' }}>
              {TIERS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => handleTierSwitch(t)}
                  className="rounded-md px-2 py-1 text-[11px] font-semibold cursor-pointer transition"
                  style={{
                    background: profile.tier === t ? 'var(--accent)' : 'transparent',
                    color: profile.tier === t ? '#fff' : 'var(--ink)',
                  }}
                >
                  {t}{t === 'Godmode' && profile.plan !== 'Pro' ? ' *' : ''}
                </button>
              ))}
            </div>

            <select
              aria-label="User mode"
              value={profile.mode}
              onChange={(e) => saveProfile({ mode: e.target.value as Mode })}
              className="rounded-lg px-2 py-1 text-[11px] font-semibold border cursor-pointer"
              style={{ background: 'var(--surface-2)', borderColor: 'var(--rule)' }}
            >
              {MODES.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>

            <button
              type="button"
              onClick={() => saveProfile({ researchMode: !profile.researchMode })}
              className="rounded-lg px-2.5 py-1 text-[11px] font-semibold border cursor-pointer"
              style={{
                borderColor: profile.researchMode ? 'var(--up)' : 'var(--down)',
                background: profile.researchMode ? 'var(--up-bg)' : 'var(--down-bg)',
                color: profile.researchMode ? 'var(--up)' : 'var(--down)',
              }}
              title="Toggle Zero-Ad Research Mode ON/OFF to compare with legacy ET friction"
            >
              Research Mode: {profile.researchMode ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              onClick={() => setShowOnboarding(true)}
              className="rounded-lg px-2 py-1 text-[11px] font-semibold pill cursor-pointer"
            >
              Setup
            </button>

            <button
              type="button"
              onClick={() => setTab('pricing')}
              className="cursor-pointer"
            >
              <LockBadge unlocked={profile.plan === 'Pro'} />
            </button>
          </div>
        </div>

        {/* Module Navigation Bar */}
        <nav className="max-w-[1440px] mx-auto px-3 sm:px-5 border-t overflow-x-auto flex items-center gap-1 py-1.5" style={{ borderColor: 'var(--rule)' }}>
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer flex items-center gap-1.5"
              style={{
                background: tab === item.id ? 'var(--accent)' : 'transparent',
                color: tab === item.id ? '#fff' : 'var(--ink)',
              }}
            >
              <span>{item.label}</span>
              {profile.tier === 'Godmode' && item.keyHint && (
                <span className="num text-[10px] opacity-70">[{item.keyHint}]</span>
              )}
            </button>
          ))}
        </nav>
      </header>

      {/* Main Content Container */}
      <main className={`max-w-[1440px] mx-auto px-3 sm:px-5 py-4 transition-all ${selectedSymbol ? 'lg:pr-[464px]' : ''}`}>
        {!profile.researchMode && (
          <FrictionOverlay onEnableResearch={() => saveProfile({ researchMode: true })} />
        )}

        {tab === 'feed' && (
          <FeedView
            profile={profile}
            mood={mood}
            onSelectSymbol={setSelectedSymbol}
            onSaveProfile={saveProfile}
            onRequirePro={(feature, benefit) => setPaywall({ feature, benefit })}
            onGoTab={(t) => setTab(t as Tab)}
          />
        )}

        {tab === 'screener' && (
          <ScreenerView
            profile={profile}
            onSelectSymbol={setSelectedSymbol}
            onPaperBuy={handlePaperBuy}
            onSaveScreenerAlert={handleSaveScreenerAlert}
            onRequirePro={(feature, benefit) => setPaywall({ feature, benefit })}
            onToast={(m) => showToast(m)}
          />
        )}

        {tab === 'alerts' && (
          <AlertsView
            profile={profile}
            onSelectSymbol={setSelectedSymbol}
            onRequirePro={(feature, benefit) => setPaywall({ feature, benefit })}
            onFireToast={(f: AlertFire) => showToast(f.title, f.body, f.symbol)}
          />
        )}

        {tab === 'academy' && (
          <AcademySandboxView
            profile={profile}
            onSelectSymbol={setSelectedSymbol}
            onCompleteLesson={(id) => saveProfile({ completeLesson: id })}
            onToast={(m) => showToast(m)}
          />
        )}

        {tab === 'xray' && (
          <XrayView
            profile={profile}
            broker={xrayBroker}
            onBrokerChange={setXrayBroker}
            onSelectSymbol={setSelectedSymbol}
            onRequirePro={(feature, benefit) => setPaywall({ feature, benefit })}
            onToast={(m) => showToast(m)}
          />
        )}

        {tab === 'mood' && <MoodView mood={mood} profile={profile} onSelectSymbol={setSelectedSymbol} />}

        {tab === 'hygiene' && <HygieneView profile={profile} onSaveProfile={saveProfile} />}

        {tab === 'pricing' && (
          <PricingView
            profile={profile}
            onStartTrial={startTrial}
            onSwitchFree={async () => { await saveProfile({ plan: 'Free' }); showToast('Switched back to Free tier'); }}
          />
        )}

        {tab === 'audit' && <AuditView onGoTab={(t) => setTab(t as Tab)} />}

        {tab === 'pitch' && <PitchDeck embedded onOpenApp={(t) => setTab((t as Tab) || 'feed')} />}
      </main>

      {/* Non-Blocking ETStockIQ Slide-Over Panel */}
      <StockIQPanel
        symbol={selectedSymbol}
        tier={profile.tier}
        plan={profile.plan}
        inWatchlist={selectedSymbol ? profile.watchlist.includes(selectedSymbol) : false}
        onClose={() => setSelectedSymbol(null)}
        onToggleWatchlist={(sym) => saveProfile({ toggleWatchlist: sym })}
        onPaperBuy={handlePaperBuy}
        onCreateAlert={handleCreatePriceAlert}
        onRequirePro={(feature, benefit) => setPaywall({ feature, benefit })}
      />

      {/* Modals & Drawers */}
      {profileLoaded && showOnboarding && (
        <OnboardingModal profile={profile} onSave={saveProfile} onClose={() => setShowOnboarding(false)} />
      )}
      {showArch && <ArchitectureDrawer onJump={(t) => setTab(t as Tab)} onClose={() => setShowArch(false)} />}
      {showBridge && <ApiBridgeModal health={health} onRefresh={loadHealth} onClose={() => setShowBridge(false)} />}
      {paywall && (
        <PaywallModal
          feature={paywall.feature}
          benefit={paywall.benefit}
          onClose={() => setPaywall(null)}
          onStartTrial={startTrial}
        />
      )}

      {/* In-App Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-4 z-50 max-w-sm rounded-xl p-3.5 shadow-2xl border text-xs space-y-1 ${selectedSymbol ? 'left-4 right-4 sm:right-auto' : 'right-4 left-4 sm:left-auto'}`}
          style={{ background: 'var(--surface)', borderColor: 'var(--accent)' }}
        >
          <div className="flex items-start justify-between gap-2">
            <strong style={{ color: 'var(--accent)' }}>{toast.title}</strong>
            <button type="button" onClick={() => setToast(null)} className="text-[11px] pill px-1.5 rounded cursor-pointer">x</button>
          </div>
          {toast.body && <div style={{ color: 'var(--muted)' }}>{toast.body}</div>}
          {toast.symbol && (
            <button
              type="button"
              onClick={() => { setSelectedSymbol(toast.symbol!); setToast(null); }}
              className="mt-1 inline-block rounded px-2 py-0.5 text-[11px] font-semibold text-white cursor-pointer"
              style={{ background: 'var(--up)' }}
            >
              Open {toast.symbol} ETStockIQ
            </button>
          )}
        </div>
      )}
    </div>
  );
}
