<script lang="ts">
  // Language (TR / EN) and look (light / dark) of the panel, kept per device.
  import { LANGS, THEMES, language, t, theme } from './i18n.svelte';
</script>

<div class="prefs">
  <div class="seg" role="group" aria-label={t.language}>
    {#each LANGS as l (l)}
      <button type="button" aria-pressed={language.current === l} lang={l} onclick={() => language.set(l)} data-testid="kasa-lang-{l}">{l.toUpperCase()}</button>
    {/each}
  </div>
  <div class="seg" role="group" aria-label={t.theme.label}>
    {#each THEMES as th (th)}
      <button type="button" aria-pressed={theme.current === th} onclick={() => theme.set(th)} data-testid="kasa-theme-{th}">{t.theme[th]}</button>
    {/each}
  </div>
</div>

<style>
  .prefs {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s2);
  }
  .seg {
    display: inline-flex;
    border: 2px solid var(--stone);
    border-radius: var(--r-pill);
    padding: 2px;
    background: var(--white);
  }
  button {
    font: inherit;
    font-size: 14px;
    font-weight: var(--w-label);
    min-height: 36px;
    min-width: 44px;
    padding: 0 var(--s3);
    border: 0;
    border-radius: var(--r-pill);
    background: transparent;
    color: var(--grey);
    cursor: pointer;
  }
  button[aria-pressed='true'] {
    background: var(--ink);
    color: var(--white);
  }
</style>
