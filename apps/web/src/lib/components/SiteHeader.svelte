<script lang="ts">
  import type { Locale, Messages } from '@hopsira/i18n';
  import { homeHref, prefix } from '$lib/i18n';
  import LangSwitcher from './LangSwitcher.svelte';
  import Logo from './Logo.svelte';

  let { m, locale, path = '' }: { m: Messages; locale: Locale; path?: string } = $props();
  const home = $derived(homeHref(locale));
</script>

<a class="skip" href="#main">{m.skip}</a>
<header>
  <div class="wrap bar">
    <a class="brand" href={home} aria-label="Hopsira"><Logo height={26} /></a>
    <nav aria-label="Hopsira">
      <a href="{home}#how">{m.nav.how}</a>
      <a href="{home}#demo">{m.nav.demo}</a>
      <a href="{home}#pricing">{m.nav.pricing}</a>
      <a href="{prefix(locale)}/faq">{m.nav.faq}</a>
    </nav>
    <div class="end">
      <LangSwitcher {locale} label={m.langLabel} hrefFor={(l) => `${prefix(l)}${path}` || '/'} />
      <a class="btn btn-secondary cta" href="{home}#contact">{m.nav.cta}</a>
    </div>
  </div>
</header>

<style>
  .skip {
    position: absolute;
    inset-inline-start: var(--s4);
    top: -100px;
    z-index: 50;
    background: var(--ink);
    color: var(--white);
    padding: var(--s3) var(--s4);
    border-radius: 10px;
  }
  .skip:focus {
    top: var(--s3);
  }
  header {
    position: sticky;
    top: 0;
    z-index: 10;
    background: rgb(245 245 249 / 0.9);
    backdrop-filter: blur(8px);
  }
  .bar {
    display: flex;
    align-items: center;
    gap: var(--s5);
    min-height: 64px;
  }
  .brand {
    display: inline-flex;
    padding: 6px 0;
  }
  nav {
    display: flex;
    gap: var(--s2);
    margin-inline: auto;
  }
  nav a {
    padding: 8px 16px;
    border-radius: var(--r-pill);
    background: var(--white);
    box-shadow: 0 0 0 1px var(--line);
    color: var(--ink);
    text-decoration: none;
    font-weight: var(--w-label);
    font-size: 14px;
    transition:
      background 0.2s,
      color 0.2s;
  }
  nav a:hover {
    background: var(--ink);
    color: var(--white);
  }
  .end {
    display: flex;
    align-items: center;
    gap: var(--s2);
  }
  .cta {
    min-height: 44px;
    padding-inline: var(--s4);
    font-size: 15px;
  }
  @media (max-width: 860px) {
    nav {
      display: none;
    }
    .end {
      margin-inline-start: auto;
    }
  }
  @media (max-width: 400px) {
    .cta {
      display: none;
    }
  }
</style>
