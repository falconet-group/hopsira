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
      <a href="{home}#faq">{m.nav.faq}</a>
    </nav>
    <div class="end">
      <LangSwitcher {locale} label={m.langLabel} hrefFor={(l) => `${prefix(l)}${path}` || '/'} />
      <a class="btn btn-primary cta" href="{home}#contact">{m.nav.cta}</a>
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
    background: rgb(247 246 242 / 0.94);
    backdrop-filter: blur(8px);
    border-bottom: 1px solid var(--stone);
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
    gap: var(--s5);
    margin-inline-start: auto;
  }
  nav a {
    color: var(--ink);
    text-decoration: none;
    font-weight: var(--w-label);
    font-size: 15px;
  }
  nav a:hover {
    text-decoration: underline;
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
