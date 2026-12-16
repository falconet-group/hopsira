<script lang="ts">
  import { LOCALES } from '@hopsira/i18n';
  import DemoLauncher from '$lib/components/DemoLauncher.svelte';
  import LeadForm from '$lib/components/LeadForm.svelte';
  import Pricing from '$lib/components/Pricing.svelte';
  import SiteFooter from '$lib/components/SiteFooter.svelte';
  import SiteHeader from '$lib/components/SiteHeader.svelte';
  import TrackingCard from '$lib/components/TrackingCard.svelte';
  import { fmt } from '@hopsira/i18n';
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
  <section class="hero wrap">
    <div class="copy">
      <p class="label eyebrow">{m.hero.eyebrow}</p>
      <h1>{m.hero.title}</h1>
      <p class="sub">{m.hero.sub}</p>
      <div class="ctas">
        <a class="btn btn-primary" href="#demo">{m.hero.ctaDemo}</a>
        <a class="btn btn-secondary" href="#contact">{m.hero.ctaRequest}</a>
      </div>
      <p class="proof">{m.hero.proof}</p>
      <p class="status">{m.hero.status}</p>
    </div>
    <div class="phone" aria-hidden="true">
      <div class="screen">
        <TrackingCard {m} number={57} status="preparing" fraction={0.62} etaText={fmt(m.guest.eta, { time: '09:41' })} />
        <p class="with">{m.guest.with}</p>
      </div>
    </div>
  </section>

  <section id="how" class="wrap section">
    <h2>{m.how.title}</h2>
    <ol class="steps">
      {#each m.how.steps as s, i (s.title)}
        <li>
          <span class="step-no" aria-hidden="true">{i + 1}</span>
          <h3>{s.title}</h3>
          <p>{s.text}</p>
        </li>
      {/each}
    </ol>
  </section>

  <section id="demo" class="wrap section demo">
    <h2>{m.demo.title}</h2>
    <p class="lead">{m.demo.lead}</p>
    <DemoLauncher {m} {locale} />
    <p class="honest">{m.demo.honest}</p>
  </section>

  <section class="wrap section">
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

  <section class="wrap section">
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

  <section id="pricing" class="wrap section">
    <h2>{m.pricing.title}</h2>
    <p class="lead">{m.pricing.lead}</p>
    <Pricing {m} {locale} />
  </section>

  <section id="faq" class="wrap section">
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

  <section id="contact" class="wrap section contact">
    <div>
      <h2>{m.form.title}</h2>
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
  .hero {
    display: grid;
    gap: var(--s7);
    grid-template-columns: 1.2fr 1fr;
    align-items: center;
    padding-block: var(--s7) var(--s6);
  }
  .copy {
    display: grid;
    gap: var(--s4);
    justify-items: start;
  }
  .eyebrow {
    color: var(--orange-dark);
  }
  h1 {
    font-size: clamp(38px, 6vw, 64px);
    font-weight: var(--w-display);
    letter-spacing: var(--track-display);
    line-height: 1.05;
  }
  .sub {
    font-size: 19px;
    max-width: 56ch;
  }
  .ctas {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s3);
  }
  .ctas .btn {
    min-height: 56px;
    font-size: 17px;
  }
  .proof {
    font-weight: var(--w-headline);
  }
  .status {
    font-size: 14px;
    color: var(--grey);
  }
  .phone {
    justify-self: center;
    width: min(340px, 100%);
    padding: 14px;
    border-radius: 44px;
    background: var(--ink);
  }
  .screen {
    border-radius: 32px;
    background: var(--paper);
    padding: var(--s5) var(--s3) var(--s4);
    display: grid;
    gap: var(--s3);
  }
  .with {
    text-align: center;
    font-size: 13px;
    color: var(--grey);
  }
  .section {
    padding-block: var(--s7);
    display: grid;
    gap: var(--s4);
  }
  h2 {
    font-size: clamp(28px, 4vw, 40px);
    font-weight: var(--w-display);
    letter-spacing: var(--track-display);
  }
  .lead {
    font-size: 18px;
    max-width: 62ch;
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
    background: var(--white);
    border-radius: var(--r-tile);
    padding: var(--s5);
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
  h3 {
    font-size: 20px;
  }
  .demo {
    background: var(--stone);
    border-radius: 28px;
    padding: var(--s6) var(--s5);
    margin-block: var(--s5);
  }
  .honest {
    font-size: 14px;
    color: #4f4f4b;
    max-width: 70ch;
  }
  .compare {
    display: grid;
    gap: var(--s4);
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  }
  .col {
    border-radius: var(--r-tile);
    padding: var(--s5);
    display: grid;
    gap: var(--s3);
    align-content: start;
  }
  .pager {
    background: var(--white);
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
    border-radius: var(--r-tile);
    padding: var(--s5);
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
    border-radius: 16px;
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
  @media (max-width: 860px) {
    .hero,
    .contact {
      grid-template-columns: 1fr;
    }
    .hero {
      padding-top: var(--s6);
    }
  }
</style>
