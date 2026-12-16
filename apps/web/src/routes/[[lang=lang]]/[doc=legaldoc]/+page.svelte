<script lang="ts">
  import SiteFooter from '$lib/components/SiteFooter.svelte';
  import SiteHeader from '$lib/components/SiteHeader.svelte';
  import { homeHref } from '$lib/i18n';
  import { LEGAL } from '$lib/legal/docs';

  let { data } = $props();
  const m = $derived(data.m);
  const locale = $derived(data.locale);
  // Turkish is authoritative; every other language reads the English draft for now.
  const textLang = $derived(locale === 'tr' ? 'tr' : 'en');
  const doc = $derived(LEGAL[data.doc][textLang]);
</script>

<svelte:head>
  <title>{doc.title} · Hopsira</title>
  <meta name="description" content={m.legal.draftBanner} />
  <!-- Drafts stay out of search engines until a lawyer approves them. -->
  <meta name="robots" content="noindex" />
</svelte:head>

<SiteHeader {m} {locale} path="/{data.doc}" />

<main id="main" class="wrap legal">
  <p class="draft" role="note" data-testid="legal-draft">{m.legal.draftBanner}</p>
  {#if locale !== 'tr' && locale !== 'en'}<p class="only">{m.legal.onlyTrEn}</p>{/if}
  <article lang={textLang} dir="ltr">
    <h1>{doc.title}</h1>
    {#each doc.sections as s (s.h)}
      <h2>{s.h}</h2>
      {#each s.p as p (p)}<p>{p}</p>{/each}
    {/each}
  </article>
  <a href={homeHref(locale)}>{m.legal.backHome}</a>
</main>

<SiteFooter {m} {locale} />

<style>
  .legal {
    max-width: 760px;
    padding-block: var(--s6);
    display: grid;
    gap: var(--s4);
  }
  .draft {
    background: var(--orange-tint);
    border-inline-start: 6px solid var(--orange-dark);
    padding: var(--s4);
    border-radius: 12px;
    font-weight: var(--w-headline);
  }
  .only {
    color: var(--grey);
  }
  article {
    display: grid;
    gap: var(--s3);
  }
  h1 {
    font-size: 32px;
    font-weight: var(--w-display);
  }
  h2 {
    font-size: 20px;
    margin-top: var(--s4);
  }
</style>
