<script lang="ts">
  // Four in a Row board (spec 11 §4.0). Draws the state and asks for moves; whoever runs the
  // room (the server, or this phone against the computer) decides. Hopsira's own look: a navy
  // frame with round holes, orange discs and white discs. The white disc carries a small dot,
  // so colour is never the only cue. Tap anywhere in a column; ←/→ and Enter work too.
  import { onMount, untrack } from 'svelte';
  import { fmt } from '@hopsira/i18n';
  import { C4_COLS, C4_ROWS, landingRow, type FourInARowState, type RoomView, type Seat } from '@hopsira/games';
  import { isShared } from '../seats';
  import type { VersusGameProps } from '../types';

  let { room, g, sound }: VersusGameProps = $props();

  const v = $derived(room.view as RoomView<FourInARowState> | null);
  const st = $derived(v?.state ?? null);
  const myTurn = $derived(v?.status === 'playing' && v.pausedUntil === null && v.turn === v.you);
  let pendingCol = $state<number | null>(null);
  let aimCol = $state<number | null>(null);
  const cols = Array.from({ length: C4_COLS }, (_, i) => i);
  const rows = Array.from({ length: C4_ROWS }, (_, i) => i);

  onMount(() => sound.preload(['four-in-a-row/disc-drop']));

  // The other side's disc lands with the same clack.
  let seenLast: number | null = null;
  let seenRound = 0;
  $effect(() => {
    const s = st;
    const view = v;
    if (!s || !view) return;
    untrack(() => {
      // On a shared phone every disc was dropped here and already made its sound.
      const theirs = s.last !== null && s.last !== seenLast && s.cells[s.last] !== view.you;
      if (view.round === seenRound && theirs && !isShared(view)) {
        sound.play('four-in-a-row/disc-drop');
      }
      seenLast = s.last;
      seenRound = view.round;
    });
  });

  async function drop(col: number) {
    if (!st || !v) return;
    const free = landingRow(st.cells, col) >= 0;
    if (!myTurn || !free || room.busy) {
      if (v.status === 'playing') sound.play('error');
      return;
    }
    pendingCol = col;
    sound.play('four-in-a-row/disc-drop');
    const ok = await room.move({ col });
    pendingCol = null;
    if (!ok) sound.play('error');
  }

  function onKey(e: KeyboardEvent, col: number) {
    const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = Math.min(C4_COLS - 1, Math.max(0, col + d));
    document.querySelector<HTMLButtonElement>(`[data-testid="c4-col"][data-col="${next}"]`)?.focus();
  }

  /** The cell where a ghost disc shows: the column being aimed at or just sent. */
  const ghost = $derived.by(() => {
    if (!st) return -1;
    const col = pendingCol ?? (myTurn ? aimCol : null);
    if (col === null) return -1;
    const r = landingRow(st.cells, col);
    return r < 0 ? -1 : r * C4_COLS + col;
  });
  const win = $derived(new Set(st?.line ?? []));
  const colLabel = (c: number) => {
    const free = st ? landingRow(st.cells, c) + 1 : 0;
    return free > 0 ? fmt(g.c4.column, { c: c + 1, n: free }) : fmt(g.c4.full, { c: c + 1 });
  };
  const discClass = (s: Seat | null | undefined) => (s === 0 ? 'p0' : s === 1 ? 'p1' : '');
</script>

{#if st && v}
  <div class="board" class:mine={myTurn} class:over={st.line !== null} role="group" aria-label={g.c4.board} dir="ltr" data-testid="c4-board">
    <div class="grid" aria-hidden="true">
      {#each rows as r (r)}
        {#each cols as c (c)}
          {@const i = r * C4_COLS + c}
          {@const who = st.cells[i]}
          <span class="hole" data-testid="c4-cell" data-index={i} data-owner={who ?? ''}>
            {#if who !== null}
              <span class="disc {discClass(who)}" class:drop={i === st.last} class:win={win.has(i)} style:--row={r}></span>
            {:else if i === ghost}
              <span class="disc ghost {discClass(v.you)}"></span>
            {/if}
          </span>
        {/each}
      {/each}
    </div>
    <div class="cols">
      {#each cols as c (c)}
        <button
          class="col"
          aria-label={colLabel(c)}
          aria-disabled={!myTurn || landingRow(st.cells, c) < 0}
          onclick={() => drop(c)}
          onkeydown={(e) => onKey(e, c)}
          onpointerenter={() => (aimCol = c)}
          onpointerleave={() => (aimCol = aimCol === c ? null : aimCol)}
          onfocus={() => (aimCol = c)}
          onblur={() => (aimCol = aimCol === c ? null : aimCol)}
          data-testid="c4-col"
          data-col={c}
        ></button>
      {/each}
    </div>
  </div>
{/if}

<style>
  .board {
    --gap: 5px;
    position: relative;
    width: min(100%, 440px);
    margin-inline: auto;
    padding: 3%;
    border-radius: 26px;
    background: var(--ink);
    box-shadow: var(--shadow-card);
    transition: box-shadow 200ms ease;
  }
  .board.mine {
    box-shadow: 0 0 0 3px var(--orange), var(--shadow-card);
  }
  .grid,
  .cols {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: var(--gap);
  }
  .cols {
    position: absolute;
    inset: 3%;
    gap: 0;
  }
  .hole {
    position: relative;
    aspect-ratio: 1;
    border-radius: 50%;
    background: var(--paper);
    box-shadow: inset 0 3px 4px rgb(0 0 0 / 0.25);
  }
  .disc {
    position: absolute;
    inset: 6%;
    border-radius: 50%;
  }
  .disc.p0 {
    background: var(--orange);
    box-shadow: inset 0 -3px 0 rgb(0 0 0 / 0.16);
  }
  .disc.p1 {
    background: var(--white);
    box-shadow:
      inset 0 0 0 2px var(--stone),
      inset 0 -3px 0 rgb(0 0 0 / 0.08);
  }
  /* The white disc's dot, so the two discs differ in shape as well as colour. */
  .disc.p1::after {
    content: '';
    position: absolute;
    inset: 36%;
    border-radius: 50%;
    background: var(--orange);
  }
  .disc.ghost {
    opacity: 0.4;
  }
  .disc.drop {
    animation: fall calc(160ms + var(--row) * 45ms) cubic-bezier(0.55, 0, 1, 0.45) both,
      settle 220ms ease-out calc(160ms + var(--row) * 45ms) both;
  }
  @keyframes fall {
    from {
      transform: translateY(calc((var(--row) + 1) * -118%));
    }
  }
  @keyframes settle {
    40% {
      transform: translateY(-9%);
    }
  }
  .disc.win {
    outline: 3px solid var(--white);
    outline-offset: 2px;
    animation: hop 520ms cubic-bezier(0.3, 1.5, 0.5, 1) 380ms 2 both;
  }
  /* The disc that completes the four falls first, then hops with the others. */
  .disc.drop.win {
    animation: fall calc(160ms + var(--row) * 45ms) cubic-bezier(0.55, 0, 1, 0.45) both,
      hop 520ms cubic-bezier(0.3, 1.5, 0.5, 1) 380ms 2;
  }
  .disc.p1.win {
    outline-color: var(--orange);
  }
  @keyframes hop {
    50% {
      transform: translateY(-16%);
    }
  }
  .col {
    padding: 0;
    border: 0;
    border-radius: 14px;
    background: transparent;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    touch-action: manipulation;
  }
  .col[aria-disabled='true'] {
    cursor: default;
  }
  .board.mine .col[aria-disabled='false']:hover,
  .board.mine .col[aria-disabled='false']:focus-visible {
    background: rgb(255 255 255 / 0.08);
  }
  .col:focus-visible {
    outline: 3px solid var(--orange);
    outline-offset: -3px;
  }
  @media (prefers-reduced-motion: reduce) {
    .disc.drop,
    .disc.win {
      animation: none;
    }
  }
</style>
