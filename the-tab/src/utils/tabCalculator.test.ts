import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTextReceipt,
  calculateCompoundOpportunityCost,
  calculateTabMetrics,
  classifyVerdict,
  decodeShareParams,
  encodeShareParams,
  itemsFromPresetIds,
  toMonthlyCost,
} from './tabCalculator';
import type { TabItem } from '../types/tab';
import { currency } from '../data/catalog';

// Verdict thresholds are region-specific; keep the same purchasing-power scenario.
const priceScale = currency === 'INR' ? 100 : 1;

test('toMonthlyCost normalizes all billing frequencies accurately', () => {
  assert.equal(toMonthlyCost(10, 'monthly'), 10);
  assert.equal(toMonthlyCost(120, 'yearly'), 10);
  assert.equal(toMonthlyCost(90, 'quarterly'), 30);
  assert.ok(Math.abs(toMonthlyCost(12, 'weekly') - 52) < 0.001);
  assert.equal(toMonthlyCost(5, 'daily'), 110); // 22 habit days/month
  assert.equal(toMonthlyCost(-5, 'monthly'), 0);
});

test('calculateCompoundOpportunityCost matches standard future value formula', () => {
  // $100/mo for 10 years at 8% compounded monthly = ~$18,294.60
  const fv = calculateCompoundOpportunityCost(100, 0.08, 10);
  assert.ok(Math.abs(fv - 18294.6) < 0.5, `Expected ~18294.60, got ${fv}`);
  assert.equal(calculateCompoundOpportunityCost(0), 0);
});

test('calculateTabMetrics separates active burn from cut savings and computes work days', () => {
  const items: TabItem[] = [
    {
      id: 'netflix',
      name: 'Netflix Ad-Free',
      category: 'streaming',
      price: 20 * priceScale,
      frequency: 'monthly',
      cut: false,
    },
    {
      id: 'gym-standard',
      name: 'Local Gym',
      category: 'fitness',
      price: 60 * priceScale,
      frequency: 'monthly',
      cut: true,
    },
  ];

  const metrics = calculateTabMetrics(items, 20 * priceScale);
  assert.equal(metrics.activeCount, 1);
  assert.equal(metrics.cutCount, 1);
  assert.equal(metrics.activeMonthly, 20 * priceScale);
  assert.equal(metrics.activeAnnual, 240 * priceScale);
  assert.equal(metrics.savedMonthly, 60 * priceScale);
  assert.equal(metrics.savedAnnual, 720 * priceScale);
  assert.equal(metrics.grossMonthly, 80 * priceScale);
  assert.equal(metrics.workHoursPerYear, 12);
  assert.equal(metrics.workDaysPerYear, 1.5);
  assert.equal(metrics.savedWorkHoursPerYear, 36);
  assert.equal(metrics.verdict.stamp, 'RUTHLESS AUDITOR');
});

test('classifyVerdict handles empty, whale, ruthless auditor, and category archetypes', () => {
  assert.equal(classifyVerdict([], 0, 0).stamp, 'OFF THE GRID');
  assert.equal(classifyVerdict([], 0, 50).stamp, 'TOTAL CANCELLATION');

  const aiItems: TabItem[] = [
    {
      id: 'ai-chat-pro',
      name: 'AI Chat Pro',
      category: 'ai-work',
      price: 60 * priceScale,
      frequency: 'monthly',
      cut: false,
    },
  ];
  assert.equal(classifyVerdict(aiItems, 60 * priceScale, 0).stamp, 'RENTING INTELLIGENCE');

  const whaleItems: TabItem[] = [
    {
      id: 'custom',
      name: 'Everything',
      category: 'lifestyle',
      price: 450 * priceScale,
      frequency: 'monthly',
      cut: false,
    },
  ];
  assert.equal(classifyVerdict(whaleItems, 450 * priceScale, 0).stamp, 'SILICON VALLEY PAYROLL');
});

test('encodeShareParams and decodeShareParams round-trip standard, edited, cut, and custom items', () => {
  const payload = {
    name: 'Jordan',
    hourlyRate: 45,
    items: [
      {
        id: 'netflix',
        name: 'Netflix Ad-Free',
        category: 'streaming' as const,
        price: 22.99,
        frequency: 'monthly' as const,
        cut: true,
      },
      {
        id: 'spotify',
        name: 'Spotify Premium',
        category: 'streaming' as const,
        price: 11.99,
        frequency: 'monthly' as const,
        cut: false,
      },
      {
        id: 'custom-1',
        name: 'Matcha Club',
        category: 'food-delivery' as const,
        price: 18.5,
        frequency: 'weekly' as const,
        cut: false,
        isCustom: true,
      },
    ],
  };

  const encoded = encodeShareParams(payload);
  const decoded = decodeShareParams(`?${encoded}`);

  assert.ok(decoded !== null);
  assert.equal(decoded.name, 'Jordan');
  assert.equal(decoded.hourlyRate, 45);
  assert.equal(decoded.items.length, 3);

  const netflix = decoded.items.find((i) => i.id === 'netflix');
  assert.ok(netflix);
  assert.equal(netflix.price, 22.99);
  assert.equal(netflix.cut, true);

  const matcha = decoded.items.find((i) => i.name === 'Matcha Club');
  assert.ok(matcha);
  assert.equal(matcha.price, 18.5);
  assert.equal(matcha.frequency, 'weekly');
  assert.equal(matcha.category, 'food-delivery');
  assert.equal(matcha.isCustom, true);
});

test('buildTextReceipt includes customer name, items, totals, and verdict', () => {
  const items = itemsFromPresetIds(['netflix', 'spotify']);
  const metrics = calculateTabMetrics(items, 32);
  const text = buildTextReceipt('Maya', 32, items, metrics);

  assert.ok(text.includes('CUSTOMER: MAYA'));
  assert.ok(text.includes('NETFLIX AD-FREE'));
  assert.ok(text.includes('MONTHLY BURN'));
  assert.ok(text.includes(`VERDICT: ${metrics.verdict.stamp}`));
});
