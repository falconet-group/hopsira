<script lang="ts">
  // Language (TR / EN / AR) and look (light / dark) of the panel, kept per device.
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
      <!-- A sun for light, a moon for dark; the word stays as the label for screen readers and the tooltip. -->
      <button type="button" class="icon" aria-pressed={theme.current === th} aria-label={t.theme[th]} title={t.theme[th]} onclick={() => theme.set(th)} data-testid="kasa-theme-{th}">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          {#if th === 'light'}
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          {:else}
            <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z" />
          {/if}
        </svg>
      </button>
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
  .icon {
    display: inline-grid;
    place-items: center;
    padding: 0;
  }
  button[aria-pressed='true'] {
    background: var(--ink);
    color: var(--white);
  }
</style>
