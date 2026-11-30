import { useRef, useState, type FormEvent } from 'react';
import {
  Check,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Gamepad2,
  Home,
  Plus,
  Scissors,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  Tv,
  UtensilsCrossed,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  CATALOG_ITEMS,
  currency,
  currencySymbol,
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  CATEGORY_TAGLINES,
} from '../data/catalog';
import type { BillingFrequency, CategoryId, TabItem } from '../types/tab';
import {
  formatCurrency,
  formatFrequencyShort,
  toMonthlyCost,
} from '../utils/tabCalculator';

const CATEGORY_ICONS: Record<CategoryId, LucideIcon> = {
  streaming: Tv,
  'ai-work': Sparkles,
  'food-delivery': UtensilsCrossed,
  fitness: Dumbbell,
  lifestyle: ShoppingBag,
  gaming: Gamepad2,
  learning: BookOpen,
  home: Home,
};

interface CatalogPanelProps {
  selectedItems: TabItem[];
  onToggleCatalogItem: (catalogId: string) => void;
  onSelectMany: (catalogIds: string[]) => void;
  onClearAll: () => void;
  onUpdateItemPrice: (itemId: string, newPrice: number) => void;
  onUpdateItemCycle: (itemId: string, cycle: BillingFrequency) => void;
  onRemoveCustomItem: (itemId:string)=>void;
  onReviewReceipt: () => void;
  onAddCustomItem: (item: {
    name: string;
    price: number;
    frequency: BillingFrequency;
    category: CategoryId;
    renewalDate?:string;
    color?:string;
  }) => void;
}

export function CatalogPanel({
  selectedItems,
  onToggleCatalogItem,
  onSelectMany,
  onClearAll,
  onUpdateItemPrice,
  onUpdateItemCycle,
  onRemoveCustomItem,
  onReviewReceipt,
  onAddCustomItem,
}: CatalogPanelProps) {
  const [activeCategory, setActiveCategory] = useState<'all' | CategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'catalog' | 'price-desc' | 'price-asc' | 'name'>('catalog');
  const categoryScroller = useRef<HTMLDivElement>(null);
  const [showCustomForm, setShowCustomForm] = useState(false);

  const [customName, setCustomName] = useState('');
  const [customPrice, setCustomPrice] = useState('');
  const [customFrequency, setCustomFrequency] = useState<BillingFrequency>('monthly');
  const [customCategory, setCustomCategory] = useState<CategoryId>('lifestyle');
  const [customRenewalDate,setCustomRenewalDate]=useState('');
  const [customColor,setCustomColor]=useState('#D4FF4F');
  const [formError, setFormError] = useState('');

  const selectedById = new Map(selectedItems.map((item) => [item.id, item]));

  const filteredCatalog = CATALOG_ITEMS.filter((item) => {
    const matchesCategory = activeCategory === 'all' || item.category === activeCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.note.toLowerCase().includes(q) ||
      CATEGORY_LABELS[item.category].toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  }).sort((a, b) => {
    const price = (entry: typeof a) => {
      const selected = selectedById.get(entry.id);
      return toMonthlyCost(selected?.price ?? entry.price, selected?.frequency ?? entry.frequency);
    };
    if (sortOrder === 'price-desc') return price(b) - price(a);
    if (sortOrder === 'price-asc') return price(a) - price(b);
    if (sortOrder === 'name') return a.name.localeCompare(b.name);
    return 0;
  });

  const selectedMonthly = selectedItems
    .filter((i) => !i.cut)
    .reduce((sum, i) => sum + toMonthlyCost(i.price, i.frequency), 0);
  const selectedCountByCategory = new Map<CategoryId, number>();
  for (const item of selectedItems) {
    selectedCountByCategory.set(item.category, (selectedCountByCategory.get(item.category) ?? 0) + 1);
  }
  const visibleCategories = CATEGORY_ORDER.filter(
    (cat) =>
      (activeCategory === 'all' || activeCategory === cat) &&
      filteredCatalog.some((item) => item.category === cat)
  );

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = customName.trim();
    const parsedPrice = Number(customPrice);

    if (!trimmed) {
      setFormError('Enter a subscription or habit name.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setFormError('Enter a valid amount greater than zero.');
      return;
    }
    if (parsedPrice > (currency === 'INR' ? 1000000 : 10000)) {
      setFormError(`Amount must be ${formatCurrency(currency === 'INR' ? 1000000 : 10000, 0)} or less.`);
      return;
    }

    onAddCustomItem({
      name: trimmed,
      price: parsedPrice,
      frequency: customFrequency,
      category: customCategory,
      renewalDate:customRenewalDate||undefined,
      color:customColor,
    });

    setCustomName('');
    setCustomPrice('');
    setCustomFrequency('monthly');
    setCustomCategory('lifestyle');
    setCustomRenewalDate('');
    setCustomColor('#D4FF4F');
    setFormError('');
    setShowCustomForm(false);
  };

  return (
    <section id="catalog" aria-labelledby="catalog-heading" className="min-w-0">
      <div>
        
        <h2 id="catalog-heading" className="font-sans text-xl font-semibold text-paper">
          Browse services
        </h2>
        <p className="text-base text-mute mt-3 max-w-lg leading-relaxed">
          Select a service to add it to your tab. You can adjust its price.
        </p>

        <div className="mt-6 flex flex-wrap items-stretch gap-3">
          <div className="px-5 py-3 bg-ink-2 border-2 border-line rounded-lg">
            <div className="font-display text-4xl leading-none text-lime tabular-nums">
              {selectedItems.length}
              <span className="text-mute text-2xl"> / {CATALOG_ITEMS.length}</span>
            </div>
            <div className="mt-1 text-[11px] font-bold tracking-[0.14em] uppercase text-mute">
              on your tab · {formatCurrency(selectedMonthly)}/mo
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowCustomForm((prev) => !prev);
              setFormError('');
            }}
            aria-expanded={showCustomForm}
            className="inline-flex items-center gap-2 px-5 text-sm font-bold text-paper bg-ink-2 border-2 border-dashed border-line rounded-lg hover:border-lime hover:text-lime focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime transition-colors whitespace-nowrap cursor-pointer min-h-[68px]"
          >
            {showCustomForm ? (
              <>
                <X className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Close form</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Add custom subscription</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Collapsible validated custom item form */}
      {showCustomForm && (
        <form
          onSubmit={handleCustomSubmit}
          noValidate
          className="mt-5 p-5 bg-ink-2 border border-lime/60 rounded-lg"
        >
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-5">
              <label
                htmlFor="custom-item-name"
                className="block text-xs font-semibold text-mute mb-1.5"
              >
                Subscription or habit name
              </label>
              <input
                id="custom-item-name"
                type="text"
                value={customName}
                onChange={(e) => {
                  setCustomName(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="e.g., Matcha Club or Car Wash"
                maxLength={40}
                className="w-full px-3 py-2 text-sm bg-ink border border-line rounded-md text-paper placeholder:text-mute/60 focus:outline-none focus:border-lime"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="custom-item-price"
                className="block text-xs font-semibold text-mute mb-1.5"
              >
                Price ({currencySymbol})
              </label>
              <input
                id="custom-item-price"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                value={customPrice}
                onChange={(e) => {
                  setCustomPrice(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="14.99"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-ink border border-line rounded-md text-paper placeholder:text-mute/60 focus:outline-none focus:border-lime"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="custom-item-frequency"
                className="block text-xs font-semibold text-mute mb-1.5"
              >
                Cycle
              </label>
              <select
                id="custom-item-frequency"
                value={customFrequency}
                onChange={(e) => setCustomFrequency(e.target.value as BillingFrequency)}
                className="w-full px-2.5 py-2 text-sm bg-ink border border-line rounded-md text-paper focus:outline-none focus:border-lime"
              >
                <option value="daily">Daily (22d/mo)</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>

            <div className="sm:col-span-3">
              <label
                htmlFor="custom-item-category"
                className="block text-xs font-semibold text-mute mb-1.5"
              >
                Category
              </label>
              <select
                id="custom-item-category"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value as CategoryId)}
                className="w-full px-2.5 py-2 text-sm bg-ink border border-line rounded-md text-paper focus:outline-none focus:border-lime"
              >
                {CATEGORY_ORDER.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 mt-4">
            <label className="text-sm">Next renewal date<input type="date" className="pro-input" value={customRenewalDate} onChange={event=>setCustomRenewalDate(event.target.value)}/></label>
            <label className="text-sm">Logo tile colour<input type="color" className="block mt-2 w-16 h-10 cursor-pointer" value={customColor} onChange={event=>setCustomColor(event.target.value)}/></label>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div role="alert" aria-live="polite" className="text-sm text-stamp font-semibold">
              {formError}
            </div>
            <button
              type="submit"
              className="px-4 h-10 text-sm font-bold text-ink bg-lime rounded-md hover:brightness-95 transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              Add subscription
            </button>
          </div>
        </form>
      )}

      {selectedItems.some(item=>item.isCustom)&&<section className="mt-8" aria-label="Custom subscriptions"><h3 className="font-display text-3xl mb-4">YOUR CUSTOM ITEMS</h3><div className="grid grid-cols-1 md:grid-cols-2 gap-3">{selectedItems.filter(item=>item.isCustom).map(item=><article key={item.id} className="pro-panel"><div className="flex items-center gap-3 mb-4"><span className="grid place-items-center rounded-lg w-12 h-12 text-ink font-bold" style={{background:item.color||'#D4FF4F'}}>{item.name.trim().slice(0,2).toUpperCase()}</span><strong>{item.name}</strong></div><div className="flex flex-wrap gap-3 items-center"><label className="text-sm">Price<input type="number" min=".01" step=".5" className="pro-input max-w-28" value={item.price} onChange={event=>{const amount=Number(event.target.value);if(Number.isFinite(amount)&&amount>0)onUpdateItemPrice(item.id,amount);}}/></label><label className="text-sm">Cycle<select className="pro-input" value={item.frequency} onChange={event=>onUpdateItemCycle(item.id,event.target.value as BillingFrequency)}><option value="monthly">Monthly</option><option value="quarterly">Quarterly</option><option value="yearly">Yearly</option><option value="weekly">Weekly</option><option value="daily">Daily</option></select></label><button className="account-button self-end" onClick={()=>onRemoveCustomItem(item.id)} aria-label={'Remove '+item.name}><Trash2 size={17}/> Remove</button></div></article>)}</div></section>}

      {/* Sticky filter bar */}
      <div className="mt-6 py-3 border-b border-line">
        <div className="flex flex-col gap-3">
          <div className="category-scroll-shell">
          <button type="button" className="category-arrow" aria-label="Scroll categories left" onClick={() => categoryScroller.current?.scrollBy({left:-280,behavior:'smooth'})}><ChevronLeft size={19}/></button>
          <div
            ref={categoryScroller}
            role="group"
            aria-label="Filter catalog by category"
            className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-0.5 flex-1 min-w-0"
          >
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              aria-pressed={activeCategory === 'all'}
              className={`inline-flex items-center gap-2 px-3.5 h-10 text-[13px] font-bold rounded-full border-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeCategory === 'all'
                  ? 'bg-lime text-ink border-lime'
                  : 'bg-ink-2 text-paper border-line hover:border-mute'
              }`}
            >
              All
              <span className="font-mono text-[11px] opacity-70">{CATALOG_ITEMS.length}</span>
            </button>
            {CATEGORY_ORDER.map((cat) => {
              const Icon = CATEGORY_ICONS[cat];
              const picked = selectedCountByCategory.get(cat) ?? 0;
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-2 px-3.5 h-10 text-[13px] font-bold rounded-full border-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-lime text-ink border-lime'
                      : 'bg-ink-2 text-paper border-line hover:border-mute'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" strokeWidth={2.4} aria-hidden="true" />
                  {CATEGORY_LABELS[cat]}
                  {picked > 0 && (
                    <span
                      className={`grid place-items-center min-w-5 h-5 px-1 rounded-full font-mono text-[11px] ${
                        active ? 'bg-ink text-lime' : 'bg-lime text-ink'
                      }`}
                    >
                      {picked}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <button type="button" className="category-arrow" aria-label="Scroll categories right" onClick={() => categoryScroller.current?.scrollBy({left:280,behavior:'smooth'})}><ChevronRight size={19}/></button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[160px]">
              <Search
                className="w-4 h-4 text-mute absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor="catalog-search" className="sr-only">
                Search subscriptions
              </label>
              <input
                id="catalog-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search anything…"
                className="w-full pl-9 pr-3 h-10 text-sm bg-ink-2 border-2 border-line rounded-full text-paper placeholder:text-mute/60 focus:outline-none focus:border-lime"
              />
            </div>
            <label className="sr-only" htmlFor="catalog-sort">Sort services</label>
            <select id="catalog-sort" value={sortOrder} onChange={event => setSortOrder(event.target.value as typeof sortOrder)} className="h-10 px-3 text-sm rounded-full border-2 border-line bg-ink-2 text-paper">
              <option value="catalog">Featured</option><option value="price-desc">Price: high first</option><option value="price-asc">Price: low first</option><option value="name">Name A–Z</option>
            </select>
            <button
              type="button"
              onClick={() => onSelectMany(filteredCatalog.map((item) => item.id))}
              disabled={filteredCatalog.length === 0}
              className="h-10 px-3.5 text-xs font-bold text-ink bg-paper rounded-full hover:brightness-95 transition whitespace-nowrap cursor-pointer disabled:opacity-40"
              title="Add every item currently shown to your receipt"
            >
              Select all shown
            </button>
            <button
              type="button"
              onClick={() => { if (window.confirm("Remove all subscriptions from your tab?")) onClearAll(); }}
              disabled={selectedItems.length === 0}
              className="inline-flex items-center gap-1.5 h-10 px-3.5 text-xs font-bold text-stamp border-2 border-stamp/50 rounded-full hover:bg-stamp hover:text-ink transition-colors whitespace-nowrap cursor-pointer disabled:opacity-30 disabled:pointer-events-none"
              title="Remove everything from your receipt"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Clear
            </button>
          </div>
        </div>
      </div>

      {/* Catalog sections */}
      {filteredCatalog.length === 0 ? (
        <div className="mt-8 py-14 px-6 text-center bg-ink-2 border-2 border-line rounded-xl">
          <p className="font-display text-3xl text-paper">NOTHING MATCHES.</p>
          <p className="text-sm text-mute mt-2">
            Clear your search, or use &ldquo;Add something I pay for&rdquo; to ring up anything else.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-8">
          {visibleCategories.map((cat) => {
            const Icon = CATEGORY_ICONS[cat];
            const catItems = filteredCatalog.filter((item) => item.category === cat);
            const picked = catItems.filter((item) => selectedById.has(item.id)).length;
            const catMonthly = catItems.reduce((sum, item) => {
              const entry = selectedById.get(item.id);
              return entry && !entry.cut
                ? sum + toMonthlyCost(entry.price, entry.frequency)
                : sum;
            }, 0);

            return (
              <div key={cat} id={`cat-${cat}`}>
                <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 mb-5">
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="grid place-items-center w-9 h-9 rounded-lg bg-ink-3 text-mute shrink-0">
                      <Icon className="w-5 h-5" strokeWidth={2.2} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-sans text-xl font-semibold text-paper leading-tight">
                        {CATEGORY_LABELS[cat]}
                      </h3>
                      <p className="text-sm text-mute mt-1.5">{CATEGORY_TAGLINES[cat]}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-display text-3xl text-lime tabular-nums leading-none">
                      {formatCurrency(catMonthly)}
                      <span className="text-sm text-mute font-sans font-bold">/mo</span>
                    </div>
                    <div className="text-[11px] font-bold tracking-[0.14em] uppercase text-mute mt-1">
                      {picked} of {catItems.length} picked
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                  {catItems.map((item) => {
                    const activeEntry = selectedById.get(item.id);
                    const isSelected = Boolean(activeEntry);
                    const isCut = Boolean(activeEntry?.cut);
                    const currentPrice = activeEntry ? activeEntry.price : item.price;
                    const monthlyEq = toMonthlyCost(currentPrice, activeEntry?.frequency ?? item.frequency);
                    const bigSpender = false;

                    return (
                      <div
                        key={item.id}
                        className={`relative flex flex-col rounded-xl border-2 transition-all duration-150 ${
                          isCut
                            ? 'bg-ink border-line border-dashed'
                            : isSelected
                              ? 'bg-ink-3 border-lime shadow-[5px_5px_0_0_rgba(200,255,46,0.9)] -translate-y-0.5'
                              : 'bg-ink-2 border-line hover:border-mute hover:-translate-y-0.5'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onToggleCatalogItem(item.id)}
                          aria-pressed={isSelected}
                          className="group w-full flex-1 flex flex-col text-left p-5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-lime rounded-xl"
                        >
                          <div className="flex items-start gap-4">
                            <span
                              aria-hidden="true"
                              className={`grid place-items-center w-14 h-14 rounded-xl font-display text-2xl text-ink shrink-0 transition-transform ${
                                isSelected && !isCut ? '-rotate-3 scale-105' : ''
                              } ${isCut ? 'opacity-30 grayscale' : ''}`}
                              style={{ backgroundColor: item.color }}
                            >
                              {item.mark}
                            </span>

                            <div className="min-w-0 flex-1 pr-8">
                              <div
                                className={`text-lg font-bold leading-tight ${
                                  isCut
                                    ? 'line-through decoration-stamp decoration-2 text-mute'
                                    : 'text-paper'
                                }`}
                              >
                                {item.name}
                              </div>
                              <p className="mt-1 text-[13px] italic text-mute leading-snug">
                                “{item.note}”
                              </p>
                            </div>
                          </div>

                          <div className="mt-auto pt-5 flex w-full items-end justify-between gap-3">
                            <div>
                              <div className="font-display text-4xl leading-none tabular-nums text-paper">
                                {formatCurrency(monthlyEq)}
                                <span className="font-sans text-sm font-bold text-mute ml-1">
                                  /mo
                                </span>
                              </div>
                              {(activeEntry?.frequency ?? item.frequency) !== 'monthly' && (
                                <div className="mt-1.5 font-mono text-[11px] text-mute tabular-nums">
                                  billed {formatCurrency(currentPrice)}
                                  {formatFrequencyShort(activeEntry?.frequency ?? item.frequency)}
                                </div>
                              )}
                            </div>

                            <div className="flex flex-col items-end gap-1.5">
                              {bigSpender && !isCut && (
                                <span className="px-2 py-0.5 text-[10px] font-bold tracking-[0.12em] uppercase text-stamp border border-stamp rounded-sm -rotate-2">
                                  Big spender
                                </span>
                              )}
                              <span
                                className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-xs font-bold border-2 transition-colors ${
                                  isCut
                                    ? 'bg-stamp border-stamp text-ink'
                                    : isSelected
                                      ? 'bg-lime border-lime text-ink'
                                      : 'border-line text-paper group-hover:border-lime'
                                }`}
                              >
                                {isCut ? (
                                  <>
                                    <Scissors className="w-3.5 h-3.5" strokeWidth={2.6} />
                                    Slashed
                                  </>
                                ) : isSelected ? (
                                  <>
                                    <Check className="w-3.5 h-3.5" strokeWidth={3.2} />
                                    On my tab
                                  </>
                                ) : (
                                  <>
                                    <Plus className="w-3.5 h-3.5" strokeWidth={3} />
                                    Add
                                  </>
                                )}
                              </span>
                            </div>
                          </div>
                        </button>

                        {isSelected && activeEntry && (
                          <div className="px-5 pb-4 pt-3 border-t border-line flex items-center justify-between gap-3">
                            <label
                              htmlFor={`price-${item.id}`}
                              className="text-xs text-mute whitespace-nowrap"
                            >
                              Your price ({formatFrequencyShort(activeEntry.frequency).replace('/', 'per ')})
                            </label>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-xs text-mute">{currencySymbol}</span>
                              <input
                                id={`price-${item.id}`}
                                type="number"
                                inputMode="decimal"
                                step="0.50"
                                min="0.01"
                                max={currency === 'INR' ? 1000000 : 10000}
                                value={activeEntry.price}
                                onChange={(e) => {
                                  const next = Number(e.target.value);
                                  if (Number.isFinite(next) && next > 0 && next <= (currency === 'INR' ? 1000000 : 10000)) {
                                    onUpdateItemPrice(item.id, next);
                                  }
                                }}
                                className="w-24 px-2 py-1.5 text-right font-mono text-sm tabular-nums bg-ink border border-line rounded text-paper focus:outline-none focus:border-lime"
                              />
                            </div>
                            <select aria-label={'Billing cycle for ' + item.name} value={activeEntry.frequency} onChange={event => onUpdateItemCycle(item.id,event.target.value as BillingFrequency)} className="max-w-[105px] rounded-md border border-line bg-ink text-paper text-xs px-2 py-2">
                              <option value="monthly">Monthly</option><option value="quarterly">Quarterly</option><option value="yearly">Yearly</option><option value="weekly">Weekly</option><option value="daily">Daily</option>
                            </select>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
      <div className="catalog-summary" role="status" aria-live="polite"><div><strong>{selectedItems.filter(item=>!item.cut).length} / {CATALOG_ITEMS.length}</strong><span>{formatCurrency(selectedMonthly)}/mo</span></div><button type="button" className="workspace-primary" onClick={onReviewReceipt}>Review receipt</button></div>
    </section>
  );
}
