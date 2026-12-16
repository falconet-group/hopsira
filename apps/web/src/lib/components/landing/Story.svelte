<script lang="ts">
  // The example scenario: one order at the showcase venue, step by step. Tapping a step
  // changes the phone. It advances by itself while on screen, until the visitor picks a step.
  import { onMount } from 'svelte';
  import type { Locale, Messages } from '@hopsira/i18n';
  import { SHOWCASE_BRAND as brand, type ShowState } from '$lib/showcase';
  import { reveal } from '$lib/motion';
  import IPhone from '../showcase/IPhone.svelte';
  import VenueScreen from '../showcase/VenueScreen.svelte';
  import PillWord from './PillWord.svelte';

  let { m, locale }: { m: Messages; locale: Locale } = $props();
  const views: ShowState[] = ['enter', 'waiting', 'playing', 'ready'];
  const STEP_MS = 4800;
  const GAME_STEP = 2; // games are not built yet: this step carries the "soon" badge

  let step = $state(1);
  const view = $derived(views[step] ?? 'waiting');
  let auto = $state(false);
  let root: HTMLElement;

  function pick(i: number) {
    step = i;
    auto = false;
  }

  onMount(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    let stopped = false;
    const io = new IntersectionObserver(
      (entries) => {
        clearInterval(timer);
        if (stopped) return;
        auto = entries.some((e) => e.isIntersecting);
        if (auto) {
          timer = setInterval(() => {
            if (!auto) {
              stopped = true;
              clearInterval(timer);
            } else step = (step + 1) % views.length;
          }, STEP_MS);
        }
      },
      { threshold: 0.35 },
    );
    io.observe(root);
    return () => {
      io.disconnect();
      clearInterval(timer);
    };
  });
</script>

<section class="story card wrap" bind:this={root} use:reveal style:--brand={brand.color} style:--on-brand={brand.onColor}>
  <header>
    <p class="label eyebrow">{m.kfc.eyebrow}</p>
    <h2>
      <span class="a"><span class="draw">{m.kfc.before}</span></span>
      <span class="b"><PillWord text={brand.name} tone="brand" />{#if m.kfc.after}<span class="draw" style:--d="0.2s">&nbsp;{m.kfc.after}</span>{/if}</span>
      <span class="c"><span class="draw" style:--d="0.4s">{m.kfc.last}</span></span>
    </h2>
    <p class="lead">{m.kfc.lead}</p>
  </header>

  <div class="body">
    <ol>
      {#each m.kfc.steps as s, i (s.title)}
        <li>
          <button type="button" class:active={step === i} aria-pressed={step === i} onclick={() => pick(i)} data-testid="story-step-{i}">
            <span class="no" aria-hidden="true">{i + 1}</span>
            <span class="t">
              <b>{s.title}{#if i === GAME_STEP}<span class="pill soon">{m.soon.badge}</span>{/if}</b>
              <span class="d">{s.text}</span>
            </span>
            {#if step === i && auto}<i class="timer" style:--ms="{STEP_MS}ms"></i>{/if}
          </button>
        </li>
      {/each}
    </ol>

    <div class="phone" role="img" aria-label={m.kfc.alt} data-view={view} data-testid="story-phone">
      <div aria-hidden="true"><IPhone><VenueScreen {m} {locale} {view} live /></IPhone></div>
    </div>
  </div>
</section>

<style>
  .story {
    padding: var(--s7) var(--s6);
    display: grid;
    gap: var(--s7);
  }
  header {
    display: grid;
    gap: var(--s4);
    justify-items: center;
    text-align: center;
  }
  .eyebrow {
    color: var(--orange-dark);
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
    position: relative;
    overflow: hidden;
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
      background 0.3s,
      box-shadow 0.3s,
      transform 0.3s;
  }
  button.active {
    background: var(--white);
    box-shadow: var(--shadow-sheet);
    transform: scale(1.015);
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
    transition: background 0.3s;
  }
  .active .no {
    background: var(--orange);
  }
  .t {
    display: grid;
    gap: 4px;
  }
  .t b {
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
  .timer {
    position: absolute;
    inset-inline: 0;
    bottom: 0;
    height: 3px;
    background: var(--orange);
    transform-origin: left;
    animation: timer var(--ms) linear both;
  }
  :global([dir='rtl']) .timer {
    transform-origin: right;
  }
  @keyframes timer {
    from {
      transform: scaleX(0);
    }
  }
  .phone {
    justify-self: center;
    width: min(100%, 300px);
  }
  @media (max-width: 900px) {
    .story {
      padding: var(--s6) var(--s4);
      gap: var(--s6);
    }
    .body {
      grid-template-columns: 1fr;
      gap: var(--s5);
    }
    .phone {
      order: -1;
      width: min(64vw, 270px);
    }
    .a {
      margin-inline-end: 1.2em;
    }
    .c {
      margin-inline-start: 0.6em;
    }
  }
</style>
