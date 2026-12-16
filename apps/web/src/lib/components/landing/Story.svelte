<script lang="ts">
  // The example scenario: one order at the showcase venue, step by step. The scene pins to the
  // screen and scrolling walks through the four steps while the phone changes; tapping a step
  // scrolls to it. With reduced motion, or without JavaScript, it is a plain list where a tap
  // changes the phone.
  import { onMount } from 'svelte';
  import type { Locale, Messages } from '@hopsira/i18n';
  import { SHOWCASE_BRAND as brand, type ShowState } from '$lib/showcase';
  import { reveal } from '$lib/motion';
  import { docTop, scrollToY, scrub } from '$lib/scroll';
  import IPhone from '../showcase/IPhone.svelte';
  import VenueScreen from '../showcase/VenueScreen.svelte';
  import PillWord from './PillWord.svelte';

  let { m, locale }: { m: Messages; locale: Locale } = $props();
  const views: ShowState[] = ['enter', 'waiting', 'playing', 'ready'];
  const GAME_STEP = 2; // games are not built yet: this step carries the "soon" badge

  let step = $state(1);
  const view = $derived(views[step] ?? 'waiting');
  let pinned = $state(false);
  let progress = $state(0);
  let scene = $state<HTMLElement>();

  onMount(() => {
    pinned = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  function onProgress(p: number) {
    if (!pinned) return;
    progress = p;
    step = Math.min(views.length - 1, Math.floor(p * views.length));
  }

  function pick(i: number) {
    if (!pinned || !scene) {
      step = i;
      return;
    }
    const span = scene.offsetHeight - innerHeight;
    scrollToY(docTop(scene) + ((i + 0.5) / views.length) * span);
  }
</script>

<section class="story card wrap" style:--brand={brand.color} style:--on-brand={brand.onColor} style:--venue-font={brand.font}>
  <header use:reveal>
    <span class="stripes pop-in" aria-hidden="true"></span>
    <p class="label eyebrow">{m.kfc.eyebrow}</p>
    <h2>
      <span class="a"><span class="draw">{m.kfc.before}</span></span>
      <span class="b"><PillWord text={brand.name} tone="brand" venue />{#if m.kfc.after}<span class="draw" style:--d="0.25s">&nbsp;{m.kfc.after}</span>{/if}</span>
      <span class="c"><span class="draw" style:--d="0.5s">{m.kfc.last}</span></span>
    </h2>
    <p class="lead rise-in" style:--d="0.7s">{m.kfc.lead}</p>
  </header>

  <!-- A generated, brand-free scene: guests seated with their phones instead of queuing. -->
  <div class="photo" use:reveal use:scrub>
    <img src="/img/story-scene.webp" alt="" width="1344" height="752" loading="lazy" decoding="async" />
  </div>

  <div class="scene" class:pinned bind:this={scene} use:scrub={{ onProgress }}>
    <div class="stick">
      <div class="body">
        <ol>
          {#each m.kfc.steps as s, i (s.title)}
            <li>
              <button type="button" class:active={step === i} class:past={step > i} aria-pressed={step === i} onclick={() => pick(i)} data-testid="story-step-{i}">
                <span class="no" aria-hidden="true">{i + 1}</span>
                <span class="t">
                  <b>{s.title}{#if i === GAME_STEP}<span class="pill soon">{m.soon.badge}</span>{/if}</b>
                  <span class="d">{s.text}</span>
                </span>
              </button>
            </li>
          {/each}
        </ol>

        <div class="phone" role="img" aria-label={m.kfc.alt} data-view={view} data-testid="story-phone">
          <div aria-hidden="true"><IPhone><VenueScreen {m} {locale} {view} live /></IPhone></div>
        </div>

        {#key step}
          <p class="cap" aria-hidden="true">
            <b>{m.kfc.steps[step]?.title}{#if step === GAME_STEP}<span class="pill soon">{m.soon.badge}</span>{/if}</b>
            {m.kfc.steps[step]?.text}
          </p>
        {/key}
      </div>
      <div class="rail" aria-hidden="true"><i style:--p={progress}></i></div>
    </div>
  </div>
</section>

<style>
  .story {
    padding: var(--s7) var(--s6) var(--s5);
    display: grid;
    gap: var(--s6);
  }
  header {
    display: grid;
    gap: var(--s4);
    justify-items: center;
    text-align: center;
  }
  /* The venue's stripes, as a small tag above the title. */
  .stripes {
    width: 96px;
    height: 14px;
    border-radius: 4px;
    background: repeating-linear-gradient(90deg, var(--brand) 0 8px, var(--white) 8px 16px);
    box-shadow: 0 0 0 1px var(--line);
  }
  .eyebrow {
    color: var(--orange-dark);
  }
  .photo {
    overflow: hidden;
    border-radius: 28px;
    aspect-ratio: 16 / 7;
  }
  /* The picture is taller than its window and drifts inside it as the page scrolls. */
  .photo img {
    display: block;
    width: 100%;
    height: 128%;
    object-fit: cover;
    translate: 0 calc(var(--in, 0.5) * -10% - var(--out, 0) * 10%);
  }
  h2 {
    font-size: clamp(38px, 6.4vw, 88px);
    font-weight: 600;
    letter-spacing: -0.045em;
    line-height: 1.12;
  }
  h2 > span {
    display: block;
  }
  .a {
    margin-inline-end: 2.4em;
  }
  .c {
    margin-inline-start: 1.6em;
  }
  .lead {
    max-width: 52ch;
    color: var(--grey);
  }

  /* Pinned: the scene is four screens tall and its content sticks while the steps pass. */
  .scene.pinned {
    height: calc(100svh + 3 * 70svh);
  }
  .pinned .stick {
    position: sticky;
    top: 76px;
    height: calc(100svh - 92px);
    display: grid;
    grid-template-rows: 1fr auto;
    align-items: center;
    gap: var(--s3);
  }
  .body {
    display: grid;
    grid-template-columns: 1.15fr 0.85fr;
    gap: var(--s7);
    align-items: center;
  }
  ol {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--s3);
  }
  button {
    width: 100%;
    display: flex;
    gap: var(--s4);
    align-items: flex-start;
    padding: var(--s4) var(--s5);
    border: 1px solid var(--line);
    border-radius: 22px;
    background: var(--paper);
    color: var(--ink);
    font: inherit;
    text-align: start;
    cursor: pointer;
    transition:
      background 0.4s,
      box-shadow 0.4s,
      opacity 0.4s,
      scale 0.5s cubic-bezier(0.3, 1.4, 0.5, 1);
  }
  .pinned button:not(.active) {
    opacity: 0.55;
  }
  button.active {
    background: var(--white);
    box-shadow: var(--shadow-sheet);
    scale: 1.025;
  }
  .no {
    flex: none;
    display: grid;
    place-items: center;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    background: var(--stone);
    font-weight: var(--w-display);
    transition:
      background 0.3s,
      color 0.3s;
  }
  .active .no {
    background: var(--brand);
    color: var(--on-brand);
  }
  .past .no {
    background: var(--ink);
    color: var(--white);
  }
  .t {
    display: grid;
    gap: 4px;
  }
  .t b,
  .cap b {
    font-size: 19px;
    letter-spacing: -0.02em;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--s2);
  }
  .d {
    color: var(--grey);
    font-size: 15px;
  }
  .soon {
    background: var(--orange-tint);
    font-size: 12px;
    padding: 3px 10px;
  }
  .phone {
    justify-self: center;
    width: min(100%, 300px);
  }
  .pinned .phone {
    width: min(300px, calc((100svh - 190px) * 0.466));
  }
  .cap {
    display: none;
  }
  .rail {
    display: none;
    height: 4px;
    border-radius: 2px;
    background: var(--stone);
    overflow: hidden;
  }
  .pinned .rail {
    display: block;
  }
  .rail i {
    display: block;
    height: 100%;
    background: var(--brand);
    transform-origin: left;
    transform: scaleX(var(--p, 0));
  }
  :global([dir='rtl']) .rail i {
    transform-origin: right;
  }

  @media (max-width: 900px) {
    .story {
      padding: var(--s6) var(--s4) var(--s4);
      gap: var(--s5);
    }
    .body {
      grid-template-columns: 1fr;
      gap: var(--s4);
    }
    .phone {
      order: -1;
      width: min(64vw, 270px);
    }
    .photo {
      aspect-ratio: 16 / 10;
      border-radius: 20px;
    }
    .a {
      margin-inline-end: 1.2em;
    }
    .c {
      margin-inline-start: 0.6em;
    }
    /* Pinned on a phone: the handset, a row of step numbers, and the current step's text. */
    .pinned .body {
      justify-items: center;
      gap: var(--s3);
    }
    .pinned .phone {
      width: min(62vw, 260px, calc((100svh - 330px) * 0.466));
    }
    .pinned ol {
      grid-auto-flow: column;
      gap: var(--s3);
    }
    .pinned button {
      padding: 6px;
      border-radius: 50%;
      opacity: 1;
    }
    .pinned .t {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    .pinned .cap {
      display: grid;
      gap: 4px;
      min-height: 104px;
      align-content: start;
      text-align: center;
      justify-items: center;
      color: var(--grey);
      font-size: 14px;
      animation: cap-in 0.45s cubic-bezier(0.2, 0.7, 0.2, 1) both;
    }
    .pinned .cap b {
      color: var(--ink);
      font-size: 18px;
      justify-content: center;
    }
  }
  @keyframes cap-in {
    from {
      opacity: 0;
      translate: 0 12px;
    }
  }
</style>
