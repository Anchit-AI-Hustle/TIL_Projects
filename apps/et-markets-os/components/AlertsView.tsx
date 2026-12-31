'use client';

import React, { useEffect, useState } from 'react';
import type { AlertFire, AlertRule, Profile } from '@/lib/types';
import { LockBadge } from './ui';

export function AlertsView({
  profile,
  onSelectSymbol,
  onRequirePro,
  onFireToast,
}: {
  profile: Profile;
  onSelectSymbol: (sym: string) => void;
  onRequirePro: (feature: string, benefit: string) => void;
  onFireToast: (fire: AlertFire) => void;
}) {
  const [alerts, setAlerts] = useState<AlertRule[]>([]);
  const [fires, setFires] = useState<AlertFire[]>([]);
  const [kind, setKind] = useState<'agent' | 'price' | 'screener'>('agent');
  const [name, setName] = useState('');
  const [symbol, setSymbol] = useState('INFY');
  const [direction, setDirection] = useState<'above' | 'below'>('below');
  const [price, setPrice] = useState('1050');
  const [query, setQuery] = useState('within 8% of 52 week high, high roce');
  const [expression, setExpression] = useState('Alert me if any Nifty IT stock drops 3% on high volume or cuts FY27 guidance');
  const [whatsapp, setWhatsapp] = useState(true);
  const [push, setPush] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = () => {
    fetch('/api/et/alerts')
      .then((r) => r.json())
      .then((d) => { setAlerts(d.alerts ?? []); setFires(d.fires ?? []); });
  };

  useEffect(() => { load(); }, []);

  const isPro = profile.plan === 'Pro';

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPro && alerts.length >= 3) {
      onRequirePro('Unlimited Proactive Agents & WhatsApp Alerts', 'Free accounts include up to 3 active rules. Upgrade to Unified ET Markets Pro for unlimited Price-Cross, Screener-Entry, and WhatsApp News Agents.');
      return;
    }
    setBusy(true);
    const channels: ('inapp' | 'push' | 'whatsapp')[] = ['inapp'];
    if (push) channels.push('push');
    if (whatsapp) channels.push('whatsapp');
    const payload =
      kind === 'price'
        ? { kind, name: name.trim() || `${symbol} ${direction} Rs ${price}`, symbol, direction, price: Number(price), channels }
        : kind === 'screener'
        ? { kind, name: name.trim() || `Screener: ${query.slice(0, 28)}`, query, channels }
        : { kind, name: name.trim() || 'Custom Proactive News Agent', expression, channels };

    const res = await fetch('/api/et/alerts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
    if (res.ok) {
      setName('');
      load();
    }
    setBusy(false);
  };

  const remove = async (id: string) => {
    await fetch(`/api/et/alerts?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    load();
  };

  const simulate = async (simulateId?: string) => {
    setBusy(true);
    const res = await fetch('/api/et/alerts/evaluate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(simulateId ? { simulateId } : {}),
    });
    const d = await res.json();
    if (d.fires?.length) {
      onFireToast(d.fires[0]);
      setFires((prev) => [...d.fires, ...prev].slice(0, 25));
      load();
    }
    setBusy(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Builder + Active Rules */}
      <div className="space-y-4">
        <div className="card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>
                Custom Price, Screener & Proactive News Agents
              </div>
              <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
                Solves ET Markets #1 missing feature: front-door WhatsApp and Push re-engagement with deep links back into ETStockIQ.
              </p>
            </div>
            <LockBadge unlocked={isPro} />
          </div>

          <div className="flex gap-1.5">
            {([
              ['agent', 'Proactive News Agent'],
              ['price', 'Price-Cross Alert'],
              ['screener', 'Screener-Entry Alert'],
            ] as const).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className="flex-1 rounded-lg py-1.5 px-2 text-xs font-semibold border cursor-pointer"
                style={{
                  borderColor: kind === k ? 'var(--accent)' : 'var(--rule)',
                  background: kind === k ? 'var(--accent-soft)' : 'var(--surface-2)',
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <form onSubmit={create} className="space-y-2.5 text-xs">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Rule label (optional)"
              className="w-full rounded-lg px-3 py-2 border"
              style={{ background: 'var(--surface-2)', borderColor: 'var(--rule)' }}
            />

            {kind === 'agent' && (
              <textarea
                rows={2}
                value={expression}
                onChange={(e) => setExpression(e.target.value)}
                placeholder='e.g. Alert me if any Nifty IT stock drops 3% on high volume or cuts FY27 guidance'
                className="w-full rounded-lg px-3 py-2 border"
                style={{ background: 'var(--surface-2)', borderColor: 'var(--rule)' }}
              />
            )}

            {kind === 'price' && (
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                  placeholder="Symbol"
                  className="rounded-lg px-3 py-2 border"
                  style={{ background: 'var(--surface-2)', borderColor: 'var(--rule)' }}
                />
                <select
                  value={direction}
                  onChange={(e) => setDirection(e.target.value as 'above' | 'below')}
                  className="rounded-lg px-2 py-2 border"
                  style={{ background: 'var(--surface-2)', borderColor: 'var(--rule)' }}
                >
                  <option value="below">Crosses Below</option>
                  <option value="above">Crosses Above</option>
                </select>
                <input
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Target Rs"
                  className="num rounded-lg px-3 py-2 border"
                  style={{ background: 'var(--surface-2)', borderColor: 'var(--rule)' }}
                />
              </div>
            )}

            {kind === 'screener' && (
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Screener rule, e.g. PE < 25, high roce"
                className="w-full rounded-lg px-3 py-2 border"
                style={{ background: 'var(--surface-2)', borderColor: 'var(--rule)' }}
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={whatsapp} onChange={(e) => setWhatsapp(e.target.checked)} />
                  WhatsApp / iMessage
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={push} onChange={(e) => setPush(e.target.checked)} />
                  Mobile Push
                </label>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg px-4 py-2 font-semibold text-white cursor-pointer"
                style={{ background: 'var(--accent)' }}
              >
                Create Alert
              </button>
            </div>
          </form>
        </div>

        {/* Active Alerts List */}
        <div className="card p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--muted)' }}>
              Active Alerts & Agents ({alerts.length})
            </h4>
            <button
              type="button"
              disabled={busy}
              onClick={() => simulate()}
              className="rounded px-2.5 py-1 text-xs font-semibold pill cursor-pointer"
            >
              Evaluate All Now
            </button>
          </div>
          {alerts.map((a) => (
            <div key={a.id} className="rounded-lg p-3 border text-xs space-y-1.5" style={{ borderColor: 'var(--rule)', background: 'var(--surface-2)' }}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase pill">{a.kind}</span>
                  <strong>{a.name}</strong>
                </div>
                <span className="num text-[11px]" style={{ color: 'var(--muted)' }}>Fired {a.fireCount}x</span>
              </div>
              <div style={{ color: 'var(--muted)' }}>
                {a.kind === 'price' ? `${a.symbol} ${a.direction} Rs ${a.price}` : a.kind === 'screener' ? a.query : a.expression}
              </div>
              <div className="flex items-center justify-between pt-1">
                <div className="flex gap-1">
                  {a.channels.map((c) => <span key={c} className="rounded px-1.5 py-0.5 text-[10px] pill">{c}</span>)}
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => simulate(a.id)}
                    className="rounded px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                    style={{ background: 'var(--up)' }}
                  >
                    Simulate Trigger
                  </button>
                  <button type="button" onClick={() => remove(a.id)} className="rounded px-2 py-1 text-[11px] pill cursor-pointer">
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Delivery Log: WhatsApp & Push Previews */}
      <div className="card p-4 space-y-3">
        <div>
          <div className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>
            Live Delivery Previews (WhatsApp / Push)
          </div>
          <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
            Click &quot;Simulate Trigger&quot; on any rule to test the real evaluation engine and deep link back into ETStockIQ.
          </p>
        </div>

        {fires.length === 0 ? (
          <div className="rounded-lg p-6 text-center text-xs" style={{ background: 'var(--surface-2)', color: 'var(--muted)' }}>
            No triggers fired yet. Click <strong>Simulate Trigger</strong> on any alert to preview the WhatsApp card and deep link.
          </div>
        ) : (
          <div className="space-y-3">
            {fires.slice(0, 6).map((f, i) => (
              <div key={`${f.alertId}-${i}`} className="space-y-2">
                {/* WhatsApp Bubble */}
                <div className="rounded-xl p-3 text-xs border" style={{ background: 'var(--up-bg)', borderColor: 'var(--rule)' }}>
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase mb-1" style={{ color: 'var(--up)' }}>
                    <span>WhatsApp / iMessage Preview</span>
                    <span>{f.simulated ? 'Simulated' : 'Live Match'}</span>
                  </div>
                  <div className="font-bold">{f.title}</div>
                  <p className="mt-1 leading-relaxed">{f.body}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-[11px] underline" style={{ color: 'var(--up)' }}>{f.deepLink}</span>
                    {f.symbol && (
                      <button
                        type="button"
                        onClick={() => onSelectSymbol(f.symbol!)}
                        className="rounded px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                        style={{ background: 'var(--up)' }}
                      >
                        Open {f.symbol} Side-Panel
                      </button>
                    )}
                  </div>
                </div>
                {/* Push Banner */}
                <div className="rounded-lg px-3 py-2 text-[11px] flex items-center justify-between" style={{ background: 'var(--surface-2)' }}>
                  <div>
                    <span className="font-bold mr-1.5">Push:</span>
                    <span>{f.push.title}</span>
                  </div>
                  <span className="num" style={{ color: 'var(--muted)' }}>{new Date(f.at).toLocaleTimeString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
