<script lang="ts">
  import { LANGUAGE_NAMES, LOCALES, type Locale } from '@hopsira/i18n';

  let {
    locale,
    label,
    hrefFor,
    onpick,
  }: {
    locale: Locale;
    label: string;
    hrefFor: (l: Locale) => string;
    onpick?: (l: Locale) => void;
  } = $props();

  let open = $state(false);
</script>

<details class="lang" bind:open>
  <summary>
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2" />
      <path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" fill="none" stroke="currentColor" stroke-width="2" />
    </svg>
    <span class="visually-hidden">{label}:</span>
    <span lang="en">{locale.toUpperCase()}</span>
  </summary>
  <ul>
    {#each LOCALES as l (l)}
      <li>
        <a
          href={hrefFor(l)}
          hreflang={l}
          lang={l}
          aria-current={l === locale ? 'true' : undefined}
          onclick={(e) => {
            try {
              localStorage.setItem('hopsira.lang', l);
            } catch {
              /* storage blocked */
            }
            // The site header stays mounted across languages, so the menu must close itself.
            open = false;
            if (onpick) {
              e.preventDefault();
              onpick(l);
            }
          }}>{LANGUAGE_NAMES[l]}</a
        >
      </li>
    {/each}
  </ul>
</details>

<style>
  .lang {
    position: relative;
  }
  summary {
    list-style: none;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    min-width: 44px;
    padding: 0 10px;
    border-radius: var(--r-pill);
    cursor: pointer;
    font-weight: var(--w-label);
    font-size: 14px;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary:hover {
    background: var(--stone);
  }
  ul {
    position: absolute;
    inset-inline-end: 0;
    top: calc(100% + 6px);
    z-index: 20;
    margin: 0;
    padding: var(--s2);
    list-style: none;
    background: var(--white);
    border-radius: 14px;
    box-shadow: var(--shadow-sheet);
    min-width: 160px;
  }
  a {
    display: block;
    padding: 10px 12px;
    border-radius: 10px;
    color: var(--ink);
    text-decoration: none;
    font-weight: var(--w-label);
  }
  a:hover {
    background: var(--paper);
  }
  a[aria-current='true'] {
    background: var(--orange-tint);
  }
</style>
