import { currency, currencySymbol } from '../data/catalog';
import { useEffect, useState } from 'react';

interface BurnTickerProps {
  annual: number;
}

const SECONDS_PER_YEAR = 365 * 24 * 60 * 60;

/** Year-to-date total with a live-ticking fourth decimal. Real math, slot-machine feel. */
export function BurnTicker({ annual }: BurnTickerProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, []);

  const yearStart = new Date(new Date(now).getFullYear(), 0, 1).getTime();
  const elapsedSeconds = (now - yearStart) / 1000;
  const spent = (annual / SECONDS_PER_YEAR) * elapsedSeconds;

  const [whole, fraction] = spent.toFixed(4).split('.');
  const wholeFormatted = Number(whole).toLocaleString(currency === 'INR' ? 'en-IN' : 'en-US');

  return (
    <div
      className="inline-flex items-center gap-3 pl-3.5 pr-4 py-2.5 rounded-full border border-line bg-ink-2"
      role="status"
      aria-label={`Spent so far this year: ${wholeFormatted} ${currency}`}
    >
      <span className="relative flex w-2.5 h-2.5" aria-hidden="true">
        <span className="absolute inset-0 rounded-full bg-stamp animate-blink" />
        <span className="relative w-2.5 h-2.5 rounded-full bg-stamp" />
      </span>
      <span className="text-[11px] font-bold tracking-[0.14em] text-mute uppercase">
        Spent since Jan 1
      </span>
      <span className="font-mono text-base sm:text-lg font-bold tabular-nums text-paper">
        {currencySymbol}{wholeFormatted}
        <span className="text-stamp">.{fraction}</span>
      </span>
    </div>
  );
}
