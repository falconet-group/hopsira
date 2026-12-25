<script lang="ts">
  // Snake and Ladders board. The server rolls the die and moves the pieces; this phone only
  // shows it: the die shakes, the piece hops square by square, then climbs or slides.
  // Pieces differ by shape as well as colour (orange round, navy square), like the player bar.
  import { onMount, untrack } from 'svelte';
  import { fmt } from '@hopsira/i18n';
  import {
    LADDERS,
    SL_LAST,
    SL_SIZE,
    SNAKES,
    squareCell,
    type RoomView,
    type Seat,
    type SnakeAndLaddersRoll,
    type SnakeAndLaddersState,
  } from '@hopsira/games';
  import { madeHere, seatName } from '../seats';
  import type { VersusGameProps } from '../types';

  let { room, g, sound }: VersusGameProps = $props();
  const t = $derived(g.sl);

  const v = $derived(room.view as RoomView<SnakeAndLaddersState> | null);
  const st = $derived(v?.state ?? null);
  const you = $derived((v?.you ?? 0) as Seat);
  const them = $derived((you === 0 ? 1 : 0) as Seat);

  /** Positions on screen; they trail the real ones while a move is shown. */
  let shown = $state<[number, number]>([0, 0]);
  let face = $state(1);
  let rolling = $state(false);
  /** A roll is being shown; the next roll waits for it, or it would cut the move short. */
  let moving = $state(false);
  let note = $state('');
  let reduced = false;
  const myTurn = $derived(v?.status === 'playing' && v.pausedUntil === null && v.turn === v.you);

  const squares = Array.from({ length: SL_LAST }, (_, i) => SL_LAST - i);
  const SFX = {
    roll: 'snake-and-ladders/dice-roll',
    ladder: 'snake-and-ladders/ladder-climb',
    snake: 'snake-and-ladders/snake-slide',
  } as const;

  onMount(() => {
    reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    sound.preload(Object.values(SFX));
  });

  const wait = (ms: number) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));

  // Each new roll is shown once. A jump (reload, new round) just puts the pieces in place.
  let seenRound = -1;
  let seenRolls = -1;
  let anim = 0;
  $effect(() => {
    const s = st;
    const view = v;
    if (!s || !view) return;
    untrack(() => {
      const step = view.round === seenRound && s.rolls === seenRolls + 1 && s.last !== null;
      if (s.rolls === seenRolls && view.round === seenRound) return;
      seenRound = view.round;
      seenRolls = s.rolls;
      if (step) return show(s.last!, ++anim);
      anim++;
      rolling = false;
      moving = false;
      shown = [...s.pos];
      if (s.last) face = s.last.die;
      note = s.last ? describe(s.last) : '';
    });
  });

  /** "You rolled 4." online; against the computer or on a shared phone, by name. */
  function rolledText(r: SnakeAndLaddersRoll) {
    if (v?.kind === 'match' || v?.kind === 'private') return fmt(r.seat === you ? t.youRolled : t.theyRolled, { n: r.die });
    if (v?.kind === 'computer' && r.seat === you) return fmt(t.youRolled, { n: r.die });
    return fmt(t.rolled, { who: v ? seatName(v, r.seat, g) : '', n: r.die });
  }

  function describe(r: SnakeAndLaddersRoll) {
    const who = rolledText(r);
    if (r.via === 'ladder') return `${who} ${fmt(t.ladder, { from: r.landed, to: r.to })}`;
    if (r.via === 'snake') return `${who} ${fmt(t.snake, { from: r.landed, to: r.to })}`;
    return who;
  }

  async function show(r: SnakeAndLaddersRoll, id: number) {
    moving = true;
    try {
      await animate(r, id);
    } finally {
      if (id === anim) moving = false;
    }
  }

  async function animate(r: SnakeAndLaddersRoll, id: number) {
    // A roll made on another phone, or by the computer, shakes the die here first.
    if (v && !madeHere(v, r.seat)) {
      sound.play(SFX.roll);
      rolling = true;
      await wait(420);
    }
    if (id !== anim) return;
    rolling = false;
    face = r.die;
    note = rolledText(r);
    for (let q = r.from + 1; q <= r.landed; q++) {
      const next: [number, number] = [...shown];
      next[r.seat] = q;
      shown = next;
      await wait(150);
      if (id !== anim) return;
    }
    if (r.via) {
      await wait(160);
      if (id !== anim) return;
      sound.play(r.via === 'ladder' ? SFX.ladder : SFX.snake);
      const next: [number, number] = [...shown];
      next[r.seat] = r.to;
      shown = next;
    }
    note = describe(r);
  }

  async function roll() {
    if (!myTurn || rolling || moving || room.busy) {
      if (v?.status === 'playing') sound.play('error');
      return;
    }
    rolling = true;
    sound.play(SFX.roll);
    const [ok] = await Promise.all([room.move({ roll: true }), wait(420)]);
    if (!ok) {
      rolling = false;
      sound.play('error');
    }
  }

  // Ladders and snakes drawn over the board, in board units (one square = 1).
  const centre = (sq: number) => {
    const { row, col } = squareCell(sq);
    return [col + 0.5, row + 0.5] as const;
  };
  const ladders = Object.entries(LADDERS).map(([a, b]) => {
    const [x1, y1] = centre(Number(a));
    const [x2, y2] = centre(b);
    const len = Math.hypot(x2 - x1, y2 - y1);
    const [nx, ny] = [(-(y2 - y1) / len) * 0.17, ((x2 - x1) / len) * 0.17];
    const count = Math.max(2, Math.floor(len / 0.4));
    const rungs = Array.from({ length: count }, (_, i) => {
      const f = (i + 0.5) / count;
      return [x1 + (x2 - x1) * f, y1 + (y2 - y1) * f] as const;
    });
    return { x1, y1, x2, y2, nx, ny, rungs, key: a };
  });
  const snakes = Object.entries(SNAKES).map(([a, b]) => {
    const [hx, hy] = centre(Number(a));
    const [tx, ty] = centre(b);
    const [dx, dy] = [tx - hx, ty - hy];
    const len = Math.hypot(dx, dy);
    const [nx, ny] = [(-dy / len) * 0.7, (dx / len) * 0.7];
    const d = `M ${hx} ${hy} C ${hx + dx * 0.33 + nx} ${hy + dy * 0.33 + ny} ${hx + dx * 0.66 - nx} ${hy + dy * 0.66 - ny} ${tx} ${ty}`;
    return { d, hx, hy, key: a };
  });

  const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const at = (sq: number) => squareCell(sq);
  const where = (sq: number) => (sq === 0 ? t.notStarted : fmt(t.square, { n: sq }));
</script>

{#if st && v}
  <div class="wrap">
    <div
      class="board"
      role="img"
      dir="ltr"
      aria-label={`${t.board}. ${seatName(v, 0, g)}: ${where(st.pos[0])}. ${seatName(v, 1, g)}: ${where(st.pos[1])}.`}
      data-testid="sl-board"
      data-me={st.pos[you]}
      data-them={st.pos[them]}
    >
      <div class="grid" aria-hidden="true">
        {#each squares as sq (sq)}
          {@const c = at(sq)}
          <span class="sq" class:alt={(c.row + c.col) % 2 === 1} class:goal={sq === SL_LAST} style:grid-row={c.row + 1} style:grid-column={c.col + 1}>{sq}</span>
        {/each}
      </div>
      <svg viewBox="0 0 {SL_SIZE} {SL_SIZE}" aria-hidden="true">
        {#each ladders as l (l.key)}
          <g class="ladder">
            <line x1={l.x1 + l.nx} y1={l.y1 + l.ny} x2={l.x2 + l.nx} y2={l.y2 + l.ny} />
            <line x1={l.x1 - l.nx} y1={l.y1 - l.ny} x2={l.x2 - l.nx} y2={l.y2 - l.ny} />
            {#each l.rungs as [x, y], i (i)}
              <line class="rung" x1={x + l.nx} y1={y + l.ny} x2={x - l.nx} y2={y - l.ny} />
            {/each}
          </g>
        {/each}
        {#each snakes as s (s.key)}
          <g class="snake">
            <path d={s.d} />
            <circle cx={s.hx} cy={s.hy} r="0.24" />
            <circle class="eye" cx={s.hx - 0.08} cy={s.hy - 0.05} r="0.05" />
            <circle class="eye" cx={s.hx + 0.08} cy={s.hy - 0.05} r="0.05" />
          </g>
        {/each}
      </svg>
      {#each [0, 1] as seat (seat)}
        {@const sq = shown[seat as Seat]}
        {#if sq > 0}
          {@const c = at(sq)}
          <span
            class="token p{seat}"
            class:both={shown[0] === shown[1]}
            style:--r={c.row}
            style:--c={c.col}
            data-testid="sl-token"
            data-seat={seat}
            data-square={sq}
          ></span>
        {/if}
      {/each}
    </div>

    <div class="play">
      <div class="die" class:rolling data-testid="sl-die" data-value={face} aria-hidden="true">
        {#each Array(9) as _, i (i)}<span class:pip={PIPS[face]!.includes(i)}></span>{/each}
      </div>
      <div class="side">
        <button class="btn btn-primary" onclick={roll} disabled={!myTurn || rolling || moving || room.busy} data-testid="sl-roll">{t.roll}</button>
        <p class="note" aria-live="polite" data-testid="sl-note">{note}</p>
      </div>
    </div>

    {#if shown[0] === 0 || shown[1] === 0}
      <p class="start" data-testid="sl-start">
        {t.start}:
        {#each [0, 1] as seat (seat)}
          {#if shown[seat as Seat] === 0}<span class="token mini p{seat}"></span>{/if}
        {/each}
      </p>
    {/if}
  </div>
{/if}

<style>
  .wrap {
    display: grid;
    gap: var(--s3);
    width: 100%;
  }
  .board {
    position: relative;
    aspect-ratio: 1;
    border-radius: var(--r-tile);
    overflow: hidden;
    box-shadow: var(--shadow-card);
    background: var(--white);
  }
  .grid {
    position: absolute;
    inset: 0;
    display: grid;
    grid-template: repeat(10, 1fr) / repeat(10, 1fr);
  }
  .sq {
    padding: 2px 3px;
    font-size: 10px;
    line-height: 1;
    color: var(--grey);
    font-variant-numeric: tabular-nums;
  }
  .sq.alt {
    background: var(--paper);
  }
  /* Centred, so the board's rounded corner never clips it. */
  .sq.goal {
    display: grid;
    place-items: center;
    background: var(--orange-tint);
    color: var(--orange-dark);
    font-size: 13px;
    font-weight: var(--w-display);
  }
  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .ladder line {
    stroke: var(--orange-dark);
    stroke-width: 0.07;
    stroke-linecap: round;
  }
  .ladder .rung {
    stroke-width: 0.06;
  }
  .snake path {
    fill: none;
    stroke: var(--ink);
    stroke-width: 0.2;
    stroke-linecap: round;
    opacity: 0.88;
  }
  .snake circle {
    fill: var(--ink);
  }
  .snake .eye {
    fill: var(--white);
  }
  .token {
    position: absolute;
    left: calc(var(--c) * 10% + 2%);
    top: calc(var(--r) * 10% + 2%);
    width: 6%;
    height: 6%;
    border: 2px solid var(--white);
    box-shadow: 0 1px 4px rgb(20 20 60 / 0.45);
    transition:
      left 130ms ease-out,
      top 130ms ease-out;
  }
  .token.p0 {
    border-radius: 50%;
    background: var(--orange);
  }
  .token.p1 {
    border-radius: 3px;
    background: var(--ink);
  }
  /* Two pieces on one square sit side by side. */
  .token.both.p0 {
    left: calc(var(--c) * 10% + 0.5%);
  }
  .token.both.p1 {
    left: calc(var(--c) * 10% + 4%);
    top: calc(var(--r) * 10% + 3.5%);
  }
  .play {
    display: flex;
    align-items: center;
    gap: var(--s4);
  }
  .die {
    flex: none;
    display: grid;
    grid-template: repeat(3, 1fr) / repeat(3, 1fr);
    gap: 3px;
    width: 64px;
    height: 64px;
    padding: 10px;
    border-radius: 14px;
    background: var(--white);
    box-shadow: var(--shadow-card);
  }
  .die span {
    border-radius: 50%;
  }
  .die .pip {
    background: var(--ink);
  }
  .die.rolling {
    animation: shake 420ms ease-in-out;
  }
  @keyframes shake {
    25% {
      transform: rotate(-14deg) translateY(-4px);
    }
    50% {
      transform: rotate(10deg);
    }
    75% {
      transform: rotate(-6deg) translateY(-2px);
    }
  }
  .side {
    display: grid;
    gap: var(--s2);
    flex: 1;
  }
  .side .btn {
    min-height: 52px;
  }
  .note {
    min-height: 1.4em;
    color: var(--grey);
  }
  .start {
    display: flex;
    align-items: center;
    gap: var(--s2);
    color: var(--grey);
  }
  .token.mini {
    position: static;
    width: 18px;
    height: 18px;
  }
  @media (prefers-reduced-motion: reduce) {
    .token {
      transition: none;
    }
    .die.rolling {
      animation: none;
    }
  }
</style>
