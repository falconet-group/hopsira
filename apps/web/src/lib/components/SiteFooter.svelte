<script lang="ts">
  import type { Locale, Messages } from '@hopsira/i18n';
  import { docHref } from '$lib/i18n';
  import Logo from './Logo.svelte';

  let { m, locale }: { m: Messages; locale: Locale } = $props();
</script>

<footer>
  <div class="wrap grid">
    <div>
      <Logo height={24} />
      <p class="tag">Hop! Sıran geldi.</p>
    </div>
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
    margin-top: var(--s8);
    padding: var(--s7) 0;
    border-top: 1px solid var(--stone);
  }
  .grid {
    display: grid;
    gap: var(--s5);
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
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
  }
  a {
    color: var(--ink);
    font-weight: var(--w-label);
    display: inline-block;
    padding: 4px 0;
  }
  .small {
    display: grid;
    gap: var(--s2);
    font-size: 14px;
    color: var(--grey);
  }
</style>
