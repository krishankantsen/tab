/**
 * Tiny synthesized sound effects (no audio files). Only ever triggered from user
 * gestures, so browser autoplay rules are satisfied.
 */
type AudioCtor = typeof AudioContext;

let ctx: AudioContext | null = null;
let muted = readMuted();

function readMuted(): boolean {
  try {
    return localStorage.getItem('the-tab-muted') === '1';
  } catch {
    return false;
  }
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(value: boolean): void {
  muted = value;
  try {
    localStorage.setItem('the-tab-muted', value ? '1' : '0');
  } catch {
    // storage unavailable — preference just won't persist
  }
}

function audio(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null;
  try {
    const Ctor: AudioCtor | undefined =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
    if (!Ctor) return null;
    ctx ??= new Ctor();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function noiseBurst(
  ac: AudioContext,
  at: number,
  duration: number,
  filter: { type: BiquadFilterType; frequency: number; q?: number },
  volume: number
): void {
  const length = Math.max(1, Math.floor(ac.sampleRate * duration));
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;

  const src = ac.createBufferSource();
  src.buffer = buffer;
  const biquad = ac.createBiquadFilter();
  biquad.type = filter.type;
  biquad.frequency.value = filter.frequency;
  if (filter.q) biquad.Q.value = filter.q;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);

  src.connect(biquad).connect(gain).connect(ac.destination);
  src.start(at);
  src.stop(at + duration);
}

/** Scissors: two quick metallic snips. */
export function playSnip(): void {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  noiseBurst(ac, t, 0.05, { type: 'highpass', frequency: 3800 }, 0.5);
  noiseBurst(ac, t + 0.075, 0.07, { type: 'highpass', frequency: 4600 }, 0.42);
}

/** Rubber stamp hitting paper. */
export function playThud(): void {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(150, t);
  osc.frequency.exponentialRampToValueAtTime(42, t + 0.2);
  gain.gain.setValueAtTime(0.7, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + 0.26);
  noiseBurst(ac, t, 0.08, { type: 'lowpass', frequency: 900 }, 0.35);
}

/** Dot-matrix printer chatter. */
export function playPrint(): void {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  for (let i = 0; i < 18; i++) {
    noiseBurst(ac, t + i * 0.055, 0.03, { type: 'bandpass', frequency: 2400, q: 2 }, 0.22);
  }
}

/** Soft pop for toggles and restores. */
export function playPop(): void {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(420, t);
  osc.frequency.exponentialRampToValueAtTime(720, t + 0.08);
  gain.gain.setValueAtTime(0.25, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + 0.14);
}
