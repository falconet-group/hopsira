// The Ready alert on an open guest page (spec 10 §3).
// One tap unlocks everything that needs a gesture: audio, Wake Lock, a test vibration.
// The ready sound is synthesised here until the signature sound is chosen (spec 13 §2.5).

type WakeLockSentinelLike = { released: boolean; release(): Promise<void> };

export interface UnlockResult {
  sound: boolean;
  wake: boolean;
}

const VIBRATION = [400, 150, 400, 150, 800];
const RING_FOR_MS = 120_000;

export class Alerter {
  private ctx: AudioContext | null = null;
  private readyBuffer: AudioBuffer | null = null;
  private wake: WakeLockSentinelLike | null = null;
  private timers: ReturnType<typeof setTimeout>[] = [];
  unlocked = false;
  ringing = false;
  /** How many times the sound actually started (tests and diagnostics). */
  plays = 0;

  /** Must run inside the tap handler: no awaits before the audio is started. */
  async unlock(): Promise<UnlockResult> {
    let sound = false;
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx ??= new AC();
      const nav = navigator as Navigator & { audioSession?: { type: string } };
      // iOS 17+: play through the silent switch where supported (experimental).
      if (nav.audioSession) nav.audioSession.type = 'playback';
      const silent = this.ctx.createBuffer(1, 1, 22050);
      const src = this.ctx.createBufferSource();
      src.buffer = silent;
      src.connect(this.ctx.destination);
      src.start(0);
      const resumed = this.ctx.resume();
      navigator.vibrate?.(60);
      await resumed;
      sound = this.ctx.state === 'running';
      this.readyBuffer ??= await renderChime(this.ctx.sampleRate);
    } catch {
      sound = false;
    }
    const wake = await this.requestWake();
    this.unlocked = sound;
    return { sound, wake };
  }

  async requestWake(): Promise<boolean> {
    const wl = (navigator as Navigator & { wakeLock?: { request(t: 'screen'): Promise<WakeLockSentinelLike> } }).wakeLock;
    if (!wl || document.visibilityState !== 'visible') return false;
    if (this.wake && !this.wake.released) return true;
    try {
      this.wake = await wl.request('screen');
      return true;
    } catch {
      return false;
    }
  }

  /** Call when the page becomes visible again: browsers drop both on hide. */
  async resume(): Promise<boolean> {
    if (this.ctx && this.ctx.state !== 'running') await this.ctx.resume().catch(() => {});
    return this.unlocked ? this.requestWake() : false;
  }

  private playOnce() {
    navigator.vibrate?.(VIBRATION);
    if (!this.ctx || !this.readyBuffer) return;
    if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
    const src = this.ctx.createBufferSource();
    src.buffer = this.readyBuffer;
    src.connect(this.ctx.destination);
    src.start();
    this.plays++;
  }

  /** 3 times over 6 s, then every 10 s, for at most 2 minutes. */
  startRinging() {
    if (this.ringing) return;
    this.ringing = true;
    const at = [0, 2000, 4000];
    for (let t = 14_000; t < RING_FOR_MS; t += 10_000) at.push(t);
    this.timers = at.map((ms) => setTimeout(() => this.playOnce(), ms));
    this.timers.push(setTimeout(() => this.stopRinging(), RING_FOR_MS));
  }

  stopRinging() {
    this.ringing = false;
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
    navigator.vibrate?.(0);
  }

  /** A short soft chime for "almost ready" or a sound check. */
  chime() {
    if (!this.ctx || !this.readyBuffer) return;
    const src = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    gain.gain.value = 0.4;
    src.buffer = this.readyBuffer;
    src.connect(gain).connect(this.ctx.destination);
    src.start();
  }

  release() {
    this.stopRinging();
    void this.wake?.release().catch(() => {});
    void this.ctx?.close().catch(() => {});
  }
}

/** Two-tone "hop-hop" chime, rendered once into a buffer (about 1.3 s). */
async function renderChime(sampleRate: number): Promise<AudioBuffer> {
  const seconds = 1.3;
  const off = new OfflineAudioContext(1, Math.ceil(sampleRate * seconds), sampleRate);
  const notes: Array<[number, number]> = [
    [0, 784], // G5
    [0.22, 1175], // D6
    [0.62, 784],
    [0.84, 1175],
  ];
  for (const [start, freq] of notes) {
    for (const [mult, level, type] of [
      [1, 0.5, 'sine'],
      [2, 0.12, 'triangle'],
    ] as const) {
      const osc = off.createOscillator();
      const gain = off.createGain();
      osc.type = type;
      osc.frequency.value = freq * mult;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(level, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);
      osc.connect(gain).connect(off.destination);
      osc.start(start);
      osc.stop(start + 0.45);
    }
  }
  return off.startRendering();
}

export const isIos = () =>
  /iP(hone|ad|od)/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** Favicon with an orange dot, so a guest on another tab sees the change (spec 08 §1.4). */
export function setReadyFavicon(on: boolean) {
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"][data-ready]');
  if (!on) {
    link?.remove();
    return;
  }
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    link.dataset.ready = '1';
    document.head.appendChild(link);
  }
  link.href =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%23111'/%3E%3Ccircle cx='16' cy='16' r='9' fill='%23FF5A20'/%3E%3C/svg%3E";
}
