<script lang="ts">
  // A word on a tilted pill with rings pulsing behind it (the "works" pill in the reference design).
  let { text, tone = 'orange' }: { text: string; tone?: 'orange' | 'brand' } = $props();
</script>

<span class="pw" data-tone={tone}>
  <span class="ring" aria-hidden="true"></span>
  <span class="ring r2" aria-hidden="true"></span>
  <span class="ring r3" aria-hidden="true"></span>
  <span class="word">{text}</span>
</span>

<style>
  .pw {
    --c: var(--orange);
    --on: var(--ink);
    position: relative;
    display: inline-block;
    isolation: isolate;
  }
  .pw[data-tone='brand'] {
    --c: var(--brand, var(--orange));
    --on: var(--on-brand, var(--white));
  }
  .word {
    display: inline-block;
    padding: 0.06em 0.36em 0.12em;
    border-radius: 0.36em;
    background: var(--c);
    color: var(--on);
    rotate: -6deg;
    box-shadow: 0 0.22em 0.6em color-mix(in srgb, var(--c) 38%, transparent);
  }
  :global([dir='rtl']) .word {
    rotate: 6deg;
  }
  .ring {
    position: absolute;
    z-index: -1;
    left: 50%;
    top: 50%;
    width: 1.5em;
    aspect-ratio: 1;
    border-radius: 50%;
    border: 0.1em solid color-mix(in srgb, var(--c) 30%, transparent);
    translate: -50% -50%;
    animation: pulse 3s ease-out infinite;
  }
  .r2 {
    animation-delay: 1s;
  }
  .r3 {
    animation-delay: 2s;
  }
  @keyframes pulse {
    from {
      scale: 0.6;
      opacity: 0.9;
    }
    to {
      scale: 2;
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .ring {
      animation: none;
      scale: 1.3;
      opacity: 0.5;
    }
    .r2,
    .r3 {
      display: none;
    }
  }
</style>
