import { currency } from '../data/catalog';
import { Receipt, Share2, Volume2, VolumeX } from 'lucide-react';

interface HeaderProps {
  onShare: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

export function Header({ onShare, muted, onToggleMute }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-ink/85 backdrop-blur-md border-b border-line">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-6">
        <a href="#top" className="flex items-center gap-2.5 shrink-0" aria-label="The Tab — home">
          <span className="grid place-items-center w-8 h-8 rounded-md bg-lime text-ink -rotate-6">
            <Receipt className="w-[18px] h-[18px]" strokeWidth={2.6} aria-hidden="true" />
          </span>
          <span className="font-display text-2xl tracking-wide text-paper leading-none pt-0.5">
            THE TAB
          </span>
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 text-sm font-semibold text-mute"
        >
          <a href="#receipt-section" className="hover:text-lime transition-colors">
            Receipt
          </a>
          <a href="#catalog" className="hover:text-lime transition-colors">
            Catalog
          </a>
          <a href="#reality-check" className="hover:text-lime transition-colors">
            Reality check
          </a>
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <select aria-label="Currency" value={currency} className="h-10 rounded-md border border-line bg-ink text-paper px-1 sm:px-2 text-xs font-bold" onChange={(event) => {
            const next = event.target.value;
            localStorage.setItem("tab-currency", next);
            const url = new URL(window.location.href);
            url.search = "";
            url.searchParams.set("currency", next);
            window.location.assign(url.toString());
          }}>
            <option value="USD">$ USD</option>
            <option value="INR">₹ INR</option>
          </select>
          <button
            type="button"
            onClick={onToggleMute}
            aria-pressed={muted}
            aria-label={muted ? 'Turn sound effects on' : 'Mute sound effects'}
            title={muted ? 'Sound off' : 'Sound on'}
            className="grid place-items-center w-10 h-10 rounded-md border border-line text-mute hover:text-paper hover:border-mute transition-colors cursor-pointer"
          >
            {muted ? (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={onShare}
            className="inline-flex items-center gap-2 pl-4 pr-4.5 h-10 text-sm font-bold text-ink bg-lime rounded-md hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime transition cursor-pointer whitespace-nowrap"
          >
            <Share2 className="w-4 h-4 shrink-0" strokeWidth={2.6} aria-hidden="true" />
            <span>
              Share<span className="hidden sm:inline"> my receipt</span>
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
