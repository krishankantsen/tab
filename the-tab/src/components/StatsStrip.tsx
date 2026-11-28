import { useCountUp } from '../hooks/useCountUp';
import type { TabMetrics } from '../types/tab';
import { formatCurrency } from '../utils/tabCalculator';

interface StatsStripProps {
  metrics: TabMetrics;
}

function BigStat({
  label,
  value,
  caption,
  tone,
}: {
  label: string;
  value: string;
  caption: string;
  tone: 'lime' | 'paper' | 'stamp';
}) {
  const color = tone === 'lime' ? 'text-lime' : tone === 'stamp' ? 'text-stamp' : 'text-paper';
  return (
    <div className="min-w-0">
      <div className="text-[11px] font-bold tracking-[0.16em] text-mute uppercase">{label}</div>
      <div
        className={`font-display leading-[0.95] tabular-nums mt-1.5 text-[44px] sm:text-6xl xl:text-7xl ${color}`}
      >
        {value}
      </div>
      <div className="mt-1.5 text-xs sm:text-[13px] text-mute leading-snug">{caption}</div>
    </div>
  );
}

export function StatsStrip({ metrics }: StatsStripProps) {
  const annual = useCountUp(metrics.activeAnnual);
  const days = useCountUp(metrics.workDaysPerYear);
  const tenYear = useCountUp(metrics.activeTenYear);
  const yearShare = (metrics.workHoursPerYear / 2080) * 100;

  return (
    <section aria-label="Your totals" className="mt-9">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-7">
        <BigStat
          label="Every year"
          value={formatCurrency(annual, 0)}
          caption={`${formatCurrency(metrics.activeAnnual / 365)} a day, whether you open the apps or not`}
          tone="lime"
        />
        <BigStat
          label="Workdays to pay for it"
          value={days.toFixed(1)}
          caption={`${yearShare.toFixed(1)}% of a full-time working year, gone`}
          tone="paper"
        />
        <BigStat
          label="10 years, invested"
          value={formatCurrency(tenYear, 0)}
          caption="what the same money becomes at 8% a year"
          tone="stamp"
        />
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 pt-5 border-t border-line">
        <span className="text-[11px] font-bold tracking-[0.16em] text-mute uppercase">
          Your verdict
        </span>
        <span
          key={metrics.verdict.stamp}
          className="animate-pop inline-block -rotate-1 border-2 border-stamp text-stamp px-3 py-1 font-display text-xl sm:text-2xl tracking-wide"
          data-testid="verdict-chip"
        >
          {metrics.verdict.stamp}
        </span>
        <span className="text-sm text-mute max-w-md">{metrics.verdict.subtitle}</span>
      </div>
    </section>
  );
}
