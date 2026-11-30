import {
  CATALOG_ITEMS,
  currency,
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  EQUIVALENCE_BENCHMARKS,
} from '../data/catalog';
import type {
  BillingFrequency,
  CategoryBreakdown,
  CategoryId,
  EquivalenceItem,
  SharedTabPayload,
  TabItem,
  TabMetrics,
  TopOffender,
  Verdict,
} from '../types/tab';

const ANNUAL_RETURN_RATE = 0.08;
const COMPOUND_YEARS = 10;

export function toMonthlyCost(price: number, frequency: BillingFrequency): number {
  if (!Number.isFinite(price) || price <= 0) return 0;
  switch (frequency) {
    case 'daily':
      // Average 22 working/habit days per month for realistic daily treats
      return price * 22;
    case 'weekly':
      return (price * 52) / 12;
    case 'monthly':
      return price;
    case 'quarterly':
      return price / 3;
    case 'yearly':
      return price / 12;
  }
}

export function formatFrequencyShort(frequency: BillingFrequency): string {
  switch (frequency) {
    case 'daily':
      return '/day';
    case 'weekly':
      return '/wk';
    case 'monthly':
      return '/mo';
    case 'quarterly':
      return '/quarter';
    case 'yearly':
      return '/yr';
  }
}

/**
 * Future value of investing a monthly recurring amount for N years
 * compounded monthly at an annual return rate (default 8% S&P historical nominal).
 */
export function calculateCompoundOpportunityCost(
  monthlyAmount: number,
  annualRate: number = ANNUAL_RETURN_RATE,
  years: number = COMPOUND_YEARS
): number {
  if (!Number.isFinite(monthlyAmount) || monthlyAmount <= 0) return 0;
  const r = annualRate / 12;
  const n = years * 12;
  return monthlyAmount * ((Math.pow(1 + r, n) - 1) / r);
}

export function classifyVerdict(
  activeItems: TabItem[],
  activeMonthly: number,
  savedMonthly: number
): Verdict {
  if (activeItems.length === 0 && savedMonthly > 0) {
    return {
      stamp: 'TOTAL CANCELLATION',
      subtitle: 'You slashed everything. Corporate retention teams are weeping.',
      code: 'REF-000-FREE',
    };
  }

  if (activeItems.length === 0) {
    return {
      stamp: 'OFF THE GRID',
      subtitle: 'Zero recurring charges. Add your real subscriptions to begin.',
      code: 'REF-000-ZERO',
    };
  }

  if (savedMonthly >= activeMonthly && savedMonthly >= (currency === 'INR' ? 1500 : 40)) {
    return {
      stamp: 'RUTHLESS AUDITOR',
      subtitle: 'Cut more than half your tab. Future-you just sent a thank-you note.',
      code: 'REF-2026-CUT',
    };
  }

  const categoryTotals: Record<CategoryId, number> = {
    streaming: 0,
    'ai-work': 0,
    'food-delivery': 0,
    fitness: 0,
    lifestyle: 0,
    gaming: 0,
    learning: 0,
    home: 0,
  };

  for (const item of activeItems) {
    categoryTotals[item.category] += toMonthlyCost(item.price, item.frequency);
  }

  const dominantCategory = CATEGORY_ORDER.reduce((best, cat) =>
    categoryTotals[cat] > categoryTotals[best] ? cat : best
  );

  if (activeMonthly >= (currency === 'INR' ? 15000 : 420)) {
    return {
      stamp: 'SILICON VALLEY PAYROLL',
      subtitle: 'You are personally funding at least three Series B growth teams.',
      code: 'REF-999-WHALE',
    };
  }

  if (activeMonthly < (currency === 'INR' ? 1500 : 45)) {
    return {
      stamp: 'FREE-TRIAL NINJA',
      subtitle: 'Lean, disciplined, and probably remembers to cancel before day 7.',
      code: 'REF-042-LEAN',
    };
  }

  if (dominantCategory === 'food-delivery' && categoryTotals['food-delivery'] >= (currency === 'INR' ? 3000 : 90)) {
    return {
      stamp: 'LITTLE TREAT ECONOMY',
      subtitle: 'Caffeine, convenience fees, and vibes account for most of this slip.',
      code: 'REF-304-TREAT',
    };
  }

  if (dominantCategory === 'ai-work' && categoryTotals['ai-work'] >= (currency === 'INR' ? 3000 : 50)) {
    return {
      stamp: 'RENTING INTELLIGENCE',
      subtitle: 'Paying monthly to outsource thinking, writing, and 2TB of screenshots.',
      code: 'REF-512-TOKEN',
    };
  }

  if (dominantCategory === 'streaming' && categoryTotals.streaming >= (currency === 'INR' ? 1000 : 55)) {
    return {
      stamp: 'AD-FREE ARISTOCRAT',
      subtitle: 'Pays a premium each month to avoid 15-second commercials and still scrolls 20 minutes.',
      code: 'REF-404-BINGE',
    };
  }

  if (dominantCategory === 'fitness' && categoryTotals.fitness >= (currency === 'INR' ? 2000 : 60)) {
    return {
      stamp: 'ASPIRATIONAL ATHLETE',
      subtitle: 'Optimistic monthly billing for the healthiest version of yourself.',
      code: 'REF-618-SWEAT',
    };
  }

  return {
    stamp: 'QUIETLY SUBSCRIBED',
    subtitle: 'Death by a dozen recurring charges you forgot existed until right now.',
    code: 'REF-2026-DRIP',
  };
}

export function calculateTabMetrics(items: TabItem[], hourlyRate: number): TabMetrics {
  const safeHourlyRate = Number.isFinite(hourlyRate) && hourlyRate > 0 ? hourlyRate : currency === 'INR' ? 375 : 25;

  const activeItems = items.filter((item) => !item.cut);
  const cutItems = items.filter((item) => item.cut);

  const activeMonthly = activeItems.reduce(
    (sum, item) => sum + toMonthlyCost(item.price, item.frequency),
    0
  );
  const savedMonthly = cutItems.reduce(
    (sum, item) => sum + toMonthlyCost(item.price, item.frequency),
    0
  );

  const grossMonthly = activeMonthly + savedMonthly;
  const activeAnnual = activeMonthly * 12;
  const grossAnnual = grossMonthly * 12;
  const savedAnnual = savedMonthly * 12;

  const activeTenYear = calculateCompoundOpportunityCost(activeMonthly);
  const savedTenYear = calculateCompoundOpportunityCost(savedMonthly);

  const workHoursPerYear = activeAnnual / safeHourlyRate;
  const workDaysPerYear = workHoursPerYear / 8;
  const savedWorkHoursPerYear = savedAnnual / safeHourlyRate;

  const categoryMap = new Map<CategoryId, { monthly: number; count: number }>();
  for (const cat of CATEGORY_ORDER) {
    categoryMap.set(cat, { monthly: 0, count: 0 });
  }

  for (const item of activeItems) {
    const entry = categoryMap.get(item.category);
    if (entry) {
      entry.monthly += toMonthlyCost(item.price, item.frequency);
      entry.count += 1;
    }
  }

  const categoryBreakdown: CategoryBreakdown[] = CATEGORY_ORDER.map((category) => {
    const entry = categoryMap.get(category)!;
    const percentage = activeMonthly > 0 ? (entry.monthly / activeMonthly) * 100 : 0;
    return {
      category,
      label: CATEGORY_LABELS[category],
      monthly: entry.monthly,
      annual: entry.monthly * 12,
      percentage,
      count: entry.count,
    };
  }).sort((a, b) => b.monthly - a.monthly);

  const verdict = classifyVerdict(activeItems, activeMonthly, savedMonthly);

  const equivalents: EquivalenceItem[] = EQUIVALENCE_BENCHMARKS.map((bench) => {
    const baseAmount = bench.basis === 'annual' ? activeAnnual : activeTenYear;
    const quantity = baseAmount / bench.unitCost;
    const formatted =
      quantity >= 10
        ? Math.round(quantity).toLocaleString('en-US')
        : quantity >= 1
          ? quantity.toFixed(1)
          : quantity > 0
            ? quantity.toFixed(2)
            : '0';
    return {
      ...bench,
      quantity,
      formatted,
    };
  });

  let topOffender: TopOffender | null = null;
  for (const item of activeItems) {
    const monthly = toMonthlyCost(item.price, item.frequency);
    if (!topOffender || monthly > topOffender.monthly) {
      topOffender = {
        id: item.id,
        name: item.name,
        monthly,
        note: item.isCustom ? undefined : CATALOG_ITEMS.find((c) => c.id === item.id)?.note,
      };
    }
  }

  return {
    activeCount: activeItems.length,
    cutCount: cutItems.length,
    activeMonthly,
    activeAnnual,
    activeTenYear,
    grossMonthly,
    grossAnnual,
    savedMonthly,
    savedAnnual,
    savedTenYear,
    workHoursPerYear,
    workDaysPerYear,
    savedWorkHoursPerYear,
    categoryBreakdown,
    verdict,
    equivalents,
    topOffender,
  };
}

export function formatCurrency(amount: number, decimals: number = 2): string {
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

/**
 * Generates an ASCII monospace receipt ready to paste in iMessage, Slack, or X.
 */
export function buildTextReceipt(
  customerName: string,
  hourlyRate: number,
  items: TabItem[],
  metrics: TabMetrics
): string {
  const width = 38;
  const line = '-'.repeat(width);
  const dbl = '='.repeat(width);
  const padRow = (left: string, right: string) => {
    const cleanLeft = left.slice(0, width - right.length - 1);
    const dots = Math.max(1, width - cleanLeft.length - right.length);
    return `${cleanLeft}${' '.repeat(dots)}${right}`;
  };

  const rows: string[] = [
    '        THE TAB — 2026 AUDIT          ',
    `CUSTOMER: ${(customerName.trim() || 'ANONYMOUS').toUpperCase()}`,
    `RATE: ${formatCurrency(hourlyRate, 0)}/HR`,
    line,
  ];

  if (items.length === 0) {
    rows.push('  (NO SUBSCRIPTIONS RECORDED)         ');
  } else {
    for (const item of items) {
      const monthly = formatCurrency(toMonthlyCost(item.price, item.frequency));
      const prefix = item.cut ? '[CUT] ' : '';
      rows.push(padRow(`${prefix}${item.name.toUpperCase()}`, monthly));
    }
  }

  rows.push(
    line,
    padRow('MONTHLY BURN', formatCurrency(metrics.activeMonthly)),
    padRow('ANNUAL TOTAL', formatCurrency(metrics.activeAnnual)),
    padRow('10-YR OPPORTUNITY (8%)', formatCurrency(metrics.activeTenYear, 0)),
    padRow('WORK TIME / YEAR', `${metrics.workDaysPerYear.toFixed(1)} DAYS`)
  );

  if (metrics.savedMonthly > 0) {
    rows.push(
      line,
      padRow('SLASHED SAVINGS / YR', formatCurrency(metrics.savedAnnual)),
      padRow('10-YR RECLAIMED', formatCurrency(metrics.savedTenYear, 0))
    );
  }

  rows.push(
    dbl,
    `VERDICT: ${metrics.verdict.stamp}`,
    metrics.verdict.subtitle,
    dbl
  );

  return rows.join('\n');
}

const VALID_FREQUENCIES = new Set<BillingFrequency>([
  'daily',
  'weekly',
  'monthly',
  'quarterly',
  'yearly',
]);
const VALID_CATEGORIES = new Set<CategoryId>(CATEGORY_ORDER);

/**
 * Compact URL search parameter serializer so users can share their exact receipt link.
 * Format:
 * - n: customer name
 * - r: hourly rate
 * - i: comma-separated catalog entries `<id>[:price][:x]` (where `:x` means cut)
 * - c: pipe-separated custom items `name~price~freq~cat~cut`
 */
export function encodeShareParams(payload: SharedTabPayload): string {
  const params = new URLSearchParams();
  params.set('currency', currency);
  const trimmedName = payload.name.trim();
  if (trimmedName) params.set('n', trimmedName.slice(0, 32));
  if (Number.isFinite(payload.hourlyRate) && payload.hourlyRate > 0) {
    params.set('r', String(Math.round(payload.hourlyRate)));
  }

  const catalogById = new Map(CATALOG_ITEMS.map((c) => [c.id, c]));
  const stdTokens: string[] = [];
  const customTokens: string[] = [];

  for (const item of payload.items) {
    const catalogMatch = catalogById.get(item.id);
    if (catalogMatch && !item.isCustom) {
      const priceChanged = Math.abs(item.price - catalogMatch.price) > 0.005;
      const parts = [item.id];
      if (priceChanged) parts.push(item.price.toFixed(2));
      if (item.cut) parts.push('x');
      stdTokens.push(parts.join(':'));
    } else {
      const safeName = item.name.replace(/[~|]/g, '').slice(0, 40);
      customTokens.push(
        [
          safeName,
          item.price.toFixed(2),
          item.frequency,
          item.category,
          item.cut ? '1' : '0',
        ].join('~')
      );
    }
  }

  if (stdTokens.length > 0) params.set('i', stdTokens.join(','));
  if (customTokens.length > 0) params.set('c', customTokens.join('|'));

  return params.toString();
}

export function decodeShareParams(search: string): SharedTabPayload | null {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  if (!params.has('i') && !params.has('c') && !params.has('n') && !params.has('r')) {
    return null;
  }

  const catalogById = new Map(CATALOG_ITEMS.map((c) => [c.id, c]));
  const name = (params.get('n') ?? '').slice(0, 32);
  const rawRate = Number(params.get('r'));
  const hourlyRate = Number.isFinite(rawRate) && rawRate > 0 && rawRate <= (currency === 'INR' ? 500000 : 5000) ? rawRate : currency === 'INR' ? 480 : 32;

  const items: TabItem[] = [];
  const seenIds = new Set<string>();

  const rawStd = params.get('i');
  if (rawStd) {
    for (const token of rawStd.split(',')) {
      if (!token) continue;
      const parts = token.split(':');
      const id = parts[0];
      const match = catalogById.get(id);
      if (!match || seenIds.has(id)) continue;

      let price = match.price;
      let cut = false;
      for (const extra of parts.slice(1)) {
        if (extra === 'x') {
          cut = true;
        } else {
          const parsed = Number(extra);
          if (Number.isFinite(parsed) && parsed > 0 && parsed <= (currency === 'INR' ? 1000000 : 10000)) {
            price = parsed;
          }
        }
      }

      seenIds.add(id);
      items.push({
        id: match.id,
        name: match.name,
        category: match.category,
        price,
        frequency: match.frequency,
        cut,
      });
    }
  }

  const rawCustom = params.get('c');
  if (rawCustom) {
    let idx = 0;
    for (const token of rawCustom.split('|')) {
      const [cName, cPrice, cFreq, cCat, cCut] = token.split('~');
      const parsedPrice = Number(cPrice);
      if (
        !cName ||
        !Number.isFinite(parsedPrice) ||
        parsedPrice <= 0 ||
        parsedPrice > (currency === 'INR' ? 1000000 : 10000)
      ) {
        continue;
      }
      const frequency: BillingFrequency = VALID_FREQUENCIES.has(cFreq as BillingFrequency)
        ? (cFreq as BillingFrequency)
        : 'monthly';
      const category: CategoryId = VALID_CATEGORIES.has(cCat as CategoryId)
        ? (cCat as CategoryId)
        : 'lifestyle';

      items.push({
        id: `custom-shared-${idx++}`,
        name: cName.slice(0, 40),
        category,
        price: parsedPrice,
        frequency,
        cut: cCut === '1',
        isCustom: true,
      });
    }
  }

  return { name, hourlyRate, items };
}

export function itemsFromPresetIds(itemIds: string[]): TabItem[] {
  const byId = new Map(CATALOG_ITEMS.map((item) => [item.id, item]));
  const result: TabItem[] = [];
  for (const id of itemIds) {
    const found = byId.get(id);
    if (found) {
      result.push({
        id: found.id,
        name: found.name,
        category: found.category,
        price: found.price,
        frequency: found.frequency,
        cut: false,
      });
    }
  }
  return result;
}
