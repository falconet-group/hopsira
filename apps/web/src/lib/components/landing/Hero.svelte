<script lang="ts">
  // Hero in the style of the reference design: a white card with thin circles, a staggered
  // welcome headline that draws itself in, the phone rising in the middle and small tiles popping
  // in around it. Everything waits for the opening (--intro). As the visitor scrolls on, the card
  // falls back and the next section slides over it (--out, see lib/scroll.ts).
  import { onMount } from 'svelte';
  import type { Locale, Messages } from '@hopsira/i18n';
  import { HOPSIRA_BRAND as brand, type ShowState } from '$lib/showcase';
  import appIcon from '../../../../../../brand/logo/hopsira-app-icon.svg?raw';
  import { scrub } from '$lib/scroll';
  import { pointerShift } from '$lib/motion';
  import HandPhone from '../showcase/HandPhone.svelte';
  import VenueScreen from '../showcase/VenueScreen.svelte';

  let { m, locale }: { m: Messages; locale: Locale } = $props();
  let view = $state<ShowState>('waiting');

  // The phone waits, rings, waits again. Still for visitors who ask for reduced motion.
  onMount(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let t: ReturnType<typeof setTimeout>;
    const loop = () => {
      view = view === 'waiting' ? 'ready' : 'waiting';
      t = setTimeout(loop, view === 'ready' ? 3200 : 6500);
    };
    t = setTimeout(loop, 6500);
    return () => clearTimeout(t);
  });
</script>

<!-- A headline line; the word Hopsira is shown as the real logo (the text stays for screen readers). -->
{#snippet line(t: string)}
  {@const i = t.indexOf('Hopsira')}
  {#if i < 0}{t}{:else}{t.slice(0, i)}<span class="logo"><span class="vh">Hopsira</span><img src="/brands/hopsira-logo.svg" alt="" /></span>{t.slice(i + 7)}{/if}
{/snippet}

<section class="hero card wrap" use:scrub use:pointerShift>
  <div class="circles" aria-hidden="true"></div>
  <div class="pulses" aria-hidden="true"><i></i><i></i><i></i></div>
  <p class="label eyebrow rise-in" style:--d="calc(var(--intro) + 0.05s)">{m.hero.eyebrow}</p>
  <h1>
    <span class="l1"><span class="draw" style:--d="calc(var(--intro) + 0.1s)">{@render line(m.hero.titleLines[0] ?? '')}</span></span>
    <span class="l2"><span class="draw" style:--d="calc(var(--intro) + 0.4s)">{@render line(m.hero.titleLines[1] ?? '')}</span></span>
  </h1>

  <div class="stage" aria-hidden="true" style:--brand={brand.color} style:--on-brand={brand.onColor}>
    <div class="phone"><HandPhone><VenueScreen {m} {locale} {view} {brand} live /></HandPhone></div>
    <span class="tile t1" style:--n="0" style:--k="-150px">
      <svg viewBox="0 0 24 24"><path d="M12 3a6 6 0 0 0-6 6v3.6L4.3 16a1 1 0 0 0 .9 1.5h13.6a1 1 0 0 0 .9-1.5L18 12.6V9a6 6 0 0 0-6-6Zm-2.2 16a2.3 2.3 0 0 0 4.4 0Z" /></svg>
    </span>
    <span class="tile t2 icon" style:--n="1" style:--k="-90px">{@html appIcon}</span>
    <span class="tile t3" style:--n="2" style:--k="-220px">
      <svg viewBox="0 0 24 24" class="star"><path d="m12 2.6 2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9Z" /></svg>
    </span>
    <span class="tile t4" style:--n="3" style:--k="-60px"><bdi>{brand.orderNumber}</bdi></span>
  </div>

  <div class="left rise-in" style:--d="calc(var(--intro) + 0.9s)">
    <p class="promise">{m.hero.title}</p>
    <p class="sub">{m.hero.sub}</p>
  </div>
  <div class="right">
    <p class="proof rise-in" style:--d="calc(var(--intro) + 1s)">{m.hero.proof}</p>
    <div class="ctas">
      <a class="btn btn-primary pop-in" style:--d="calc(var(--intro) + 1.15s)" href="#demo">{m.hero.ctaDemo}</a>
      <a class="btn btn-dark pop-in" style:--d="calc(var(--intro) + 1.3s)" href="#contact">{m.hero.ctaRequest}</a>
    </div>
    <p class="status rise-in" style:--d="calc(var(--intro) + 1.4s)">{m.hero.status}</p>
  </div>
</section>

<style>
  .hero {
    position: relative;
    overflow: hidden;
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    grid-template-areas:
      'eyebrow eyebrow eyebrow'
      'title title title'
      'left stage right';
    align-items: end;
    column-gap: var(--s5);
    margin-top: var(--s3);
    padding: var(--s7) var(--s6) var(--s6);
    /* Falls back while the next section slides over it. */
    translate: 0 calc(var(--out, 0) * 30vh);
    scale: calc(1 - var(--out, 0) * 0.08);
    opacity: calc(1 - var(--out, 0) * 0.55);
    transform-origin: 50% 40%;
  }
  .circles {
    position: absolute;
    inset: 0;
    background: repeating-radial-gradient(circle at 50% 64%, transparent 0 139px, var(--line) 139px 140px);
    mask-image: radial-gradient(circle at 50% 64%, #000 25%, transparent 78%);
    pointer-events: none;
    transform-origin: 50% 64%;
    animation: circles 1.6s cubic-bezier(0.2, 0.7, 0.2, 1) both;
    animation-delay: var(--intro);
  }
  @keyframes circles {
    from {
      opacity: 0;
      scale: 0.55;
    }
  }
  /* Rings that spread out from the phone, like a call going out. */
  .pulses {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .pulses i {
    position: absolute;
    left: 50%;
    top: 64%;
    width: 280px;
    aspect-ratio: 1;
    margin: -140px 0 0 -140px;
    border-radius: 50%;
    border: 1.5px solid rgb(255 90 32 / 0.38);
    opacity: 0;
    animation: pulse 6s cubic-bezier(0.2, 0.6, 0.3, 1) infinite;
    animation-delay: calc(var(--intro) + 1.6s);
  }
  .pulses i:nth-child(2) {
    animation-delay: calc(var(--intro) + 3.6s);
  }
  .pulses i:nth-child(3) {
    animation-delay: calc(var(--intro) + 5.6s);
  }
  @keyframes pulse {
    0% {
      scale: 0.7;
      opacity: 0;
    }
    12% {
      opacity: 0.9;
    }
    100% {
      scale: 4.6;
      opacity: 0;
    }
  }
  .phone {
    /* Room under the phone for the hand; the wrist runs off the bottom of the card. */
    margin-bottom: 36%;
    /* Rises on scroll and leans a little towards the pointer. */
    transform: translate3d(calc(var(--mx, 0) * 10px), calc(var(--out, 0) * -90px + var(--my, 0) * 6px), 0) rotate(calc(var(--mx, 0) * 1.2deg));
    animation: phone-up 1.15s cubic-bezier(0.2, 0.9, 0.25, 1) both;
    animation-delay: calc(var(--intro) + 0.35s);
  }
  @keyframes phone-up {
    from {
      opacity: 0;
      translate: 0 38%;
      rotate: 5deg;
    }
  }
  .eyebrow {
    grid-area: eyebrow;
    position: relative;
    text-align: center;
    color: var(--orange-dark);
  }
  h1 {
    grid-area: title;
    position: relative;
    justify-self: center;
    margin-top: var(--s4);
    font-size: clamp(38px, 5.6vw, 84px);
    font-weight: 600;
    letter-spacing: -0.045em;
    line-height: 1.02;
  }
  h1 span {
    display: block;
  }
  /* The wordmark set into the headline: its baseline sits on the text baseline. */
  h1 .logo {
    display: inline-block;
    margin-inline: 0.1em 0.02em;
  }
  h1 .logo img {
    display: block;
    height: 1.067em;
    width: auto;
    margin-bottom: -0.24em;
    margin-top: -0.1em;
  }
  h1 .vh {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .l1 {
    margin-inline-end: 1.4em;
  }
  .l2 {
    margin-inline-start: 1.4em;
  }
  .stage {
    grid-area: stage;
    position: relative;
    z-index: 2;
    width: clamp(210px, 19vw, 262px);
    margin-top: var(--s5);
    margin-bottom: calc(-1 * var(--s6));
  }
  .tile {
    position: absolute;
    display: grid;
    place-items: center;
    width: clamp(48px, 5.4vw, 72px);
    aspect-ratio: 1;
    border-radius: 28%;
    background: var(--white);
    box-shadow: 0 10px 30px rgb(20 20 60 / 0.14);
    font-weight: 800;
    font-size: clamp(15px, 1.7vw, 22px);
    /* Pops in after the phone, floats, and drifts at its own speed on scroll. */
    transform: translate3d(calc(var(--mx, 0) * var(--p, 18px)), calc(var(--out, 0) * var(--k, -100px) + var(--my, 0) * var(--p, 18px)), 0);
    animation:
      tile-pop 0.7s cubic-bezier(0.3, 1.6, 0.5, 1) both,
      float 5s ease-in-out infinite;
    animation-delay: calc(var(--intro) + 1s + var(--n) * 0.12s), calc(var(--n) * -1.3s);
  }
  @keyframes tile-pop {
    from {
      opacity: 0;
      scale: 0.2;
    }
  }
  .tile svg {
    width: 46%;
    fill: var(--ink);
  }
  .tile .star {
    fill: var(--orange);
  }
  .tile.icon {
    overflow: hidden;
    background: none;
  }
  .tile.icon :global(svg) {
    width: 100%;
  }
  .t1 {
    --p: -26px;
    left: -34%;
    top: 1%;
  }
  .t2 {
    right: -40%;
    top: 12%;
  }
  .t3 {
    --p: 30px;
    right: -30%;
    bottom: 30%;
    rotate: -8deg;
  }
  .t4 {
    --p: -14px;
    right: -36%;
    bottom: 52%;
    background: #000;
    color: var(--white);
    rotate: 6deg;
  }
  .left,
  .right {
    position: relative;
    display: grid;
    gap: var(--s3);
    padding-bottom: var(--s4);
  }
  .left {
    grid-area: left;
    max-width: 34ch;
  }
  .right {
    grid-area: right;
    justify-self: end;
    justify-items: end;
    text-align: end;
    max-width: 36ch;
  }
  .promise {
    font-size: clamp(20px, 2vw, 26px);
    font-weight: var(--w-headline);
    letter-spacing: -0.03em;
    line-height: 1.2;
  }
  .sub {
    color: var(--grey);
  }
  .proof {
    font-weight: var(--w-headline);
  }
  .ctas {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--s2);
  }
  .ctas .btn {
    min-height: 52px;
  }
  .status {
    font-size: 13px;
    color: var(--grey);
  }
  @media (max-width: 900px) {
    .hero {
      grid-template-columns: 1fr;
      grid-template-areas: 'eyebrow' 'title' 'stage' 'left' 'right';
      justify-items: center;
      row-gap: var(--s5);
      padding: var(--s6) var(--s4) var(--s5);
      text-align: center;
    }
    h1 {
      font-size: clamp(36px, 10.5vw, 60px);
    }
    .l1,
    .l2 {
      margin-inline: 0;
    }
    .stage {
      width: min(56vw, 262px);
      margin-top: 0;
      margin-bottom: 0;
    }
    /* The text follows the phone here, so the wrist fades out instead of running off the card. */
    .phone {
      margin-bottom: 30%;
      --hand-mask: linear-gradient(#000 86%, transparent 98%);
    }
    .tile {
      width: 42px;
      font-size: 14px;
    }
    .left,
    .right {
      justify-self: center;
      justify-items: center;
      text-align: center;
      padding-bottom: 0;
    }
    .ctas {
      justify-content: center;
    }
    .t1 {
      left: -21%;
    }
    .t2 {
      right: -21%;
    }
    .t3 {
      right: -20%;
    }
    .t4 {
      right: -20%;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .hero,
    .phone,
    .tile {
      translate: none;
      scale: none;
      opacity: 1;
      transform: none;
    }
    .circles,
    .phone,
    .tile {
      animation: none;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .pulses {
      display: none;
    }
  }
</style>
