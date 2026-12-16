// Game sounds: one shared, mutable bus, always quieter than the Ready alert and silent while it
// shows. Sounds are short ElevenLabs files in static/assets/games (docs/games/game-design-system.md
// §5–6). Until a file has loaded, or if it cannot load, the shared sounds fall back to a tone made
// in the browser, so a slow network never makes a game silent. Sound never carries information alone.
import type { GameKey } from '@hopsira/games';

export type Sfx = 'tap' | 'place' | 'opponent' | 'match' | 'win' | 'lose' | 'draw' | 'tick' | 'error';
/** A sound of one game, e.g. `four-in-a-row/disc-drop`: file only, no tone fallback. */
export type GameSfx = `${GameKey}/${string}`;

const STORE = 'hopsira.games.muted';
/** Built-in tones: oscillator level. */
const TONE_VOLUME = 0.16;
/** Files are levelled to about -1 dBFS peak; this keeps them as quiet as the tones. */
const FILE_VOLUME = 0.22;
const SHARED: Sfx[] = ['tap', 'place', 'opponent', 'match', 'win', 'lose', 'draw', 'tick', 'error'];

const urlFor = (name: Sfx | GameSfx) =>
  name.includes('/') ? `/assets/games/${name}.mp3` : `/assets/games/audio/${name}.mp3`;

/** [start s, frequency Hz, length s, wave] */
type Note = [number, number, number, OscillatorType];

const TONES: Record<Sfx, Note[]> = {
  tap: [[0, 880, 0.05, 'sine']],
  place: [[0, 523, 0.09, 'triangle'], [0.03, 784, 0.08, 'sine']],
  opponent: [[0, 392, 0.1, 'triangle']],
  match: [[0, 523, 0.12, 'sine'], [0.12, 659, 0.12, 'sine'], [0.24, 1047, 0.2, 'sine']],
  win: [[0, 523, 0.14, 'triangle'], [0.12, 659, 0.14, 'triangle'], [0.24, 784, 0.14, 'triangle'], [0.36, 1047, 0.32, 'triangle']],
  lose: [[0, 392, 0.18, 'sine'], [0.16, 330, 0.18, 'sine'], [0.32, 262, 0.3, 'sine']],
  draw: [[0, 494, 0.14, 'sine'], [0.16, 494, 0.18, 'sine']],
  tick: [[0, 1200, 0.03, 'sine']],
  error: [[0, 180, 0.12, 'square']],
};

export class SoundBus {
  muted = false;
  /** Set while the Ready takeover shows: nothing may play over it. */
  suspended = false;
  private ctx: AudioContext | null = null;
  /** Decoded file, `null` when it failed to load, a promise while loading. */
  private files = new Map<string, AudioBuffer | null | Promise<void>>();

  constructor() {
    try {
      this.muted = typeof localStorage !== 'undefined' && localStorage.getItem(STORE) === '1';
    } catch {
      /* storage blocked */
    }
  }

  setMuted(on: boolean) {
    this.muted = on;
    try {
      localStorage.setItem(STORE, on ? '1' : '0');
    } catch {
      /* storage blocked */
    }
  }

  /** Starts loading a game's own sounds, e.g. when its board opens. */
  preload(names: GameSfx[]) {
    if (this.ctx) for (const n of names) this.load(n);
  }

  /** Starts the sound system now (on a finger down, say), so the first sound of a game does
   *  not hold up the move that plays it: starting it takes a moment on a slow phone. */
  warm() {
    if (this.muted || this.suspended) return;
    try {
      this.context();
    } catch {
      /* no audio on this device */
    }
  }

  play(name: Sfx | GameSfx) {
    if (this.muted || this.suspended) return;
    try {
      const ctx = this.context();
      const file = this.files.get(name);
      if (file instanceof AudioBuffer) return this.playFile(ctx, file, name === 'tick' ? 0.6 : 1);
      this.load(name);
      if (name in TONES) this.playTone(ctx, name as Sfx);
    } catch {
      /* no audio on this device: the game works without it */
    }
  }

  close() {
    void this.ctx?.close().catch(() => {});
    this.ctx = null;
    this.files.clear();
  }

  private context(): AudioContext {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      // Created on the first tap in a game, so browsers allow it to play.
      this.ctx = new AC();
      for (const n of SHARED) this.load(n);
    }
    if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  private load(name: Sfx | GameSfx) {
    const ctx = this.ctx;
    if (!ctx || this.files.has(name)) return;
    const done = fetch(urlFor(name))
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((data) => ctx.decodeAudioData(data))
      .then(
        (buf) => void this.files.set(name, buf),
        () => void this.files.set(name, null),
      );
    this.files.set(name, done);
  }

  private playFile(ctx: AudioContext, buf: AudioBuffer, level: number) {
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    src.buffer = buf;
    gain.gain.value = FILE_VOLUME * level;
    src.connect(gain).connect(ctx.destination);
    src.start();
  }

  private playTone(ctx: AudioContext, name: Sfx) {
    const t0 = ctx.currentTime + 0.01;
    for (const [start, freq, len, wave] of TONES[name]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, t0 + start);
      gain.gain.linearRampToValueAtTime(name === 'tick' ? TONE_VOLUME / 3 : TONE_VOLUME, t0 + start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + start + len);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0 + start);
      osc.stop(t0 + start + len + 0.02);
    }
  }
}
