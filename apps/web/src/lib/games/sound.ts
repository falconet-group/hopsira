// Game sounds: one shared, mutable bus, always quieter than the Ready alert and silent while it
// shows. The effects are synthesised for now; approved ElevenLabs files replace them through
// the same names (docs/games/game-design-system.md §6). Sound never carries information alone.

export type Sfx = 'tap' | 'place' | 'opponent' | 'match' | 'win' | 'lose' | 'draw' | 'tick' | 'error';

const STORE = 'hopsira.games.muted';
const VOLUME = 0.16;

/** [start s, frequency Hz, length s, wave] */
type Note = [number, number, number, OscillatorType];

const SFX: Record<Sfx, Note[]> = {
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

  play(name: Sfx) {
    if (this.muted || this.suspended) return;
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      // Created on the first tap in a game, so browsers allow it to play.
      this.ctx ??= new AC();
      if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
      const t0 = this.ctx.currentTime + 0.01;
      for (const [start, freq, len, wave] of SFX[name]) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = wave;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, t0 + start);
        gain.gain.linearRampToValueAtTime(name === 'tick' ? VOLUME / 3 : VOLUME, t0 + start + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + start + len);
        osc.connect(gain).connect(this.ctx.destination);
        osc.start(t0 + start);
        osc.stop(t0 + start + len + 0.02);
      }
    } catch {
      /* no audio on this device: the game works without it */
    }
  }

  close() {
    void this.ctx?.close().catch(() => {});
    this.ctx = null;
  }
}
