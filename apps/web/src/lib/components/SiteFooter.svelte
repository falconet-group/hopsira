<script lang="ts">
  import type { Locale, Messages } from '@hopsira/i18n';
  import { docHref, homeHref } from '$lib/i18n';
  import { reveal } from '$lib/motion';
  import Logo from './Logo.svelte';

  let { m, locale }: { m: Messages; locale: Locale } = $props();
</script>

<footer>
  <div class="wrap big" use:reveal><div class="draw"><Logo fluid /></div></div>
  <div class="wrap grid">
    <div>
      <Logo height={24} />
      <p class="tag">Hop! Sıran geldi.</p>
    </div>
    <ul>
      <li><a href="{homeHref(locale)}#how">{m.nav.how}</a></li>
      <li><a href="{homeHref(locale)}#platform">{m.platform.eyebrow}</a></li>
      <li><a href="{homeHref(locale)}#demo">{m.nav.demo}</a></li>
      <li><a href="{homeHref(locale)}#pricing">{m.nav.pricing}</a></li>
      <li><a href="{homeHref(locale)}#contact">{m.nav.cta}</a></li>
    </ul>
    <ul>
      <li><a href={docHref(locale, 'kvkk')}>{m.footer.kvkk}</a></li>
      <li><a href={docHref(locale, 'privacy')}>{m.footer.privacy}</a></li>
      <li><a href={docHref(locale, 'cookies')}>{m.footer.cookies}</a></li>
      <li><a href={docHref(locale, 'terms')}>{m.footer.terms}</a></li>
    </ul>
    <div class="small">
      <p>{m.footer.draft}</p>
      <p>{m.footer.company}</p>
      <p>© 2026 Hopsira</p>
    </div>
  </div>
</footer>

<style>
  footer {
    margin-top: var(--s7);
    padding: var(--s7) 0;
    display: grid;
    gap: var(--s7);
  }
  .big {
    max-width: 780px;
    margin-inline: auto;
    padding-inline: var(--s4);
  }
  .big .draw {
    display: block;
    animation-duration: 1.3s;
  }
  .big .draw::after {
    animation-duration: 1.3s;
    height: 4px;
  }
  .grid {
    display: grid;
    gap: var(--s5);
    grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  }
  .tag {
    margin-top: var(--s2);
    color: var(--grey);
    font-weight: var(--w-label);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--s2);
    align-content: start;
  }
  a {
    color: var(--ink);
    font-weight: var(--w-label);
    display: inline-block;
    padding: 4px 0;
    text-decoration: none;
    transition: translate 0.25s ease, color 0.2s;
  }
  a:hover {
    color: var(--orange-dark);
    translate: 4px 0;
  }
  :global([dir='rtl']) a:hover {
    translate: -4px 0;
  }
  .small {
    display: grid;
    gap: var(--s2);
    font-size: 14px;
    color: var(--grey);
  }
</style>
