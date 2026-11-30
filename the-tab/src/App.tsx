import { signIn, signOut } from 'next-auth/react';
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Scissors, LayoutDashboard, Layers, Receipt, PiggyBank, CalendarDays } from 'lucide-react';
import { CATALOG_ITEMS, PRESET_PROFILES, currency, currencySymbol } from './data/catalog';
import { CatalogPanel } from './components/CatalogPanel';
import { usePlan, ProBadge } from './components/ProGate';
const SubscriptionInsights = dynamic(() => import('./components/SubscriptionInsights').then(module => module.SubscriptionInsights), {ssr:false});
const ProStudio = dynamic(() => import('./components/ProStudio').then(module => module.ProStudio), {ssr:false});
import { Header } from './components/Header';
import { RealityCheck } from './components/RealityCheck';
import { ThermalReceipt, type CopiedState } from './components/ThermalReceipt';
import { burst, celebrate } from './lib/confetti';
import {
  isMuted,
  playPop,
  playPrint,
  playSnip,
  playThud,
  setMuted as persistMuted,
} from './lib/sound';
import type { BillingFrequency, CategoryId, TabItem } from './types/tab';
import { downloadReceiptPng, shareReceiptImage } from './utils/receiptCanvas';
import {
  buildTextReceipt,
  calculateTabMetrics,
  decodeShareParams,
  encodeShareParams,
  formatCurrency,
  itemsFromPresetIds,
  toMonthlyCost,
} from './utils/tabCalculator';

function loadInitialState(): {
  customerName: string;
  hourlyRate: number;
  items: TabItem[];
  activePresetId: string | null;
  fromSharedLink: boolean;
} {
  if (typeof window !== 'undefined') {
    const shared = decodeShareParams(window.location.search);
    if (shared) {
      return {
        customerName: shared.name,
        hourlyRate: shared.hourlyRate,
        items: shared.items,
        activePresetId: null,
        fromSharedLink: true,
      };
    }
  }

  try {
    const saved = JSON.parse(localStorage.getItem('tab-personal-v1-' + currency) ?? 'null');
    if (saved && typeof saved.customerName === 'string' && Number.isFinite(saved.hourlyRate) && saved.hourlyRate > 0 && Array.isArray(saved.items)) {
      return { customerName: saved.customerName, hourlyRate: saved.hourlyRate, items: saved.items, activePresetId: null, fromSharedLink: false };
    }
  } catch { /* Storage may be unavailable. */ }
  const defaultPreset = PRESET_PROFILES[0];
  return {
    customerName: '',
    hourlyRate: defaultPreset.hourlyRate,
    items: itemsFromPresetIds(defaultPreset.itemIds),
    activePresetId: defaultPreset.id,
    fromSharedLink: false,
  };
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    return true;
  } catch {
    return false;
  }
}

export default function App({ guest = false, profile, onSignup }: { guest?: boolean; profile?: { name?: string | null; email?: string | null; image?: string | null } | null; onSignup?: () => void }) {
  const plan = usePlan();
  const initial = useMemo(() => loadInitialState(), []);

  const [customerName, setCustomerName] = useState(initial.customerName);
  const [hourlyRate, setHourlyRate] = useState(initial.hourlyRate);
  const [items, setItems] = useState<TabItem[]>(initial.items);
  const [activePresetId, setActivePresetId] = useState<string | null>(initial.activePresetId);
  const [fromSharedLink, setFromSharedLink] = useState(initial.fromSharedLink);
  const [copiedState, setCopiedState] = useState<CopiedState>('idle');
  const [printKey, setPrintKey] = useState(0);
  const [sharing, setSharing] = useState(false);
  const [muted, setMuted] = useState(isMuted);
  const [receiptTheme, setReceiptTheme] = useState<'classic'|'night'|'kirana'|'boarding'|'foil'>('classic');
  const [hikedIds, setHikedIds] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('tab-price-hikes-v1-' + currency) || '[]'); } catch { return []; }
  });

  const metrics = useMemo(() => calculateTabMetrics(items, hourlyRate), [items, hourlyRate]);

  useEffect(() => {
    if (fromSharedLink) return;
    try { localStorage.setItem('tab-personal-v1-' + currency, JSON.stringify({ customerName, hourlyRate, items })); } catch { /* Storage unavailable. */ }
  }, [customerName, hourlyRate, items, fromSharedLink]);
  const lastPrintAt = useRef(0);
  const previousStamp = useRef(metrics.verdict.stamp);

  // Stamp thud whenever the verdict changes (after the paper finishes printing, if it just did).
  useEffect(() => {
    if (previousStamp.current === metrics.verdict.stamp) return;
    previousStamp.current = metrics.verdict.stamp;
    const justPrinted = performance.now() - lastPrintAt.current < 400;
    const id = window.setTimeout(playThud, justPrinted ? 950 : 80);
    return () => window.clearTimeout(id);
  }, [metrics.verdict.stamp]);

  const showTransientFeedback = (state: Exclude<CopiedState, 'idle'>) => {
    setCopiedState(state);
    window.setTimeout(() => {
      setCopiedState((current) => (current === state ? 'idle' : current));
    }, 2400);
  };

  const reprint = () => {
    lastPrintAt.current = performance.now();
    setPrintKey((k) => k + 1);
    playPrint();
  };

  const handleToggleCatalogItem = (catalogId: string) => {
    setActivePresetId(null);
    setItems((prev) => {
      const exists = prev.some((i) => i.id === catalogId);
      if (exists) {
        return prev.filter((i) => i.id !== catalogId);
      }
      const template = CATALOG_ITEMS.find((c) => c.id === catalogId);
      if (!template) return prev;
      return [
        ...prev,
        {
          id: template.id,
          name: template.name,
          category: template.category,
          price: template.price,
          frequency: template.frequency,
          cut: false,
        },
      ];
    });
    playPop();
  };

  const handleSelectMany = (catalogIds: string[]) => {
    setActivePresetId(null);
    setItems((prev) => {
      const have = new Set(prev.map((i) => i.id));
      const additions: TabItem[] = [];
      for (const id of catalogIds) {
        if (have.has(id)) continue;
        const template = CATALOG_ITEMS.find((c) => c.id === id);
        if (!template) continue;
        additions.push({
          id: template.id,
          name: template.name,
          category: template.category,
          price: template.price,
          frequency: template.frequency,
          cut: false,
        });
      }
      return additions.length ? [...prev, ...additions] : prev;
    });
    playPop();
  };

  const handleClearAll = () => {
    setActivePresetId(null);
    setItems([]);
    playPop();
  };

  const handleUpdateItemPrice = (itemId: string, newPrice: number) => {
    setActivePresetId(null);
    const before=items.find(item=>item.id===itemId)?.price;
    if(before!==undefined && newPrice>before){
      setHikedIds(previous=>{
        const next=previous.includes(itemId)?previous:[...previous,itemId];
        try{localStorage.setItem('tab-price-hikes-v1-'+currency,JSON.stringify(next));}catch{}
        return next;
      });
    }
    setItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, price: newPrice } : item))
    );
  };

  const handleUpdateItemCycle = (itemId: string, frequency: BillingFrequency) => {
    setActivePresetId(null);
    setItems(previous => previous.map(item => item.id === itemId ? {...item, frequency} : item));
  };

  const handleAddCustomItem = (custom: {
    name: string;
    price: number;
    frequency: BillingFrequency;
    category: CategoryId;
    color?:string;
    renewalDate?:string;
  }) => {
    setActivePresetId(null);
    const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setItems((prev) => [
      {
        id,
        name: custom.name,
        category: custom.category,
        price: custom.price,
        frequency: custom.frequency,
        cut: false,
        isCustom: true,
        color:custom.color,
        renewalDate:custom.renewalDate,
      },
      ...prev,
    ]);
    playPop();
  };

  const handleToggleCutItem = (itemId: string, origin?: { x: number; y: number }) => {
    const target = items.find((item) => item.id === itemId);
    if (!target) return;

    if (target.cut) {
      playPop();
    } else {
      playSnip();
      if (origin) burst(origin.x, origin.y);
      const remainingActive = items.filter((i) => !i.cut && i.id !== itemId).length;
      if (remainingActive === 0 && items.length > 1) {
        window.setTimeout(celebrate, 120);
      }
    }

    setItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, cut: !item.cut } : item))
    );
  };

  const handleRemoveItem = (itemId: string) => {
    setActivePresetId(null);
    setItems((prev) => prev.filter((item) => item.id !== itemId));
  };

  const handleRestoreAllCuts = () => {
    setItems((prev) => prev.map((item) => ({ ...item, cut: false })));
    playPop();
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = PRESET_PROFILES.find((p) => p.id === presetId);
    if (!preset) return;
    setItems(itemsFromPresetIds(preset.itemIds));
    setHourlyRate(preset.hourlyRate);
    setActivePresetId(preset.id);
    setFromSharedLink(false);
    reprint();
    if (typeof window !== 'undefined' && window.location.search) {
      window.history.replaceState({}, '', `${window.location.pathname}?currency=${currency}`);
    }
  };

  const shareInput = () => ({ customerName, hourlyRate, items, metrics });

  const buildShareUrl = () => {
    const query = encodeShareParams({ name: customerName, hourlyRate, items });
    const base = `${window.location.origin}${window.location.pathname}`;
    window.history.replaceState({}, '', query ? `?${query}` : window.location.pathname);
    return query ? `${base}?${query}` : base;
  };

  const buildShareText = () =>
    `My 2026 digital life costs ${formatCurrency(metrics.activeAnnual, 0)} a year. ` +
    `That's ${metrics.workDaysPerYear.toFixed(1)} workdays of my life. ` +
    `Verdict: ${metrics.verdict.stamp}. What's yours?`;

  const handleDownloadPng = async () => {
    const ok = await downloadReceiptPng(shareInput());
    if (ok) showTransientFeedback('png');
  };

  const handleShare = async () => {
    if (sharing) return;
    const url = buildShareUrl();
    setSharing(true);
    const outcome = await shareReceiptImage(shareInput(), buildShareText(), url);
    setSharing(false);
    if (outcome === 'shared' || outcome === 'downloaded') {
      if (outcome === 'downloaded') await copyToClipboard(url);
      showTransientFeedback('share');
      burst(window.innerWidth / 2, window.innerHeight * 0.6, { count: 40, power: 11 });
    }
  };

  const handlePostToX = () => {
    const url = buildShareUrl();
    const intent = new URL('https://x.com/intent/post');
    intent.searchParams.set('text', buildShareText());
    intent.searchParams.set('url', url);
    window.open(intent.toString(), '_blank', 'noopener,noreferrer');
  };

  const handleCopyShareLink = async () => {
    await copyToClipboard(buildShareUrl());
    showTransientFeedback('link');
  };

  const handleCopyTextReceipt = async () => {
    const text = buildTextReceipt(customerName, hourlyRate, items, metrics);
    await copyToClipboard(text);
    showTransientFeedback('text');
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    persistMuted(next);
    if (!next) playPop();
  };

  const [view, setView] = useState<'overview' | 'subscriptions' | 'receipt' | 'savings' | 'renewals' | 'account'>(() => fromSharedLink ? 'receipt' : guest ? 'subscriptions' : 'overview');
  const tabs = [
    ['overview', 'Overview', LayoutDashboard], ['subscriptions', 'Subscriptions', Layers], ['receipt', 'Receipt', Receipt],
    ['savings', 'Savings', PiggyBank], ['renewals', 'Renewals', CalendarDays], ['account', 'Account', LayoutDashboard],
  ] as const;
  function navigate(next: typeof view) {
    setView(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  const inputClass =
    'w-full px-3.5 h-11 text-[15px] bg-ink-2 border-2 border-line rounded-md text-paper placeholder:text-mute/60 focus:outline-none focus:border-lime transition-colors';

  return (
    <div id="top" className="min-h-screen text-paper">
      <Header guest={guest} profile={profile} onHome={() => { if (guest) window.location.assign("/"); else navigate("overview"); }} onAccount={() => { if (guest) onSignup?.(); else navigate("account"); }} />
      <nav aria-label="Workspace navigation" className="workspace-nav"><div className="workspace-nav-inner">{tabs.filter(([id]) => guest ? id === 'subscriptions' || id === 'receipt' : id !== 'account').map(([id,label,Icon]) => <button key={id} type="button" aria-current={view === id ? 'page' : undefined} onClick={() => navigate(id)}><Icon size={18} aria-hidden="true"/><span>{label}</span></button>)}</div></nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-16">
        {guest && <aside className="guest-upgrade"><div><strong>Your free receipt</strong><p>Create, print and download without an account. Sign up to unlock savings, renewals and cloud backup.</p></div><button className="account-button" onClick={onSignup}>Get a free account</button></aside>}
        {/* Shared link banner */}
        {fromSharedLink && (
          <div
            data-testid="shared-banner"
            className="mb-8 p-4 bg-ink-2 border-2 border-lime rounded-lg flex flex-wrap items-center justify-between gap-4"
          >
            <div className="text-sm">
              <span className="font-bold text-paper">
                You&rsquo;re looking at {customerName.trim() ? `${customerName.trim()}'s` : "someone's"}{' '}
                2026 tab.
              </span>
              <span className="text-mute">
                {' '}
                {formatCurrency(metrics.activeMonthly)}/mo · {metrics.verdict.stamp}. Think you can
                beat it?
              </span>
            </div>
            <div className="flex items-center gap-2">
              <a
                href="#receipt-section" onClick={event => { event.preventDefault(); navigate("receipt"); }}
                className="inline-flex items-center gap-1.5 px-3.5 h-9 text-xs font-bold text-stamp bg-ink border border-stamp rounded-md hover:bg-stamp hover:text-ink transition-colors"
              >
                <Scissors className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Slash their tab</span>
              </a>
              <button
                type="button"
                onClick={() => handleApplyPreset('blank')}
                className="inline-flex items-center gap-1.5 px-3.5 h-9 text-xs font-bold text-ink bg-lime rounded-md hover:brightness-95 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Build my own</span>
              </button>
            </div>
          </div>
        )}

        <div className="workspace-heading">
          <div><h1>{tabs.find(([id]) => id === view)?.[1]}</h1><p>{{overview:'Know what you pay for. Keep what matters.',subscriptions:'Choose the services you pay for.',receipt:'Review your costs and share your receipt.',savings:'Explore ways to spend less.',renewals:'Keep track of upcoming payments.',account:'Manage your preferences and data.'}[view]}</p></div>
          {view === 'subscriptions' && <button className="workspace-primary" onClick={() => navigate(view === 'subscriptions' ? 'receipt' : 'subscriptions')}>{view === 'subscriptions' ? 'Review receipt' : 'Manage subscriptions'}</button>}
        </div>
        <section className="spending-hero" hidden={view !== 'overview'} aria-label="Spending summary">
          <div className="spending-main"><span className="spending-label">YOUR MONTHLY TAB</span><strong>{formatCurrency(metrics.activeMonthly)}</strong><p>{metrics.activeCount} active subscriptions and habits</p><button className="workspace-primary" onClick={() => navigate('subscriptions')}>Manage subscriptions <span aria-hidden="true">↗</span></button></div>
          <div className="spending-side"><div><span className="spending-label">Annual spending</span><strong>{formatCurrency(metrics.activeAnnual)}</strong></div><div><span className="spending-label">Monthly savings</span><strong className="text-lime">{formatCurrency(metrics.savedMonthly)}</strong></div></div>
        </section>
        <div className={'block'} hidden={!['overview','subscriptions','receipt'].includes(view)}>
          <div className="min-w-0" hidden={view !== "subscriptions"}>
            {/* Hero */}
            <details className="quiet-details" hidden={view !== "subscriptions"}><summary>Personalize your tab or load an example</summary>
              {/* Personalization */}
              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
                <div>
                  <label
                    htmlFor="receipt-name"
                    className="block text-xs font-semibold text-mute mb-1.5"
                  >
                    Name on receipt
                  </label>
                  <input
                    id="receipt-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Guest"
                    maxLength={32}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="hourly-rate"
                    className="block text-xs font-semibold text-mute mb-1.5"
                  >
                    What you earn per hour
                  </label>
                  <div className="relative">
                    <span className="font-mono text-sm text-mute absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                      {currencySymbol}
                    </span>
                    <input
                      id="hourly-rate"
                      type="number"
                      inputMode="decimal"
                      min="1"
                      max={currency === 'INR' ? 500000 : 5000}
                      step="1"
                      value={hourlyRate}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (Number.isFinite(val) && val > 0 && val <= (currency === 'INR' ? 500000 : 5000)) {
                          setHourlyRate(val);
                        }
                      }}
                      className={`${inputClass} pl-8 pr-12 font-mono tabular-nums`}
                    />
                    <span className="font-mono text-xs text-mute absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                      /hr
                    </span>
                  </div>
                </div>
              </div>

              {/* Presets */}
              <div id="presets" className="mt-6 scroll-mt-24">
                <div className="text-xs font-semibold text-mute mb-2">
                  Or start from a ready-made life
                </div>
                <div
                  role="group"
                  aria-label="Load preset subscription profiles"
                  className="flex flex-wrap items-center gap-2"
                >
                  {PRESET_PROFILES.map((preset) => {
                    const isActive = activePresetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleApplyPreset(preset.id)}
                        aria-pressed={isActive}
                        title={preset.description}
                        className={`px-3.5 h-9 text-[13px] font-bold rounded-full border-2 transition-colors whitespace-nowrap cursor-pointer ${
                          isActive
                            ? 'bg-lime text-ink border-lime'
                            : 'bg-transparent text-paper border-line hover:border-lime hover:text-lime'
                        }`}
                      >
                        {preset.name}
                      </button>
                    );
                  })}
                </div>
              </div>

            </details>

            <div className="workspace-panel mt-6" hidden={view !== "subscriptions"}>
              <CatalogPanel
                selectedItems={items}
                onToggleCatalogItem={handleToggleCatalogItem}
                onSelectMany={handleSelectMany}
                onClearAll={handleClearAll}
                onUpdateItemPrice={handleUpdateItemPrice}
                onUpdateItemCycle={handleUpdateItemCycle}
                onRemoveCustomItem={handleRemoveItem}
                onReviewReceipt={() => navigate('receipt')}
                onAddCustomItem={handleAddCustomItem}
              />
            </div>
          </div>

          <div className="min-w-0 w-full" hidden={view !== "receipt"}><div className="receipt-layout"><div className={'receipt-theme-'+receiptTheme}>
            <ThermalReceipt
              customerName={customerName}
              hourlyRate={hourlyRate}
              items={items}
              metrics={metrics}
              printKey={printKey}
              onToggleCutItem={handleToggleCutItem}
              onRemoveItem={handleRemoveItem}
              onRestoreAllCuts={handleRestoreAllCuts}
              onShare={handleShare}
              onPostToX={handlePostToX}
              onDownloadPng={handleDownloadPng}
              onCopyShareLink={handleCopyShareLink}
              onCopyTextReceipt={handleCopyTextReceipt}
              copiedState={copiedState}
              busy={sharing}
              hikedIds={plan === 'free' ? [] : hikedIds}
            />
          </div><aside className="receipt-rail"><h2>MAKE IT YOURS.</h2><p className="text-mute text-sm">Classic paper is free. Upgrade for a new look and cleaner exports.</p><div className="receipt-theme-picker"><button className={receiptTheme==='classic'?'selected':''} aria-pressed={receiptTheme==='classic'} onClick={()=>setReceiptTheme('classic')}>Classic · Free</button>{(['night','kirana','boarding','foil'] as const).map(theme=><button key={theme} disabled={plan==='free'} title={plan==='free'?'Unlock with Tab Pro':undefined} className={receiptTheme===theme?'selected':''} aria-pressed={receiptTheme===theme} onClick={()=>setReceiptTheme(theme)}>{({night:'Thermal Night',kirana:'Kirana Bill',boarding:'Boarding Pass',foil:'Gold Foil'})[theme]} {plan==='free'&&<ProBadge/>}</button>)}</div>{plan==='free'&&<a href="/pricing" className="workspace-primary mt-4 inline-flex">Unlock with Pro</a>}<button className="account-button mt-4 w-full" onClick={()=>window.print()}>Print / Save PDF</button><p className="text-xs text-mute mt-4">Share PNG and text actions are on the receipt below.</p></aside></div>
          </div>
        </div>

        <section hidden={view !== 'overview'} className="quiet-overview"><div className="pro-panel"><h2>10-year opportunity cost</h2><div className="pro-price">{formatCurrency(metrics.activeTenYear)}</div><p>Hypothetical future value at an assumed 8% annual return.</p></div>{view==='overview'&&<SubscriptionInsights metrics={metrics} items={items} plan={plan} onSlash={handleToggleCutItem}/>}<details className="quiet-details"><summary>Explore spending insights</summary><RealityCheck metrics={metrics} hourlyRate={hourlyRate} /></details></section>
        <div hidden={view !== 'savings'} className="full-workspace"><SavingsLab items={items} monthly={metrics.activeMonthly} saved={metrics.savedMonthly} hourlyRate={hourlyRate} /><SubscriptionAudit items={items} /></div>
        <div hidden={view !== 'renewals'} className="full-workspace"><RenewalPlanner items={items} monthly={metrics.activeMonthly} plan={plan} /></div>
        <section hidden={guest || view !== 'account'}><CloudControls /><section className="pro-panel mt-4"><h2>Your plan {plan !== "free" && <ProBadge/>}</h2><p>{plan === "free" ? "Free plan" : plan === "trial" ? "Pro trial" : "Tab Pro"}</p><a href="/billing" className="account-button mt-4 inline-flex">Billing</a> <a href="/pricing" className="account-button mt-4 inline-flex">Compare plans</a></section>{view==='account'&&<ProStudio plan={plan} items={items} onAdd={(name,price)=>handleAddCustomItem({name,price,frequency:'monthly',category:'lifestyle'})} onSlash={handleToggleCutItem}/>}<div className="account-card mt-4"><h2 className="font-sans">Sound effects</h2><button className="account-button self-start" aria-pressed={!muted} onClick={handleToggleMute}>{muted ? "Enable sounds" : "Mute sounds"}</button></div></section>
      </main>

      <footer className="border-t border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-8 flex flex-wrap items-center justify-between gap-4 text-xs text-mute">
          <span className="font-semibold text-paper">The Tab</span>
          <span>Your tab is stored locally. Optional audits send selected subscription details to our server.</span>
          <span>10-year figures assume 8% annual compounding. Math, not financial advice.</span>
        </div>
      </footer>

    </div>
  );
}

/** Client-only planning tools, using the active tab currency. */
function SavingsLab({ items, monthly, saved, hourlyRate }: { items: TabItem[]; monthly: number; saved: number; hourlyRate: number }) {
  const [years, setYears] = useState(10);
  const [rate, setRate] = useState(8);
  const [allocation, setAllocation] = useState(100);
  const [salary, setSalary] = useState(0);
  const [goal, setGoal] = useState(currency === 'INR' ? 50000 : 600);
  const [goalName, setGoalName] = useState('My next big purchase');
  const [uses, setUses] = useState<Record<string, number>>({});
  const contribution = (saved || monthly) * allocation / 100;
  const months = years * 12;
  const r = rate / 1200;
  const future = r === 0 ? contribution * months : contribution * Math.expm1(months * Math.log1p(r)) / r;
  const active = items.filter(item => !item.cut);
  const income = salary || hourlyRate * 2080 / 12;
  const field = 'w-full rounded-md border border-line bg-ink px-3 py-2 text-paper focus:outline-none focus:border-lime';
  const panel = 'min-w-0 rounded-lg border-2 border-line bg-ink-2 p-5 space-y-4';
  return (
    <section id="savings-lab" aria-labelledby="savings-lab-title" className="mt-16 border-t border-line pt-12 scroll-mt-24">
      <p className="text-xs font-bold uppercase tracking-widest text-lime">Make the money work for you</p>
      <h2 id="savings-lab-title" className="font-display text-5xl sm:text-7xl mt-2">THE SAVINGS LAB.</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
        <article className={panel}>
          <h3 className="font-display text-3xl">INVEST INSTEAD</h3>
          <p className="text-sm text-mute">{saved > 0 ? 'Based on your slashed subscriptions.' : 'Hypothetical savings from active subscriptions.'}</p>
          <label className="block text-sm">Monthly amount: {formatCurrency(contribution)} ({allocation}%)
            <input className="w-full accent-lime" type="range" min="0" max="100" value={allocation} onChange={e => setAllocation(Number(e.target.value))} />
          </label>
          <label className="block text-sm">Years: {years}
            <input className="w-full accent-lime" type="range" min="1" max="30" value={years} onChange={e => setYears(Number(e.target.value))} />
          </label>
          <label className="block text-sm">Assumed annual return: {rate}%
            <input className="w-full accent-lime" type="range" min="0" max="15" value={rate} onChange={e => setRate(Number(e.target.value))} />
          </label>
          <p className="font-display text-4xl text-lime break-words">{formatCurrency(future, 0)}</p>
          <p className="text-sm">Contributions: {formatCurrency(contribution * months, 0)} · Growth: {formatCurrency(future - contribution * months, 0)}</p>
          <p className="text-xs text-mute">Illustrative monthly compounding, excluding taxes and fees. Returns are not guaranteed.</p>
        </article>
        <article className={panel}>
          <h3 className="font-display text-3xl">SALARY REALITY CHECK</h3>
          <label className="block text-sm">Monthly take-home pay ({currencySymbol})
            <input className={field} type="number" min="0" placeholder={String(Math.round(hourlyRate * 2080 / 12))} value={salary || ''} onChange={e => setSalary(Math.max(0, Number(e.target.value) || 0))} />
          </label>
          <p className="font-display text-4xl text-lime">{income > 0 ? (monthly / income * 100).toFixed(1) : '0'}%</p>
          <p className="text-sm text-mute">Of monthly income spent on active subscriptions. If no salary is entered, estimated from hourly wage and 2,080 working hours per year.</p>
        </article>
        <article className={panel}>
          <h3 className="font-display text-3xl">SAVE FOR SOMETHING</h3>
          <label className="block text-sm">Goal name<input className={field} maxLength={60} value={goalName} onChange={e => setGoalName(e.target.value)} /></label>
          <label className="block text-sm">Target ({currencySymbol})<input className={field} type="number" min="1" value={goal} onChange={e => setGoal(Math.max(1, Number(e.target.value) || 1))} /></label>
          <p className="font-display text-4xl text-lime">{contribution > 0 ? Math.ceil(goal / contribution) + ' MONTHS' : 'NO SAVINGS YET'}</p>
          <p className="text-sm text-mute">Time to fund {goalName || 'your goal'} at {formatCurrency(contribution)}/month, without investment returns.</p>
        </article>
        <article className={panel}>
          <h3 className="font-display text-3xl">COST PER USE</h3>
          <p className="text-sm text-mute">How often do you actually use each subscription per month?</p>
          {active.length === 0 && <p className="text-sm text-mute">Add a subscription to begin.</p>}
          <div className="space-y-3 max-h-80 overflow-y-auto">
            {active.map(item => <div key={item.id} className="grid grid-cols-[minmax(0,1fr)_150px] gap-2 items-center">
              <label htmlFor={'uses-' + item.id} className="text-sm truncate">{item.name}</label>
              <div className="flex min-w-0 items-center rounded-md border border-line overflow-hidden"><button className="px-2 py-2 text-lime" type="button" aria-label={'Decrease uses for '+item.name} onClick={()=>setUses(prev=>({...prev,[item.id]:Math.max(0,(prev[item.id]||0)-1)}))}>−</button><input id={'uses-' + item.id} className="w-full min-w-0 text-center text-paper bg-ink py-2 text-sm" type="number" min="0" max="1000" value={uses[item.id] ?? ''} placeholder="0" step="1" aria-label={'Monthly uses for ' + item.name} onChange={e => setUses(prev => ({ ...prev, [item.id]: Math.min(1000, Math.max(0, Number(e.target.value) || 0)) }))} /><button className="px-2 py-2 text-lime" type="button" aria-label={'Increase uses for '+item.name} onClick={()=>setUses(prev=>({...prev,[item.id]:Math.min(1000,(prev[item.id]||0)+1)}))}>+</button></div>
              <p className="col-span-2 text-xs text-mute">{uses[item.id] > 0 ? formatCurrency(toMonthlyCost(item.price, item.frequency) / uses[item.id]) + ' per use' : uses[item.id] === 0 ? 'Unused — consider cancelling' : 'Enter monthly usage'}</p>
            </div>)}
          </div>
        </article>
      </div>
    </section>
  );
}


/** Local renewal tracking and monthly spending snapshots; no background notification service. */
function RenewalPlanner({ items, monthly, plan }: { items: TabItem[]; monthly: number; plan: 'free'|'pro'|'trial' }) {
  type Renewal = { date: string; trial: boolean };
  type History = Record<string, number>;
  const key = 'tab-renewals-v1-' + currency;
  const historyKey = 'tab-history-v1-' + currency;
  function read<T>(storageKey: string, fallback: T): T {
    try { return JSON.parse(localStorage.getItem(storageKey) ?? 'null') ?? fallback; } catch { return fallback; }
  }
  const [renewals, setRenewals] = useState<Record<string, Renewal>>(() => read(key, {}));
  const [history, setHistory] = useState<History>(() => read(historyKey, {}));
  const [notice, setNotice] = useState('');
  const [mode, setMode] = useState<'calendar'|'list'>('calendar');
  const [monthOffset, setMonthOffset] = useState(0);
  const today = new Date();
  const dateKey = (date: Date) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  const todayKey = dateKey(today);
  const monthKey = todayKey.slice(0, 7);
  const active = items.filter(item => !item.cut);
  const upcoming = active.flatMap(item => {
    const renewal = renewals[item.id] ?? (item.renewalDate ? {date:item.renewalDate,trial:false}:undefined);
    if (!renewal?.date) return [];
    const days = Math.round((Date.parse(renewal.date + 'T00:00:00Z') - Date.parse(todayKey + 'T00:00:00Z')) / 86400000);
    return [{ item, renewal, days }];
  }).sort((a, b) => a.days - b.days);
  const due = upcoming.filter(entry => entry.days >= 0 && entry.days <= 30);
  const dueTotal = due.reduce((sum, entry) => sum + entry.item.price, 0);
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(renewals)); } catch { setNotice('Renewal storage unavailable.'); }
    window.dispatchEvent(new Event('tab-data-changed'));
  }, [key, renewals]);
  useEffect(() => {
    try { localStorage.setItem(historyKey, JSON.stringify(history)); } catch { setNotice('History storage unavailable.'); }
    window.dispatchEvent(new Event('tab-data-changed'));
  }, [historyKey, history]);
  function update(id: string, patch: Partial<Renewal>) {
    setRenewals(previous => {
      // Initialize missing renewals while preserving existing values.
      const current: Renewal = previous[id] ?? { date: '', trial: false };
      return { ...previous, [id]: { ...current, ...patch } };
    });
  }
  function saveSnapshot() {
    setHistory(previous => ({ ...previous, [monthKey]: monthly }));
    setNotice('Monthly snapshot saved.');
  }
  function exportCalendar() {
    const escapeText = (value: string) => value.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Tab//Renewals//EN'];
    for (const { item, renewal } of upcoming) {
      lines.push('BEGIN:VEVENT', 'UID:' + encodeURIComponent(item.id) + '-' + renewal.date + '@the-tab', 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + renewal.date.replace(/-/g, ''), 'SUMMARY:' + escapeText(item.name + (renewal.trial ? ' trial expires' : ' renewal')), 'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Subscription reminder', 'END:VALARM', 'END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    const url = URL.createObjectURL(new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'the-tab-renewals.ics';
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const field = 'rounded-md border border-line bg-ink px-2 py-2 text-paper w-full min-w-0';
  const calendarMonth = new Date(today.getFullYear(), today.getMonth()+monthOffset, 1);
  const calendarLabel=calendarMonth.toLocaleDateString('en-IN',{month:'long',year:'numeric'});
  const firstWeekday=(calendarMonth.getDay()+6)%7;
  const calendarDays=Array.from({length:firstWeekday+new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+1,0).getDate()},(_,index)=>index-firstWeekday+1);
  const monthPrefix=calendarMonth.getFullYear()+'-'+String(calendarMonth.getMonth()+1).padStart(2,'0')+'-';
  const visibleHistory=Object.entries(history).filter((entry):entry is [string,number]=>typeof entry[1]==='number'&&Number.isFinite(entry[1])).sort(([a],[b])=>a.localeCompare(b)).slice(plan==='free'?-3:-12);
  const maxHistory=Math.max(1,...visibleHistory.map(([,amount])=>amount));
  return <section id="renewals" className="mt-16 pt-12 border-t border-line scroll-mt-24" aria-labelledby="renewals-title">
    <p className="text-xs uppercase tracking-widest font-bold text-lime">Stay ahead of the next charge</p>
    <h2 id="renewals-title" className="font-display text-5xl sm:text-7xl mt-2">THE RENEWAL DESK.</h2>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
      <article className="rounded-lg border-2 border-line bg-ink-2 p-5 space-y-4 min-w-0">
        <div className="flex flex-wrap gap-2 items-center justify-between"><h3 className="font-display text-3xl">UPCOMING PAYMENTS</h3><div className="flex gap-2"><button className="account-button" aria-pressed={mode==='calendar'} onClick={()=>setMode('calendar')}>Calendar</button><button className="account-button" aria-pressed={mode==='list'} onClick={()=>setMode('list')}>List</button></div></div>
        <p className="font-display text-4xl text-lime">{formatCurrency(dueTotal)}</p>
        <p className="text-xs text-mute">{due.length} recorded next payments or trial expiries within 30 days. Does not include repeated charges.</p>
        {mode==='calendar'&&<div className="renewal-calendar"><div className="flex items-center justify-between py-2"><button className="account-button" aria-label="Previous month" onClick={()=>setMonthOffset(value=>value-1)}>‹</button><strong>{calendarLabel}</strong><button className="account-button" aria-label="Next month" onClick={()=>setMonthOffset(value=>value+1)}>›</button></div><div className="renewal-days">{['M','T','W','T','F','S','S'].map((letter,index)=><b key={index}>{letter}</b>)}{calendarDays.map((day,index)=>{const dates=day>0?upcoming.filter(entry=>entry.renewal.date===monthPrefix+String(day).padStart(2,'0')):[];return <div key={index} className={dates.length?'has-renewal':''} title={dates.map(entry=>entry.item.name).join(', ')}>{day>0?day:''}{dates.length>0&&<span className="renewal-dot"/>}</div>;})}</div></div>}
        {mode==='list'&&upcoming.map(({ item, renewal, days }) => <div key={item.id} className="flex justify-between gap-3 border-b border-line pb-2 text-sm"><span>{item.name} · {renewal.trial ? 'Trial ends' : 'Renews'}</span><span className={days <= 3 ? 'text-lime font-bold' : 'text-mute'}>{days < 0 ? 'Overdue' : days === 0 ? 'Today' : 'In ' + days + ' days'}</span></div>)}
        {upcoming.length === 0 && <p className="text-sm text-mute">Add renewal dates below to get started.</p>}
        <button type="button" disabled={!upcoming.length} title={!upcoming.length ? "Add a renewal date to export reminders" : "Export calendar reminders"} onClick={exportCalendar} className="rounded-md bg-lime text-ink font-bold px-4 py-2 disabled:opacity-40">Export calendar reminders</button>
        <p className="text-xs text-mute">Import the calendar file into your calendar app. Reminder delivery depends on that app. Dates are manually maintained.</p>
      </article>
      <article className="rounded-lg border-2 border-line bg-ink-2 p-5 space-y-4 min-w-0">
        <h3 className="font-display text-3xl">MONTHLY HISTORY</h3>
        <p className="text-sm text-mute">Save a snapshot of your current monthly subscription cost. Saving again replaces this month's snapshot.</p>
        <button type="button" onClick={saveSnapshot} className="rounded-md bg-lime text-ink font-bold px-4 py-2">Save monthly report</button>
        <div className="history-bars" aria-label="Saved monthly spending bar chart">{visibleHistory.map(([month,amount])=><div key={month} className="history-bar"><span>{month.slice(5)}</span><div title={`${month}: ${formatCurrency(amount)}`} style={{height:Math.max(5,100*amount/maxHistory)+'%'}}/><small>{formatCurrency(amount,0)}</small></div>)}</div>
        {plan==='free'&&Object.keys(history).length>3&&<a className="account-button" href="/pricing">Unlock full history <ProBadge/></a>}
        {Object.keys(history).length === 0 && <p className="text-sm text-mute">No monthly snapshots yet.</p>}
        <p role="status" className="text-xs text-mute">{notice}</p>
      </article>
    </div>
    <div className="mt-4 rounded-lg border-2 border-line bg-ink-2 p-5 space-y-3">
      <h3 className="font-display text-3xl">MANAGE RENEWALS</h3>
      {active.map(item => <div key={item.id} className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,180px)_120px] gap-2 items-center border-b border-line pb-3">
        <label htmlFor={'renewal-' + item.id} className="text-sm">{item.name} · {formatCurrency(item.price)}</label>
        <input id={'renewal-' + item.id} type="date" className={field} value={renewals[item.id]?.date ?? item.renewalDate ?? ''} onChange={e => update(item.id, { date: e.target.value })} />
        <div><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={renewals[item.id]?.trial ?? false} onChange={e => update(item.id, { trial: e.target.checked })} /> Free trial</label>{plan==='free'?<a className="text-xs text-lime inline-flex gap-1 items-center mt-2" href="/pricing">Email reminder <ProBadge/></a>:<button type="button" disabled={!(renewals[item.id]?.date || item.renewalDate)} className="text-xs text-lime disabled:opacity-40" onClick={async () => { try { const response = await fetch("/api/reminders", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:currency+":"+item.id,label:item.name,date:renewals[item.id]?.date||item.renewalDate})}); setNotice(response.ok ? "Email reminder scheduled." : "Sign in and configure reminders first."); } catch { setNotice("Could not schedule reminder."); } }}>Email reminder</button>}</div>
      </div>)}
      {active.length === 0 && <p className="text-sm text-mute">Select subscriptions first.</p>}
    </div>
  </section>;
}

/** Explicitly submit subscription names and monthly costs to the first-party audit endpoint. */
function SubscriptionAudit({ items }: { items: TabItem[] }) {
  type Suggestion = { category: string; message: string; services: string[]; potentialMonthly: number };
  const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function audit() {
    setBusy(true); setError(''); setSuggestions(null);
    try {
      const response = await fetch('/api/audit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: items.filter(item => !item.cut).map(item => ({ name: item.name, category: item.category, monthly: toMonthlyCost(item.price, item.frequency) })) }) });
      if (!response.ok) throw new Error('Audit unavailable');
      const result = await response.json();
      setSuggestions(result.suggestions);
    } catch { setError('Could not complete the audit. Please try again.'); }
    finally { setBusy(false); }
  }
  return <section className="mt-16 border-t border-line pt-12 space-y-4" aria-labelledby="audit-title">
    <h2 id="audit-title" className="font-display text-5xl sm:text-7xl">AUDIT YOUR TAB.</h2>
    <p className="text-sm text-mute">Find subscriptions in overlapping categories. This rule-based review sends active subscription names, categories and monthly costs to our server only when requested.</p>
    <button type="button" disabled={busy} onClick={audit} className="rounded-md bg-lime text-ink font-bold px-4 py-2 disabled:opacity-50">{busy ? 'Reviewing…' : 'Run subscription audit'}</button>
    {error && <p role="alert">{error}</p>}
    {suggestions?.length === 0 && <p>No overlapping categories found.</p>}
    {suggestions?.map(suggestion => <article key={suggestion.category} className="border border-line rounded-lg p-4 bg-ink-2"><h3 className="font-bold">{suggestion.services.join(' · ')}</h3><p className="text-sm text-mute">{suggestion.message}</p><p className="text-lime">Example savings if the cheapest service is cancelled: {formatCurrency(suggestion.potentialMonthly)}/mo</p></article>)}
  </section>;
}

/** Explicit cloud backup and restore; no silent upload of financial data. */
function CloudControls() {
  type Profile = { name?: string | null; email?: string | null; image?: string | null };
  const [profile, setProfile] = useState<Profile | null>(null);
  const [sessionState, setSessionState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [lastBackup, setLastBackup] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/auth/session', { signal: controller.signal, cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error('Session unavailable');
        const session = await response.json();
        setProfile(session?.user ?? null);
        setSessionState('ready');
      })
      .catch(() => { if (!controller.signal.aborted) setSessionState('error'); });
    try { setLastBackup(localStorage.getItem('tab-last-backup-' + currency)); } catch { /* Storage may be unavailable. */ }
    return () => controller.abort();
  }, []);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const keys = ['tab-personal-v1-', 'tab-renewals-v1-', 'tab-history-v1-'];
  async function sync(restore: boolean) {
    if (!profile || busy) return;
    setBusy(true); setMessage('');
    try {
      if (restore) {
        const response = await fetch('/api/account');
        if (!response.ok) throw new Error('Sign in and configure cloud storage first.');
        const data = (await response.json())[currency];
        if (!data) throw new Error('No cloud backup for this currency.');
        if (!window.confirm('Replace this currency’s local tab with the cloud backup?')) return;
        for (const key of keys) if (Object.hasOwn(data, key)) localStorage.setItem(key + currency, JSON.stringify(data[key]));
        window.location.assign(window.location.pathname + '?currency=' + currency);
      } else {
        const data = Object.fromEntries(keys.map(key => [key, JSON.parse(localStorage.getItem(key + currency) ?? 'null')]));
        const response = await fetch('/api/account', {method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({currency,data})});
        if (!response.ok) throw new Error('Sign in and configure cloud storage first.');
        const timestamp = new Date().toISOString();
        setLastBackup(timestamp);
        try { localStorage.setItem('tab-last-backup-' + currency, timestamp); } catch { /* Backup succeeded even if local metadata cannot be saved. */ }
        setMessage('Cloud backup saved.');
      }
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Cloud sync failed.'); }
    finally { setBusy(false); }
  }
  function exportData() {
    try {
      const data = Object.fromEntries(keys.map(key => [key, JSON.parse(localStorage.getItem(key + currency) ?? 'null')]));
      const url = URL.createObjectURL(new Blob([JSON.stringify({ currency, exportedAt: new Date().toISOString(), data }, null, 2)], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'the-tab-' + currency.toLowerCase() + '.json';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage('Your data export is ready.');
    } catch { setMessage('Unable to export local data.'); }
  }
  return <div className="account-settings">
    <div className="account-card">
      <div className="account-kicker">IDENTITY</div>
      <div className="account-profile">
        <div className="account-avatar" aria-hidden="true">{profile?.image ? <img src={profile.image} alt="" width={52} height={52} className="w-full h-full object-cover rounded-full" referrerPolicy="no-referrer"/> : profile?.name?.trim().charAt(0).toUpperCase() || profile?.email?.charAt(0).toUpperCase() || 'G'}</div>
        <div className="min-w-0"><h2>{profile?.name || (profile ? 'Your account' : 'Guest workspace')}</h2><p className="break-all">{profile?.email || (sessionState === 'loading' ? 'Checking session…' : sessionState === 'error' ? 'Unable to check sign-in status.' : 'Your subscriptions are saved on this device.')}</p></div>
        <span className="account-status">{sessionState === 'loading' ? 'Checking' : sessionState === 'error' ? 'Unavailable' : profile ? 'Signed in' : 'Guest'}</span>
      </div>
      <div className="account-actions">
        {sessionState === 'ready' && (profile ? <button className="account-button" onClick={() => void signOut({redirectTo:"/"})}>Sign out</button> : <button className="account-button primary" onClick={() => void signIn("google", {redirectTo:"/?currency=" + currency})}>Continue with Google</button>)}
        {sessionState === 'error' && <button className="account-button" onClick={() => window.location.reload()}>Retry connection</button>}
      </div>
      <p>Google manages your account name, email and sign-in security.</p>
    </div>
    <div className="account-card">
      <div className="account-kicker">STORAGE</div><h2>Cloud backup</h2>
      <p>Save or restore your subscriptions, renewal dates and spending history for {currency}.</p>
      <div className="account-detail"><span>Storage mode</span><strong>{profile ? 'Local + manual cloud backup' : 'Local only'}</strong></div>
      <div className="account-detail"><span>Last backup from this device</span><strong>{lastBackup ? new Date(lastBackup).toLocaleString() : 'Not recorded'}</strong></div>
      <div className="account-actions"><button className="account-button primary" disabled={!profile || busy} onClick={() => sync(false)}>{busy ? 'Working…' : 'Back up now'}</button><button className="account-button" disabled={!profile || busy} onClick={() => sync(true)}>Restore backup</button></div>
      {!profile && <p>Sign in to enable cloud backup and restore.</p>}
    </div>
    <div className="account-card">
      <div className="account-kicker">PREFERENCES</div><h2>Currency</h2><p>Each currency has its own subscription list and backup.</p>
      <div className="account-actions">{(['USD','INR'] as const).map(value => <button key={value} className={'account-button' + (currency === value ? ' primary' : '')} aria-pressed={currency === value} onClick={() => { if (value !== currency) { try { localStorage.setItem('tab-currency', value); } catch {} window.location.assign(window.location.pathname + '?currency=' + value); } }}>{value === 'USD' ? 'USD · US Dollar' : 'INR · Indian Rupee'}</button>)}</div>
    </div>
    <div className="account-card">
      <div className="account-kicker">PRIVACY</div><h2>Your data</h2><p>Export your local subscription information as JSON. No bank connection is required.</p>
      <div className="account-actions"><button id="export-data" className="account-button" onClick={exportData}>Download my data</button></div>
    </div>
    <p className="account-feedback" role="status" aria-live="polite">{message}</p>
  </div>;
}
