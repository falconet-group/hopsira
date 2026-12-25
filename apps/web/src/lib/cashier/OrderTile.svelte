<script lang="ts">
  // One running order. Before Ready: +5 dk, Süre ayarla, Sipariş hazır. After Ready: Tekrar çal,
  // Teslim edildi. Targets are at least 56 px high: used on a tablet in a queue.
  import type { CounterOrder } from '@hopsira/contracts';
  import type { CashierStore } from './panel.svelte';
  import { fill, hm, t } from './i18n.svelte';

  let { store, order }: { store: CashierStore; order: CounterOrder } = $props();
  let picking = $state(false);
  let custom = $state('');

  const busy = $derived(store.busy !== null);
  const isReady = $derived(order.status === 'ready');
  const etaMs = $derived(Date.parse(order.etaAt ?? order.createdAt));
  const leftMin = $derived(Math.ceil((etaMs - store.now) / 60_000));
  const late = $derived(!isReady && etaMs < store.now);
  const leftText = $derived(
    late
      ? fill(t.order.late, { minutes: Math.max(1, Math.floor((store.now - etaMs) / 60_000)) })
      : leftMin <= 1
        ? t.order.lessThanMinute
        : fill(t.order.left, { minutes: leftMin }),
  );
  const readyMin = $derived(order.readyAt ? Math.floor((store.now - Date.parse(order.readyAt)) / 60_000) : 0);
  /** A fresh ring cannot be repeated for a few seconds (the server refuses it too). */
  const justRang = $derived(store.now - Date.parse(order.rungAt ?? order.readyAt ?? '') < 10_000);

  async function setMinutes(n: number) {
    if (!Number.isInteger(n) || n < 1 || n > 240) return;
    await store.setMinutes(order, n);
    picking = false;
    custom = '';
  }
</script>

<li class="tile" class:ready={isReady} class:late data-testid="kasa-order" data-number={order.number} data-status={order.status}>
  <div class="top">
    <bdi class="num number">{order.number}{#if order.checkCode}<span class="cc"> · {order.checkCode}</span>{/if}</bdi>
    <span class="tag" data-source={order.source}>{order.source === 'printer' ? t.order.printer : t.order.manual}</span>
  </div>
  {#if order.note}<p class="note" data-testid="kasa-note">{order.note}</p>{/if}

  {#if isReady}
    <p class="when">{readyMin < 1 ? t.order.readyNow : fill(t.order.readySince, { minutes: readyMin })}</p>
    <p class="ack" class:coming={Boolean(order.acknowledgedAt)} data-testid="kasa-ack">
      {order.acknowledgedAt ? `✓ ${t.order.coming}` : t.order.waiting}{#if order.rungAt}<span class="rung"> · {t.order.rung} {hm(order.rungAt)}</span>{/if}
    </p>
    <div class="row">
      <button class="btn btn-secondary" disabled={busy || justRang} onclick={() => store.ringAgain(order)} data-testid="kasa-ring">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6v-5a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2Z" /></svg>
        {t.order.ringAgain}
      </button>
      <button class="btn btn-dark" disabled={busy} onclick={() => store.markDone(order)} data-testid="kasa-done">{t.order.done}</button>
    </div>
  {:else}
    <p class="when" data-testid="kasa-eta">
      <span>{fill(t.order.eta, { time: hm(etaMs) })}</span>
      <b class="left">{leftText}</b>
    </p>
    <div class="row">
      <button class="btn btn-secondary" disabled={busy} onclick={() => store.plus5(order)} data-testid="kasa-plus5">{t.order.plus5}</button>
      <button class="btn btn-secondary" aria-expanded={picking} disabled={busy} onclick={() => (picking = !picking)} data-testid="kasa-settime">{t.order.setTime}</button>
    </div>
    {#if picking}
      <form
        class="pick"
        onsubmit={(e) => {
          e.preventDefault();
          void setMinutes(Number(custom));
        }}
        data-testid="kasa-pick"
      >
        <p>{t.order.minutesFromNow}</p>
        <div class="chips">
          {#each [10, 15, 20, 30] as n (n)}
            <button type="button" class="chip" disabled={busy} onclick={() => setMinutes(n)} data-testid="kasa-min-{n}">{fill(t.order.minutesShort, { n })}</button>
          {/each}
          <input
            class="num"
            inputmode="numeric"
            maxlength="3"
            placeholder="45"
            aria-label={t.order.minutesFromNow}
            value={custom}
            oninput={(e) => (custom = e.currentTarget.value = e.currentTarget.value.replace(/\D/g, '').slice(0, 3))}
            data-testid="kasa-min-custom"
          />
          <button class="chip solid" disabled={busy || custom === ''} data-testid="kasa-min-apply">{t.order.apply}</button>
        </div>
      </form>
    {/if}
    <button class="btn btn-primary big" disabled={busy} onclick={() => store.markReady(order)} data-testid="kasa-ready">{t.order.ready}</button>
  {/if}
</li>

<style>
  .tile {
    display: grid;
    gap: var(--s3);
    align-content: start;
    background: var(--white);
    border-radius: var(--r-tile);
    border: 2px solid transparent;
    box-shadow: var(--shadow-card);
    padding: var(--s4);
  }
  .tile.late {
    border-color: var(--danger);
  }
  .tile.ready {
    background: var(--orange-tint);
    border-color: var(--orange);
  }
  .top {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--s2);
  }
  .number {
    font-size: 56px;
    line-height: 1;
    font-weight: var(--w-display);
    letter-spacing: var(--track-display);
  }
  .cc {
    font-size: 24px;
    color: var(--orange-dark);
  }
  .tag {
    font-size: 13px;
    font-weight: var(--w-label);
    padding: 4px 10px;
    border-radius: var(--r-pill);
    background: var(--stone);
  }
  .tag[data-source='printer'] {
    background: var(--ink);
    color: var(--white);
  }
  .note {
    font-size: 17px;
    font-weight: var(--w-label);
    overflow-wrap: anywhere;
  }
  .when {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: var(--s2);
    color: var(--grey);
  }
  .left {
    color: var(--ink);
  }
  .late .left {
    color: var(--danger);
  }
  .ack {
    font-weight: var(--w-label);
    color: var(--grey);
  }
  .ack.coming {
    color: var(--success);
  }
  .rung {
    font-weight: var(--w-body);
    color: var(--grey);
  }
  .row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--s2);
  }
  .btn {
    min-height: 56px;
    padding-inline: var(--s3);
  }
  .btn-secondary {
    background: var(--white);
  }
  .big {
    min-height: 64px;
    font-size: 20px;
  }
  .pick {
    display: grid;
    gap: var(--s2);
    background: var(--paper);
    border-radius: var(--r-input);
    padding: var(--s3);
  }
  .pick p {
    font-size: 14px;
    color: var(--grey);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s2);
  }
  .chip,
  .chips input {
    min-height: 48px;
    min-width: 64px;
    padding: 0 var(--s3);
    border-radius: var(--r-pill);
    border: 2px solid var(--ink);
    background: var(--white);
    color: var(--ink);
    font: inherit;
    font-weight: var(--w-headline);
    cursor: pointer;
  }
  .chips input {
    width: 72px;
    text-align: center;
    cursor: text;
    border-color: var(--stone);
  }
  .chip.solid {
    background: var(--ink);
    color: var(--white);
  }
  .chip[disabled] {
    opacity: 0.5;
    cursor: not-allowed;
  }
</style>
