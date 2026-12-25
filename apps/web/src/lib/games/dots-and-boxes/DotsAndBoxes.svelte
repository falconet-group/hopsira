<script lang="ts">
  // Dots and Boxes board. Draws the server's state and asks for lines; the server decides who
  // gets each box and whose turn it is. Seat 0 in Hop Orange with a round mark, seat 1 in navy
  // with a square mark, so colour is never the only cue. Lines are big tap targets (≥ 42 px).
  import { onMount, untrack } from 'svelte';
  import { fmt } from '@hopsira/i18n';
  import { boxCount, type DotsAndBoxesMove, type DotsAndBoxesState, type LineKind, type RoomView, type Seat } from '@hopsira/games';
  import { isShared, madeHere, seatName, seatOrder } from '../seats';
  import type { VersusGameProps } from '../types';

  let { room, g, sound }: VersusGameProps = $props();

  const v = $derived(room.view as RoomView<DotsAndBoxesState> | null);
  const st = $derived(v?.state ?? null);
  const myTurn = $derived(v?.status === 'playing' && v.pausedUntil === null && v.turn === v.you);
  let pending = $state<DotsAndBoxesMove | null>(null);

  onMount(() => sound.preload(['dots-and-boxes/line', 'dots-and-boxes/box']));

  const owner = (s: DotsAndBoxesState, m: DotsAndBoxesMove) => s[m.kind][m.index] ?? null;
  // You closed a box and move again: say so, it is the heart of the game.
  const again = $derived(Boolean(myTurn && st?.last && owner(st, st.last) === v?.you));

  // Sounds for what the other phone did: their line, and any box closed by anyone.
  let seenLines = -1;
  let seenBoxes = 0;
  let seenRound = 0;
  $effect(() => {
    const s = st;
    const view = v;
    if (!s || !view) return;
    untrack(() => {
      const lines = s.h.filter((x) => x !== null).length + s.v.filter((x) => x !== null).length;
      const boxes = s.boxes.filter((x) => x !== null).length;
      if (view.round === seenRound && seenLines >= 0) {
        if (boxes > seenBoxes) sound.play('dots-and-boxes/box');
        else if (lines > seenLines && s.last && !madeHere(view, owner(s, s.last))) sound.play('opponent');
      }
      seenLines = lines;
      seenBoxes = boxes;
      seenRound = view.round;
    });
  });

  async function draw(kind: LineKind, index: number) {
    if (!st || !v) return;
    const free = st[kind][index] === null;
    if (!myTurn || !free || room.busy) {
      if (v.status === 'playing' && free) sound.play('error');
      return;
    }
    pending = { kind, index };
    sound.play('dots-and-boxes/line');
    const ok = await room.move({ kind, index });
    pending = null;
    if (!ok) sound.play('error');
  }

  const isLast = (kind: LineKind, i: number) => st?.last?.kind === kind && st.last.index === i;
  const isPending = (kind: LineKind, i: number) => pending?.kind === kind && pending.index === i;
  const lineLabel = (kind: LineKind, i: number) => {
    if (!st) return '';
    const w = kind === 'h' ? st.cols : st.cols + 1;
    const who = st[kind][i] ?? null;
    const val = who === null ? g.dab.free : v && isShared(v) ? seatName(v, who, g) : who === v?.you ? g.dab.yours : g.dab.theirs;
    return fmt(kind === 'h' ? g.dab.hLine : g.dab.vLine, { r: Math.floor(i / w) + 1, c: (i % w) + 1, v: val });
  };
  const seatClass = (s: Seat | null) => (s === 0 ? 'p0' : s === 1 ? 'p1' : '');
</script>

{#if st && v}
  {@const [first, second] = seatOrder(v)}
  <div class="score" data-testid="dab-score">
    <span class="pill {seatClass(first)}" data-testid="dab-mine"><i class="mk" aria-hidden="true"></i>{seatName(v, first, g)} <b class="num">{boxCount(st, first)}</b></span>
    <span class="again" aria-live="polite" data-testid="dab-again">{again ? g.dab.again : ''}</span>
    <span class="pill {seatClass(second)}" data-testid="dab-theirs"><i class="mk" aria-hidden="true"></i>{seatName(v, second, g)} <b class="num">{boxCount(st, second)}</b></span>
  </div>

  <div
    class="board"
    class:mine={myTurn}
    style:--rows={st.rows}
    style:--cols={st.cols}
    role="group"
    aria-label={g.dab.board}
    dir="ltr"
    data-testid="dab-board"
  >
    {#each st.boxes as b, i (i)}
      <span
        class="box {seatClass(b)}"
        style:grid-row={2 * Math.floor(i / st.cols) + 2}
        style:grid-column={2 * (i % st.cols) + 2}
        data-testid="dab-box"
        data-owner={b ?? ''}
        aria-hidden="true"
      ><i class="mk"></i></span>
    {/each}

    {#each Array(st.rows + 1) as _, r (r)}
      {#each Array(st.cols + 1) as __, c (c)}
        <span class="dot" style:grid-row={2 * r + 1} style:grid-column={2 * c + 1} aria-hidden="true"></span>
      {/each}
      {#each Array(st.cols) as _, c (c)}
        {@const i = r * st.cols + c}
        <button
          class="line h {seatClass(st.h[i] ?? null)}"
          class:last={isLast('h', i)}
          class:ghost={isPending('h', i) && st.h[i] === null}
          style:grid-row={2 * r + 1}
          style:grid-column={2 * c + 2}
          aria-label={lineLabel('h', i)}
          aria-disabled={!myTurn || st.h[i] !== null}
          onclick={() => draw('h', i)}
          data-testid="dab-line"
          data-kind="h"
          data-index={i}
          data-owner={st.h[i] ?? ''}
        ></button>
      {/each}
      {#if r < st.rows}
        {#each Array(st.cols + 1) as _, c (c)}
          {@const i = r * (st.cols + 1) + c}
          <button
            class="line v {seatClass(st.v[i] ?? null)}"
            class:last={isLast('v', i)}
            class:ghost={isPending('v', i) && st.v[i] === null}
            style:grid-row={2 * r + 2}
            style:grid-column={2 * c + 1}
            aria-label={lineLabel('v', i)}
            aria-disabled={!myTurn || st.v[i] !== null}
            onclick={() => draw('v', i)}
            data-testid="dab-line"
            data-kind="v"
            data-index={i}
            data-owner={st.v[i] ?? ''}
          ></button>
        {/each}
      {/if}
    {/each}
  </div>
{/if}

<style>
  .score {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: var(--s2);
    width: min(100%, 420px);
    margin: 0 auto var(--s3);
  }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 12px;
    border-radius: var(--r-pill);
    background: var(--white);
    font-size: 14px;
    color: var(--grey);
  }
  .pill b {
    color: var(--ink);
    font-size: 17px;
  }
  .again {
    text-align: center;
    font-size: 14px;
    font-weight: var(--w-label);
    color: var(--orange-dark);
  }
  /* Seat marks: a dot for seat 0, a square for seat 1. */
  .mk {
    display: inline-block;
    width: 10px;
    height: 10px;
    flex: none;
  }
  .p0 .mk {
    border-radius: 50%;
    background: var(--orange);
  }
  .p1 .mk {
    border-radius: 2px;
    background: var(--ink);
  }

  .board {
    --d: 14px;
    display: grid;
    grid-template-columns: repeat(var(--cols), var(--d) 1fr) var(--d);
    grid-template-rows: repeat(var(--rows), var(--d) 1fr) var(--d);
    aspect-ratio: 1;
    width: min(100%, 420px);
    margin-inline: auto;
    padding: 7%;
    border-radius: var(--r-card);
    background: var(--white);
    box-shadow: var(--shadow-card);
    transition: box-shadow 200ms ease;
  }
  .board.mine {
    box-shadow: 0 0 0 3px var(--orange), var(--shadow-card);
  }
  .dot {
    z-index: 3;
    border-radius: 50%;
    background: var(--ink);
    pointer-events: none;
  }

  .line {
    position: relative;
    z-index: 2;
    margin: 4px 3px;
    padding: 0;
    border: 0;
    border-radius: 99px;
    background: var(--line);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    touch-action: manipulation;
    transition: background 120ms ease, transform 160ms ease;
  }
  .line.v {
    margin: 3px 4px;
  }
  /* A large invisible tap area around the thin line. */
  .line::before {
    content: '';
    position: absolute;
    inset: -14px 2px;
  }
  .line.v::before {
    inset: 2px -14px;
  }
  .line[aria-disabled='true'] {
    cursor: default;
  }
  .board.mine .line[data-owner='']:hover,
  .board.mine .line[data-owner='']:focus-visible {
    background: var(--orange-tint);
    box-shadow: 0 0 0 2px var(--orange);
  }
  .line.p0,
  .line.p1 {
    margin: 2px 1px;
    animation: grow 220ms cubic-bezier(0.3, 0.7, 0.4, 1) both;
  }
  .line.v.p0,
  .line.v.p1 {
    margin: 1px 2px;
  }
  .line.p0 {
    background: var(--orange);
  }
  .line.p1 {
    background: var(--ink);
  }
  .line.ghost {
    background: var(--orange-tint);
  }
  .line.last {
    box-shadow: 0 0 0 3px rgb(255 90 32 / 0.25);
  }
  .line.p1.last {
    box-shadow: 0 0 0 3px rgb(20 20 60 / 0.18);
  }
  @keyframes grow {
    from {
      transform: scale(0.2);
    }
  }

  .box {
    z-index: 1;
    display: grid;
    place-items: center;
    margin: 3px;
    border-radius: 8px;
    pointer-events: none;
  }
  .box .mk {
    width: 28%;
    height: 28%;
  }
  .box.p0 {
    background: var(--orange-tint);
    animation: claim 320ms cubic-bezier(0.3, 1.4, 0.5, 1) both;
  }
  .box.p1 {
    background: rgb(20 20 60 / 0.1);
    animation: claim 320ms cubic-bezier(0.3, 1.4, 0.5, 1) both;
  }
  @keyframes claim {
    from {
      transform: scale(0.4);
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .line,
    .box {
      animation: none !important;
      transition: none;
    }
  }
</style>
