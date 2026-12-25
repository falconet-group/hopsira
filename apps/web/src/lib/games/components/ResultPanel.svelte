<script lang="ts">
  // End of a round, shared by all two-player games: who won and why, a small celebration,
  // rematch (both must agree), a new opponent, or back to the library. On a shared phone it
  // names the winner ("Player 1 won!") and both people celebrate.
  import { fmt } from '@hopsira/i18n';
  import type { GameRoom } from '../room.svelte';
  import { isShared, seatName } from '../seats';
  import { getSession } from '../session.svelte';

  let {
    room,
    onNewOpponent,
  }: {
    room: GameRoom<unknown>;
    onNewOpponent: () => void;
  } = $props();

  const s = getSession();
  const g = $derived(s.g.match);
  const v = $derived(room.view!);
  const r = $derived(v.result);
  const them = $derived(v.you === 0 ? 1 : 0);
  const shared = $derived(isShared(v));
  const outcome = $derived(
    !r ? 'closed' : r.draw || r.winner === null ? 'draw' : shared || r.winner === v.you ? 'win' : 'lose',
  );
  const title = $derived.by(() => {
    if (!r) return g.closed;
    if (shared && r.winner !== null) return fmt(g.playerWon, { name: seatName(v, r.winner, s.g) });
    return outcome === 'win' ? g.win : outcome === 'lose' ? g.lose : r.reason === 'order_ready' ? g.closed : g.draw;
  });
  const reason = $derived.by(() => {
    if (!r) return null;
    if (r.reason === 'left') return outcome === 'win' ? g.reasonLeft : g.reasonLeftYou;
    if (r.reason === 'timeout') return g.reasonTimeout;
    if (r.reason === 'order_ready') return g.reasonOrderReady;
    if (v.status === 'closed') return g.closed;
    return null;
  });
  const canRematch = $derived(
    v.status === 'finished' && v.players[them] !== null && !v.players[them]!.orderReady && !v.players[v.you]!.orderReady,
  );
  const asked = $derived(v.players[v.you]!.rematch);
  const theyAsked = $derived(v.players[them]?.rematch ?? false);
</script>

<section class="result" data-outcome={outcome} data-winner={r?.winner ?? ''} data-testid="result" aria-live="assertive">
  {#if outcome === 'win'}
    <div class="confetti" aria-hidden="true">
      {#each Array.from({ length: 14 }, (_, i) => i) as i (i)}<i style:--k={i}></i>{/each}
    </div>
  {/if}
  <h2 data-testid="result-title">{title}</h2>
  {#if reason}<p class="reason">{reason}</p>{/if}
  <p class="score"><bdi class="num">{v.wins[v.you]} – {v.wins[them]}</bdi></p>

  <div class="actions">
    {#if canRematch}
      {#if asked}
        <p class="wait" role="status" data-testid="rematch-waiting">{g.rematchWaiting}</p>
      {:else}
        {#if theyAsked}<p class="asked" role="status" data-testid="rematch-asked">{g.rematchAsked}</p>{/if}
        <button class="btn btn-primary" onclick={() => room.rematch()} disabled={room.busy} data-testid="rematch">{g.rematch}</button>
      {/if}
    {/if}
    <button class="btn btn-secondary" onclick={onNewOpponent} disabled={room.busy} data-testid="new-opponent">{v.kind === 'computer' ? g.changeLevel : shared ? g.changeMode : g.newOpponent}</button>
    <a class="btn btn-quiet" href={s.href('/games')} data-testid="to-library">{s.g.shell.library}</a>
  </div>
</section>

<style>
  .result {
    position: relative;
    overflow: hidden;
    display: grid;
    justify-items: center;
    gap: var(--s2);
    margin-top: var(--s4);
    padding: var(--s5) var(--s4);
    border-radius: var(--r-card);
    background: var(--white);
    box-shadow: var(--shadow-sheet);
    text-align: center;
    animation: up 360ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
  }
  @keyframes up {
    from {
      opacity: 0;
      translate: 0 16px;
    }
  }
  .result[data-outcome='win'] {
    background: var(--orange);
  }
  h2 {
    font-size: 32px;
    font-weight: var(--w-display);
    letter-spacing: var(--track-display);
  }
  .result[data-outcome='win'] h2 {
    animation: hop 700ms cubic-bezier(0.3, 1.6, 0.5, 1) 1;
  }
  @keyframes hop {
    40% {
      transform: translateY(-10px) scale(1.06);
    }
  }
  .reason,
  .wait,
  .asked {
    font-weight: var(--w-label);
    color: var(--grey);
  }
  .result[data-outcome='win'] .reason {
    color: var(--ink);
  }
  .asked {
    color: var(--orange-dark);
  }
  .score {
    font-size: 22px;
    font-weight: var(--w-display);
  }
  .actions {
    display: grid;
    gap: var(--s2);
    width: min(100%, 320px);
    margin-top: var(--s2);
  }
  .confetti {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .confetti i {
    position: absolute;
    top: -12px;
    left: calc(var(--k) * 7%);
    width: 8px;
    height: 14px;
    border-radius: 2px;
    background: var(--ink);
    opacity: 0;
  }
  .confetti i:nth-child(3n) {
    background: var(--white);
  }
  @media (prefers-reduced-motion: no-preference) {
    .confetti i {
      animation: fall 1.6s cubic-bezier(0.3, 0.6, 0.6, 1) calc(var(--k) * 45ms) 1 both;
    }
  }
  @keyframes fall {
    0% {
      opacity: 1;
      transform: translateY(0) rotate(0);
    }
    100% {
      opacity: 0;
      transform: translateY(260px) rotate(calc(var(--k) * 70deg));
    }
  }
</style>
