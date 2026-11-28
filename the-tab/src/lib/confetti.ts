/** Dependency-free paper-confetti bursts drawn on a throwaway full-screen canvas. */

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vr: number;
  color: string;
  life: number;
}

const DEFAULT_COLORS = ['#c8ff2e', '#ff3b1d', '#fff7de', '#ffffff'];

let canvas: HTMLCanvasElement | null = null;
let particles: Particle[] = [];
let raf = 0;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  );
}

function ensureCanvas(): HTMLCanvasElement {
  if (canvas) return canvas;
  const el = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  el.width = window.innerWidth * dpr;
  el.height = window.innerHeight * dpr;
  el.style.cssText =
    'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:100;';
  el.getContext('2d')?.scale(dpr, dpr);
  document.body.appendChild(el);
  canvas = el;
  return el;
}

function teardown(): void {
  canvas?.remove();
  canvas = null;
  raf = 0;
}

function frame(): void {
  const el = canvas;
  const c = el?.getContext('2d');
  if (!el || !c) return teardown();

  c.clearRect(0, 0, window.innerWidth, window.innerHeight);
  particles = particles.filter((p) => p.life > 0 && p.y < window.innerHeight + 40);

  for (const p of particles) {
    p.vy += 0.34; // gravity
    p.vx *= 0.985; // air drag
    p.x += p.vx;
    p.y += p.vy;
    p.rot += p.vr;
    p.life -= 1;

    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.rot);
    c.globalAlpha = Math.min(1, p.life / 20);
    c.fillStyle = p.color;
    c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    c.restore();
  }

  if (particles.length === 0) return teardown();
  raf = requestAnimationFrame(frame);
}

export function burst(
  x: number,
  y: number,
  options: { count?: number; power?: number; colors?: string[] } = {}
): void {
  if (typeof document === 'undefined' || prefersReducedMotion()) return;
  const { count = 26, power = 9, colors = DEFAULT_COLORS } = options;

  ensureCanvas();
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = power * (0.35 + Math.random() * 0.85);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - power * 0.5,
      w: 5 + Math.random() * 7,
      h: 2 + Math.random() * 4,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.5,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 70 + Math.random() * 40,
    });
  }
  if (!raf) raf = requestAnimationFrame(frame);
}

/** Full-width celebration, e.g. when the whole tab is cancelled. */
export function celebrate(): void {
  if (typeof window === 'undefined') return;
  const y = window.innerHeight * 0.35;
  burst(window.innerWidth * 0.25, y, { count: 60, power: 13 });
  burst(window.innerWidth * 0.75, y, { count: 60, power: 13 });
  burst(window.innerWidth * 0.5, y * 0.8, { count: 80, power: 15 });
}
