<script lang="ts">
  // Hero in the style of the reference design: a white card with thin circles, a staggered
  // headline that draws itself in, the phone in the middle and small tiles floating around it.
  import { onMount } from 'svelte';
  import type { Locale, Messages } from '@hopsira/i18n';
  import { SHOWCASE_BRAND as brand, type ShowState } from '$lib/showcase';
  import IPhone from '../showcase/IPhone.svelte';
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

<section class="hero card wrap">
  <div class="circles" aria-hidden="true"></div>
  <p class="label eyebrow">{m.hero.eyebrow}</p>
  <h1>
    <span class="l1"><span class="draw">{m.hero.titleLines[0]}</span></span>
    <span class="l2"><span class="draw" style:--d="0.3s">{m.hero.titleLines[1]}</span></span>
  </h1>

  <div class="stage" aria-hidden="true" style:--brand={brand.color} style:--on-brand={brand.onColor}>
    <div class="phone"><IPhone><VenueScreen {m} {locale} {view} live /></IPhone></div>
    <span class="tile t1 float">
      <svg viewBox="0 0 24 24"><path d="M12 3a6 6 0 0 0-6 6v3.6L4.3 16a1 1 0 0 0 .9 1.5h13.6a1 1 0 0 0 .9-1.5L18 12.6V9a6 6 0 0 0-6-6Zm-2.2 16a2.3 2.3 0 0 0 4.4 0Z" /></svg>
    </span>
    <span class="tile t2 float" style:--d="-1.6s"><b class="mark">{brand.name}</b></span>
    <span class="tile t3 float" style:--d="-3s">
      <svg viewBox="0 0 24 24" class="star"><path d="m12 2.6 2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9Z" /></svg>
    </span>
    <span class="tile t4 float" style:--d="-2.2s"><bdi>{brand.orderNumber}</bdi></span>
  </div>

  <div class="left">
    <p class="sub">{m.hero.sub}</p>
  </div>
  <div class="right">
    <p class="proof">{m.hero.proof}</p>
    <div class="ctas">
      <a class="btn btn-primary" href="#demo">{m.hero.ctaDemo}</a>
      <a class="btn btn-dark" href="#contact">{m.hero.ctaRequest}</a>
    </div>
    <p class="status">{m.hero.status}</p>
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
  }
  .circles {
    position: absolute;
    inset: 0;
    background: repeating-radial-gradient(circle at 50% 64%, transparent 0 139px, var(--line) 139px 140px);
    mask-image: radial-gradient(circle at 50% 64%, #000 25%, transparent 78%);
    pointer-events: none;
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
  }
  .tile svg {
    width: 46%;
    fill: var(--ink);
  }
  .tile .star {
    fill: var(--orange);
  }
  .mark {
    color: var(--brand);
    letter-spacing: -0.03em;
  }
  .t1 {
    left: -34%;
    top: 12%;
  }
  .t2 {
    right: -40%;
    top: 12%;
  }
  .t3 {
    left: -28%;
    bottom: 22%;
    rotate: -8deg;
  }
  .t4 {
    right: -34%;
    bottom: 38%;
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
  .sub {
    font-size: 18px;
    font-weight: var(--w-label);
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
      width: min(60vw, 262px);
      margin-top: 0;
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
      left: -20%;
    }
    .t4 {
      right: -20%;
    }
  }
</style>
