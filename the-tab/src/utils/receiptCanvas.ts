import type { TabItem, TabMetrics } from '../types/tab';
import { formatCurrency, toMonthlyCost } from './tabCalculator';

/**
 * Share-card renderer. Produces a 1080-wide, Story-format (9:16) PNG:
 *   big "$X / YEAR" hook on top -> tilted thermal receipt -> "print yours" call to action.
 */

const INK = '#0C0C0E';
const PAPER = '#FFF7DE';
const LIME = '#C8FF2E';
const STAMP = '#FF3B1D';
const MONO = '"IBM Plex Mono", ui-monospace, Menlo, monospace';
const DISPLAY = 'Anton, Impact, "Arial Narrow Bold", sans-serif';

const CARD_W = 1080;
const CARD_MIN_H = 1920;
const MAX_ROWS = 9;

const RECEIPT_W = 440; // logical receipt width
const LAYER_SCALE = 3; // crispness for the offscreen receipt
const TOOTH_H = 9;
const TOOTH_W = 14;

export interface ShareCardInput {
  customerName: string;
  hourlyRate: number;
  items: TabItem[];
  metrics: TabMetrics;
}

function newCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width);
  canvas.height = Math.ceil(height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is not available');
  return [canvas, ctx];
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let current = '';
  for (const word of text.split(' ')) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/** The receipt's printed content on a transparent, deliberately tall layer. Returns used height. */
function drawReceiptLayer(input: ShareCardInput): { canvas: HTMLCanvasElement; height: number } {
  const { customerName, hourlyRate, items, metrics } = input;
  const [canvas, ctx] = newCanvas(RECEIPT_W * LAYER_SCALE, 1700 * LAYER_SCALE);
  ctx.scale(LAYER_SCALE, LAYER_SCALE);

  const left = 28;
  const right = RECEIPT_W - 28;
  const center = RECEIPT_W / 2;
  let y = 44;

  const dashed = () => {
    ctx.save();
    ctx.strokeStyle = '#9a927a';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    ctx.stroke();
    ctx.restore();
  };
  const row = (
    label: string,
    value: string,
    opts: { size?: number; weight?: number; color?: string; gap?: number } = {}
  ) => {
    const { size = 12, weight = 500, color = INK, gap = 22 } = opts;
    ctx.font = `${weight} ${size}px ${MONO}`;
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.fillText(label, left, y);
    ctx.textAlign = 'right';
    ctx.fillText(value, right, y);
    y += gap;
  };

  // Header
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = `700 26px ${MONO}`;
  ctx.fillText('THE TAB', center, y);
  y += 20;
  ctx.fillStyle = '#6b6552';
  ctx.font = `500 11px ${MONO}`;
  ctx.fillText('2026 DIGITAL LIFE AUDIT', center, y);
  y += 28;

  const date = new Date()
    .toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
    .toUpperCase();
  const name = (customerName.trim() || 'GUEST').toUpperCase().slice(0, 20);
  row(`NAME: ${name}`, date, { size: 11, weight: 400, color: '#4a4636', gap: 17 });
  row(`WAGE: ${formatCurrency(hourlyRate, 0)}/HR`, `${metrics.activeCount} ACTIVE`, {
    size: 11,
    weight: 400,
    color: '#4a4636',
    gap: 16,
  });
  dashed();
  y += 24;

  // Line items: biggest offenders first, remainder collapsed
  const sorted = items
    .map((item) => ({ item, monthly: toMonthlyCost(item.price, item.frequency) }))
    .sort((a, b) => b.monthly - a.monthly);
  const shown = sorted.length > MAX_ROWS ? sorted.slice(0, MAX_ROWS - 1) : sorted;
  const hidden = sorted.length > MAX_ROWS ? sorted.slice(MAX_ROWS - 1) : [];

  ctx.font = `600 10px ${MONO}`;
  ctx.fillStyle = '#8a836b';
  ctx.textAlign = 'left';
  ctx.fillText('ITEM', left, y);
  ctx.textAlign = 'right';
  ctx.fillText('MONTHLY', right, y);
  y += 20;

  if (sorted.length === 0) {
    ctx.font = `500 12px ${MONO}`;
    ctx.fillStyle = '#6b6552';
    ctx.textAlign = 'center';
    ctx.fillText('NO CHARGES RECORDED', center, y);
    y += 24;
  }

  for (const { item, monthly } of shown) {
    const label = item.name.toUpperCase().slice(0, 24);
    ctx.font = `500 13px ${MONO}`;
    ctx.fillStyle = item.cut ? '#a39c82' : INK;
    ctx.textAlign = 'left';
    ctx.fillText(label, left, y);
    ctx.textAlign = 'right';
    ctx.fillText(formatCurrency(monthly), right, y);
    if (item.cut) {
      ctx.save();
      ctx.strokeStyle = STAMP;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(left - 2, y - 4.5);
      ctx.lineTo(right + 2, y - 4.5);
      ctx.stroke();
      ctx.restore();
    }
    y += 24;
  }
  if (hidden.length > 0) {
    const hiddenTotal = hidden.reduce((sum, h) => sum + h.monthly, 0);
    row(`+ ${hidden.length} MORE CHARGES`, formatCurrency(hiddenTotal), {
      size: 12,
      color: '#6b6552',
      gap: 24,
    });
  }

  y += 4;
  dashed();
  y += 28;

  // Totals
  row('MONTHLY BURN', formatCurrency(metrics.activeMonthly), { size: 16, weight: 700, gap: 28 });
  row('ANNUAL TOTAL', formatCurrency(metrics.activeAnnual), { size: 13, gap: 23 });
  row('10-YR COST (8% INV)', formatCurrency(metrics.activeTenYear, 0), {
    size: 13,
    weight: 700,
    color: STAMP,
    gap: 23,
  });
  row(
    'WORK TIME / YEAR',
    `${metrics.workDaysPerYear.toFixed(1)} DAYS (${Math.round(metrics.workHoursPerYear)}H)`,
    { size: 12, color: '#4a4636', gap: 22 }
  );

  // Biggest offender callout
  if (metrics.topOffender && metrics.activeCount > 1) {
    y += 4;
    dashed();
    y += 22;
    ctx.font = `600 10px ${MONO}`;
    ctx.fillStyle = '#8a836b';
    ctx.textAlign = 'left';
    ctx.fillText('BIGGEST OFFENDER', left, y);
    y += 19;
    row(metrics.topOffender.name.toUpperCase().slice(0, 22), `${formatCurrency(metrics.topOffender.monthly)}/MO`, {
      size: 13,
      weight: 700,
      gap: 18,
    });
    if (metrics.topOffender.note) {
      ctx.font = `italic 400 11px ${MONO}`;
      ctx.fillStyle = '#6b6552';
      ctx.textAlign = 'left';
      for (const line of wrapText(ctx, `"${metrics.topOffender.note}"`, right - left)) {
        ctx.fillText(line, left, y);
        y += 15;
      }
    }
  }

  if (metrics.savedMonthly > 0) {
    y += 6;
    dashed();
    y += 24;
    row(`SLASHED (${metrics.cutCount} CUT) / YR`, `+${formatCurrency(metrics.savedAnnual)}`, {
      size: 13,
      weight: 700,
      color: '#15803D',
      gap: 22,
    });
    row('10-YR RECLAIMED', `+${formatCurrency(metrics.savedTenYear, 0)}`, {
      size: 12,
      color: '#15803D',
      gap: 22,
    });
  }

  y += 4;
  dashed();
  y += 46;

  // Rubber stamp (double border for the inked look)
  ctx.save();
  ctx.translate(center, y);
  ctx.rotate(-0.05);
  ctx.font = `700 19px ${MONO}`;
  const stampW = Math.min(RECEIPT_W - 60, ctx.measureText(metrics.verdict.stamp).width + 40);
  const stampH = 46;
  ctx.strokeStyle = STAMP;
  ctx.fillStyle = STAMP;
  ctx.lineWidth = 3;
  ctx.strokeRect(-stampW / 2, -stampH / 2, stampW, stampH);
  ctx.lineWidth = 1;
  ctx.strokeRect(-stampW / 2 + 5, -stampH / 2 + 5, stampW - 10, stampH - 10);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(metrics.verdict.stamp, 0, 1);
  ctx.restore();
  y += 52;

  ctx.font = `400 11px ${MONO}`;
  ctx.fillStyle = '#4a4636';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  for (const line of wrapText(ctx, metrics.verdict.subtitle, RECEIPT_W - 90)) {
    ctx.fillText(line, center, y);
    y += 16;
  }

  // Barcode
  y += 14;
  const seed = `${metrics.verdict.code}-${Math.round(metrics.activeMonthly * 100)}-${items.length}`;
  ctx.fillStyle = INK;
  let barX = 80;
  let idx = 0;
  while (barX < RECEIPT_W - 84) {
    const code = seed.charCodeAt(idx % seed.length) + idx * 7;
    const w = (code % 3) + 1;
    ctx.fillRect(barX, y, w, 32);
    barX += w + ((code >> 2) % 3) + 1.5;
    idx++;
  }
  y += 50;
  ctx.font = `500 10px ${MONO}`;
  ctx.fillStyle = '#8a836b';
  ctx.fillText(`${metrics.verdict.code}  ·  KEEP FOR YOUR RECORDS`, center, y);
  y += 26;

  return { canvas, height: y };
}

/** Paper stock: cream fill, serrated top and bottom, thermal banding, printed layer on top. */
function composePaper(layer: HTMLCanvasElement, height: number): HTMLCanvasElement {
  const S = LAYER_SCALE;
  const totalH = height + TOOTH_H * 2;
  const [paper, ctx] = newCanvas(RECEIPT_W * S, totalH * S);
  ctx.scale(S, S);

  const teeth = Math.floor(RECEIPT_W / TOOTH_W);
  const tw = RECEIPT_W / teeth;
  ctx.beginPath();
  ctx.moveTo(0, TOOTH_H);
  for (let i = 0; i < teeth; i++) {
    ctx.lineTo(i * tw + tw / 2, 0);
    ctx.lineTo((i + 1) * tw, TOOTH_H);
  }
  ctx.lineTo(RECEIPT_W, totalH - TOOTH_H);
  for (let i = teeth - 1; i >= 0; i--) {
    ctx.lineTo(i * tw + tw / 2, totalH);
    ctx.lineTo(i * tw, totalH - TOOTH_H);
  }
  ctx.closePath();
  ctx.fillStyle = PAPER;
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(12,12,14,0.022)';
  for (let yy = 0; yy < totalH; yy += 3) ctx.fillRect(0, yy, RECEIPT_W, 1);
  ctx.restore();

  ctx.drawImage(layer, 0, 0, RECEIPT_W * S, height * S, 0, TOOTH_H, RECEIPT_W, height);
  return paper;
}

function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  startSize: number,
  maxWidth: number,
  family: string
): number {
  let size = startSize;
  ctx.font = `400 ${size}px ${family}`;
  while (size > 60 && ctx.measureText(text).width > maxWidth) {
    size -= 6;
    ctx.font = `400 ${size}px ${family}`;
  }
  return size;
}

async function ensureFonts(): Promise<void> {
  try {
    await Promise.all([
      document.fonts.load(`700 20px "IBM Plex Mono"`),
      document.fonts.load(`500 20px "IBM Plex Mono"`),
      document.fonts.load(`italic 400 20px "IBM Plex Mono"`),
      document.fonts.load(`400 20px Anton`),
    ]);
  } catch {
    // fall back to system fonts rather than failing the export
  }
}

export async function renderShareCard(input: ShareCardInput): Promise<HTMLCanvasElement> {
  await ensureFonts();
  const { metrics } = input;

  const { canvas: layer, height } = drawReceiptLayer(input);
  const paper = composePaper(layer, height);
  const receiptLogicalH = height + TOOTH_H * 2;

  const TOP = 620;
  const FOOT = 260;
  const avail = CARD_MIN_H - TOP - FOOT;
  const scale = Math.max(1, Math.min(1.55, avail / receiptLogicalH));
  const receiptW = RECEIPT_W * scale;
  const receiptH = receiptLogicalH * scale;
  const cardH = Math.max(CARD_MIN_H, TOP + receiptH + FOOT);

  const [card, ctx] = newCanvas(CARD_W, cardH);

  // Background: ink + brand glows + dot grid
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, CARD_W, cardH);
  const glowA = ctx.createRadialGradient(160, 0, 0, 160, 0, 900);
  glowA.addColorStop(0, 'rgba(200,255,46,0.22)');
  glowA.addColorStop(1, 'rgba(200,255,46,0)');
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, CARD_W, cardH);
  const glowB = ctx.createRadialGradient(CARD_W, cardH * 0.55, 0, CARD_W, cardH * 0.55, 800);
  glowB.addColorStop(0, 'rgba(255,59,29,0.16)');
  glowB.addColorStop(1, 'rgba(255,59,29,0)');
  ctx.fillStyle = glowB;
  ctx.fillRect(0, 0, CARD_W, cardH);
  ctx.fillStyle = 'rgba(255,247,222,0.06)';
  for (let gx = 20; gx < CARD_W; gx += 40) {
    for (let gy = 20; gy < cardH; gy += 40) {
      ctx.fillRect(gx, gy, 3, 3);
    }
  }

  // Top hook
  const pad = 80;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  ctx.font = `700 26px ${MONO}`;
  const tag = 'THE TAB  ·  2026 AUDIT';
  const tagW = ctx.measureText(tag).width + 48;
  ctx.fillStyle = LIME;
  ctx.beginPath();
  ctx.roundRect(pad, 86, tagW, 56, 28);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.textBaseline = 'middle';
  ctx.fillText(tag, pad + 24, 115);
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = PAPER;
  ctx.font = `400 84px ${DISPLAY}`;
  ctx.fillText('MY DIGITAL LIFE COSTS', pad, 262);

  const amount = formatCurrency(metrics.activeAnnual, 0);
  const suffix = '/YEAR';
  ctx.font = `400 90px ${DISPLAY}`;
  const suffixW = ctx.measureText(suffix).width + 18;
  const amountSize = fitFont(ctx, amount, 260, CARD_W - pad * 2 - suffixW, DISPLAY);
  ctx.font = `400 ${amountSize}px ${DISPLAY}`;
  ctx.fillStyle = LIME;
  const amountBaseline = 262 + 18 + amountSize * 0.9;
  ctx.fillText(amount, pad, amountBaseline);
  const amountW = ctx.measureText(amount).width;
  ctx.font = `400 90px ${DISPLAY}`;
  ctx.fillStyle = PAPER;
  ctx.fillText(suffix, pad + amountW + 18, amountBaseline);

  ctx.font = `700 34px ${MONO}`;
  ctx.fillStyle = '#d9d2b4';
  ctx.fillText(
    `= ${metrics.workDaysPerYear.toFixed(1)} WORKDAYS OF MY LIFE. EVERY YEAR.`,
    pad,
    amountBaseline + 62
  );

  // Receipt (slightly tilted, like it was just torn off)
  const ry = TOP + Math.max(0, (avail - receiptH) / 2);
  ctx.save();
  ctx.translate(CARD_W / 2, ry + receiptH / 2);
  ctx.rotate(-0.014);
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 26;
  ctx.drawImage(paper, -receiptW / 2, -receiptH / 2, receiptW, receiptH);
  ctx.restore();

  // Call to action
  const host = typeof window !== 'undefined' ? window.location.host || 'the-tab' : 'the-tab';
  const cta = `PRINT YOURS  →  ${host.toUpperCase()}`;
  ctx.font = `400 56px ${DISPLAY}`;
  const ctaW = Math.min(CARD_W - 120, ctx.measureText(cta).width + 110);
  const ctaY = cardH - 215;
  ctx.fillStyle = LIME;
  ctx.beginPath();
  ctx.roundRect((CARD_W - ctaW) / 2, ctaY, ctaW, 112, 56);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(cta, CARD_W / 2, ctaY + 58);

  ctx.textBaseline = 'alphabetic';
  ctx.font = `500 22px ${MONO}`;
  ctx.fillStyle = '#8c8c99';
  ctx.fillText('FREE  ·  30 SECONDS  ·  NOTHING LEAVES YOUR BROWSER', CARD_W / 2, cardH - 50);

  return card;
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
}

function fileSlug(customerName: string): string {
  return (customerName.trim() || 'my-2026').toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = filename;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function downloadReceiptPng(input: ShareCardInput): Promise<boolean> {
  try {
    const blob = await canvasToBlob(await renderShareCard(input));
    if (!blob) return false;
    triggerDownload(blob, `the-tab-${fileSlug(input.customerName)}-receipt.png`);
    return true;
  } catch {
    return false;
  }
}

export type ShareOutcome = 'shared' | 'downloaded' | 'cancelled' | 'failed';

/**
 * Opens the native share sheet with the PNG attached when the device supports it
 * (iOS / Android — straight into Stories, iMessage, etc.), otherwise downloads the PNG.
 */
export async function shareReceiptImage(
  input: ShareCardInput,
  text: string,
  url: string
): Promise<ShareOutcome> {
  try {
    const blob = await canvasToBlob(await renderShareCard(input));
    if (!blob) return 'failed';
    const filename = `the-tab-${fileSlug(input.customerName)}-receipt.png`;
    const file = new File([blob], filename, { type: 'image/png' });

    if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], text: `${text} ${url}` });
        return 'shared';
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled';
        // fall through to download
      }
    }

    triggerDownload(blob, filename);
    return 'downloaded';
  } catch {
    return 'failed';
  }
}
