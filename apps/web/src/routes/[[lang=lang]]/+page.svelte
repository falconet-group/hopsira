<script lang="ts">
  import 'lenis/dist/lenis.css';
  import { onMount } from 'svelte';
  import { LOCALES } from '@hopsira/i18n';
  import appIcon from '../../../../../brand/logo/hopsira-app-icon.svg?raw';
  import DemoLauncher from '$lib/components/DemoLauncher.svelte';
  import LeadForm from '$lib/components/LeadForm.svelte';
  import Pricing from '$lib/components/Pricing.svelte';
  import SiteFooter from '$lib/components/SiteFooter.svelte';
  import SiteHeader from '$lib/components/SiteHeader.svelte';
  import Closing from '$lib/components/landing/Closing.svelte';
  import Platform from '$lib/components/landing/Platform.svelte';
  import Voices from '$lib/components/landing/Voices.svelte';
  import Bento from '$lib/components/landing/Bento.svelte';
  import Hero from '$lib/components/landing/Hero.svelte';
  import Intro from '$lib/components/landing/Intro.svelte';
  import PillWord from '$lib/components/landing/PillWord.svelte';
  import Story from '$lib/components/landing/Story.svelte';
  import Cursor from '$lib/components/landing/Cursor.svelte';
  import Ticker from '$lib/components/landing/Ticker.svelte';
  import { reveal } from '$lib/motion';
  import { scrub, startSmoothScroll } from '$lib/scroll';
  import { homeHref } from '$lib/i18n';

  let { data } = $props();
  const m = $derived(data.m);
  const locale = $derived(data.locale);
  // Absolute alternates need the public domain, which is not decided yet (D9).
  const site = import.meta.env.PUBLIC_SITE_ORIGIN?.replace(/\/$/, '') ?? '';
  const wa = import.meta.env.PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, '') ?? '';
  const waHref = $derived(wa ? `https://wa.me/${wa}?text=${encodeURIComponent(m.whatsapp.message)}` : '');

  // The gliding scroll belongs to this page only; it stops when the visitor leaves it.
  onMount(() => {
    let stop: (() => void) | undefined;
    let left = false;
    startSmoothScroll().then((s) => (left ? s() : (stop = s)));
    return () => {
      left = true;
      stop?.();
    };
  });
</script>

<svelte:head>
  <title>{m.meta.title}</title>
  <meta name="description" content={m.meta.description} />
  <meta property="og:title" content={m.meta.title} />
  <meta property="og:description" content={m.meta.description} />
  <meta property="og:type" content="website" />
  {#if site}
    <link rel="canonical" href="{site}{homeHref(locale)}" />
    {#each LOCALES as l (l)}
      <link rel="alternate" hreflang={l} href="{site}{homeHref(l)}" />
    {/each}
    <link rel="alternate" hreflang="x-default" href="{site}/" />
  {/if}
</svelte:head>

<Intro />
<Cursor />
<!-- The page is a light canvas set in a dark navy frame. The frame is fixed to the window, so
     all four corners stay curved while the page scrolls underneath. -->
<div class="rim" aria-hidden="true"><i class="progress"></i></div>
<div class="frame">
<SiteHeader {m} {locale} />

<main id="main">
  <Hero {m} {locale} />

  <!-- Everything after the hero rides on one sheet that slides up over it. -->
  <div class="sheet">
    <Ticker words={m.hero.proof.split(' · ')} />
    <section id="how" class="how card wrap rise" use:scrub>
      <h2 use:reveal>
        <span class="app-tile pop-in" style:--d="0.5s" aria-hidden="true">{@html appIcon}</span>
        <span class="draw">{m.how.titleLead}</span>
        <PillWord text={m.how.titlePill} />
      </h2>
      <ol class="steps">
        {#each m.how.steps as s, i (s.title)}
          <li class="lift" use:reveal={{ delay: i * 130 }}>
            <span class="step-no" aria-hidden="true">{i + 1}</span>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </li>
        {/each}
      </ol>
    </section>

    <Bento {m} {locale} />

    <Story {m} {locale} />

    <Platform {m} />

    <section id="demo" class="card wrap section demo rise" use:scrub>
      <h2 use:reveal><span class="draw">{m.demo.title}</span></h2>
      <p class="lead">{m.demo.lead}</p>
      <DemoLauncher {m} {locale} />
      <p class="honest">{m.demo.honest}</p>
    </section>

    <section class="wrap section plain why" use:scrub>
      <h2 use:reveal><span class="draw">{m.why.title}</span></h2>
      <div class="compare">
        <div class="col pager">
          <h3>{m.why.pagerTitle}</h3>
          <ul>{#each m.why.pager as x (x)}<li>{x}</li>{/each}</ul>
        </div>
        <div class="col hop">
          <h3>{m.why.hopsiraTitle}</h3>
          <ul>{#each m.why.hopsira as x (x)}<li>{x}</li>{/each}</ul>
        </div>
      </div>
    </section>

    <section id="pricing" class="card wrap section rise" use:scrub>
      <h2 use:reveal><span class="draw">{m.pricing.title}</span></h2>
      <p class="lead">{m.pricing.lead}</p>
      <Pricing {m} {locale} />
    </section>

    <section id="faq" class="wrap section plain">
      <h2 use:reveal><span class="draw">{m.faq.title}</span></h2>
      <div class="faq">
        {#each m.faq.items as f, i (f.q)}
          <details use:reveal={{ delay: i * 70 }}>
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        {/each}
      </div>
    </section>

    <Closing {m} />

    <Voices {m} />

    <section id="contact" class="card wrap section contact rise" use:scrub>
      <div>
        <h2 use:reveal><span class="draw">{m.form.title}</span></h2>
        <p class="lead">{m.form.lead}</p>
        {#if waHref}
          <a class="btn btn-secondary wa" href={waHref} rel="noopener" target="_blank">{m.whatsapp.cta}</a>
        {:else}
          <span class="btn btn-secondary wa" aria-disabled="true" data-testid="whatsapp-placeholder">{m.whatsapp.placeholder}</span>
        {/if}
      </div>
      <LeadForm {m} {locale} />
    </section>
  </div>
</main>

<SiteFooter {m} {locale} />
</div>

<style>
  :global(body:has(.frame)) {
    background: var(--ink);
  }
  .frame {
    --curve: clamp(22px, 3vw, 44px);
    margin: var(--frame);
    border-radius: var(--curve);
    background: var(--paper);
  }
  .rim {
    --curve: clamp(22px, 3vw, 44px);
    position: fixed;
    inset: var(--frame);
    z-index: 60;
    overflow: hidden;
    border-radius: var(--curve);
    /* A navy ring outside the curved window: it hides whatever scrolls into the corners. */
    box-shadow: 0 0 0 calc(var(--frame) + 60px) var(--ink);
    clip-path: inset(calc(-1 * var(--frame) - 1px));
    pointer-events: none;
  }
  /* Thin orange line along the top that fills as the page is scrolled. */
  .progress {
    position: absolute;
    inset: 0 0 auto;
    height: 3px;
    background: var(--orange);
    transform-origin: left;
    scale: 0 1;
  }
  :global([dir='rtl']) .progress {
    transform-origin: right;
  }
  @supports (animation-timeline: scroll()) {
    .progress {
      animation: progress linear both;
      animation-timeline: scroll(root);
    }
  }
  @keyframes progress {
    to {
      scale: 1 1;
    }
  }
  .frame :global(> header) {
    top: var(--frame);
  }
  main {
    display: grid;
    gap: var(--s5);
  }
  .sheet {
    position: relative;
    z-index: 1;
    display: grid;
    gap: var(--s5);
    padding-top: var(--s5);
    border-radius: 44px 44px 0 0;
    background: var(--paper);
    box-shadow: 0 -28px 60px rgb(20 20 60 / 0.08);
  }
  .section {
    display: grid;
    gap: var(--s4);
    padding: var(--s7) var(--s6);
  }
  .plain {
    padding-inline: 0;
  }
  h2 {
    font-size: clamp(30px, 4.4vw, 52px);
    font-weight: 600;
    letter-spacing: -0.04em;
    justify-self: start;
  }
  h3 {
    font-size: 20px;
  }
  .lead {
    font-size: 18px;
    max-width: 62ch;
    color: var(--grey);
  }
  .how {
    padding: var(--s8) var(--s6) var(--s6);
    display: grid;
    gap: var(--s8);
  }
  .how h2 {
    justify-self: center;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 0.28em;
    font-size: clamp(44px, 8vw, 112px);
    letter-spacing: -0.045em;
    position: relative;
  }
  /* The Hopsira app icon as a tilted tile beside the title, as in the reference design. */
  .app-tile {
    width: 0.62em;
    aspect-ratio: 1;
    margin-inline-end: -0.12em;
    margin-top: 0.3em;
    border-radius: 24%;
    overflow: hidden;
    rotate: -12deg;
    box-shadow: 0 0.12em 0.3em rgb(20 20 60 / 0.2);
  }
  .app-tile :global(svg) {
    display: block;
    width: 100%;
    height: 100%;
  }
  .steps {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--s4);
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  }
  .steps li {
    display: grid;
    gap: var(--s2);
    align-content: start;
    background: var(--paper);
    border: 1px solid var(--line);
    border-radius: 24px;
    padding: var(--s5);
  }
  .steps p {
    color: var(--grey);
  }
  .step-no {
    width: 40px;
    height: 40px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--orange);
    font-weight: var(--w-display);
  }
  /* Text-led sections sit in the middle of the wide page instead of hugging the left edge. */
  .demo,
  #faq {
    justify-items: center;
    text-align: center;
  }
  .demo > :global(*),
  #faq > :global(*) {
    width: min(100%, 980px);
  }
  .demo h2,
  #faq h2 {
    justify-self: center;
    width: auto;
  }
  .demo .lead {
    width: auto;
  }
  #faq .faq {
    text-align: start;
  }
  .demo :global(.launcher) {
    justify-items: center;
  }
  .demo :global(.launcher > .grid) {
    width: 100%;
    text-align: start;
  }
  .honest {
    font-size: 14px;
    color: var(--grey);
    max-width: 70ch;
  }
  .compare {
    display: grid;
    gap: var(--s4);
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  }
  .col {
    border-radius: var(--r-card);
    padding: var(--s6);
    display: grid;
    gap: var(--s3);
    align-content: start;
  }
  /* The two sides close in from left and right as the section arrives. */
  .pager {
    background: var(--white);
    box-shadow: var(--shadow-card);
    translate: calc((1 - var(--in, 1)) * -90px) 0;
    rotate: calc((1 - var(--in, 1)) * -3deg);
  }
  .hop {
    background: var(--ink);
    color: var(--white);
    translate: calc((1 - var(--in, 1)) * 90px) 0;
    rotate: calc((1 - var(--in, 1)) * 3deg);
  }
  .why {
    overflow-x: clip;
  }
  .col ul {
    margin: 0;
    padding-inline-start: 20px;
    display: grid;
    gap: var(--s2);
  }
  .faq {
    display: grid;
    gap: var(--s2);
    max-width: 820px;
  }
  details {
    background: var(--white);
    border-radius: 18px;
    box-shadow: var(--shadow-card);
    padding: 0 var(--s5);
  }
  summary {
    cursor: pointer;
    min-height: 56px;
    display: flex;
    align-items: center;
    font-weight: var(--w-headline);
  }
  details p {
    padding-bottom: var(--s4);
    color: var(--grey);
  }
  .contact {
    grid-template-columns: 1fr 1.6fr;
    align-items: start;
    gap: var(--s6);
  }
  .contact > div {
    display: grid;
    gap: var(--s4);
    justify-items: start;
  }
  @media (max-width: 900px) {
    .section,
    .how {
      padding: var(--s6) var(--s4);
    }
    .plain {
      padding-inline: 0;
    }
    .how {
      gap: var(--s6);
    }
    .contact {
      grid-template-columns: 1fr;
    }
  }
</style>
