<script lang="ts">
  import type { CashierStore } from './panel.svelte';
  import { t } from './i18n.svelte';

  let { store }: { store: CashierStore } = $props();
  let pin = $state('');
  let busy = $state(false);

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (pin.length !== 6 || busy) return;
    busy = true;
    await store.login(pin);
    busy = false;
    pin = '';
  }
</script>

<form class="card" onsubmit={submit} novalidate data-testid="kasa-login">
  <p class="label">{t.login.lead}</p>
  <h1>{store.name}</h1>
  <label for="kasa-pin">{t.login.pin}</label>
  <!-- svelte-ignore a11y_autofocus -->
  <input
    id="kasa-pin"
    class="pin"
    type="password"
    inputmode="numeric"
    autocomplete="off"
    maxlength="6"
    autofocus
    value={pin}
    oninput={(e) => (pin = e.currentTarget.value = e.currentTarget.value.replace(/\D/g, '').slice(0, 6))}
    data-testid="kasa-pin"
  />
  {#if store.loginError}<p class="error" role="alert" data-testid="kasa-login-error">{store.loginError}</p>{/if}
  <button class="btn btn-primary" disabled={pin.length !== 6 || busy} data-testid="kasa-login-submit">{t.login.submit}</button>
  <p class="help">{t.login.help}</p>
</form>

<style>
  .card {
    width: min(380px, 100%);
    display: grid;
    gap: var(--s3);
    background: var(--white);
    border-radius: var(--r-card);
    box-shadow: var(--shadow-card);
    padding: var(--s6);
    text-align: start;
  }
  h1 {
    font-size: 28px;
    font-weight: var(--w-display);
    margin-bottom: var(--s3);
  }
  .label {
    color: var(--orange-dark);
  }
  label {
    font-weight: var(--w-label);
  }
  .pin {
    font: inherit;
    font-size: 32px;
    font-weight: var(--w-display);
    letter-spacing: 0.3em;
    text-align: center;
    padding: var(--s3);
    border-radius: var(--r-input);
    border: 2px solid var(--stone);
    background: var(--paper);
    color: var(--ink);
    width: 100%;
  }
  .pin:focus-visible {
    border-color: var(--orange);
    box-shadow: none;
  }
  .btn {
    min-height: 56px;
    font-size: 18px;
  }
  .error {
    color: var(--danger);
    font-weight: var(--w-label);
  }
  .help {
    color: var(--grey);
    font-size: 14px;
  }
</style>
