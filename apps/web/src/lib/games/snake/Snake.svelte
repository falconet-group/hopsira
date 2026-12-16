<script lang="ts">
  // Snake (spec 11 §3): swipe on the board, an optional arrow pad, arrow keys and WASD.
  // The rules live in @hopsira/games (snake.ts); this file times the steps and draws them on a
  // canvas, which stays smooth on slow phones. The head is the orange dot of the logo.
  import { onMount, untrack } from 'svelte';
  import { fmt } from '@hopsira/i18n';
  import {
    readBest,
    recordBest,
    snakeInitial,
    snakeSizeFor,
    snakeStep,
    snakeStepMs,
    snakeTurn,
    type SnakeDir,
    type SnakeState,
  } from '@hopsira/games';
  import type { SoloGameProps } from '../types';

  let { g, sound, blocked, store }: SoloGameProps = $props();
  const t = $derived(g.snake);

  type Phase = 'ready' | 'playing' | 'paused' | 'over';
  let phase = $state<Phase>('ready');
  let game = $state.raw<SnakeState | null>(null);
  let width = $state(0);
  let canvas = $state<HTMLCanvasElement>();
  let best = $state<number | null>(null);
  let newBest = $state(false);

  const pref = (name: string) => `hopsira.games.snake.${name}`;
  const readPref = (name: string) => {
    try {
      return store?.getItem(pref(name)) === '1';
    } catch {
      return false;
    }
  };
  const savePref = (name: string, on: boolean) => {
    try {
      store?.setItem(pref(name), on ? '1' : '0');
    } catch {
      /* storage blocked */
    }
  };
  let wrap = $state(untrack(() => readPref('wrap')));
  let pad = $state(untrack(() => readPref('pad')));
  /** Bests are kept apart for the two wall rules, which make very different games. */
  const variant = $derived(wrap ? 'wrap' : '');
  const score = $derived(game?.score ?? 0);

  $effect(() => {
    best = readBest(store, 'snake', variant);
  });

  // Before the first game the board shows a snake waiting under the start panel.
  $effect(() => {
    if (width > 0 && phase === 'ready')
      untrack(() => {
        game = snakeInitial(snakeSizeFor(width), Math.random, wrap);
        prev = game.body;
      });
  });
  // While playing, the frame loop draws; otherwise draw whenever the board or its size changes.
  $effect(() => {
    void width;
    void game;
    if (phase !== 'playing') untrack(() => draw(shownF));
  });
  // The Ready alert or a hidden page pauses the game; the guest resumes it themself.
  $effect(() => {
    if (blocked) untrack(() => phase === 'playing' && (phase = 'paused'));
  });

  let raf = 0;
  let last = 0;
  let acc = 0;
  /** The body one step ago: the snake glides from there to `game` between steps. */
  let prev: readonly number[] = [];
  /** How far between `prev` and `game` the last frame drew it, 0 to 1. */
  let shownF = 1;

  function run() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function frame(now: number) {
    if (phase !== 'playing' || !game) {
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(frame);
    acc += Math.min(now - last, 250);
    last = now;
    let s = game;
    let moved = false;
    while (acc >= snakeStepMs(s.score)) {
      acc -= snakeStepMs(s.score);
      const r = snakeStep(s, Math.random);
      if (r.crashed) {
        // Stop where it is: the head stays in the last cell it fully reached.
        prev = r.state.body;
        acc = 0;
      } else prev = s.body;
      s = r.state;
      moved = true;
      if (r.ate) sound.play('snake/eat');
      if (s.over) {
        end(s);
        break;
      }
    }
    if (moved) game = s;
    shownF = s.over ? 1 : Math.min(acc / snakeStepMs(s.score), 1);
    draw(shownF);
  }

  function start() {
    game = snakeInitial(snakeSizeFor(width || 300), Math.random, wrap);
    prev = game.body;
    shownF = 1;
    newBest = false;
    acc = 0;
    phase = 'playing';
    run();
  }

  function end(s: SnakeState) {
    phase = 'over';
    sound.play('snake/crash');
    const r = recordBest(store, 'snake', s.score, 'higher', variant);
    best = r.best;
    newBest = r.isNew && s.score > 0;
  }

  function togglePause() {
    if (phase === 'playing') phase = 'paused';
    else if (phase === 'paused' && !blocked) {
      phase = 'playing';
      run();
    }
  }

  function turn(dir: SnakeDir) {
    if (phase === 'playing' && game) game = snakeTurn(game, dir);
  }

  const KEYS: Record<string, SnakeDir> = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
    w: 'up',
    s: 'down',
    a: 'left',
    d: 'right',
  };

  function onKey(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey || blocked) return;
    const onControl = (e.target as HTMLElement | null)?.closest?.('button, input, a');
    const dir = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (dir && phase === 'playing') {
      e.preventDefault();
      turn(dir);
    } else if ((e.key === ' ' && !onControl) || e.key === 'p' || e.key === 'P' || (e.key === 'Escape' && phase === 'playing')) {
      e.preventDefault();
      togglePause();
    }
  }

  // Swipe anywhere on the board; a long swipe can turn twice ("up, then left").
  let sx = 0;
  let sy = 0;
  let tracking = false;
  const SWIPE_PX = 22;

  function down(e: PointerEvent) {
    if (phase !== 'playing') return;
    tracking = true;
    sx = e.clientX;
    sy = e.clientY;
  }

  function move(e: PointerEvent) {
    if (!tracking) return;
    const dx = e.clientX - sx;
    const dy = e.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return;
    turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
    sx = e.clientX;
    sy = e.clientY;
  }

  // The checkerboard and colours change only with the board size, so they are drawn once
  // into a spare canvas and copied each frame.
  let bg: HTMLCanvasElement | undefined;
  let bgKey = '';
  let colors: Record<'white' | 'paper' | 'ink' | 'orange' | 'orangeDark', string> | undefined;

  function background(px: number, n: number) {
    const key = `${px}/${n}`;
    if (bg && bgKey === key && colors) return bg;
    const css = getComputedStyle(canvas!);
    const c = (v: string) => css.getPropertyValue(v).trim() || '#000';
    colors = { white: c('--white'), paper: c('--paper'), ink: c('--ink'), orange: c('--orange'), orangeDark: c('--orange-dark') };
    bg = document.createElement('canvas');
    bg.width = bg.height = px;
    const ctx = bg.getContext('2d')!;
    const cell = px / n;
    ctx.fillStyle = colors.white;
    ctx.fillRect(0, 0, px, px);
    ctx.fillStyle = colors.paper;
    for (let i = 0; i < n * n; i++) if ((Math.floor(i / n) + (i % n)) % 2) ctx.fillRect((i % n) * cell, Math.floor(i / n) * cell, cell, cell);
    bgKey = key;
    return bg;
  }

  /** One cell to the next, as a row and column step of -1, 0 or 1, also across a wrapped wall. */
  function delta(a: number, b: number, n: number): [number, number] {
    let dr = Math.floor(b / n) - Math.floor(a / n);
    let dc = (b % n) - (a % n);
    if (dr > 1) dr -= n;
    if (dr < -1) dr += n;
    if (dc > 1) dc -= n;
    if (dc < -1) dc += n;
    return [dr, dc];
  }

  /** Draws the snake `f` of the way from `prev` to `game`, so it glides instead of jumping. */
  function draw(f = 1) {
    if (!canvas || !game || width === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const px = Math.round(width * (window.devicePixelRatio || 1));
    if (canvas.width !== px) canvas.width = canvas.height = px;
    const n = game.size;
    const cell = px / n;
    ctx.drawImage(background(px, n), 0, 0);
    const col = colors!;

    // Food: a hollow ring, so it differs from the solid head by shape, not only colour.
    if (game.food >= 0) {
      ctx.strokeStyle = col.orangeDark;
      ctx.lineWidth = cell * 0.16;
      ctx.beginPath();
      ctx.arc(((game.food % n) + 0.5) * cell, (Math.floor(game.food / n) + 0.5) * cell, cell * 0.27, 0, Math.PI * 2);
      ctx.stroke();
    }

    // The body as one line in board units, walked from the head back; across a wrapped wall it
    // simply runs on past the edge and is drawn again shifted by one board, so both halves show.
    const b = game.body;
    const before = prev.length && prev[0] !== undefined && game.body.length - prev.length <= 1 ? prev : b;
    const [hr, hc] = [Math.floor(b[0]! / n) + 0.5, (b[0]! % n) + 0.5];
    const [dr, dc] = delta(before[0]!, b[0]!, n);
    const pts: [number, number][] = [[hc - (1 - f) * dc, hr - (1 - f) * dr]];
    let [x, y] = [hc, hr];
    for (let k = 1; k < b.length; k++) {
      const [r, c] = delta(b[k - 1]!, b[k]!, n);
      x += c;
      y += r;
      pts.push([x, y]);
    }
    // The tail end slides out of the cell it is leaving, unless the snake just grew.
    if (before.length === b.length) {
      const [r, c] = delta(b.at(-1)!, before.at(-1)!, n);
      pts.push([x + (1 - f) * c, y + (1 - f) * r]);
    }
    const head = pts[0]!;
    const look = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[game.dir];
    const shifts = game.wrap ? [-n, 0, n] : [0];
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const ox of shifts)
      for (const oy of shifts) {
        ctx.strokeStyle = col.ink;
        ctx.lineWidth = cell * 0.7;
        ctx.beginPath();
        pts.forEach(([px2, py2], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, (px2 + ox) * cell, (py2 + oy) * cell));
        ctx.stroke();
        // Head: the orange dot, with a small eye facing the way it goes.
        const [hx, hy] = [(head[0] + ox) * cell, (head[1] + oy) * cell];
        ctx.fillStyle = col.orange;
        ctx.beginPath();
        ctx.arc(hx, hy, cell * 0.47, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = col.white;
        ctx.beginPath();
        ctx.arc(hx + look[0]! * cell * 0.18, hy + look[1]! * cell * 0.18, cell * 0.11, 0, Math.PI * 2);
        ctx.fill();
      }
  }

  onMount(() => {
    sound.preload(['snake/eat', 'snake/crash']);
    return () => cancelAnimationFrame(raf);
  });
</script>

<svelte:window onkeydown={onKey} />

<section
  class="snake"
  data-testid="snake"
  data-state={phase}
  data-score={score}
  data-size={game?.size ?? 0}
  data-head={game?.body[0] ?? -1}
  data-food={game?.food ?? -1}
  data-dir={game ? (game.queue.at(-1) ?? game.dir) : ''}
  data-length={game?.body.length ?? 0}
  data-wrap={wrap}
>
  <div class="bar">
    <p><span>{t.score}</span> {#key score}<b class="pop" data-testid="snake-score">{score}</b>{/key}</p>
    <p><span>{t.best}</span> <b data-testid="snake-best">{best ?? '–'}</b></p>
    {#if phase === 'playing' || phase === 'paused'}
      <button class="btn btn-quiet small" onclick={togglePause} data-testid="snake-pause">
        {phase === 'playing' ? t.pause : g.shell.resume}
      </button>
    {/if}
  </div>

  <!-- The board takes swipes and the arrow keys, so it is announced as one control. -->
  <div class="board" role="application" aria-label={fmt(t.board, { score })} bind:clientWidth={width} onpointerdown={down} onpointermove={move} onpointerup={() => (tracking = false)} onpointercancel={() => (tracking = false)}>
    <canvas bind:this={canvas} aria-hidden="true"></canvas>
    {#if phase !== 'playing'}
      <div class="veil" data-testid="snake-veil">
        {#if phase === 'ready'}
          <h2>{g.games.snake.title}</h2>
          <p>{t.hint}</p>
          <button class="btn btn-primary" onclick={start} data-testid="snake-start">{t.start}</button>
        {:else if phase === 'paused'}
          <h2>{g.shell.paused}</h2>
          <button class="btn btn-primary" onclick={togglePause} disabled={blocked} data-testid="snake-resume">{g.shell.resume}</button>
          <button class="btn btn-quiet" onclick={start} data-testid="snake-restart">{t.restart}</button>
        {:else}
          <h2>{t.over}</h2>
          <p class="final" data-testid="snake-final">{fmt(t.final, { score })}</p>
          {#if newBest}<p class="new" data-testid="snake-new-best">{t.newBest}</p>{/if}
          <button class="btn btn-primary" onclick={start} data-testid="snake-again">{t.again}</button>
        {/if}
        {#if phase !== 'paused'}
          <div class="opts">
            <label><input type="checkbox" checked={wrap} onchange={(e) => savePref('wrap', (wrap = e.currentTarget.checked))} data-testid="snake-wrap" /> {t.wrap}</label>
            <label><input type="checkbox" checked={pad} onchange={(e) => savePref('pad', (pad = e.currentTarget.checked))} data-testid="snake-pad-option" /> {t.pad}</label>
          </div>
        {/if}
      </div>
    {/if}
  </div>

  {#if pad}
    <!-- Arrows keep their screen positions in right-to-left languages too. -->
    <div class="pad" dir="ltr" data-testid="snake-pad">
      <button class="up" onclick={() => turn('up')} aria-label={t.up}>▲</button>
      <button class="left" onclick={() => turn('left')} aria-label={t.left}>◀</button>
      <button class="right" onclick={() => turn('right')} aria-label={t.right}>▶</button>
      <button class="down" onclick={() => turn('down')} aria-label={t.down}>▼</button>
    </div>
  {/if}

  <p class="visually-hidden" aria-live="polite">{phase === 'over' ? `${t.over}. ${fmt(t.final, { score })}` : ''}</p>
</section>

<style>
  .snake {
    display: grid;
    gap: var(--s3);
  }
  .bar {
    display: flex;
    align-items: center;
    gap: var(--s4);
    min-height: 44px;
  }
  .bar p {
    display: flex;
    align-items: baseline;
    gap: var(--s2);
    color: var(--grey);
  }
  .bar b {
    color: var(--ink);
    font-size: 24px;
    font-weight: var(--w-display);
    font-variant-numeric: tabular-nums;
  }
  .pop {
    animation: pop 260ms cubic-bezier(0.3, 1.6, 0.5, 1);
  }
  @keyframes pop {
    from {
      transform: scale(1.35);
    }
  }
  .small {
    margin-inline-start: auto;
    min-height: 44px;
  }
  .board {
    position: relative;
    aspect-ratio: 1;
    border-radius: var(--r-tile);
    overflow: hidden;
    box-shadow: var(--shadow-card);
    touch-action: none;
    user-select: none;
  }
  canvas {
    display: block;
    width: 100%;
    height: 100%;
  }
  .veil {
    position: absolute;
    inset: 0;
    display: grid;
    place-content: center;
    justify-items: center;
    gap: var(--s3);
    padding: var(--s4);
    text-align: center;
    background: rgb(255 255 255 / 0.86);
  }
  .veil h2 {
    font-size: 26px;
    font-weight: var(--w-display);
  }
  .veil p {
    color: var(--grey);
    max-width: 30ch;
  }
  .final {
    font-size: 20px;
    color: var(--ink) !important;
  }
  .new {
    padding: var(--s1) var(--s3);
    border-radius: var(--r-pill);
    background: var(--orange-tint);
    color: var(--orange-dark) !important;
    font-weight: var(--w-label);
  }
  .opts {
    display: grid;
    gap: var(--s2);
    justify-items: start;
    margin-top: var(--s2);
  }
  .opts label {
    display: flex;
    align-items: center;
    gap: var(--s2);
    min-height: 44px;
  }
  .opts input {
    width: 22px;
    height: 22px;
    accent-color: var(--orange-dark);
  }
  .pad {
    display: grid;
    grid-template-columns: repeat(3, 64px);
    grid-template-rows: repeat(2, 56px);
    grid-template-areas: '. up .' 'left down right';
    gap: var(--s2);
    justify-content: center;
    touch-action: manipulation;
  }
  .pad button {
    border: 0;
    border-radius: 16px;
    background: var(--ink);
    color: var(--white);
    font-size: 20px;
  }
  .pad button:active {
    background: var(--orange-dark);
  }
  .pad .up {
    grid-area: up;
  }
  .pad .left {
    grid-area: left;
  }
  .pad .right {
    grid-area: right;
  }
  .pad .down {
    grid-area: down;
  }
  @media (prefers-reduced-motion: reduce) {
    .pop {
      animation: none;
    }
  }
</style>
