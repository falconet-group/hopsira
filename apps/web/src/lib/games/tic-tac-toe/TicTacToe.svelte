<script lang="ts">
  // Tic-Tac-Toe board. Draws the server's state and asks for moves; the server decides.
  // X (seat 0) in Hop Orange, O (seat 1) in navy; marks draw themselves in, the winning line
  // sweeps across. Colour is never the only cue: X and O differ in shape.
  import { untrack } from 'svelte';
  import { fmt } from '@hopsira/i18n';
  import type { RoomView, Seat, TicTacToeState } from '@hopsira/games';
  import { isShared } from '../seats';
  import type { VersusGameProps } from '../types';

  let { room, g, sound }: VersusGameProps = $props();

  const v = $derived(room.view as RoomView<TicTacToeState> | null);
  const st = $derived(v?.state ?? null);
  const myTurn = $derived(v?.status === 'playing' && v.turn === v.you);
  let pendingCell = $state<number | null>(null);

  // A sound when the other player's mark appears.
  let seen: (Seat | null)[] = [];
  let seenRound = 0;
  $effect(() => {
    const cells = st?.cells;
    const view = v;
    if (!cells || !view) return;
    untrack(() => {
      // On a shared phone every move was tapped here and already made its sound.
      const fresh = cells.some((c, i) => c !== null && c !== view.you && seen[i] === null);
      if (view.round === seenRound && fresh && !isShared(view)) {
        sound.play('opponent');
      }
      seen = cells.slice();
      seenRound = view.round;
    });
  });

  async function tap(i: number) {
    if (!st || !v) return;
    if (!myTurn || st.cells[i] !== null || room.busy) {
      if (v.status === 'playing' && st.cells[i] === null) sound.play('error');
      return;
    }
    pendingCell = i;
    sound.play('place');
    const ok = await room.move({ cell: i });
    pendingCell = null;
    if (!ok) sound.play('error');
  }

  function onKey(e: KeyboardEvent, i: number) {
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 };
    const d = moves[e.key];
    if (d === undefined) return;
    e.preventDefault();
    const next = i + d;
    if (next < 0 || next > 8 || (Math.abs(d) === 1 && Math.floor(next / 3) !== Math.floor(i / 3))) return;
    document.querySelector<HTMLButtonElement>(`[data-testid="ttt-cell"][data-index="${next}"]`)?.focus();
  }

  const center = (i: number) => [(i % 3) + 0.5, Math.floor(i / 3) + 0.5] as const;
  const line = $derived.by(() => {
    if (!st?.line) return null;
    const [a, b] = [center(st.line[0]!), center(st.line[2]!)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    const ext = 0.32 / len; // run a little past the outer cells
    return { x1: a[0] - dx * ext, y1: a[1] - dy * ext, x2: b[0] + dx * ext, y2: b[1] + dy * ext, winner: st.cells[st.line[0]!] };
  });
  const label = (i: number) => {
    const c = st?.cells[i];
    const val = c === 0 ? 'X' : c === 1 ? 'O' : g.ttt.empty;
    return fmt(g.ttt.cell, { r: Math.floor(i / 3) + 1, c: (i % 3) + 1, v: val });
  };
</script>

{#if st && v}
  <div class="board" class:mine={myTurn} role="grid" aria-label={g.ttt.board} dir="ltr" data-testid="ttt-board">
    {#each [0, 1, 2] as r (r)}
      <div class="row" role="row">
        {#each [0, 1, 2] as c (c)}
          {@const i = r * 3 + c}
          {@const mark = st.cells[i]}
          <button
            class="cell"
            role="gridcell"
            aria-label={label(i)}
            aria-disabled={!myTurn || mark !== null}
            onclick={() => tap(i)}
            onkeydown={(e) => onKey(e, i)}
            data-testid="ttt-cell"
            data-index={i}
            data-mark={mark === 0 ? 'x' : mark === 1 ? 'o' : ''}
          >
            {#if mark === 0 || (mark === null && pendingCell === i && v.you === 0)}
              <svg viewBox="0 0 100 100" class="x" class:ghost={mark === null} aria-hidden="true">
                <path d="M26 26L74 74" /><path d="M74 26L26 74" />
              </svg>
            {:else if mark === 1 || (mark === null && pendingCell === i && v.you === 1)}
              <svg viewBox="0 0 100 100" class="o" class:ghost={mark === null} aria-hidden="true">
                <circle cx="50" cy="50" r="25" />
              </svg>
            {/if}
          </button>
        {/each}
      </div>
    {/each}
    <svg class="grid-lines" viewBox="0 0 3 3" aria-hidden="true" preserveAspectRatio="none">
      <path d="M1 0.12V2.88M2 0.12V2.88M0.12 1H2.88M0.12 2H2.88" />
    </svg>
    {#if line}
      <svg class="win" viewBox="0 0 3 3" aria-hidden="true" data-winner={line.winner}>
        <line x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} pathLength="1" />
      </svg>
    {/if}
  </div>
{/if}

<style>
  .board {
    position: relative;
    display: grid;
    aspect-ratio: 1;
    width: min(100%, 420px);
    margin-inline: auto;
    padding: 4%;
    border-radius: var(--r-card);
    background: var(--white);
    box-shadow: var(--shadow-card);
    transition: box-shadow 200ms ease;
  }
  .board.mine {
    box-shadow: 0 0 0 3px var(--orange), var(--shadow-card);
  }
  .row {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
  }
  .cell {
    position: relative;
    z-index: 1;
    display: grid;
    place-items: center;
    padding: 0;
    border: 0;
    border-radius: 14px;
    background: transparent;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    touch-action: manipulation;
  }
  .cell[aria-disabled='true'] {
    cursor: default;
  }
  .board.mine .cell[data-mark='']:hover,
  .board.mine .cell[data-mark='']:focus-visible {
    background: var(--orange-tint);
  }
  .cell svg {
    width: 82%;
    height: 82%;
    fill: none;
    stroke-linecap: round;
    stroke-width: 13;
  }
  .x {
    stroke: var(--orange);
  }
  .o {
    stroke: var(--ink);
  }
  .x path,
  .o circle {
    stroke-dasharray: 160;
    stroke-dashoffset: 0;
    animation: draw 260ms cubic-bezier(0.3, 0.7, 0.4, 1) both;
  }
  .x path + path {
    animation-delay: 110ms;
  }
  .ghost {
    opacity: 0.35;
  }
  .ghost path,
  .ghost circle {
    animation: none;
  }
  @keyframes draw {
    from {
      stroke-dashoffset: 160;
    }
  }
  .grid-lines,
  .win {
    position: absolute;
    inset: 4%;
    width: 92%;
    height: 92%;
    pointer-events: none;
  }
  .grid-lines path {
    fill: none;
    stroke: var(--stone);
    stroke-width: 0.045;
    stroke-linecap: round;
  }
  .win {
    z-index: 2;
  }
  .win line {
    stroke: var(--ink);
    stroke-width: 0.11;
    stroke-linecap: round;
    stroke-dasharray: 1;
    stroke-dashoffset: 0;
    opacity: 0.85;
    animation: sweep 420ms cubic-bezier(0.5, 0, 0.3, 1) 200ms both;
  }
  .win[data-winner='1'] line {
    stroke: var(--orange);
  }
  @keyframes sweep {
    from {
      stroke-dashoffset: 1;
    }
  }
</style>
