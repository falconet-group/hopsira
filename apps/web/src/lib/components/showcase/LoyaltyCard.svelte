<script lang="ts">
  // A Hopsira-branded stamp card, drawn as if Hopsira were a restaurant using its own product.
  // The landing page shows it as a picture; the guest page feeds it the real card.
  // Sizes are in cqw, so the card scales with its box.
  import { untrack } from 'svelte';
  import { fmt, type Messages } from '@hopsira/i18n';

  /** `reward`: the venue's own reward line; without it the default wording for `total` stamps. */
  let { m, filled = 5, total = 8, reward = '' }: { m: Messages; filled?: number; total?: number; reward?: string } = $props();
  const slots = $derived(Array.from({ length: total }, (_, i) => i));
  /** Stamps already there when the card appears arrive one after another; a stamp earned later lands at once. */
  const initial = untrack(() => filled);
</script>

<div class="card" role="img" aria-label="{m.loyalty.card}: {filled}/{total} {m.loyalty.stamps}">
  <span class="glow" aria-hidden="true"></span>
  <div class="in" aria-hidden="true">
  <div class="top">
    <img src="/brands/hopsira-logo-reversed.svg" alt="" />
    <span class="kind">{m.loyalty.card}</span>
  </div>
  <div class="slots">
    {#each slots as i (i)}
      <span class="slot" class:on={i < filled} class:last={i === filled - 1} class:gift={i === total - 1} style:--i={i < initial ? i : 0}>
        {#if i < filled}
          <img src="/brands/hopsira-mark-reversed.svg" alt="" />
        {:else if i === total - 1}
          <svg viewBox="0 0 24 24"><path d="M4 11h16v9H4zm-1-4h18v3H3zm8 0h2v13h-2zM12 7s-1-4-4-4a2 2 0 0 0 0 4Zm0 0s1-4 4-4a2 2 0 0 1 0 4Z" /></svg>
        {/if}
      </span>
    {/each}
  </div>
  <div class="foot">
    <span class="count"><b>{filled}</b>/{total} {m.loyalty.stamps}</span>
    <span class="reward">{reward || fmt(m.loyalty.reward, { n: total })}</span>
  </div>
  </div>
</div>

<style>
  .card {
    container-type: inline-size;
    position: relative;
    overflow: hidden;
    width: 100%;
    aspect-ratio: 1.586;
    border-radius: 6.5% / 10.3%;
    background: linear-gradient(135deg, #1d1d52 0%, #14143c 55%, #0d0d2b 100%);
    color: #fff;
    box-shadow:
      0 24px 50px rgb(20 20 60 / 0.28),
      inset 0 0 0 1px rgb(255 255 255 / 0.08);
  }
  .glow {
    position: absolute;
    inset-inline-end: -18%;
    top: -55%;
    width: 70%;
    aspect-ratio: 1;
    border-radius: 50%;
    background: radial-gradient(circle, rgb(255 90 32 / 0.55), transparent 65%);
  }
  /* The padding lives on an inner box: cqw is measured from the card's own inside width. */
  .in {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 5.5cqw 6.5cqw;
  }
  .top {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .top img {
    height: 7cqw;
    width: auto;
  }
  .kind {
    font-size: 3.1cqw;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    opacity: 0.75;
  }
  .slots {
    display: grid;
    grid-template-columns: repeat(4, 12.5cqw);
    justify-content: space-between;
    gap: 2.6cqw 0;
    direction: ltr;
  }
  .slot {
    width: 12.5cqw;
    height: 12.5cqw;
    display: grid;
    place-items: center;
    border-radius: 50%;
    border: 0.5cqw dashed rgb(255 255 255 / 0.32);
  }
  .slot.on {
    border: 0;
    background: var(--orange, #ff5a20);
    box-shadow: 0 1.2cqw 3cqw rgb(255 90 32 / 0.4);
    animation: stamp-in 0.5s cubic-bezier(0.2, 0.9, 0.3, 1.5) both;
    animation-delay: calc(var(--i) * 0.14s + 0.25s);
  }
  /* The newest stamp keeps a soft ring, as if it has just landed. */
  .slot.last {
    animation:
      stamp-in 0.5s cubic-bezier(0.2, 0.9, 0.3, 1.5) both,
      stamp-ring 2.4s ease-out 1.4s infinite;
    animation-delay: calc(var(--i) * 0.14s + 0.25s), 1.4s;
  }
  .slot.on img {
    height: 6.4cqw;
    width: auto;
    /* the mark's own dot is orange; on an orange disc it is shown white instead */
    filter: brightness(0) invert(1);
  }
  .slot.gift {
    border-style: solid;
    border-color: rgb(255 90 32 / 0.8);
  }
  .slot.on.gift {
    border: 0;
  }
  .slot svg {
    width: 5.6cqw;
    height: 5.6cqw;
    fill: var(--orange, #ff5a20);
  }
  :global(.pre:not(.in)) .slot.on {
    animation: none;
    scale: 0;
  }
  @keyframes stamp-in {
    from {
      scale: 0;
      rotate: -40deg;
    }
  }
  @keyframes stamp-ring {
    0% {
      box-shadow: 0 0 0 0 rgb(255 90 32 / 0.55);
    }
    70%,
    100% {
      box-shadow: 0 0 0 3.2cqw rgb(255 90 32 / 0);
    }
  }
  .foot {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 3cqw;
    font-size: 3.3cqw;
  }
  .count {
    white-space: nowrap;
    opacity: 0.85;
  }
  .count b {
    font-size: 5.4cqw;
    font-weight: 600;
    color: var(--orange, #ff5a20);
  }
  .reward {
    text-align: end;
    opacity: 0.85;
  }
</style>
