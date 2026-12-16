<script lang="ts">
  // Moving pictures for the loyalty, rewards, reports and games cards (see FeatureArt.svelte).
  let { kind }: { kind: 'loyalty' | 'rewards' | 'reports' | 'games' } = $props();
  // Real screenshots of the six games built for the guest page (static/img/games/README.md).
  const games = ['four', 'ladders', 'dots', '2048', 'snake', 'xox'];
</script>

<div class="art {kind}" aria-hidden="true">
  {#if kind === 'loyalty'}
    <div class="stamps">
      {#each [0, 1, 2, 3, 4, 5, 6, 7] as i (i)}
        <span class="slot" class:gift={i === 7} style:--i={i}>
          {#if i === 7}
            <svg viewBox="0 0 24 24"><path d="M4 11h16v9H4zm-1-4h18v3H3zm8 0h2v13h-2zM12 7s-1-4-4-4a2 2 0 0 0 0 4Zm0 0s1-4 4-4a2 2 0 0 1 0 4Z" /></svg>
          {:else if i < 5}<i></i>{/if}
        </span>
      {/each}
    </div>
  {:else if kind === 'rewards'}
    <div class="loop">
      <svg class="arc" viewBox="0 0 100 100"><path d="M50 8a42 42 0 1 1-36 20" /><path class="head" d="m6 14 8 15 14-9" /></svg>
      <span class="heart">
        <svg viewBox="0 0 24 24"><path d="M12 20.5S3.5 15 3.5 9.2A4.7 4.7 0 0 1 12 6.6a4.7 4.7 0 0 1 8.5 2.6c0 5.8-8.5 11.3-8.5 11.3Z" /></svg>
      </span>
    </div>
  {:else if kind === 'reports'}
    <div class="bars">
      {#each [38, 56, 44, 78, 62, 96] as h, i (i)}<i style:--h="{h}%" style:--i={i} class:top={i === 5}></i>{/each}
    </div>
  {:else}
    <div class="shots">
      {#each games as g, i (g)}
        <img src="/img/games/{g}.webp" alt="" width="420" height="420" loading="lazy" decoding="async" style:--i={i} />
      {/each}
    </div>
  {/if}
</div>

<style>
  .art {
    --t: 6s;
    position: relative;
    height: 100%;
    min-height: 132px;
    display: grid;
    place-items: center;
    border-radius: 20px;
    background: var(--paper);
    overflow: hidden;
    font-size: 14px;
    direction: ltr;
  }
  i {
    font-style: normal;
  }
  svg {
    display: block;
  }

  /* Stamp card: five stamps land one after another, the gift waits at the end. */
  .stamps {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
    width: min(74%, 220px);
    padding: 14px;
    border-radius: 16px;
    background: var(--ink);
  }
  .slot {
    aspect-ratio: 1;
    display: grid;
    place-items: center;
    border-radius: 50%;
    border: 2px dashed rgb(255 255 255 / 0.35);
  }
  .slot i {
    width: 100%;
    height: 100%;
    border-radius: 50%;
    background: var(--orange);
    animation: stamp var(--t) infinite cubic-bezier(0.3, 1.7, 0.5, 1);
    animation-delay: calc(var(--i) * 0.55s);
  }
  .gift {
    border-style: solid;
    border-color: var(--orange);
  }
  .gift svg {
    width: 58%;
    fill: var(--orange);
  }
  @keyframes stamp {
    0%,
    4% {
      scale: 2.2;
      opacity: 0;
    }
    10%,
    90% {
      scale: 1;
      opacity: 1;
    }
    100% {
      scale: 1;
      opacity: 0;
    }
  }

  /* Coming back: an arrow circles a heart that beats. */
  .loop {
    position: relative;
    width: 104px;
    aspect-ratio: 1;
    display: grid;
    place-items: center;
  }
  .arc {
    position: absolute;
    inset: 0;
    fill: none;
    stroke: var(--ink);
    stroke-width: 7;
    stroke-linecap: round;
    stroke-linejoin: round;
    animation: turn 9s linear infinite;
  }
  .heart {
    width: 46%;
    aspect-ratio: 1;
    display: grid;
    place-items: center;
    border-radius: 30%;
    background: var(--orange);
    animation: beat 1.5s ease-in-out infinite;
  }
  .heart svg {
    width: 62%;
    fill: var(--white);
  }
  @keyframes turn {
    to {
      rotate: 360deg;
    }
  }
  @keyframes beat {
    0%,
    60%,
    100% {
      scale: 1;
    }
    30% {
      scale: 1.14;
    }
  }

  /* Report: bars grow from the baseline. */
  .bars {
    display: flex;
    align-items: flex-end;
    gap: 9px;
    width: min(72%, 220px);
    height: 92px;
    padding-bottom: 2px;
    border-bottom: 2px solid var(--stone);
  }
  .bars i {
    flex: 1;
    height: var(--h);
    border-radius: 6px 6px 0 0;
    background: var(--ink);
    transform-origin: bottom;
    animation: grow var(--t) infinite cubic-bezier(0.2, 0.8, 0.2, 1);
    animation-delay: calc(var(--i) * 0.12s);
  }
  .bars .top {
    background: var(--orange);
  }
  @keyframes grow {
    0%,
    4% {
      transform: scaleY(0);
    }
    26%,
    90% {
      transform: scaleY(1);
    }
    100% {
      transform: scaleY(0);
    }
  }

  /* Game board: one disc drops into place. */
  /* The six boards take turns: each is on top for two seconds of a twelve second loop. */
  .shots {
    position: relative;
    width: 112px;
    aspect-ratio: 1;
    border-radius: 16%;
    overflow: hidden;
    box-shadow: 0 8px 22px rgb(20 20 60 / 0.16);
    rotate: -4deg;
  }
  .shots img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    opacity: 0;
    animation: shot 12s infinite;
    animation-delay: calc(var(--i) * 2s);
  }
  @keyframes shot {
    0% {
      opacity: 0;
      scale: 1.08;
    }
    3.5%,
    16.67% {
      opacity: 1;
      scale: 1;
    }
    21.5%,
    100% {
      opacity: 0;
      scale: 1;
    }
  }

  /* The narrow picture slot on phones: the stamp card fills it. */
  @media (max-width: 560px) {
    .stamps {
      width: 90%;
      gap: 5px;
      padding: 9px;
      border-radius: 12px;
    }
    .slot {
      border-width: 1.5px;
    }
    .loop {
      width: 84px;
    }
  }

</style>
