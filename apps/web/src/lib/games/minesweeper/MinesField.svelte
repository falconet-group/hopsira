<script lang="ts">
  // The Minesweeper field: draws the squares and turns taps, holds, right clicks and keys into
  // `onact(square, flag)`. Minesweeper.svelte owns the game, the clock and saving.
  import { onMount } from 'svelte';
  import { fmt } from '@hopsira/i18n';
  import type { GameMessages } from '@hopsira/i18n/games';
  import { MINES_LEVELS, minesCount, minesLeft, type MinesState } from '@hopsira/games';
  import MinesIcon from './MinesIcon.svelte';

  interface Props {
    game: MinesState;
    t: GameMessages['mines'];
    flagMode: boolean;
    /** The square last opened: an opened area ripples out from it. */
    origin: number;
    onact: (i: number, flag: boolean) => void;
    onwarm: () => void;
  }
  let { game, t, flagMode, origin, onact, onwarm }: Props = $props();

  /** Holding a square this long puts a flag on it (or takes it off). */
  const HOLD_MS = 380;
  let grid = $state<HTMLElement>();
  let focusAt = $state(0);

  const dims = $derived(MINES_LEVELS[game.level]);
  const row = (i: number) => Math.floor(i / dims.cols);
  const col = (i: number) => i % dims.cols;
  const ring = (i: number) => (origin < 0 ? 0 : Math.min(10, Math.max(Math.abs(row(i) - row(origin)), Math.abs(col(i) - col(origin)))));

  // The numbers only change when the mines are laid, not on every tap.
  let countsFor: boolean[] | null = null;
  let countsMemo: number[] = [];
  const counts = $derived.by(() => {
    if (game.mines !== countsFor) {
      countsFor = game.mines;
      countsMemo = game.mines.map((_, k) => minesCount(game, k));
    }
    return countsMemo;
  });

  interface View {
    key: string;
    open: boolean;
    cls: string;
    n: number;
    icon: '' | 'mine' | 'flag';
    label: string;
    d: number;
  }
  // One small object per square, reused while the square looks the same: Svelte then redraws
  // only the squares a tap changed, not every square on the field.
  let last: View[] = [];
  const views = $derived.by(() => {
    const lost = game.over === 'lost';
    const next = game.open.map((o, i): View => {
      const m = game.mines[i]!;
      const f = game.flags[i]!;
      const n = o && !m ? counts[i]! : 0;
      const shown = m && !o && lost && !f;
      const icon = (o && m) || shown ? 'mine' : !o && f ? 'flag' : '';
      const cls = ['cell', o && 'open', shown && 'shown', i === game.hit && 'hit', lost && f && !m && 'wrong'].filter(Boolean).join(' ');
      const prev = last[i];
      // An opened square keeps the ripple delay it opened with.
      const d = o || shown ? (prev?.open === o && prev.d ? prev.d : ring(i)) : 0;
      const v = o ? (m ? t.mine : n ? String(n) : t.empty) : f ? (lost && !m ? t.wrongFlag : t.flagged) : shown ? t.mine : t.closed;
      const label = fmt(t.cell, { row: row(i) + 1, col: col(i) + 1, v });
      const key = `${cls}|${n}|${icon}|${d}|${label}`;
      return prev?.key === key ? prev : { key, open: o, cls, n, icon, label, d };
    });
    last = next;
    return next;
  });

  // One set of handlers on the field instead of on each square. A hold flags; the click that
  // follows the hold is swallowed, so lifting the finger never opens the square as well. Moving
  // the finger (a scroll) cancels the hold.
  let holdTimer = 0;
  let held = -1;
  let downAt = { x: 0, y: 0 };
  let pointer = 'mouse';
  const cellOf = (e: Event) => {
    const el = (e.target as Element | null)?.closest<HTMLElement>('[data-index]');
    return el ? Number(el.dataset.index) : -1;
  };

  function down(e: PointerEvent) {
    onwarm();
    pointer = e.pointerType;
    held = -1;
    clearTimeout(holdTimer);
    const i = cellOf(e);
    if (i < 0 || game.over || game.open[i] || (e.pointerType === 'mouse' && e.button !== 0)) return;
    downAt = { x: e.clientX, y: e.clientY };
    holdTimer = window.setTimeout(() => {
      held = i;
      onact(i, true);
      try {
        navigator.vibrate?.(12);
      } catch {
        /* no vibration on this phone */
      }
    }, HOLD_MS);
  }
  function moved(e: PointerEvent) {
    if (Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 10) clearTimeout(holdTimer);
  }
  const lifted = () => clearTimeout(holdTimer);

  function clicked(e: MouseEvent) {
    const i = cellOf(e);
    if (i < 0) return;
    if (held === i) {
      held = -1;
      return;
    }
    onact(i, flagMode);
  }
  function menu(e: MouseEvent) {
    const i = cellOf(e);
    if (i < 0) return;
    e.preventDefault();
    // A right click flags. On a touch screen the hold has already done it.
    if (pointer === 'mouse') onact(i, true);
  }

  function key(e: KeyboardEvent) {
    const i = cellOf(e);
    if (i < 0) return;
    const { cols, rows } = dims;
    let to: number;
    if (e.key === 'f' || e.key === 'F') {
      e.preventDefault();
      onact(i, true);
      return;
    } else if (e.key === 'ArrowUp') to = i >= cols ? i - cols : i;
    else if (e.key === 'ArrowDown') to = i + cols < cols * rows ? i + cols : i;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const rtl = getComputedStyle(e.currentTarget as Element).direction === 'rtl';
      const step = (e.key === 'ArrowRight') !== rtl ? 1 : -1;
      to = col(i) + step >= 0 && col(i) + step < cols ? i + step : i;
    } else return;
    e.preventDefault();
    focusAt = to;
    grid?.querySelector<HTMLElement>(`[data-index="${to}"]`)?.focus();
  }

  onMount(() => () => clearTimeout(holdTimer));
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
  class="grid"
  class:flagging={flagMode && !game.over}
  bind:this={grid}
  style:--cols={dims.cols}
  role="group"
  aria-label={fmt(t.board, { rows: dims.rows, cols: dims.cols, left: minesLeft(game) })}
  onpointerdown={down}
  onpointermove={moved}
  onpointerup={lifted}
  onpointercancel={lifted}
  onclick={clicked}
  oncontextmenu={menu}
  onkeydown={key}
  onfocusin={(e) => (focusAt = Math.max(0, cellOf(e)))}
>
  {#each views as v, i (i)}
    <button class={v.cls} data-n={v.n || undefined} style:--d={v.d} tabindex={i === focusAt ? 0 : -1} aria-label={v.label} data-testid="ms-cell" data-index={i}>
      <span class="in">{#if v.n}{v.n}{:else if v.icon}<MinesIcon kind={v.icon} />{/if}</span>
    </button>
  {/each}
</div>

<style>
  .grid {
    display: grid;
    grid-template-columns: repeat(var(--cols), 1fr);
    gap: 3px;
    width: 100%;
    max-width: calc(var(--cols) * 46px);
    margin-inline: auto;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
  .cell {
    position: relative;
    display: block;
    aspect-ratio: 1;
    padding: 0;
    border: 0;
    border-radius: 7px;
    background: var(--ink);
    box-shadow: inset 0 -2px 0 rgb(0 0 0 / 0.25);
    color: var(--white);
    font: inherit;
    font-size: 20px;
    font-weight: var(--w-display);
    -webkit-tap-highlight-color: transparent;
  }
  /* The content sits in its own fixed box, so a number or flag appearing never makes the
     browser lay out the whole field again. */
  .in {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    contain: strict;
  }
  /* Feedback and animations change colour only: scaling or fading a square makes the browser
     give it its own layer, which costs a slow phone about a frame per square. */
  .cell:active:not(.open) {
    background: #34347a;
  }
  .flagging .cell:not(.open) {
    background: #23235a;
  }
  /* An opened area ripples out from the square tapped. */
  .cell.open {
    background: var(--white);
    box-shadow: inset 0 0 0 1px var(--line);
    color: var(--ink);
    animation: opened 170ms ease-out backwards;
    animation-delay: calc(var(--d) * 14ms);
  }
  @keyframes opened {
    from {
      background: var(--ink);
      color: transparent;
    }
  }
  .cell[data-n='2'] {
    color: var(--success);
  }
  .cell[data-n='3'] {
    color: var(--orange-dark);
  }
  .cell[data-n='4'] {
    color: var(--danger);
  }
  .cell[data-n='5'],
  .cell[data-n='6'],
  .cell[data-n='7'],
  .cell[data-n='8'] {
    color: var(--warning);
  }
  .cell.shown {
    background: var(--stone);
    box-shadow: none;
    color: var(--ink);
    animation: opened 260ms ease-out backwards;
    animation-delay: calc(var(--d) * 22ms);
  }
  .cell.hit {
    background: var(--orange);
    color: var(--ink);
    animation: boom 420ms ease-out;
  }
  @keyframes boom {
    from {
      background: var(--white);
    }
  }
  .wrong {
    opacity: 0.55;
  }
  .wrong::after {
    content: '';
    position: absolute;
    inset: 18%;
    background: linear-gradient(45deg, transparent 44%, var(--orange) 44% 56%, transparent 56%);
  }
  .cell:focus-visible {
    outline: none;
    box-shadow: var(--focus);
    z-index: 1;
  }
  @media (prefers-reduced-motion: reduce) {
    .cell.open,
    .cell.shown,
    .cell.hit {
      animation: none;
    }
  }
</style>
