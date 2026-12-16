<script lang="ts">
  // The closing statement and call to action: a large two-line headline with one word on a pill,
  // small tiles floating around it, then one paragraph and two buttons that pop in.
  import type { Messages } from '@hopsira/i18n';
  import { SHOWCASE_BRAND as brand } from '$lib/showcase';
  import { reveal } from '$lib/motion';
  import { scrub } from '$lib/scroll';
  import PillWord from './PillWord.svelte';

  let { m }: { m: Messages } = $props();
</script>

<section class="closing card wrap rise" use:scrub>
  <div class="circles" aria-hidden="true"></div>
  <div class="tiles" aria-hidden="true">
    <span class="tile t1" style:--n="0"><bdi>{brand.orderNumber}</bdi></span>
    <span class="tile t2" style:--n="1">
      <svg viewBox="0 0 24 24"><path d="M12 3a6 6 0 0 0-6 6v3.6L4.3 16a1 1 0 0 0 .9 1.5h13.6a1 1 0 0 0 .9-1.5L18 12.6V9a6 6 0 0 0-6-6Zm-2.2 16a2.3 2.3 0 0 0 4.4 0Z" /></svg>
    </span>
    <span class="tile t3" style:--n="2">
      <svg viewBox="0 0 24 24" class="o"><path d="m12 2.6 2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9Z" /></svg>
    </span>
    <span class="tile t4" style:--n="3">
      <svg viewBox="0 0 24 24"><path d="M4 20V10h3.5v10Zm6.250 0V4h3.5v16Zm6.250 0v-7H20v7Z" /></svg>
    </span>
  </div>

  <div class="head" use:reveal>
    <p class="label eyebrow">{m.closing.eyebrow}</p>
    <h2>
      <span class="a"><span class="draw">{m.closing.line1}</span></span>
      <span class="b">
        <span class="draw" style:--d="0.25s">{m.closing.before}</span>
        <PillWord text={m.closing.pill} />
        <span class="draw" style:--d="0.5s">{m.closing.after}</span>
      </span>
    </h2>
  </div>

  <div class="cta" use:reveal>
    <p class="lead rise-in">{m.closing.lead}</p>
    <div class="btns">
      <a class="btn btn-primary pop-in" style:--d="0.25s" href="#contact">{m.hero.ctaRequest}</a>
      <a class="btn btn-dark pop-in" style:--d="0.4s" href="#demo">{m.hero.ctaDemo}</a>
    </div>
  </div>
</section>

<style>
  .closing {
    position: relative;
    overflow: hidden;
    display: grid;
    gap: var(--s7);
    justify-items: center;
    text-align: center;
    padding: clamp(56px, 9vw, 120px) var(--s5);
  }
  .circles {
    position: absolute;
    left: 50%;
    top: 46%;
    width: min(1100px, 150%);
    aspect-ratio: 1;
    translate: -50% -50%;
    border-radius: 50%;
    border: 1px solid var(--line);
    box-shadow:
      inset 0 0 0 110px var(--white),
      inset 0 0 0 111px var(--line),
      inset 0 0 0 230px var(--white),
      inset 0 0 0 231px var(--line);
    pointer-events: none;
  }
  .head,
  .cta {
    position: relative;
    display: grid;
    gap: var(--s4);
    justify-items: center;
  }
  .eyebrow {
    color: var(--orange-dark);
  }
  h2 {
    font-size: clamp(40px, 8.4vw, 124px);
    font-weight: 600;
    letter-spacing: -0.05em;
    line-height: 1.08;
  }
  h2 > span {
    display: block;
  }
  .a {
    margin-inline-end: 1.2em;
  }
  .b {
    display: flex !important;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 0.22em;
    margin-inline-start: 0.6em;
  }
  .lead {
    max-width: 52ch;
    font-size: 18px;
    color: var(--grey);
  }
  .btns {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--s3);
  }
  .btns .btn {
    min-height: 56px;
    padding-inline: var(--s6);
  }
  .tile {
    position: absolute;
    display: grid;
    place-items: center;
    width: clamp(44px, 5.6vw, 76px);
    aspect-ratio: 1;
    border-radius: 28%;
    background: var(--white);
    box-shadow: 0 10px 30px rgb(20 20 60 / 0.14);
    font-weight: 800;
    font-size: clamp(14px, 1.7vw, 22px);
    translate: 0 calc((1 - var(--in, 1)) * (60px + var(--n) * 40px));
    animation: float 5s ease-in-out infinite;
    animation-delay: calc(var(--n) * -1.3s);
  }
  .tile svg {
    width: 48%;
    fill: var(--ink);
  }
  .tile .o {
    fill: var(--orange);
  }
  .t1 {
    left: 9%;
    top: 16%;
    rotate: -9deg;
    background: var(--ink);
    color: var(--white);
  }
  .t2 {
    right: 10%;
    top: 12%;
    rotate: 8deg;
  }
  .t3 {
    left: 7%;
    bottom: 18%;
    rotate: 10deg;
  }
  .t4 {
    right: 7%;
    bottom: 22%;
    rotate: -7deg;
  }
  @media (max-width: 700px) {
    .closing {
      gap: var(--s6);
    }
    .t3,
    .t4 {
      display: none;
    }
    .t1 {
      left: 5%;
      top: 5%;
    }
    .t2 {
      right: 5%;
      top: 4%;
    }
    .a {
      margin-inline-end: 0.6em;
    }
    .b {
      margin-inline-start: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .tile {
      translate: none;
      animation: none;
    }
  }
</style>
