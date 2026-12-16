<script lang="ts">
  // Questions and answers on their own page, linked from the header and the footer.
  import SiteFooter from '$lib/components/SiteFooter.svelte';
  import SiteHeader from '$lib/components/SiteHeader.svelte';
  import { homeHref } from '$lib/i18n';

  let { data } = $props();
  const m = $derived(data.m);
  const locale = $derived(data.locale);
</script>

<svelte:head>
  <title>{m.faq.title} · Hopsira</title>
  <meta name="description" content={m.meta.description} />
</svelte:head>

<SiteHeader {m} {locale} path="/faq" />

<main id="main" class="wrap">
  <h1>{m.faq.title}</h1>
  <div class="faq">
    {#each m.faq.items as f (f.q)}
      <details data-testid="faq-item">
        <summary>{f.q}</summary>
        <p>{f.a}</p>
      </details>
    {/each}
  </div>
  <a class="btn btn-secondary" href="{homeHref(locale)}#contact">{m.nav.cta}</a>
</main>

<SiteFooter {m} {locale} />

<style>
  main {
    max-width: 820px;
    padding-block: var(--s7);
    display: grid;
    gap: var(--s5);
    justify-items: center;
  }
  h1 {
    font-size: clamp(34px, 5vw, 60px);
    font-weight: 600;
    letter-spacing: -0.04em;
  }
  .faq {
    width: 100%;
    display: grid;
    gap: var(--s2);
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
</style>
