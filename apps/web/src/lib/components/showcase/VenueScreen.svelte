<script lang="ts">
  // The guest page as a venue would brand it, drawn for the phone on the landing page.
  // An illustration of the product, not the live page: the live one is /demo/o/[token].
  // Sizes use cqw, so the whole screen scales with the phone around it (see IPhone.svelte).
  import { onMount } from 'svelte';
  import { dirOf, fmt, type Locale, type Messages } from '@hopsira/i18n';
  import { SHOWCASE_BRAND, type ShowcaseBrand, type ShowState } from '$lib/showcase';
  import BrandMark from './BrandMark.svelte';
  import GameView from './GameView.svelte';

  let { m, locale, view, live = false, brand = SHOWCASE_BRAND }: { m: Messages; locale: Locale; view: ShowState; live?: boolean; brand?: ShowcaseBrand } = $props();

  // Remaining time counts down while the phone is on screen; static when rendered on the server.
  const START = 4 * 60 + 32;
  let left = $state(START);
  onMount(() => {
    if (!live || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => (left = left > 1 ? left - 1 : START), 1000);
    return () => clearInterval(t);
  });
  const clock = $derived(`${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`);
  const progress = $derived(1 - left / (6 * 60));
</script>

<div class="vs" class:stripes={brand.stripes} class:plain={!brand.caps} style:--disc={brand.disc} dir={dirOf(locale)} data-state={view} style:--brand={brand.color} style:--on-brand={brand.onColor} style:--brand-dark={brand.dark} style:--venue-font={brand.font}>
  <div class="bar" dir="ltr">
    <span>9:41</span>
    <span class="sys"><i class="sig"></i><i class="bat"></i></span>
  </div>

  {#if view === 'enter'}
    <div class="pane enter">
      <div class="top"><BrandMark {brand} /></div>
      <p class="h first">{m.screen.enterTitle}</p>
      <p class="sub">{m.screen.enterHelp}</p>
      <div class="field"><bdi>{brand.orderNumber}</bdi><i class="caret"></i></div>
      <span class="cta">{m.screen.enterCta}</span>
      <p class="by">{m.guest.with}</p>
    </div>
  {:else if view === 'waiting'}
    <div class="pane waiting">
      <div class="top">
        <BrandMark {brand} />
        <span class="chip"><small>{m.screen.orderNo}</small><bdi>{brand.orderNumber}</bdi></span>
      </div>
      <p class="h">{m.screen.preparing}<span class="dots"><i></i><i></i><i></i></span></p>
      <div class="ring">
        <svg viewBox="0 0 100 100">
          <circle class="dash" cx="50" cy="50" r="47" />
          <circle class="track" cx="50" cy="50" r="41" />
          <circle class="prog" cx="50" cy="50" r="41" pathLength="100" stroke-dasharray="{progress * 100} 100" />
        </svg>
        <span class="disc">{#if brand.mark}<img src={brand.mark} alt="" />{:else}<span class="mark xl">{brand.name}</span>{/if}</span>
      </div>
      <p class="rem">{m.screen.remaining}</p>
      <p class="clock" dir="ltr">{clock}</p>
      <span class="cta">{m.screen.notify}</span>
      <p class="strip">🔔 {m.screen.soundOn}</p>
      <div class="games">
        <p>{m.screen.play}</p>
        <span class="game"><i class="g4"></i>{m.screen.fourInARow}</span>
        <span class="game"><i class="gs"></i>{m.screen.snake}</span>
      </div>
    </div>
  {:else if view === 'playing'}
    <GameView {m} number={brand.orderNumber} {clock} {progress} {brand} />
  {:else}
    <div class="pane ready">
      <p class="rt">{m.guest.readyTitle}</p>
      <p class="rn"><bdi>{brand.orderNumber}</bdi></p>
      <p class="rp">{fmt(m.guest.pickup, { point: m.screen.pickupPoint })}</p>
      <span class="cta white">{m.guest.coming}</span>
      <p class="rh">{m.guest.reviewHint}</p>
    </div>
  {/if}
</div>

<style>
  .vs {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    background: var(--white);
    color: var(--brand-dark);
    font-size: 4.3cqw;
    line-height: 1.25;
    user-select: none;
  }
  .vs[data-state='ready'] {
    background: var(--orange);
    color: var(--ink);
  }
  /* The venue's stripes, as a band behind the lower part of the screen. */
  .vs.stripes:not([data-state='ready'])::before {
    content: '';
    position: absolute;
    inset: auto 0 0;
    height: 34%;
    background:
      linear-gradient(var(--white), rgb(255 255 255 / 0) 60%),
      repeating-linear-gradient(90deg, var(--brand) 0 7cqw, var(--white) 7cqw 14cqw);
  }
  .vs > * {
    position: relative;
  }
  .bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 4.6cqw 8cqw 0;
    font-size: 4cqw;
    font-weight: 700;
  }
  .sys {
    display: flex;
    gap: 1.6cqw;
    align-items: center;
  }
  .sig {
    width: 4.6cqw;
    height: 3cqw;
    background: linear-gradient(90deg, currentColor 20%, transparent 20% 27%, currentColor 27% 47%, transparent 47% 54%, currentColor 54% 74%, transparent 74% 81%, currentColor 81%);
    clip-path: polygon(0 60%, 100% 0, 100% 100%, 0 100%);
  }
  .bat {
    width: 6.4cqw;
    height: 3.1cqw;
    border-radius: 0.9cqw;
    background: currentColor;
  }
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
  }
  /* The venue's name as text on its colour. Not a logo. */
  .mark {
    display: inline-grid;
    place-items: center;
    min-width: 15cqw;
    height: 11cqw;
    padding: 0 3cqw;
    border-radius: 3cqw;
    background: var(--brand);
    color: var(--on-brand);
    font-size: 5.4cqw;
    font-weight: 800;
    letter-spacing: -0.02em;
    direction: ltr;
  }
  .mark.xl {
    background: none;
    font-family: var(--venue-font);
    font-style: italic;
    font-size: 17cqw;
    height: auto;
  }
  .chip {
    display: grid;
    overflow: hidden;
    border-radius: 3cqw;
    background: var(--brand-dark);
    color: var(--white);
    font-weight: 800;
  }
  .chip small {
    padding: 0.8cqw 3cqw;
    background: rgb(255 255 255 / 0.14);
    font-size: 2.7cqw;
    font-weight: 600;
  }
  .chip bdi {
    padding: 0.4cqw 3cqw 1cqw;
    font-family: var(--venue-font);
    font-size: 8cqw;
    line-height: 1;
  }
  /* Headings, buttons and numbers in the venue's heavy condensed capitals. */
  .h {
    font-family: var(--venue-font);
    font-size: 7.4cqw;
    font-weight: 800;
    line-height: 1.05;
    text-transform: uppercase;
  }
  .h.first {
    margin-top: 14cqw;
    font-size: 9cqw;
  }
  .sub {
    color: var(--grey);
  }
  .dots i {
    display: inline-block;
    width: 1.3cqw;
    height: 1.3cqw;
    margin-inline-start: 1cqw;
    border-radius: 50%;
    background: var(--brand);
    animation: dot 1.2s infinite;
  }
  .dots i:nth-child(2) {
    animation-delay: 0.2s;
  }
  .dots i:nth-child(3) {
    animation-delay: 0.4s;
  }
  @keyframes dot {
    0%,
    100% {
      opacity: 0.25;
    }
    40% {
      opacity: 1;
    }
  }
  .ring {
    position: relative;
    width: 64cqw;
    aspect-ratio: 1;
  }
  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    rotate: -90deg;
  }
  circle {
    fill: none;
  }
  .dash {
    stroke: var(--brand-dark);
    stroke-width: 0.9;
    stroke-dasharray: 5 4;
    opacity: 0.5;
    transform-origin: center;
    animation: spin 40s linear infinite;
  }
  @keyframes spin {
    to {
      rotate: 360deg;
    }
  }
  .track {
    stroke: rgb(20 20 60 / 0.1);
    stroke-width: 5;
  }
  .prog {
    stroke: var(--orange);
    stroke-width: 5;
    stroke-linecap: round;
  }
  .disc {
    position: absolute;
    inset: 13%;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--disc);
    box-shadow: inset 0 -6cqw 0 rgb(0 0 0 / 0.12);
  }
  /* The mark sits exactly in the middle of the badge, whatever the badge's size. */
  .disc img {
    position: absolute;
    left: 50%;
    top: 50%;
    height: 50%;
    width: auto;
    transform: translate(-50%, -50%);
  }
  /* A soft ring breathing out from the badge while the order is being prepared. */
  .plain .ring::after {
    content: '';
    position: absolute;
    inset: 13%;
    border-radius: 50%;
    border: 0.8cqw solid var(--brand);
    opacity: 0;
    animation: badge-pulse 2.8s ease-out infinite;
    pointer-events: none;
  }
  @keyframes badge-pulse {
    0% {
      scale: 1;
      opacity: 0.55;
    }
    100% {
      scale: 1.5;
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .plain .ring::after {
      animation: none;
    }
  }
  /* Hopsira's own look: sentence case in the page font, and a soft orange wash instead of stripes. */
  .plain:not([data-state='ready'])::before {
    content: '';
    position: absolute;
    inset: auto 0 0;
    height: 38%;
    background: linear-gradient(rgb(255 232 222 / 0), var(--orange-tint));
  }
  .plain :global(:is(.h, .cta, .clock, .gname, .chip bdi)) {
    text-transform: none;
    letter-spacing: -0.03em;
  }
  .plain .h {
    font-size: 5.6cqw;
  }
  .plain .h.first {
    font-size: 6.6cqw;
  }
  .plain .cta {
    font-size: 4.6cqw;
  }
  .plain .chip bdi {
    font-size: 6.4cqw;
    padding-bottom: 1cqw;
  }
  .rem {
    font-size: 3.4cqw;
    color: var(--grey);
  }
  .clock {
    margin-top: -2.4cqw;
    font-size: 12cqw;
    font-weight: 800;
    letter-spacing: -0.03em;
    font-variant-numeric: tabular-nums;
    font-family: var(--venue-font);
  }
  .cta {
    width: 100%;
    display: grid;
    place-items: center;
    min-height: 13cqw;
    border-radius: 999px;
    background: var(--brand);
    color: var(--on-brand);
    font-weight: 800;
    box-shadow: 0 1.2cqw 0 color-mix(in srgb, var(--brand) 70%, #000);
    font-family: var(--venue-font);
    font-size: 6.2cqw;
    text-transform: uppercase;
    letter-spacing: 0.02em;
  }
  .cta.white {
    margin-top: auto;
    background: var(--white);
    color: var(--ink);
    box-shadow: none;
    border-radius: 999px;
  }
  .strip {
    width: 100%;
    padding: 2cqw;
    border-radius: 3cqw;
    background: #f1f1f1;
    font-size: 3.5cqw;
    font-weight: 600;
  }
  .games {
    width: 100%;
    margin-top: auto;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2.4cqw;
    padding: 3cqw;
    border-radius: 5cqw;
    background: var(--white);
    box-shadow: 0 1cqw 5cqw rgb(0 0 0 / 0.16);
  }
  .games p {
    grid-column: 1 / -1;
    text-align: start;
    font-size: 3.5cqw;
    font-weight: 700;
  }
  .game {
    display: flex;
    align-items: center;
    gap: 2.4cqw;
    padding: 2.6cqw;
    border-radius: 3.4cqw;
    background: #f1f1f1;
    font-size: 3.7cqw;
    font-weight: 700;
  }
  .game i {
    width: 8cqw;
    height: 8cqw;
    flex: none;
    border-radius: 2.2cqw;
    background: var(--brand-dark);
  }
  .g4 {
    background-image: radial-gradient(circle at 30% 30%, var(--brand) 0 18%, transparent 19%), radial-gradient(circle at 70% 30%, #fff 0 18%, transparent 19%),
      radial-gradient(circle at 30% 70%, #fff 0 18%, transparent 19%), radial-gradient(circle at 70% 70%, var(--brand) 0 18%, transparent 19%) !important;
    background-color: var(--brand-dark) !important;
  }
  .gs {
    background-image: linear-gradient(#7ad67a, #7ad67a) !important;
    background-size: 62% 22% !important;
    background-repeat: no-repeat !important;
    background-position: 40% 60% !important;
  }
  .enter .field {
    width: 100%;
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 1cqw;
    min-height: 18cqw;
    margin-top: 4cqw;
    border-radius: 4cqw;
    border: 0.7cqw solid var(--brand-dark);
    background: var(--white);
    font-size: 10cqw;
    font-weight: 800;
  }
  .caret {
    width: 0.7cqw;
    height: 9cqw;
    background: var(--brand);
    animation: dot 1s steps(1) infinite;
  }
  .by {
    margin-top: auto;
    padding: 1.2cqw 3.4cqw;
    border-radius: 999px;
    background: var(--white);
    font-size: 3.2cqw;
    color: var(--grey);
  }
  .ready {
    justify-content: center;
    animation: flash 1.1s steps(1, end) 1;
  }
  @keyframes flash {
    0%,
    50% {
      background: var(--orange);
    }
    25%,
    75% {
      background: var(--white);
    }
  }
  .rt {
    margin-top: auto;
    font-size: 8cqw;
    font-weight: 800;
    letter-spacing: -0.03em;
  }
  .rn {
    font-size: 34cqw;
    line-height: 1;
    font-weight: 800;
    letter-spacing: -0.03em;
  }
  .rp {
    font-size: 4.8cqw;
    font-weight: 700;
  }
  .rh {
    font-size: 3.4cqw;
    font-weight: 600;
  }
  @media (prefers-reduced-motion: reduce) {
    .dash,
    .dots i,
    .caret {
      animation: none;
    }
  }
</style>
