<script lang="ts">
  // Minesweeper: open every square that hides no mine. The rules live in @hopsira/games
  // (minesweeper.ts) and the field in MinesField.svelte; this file plays the moves, keeps the
  // clock (stopped while the Ready alert shows or the page is hidden) and keeps the game in
  // progress on the phone. The best is the fastest clear, kept per level.
  import { onMount, tick, untrack } from 'svelte';
  import { fmt } from '@hopsira/i18n';
  import {
    MINES_LEVELS,
    Stopwatch,
    formatClock,
    minesFlag,
    minesLeft,
    minesNew,
    minesReveal,
    minesStarted,
    parseMines,
    readBest,
    recordBest,
    type MinesLevel,
    type MinesState,
  } from '@hopsira/games';
  import type { SoloGameProps } from '../types';
  import MinesField from './MinesField.svelte';
  import MinesIcon from './MinesIcon.svelte';

  let { g, sound, blocked, store }: SoloGameProps = $props();
  const t = $derived(g.mines);

  const SAVE = 'hopsira.games.minesweeper.game';
  const LEVEL = 'hopsira.games.minesweeper.level';
  const LEVELS = Object.keys(MINES_LEVELS) as MinesLevel[];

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

  function load(): { game: MinesState; ms: number } | null {
    try {
      const saved = JSON.parse(get(SAVE) ?? 'null') as { game?: unknown; ms?: unknown } | null;
      const game = parseMines(saved?.game);
      if (!game) return null;
      return { game, ms: typeof saved?.ms === 'number' && saved.ms >= 0 ? saved.ms : 0 };
    } catch {
      return null;
    }
  }

  const restored = untrack(() => load());
  const savedLevel = untrack(() => get(LEVEL)) as MinesLevel | null;
  let level = $state<MinesLevel>(restored?.game.level ?? (savedLevel && LEVELS.includes(savedLevel) ? savedLevel : 'easy'));
  let game = $state.raw<MinesState>(restored?.game ?? minesNew(untrack(() => level)));
  let best = $state<number | null>(untrack(() => readBest(store, 'minesweeper', level)));
  let newBest = $state(false);
  let flagMode = $state(false);
  /** The square last opened: an opened area ripples out from it. */
  let origin = $state(-1);
  let deal = $state(0);
  let confirming = $state(false);
  let said = $state('');
  let endEl = $state<HTMLElement>();
  /** The result panel comes in just after the last square, so the field shows first. */
  let ended = $state(false);
  let endTimer = 0;

  // The clock counts from the first square opened, and stops while the game must not run.
  const watch = new Stopwatch(() => performance.now());
  let banked = untrack(() => restored?.ms ?? 0);
  let elapsed = $state(untrack(() => restored?.ms ?? 0));
  const started = $derived(minesStarted(game));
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
  // Keep the time when the game has to stop. Not in the clean-up above: Svelte runs that with
  // the values from before the change, which would save the board as it was one move ago.
  $effect(() => {
    if (blocked) untrack(save);
  });

  function save() {
    if (game.over) put(SAVE, 'null');
    else put(SAVE, JSON.stringify({ game, ms: banked + watch.elapsed() }));
  }

  function act(i: number, flag: boolean) {
    if (blocked || game.over) return;
    if (flag && !game.open[i]) {
      const next = minesFlag(game, i);
      if (next === game) return;
      game = next;
      sound.play('minesweeper/flag');
      said = game.flags[i] ? fmt(t.flagSaid, { left: minesLeft(game) }) : t.unflagSaid;
      save();
      return;
    }
    const r = minesReveal(game, i, Math.random);
    if (!r.opened) return;
    origin = i;
    game = r.state;
    said = '';
    sound.play(r.boom ? 'minesweeper/mine' : game.over ? 'win' : 'minesweeper/reveal');
    if (game.over) finish();
    save();
  }

  function finish() {
    watch.pause();
    elapsed = banked + watch.elapsed();
    if (game.over === 'won') {
      const r = recordBest(store, 'minesweeper', Math.round(elapsed), 'lower', game.level);
      best = r.best;
      newBest = r.isNew;
    }
    endTimer = window.setTimeout(() => {
      ended = true;
      void tick().then(() => endEl?.scrollIntoView({ block: 'nearest' }));
    }, 450);
  }

  function start(next: MinesLevel = level) {
    level = next;
    put(LEVEL, next);
    watch.reset();
    banked = 0;
    elapsed = 0;
    best = readBest(store, 'minesweeper', next);
    newBest = false;
    clearTimeout(endTimer);
    ended = false;
    game = minesNew(next);
    origin = -1;
    flagMode = false;
    deal++;
    said = '';
    confirming = false;
    save();
  }

  let confirmTimer = 0;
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
    sound.preload(['minesweeper/reveal', 'minesweeper/flag', 'minesweeper/mine']);
    return () => {
      clearTimeout(confirmTimer);
      clearTimeout(endTimer);
    };
  });
</script>

{#snippet levels()}
  <div class="levels" role="group" aria-label={t.level}>
    {#each LEVELS as l (l)}
      <button class="lv" aria-pressed={game.level === l} onclick={() => (game.level !== l || game.over ? start(l) : undefined)} data-testid="ms-level" data-level={l}>
        {g.lobby[l]}
      </button>
    {/each}
  </div>
{/snippet}

<section
  class="mines"
  data-testid="ms"
  data-state={game.over ?? (started ? 'playing' : 'ready')}
  data-level={game.level}
  data-mines={game.mines.flatMap((m, k) => (m ? [k] : [])).join(',')}
>
  <div class="bar">
    <p><span>{t.left}</span> <b data-testid="ms-left">{minesLeft(game)}</b></p>
    <p><span>{t.time}</span> <b data-testid="ms-time">{formatClock(elapsed)}</b></p>
    <p><span>{t.best}</span> <b data-testid="ms-best">{best === null ? '–' : formatClock(best)}</b></p>
    {#if started && !game.over}
      <button class="btn btn-quiet small" onclick={newGame} data-testid="ms-new">{confirming ? t.confirmNew : t.newGame}</button>
    {/if}
  </div>

  {#if !started}{@render levels()}{/if}

  {#key deal}
    <MinesField {game} {t} {flagMode} {origin} onact={act} onwarm={() => sound.warm()} />
  {/key}

  {#if !game.over}
    <div class="mode" role="group" aria-label={t.tapDoes}>
      <button aria-pressed={!flagMode} onclick={() => (flagMode = false)} data-testid="ms-dig"><i class="tile"></i>{t.dig}</button>
      <button aria-pressed={flagMode} onclick={() => (flagMode = true)} data-testid="ms-flag"><MinesIcon kind="flag" size="20px" />{t.flag}</button>
    </div>
  {:else if ended}
    <div class="end" bind:this={endEl} data-testid="ms-end" data-result={game.over}>
      <h2>{game.over === 'won' ? t.won : t.lost}</h2>
      {#if game.over === 'won'}<p class="final" data-testid="ms-final">{fmt(t.final, { time: formatClock(elapsed) })}</p>{/if}
      {#if newBest}<p class="new" data-testid="ms-new-best">{t.newBest}</p>{/if}
      <button class="btn btn-primary" onclick={() => start()} data-testid="ms-again">{t.again}</button>
      {@render levels()}
    </div>
  {/if}

  {#if !started}<p class="hint">{t.hint}</p>{/if}
  <p class="visually-hidden" aria-live="polite">
    {game.over === 'won' ? `${t.won} ${fmt(t.final, { time: formatClock(elapsed) })}` : game.over === 'lost' ? t.lost : said}
  </p>
</section>

<style>
  .mines {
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
  .small {
    margin-inline-start: auto;
    min-height: 44px;
  }
  .levels,
  .mode {
    display: flex;
    gap: var(--s2);
    justify-content: center;
  }
  .lv,
  .mode button {
    display: inline-flex;
    align-items: center;
    gap: var(--s2);
    min-height: 44px;
    padding: 0 var(--s4);
    border: 0;
    border-radius: var(--r-pill);
    background: var(--stone);
    color: var(--ink);
    font: inherit;
    font-weight: var(--w-label);
  }
  .lv[aria-pressed='true'],
  .mode button[aria-pressed='true'] {
    background: var(--ink);
    color: var(--white);
  }
  .tile {
    width: 14px;
    height: 14px;
    border-radius: 3px;
    background: currentColor;
    opacity: 0.35;
  }
  .end {
    display: grid;
    justify-items: center;
    gap: var(--s3);
    padding: var(--s4);
    border-radius: var(--r-tile);
    background: var(--white);
    box-shadow: var(--shadow-card);
    text-align: center;
    animation: rise 300ms ease-out;
  }
  @keyframes rise {
    from {
      opacity: 0;
      translate: 0 8px;
    }
  }
  .end h2 {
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
    .end {
      animation: none;
    }
  }
</style>
