<script lang="ts">
  // "One simple idea, many benefits": a grid of tiles with a counting number, a phone
  // peeking in and small animated details. Every number here is a real property of the product.
  import { LANGUAGE_NAMES, LOCALES, type Locale, type Messages } from '@hopsira/i18n';
  import { SHOWCASE_BRAND as brand } from '$lib/showcase';
  import { count, reveal } from '$lib/motion';
  import { scrub } from '$lib/scroll';
  import IPhone from '../showcase/IPhone.svelte';
  import VenueScreen from '../showcase/VenueScreen.svelte';

  let { m, locale }: { m: Messages; locale: Locale } = $props();
  // Real screenshots of the games built for the guest page (static/img/games/README.md). The
  // wording is the platform section's games card, so the two never disagree.
  const games = ['four', 'ladders', 'dots', '2048', 'snake', 'xox'];
  const gamesCopy = $derived(m.platform.items[7]);
</script>

<section class="bento card wrap rise" use:scrub>
  <header use:reveal>
    <h2>
      <span class="draw">{m.bento.title}</span>
      <span class="draw muted" style:--d="0.25s">{m.bento.titleMuted}</span>
    </h2>
    <p class="lead">{m.bento.lead}</p>
  </header>

  <div class="grid">
    <article class="lift tile zero" use:reveal>
      <p class="big"><bdi use:count={{ from: 24 }}>0</bdi></p>
      <h3>{m.bento.zeroLabel}</h3>
      <p>{m.bento.zeroText}</p>
    </article>

    <article class="lift tile track" use:reveal={{ delay: 80 }}>
      <div class="txt">
        <h3>{m.bento.trackTitle} <span class="muted">{m.bento.trackMuted}</span></h3>
        <p>{m.bento.trackText}</p>
      </div>
      <div class="peek" aria-hidden="true" style:--brand={brand.color}>
        <IPhone><VenueScreen {m} {locale} view="waiting" /></IPhone>
      </div>
    </article>

    <article class="lift tile" use:reveal>
      <div class="stars" aria-hidden="true">
        {#each [0, 1, 2, 3, 4] as i (i)}
          <svg viewBox="0 0 24 24" style:--i={i}><path d="m12 2.6 2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9Z" /></svg>
        {/each}
      </div>
      <h3>{m.bento.reviewTitle}</h3>
      <p>{m.bento.reviewText}</p>
    </article>

    <article class="lift tile" use:reveal={{ delay: 80 }}>
      <p class="big small"><bdi use:count={{ from: 1, ms: 900 }}>5</bdi> <span>{m.bento.langsLabel}</span></p>
      <ul class="langs" aria-hidden="true">
        {#each LOCALES as l (l)}<li>{LANGUAGE_NAMES[l]}</li>{/each}
      </ul>
      <p>{m.bento.langsText}</p>
    </article>

    <article class="lift tile" use:reveal={{ delay: 160 }}>
      <div class="noapp" aria-hidden="true">
        <span class="x">App</span>
        <span class="qr"></span>
      </div>
      <h3>{m.bento.noAppTitle}</h3>
      <p>{m.bento.noAppText}</p>
    </article>

    {#if gamesCopy}
      <article class="lift tile play" use:reveal data-testid="bento-games">
        <div class="txt">
          <span class="pill soon">{m.soon.badge}</span>
          <h3>{gamesCopy.title}</h3>
          <p>{gamesCopy.text}</p>
        </div>
        <div class="shots" aria-hidden="true">
          {#each games as g, i (g)}
            <img src="/img/games/{g}.webp" alt="" width="420" height="420" loading="lazy" decoding="async" style:--i={i} />
          {/each}
        </div>
      </article>
    {/if}
  </div>
</section>

<style>
  .bento {
    padding: var(--s7) var(--s6) var(--s6);
    display: grid;
    gap: var(--s6);
  }
  header {
    display: grid;
    gap: var(--s3);
    justify-items: center;
    text-align: center;
  }
  h2 {
    font-size: clamp(30px, 4.6vw, 60px);
    font-weight: 600;
    letter-spacing: -0.04em;
    line-height: 1.05;
    display: grid;
    justify-items: center;
  }
  .muted {
    color: #6a6b8a;
  }
  .lead {
    max-width: 56ch;
    color: var(--grey);
  }
  .grid {
    display: grid;
    gap: var(--s4);
    grid-template-columns: repeat(6, 1fr);
  }
  .tile {
    grid-column: span 2;
    position: relative;
    overflow: hidden;
    display: grid;
    align-content: start;
    gap: var(--s2);
    padding: var(--s5);
    border-radius: 24px;
    background: var(--paper);
    border: 1px solid var(--line);
  }
  .tile p {
    color: var(--grey);
    font-size: 15px;
  }
  h3 {
    font-size: 20px;
    letter-spacing: -0.02em;
  }
  .tile .big {
    font-size: clamp(64px, 8vw, 104px);
    line-height: 1;
    font-weight: 500;
    letter-spacing: -0.05em;
    color: var(--orange-dark) !important;
    font-variant-numeric: tabular-nums;
  }
  .tile .big.small {
    font-size: clamp(48px, 5vw, 64px);
  }
  .tile .big span {
    font-size: 0.4em;
    letter-spacing: -0.02em;
    color: var(--ink);
    font-weight: var(--w-headline);
  }
  .zero {
    align-content: end;
    min-height: 300px;
  }
  .track {
    grid-column: span 4;
    grid-template-columns: 1.2fr 1fr;
    min-height: 300px;
  }
  .track h3 {
    font-size: clamp(22px, 2.4vw, 30px);
    font-weight: 600;
    letter-spacing: -0.03em;
  }
  .txt {
    display: grid;
    gap: var(--s2);
    align-content: start;
  }
  .peek {
    position: absolute;
    inset-inline-end: 6%;
    top: 12%;
    width: min(38%, 230px);
    rotate: 4deg;
  }
  :global([dir='rtl']) .peek {
    rotate: -4deg;
  }
  .stars {
    display: flex;
    gap: 4px;
    margin-bottom: var(--s3);
  }
  .stars svg {
    width: 30px;
    fill: var(--orange);
    animation: pop 0.5s cubic-bezier(0.2, 0.8, 0.2, 1.4) both;
    animation-delay: calc(var(--i) * 0.12s + 0.3s);
  }
  :global(.pre:not(.in)) .stars svg {
    animation: none;
    scale: 0;
  }
  @keyframes pop {
    from {
      scale: 0;
    }
  }
  .langs {
    list-style: none;
    margin: 0 0 var(--s2);
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .langs li {
    padding: 4px 10px;
    border-radius: 999px;
    background: var(--white);
    border: 1px solid var(--line);
    font-size: 13px;
    font-weight: var(--w-label);
  }
  .noapp {
    display: flex;
    align-items: center;
    gap: var(--s3);
    margin-bottom: var(--s3);
  }
  .x {
    position: relative;
    display: grid;
    place-items: center;
    width: 54px;
    height: 54px;
    border-radius: 14px;
    background: var(--stone);
    color: var(--grey);
    font-size: 13px;
    font-weight: var(--w-headline);
  }
  .x::after {
    content: '';
    position: absolute;
    width: 130%;
    height: 3px;
    border-radius: 3px;
    background: var(--orange);
    rotate: -45deg;
  }
  .qr {
    width: 54px;
    height: 54px;
    border-radius: 12px;
    background:
      conic-gradient(var(--ink) 0 25%, transparent 0 50%, var(--ink) 0 75%, transparent 0) 0 0 / 18px 18px,
      var(--white);
    border: 5px solid var(--white);
    outline: 1px solid var(--line);
  }
  /* The wide games tile: wording on one side, the six real boards in a row on the other. */
  .play {
    grid-column: span 6;
    grid-template-columns: minmax(220px, 1fr) 2.4fr;
    align-items: center;
    gap: var(--s5);
  }
  .play h3 {
    font-size: clamp(22px, 2.4vw, 30px);
    font-weight: 600;
    letter-spacing: -0.03em;
  }
  .soon {
    justify-self: start;
    background: var(--orange-tint);
    font-size: 12px;
    padding: 3px 10px;
  }
  .shots {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: var(--s3);
  }
  .shots img {
    display: block;
    width: 100%;
    height: auto;
    border-radius: 18%;
    box-shadow: 0 8px 20px rgb(20 20 60 / 0.12);
    rotate: calc((var(--i) - 2.5) * 1.5deg);
    transition: transform 0.3s ease;
  }
  .shots img:hover {
    transform: translateY(-6px) scale(1.04);
  }
  @media (max-width: 900px) {
    .bento {
      padding: var(--s6) var(--s4) var(--s4);
    }
    .grid {
      grid-template-columns: 1fr;
    }
    .tile,
    .track,
    .play {
      grid-column: auto;
    }
    .play {
      grid-template-columns: 1fr;
    }
    .shots {
      grid-template-columns: repeat(3, 1fr);
      gap: var(--s3);
    }
    .zero {
      min-height: 0;
    }
    .track {
      grid-template-columns: 1fr;
      min-height: 0;
      padding-bottom: 0;
    }
    .peek {
      position: relative;
      inset: auto;
      justify-self: center;
      width: min(64%, 230px);
      height: 260px;
      margin-top: var(--s4);
      rotate: none !important;
    }
  }
</style>
