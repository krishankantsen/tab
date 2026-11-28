import { CATALOG_ITEMS } from '../data/catalog';
import { formatCurrency, formatFrequencyShort } from '../utils/tabCalculator';

/** Scrolling lime band of real-looking charges. Purely decorative. */
export function Marquee() {
  const line = CATALOG_ITEMS.map((item) => (
    <span key={item.id} className="inline-flex items-center gap-5 shrink-0">
      <span>{item.name.toUpperCase()}</span>
      <span className="font-mono text-[0.62em] font-bold tracking-normal opacity-70">
        {formatCurrency(item.price)}
        {formatFrequencyShort(item.frequency)}
      </span>
      <span aria-hidden="true">✱</span>
    </span>
  ));

  return (
    <div
      aria-hidden="true"
      className="bg-lime text-ink border-y-2 border-ink overflow-hidden select-none"
    >
      <div className="flex w-max animate-marquee font-display text-xl sm:text-2xl tracking-wide py-2 gap-5">
        <div className="flex items-center gap-5 pr-5">{line}</div>
        <div className="flex items-center gap-5 pr-5">{line}</div>
      </div>
    </div>
  );
}
