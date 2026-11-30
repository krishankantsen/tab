export type BillingFrequency = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';

export type CategoryId =
  | 'streaming'
  | 'ai-work'
  | 'food-delivery'
  | 'fitness'
  | 'lifestyle'
  | 'gaming'
  | 'learning'
  | 'home';

export interface CatalogItem {
  id: string;
  name: string;
  /** 1-2 letter monogram shown on the card tile. */
  mark: string;
  /** Tile background colour (hex). */
  color: string;
  category: CategoryId;
  price: number;
  frequency: BillingFrequency;
  note: string;
}

export interface TabItem {
  id: string;
  name: string;
  category: CategoryId;
  price: number;
  frequency: BillingFrequency;
  cut: boolean;
  isCustom?: boolean;
  /** Optional custom tile colour, never used to recolour the site palette. */
  color?: string;
  /** Optional initial date; ongoing date edits are kept in the renewal store. */
  renewalDate?: string;
}

export interface PresetProfile {
  id: string;
  name: string;
  description: string;
  hourlyRate: number;
  itemIds: string[];
}

export interface CategoryBreakdown {
  category: CategoryId;
  label: string;
  monthly: number;
  annual: number;
  percentage: number;
  count: number;
}

export interface Verdict {
  stamp: string;
  subtitle: string;
  code: string;
}

export interface EquivalenceItem {
  id: string;
  label: string;
  unitCost: number;
  unitLabel: string;
  basis: 'annual' | 'tenYear';
  quantity: number;
  formatted: string;
}

export interface TopOffender {
  id: string;
  name: string;
  monthly: number;
  /** Deadpan one-liner from the catalog, when the item came from it. */
  note?: string;
}

export interface TabMetrics {
  activeCount: number;
  cutCount: number;
  activeMonthly: number;
  activeAnnual: number;
  activeTenYear: number;
  grossMonthly: number;
  grossAnnual: number;
  savedMonthly: number;
  savedAnnual: number;
  savedTenYear: number;
  workHoursPerYear: number;
  workDaysPerYear: number;
  savedWorkHoursPerYear: number;
  categoryBreakdown: CategoryBreakdown[];
  verdict: Verdict;
  equivalents: EquivalenceItem[];
  topOffender: TopOffender | null;
}

export interface SharedTabPayload {
  name: string;
  hourlyRate: number;
  items: TabItem[];
}
