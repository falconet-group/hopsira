<script lang="ts">
  import { page } from '$app/state';
  import { untrack } from 'svelte';
  import { dirOf, loadMessages, type Locale } from '@hopsira/i18n';
  import LangSwitcher from '$lib/components/LangSwitcher.svelte';
  import Logo from '$lib/components/Logo.svelte';
  import CounterPanel from '$lib/components/CounterPanel.svelte';
  import { homeHref } from '$lib/i18n';

  let { data } = $props();
  let locale = $state<Locale>(untrack(() => data.locale));
  let m = $state(untrack(() => data.m));
  const pick = async (l: Locale) => {
    m = await loadMessages(l);
    locale = l;
  };
  $effect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dirOf(locale);
    document.title = `${m.counter.title} · Hopsira`;
  });
</script>

<svelte:head>
  <meta name="description" content={m.counter.lead} />
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="page">
  <header>
    <a href={homeHref(locale)} aria-label="Hopsira"><Logo height={22} /></a>
    <LangSwitcher {locale} label={m.langLabel} hrefFor={(l) => `?lang=${l}`} onpick={pick} />
  </header>
  <main id="main">
    <h1>{m.counter.title}</h1>
    <p class="lead">{m.counter.lead}</p>
    <CounterPanel {m} {locale} token={page.params.token ?? ''} />
  </main>
</div>

<style>
  .page {
    width: min(560px, 100%);
    margin-inline: auto;
    padding: var(--s4);
    display: grid;
    gap: var(--s5);
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  main {
    display: grid;
    gap: var(--s4);
  }
  h1 {
    font-size: 28px;
    font-weight: var(--w-display);
  }
  .lead {
    color: var(--grey);
  }
</style>
