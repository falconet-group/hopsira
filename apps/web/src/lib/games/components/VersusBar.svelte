<script lang="ts">
  // Shared player bar for two-player games: you and the opponent with their marks, the score,
  // whose turn it is with the time left, and what is happening to the other phone. On a shared
  // phone: Player 1 and Player 2, and whose turn it is by name.
  import { fmt } from '@hopsira/i18n';
  import { rulesFor, type GameKey } from '@hopsira/games';
  import type { GameRoom } from '../room.svelte';
  import { SEAT_MARKS } from '../registry';
  import { isShared, seatName, seatOrder } from '../seats';
  import { getSession } from '../session.svelte';

  let { room, game }: { room: GameRoom<unknown>; game: GameKey } = $props();
  const s = getSession();
  const g = $derived(s.g.match);
  const v = $derived(room.view!);
  const marks = $derived(SEAT_MARKS[game]);
  const them = $derived(v.you === 0 ? 1 : 0);
  const opp = $derived(v.players[them]);
  const me = $derived(v.players[v.you]!);
  const turnMs = $derived(v.turnEndsAt ? Math.max(0, Date.parse(v.turnEndsAt) - (s.now + room.skew)) : 0);
  // Clamped to the game's turn length: a small clock difference must not show "31 s" on a 30 s turn.
  const secs = $derived(Math.min(rulesFor(game)?.turnSeconds ?? Infinity, Math.ceil(turnMs / 1000)));
  const myTurn = $derived(v.status === 'playing' && v.turn === v.you);
  const vsComputer = $derived(v.kind === 'computer');
  const shared = $derived(isShared(v));

  // A soft tick in the last five seconds of your own turn, once per second.
  let lastTick = 0;
  $effect(() => {
    const live = myTurn && v.pausedUntil === null && secs > 0 && secs <= 5;
    if (live && secs !== lastTick) s.sound.play('tick');
    lastTick = live ? secs : 0;
  });

  const note = $derived(me.orderReady ? g.youReady : opp?.orderReady ? g.opponentReady : null);
  // "Opponent away" only after a few seconds, so a phone that is just connecting is not flagged.
  // `v.now` is the server time of the last change, which includes the disconnect itself.
  const away = $derived(
    v.status === 'playing' && opp !== null && !opp.connected && s.now + room.skew - Date.parse(v.now) > 3000,
  );
</script>

<div class="bar" data-testid="versus-bar">
  {#each seatOrder(v) as seat, i (i)}
    <div class="player" class:active={v.status === 'playing' && v.turn === seat} data-testid={i === 0 ? 'me' : 'opponent'} data-seat={seat}>
      {#if marks}<span class="mark" style:color={marks[seat]!.color}>{marks[seat]!.label}</span>{/if}
      <span class="who">{seatName(v, seat, s.g)}</span>
      <bdi class="wins num">{v.wins[seat]}</bdi>
    </div>
    {#if i === 0}<span class="round">{fmt(g.round, { n: v.round })}</span>{/if}
  {/each}
</div>

{#if v.status === 'playing'}
  <div class="turn" class:mine={myTurn} aria-live="polite" data-testid="turn" data-mine={myTurn}>
    {#if v.pausedUntil}
      <span>{note}</span>
    {:else}
      <span class="t">{shared ? fmt(g.turnOf, { name: seatName(v, v.turn ?? 0, s.g) }) : myTurn ? g.yourTurn : vsComputer ? g.thinking : g.theirTurn}</span>
      {#if v.turnEndsAt}<span class="secs" class:low={secs <= 10} aria-hidden={secs > 10}><bdi class="num">{fmt(g.seconds, { s: secs })}</bdi></span>{/if}
    {/if}
  </div>
  {#if away}<p class="away" role="status" data-testid="opponent-away">{g.opponentAway}</p>{/if}
{/if}

<style>
  .bar {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: var(--s2);
  }
  .player {
    display: flex;
    align-items: center;
    gap: var(--s2);
    min-height: 52px;
    padding: var(--s2) var(--s3);
    border-radius: 16px;
    background: var(--white);
    border: 2px solid transparent;
    transition: border-color 160ms ease, transform 160ms ease;
  }
  .player:last-child {
    flex-direction: row-reverse;
  }
  .player.active {
    border-color: var(--orange);
    transform: translateY(-2px);
  }
  .mark {
    font-size: 22px;
    font-weight: var(--w-display);
    line-height: 1;
  }
  .who {
    flex: 1;
    font-weight: var(--w-headline);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .player:last-child .who {
    text-align: end;
  }
  .wins {
    font-size: 20px;
    font-weight: var(--w-display);
  }
  .round {
    font-size: 12px;
    font-weight: var(--w-label);
    color: var(--grey);
    white-space: nowrap;
  }
  .turn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--s3);
    margin-top: var(--s3);
    min-height: 40px;
    padding: var(--s2) var(--s4);
    border-radius: var(--r-pill);
    background: var(--stone);
    font-weight: var(--w-headline);
  }
  .turn.mine {
    background: var(--orange);
  }
  .secs {
    font-weight: var(--w-label);
    font-variant-numeric: tabular-nums;
  }
  .secs.low {
    color: var(--danger);
  }
  .turn.mine .secs.low {
    color: var(--ink);
    text-decoration: underline;
  }
  .away {
    margin-top: var(--s2);
    text-align: center;
    color: var(--warning);
    font-weight: var(--w-label);
    font-size: 14px;
  }
</style>
