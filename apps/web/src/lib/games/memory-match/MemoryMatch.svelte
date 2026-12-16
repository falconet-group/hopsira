<script lang="ts">
  // Memory Match: tap two cards; a pair stays up, a miss turns back. The rules live in
  // @hopsira/games (memory-match.ts); this file flips the cards (a CSS 3D turn, cheap on phones),
  // keeps the clock, which stops while the Ready alert shows or the page is hidden, and keeps
  // the game in progress on the phone. The best is the fewest moves, kept per level.
  import { onMount, untrack } from 'svelte';
  import { fmt } from '@hopsira/i18n';
  import {
    MEMORY_LEVELS,
    Stopwatch,
    formatClock,
    memoryDeal,
    memoryFlip,
    memoryFound,
    memoryHide,
    parseMemory,
    readBest,
    recordBest,
    type MemoryLevel,
    type MemoryState,
  } from '@hopsira/games';
  import type { SoloGameProps } from '../types';
  import MemoryFace from './MemoryFace.svelte';

  let { g, sound, blocked, store }: SoloGameProps = $props();
  const t = $derived(g.mm);

  const SAVE = 'hopsira.games.memory-match.game';
  const LEVEL = 'hopsira.games.memory-match.level';
  const LEVELS = Object.keys(MEMORY_LEVELS) as MemoryLevel[];
  /** How long a missed pair stays face up, unless the guest taps on first. */
  const MISS_MS = 900;
  const FLIP_MS = 260;

  const get = (k: string) => {
    try {
      return store?.getItem(k) ?? null;
    } catch {
      return null;
    }
  };
  const put = (k: string, v: string) => {
    try {
      store?.setItem(k, v);
    } catch {
      /* storage full or blocked: nothing is kept */
    }
  };

  function load(): { game: MemoryState; ms: number; bestAtStart: number | null } | null {
    try {
      const saved = JSON.parse(get(SAVE) ?? 'null') as { game?: unknown; ms?: unknown; bestAtStart?: unknown } | null;
      const game = parseMemory(saved?.game);
      if (!game || game.over) return null;
      const ms = typeof saved?.ms === 'number' && saved.ms >= 0 ? saved.ms : 0;
      return { game, ms, bestAtStart: typeof saved?.bestAtStart === 'number' ? saved.bestAtStart : null };
    } catch {
      return null;
    }
  }

  const restored = untrack(() => load());
  const savedLevel = untrack(() => get(LEVEL)) as MemoryLevel | null;
  let level = $state<MemoryLevel>(restored?.game.level ?? (savedLevel && LEVELS.includes(savedLevel) ? savedLevel : 'medium'));
  let game = $state.raw<MemoryState>(restored?.game ?? memoryDeal(untrack(() => level), Math.random));
  let bestAtStart = $state<number | null>(restored ? restored.bestAtStart : untrack(() => readBest(store, 'memory-match', level)));
  let best = $state<number | null>(untrack(() => readBest(store, 'memory-match', level)));
  let deal = $state(0);
  let confirming = $state(false);
  let said = $state('');

  // The clock counts from the first card turned, and stops while the game must not run.
  const watch = new Stopwatch(() => performance.now());
  let banked = untrack(() => restored?.ms ?? 0);
  let elapsed = $state(untrack(() => restored?.ms ?? 0));
  const started = $derived(game.moves > 0 || game.open.length > 0);
  $effect(() => {
    if (started && !game.over && !blocked) {
      watch.start();
      const id = setInterval(() => (elapsed = banked + watch.elapsed()), 250);
      return () => {
        clearInterval(id);
        watch.pause();
        elapsed = banked + watch.elapsed();
      };
    }
  });
  // Keep the time when the game has to stop (Ready alert, page hidden). Not in the clean-up
  // above: Svelte runs that with the values from before the change, which would save the
  // board as it was one move ago.
  $effect(() => {
    if (blocked) untrack(save);
  });

  const newBest = $derived(game.over && (bestAtStart === null || game.moves < bestAtStart));
  const cols = $derived(MEMORY_LEVELS[game.level].cols);
  const shapeName = (i: number) => t.shapes[game.faces[i]!] ?? '';

  let missTimer = 0;
  let confirmTimer = 0;

  function save() {
    if (game.over) put(SAVE, 'null');
    else put(SAVE, JSON.stringify({ game, ms: banked + watch.elapsed(), bestAtStart }));
  }

  function flip(i: number) {
    if (blocked) return;
    const before = game;
    const r = memoryFlip(game, i);
    if (!r.flipped) return;
    clearTimeout(missTimer);
    game = r.state;
    sound.play('memory-match/card-flip');
    if (r.pair) {
      said = fmt(t.pair, { shape: shapeName(i) });
      window.setTimeout(() => sound.play(game.over ? 'win' : 'memory-match/pair-found'), FLIP_MS);
    } else if (r.miss) {
      said = fmt(t.miss, { a: shapeName(before.open.length === 1 ? before.open[0]! : i), b: shapeName(i) });
      missTimer = window.setTimeout(() => (game = memoryHide(game)), MISS_MS);
    }
    if (game.over) {
      watch.pause();
      elapsed = banked + watch.elapsed();
      best = recordBest(store, 'memory-match', game.moves, 'lower', game.level).best;
    }
    save();
  }

  function start(next: MemoryLevel = level) {
    clearTimeout(missTimer);
    level = next;
    put(LEVEL, next);
    watch.reset();
    banked = 0;
    elapsed = 0;
    best = readBest(store, 'memory-match', next);
    bestAtStart = best;
    game = memoryDeal(next, Math.random);
    deal++;
    said = '';
    confirming = false;
    save();
  }

  function newGame() {
    if (started && !game.over && !confirming) {
      confirming = true;
      clearTimeout(confirmTimer);
      confirmTimer = window.setTimeout(() => (confirming = false), 3000);
      return;
    }
    start();
  }

  onMount(() => {
    sound.preload(['memory-match/card-flip', 'memory-match/pair-found']);
    return () => {
      clearTimeout(missTimer);
      clearTimeout(confirmTimer);
    };
  });
</script>

{#snippet levels()}
  <div class="levels" role="group" aria-label={t.level}>
    {#each LEVELS as l (l)}
      <button class="lv" aria-pressed={game.level === l} onclick={() => game.level !== l || game.over ? start(l) : undefined} data-testid="mm-level" data-level={l}>
        {g.lobby[l]}
      </button>
    {/each}
  </div>
{/snippet}

<section
  class="mm"
  data-testid="mm"
  data-state={game.over ? 'over' : started ? 'playing' : 'ready'}
  data-moves={game.moves}
  data-level={game.level}
  data-faces={game.faces.join(',')}
>
  <div class="bar">
    <p><span>{t.moves}</span> {#key game.moves}<b class="pop" data-testid="mm-moves">{game.moves}</b>{/key}</p>
    <p><span>{t.time}</span> <b data-testid="mm-time">{formatClock(elapsed)}</b></p>
    <p><span>{t.best}</span> <b data-testid="mm-best">{best ?? '–'}</b></p>
    {#if started && !game.over}
      <button class="btn btn-quiet small" onclick={newGame} data-testid="mm-new">{confirming ? t.confirmNew : t.newGame}</button>
    {/if}
  </div>

  {#if !started}{@render levels()}{/if}

  <div class="wrap">
    {#key deal}
      <div class="grid" style:--cols={cols} role="group" aria-label={fmt(t.board, { found: memoryFound(game), pairs: game.faces.length / 2 })}>
        {#each game.faces as face, i (i)}
          {@const up = game.matched[i] || game.open.includes(i)}
          <button
            class="card"
            class:up
            class:done={game.matched[i]}
            class:miss={game.open.length === 2 && game.open.includes(i)}
            style:--i={i}
            onclick={() => flip(i)}
            aria-label={fmt(t.card, { n: i + 1, v: game.matched[i] ? fmt(t.found, { shape: t.shapes[face] ?? '' }) : up ? (t.shapes[face] ?? '') : t.hidden })}
            aria-disabled={game.matched[i]}
            data-testid="mm-card"
            data-index={i}
          >
            <span class="inner">
              <span class="back"><i></i></span>
              <span class="face"><MemoryFace {face} /></span>
            </span>
          </button>
        {/each}
      </div>
    {/key}

    {#if game.over}
      <div class="veil" data-testid="mm-veil">
        <h2>{t.done}</h2>
        <p class="final" data-testid="mm-final">{fmt(t.final, { moves: game.moves, time: formatClock(elapsed) })}</p>
        {#if newBest}<p class="new" data-testid="mm-new-best">{t.newBest}</p>{/if}
        <button class="btn btn-primary" onclick={() => start()} data-testid="mm-again">{t.again}</button>
        {@render levels()}
      </div>
    {/if}
  </div>

  {#if !started}<p class="hint">{t.hint}</p>{/if}
  <p class="visually-hidden" aria-live="polite">{game.over ? `${t.done} ${fmt(t.final, { moves: game.moves, time: formatClock(elapsed) })}` : said}</p>
</section>

<style>
  .mm {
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
    font-size: 22px;
    font-weight: var(--w-display);
    font-variant-numeric: tabular-nums;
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
  .levels {
    display: flex;
    gap: var(--s2);
    justify-content: center;
  }
  .lv {
    min-height: 44px;
    padding: 0 var(--s4);
    border: 0;
    border-radius: var(--r-pill);
    background: var(--stone);
    color: var(--ink);
    font: inherit;
    font-weight: var(--w-label);
  }
  .lv[aria-pressed='true'] {
    background: var(--ink);
    color: var(--white);
  }
  .wrap {
    position: relative;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(var(--cols), 1fr);
    gap: var(--s2);
    max-width: calc(var(--cols) * 96px);
    margin-inline: auto;
  }
  .card {
    aspect-ratio: 1;
    padding: 0;
    border: 0;
    background: none;
    perspective: 600px;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    animation: dealt 300ms ease-out backwards;
    animation-delay: calc(var(--i) * 18ms);
  }
  @keyframes dealt {
    from {
      opacity: 0;
      transform: translateY(10px) scale(0.92);
    }
  }
  .inner {
    position: relative;
    display: block;
    width: 100%;
    height: 100%;
    transform-style: preserve-3d;
    transition: transform 260ms ease-out;
  }
  .up .inner {
    transform: rotateY(180deg);
  }
  .back,
  .face {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    border-radius: 14px;
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
  }
  /* The back: navy with the logo's hopping dot. */
  .back {
    background: var(--ink);
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.06);
  }
  .back i {
    width: 22%;
    aspect-ratio: 1;
    border-radius: 50%;
    background: var(--orange);
    translate: 0 -12%;
  }
  .card:active:not(.up) .back {
    transform: scale(0.96);
  }
  .face {
    background: var(--white);
    box-shadow: var(--shadow-card);
    transform: rotateY(180deg);
  }
  .done .face {
    background: var(--orange-tint);
    animation: found 320ms ease-out 200ms;
  }
  .miss .face {
    animation: shake 300ms ease-in-out 240ms;
  }
  @keyframes found {
    50% {
      scale: 1.08;
    }
  }
  @keyframes shake {
    25% {
      translate: -5px 0;
    }
    75% {
      translate: 5px 0;
    }
  }
  .card:focus-visible {
    outline: none;
  }
  .card:focus-visible .inner {
    border-radius: 14px;
    box-shadow: var(--focus);
  }
  .veil {
    position: absolute;
    inset: -4px;
    display: grid;
    place-content: center;
    justify-items: center;
    gap: var(--s3);
    padding: var(--s4);
    border-radius: var(--r-tile);
    text-align: center;
    background: rgb(255 255 255 / 0.9);
    animation: fade 300ms ease-out 300ms backwards;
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
  .final {
    font-size: 20px;
  }
  .new {
    padding: var(--s1) var(--s3);
    border-radius: var(--r-pill);
    background: var(--orange-tint);
    color: var(--orange-dark);
    font-weight: var(--w-label);
  }
  .hint {
    color: var(--grey);
    font-size: 14px;
    text-align: center;
  }
  @media (prefers-reduced-motion: reduce) {
    .inner {
      transition: none;
    }
    .card,
    .done .face,
    .miss .face,
    .pop,
    .veil {
      animation: none;
    }
  }
</style>
