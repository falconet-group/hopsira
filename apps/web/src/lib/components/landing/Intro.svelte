<script lang="ts" module>
  // Once per visit: coming back to the home page inside the site does not replay it.
  let played = false;
</script>

<script lang="ts">
  // The opening. The Hopsira logo writes itself on, in the order of the brand reveal
  // (brand/motion/reveal-cues.json, at about twice the speed): the h stem, its arch, the dot
  // landing under it, the letters one by one, the dot hopping onto the ı. Then the logo flies
  // to its place in the header and the page takes over. CSS alone ends it if JavaScript is off.
  import { onMount } from 'svelte';
  import { LOGO_DOT_H, LOGO_DOT_I, LOGO_H_ARCH, LOGO_H_STEM, LOGO_LETTERS, LOGO_STROKE_WIDTH, LOGO_VIEW_BOX } from '$lib/logo-parts';

  let gone = $state(played);
  let root = $state<HTMLElement>();
  let logo = $state<SVGSVGElement>();

  onMount(() => {
    const done = () => {
      gone = true;
      played = true;
      document.documentElement.classList.add('intro-done');
    };
    if (played || matchMedia('(prefers-reduced-motion: reduce)').matches) return done();
    const fly = setTimeout(() => {
      const target = document.querySelector('header .brand svg');
      if (!target || !logo || !root) return;
      const from = logo.getBoundingClientRect();
      const to = target.getBoundingClientRect();
      logo.style.transform = `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width})`;
      root.classList.add('fly');
    }, 2150);
    const end = setTimeout(done, 3050);
    return () => {
      clearTimeout(fly);
      clearTimeout(end);
    };
  });
</script>

{#if !gone}
  <div class="intro" bind:this={root} aria-hidden="true">
    <div class="bg"></div>
    <svg bind:this={logo} viewBox={LOGO_VIEW_BOX} overflow="visible">
      <g class="settle">
        <path class="stroke stem" d={LOGO_H_STEM} pathLength="1" stroke-width={LOGO_STROKE_WIDTH} />
        <path class="stroke arch" d={LOGO_H_ARCH} pathLength="1" stroke-width={LOGO_STROKE_WIDTH} />
        {#each LOGO_LETTERS as d, i (i)}
          <path class="letter" {d} style:--i={i} />
        {/each}
        <circle class="dot dot-h" cx={LOGO_DOT_H.cx} cy={LOGO_DOT_H.cy} r={LOGO_DOT_H.r} />
        <circle class="dot dot-i" cx={LOGO_DOT_I.cx} cy={LOGO_DOT_I.cy} r={LOGO_DOT_I.r} />
      </g>
    </svg>
  </div>
{/if}

<style>
  .intro {
    position: fixed;
    inset: 0;
    z-index: 100;
    display: grid;
    place-items: center;
    pointer-events: none;
  }
  .bg {
    position: absolute;
    inset: 0;
    background: var(--paper);
    animation: leave 0.7s 2.25s cubic-bezier(0.5, 0, 0.2, 1) both;
  }
  svg {
    position: relative;
    width: min(62vw, 520px);
    transform-origin: 0 0;
    /* Without JavaScript the logo simply fades with the background. */
    animation: leave 0.5s 2.3s ease both;
  }
  .intro:global(.fly) svg {
    animation: none;
    transition: transform 0.8s cubic-bezier(0.7, 0, 0.15, 1);
  }
  @keyframes leave {
    to {
      opacity: 0;
      visibility: hidden;
    }
  }

  .settle {
    transform-box: fill-box;
    transform-origin: center;
    animation: settle 0.45s 1.8s ease-in-out both;
  }
  @keyframes settle {
    50% {
      scale: 1.035;
    }
  }
  .stroke {
    fill: none;
    stroke: #111111;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-dasharray: 1;
    animation: pen 0.32s cubic-bezier(0.4, 0, 0.3, 1) both;
  }
  .stem {
    animation-delay: 0.08s;
  }
  .arch {
    animation-delay: 0.32s;
  }
  @keyframes pen {
    from {
      stroke-dashoffset: 1;
      opacity: 0;
    }
    5% {
      opacity: 1;
    }
    to {
      stroke-dashoffset: 0;
    }
  }
  .letter {
    fill: #111111;
    animation: write 0.38s cubic-bezier(0.3, 0, 0.2, 1) both;
    animation-delay: calc(0.62s + var(--i) * 0.17s);
  }
  @keyframes write {
    from {
      clip-path: inset(-10% 100% -10% -10%);
      opacity: 0;
      translate: 0 46px;
    }
    25% {
      opacity: 1;
    }
    to {
      clip-path: inset(-10% -10% -10% -10%);
      translate: 0 0;
    }
  }
  .dot {
    fill: #ff5a20;
    transform-box: fill-box;
    transform-origin: center;
  }
  .dot-h {
    animation: land 0.42s 0.66s cubic-bezier(0.3, 0, 0.4, 1) both;
  }
  .dot-i {
    animation: hop 0.46s 1.3s cubic-bezier(0.3, 0, 0.4, 1) both;
  }
  @keyframes land {
    from {
      translate: 0 -420px;
      opacity: 0;
    }
    15% {
      opacity: 1;
    }
    55% {
      translate: 0 0;
      scale: 1.25 0.75;
    }
    75% {
      translate: 0 -70px;
      scale: 1;
    }
    to {
      translate: 0 0;
    }
  }
  @keyframes hop {
    from {
      translate: -520px 560px;
      opacity: 0;
    }
    15% {
      opacity: 1;
    }
    45% {
      translate: -200px -260px;
    }
    70% {
      translate: 0 0;
      scale: 1.25 0.75;
    }
    85% {
      translate: 0 -50px;
      scale: 1;
    }
    to {
      translate: 0 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .intro {
      display: none;
    }
  }
</style>
