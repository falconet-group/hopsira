<script lang="ts">
  import { page } from '$app/state';
  import { onDestroy, onMount } from 'svelte';
  import CashierLogin from '$lib/cashier/CashierLogin.svelte';
  import CashierPanel from '$lib/cashier/CashierPanel.svelte';
  import { CashierStore } from '$lib/cashier/panel.svelte';
  import { t } from '$lib/cashier/tr';
  import Logo from '$lib/components/Logo.svelte';

  const store = new CashierStore(page.params.slug ?? '');
  onMount(() => {
    document.documentElement.lang = 'tr';
    document.documentElement.dir = 'ltr';
    void store.start();
  });
  onDestroy(() => store.close());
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
  .gate {
    min-height: 100dvh;
    display: grid;
    place-content: center;
    justify-items: center;
    gap: var(--s5);
    padding: var(--s5);
    text-align: center;
  }
</style>
