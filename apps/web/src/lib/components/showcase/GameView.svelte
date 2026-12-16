<script lang="ts">
  // The game view of the phone illustration. The board is a real screenshot of the Four in a Row
  // game built for the guest page (static/img/games/README.md). The buzzer shrinks to a chip in the top right
  // corner and keeps counting, so the guest never loses sight of the order.
  import type { Messages } from '@hopsira/i18n';
  import BrandMark from './BrandMark.svelte';

  let { m, number, clock, progress, brand }: { m: Messages; number: number; clock: string; progress: number; brand?: import('$lib/showcase').ShowcaseBrand } = $props();
</script>

<div class="pane playing">
  <div class="top">
    <BrandMark {brand} />
    <span class="mini">
      <svg viewBox="0 0 100 100">
        <circle class="track" cx="50" cy="50" r="40" />
        <circle class="prog" cx="50" cy="50" r="40" pathLength="100" stroke-dasharray="{progress * 100} 100" />
      </svg>
      <span><bdi>{number}</bdi><small dir="ltr">{clock}</small></span>
    </span>
  </div>
  <p class="gname">{m.screen.fourInARow}</p>
  <div class="boardwrap"><img src="/img/games/four.webp" alt="" width="420" height="420" loading="lazy" decoding="async" /></div>
  <p class="turn"><i></i>{m.screen.yourTurn}</p>
</div>

<style>
  .pane {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3cqw;
    padding: 5cqw 6cqw 6cqw;
    text-align: center;
    animation: pane-in 0.45s ease both;
  }
  @keyframes pane-in {
    from {
      opacity: 0;
      transform: translateY(3cqw) scale(0.98);
    }
  }
  .top {
    width: 100%;
    display: flex;
    justify-content: space-between;
    align-items: center;
    direction: ltr;
  }
  svg {
    rotate: -90deg;
  }
  circle {
    fill: none;
  }
  .track {
    stroke: rgb(20 20 60 / 0.1);
  }
  .prog {
    stroke: var(--orange);
    stroke-linecap: round;
  }
  .gname {
    align-self: flex-start;
    margin-top: 3cqw;
    font-family: var(--venue-font);
    font-size: 8cqw;
    font-weight: 800;
    line-height: 1;
    text-transform: uppercase;
  }
  .mini {
    display: flex;
    align-items: center;
    gap: 2cqw;
    padding: 1.6cqw 3cqw 1.6cqw 1.6cqw;
    border-radius: 999px;
    background: var(--white);
    box-shadow: 0 1cqw 4cqw rgb(20 20 60 / 0.16);
    direction: ltr;
    animation: mini-in 0.6s cubic-bezier(0.2, 0.8, 0.2, 1.2) both;
  }
  @keyframes mini-in {
    from {
      transform: translate(-22cqw, 40cqw) scale(3);
      opacity: 0;
    }
  }
  .mini svg {
    width: 9cqw;
    height: 9cqw;
  }
  .mini .track,
  .mini .prog {
    stroke-width: 14;
  }
  .mini span {
    display: grid;
    text-align: start;
    font-weight: 800;
    font-size: 4cqw;
    line-height: 1.05;
  }
  .mini small {
    font-size: 3cqw;
    font-weight: 600;
    color: var(--grey);
    font-variant-numeric: tabular-nums;
  }
  .boardwrap {
    width: 100%;
  }
  /* The picture is square with a margin above and below; the frame crops it to the board. */
  .boardwrap img {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 1007 / 871;
    object-fit: cover;
    border-radius: 7cqw;
    box-shadow: 0 2cqw 6cqw rgb(20 20 60 / 0.18);
  }
  .turn {
    display: flex;
    align-items: center;
    gap: 2cqw;
    padding: 1.6cqw 4cqw;
    border-radius: 999px;
    background: var(--white);
    box-shadow: 0 1cqw 4cqw rgb(0 0 0 / 0.12);
    font-weight: 700;
  }
  .turn i {
    width: 4.4cqw;
    height: 4.4cqw;
    border-radius: 50%;
    background: var(--brand);
  }
</style>
