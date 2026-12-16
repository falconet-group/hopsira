<script lang="ts">
  // 2048: swipe on the board, arrow keys or WASD. The rules live in @hopsira/games (game-2048.ts);
  // this file animates them. Every tile keeps its id while it slides, so it moves with a CSS
  // transform (cheap on phones); merged tiles pop in where the two slid together. The game in
  // progress is kept on the phone, so going back to the order screen and returning loses nothing.
  import { onMount, untrack } from 'svelte';
  import { fmt } from '@hopsira/i18n';
  import {
    initial2048,
    move2048,
    parse2048,
    readBest,
    recordBest,
    type Dir2048,
    type State2048,
    type Tile2048,
  } from '@hopsira/games';
  import type { SoloGameProps } from '../types';

  let { g, sound, blocked, store }: SoloGameProps = $props();
  const t = $derived(g.g2048);

  const SAVE = 'hopsira.games.2048.game';
  /** Slide time in ms; the merge pop and the new tile start as the slide ends. */
  const SLIDE_MS = 110;

  interface Saved {
    game: unknown;
    bestAtStart: number | null;
  }

  function load(): { game: State2048; bestAtStart: number | null } | null {
    try {
      const raw = store?.getItem(SAVE);
      if (!raw) return null;
      const saved = JSON.parse(raw) as Saved;
      const game = parse2048(saved.game);
      const b = saved.bestAtStart;
      return game ? { game, bestAtStart: typeof b === 'number' ? b : null } : null;
    } catch {
      return null;
    }
  }

  function save() {
    try {
      store?.setItem(SAVE, JSON.stringify({ game, bestAtStart } satisfies Saved));
    } catch {
      /* storage full or blocked: the game just is not kept */
    }
  }

  const restored = untrack(() => load());
  let game = $state.raw<State2048>(restored?.game ?? initial2048(Math.random));
  /** The best before this game began, to tell whether this game set a new one. */
  let bestAtStart = $state<number | null>(restored?.bestAtStart ?? untrack(() => readBest(store, '2048')));
  let best = $state<number | null>(untrack(() => readBest(store, '2048')));
  /** The 2048 banner shows once, on the move that makes the tile; "keep going" closes it. */
  let banner = $state(false);
  let confirming = $state(false);
  let confirmTimer = 0;

  /** Tiles that slid into a merge, drawn under the new tile until the slide ends. */
  let ghosts = $state.raw<Tile2048[]>([]);
  let ghostTimer = 0;
  let ghostFrame = 0;
  let popped = $state.raw<ReadonlySet<number>>(new Set());
  let addedId = $state(0);
  /** "+12" over the score after a merge; the key restarts its animation. */
  let gain = $state({ n: 0, key: 0 });
  let width = $state(0);

  const phase = $derived(game.over ? 'over' : banner ? 'won' : 'playing');
  const newBest = $derived(game.score > 0 && (bestAtStart === null || game.score > bestAtStart));
  // One list, ordered by id, so a tile's element never moves in the page (which would stop
  // its slide); ids only grow, so new tiles land on top of the ones they replace.
  const shown = $derived([...ghosts, ...game.tiles].sort((a, b) => a.id - b.id));
  const values = $derived.by(() => {
    const v = Array<number>(game.size * game.size).fill(0);
    for (const tile of game.tiles) v[tile.cell] = tile.value;
    return v;
  });
  const GAP = 10;
  const cellPx = $derived(Math.max(0, (width - GAP * (game.size + 1)) / game.size));
  const fontFor = (v: number) => cellPx * ([0.5, 0.5, 0.44, 0.36, 0.29, 0.24][String(v).length] ?? 0.2);

  function play(dir: Dir2048) {
    if (blocked || phase !== 'playing') return;
    const r = move2048(game, dir, Math.random);
    if (!r.moved) return;
    clearTimeout(ghostTimer);
    cancelAnimationFrame(ghostFrame);
    ghosts = r.absorbed;
    // Counted from the first frame that shows the slide, so a slow phone still sees it whole.
    // Left a little longer than the slide: they sit under the merged tile, so it does no harm.
    ghostFrame = requestAnimationFrame(() => (ghostTimer = window.setTimeout(() => (ghosts = []), SLIDE_MS + 80)));
    popped = new Set(r.merged.map((m) => m.id));
    addedId = r.added?.id ?? 0;
    game = r.state;
    best = recordBest(store, '2048', game.score, 'higher').best;
    if (r.gained) {
      gain = { n: r.gained, key: gain.key + 1 };
      sound.play('2048/merge');
    }
    if (r.reached) {
      banner = true;
      sound.play('win');
    } else if (game.over) sound.play('lose');
    save();
  }

  function newGame() {
    if (!game.over && game.score > 0 && !confirming) {
      confirming = true;
      clearTimeout(confirmTimer);
      confirmTimer = window.setTimeout(() => (confirming = false), 3000);
      return;
    }
    confirming = false;
    clearTimeout(ghostTimer);
    cancelAnimationFrame(ghostFrame);
    ghosts = [];
    popped = new Set();
    banner = false;
    bestAtStart = readBest(store, '2048');
    game = initial2048(Math.random);
    addedId = 0;
    save();
  }

  const KEYS: Record<string, Dir2048> = {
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
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const dir = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (!dir || (e.target as HTMLElement | null)?.closest?.('input, textarea')) return;
    e.preventDefault();
    play(dir);
  }

  // One swipe is one move, made as soon as the finger has gone far enough.
  let sx = 0;
  let sy = 0;
  let tracking = false;
  const SWIPE_PX = 24;

  function down(e: PointerEvent) {
    sound.warm();
    sound.preload(['2048/merge']);
    tracking = true;
    sx = e.clientX;
    sy = e.clientY;
  }

  function move(e: PointerEvent) {
    if (!tracking) return;
    const dx = e.clientX - sx;
    const dy = e.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return;
    tracking = false;
    play(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
  }

  onMount(() => {
    sound.preload(['2048/merge']);
    if (!restored) save();
    return () => {
      clearTimeout(ghostTimer);
      cancelAnimationFrame(ghostFrame);
      clearTimeout(confirmTimer);
    };
  });
</script>

<svelte:window onkeydown={onKey} />

<section
  class="g2048"
  data-testid="g2048"
  data-state={phase}
  data-score={game.score}
  data-board={values.join(',')}
>
  <div class="bar">
    <p class="score">
      <span>{t.score}</span>
      {#key game.score}<b class="pop" data-testid="g2048-score">{game.score}</b>{/key}
      {#key gain.key}{#if gain.n}<i class="gain" aria-hidden="true">+{gain.n}</i>{/if}{/key}
    </p>
    <p><span>{t.best}</span> <b data-testid="g2048-best">{best ?? '–'}</b></p>
    <button class="btn btn-quiet small" onclick={newGame} data-testid="g2048-new">
      {confirming ? t.confirmNew : t.newGame}
    </button>
  </div>

  <!-- The board takes swipes and the arrow keys, so it is announced as one control. Cells keep
       their places in right-to-left languages too, so a swipe left moves tiles left. -->
  <div
    class="board"
    dir="ltr"
    role="application"
    aria-label={fmt(t.board, { score: game.score })}
    aria-describedby="g2048-rows"
    style:--n={game.size}
    style:--gap="{GAP}px"
    style:--slide="{SLIDE_MS}ms"
    bind:clientWidth={width}
    onpointerdown={down}
    onpointermove={move}
    onpointerup={() => (tracking = false)}
    onpointercancel={() => (tracking = false)}
  >
    {#each values as _, i (i)}
      <span class="cell" style:--r={Math.floor(i / game.size)} style:--c={i % game.size}></span>
    {/each}
    {#each shown as tile (tile.id)}
      <span
        class="tile v{Math.min(tile.value, 4096)}"
        class:merged={popped.has(tile.id)}
        class:added={tile.id === addedId}
        style:--r={Math.floor(tile.cell / game.size)}
        style:--c={tile.cell % game.size}
        style:font-size="{fontFor(tile.value)}px"
        data-testid="g2048-tile">{tile.value}</span
      >
    {/each}

    {#if phase !== 'playing'}
      <div class="veil" data-testid="g2048-veil">
        {#if phase === 'won'}
          <h2>{t.won}</h2>
          <p>{t.wonSub}</p>
          <button class="btn btn-primary" onclick={() => (banner = false)} data-testid="g2048-keep">{t.keepGoing}</button>
          <button class="btn btn-quiet" onclick={newGame} data-testid="g2048-again">{t.newGame}</button>
        {:else}
          <h2>{t.over}</h2>
          <p class="final" data-testid="g2048-final">{fmt(t.final, { score: game.score })}</p>
          {#if newBest}<p class="new" data-testid="g2048-new-best">{t.newBest}</p>{/if}
          <button class="btn btn-primary" onclick={newGame} data-testid="g2048-again">{t.again}</button>
        {/if}
      </div>
    {/if}
  </div>

  <p class="hint">{t.hint}</p>

  <div id="g2048-rows" class="visually-hidden">
    {#each Array.from({ length: game.size }, (_, r) => r) as r (r)}
      <p>{fmt(t.row, { r: r + 1, v: values.slice(r * game.size, (r + 1) * game.size).map((v) => v || t.empty).join(', ') })}</p>
    {/each}
  </div>
  <p class="visually-hidden" aria-live="polite">
    {phase === 'over' ? `${t.over}. ${fmt(t.final, { score: game.score })}` : phase === 'won' ? t.won : ''}
  </p>
</section>

<style>
  .g2048 {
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
  .score {
    position: relative;
  }
  .gain {
    position: absolute;
    inset-inline-end: -4px;
    top: -14px;
    color: var(--orange-dark);
    font-style: normal;
    font-weight: var(--w-display);
    pointer-events: none;
    animation: rise 700ms ease-out forwards;
  }
  @keyframes rise {
    from {
      opacity: 1;
      transform: translateY(6px);
    }
    to {
      opacity: 0;
      transform: translateY(-18px);
    }
  }
  .pop {
    animation: pop 260ms cubic-bezier(0.3, 1.6, 0.5, 1);
  }
  @keyframes pop {
    from {
      transform: scale(1.3);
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
    background: var(--ink);
    box-shadow: var(--shadow-card);
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    overflow: hidden;
  }
  /* Cells and tiles share one size and one way to be placed: a transform, which slides
     smoothly without making the browser lay the page out again. */
  .cell,
  .tile {
    position: absolute;
    top: var(--gap);
    left: var(--gap);
    width: calc((100% - var(--gap) * (var(--n) + 1)) / var(--n));
    aspect-ratio: 1;
    border-radius: 12px;
    transform: translate(calc(var(--c) * (100% + var(--gap))), calc(var(--r) * (100% + var(--gap))));
  }
  .cell {
    background: rgb(255 255 255 / 0.08);
  }
  .tile {
    display: grid;
    place-items: center;
    font-weight: var(--w-display);
    letter-spacing: var(--track-headline);
    font-variant-numeric: tabular-nums;
    line-height: 1;
    background: var(--white);
    color: var(--ink);
    transition: transform var(--slide) ease-out;
    will-change: transform;
  }
  /* Hop Orange gets stronger as the number grows; from 128 the text turns white. */
  .v4 {
    background: #ffe8de;
  }
  .v8 {
    background: #ffc8b0;
  }
  .v16 {
    background: #ffa47f;
  }
  .v32 {
    background: #ff7f4f;
  }
  .v64 {
    background: var(--orange);
  }
  .v128 {
    background: #e04a14;
    color: var(--white);
  }
  .v256 {
    background: var(--orange-dark);
    color: var(--white);
  }
  .v512 {
    background: #a8320a;
    color: var(--white);
  }
  .v1024 {
    background: #8a2908;
    color: var(--white);
  }
  .v2048 {
    background: var(--orange);
    color: var(--white);
    box-shadow:
      0 0 0 3px var(--white),
      0 0 24px 4px rgb(255 90 32 / 0.7);
  }
  .v4096 {
    background: var(--white);
    color: var(--orange-dark);
    box-shadow: 0 0 0 3px var(--orange);
  }
  /* Content moves with the tile, so the pop scales the number rather than the tile's place. */
  .merged {
    animation: merge 180ms ease-out var(--slide) backwards;
  }
  .added {
    animation: appear 160ms ease-out var(--slide) backwards;
  }
  @keyframes merge {
    0% {
      scale: 0.6;
    }
    55% {
      scale: 1.16;
    }
    100% {
      scale: 1;
    }
  }
  @keyframes appear {
    from {
      scale: 0;
      opacity: 0;
    }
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
    background: rgb(255 255 255 / 0.9);
    z-index: 1;
    animation: fade 240ms ease-out;
  }
  @keyframes fade {
    from {
      opacity: 0;
    }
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
  .hint {
    color: var(--grey);
    font-size: 14px;
  }
  @media (prefers-reduced-motion: reduce) {
    .tile {
      transition: none;
    }
    .merged,
    .added,
    .pop,
    .gain,
    .veil {
      animation: none;
    }
  }
</style>
