import { useMemo, type MouseEvent } from 'react';
import {
  Check,
  Copy,
  Download,
  Link2,
  Loader2,
  RotateCcw,
  Scissors,
  Share2,
  Trash2,
} from 'lucide-react';
import type { TabItem, TabMetrics } from '../types/tab';
import { formatCurrency, toMonthlyCost } from '../utils/tabCalculator';

export type CopiedState = 'idle' | 'link' | 'text' | 'png' | 'share';

interface ThermalReceiptProps {
  customerName: string;
  hourlyRate: number;
  items: TabItem[];
  metrics: TabMetrics;
  /** Changing this value makes the receipt print out of the slot again. */
  printKey: number;
  onToggleCutItem: (itemId: string, origin?: { x: number; y: number }) => void;
  onRemoveItem: (itemId: string) => void;
  onRestoreAllCuts: () => void;
  onShare: () => void;
  onPostToX: () => void;
  onDownloadPng: () => void;
  onCopyShareLink: () => void;
  onCopyTextReceipt: () => void;
  copiedState: CopiedState;
  busy: boolean;
  /** User-recorded price increases (not externally verified provider hikes). */
  hikedIds?: string[];
}

function SerratedEdge({ position }: { position: 'top' | 'bottom' }) {
  const teeth = 28;
  const width = 420;
  const toothW = width / teeth;
  const height = 10;

  let path = position === 'top' ? `M 0 ${height} ` : `M 0 0 `;
  for (let i = 0; i < teeth; i++) {
    const midX = (i + 0.5) * toothW;
    const endX = (i + 1) * toothW;
    path +=
      position === 'top'
        ? `L ${midX.toFixed(2)} 0 L ${endX.toFixed(2)} ${height} `
        : `L ${midX.toFixed(2)} ${height} L ${endX.toFixed(2)} 0 `;
  }
  path += 'Z';

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className="w-full h-2.5 block text-paper fill-current"
    >
      <path d={path} />
    </svg>
  );
}

function ReceiptBarcode({ seed }: { seed: string }) {
  const bars = useMemo(() => {
    const result: { x: number; w: number }[] = [];
    let x = 0;
    let idx = 0;
    while (x < 270) {
      const code = seed.charCodeAt(idx % seed.length) + idx * 11;
      const w = (code % 3) + 1;
      const gap = ((code >> 2) % 3) + 1.5;
      result.push({ x, w });
      x += w + gap;
      idx++;
    }
    return result;
  }, [seed]);

  return (
    <svg
      viewBox="0 0 272 36"
      aria-hidden="true"
      className="w-full max-w-[260px] h-9 mx-auto text-ink fill-current"
    >
      {bars.map((bar, index) => (
        <rect key={index} x={bar.x} y={0} width={bar.w} height={36} />
      ))}
    </svg>
  );
}

export function ThermalReceipt({
  customerName,
  hourlyRate,
  items,
  metrics,
  printKey,
  onToggleCutItem,
  onRemoveItem,
  onRestoreAllCuts,
  onShare,
  onPostToX,
  onDownloadPng,
  onCopyShareLink,
  onCopyTextReceipt,
  copiedState,
  busy,
  hikedIds = [],
}: ThermalReceiptProps) {
  const todayLabel = useMemo(
    () =>
      new Date()
        .toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
        .toUpperCase(),
    []
  );

  const barcodeSeed = `${metrics.verdict.code}-${Math.round(metrics.activeMonthly * 100)}-${items.length}`;

  const slash = (itemId: string) => (e: MouseEvent<HTMLElement>) =>
    onToggleCutItem(itemId, { x: e.clientX, y: e.clientY });

  const secondaryBtn =
    'inline-flex items-center justify-center gap-2 px-3 h-10 text-xs font-bold text-paper bg-ink-2 border border-line rounded-md hover:border-mute hover:bg-ink-3 transition-colors whitespace-nowrap cursor-pointer';

  return (
    <aside
      id="receipt-section"
      aria-label="Live subscription thermal receipt"
      className="lg:sticky lg:top-20 scroll-mt-20"
    >
      {/* Hint row */}
      <div className="flex items-center justify-between gap-3 mb-3 min-h-8">
        <p className="flex items-center gap-2 text-sm font-semibold text-paper">
          <Scissors
            className={`w-4 h-4 text-stamp shrink-0 ${metrics.cutCount === 0 ? 'animate-wiggle' : ''}`}
            strokeWidth={2.4}
            aria-hidden="true"
          />
          {metrics.cutCount === 0
            ? 'Click any line to slash it'
            : metrics.activeCount === 0
              ? 'Everything slashed. Respect.'
              : 'Keep slashing. Watch the total.'}
        </p>
        {metrics.cutCount > 0 && (
          <button
            type="button"
            onClick={onRestoreAllCuts}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-mute hover:text-paper transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Restore {metrics.cutCount}</span>
          </button>
        )}
      </div>

      {/* Printer */}
      <div className="relative">
        <div
          aria-hidden="true"
          className="relative z-10 mx-1 h-4 rounded-full bg-ink-3 border border-line shadow-[0_6px_14px_rgba(0,0,0,0.5)]"
        >
          <span className="absolute right-4 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-lime animate-blink" />
          <span className="absolute inset-x-5 top-1/2 -translate-y-1/2 h-[3px] rounded bg-ink" />
        </div>

        <div className="-mt-2 pt-2" style={{ clipPath: 'inset(0 -48px -72px -48px)' }}>
          <div key={printKey} className="print-in">
            <div
              data-testid="thermal-receipt"
              className="drop-shadow-[0_22px_34px_rgba(0,0,0,0.55)]"
            >
              <SerratedEdge position="top" />

              <div className="thermal-paper px-6 py-5 font-mono text-ink">
                {/* Header */}
                <div className="text-center pb-3.5 border-b border-dashed border-[#a39c82]">
                  <div className="text-xl font-bold tracking-[0.18em]">THE TAB</div>
                  <div className="text-[11px] text-[#6b6552] mt-0.5 tracking-wider">
                    2026 DIGITAL LIFE AUDIT
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-[#4a4636] tabular-nums">
                    <span className="truncate max-w-[200px]">
                      NAME: {(customerName.trim() || 'GUEST').toUpperCase()}
                    </span>
                    <span className="shrink-0">{todayLabel}</span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between text-[11px] text-[#4a4636] tabular-nums">
                    <span>WAGE: {formatCurrency(hourlyRate, 0)}/HR</span>
                    <span>
                      {metrics.activeCount} ACTIVE
                      {metrics.cutCount > 0 ? ` · ${metrics.cutCount} CUT` : ''}
                    </span>
                  </div>
                </div>

                {/* Line items */}
                <div className="py-3 border-b border-dashed border-[#a39c82]">
                  <div className="flex items-center justify-between text-[10px] font-semibold tracking-wider text-[#8a836b] mb-2">
                    <span>ITEM</span>
                    <span>MONTHLY</span>
                  </div>

                  {items.length === 0 ? (
                    <div
                      data-testid="empty-receipt"
                      className="py-6 text-center text-xs text-[#6b6552] space-y-1"
                    >
                      <p className="font-bold text-ink">NO CHARGES RECORDED</p>
                      <p>Pick items from the catalog to print your tab.</p>
                    </div>
                  ) : (
                    <ul className="space-y-0.5" aria-label="Receipt line items">
                      {items.map((item) => {
                        const monthly = toMonthlyCost(item.price, item.frequency);
                        return (
                          <li
                            key={item.id}
                            className="flex items-center justify-between gap-1 text-xs leading-relaxed"
                          >
                            <button
                              type="button"
                              onClick={slash(item.id)}
                              aria-label={
                                item.cut
                                  ? `Restore ${item.name} to active tab`
                                  : `Slash ${item.name} from tab`
                              }
                              className="cursor-scissors flex-1 min-w-0 flex items-center justify-between gap-2 text-left py-1 px-1.5 -mx-1.5 rounded transition-colors hover:bg-stamp/10 focus-visible:outline-2 focus-visible:outline-stamp"
                            >
                              <span
                                className={`truncate uppercase tracking-tight ${
                                  item.cut ? 'slashed text-[#a39c82]' : 'text-ink'
                                }`}
                              >
                                {item.name}
                                {hikedIds.includes(item.id) && !item.cut && <span className="ml-1 text-[9px] font-bold text-stamp border border-stamp px-1 whitespace-nowrap">PRICE HIKE*</span>}
                              </span>
                              <span
                                className={`tabular-nums shrink-0 font-medium ${
                                  item.cut ? 'slashed text-[#a39c82]' : 'text-ink'
                                }`}
                              >
                                {formatCurrency(monthly)}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.id)}
                              aria-label={`Remove ${item.name}`}
                              title="Remove from receipt"
                              className="shrink-0 p-1.5 rounded text-[#a39c82] hover:text-ink hover:bg-ink/5 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  {hikedIds.length > 0 && <p className="text-[9px] text-[#6b6552] pt-2">* Flagged after a price you changed increased.</p>}
                </div>

                {/* Totals */}
                <div className="py-4 border-b border-dashed border-[#a39c82] space-y-2 tabular-nums">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-bold tracking-wide">MONTHLY BURN</span>
                    <span data-testid="monthly-burn" className="text-xl font-bold">
                      {formatCurrency(metrics.activeMonthly)}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between text-xs text-[#3a3628]">
                    <span>ANNUAL TOTAL</span>
                    <span data-testid="annual-total" className="font-semibold">
                      {formatCurrency(metrics.activeAnnual)}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between text-xs text-stamp">
                    <span className="font-bold">10-YR COST (8% INV)</span>
                    <span data-testid="ten-year-cost" className="font-bold">
                      {formatCurrency(metrics.activeTenYear, 0)}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between text-xs text-[#4a4636] pt-1">
                    <span>WORK TIME / YEAR</span>
                    <span data-testid="work-days" className="font-medium">
                      {metrics.workDaysPerYear.toFixed(1)} DAYS ({Math.round(metrics.workHoursPerYear)}H)
                    </span>
                  </div>
                </div>

                {/* Biggest offender */}
                {metrics.topOffender && metrics.activeCount > 1 && (
                  <div
                    data-testid="top-offender"
                    className="py-3.5 border-b border-dashed border-[#a39c82]"
                  >
                    <div className="text-[10px] font-semibold tracking-wider text-[#8a836b]">
                      BIGGEST OFFENDER
                    </div>
                    <div className="mt-1 flex items-baseline justify-between gap-3 text-xs font-bold tabular-nums">
                      <span className="truncate uppercase">{metrics.topOffender.name}</span>
                      <span className="shrink-0">
                        {formatCurrency(metrics.topOffender.monthly)}/MO
                      </span>
                    </div>
                    {metrics.topOffender.note && (
                      <p className="mt-0.5 text-[11px] italic text-[#6b6552] leading-snug">
                        “{metrics.topOffender.note}”
                      </p>
                    )}
                  </div>
                )}

                {/* Reclaimed savings */}
                {metrics.savedMonthly > 0 && (
                  <div
                    data-testid="savings-block"
                    className="animate-pop py-3.5 border-b border-dashed border-[#a39c82] space-y-1.5 tabular-nums text-[#15803D]"
                  >
                    <div className="flex items-baseline justify-between text-xs font-bold">
                      <span>SAVED BY CUTTING ({metrics.cutCount})</span>
                      <span data-testid="saved-annual">
                        +{formatCurrency(metrics.savedAnnual)}/YR
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between text-[11px]">
                      <span>10-YR WEALTH RECLAIMED</span>
                      <span className="font-semibold">+{formatCurrency(metrics.savedTenYear, 0)}</span>
                    </div>
                    <div className="flex items-baseline justify-between text-[11px]">
                      <span>WORK HOURS RECLAIMED</span>
                      <span className="font-semibold">
                        +{Math.round(metrics.savedWorkHoursPerYear)} HRS/YR
                      </span>
                    </div>
                  </div>
                )}

                {/* Verdict stamp */}
                <div className="pt-7 pb-5 text-center border-b border-dashed border-[#a39c82]">
                  <div
                    key={metrics.verdict.stamp}
                    className="stamp-slam inline-block border-[3px] border-stamp p-[3px] text-stamp"
                    style={{ ['--stamp-delay' as string]: printKey > 0 ? '0.9s' : '0s' }}
                  >
                    <div className="border border-stamp px-4 py-1.5">
                      <span
                        data-testid="verdict-stamp"
                        className="text-[15px] font-bold tracking-[0.12em] whitespace-nowrap"
                      >
                        {metrics.verdict.stamp}
                      </span>
                    </div>
                  </div>
                  <p className="mt-3.5 text-[11px] leading-relaxed text-[#4a4636] max-w-[30ch] mx-auto">
                    {metrics.verdict.subtitle}
                  </p>
                </div>

                {/* Barcode */}
                <div className="pt-5 text-center">
                  <ReceiptBarcode seed={barcodeSeed} />
                  <div className="mt-2.5 text-[10px] tracking-[0.16em] text-[#8a836b]">
                    {metrics.verdict.code} · KEEP FOR YOUR RECORDS
                  </div>
                </div>
              </div>

              <SerratedEdge position="bottom" />
            </div>
          </div>
        </div>
      </div>

      {/* Share */}
      <div className="mt-5 space-y-2.5">
        <button
          type="button"
          onClick={onShare}
          disabled={busy}
          className="btn-hard w-full inline-flex items-center justify-center gap-2.5 h-13 px-4 text-base font-bold text-ink bg-paper border-2 border-ink rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime cursor-pointer disabled:opacity-70 disabled:cursor-progress"
        >
          {busy ? (
            <>
              <Loader2 className="w-5 h-5 shrink-0 animate-spin" aria-hidden="true" />
              <span>Printing your story card…</span>
            </>
          ) : copiedState === 'share' ? (
            <>
              <Check className="w-5 h-5 shrink-0" strokeWidth={3} aria-hidden="true" />
              <span>Done. Go post it.</span>
            </>
          ) : (
            <>
              <Share2 className="w-5 h-5 shrink-0" strokeWidth={2.6} aria-hidden="true" />
              <span>Share my receipt</span>
            </>
          )}
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={onPostToX} className={secondaryBtn}>
            <span aria-hidden="true" className="font-bold text-sm leading-none">
              𝕏
            </span>
            <span>Post to X</span>
          </button>
          <button type="button" onClick={onDownloadPng} className={secondaryBtn}>
            {copiedState === 'png' ? (
              <>
                <Check className="w-3.5 h-3.5 text-lime shrink-0" aria-hidden="true" />
                <span>Saved</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Story PNG</span>
              </>
            )}
          </button>
          <button type="button" onClick={onCopyShareLink} className={secondaryBtn}>
            {copiedState === 'link' ? (
              <>
                <Check className="w-3.5 h-3.5 text-lime shrink-0" aria-hidden="true" />
                <span>Link copied</span>
              </>
            ) : (
              <>
                <Link2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Copy link</span>
              </>
            )}
          </button>
          <button type="button" onClick={onCopyTextReceipt} className={secondaryBtn}>
            {copiedState === 'text' ? (
              <>
                <Check className="w-3.5 h-3.5 text-lime shrink-0" aria-hidden="true" />
                <span>Text copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Copy text slip</span>
              </>
            )}
          </button>
        </div>
      </div>
    </aside>
  );
}
