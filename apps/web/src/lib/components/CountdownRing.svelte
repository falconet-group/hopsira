<script lang="ts">
  // Ring around the order number; mirrors in right-to-left layouts (spec 08 §4).
  let { fraction = 1, ready = false, children }: { fraction?: number; ready?: boolean; children?: import('svelte').Snippet } = $props();
  const R = 46;
  const C = 2 * Math.PI * R;
  const clamped = $derived(Math.max(0, Math.min(1, fraction)));
</script>

<div class="ring" class:ready>
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r={R} class="track" />
    <circle cx="50" cy="50" r={R} class="bar" stroke-dasharray={C} stroke-dashoffset={C * (1 - clamped)} />
  </svg>
  <div class="inner">{@render children?.()}</div>
</div>

<style>
  .ring {
    position: relative;
    width: min(240px, 64vw);
    aspect-ratio: 1;
    margin-inline: auto;
  }
  svg {
    width: 100%;
    height: 100%;
    transform: rotate(-90deg);
  }
  :global([dir='rtl']) svg {
    transform: rotate(-90deg) scaleY(-1);
  }
  circle {
    fill: none;
    stroke-width: 6;
  }
  .track {
    stroke: var(--stone);
  }
  .bar {
    stroke: var(--orange);
    stroke-linecap: round;
    transition: stroke-dashoffset 900ms linear;
  }
  .ready .bar {
    stroke-dashoffset: 0;
  }
  .inner {
    position: absolute;
    inset: 0;
    display: grid;
    place-content: center;
    text-align: center;
  }
</style>
