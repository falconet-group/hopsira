<script lang="ts">
  import { LOCALES } from '@hopsira/i18n';
  import DemoLauncher from '$lib/components/DemoLauncher.svelte';
  import LeadForm from '$lib/components/LeadForm.svelte';
  import Pricing from '$lib/components/Pricing.svelte';
  import SiteFooter from '$lib/components/SiteFooter.svelte';
  import SiteHeader from '$lib/components/SiteHeader.svelte';
  import Bento from '$lib/components/landing/Bento.svelte';
  import Hero from '$lib/components/landing/Hero.svelte';
  import PillWord from '$lib/components/landing/PillWord.svelte';
  import Story from '$lib/components/landing/Story.svelte';
  import { reveal } from '$lib/motion';
  import { homeHref } from '$lib/i18n';

  let { data } = $props();
  const m = $derived(data.m);
  const locale = $derived(data.locale);
  // Absolute alternates need the public domain, which is not decided yet (D9).
  const site = import.meta.env.PUBLIC_SITE_ORIGIN?.replace(/\/$/, '') ?? '';
  const wa = import.meta.env.PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, '') ?? '';
  const waHref = $derived(wa ? `https://wa.me/${wa}?text=${encodeURIComponent(m.whatsapp.message)}` : '');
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

<SiteHeader {m} {locale} />

<main id="main">
  <Hero {m} {locale} />

  <section id="how" class="how card wrap" use:reveal>
    <h2>
      <span class="draw">{m.how.titleLead}</span>
      <PillWord text={m.how.titlePill} />
    </h2>
    <ol class="steps">
      {#each m.how.steps as s, i (s.title)}
        <li use:reveal={{ delay: i * 90 }}>
          <span class="step-no" aria-hidden="true">{i + 1}</span>
          <h3>{s.title}</h3>
          <p>{s.text}</p>
        </li>
      {/each}
    </ol>
  </section>

  <Bento {m} {locale} />

  <Story {m} {locale} />

  <section id="demo" class="card wrap section demo" use:reveal>
    <h2 class="draw">{m.demo.title}</h2>
    <p class="lead">{m.demo.lead}</p>
    <DemoLauncher {m} {locale} />
    <p class="honest">{m.demo.honest}</p>
  </section>

  <section class="wrap section plain" use:reveal>
    <h2>{m.why.title}</h2>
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

  <section class="wrap section plain" use:reveal>
    <h2>{m.soon.title}</h2>
    <p class="lead">{m.soon.lead}</p>
    <div class="soon">
      {#each m.soon.items as s (s.title)}
        <article>
          <span class="pill soon-badge">{m.soon.badge}</span>
          <h3>{s.title}</h3>
          <p>{s.text}</p>
        </article>
      {/each}
    </div>
  </section>

  <section id="pricing" class="card wrap section" use:reveal>
    <h2 class="draw">{m.pricing.title}</h2>
    <p class="lead">{m.pricing.lead}</p>
    <Pricing {m} {locale} />
  </section>

  <section id="faq" class="wrap section plain" use:reveal>
    <h2>{m.faq.title}</h2>
    <div class="faq">
      {#each m.faq.items as f (f.q)}
        <details>
          <summary>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      {/each}
    </div>
  </section>

  <section id="contact" class="card wrap section contact" use:reveal>
    <div>
      <h2 class="draw">{m.form.title}</h2>
      <p class="lead">{m.form.lead}</p>
      {#if waHref}
        <a class="btn btn-secondary wa" href={waHref} rel="noopener" target="_blank">{m.whatsapp.cta}</a>
      {:else}
        <span class="btn btn-secondary wa" aria-disabled="true" data-testid="whatsapp-placeholder">{m.whatsapp.placeholder}</span>
      {/if}
    </div>
    <LeadForm {m} {locale} />
  </section>
</main>

<SiteFooter {m} {locale} />

<style>
  main {
    display: grid;
    gap: var(--s5);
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
  .pager {
    background: var(--white);
    box-shadow: var(--shadow-card);
  }
  .hop {
    background: var(--ink);
    color: var(--white);
  }
  .col ul {
    margin: 0;
    padding-inline-start: 20px;
    display: grid;
    gap: var(--s2);
  }
  .soon {
    display: grid;
    gap: var(--s4);
    grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  }
  .soon article {
    display: grid;
    gap: var(--s2);
    align-content: start;
    justify-items: start;
    background: var(--white);
    border-radius: 24px;
    box-shadow: var(--shadow-card);
    padding: var(--s5);
  }
  .soon article p {
    color: var(--grey);
  }
  .soon-badge {
    background: var(--orange-tint);
    font-size: 13px;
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
