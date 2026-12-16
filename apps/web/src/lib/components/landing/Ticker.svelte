<script lang="ts">
  // A slow moving band of the three promises, between the hero and the first section.
  // Decoration only: the same words are in the hero as real text.
  let { words }: { words: string[] } = $props();
  const row = $derived(Array.from({ length: 6 }, () => words).flat());
</script>

<div class="ticker" aria-hidden="true">
  <div class="track">
    {#each [0, 1] as half (half)}
      <span class="half">
        {#each row as w, i (i)}
          <span class="w">{w}</span><i></i>
        {/each}
      </span>
    {/each}
  </div>
</div>

<style>
  .ticker {
    overflow: hidden;
    padding-block: var(--s3);
    mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent);
  }
  .track {
    display: flex;
    width: max-content;
    animation: slide 48s linear infinite;
  }
  :global([dir='rtl']) .track {
    animation-direction: reverse;
  }
  .ticker:hover .track {
    animation-play-state: paused;
  }
  .half {
    display: flex;
    align-items: center;
    flex: none;
  }
  .w {
    font-size: clamp(20px, 2.6vw, 34px);
    font-weight: 600;
    letter-spacing: -0.03em;
    white-space: nowrap;
    color: var(--ink);
  }
  .w:nth-child(4n + 3) {
    color: var(--grey);
  }
  i {
    width: 0.6em;
    height: 0.6em;
    margin-inline: clamp(18px, 2.4vw, 34px);
    border-radius: 50%;
    background: var(--orange);
    font-size: clamp(20px, 2.6vw, 34px);
  }
  @keyframes slide {
    to {
      transform: translateX(-50%);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .track {
      animation: none;
    }
  }
</style>
