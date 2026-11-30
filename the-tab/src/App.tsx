import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownRight, RotateCcw, Scissors } from 'lucide-react';
import { CATALOG_ITEMS, PRESET_PROFILES, currency, currencySymbol } from './data/catalog';
import { BurnTicker } from './components/BurnTicker';
import { CatalogPanel } from './components/CatalogPanel';
import { Header } from './components/Header';
import { Marquee } from './components/Marquee';
import { RealityCheck } from './components/RealityCheck';
import { StatsStrip } from './components/StatsStrip';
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

export default function App() {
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
    setItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, price: newPrice } : item))
    );
  };

  const handleAddCustomItem = (custom: {
    name: string;
    price: number;
    frequency: BillingFrequency;
    category: CategoryId;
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

  const inputClass =
    'w-full px-3.5 h-11 text-[15px] bg-ink-2 border-2 border-line rounded-md text-paper placeholder:text-mute/60 focus:outline-none focus:border-lime transition-colors';

  return (
    <div id="top" className="min-h-screen text-paper">
      <Header onShare={handleShare} muted={muted} onToggleMute={handleToggleMute} />
      <Marquee />
      {currency === "INR" && <p className="text-center text-xs text-mute px-4 py-2">Indian prices are editable estimates; each currency has its own saved tab.</p>}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 pb-32 lg:pb-20">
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
                href="#receipt-section"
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

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_430px] gap-x-12 gap-y-14 items-start">
          <div className="min-w-0">
            {/* Hero */}
            <section aria-labelledby="hero-heading">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-block -rotate-2 px-2.5 py-1 bg-paper text-ink text-[11px] font-bold tracking-[0.12em] uppercase">
                  No sign-up · No bank link
                </span>
                <span className="text-[11px] font-bold tracking-[0.16em] text-mute uppercase">
                  2026 edition
                </span>
              </div>

              <h1
                id="hero-heading"
                className="mt-4 text-[56px] leading-[0.98] sm:text-8xl xl:text-[112px] text-paper text-balance"
              >
                SEE WHAT YOUR DIGITAL LIFE{' '}
                <span className="inline-block bg-lime text-ink px-2.5 -rotate-1 sm:px-3">
                  ACTUALLY
                </span>{' '}
                COSTS.
              </h1>

              <p className="mt-5 text-base sm:text-lg text-mute max-w-xl leading-relaxed">
                Pick your subscriptions and daily habits. We print the receipt. You slash what you
                can live without, then show your friends the damage.
              </p>

              <div className="mt-6">
                <BurnTicker annual={metrics.activeAnnual} />
              </div>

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

              <StatsStrip metrics={metrics} />
            </section>

            <div className="mt-16 pt-12 border-t border-line">
              <CatalogPanel
                selectedItems={items}
                onToggleCatalogItem={handleToggleCatalogItem}
                onSelectMany={handleSelectMany}
                onClearAll={handleClearAll}
                onUpdateItemPrice={handleUpdateItemPrice}
                onAddCustomItem={handleAddCustomItem}
              />
            </div>
          </div>

          <div className="min-w-0 lg:row-start-1 lg:col-start-2">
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
            />
          </div>
        </div>

        <RealityCheck metrics={metrics} hourlyRate={hourlyRate} />
        <SavingsLab items={items} monthly={metrics.activeMonthly} saved={metrics.savedMonthly} hourlyRate={hourlyRate} />
      </main>

      <footer className="border-t border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28 lg:pb-8 flex flex-wrap items-center justify-between gap-4 text-xs text-mute">
          <span className="font-display text-xl tracking-wide text-paper">THE TAB</span>
          <span>Runs entirely in your browser. We never see your list.</span>
          <span>10-year figures assume 8% annual compounding. Math, not financial advice.</span>
        </div>
      </footer>

      {/* Mobile: live total + jump to receipt */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-20 bg-ink/95 backdrop-blur-md border-t border-line px-4 py-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="font-display text-3xl leading-none text-lime tabular-nums">
            {formatCurrency(metrics.activeAnnual, 0)}
            <span className="text-base text-paper ml-1">/YEAR</span>
          </div>
          <div className="text-[11px] text-mute mt-1 truncate">
            {metrics.activeCount} active · {metrics.verdict.stamp}
          </div>
        </div>
        <a
          href="#receipt-section"
          className="inline-flex items-center gap-1.5 px-4 h-11 text-sm font-bold text-ink bg-lime rounded-md whitespace-nowrap shrink-0"
        >
          <span>See receipt</span>
          <ArrowDownRight className="w-4 h-4" strokeWidth={2.8} aria-hidden="true" />
        </a>
      </div>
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
            {active.map(item => <div key={item.id} className="grid grid-cols-[minmax(0,1fr)_72px] gap-2 items-center">
              <label htmlFor={'uses-' + item.id} className="text-sm truncate">{item.name}</label>
              <input id={'uses-' + item.id} className={field} type="number" min="0" max="1000" value={uses[item.id] ?? ''} placeholder="Uses" onChange={e => setUses(prev => ({ ...prev, [item.id]: Math.min(1000, Math.max(0, Number(e.target.value) || 0)) }))} />
              <p className="col-span-2 text-xs text-mute">{uses[item.id] > 0 ? formatCurrency(toMonthlyCost(item.price, item.frequency) / uses[item.id]) + ' per use' : uses[item.id] === 0 ? 'Unused — consider cancelling' : 'Enter monthly usage'}</p>
            </div>)}
          </div>
        </article>
      </div>
    </section>
  );
}
