<script lang="ts">
  // "Yeni sipariş": the number from the till receipt (or the next free one), an optional note
  // and the ready time, which starts at the cafe's default.
  import { publicOrigin, qrSvg } from '$lib/public-origin';
  import type { CashierStore } from './panel.svelte';
  import { fill, t } from './tr';

  let { store }: { store: CashierStore } = $props();
  let number = $state('');
  let note = $state('');
  let minutes = $state('');
  let freshQr = $state('');
  let numberInput: HTMLInputElement | undefined = $state();

  const defaultMinutes = $derived(store.state?.defaultPrepMinutes ?? 5);
  const digits = (e: Event & { currentTarget: HTMLInputElement }, max: number) =>
    (e.currentTarget.value = e.currentTarget.value.replace(/\D/g, '').slice(0, max));

  $effect(() => {
    const f = store.fresh;
    freshQr = '';
    if (!f) return;
    void publicOrigin()
      .then((o) => qrSvg(`${o.origin}${f.guestPath}`))
      .then((svg) => {
        if (store.fresh?.orderId === f.orderId) freshQr = svg;
      });
  });

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    const ok = await store.add({
      ...(number ? { number: Number(number) } : {}),
      ...(note.trim() ? { note: note.trim() } : {}),
      ...(minutes ? { etaMinutes: Number(minutes) } : {}),
    });
    if (!ok) return;
    number = '';
    note = '';
    minutes = '';
    numberInput?.focus();
  }
</script>

<section class="card" aria-labelledby="add-title">
  <h2 id="add-title">{t.add.title}</h2>
  <form onsubmit={submit} novalidate data-testid="kasa-add">
    <div class="pair">
      <label>
        <span>{t.add.number}</span>
        <input bind:this={numberInput} class="num big" type="text" inputmode="numeric" pattern="[0-9]*" enterkeyhint="done" autocomplete="off" maxlength="3" placeholder="—" value={number} oninput={(e) => (number = digits(e, 3))} data-testid="kasa-add-number" />
      </label>
      <label>
        <span>{t.add.minutes}</span>
        <input class="num big" inputmode="numeric" autocomplete="off" maxlength="3" placeholder={String(defaultMinutes)} value={minutes} oninput={(e) => (minutes = digits(e, 3))} data-testid="kasa-add-minutes" />
      </label>
    </div>
    <p class="help">{t.add.numberHelp}</p>
    <label>
      <span>{t.add.note}</span>
      <input autocomplete="off" maxlength="80" placeholder={t.add.notePlaceholder} bind:value={note} data-testid="kasa-add-note" />
    </label>
    <button class="btn btn-primary" disabled={store.busy !== null} data-testid="kasa-add-submit">{t.add.submit}</button>
  </form>

  {#if store.fresh}
    <div class="fresh" data-testid="kasa-fresh">
      <div class="qr" role="img" aria-label={t.add.qr}>{#if freshQr}{@html freshQr}{/if}</div>
      <p>
        <b>{fill(t.add.added, { number: store.fresh.number })}</b><br />
        {t.add.qrHelp}<br />
        <a href={store.fresh.guestPath} target="_blank" rel="noopener" data-testid="kasa-fresh-link">{t.qr.open}</a>
        · <button type="button" class="link" onclick={() => (store.fresh = null)}>{t.add.close}</button>
      </p>
    </div>
  {/if}
</section>

<style>
  .card {
    display: grid;
    gap: var(--s4);
    background: var(--ink);
    color: var(--white);
    border-radius: var(--r-tile);
    padding: var(--s5);
  }
  h2 {
    font-size: 22px;
  }
  form {
    display: grid;
    gap: var(--s3);
  }
  .pair {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--s3);
  }
  label {
    display: grid;
    gap: var(--s1);
    font-size: 14px;
    color: #d6d6e6;
  }
  input {
    font: inherit;
    font-size: 18px;
    min-height: 52px;
    width: 100%;
    padding: 0 var(--s3);
    border-radius: var(--r-input);
    border: 2px solid #5a5a86;
    background: transparent;
    color: var(--white);
  }
  input::placeholder {
    color: #9c9cbd;
  }
  input:focus-visible {
    border-color: var(--orange);
    box-shadow: none;
  }
  input.big {
    font-size: 32px;
    font-weight: var(--w-display);
    text-align: center;
    min-height: 68px;
  }
  .help {
    font-size: 13px;
    color: #b9b9d2;
    margin-top: calc(-1 * var(--s2));
  }
  .btn {
    min-height: 64px;
    font-size: 20px;
  }
  .fresh {
    display: flex;
    gap: var(--s3);
    align-items: center;
    background: var(--white);
    color: var(--ink);
    border-radius: 16px;
    padding: var(--s3);
    font-size: 14px;
  }
  .qr {
    width: 96px;
    aspect-ratio: 1;
    flex: none;
  }
  .qr :global(svg) {
    width: 100%;
    height: 100%;
  }
  .link {
    font: inherit;
    background: none;
    border: 0;
    padding: 0;
    color: var(--orange-dark);
    text-decoration: underline;
    cursor: pointer;
  }
</style>
