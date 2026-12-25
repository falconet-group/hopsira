<script lang="ts">
  import { page } from '$app/state';
  import { onDestroy, onMount } from 'svelte';
  import CashierLogin from '$lib/cashier/CashierLogin.svelte';
  import CashierPanel from '$lib/cashier/CashierPanel.svelte';
  import { CashierStore } from '$lib/cashier/panel.svelte';
  import { dirOf, language, t, theme } from '$lib/cashier/i18n.svelte';
  import PanelPrefs from '$lib/cashier/PanelPrefs.svelte';
  import Logo from '$lib/components/Logo.svelte';

  const store = new CashierStore(page.params.slug ?? '');
  onMount(() => {
    void store.start();
  });
  $effect(() => {
    document.documentElement.lang = language.current;
    document.documentElement.dir = dirOf(language.current);
    document.documentElement.dataset.kasaTheme = theme.current;
  });
  onDestroy(() => {
    store.close();
    // The look belongs to the panel only: the guest pages and the site stay as they are.
    if (typeof document !== 'undefined') {
      delete document.documentElement.dataset.kasaTheme;
      document.documentElement.dir = 'ltr';
    }
  });
</script>

<svelte:head>
  <title>{store.name ? `${store.name} · ` : ''}{t.title} · Hopsira</title>
  <meta name="robots" content="noindex" />
</svelte:head>

{#if store.phase === 'panel'}
  <CashierPanel {store} />
{:else}
  <main class="gate" id="main">
    <Logo height={30} />
    <PanelPrefs />
    {#if store.phase === 'login'}
      <CashierLogin {store} />
    {:else if store.phase === 'missing'}
      <p role="alert" data-testid="kasa-missing">{t.missing}</p>
    {:else}
      <p>{t.loading}</p>
    {/if}
  </main>
{/if}

<style>
  /* The panel's two looks. Light is the brand as it is; dark turns the same tokens around, for
     a counter in a dim room. Set on <html> only while a /kasa page is open. */
  :global(:root) {
    --k-solid: var(--ink);
    --k-on-solid: #ffffff;
  }
  :global(:root[data-kasa-theme='dark']) {
    color-scheme: dark;
    --ink: #f3f3fa;
    --white: #1c1c46;
    --paper: #0d0d26;
    --stone: #2c2c5c;
    --grey: #adaeca;
    --line: rgb(255 255 255 / 0.14);
    --orange-dark: #ff8b5e;
    --orange-tint: #4d2412;
    --success: #5fd39a;
    --warning: #f0b24a;
    --danger: #ff8f85;
    --shadow-card: 0 0 0 1px rgb(255 255 255 / 0.06);
    --shadow-sheet: 0 8px 32px rgb(0 0 0 / 0.5);
    --focus: 0 0 0 2px #0d0d26, 0 0 0 4px #ff8b5e;
    --k-solid: #27275f;
    --k-on-solid: #ffffff;
  }
  /* Text on Hop Orange stays dark ink in both looks. */
  :global(:root[data-kasa-theme='dark'] .btn-primary) {
    color: #14143c;
  }
  :global(:root[data-kasa-theme='dark'] .btn-secondary:hover) {
    background: #2c2c5c;
  }
  :global(:root[data-kasa-theme='dark'] .logo svg [fill='#111111']) {
    fill: #ffffff;
  }
  :global(:root[data-kasa-theme='dark'] .logo svg [stroke='#111111']) {
    stroke: #ffffff;
  }
  /* Arabic letters join up: no letter-spacing (the PIN field keeps its own). */
  :global(:root[data-kasa-theme][lang='ar'] *:not(input)) {
    letter-spacing: 0;
  }
  .gate {
    min-height: 100vh;
    min-height: 100dvh;
    display: grid;
    place-content: center;
    justify-items: center;
    gap: var(--s5);
    padding: var(--s5);
    text-align: center;
  }
</style>
