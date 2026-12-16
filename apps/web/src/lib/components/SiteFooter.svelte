<script lang="ts">
  import type { Locale, Messages } from '@hopsira/i18n';
  import { docHref, homeHref } from '$lib/i18n';
  import { reveal } from '$lib/motion';
  import Logo from './Logo.svelte';

  let { m, locale }: { m: Messages; locale: Locale } = $props();
  // Hopsira's Instagram page (address given by the founders, 16 Dec 2026). PUBLIC_INSTAGRAM_URL
  // can override it. If the address is not a plain Instagram profile link, the icon is shown
  // dimmed and is not a link.
  const raw = import.meta.env.PUBLIC_INSTAGRAM_URL || 'https://www.instagram.com/hopsira.tr/';
  const insta = /^https:\/\/(www\.)?instagram\.com\/[\w.]+\/?$/.test(raw) ? raw : '';
</script>

<footer>
  <div class="wrap big" use:reveal><div class="draw"><Logo fluid /></div></div>
  <div class="wrap grid">
    <div>
      <Logo height={24} />
      <p class="tag">Hop! Sıran geldi.</p>
      {#snippet glyph()}
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.2" /><circle cx="12" cy="12" r="4.2" /><circle class="dot" cx="17.3" cy="6.7" r="1.1" /></svg>
      {/snippet}
      {#if insta}
        <a class="social" href={insta} rel="noopener" target="_blank" aria-label="Instagram" data-testid="instagram-link">{@render glyph()}</a>
      {:else}
        <span class="social off" role="img" aria-label="Instagram" data-testid="instagram-placeholder">{@render glyph()}</span>
      {/if}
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
      <p class="powered">Powered by <b>TheFalconetGroup</b></p>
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
  .social {
    display: inline-grid;
    place-items: center;
    width: 44px;
    height: 44px;
    margin-top: var(--s3);
    padding: 0;
    border-radius: 14px;
    transition:
      translate 0.25s ease,
      background 0.2s,
      color 0.2s;
  }
  .social:hover {
    background: var(--ink);
    color: var(--white);
    translate: 0 -3px;
  }
  .social.off {
    opacity: 0.35;
  }
  .social.off:hover {
    background: none;
    color: inherit;
    translate: none;
  }
  .social svg {
    width: 26px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
  }
  .social .dot {
    fill: currentColor;
    stroke: none;
  }
  .powered {
    color: var(--ink);
  }
  .small {
    display: grid;
    gap: var(--s2);
    font-size: 14px;
    color: var(--grey);
  }
</style>
