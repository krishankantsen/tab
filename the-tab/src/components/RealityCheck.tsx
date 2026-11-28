import { Car, Home, Plane, Utensils, type LucideIcon } from 'lucide-react';
import type { TabMetrics } from '../types/tab';
import { formatCurrency } from '../utils/tabCalculator';

interface RealityCheckProps {
  metrics: TabMetrics;
  hourlyRate: number;
}

const EQUIVALENT_ICONS: Record<string, LucideIcon> = {
  'tokyo-flights': Plane,
  'nice-dinners': Utensils,
  'rent-months': Home,
  'used-miata': Car,
};

export function RealityCheck({ metrics, hourlyRate }: RealityCheckProps) {
  return (
    <section
      id="reality-check"
      aria-labelledby="reality-check-heading"
      className="mt-20 pt-14 border-t border-line scroll-mt-20"
    >
      <p className="text-[11px] font-bold tracking-[0.16em] text-lime uppercase">Reality check</p>
      <h2
        id="reality-check-heading"
        className="text-5xl sm:text-7xl text-paper mt-2 leading-[0.92] max-w-3xl text-balance"
      >
        THAT MONEY HAD <span className="text-stamp">OTHER PLANS.</span>
      </h2>
      <p className="text-base text-mute mt-4 max-w-xl leading-relaxed">
        Small charges feel invisible until you price them in things you would actually remember.
      </p>

      {/* Equivalents */}
      <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.equivalents.map((eq, i) => {
          const Icon = EQUIVALENT_ICONS[eq.id] ?? Plane;
          return (
            <div
              key={eq.id}
              className={`p-5 border-2 border-line rounded-lg bg-ink-2 flex flex-col justify-between min-h-[200px] ${
                i % 2 === 0 ? 'lg:-rotate-[0.6deg]' : 'lg:rotate-[0.6deg]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="text-[11px] font-semibold tracking-wide uppercase text-mute leading-snug">
                  {eq.basis === 'annual' ? 'Every year' : 'In 10 years, invested'}
                  <span className="block font-mono normal-case tracking-normal tabular-nums mt-0.5">
                    at {formatCurrency(eq.unitCost, 0)} each
                  </span>
                </div>
                <Icon className="w-6 h-6 text-lime shrink-0" strokeWidth={2} aria-hidden="true" />
              </div>
              <div className="mt-6">
                <div className="font-display text-6xl text-paper tabular-nums leading-none">
                  {eq.formatted}
                </div>
                <div className="mt-2 text-sm font-semibold text-paper/80">{eq.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Breakdown + time cost */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-7 bg-ink-2 border-2 border-line rounded-lg">
          <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-line">
            <h3 className="text-2xl text-paper">WHERE IT LEAKS</h3>
            <span className="font-mono text-xs text-mute tabular-nums">
              {formatCurrency(metrics.activeMonthly)}/mo active
            </span>
          </div>

          {metrics.activeCount === 0 ? (
            <p className="py-8 text-sm text-mute">
              Add some subscriptions to see which category takes the biggest bite.
            </p>
          ) : (
            <ul className="mt-5 space-y-5">
              {metrics.categoryBreakdown
                .filter((cat) => cat.count > 0)
                .map((cat, i) => (
                  <li key={cat.category}>
                    <div className="flex items-baseline justify-between gap-4 text-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-bold text-paper truncate">{cat.label}</span>
                        <span className="text-xs text-mute">
                          {cat.count} {cat.count === 1 ? 'item' : 'items'}
                        </span>
                      </div>
                      <div className="font-mono text-xs tabular-nums text-paper/80 shrink-0">
                        {formatCurrency(cat.monthly)}/mo · {Math.round(cat.percentage)}%
                      </div>
                    </div>
                    <div className="mt-2 h-3 w-full bg-ink rounded-sm overflow-hidden border border-line">
                      <div
                        className={`h-full transition-all duration-500 ${i === 0 ? 'bg-lime' : 'bg-paper/55'}`}
                        style={{
                          width: `${Math.max(cat.percentage > 0 ? 2 : 0, cat.percentage)}%`,
                        }}
                      />
                    </div>
                  </li>
                ))}
            </ul>
          )}
        </div>

        <div className="lg:col-span-5 p-6 sm:p-7 bg-lime text-ink rounded-lg flex flex-col justify-between border-2 border-ink shadow-[6px_6px_0_0_#fff7de]">
          <div>
            <p className="text-[11px] font-bold tracking-[0.16em] uppercase opacity-70">
              Time cost
            </p>
            <h3 className="text-4xl sm:text-5xl mt-1 leading-[0.95]">YOUR INVISIBLE WORK WEEK</h3>
            <p className="mt-4 text-[15px] leading-relaxed font-medium">
              At <span className="font-mono font-bold">{formatCurrency(hourlyRate, 0)}/hr</span>,
              you work{' '}
              <span className="font-mono font-bold">
                {metrics.workDaysPerYear.toFixed(1)} full days
              </span>{' '}
              ({Math.round(metrics.workHoursPerYear)} hours) a year for nothing but these charges.
            </p>
          </div>

          <div className="mt-6 pt-5 border-t-2 border-ink/20 space-y-2.5 text-sm">
            <div className="flex items-baseline justify-between tabular-nums">
              <span className="opacity-70">Per day, every day</span>
              <span className="font-mono font-bold">
                {formatCurrency(metrics.activeAnnual / 365)}
              </span>
            </div>
            <div className="flex items-baseline justify-between tabular-nums">
              <span className="opacity-70">5 years, uninvested</span>
              <span className="font-mono font-bold">
                {formatCurrency(metrics.activeAnnual * 5, 0)}
              </span>
            </div>
            <div className="flex items-baseline justify-between tabular-nums">
              <span className="opacity-70">10 years at 8%</span>
              <span className="font-mono font-bold text-[#c2200a]">
                {formatCurrency(metrics.activeTenYear, 0)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
