<script lang="ts">
  // Counter screen of a demo branch (spec 03 §2): "Yeni sipariş" gives the next number or takes
  // the one typed from the till receipt; Ready rings the guest; "Teslim edildi" closes the order.
  // The guest reaches the order from the one QR on the counter by typing the number.
  import { onDestroy, onMount } from 'svelte';
  import type { CounterCreateOrderResponse, CounterOrder, CounterState, DemoStatus, Locale } from '@hopsira/contracts';
  import type { Messages } from '@hopsira/i18n';
  import { publicOrigin, qrSvg } from '$lib/public-origin';

  let { m, token, locale }: { m: Messages; token: string; locale: Locale } = $props();

  const base = $derived(`/api/v1/public/demo/counter/${token}`);
  let venue = $state<CounterState | null>(null);
  let notFound = $state(false);
  let busy = $state(false);
  let error = $state('');
  let typed = $state('');
  let origin = $state('');
  let usesLan = $state(false);
  let venueQr = $state('');
  /** The order just created: its own QR is offered once, the tokens are never stored. */
  let fresh = $state<{ orderId: string; number: number; qr: string; href: string } | null>(null);
  let poll: ReturnType<typeof setInterval> | undefined;

  const venuePath = $derived(venue ? `/v/${venue.slug}?lang=${locale}` : '#');
  const withCode = $derived(venue?.policy === 'with_code');

  async function load() {
    try {
      const res = await fetch(base);
      if (res.status === 404) notFound = true;
      else if (res.ok) venue = (await res.json()) as CounterState;
    } catch {
      /* keep the last list; the next poll tries again */
    }
  }

  onMount(async () => {
    await load();
    const o = await publicOrigin();
    origin = o.origin;
    usesLan = o.usesLan;
    // Other tills and the guests' "Geliyorum" show up without a reload.
    poll = setInterval(() => void load(), 4000);
  });
  onDestroy(() => clearInterval(poll));

  $effect(() => {
    if (!venue || !origin) return;
    void qrSvg(`${origin}/v/${venue.slug}`).then((svg) => (venueQr = svg));
  });

  async function post(path: string, body: object): Promise<Response | null> {
    busy = true;
    error = '';
    try {
      return await fetch(`${base}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    } catch {
      error = m.staff.error;
      return null;
    } finally {
      busy = false;
    }
  }

  async function newOrder(number?: number) {
    if (number !== undefined && !(Number.isInteger(number) && number >= 1 && number <= 999)) {
      error = m.counter.badNumber;
      return;
    }
    const res = await post('/orders', number === undefined ? {} : { number });
    if (!res) return;
    if (res.ok) {
      const made = (await res.json()) as CounterCreateOrderResponse;
      if (number !== undefined) typed = ''; // a number typed meanwhile for the next order stays
      const href = `/demo/o/${made.guestToken}?lang=${locale}`;
      fresh = { orderId: made.order.orderId, number: made.order.number, qr: '', href };
      void qrSvg(`${origin || location.origin}${href}`).then((svg) => {
        if (fresh?.orderId === made.order.orderId) fresh.qr = svg;
      });
      await load();
      return;
    }
    const code = ((await res.json().catch(() => null)) as { error?: string } | null)?.error;
    error = code === 'number_open' ? m.counter.numberOpen : code === 'numbers_full' ? m.counter.numbersFull : code === 'invalid' ? m.counter.badNumber : m.staff.error;
  }

  async function setStatus(o: CounterOrder, status: DemoStatus) {
    const res = await post(`/orders/${o.orderId}/status`, { status });
    if (res && !res.ok && res.status !== 409) error = m.staff.error;
    if (fresh?.orderId === o.orderId && status === 'completed') fresh = null;
    await load();
  }

  async function setCodes(on: boolean) {
    const res = await post('/settings', { policy: on ? 'with_code' : 'number_only' });
    if (res?.ok) venue = (await res.json()) as CounterState;
    else if (res) error = m.staff.error;
  }

  const addTyped = (e: SubmitEvent) => {
    e.preventDefault();
    void newOrder(Number(typed));
  };
</script>

<div class="counter" data-testid="counter">
  {#if notFound}
    <p role="alert">{m.counter.notFound}</p>
  {:else if venue}
    <section class="qrbox">
      <div class="qr" role="img" aria-label={m.counter.qrTitle}>{#if venueQr}{@html venueQr}{/if}</div>
      <div class="qrtext">
        <h2>{m.counter.qrTitle}</h2>
        <p>{m.counter.qrHelp}</p>
        {#if usesLan}<p class="small">{m.demo.lanNote}</p>{/if}
        <a class="btn btn-secondary" href={venuePath} target="_blank" rel="noopener" data-testid="counter-open-guest">{m.counter.openGuest}</a>
      </div>
    </section>

    <section class="panel">
      <div class="new">
        <button class="btn btn-primary big" disabled={busy} onclick={() => newOrder()} data-testid="counter-new">{m.counter.newOrder}</button>
        <form onsubmit={addTyped} novalidate>
          <label for="typed-number">{m.counter.typedLabel}</label>
          <div class="row">
            <input
              id="typed-number"
              class="num"
              dir="ltr"
              inputmode="numeric"
              autocomplete="off"
              maxlength="3"
              placeholder="57"
              value={typed}
              oninput={(e) => (typed = e.currentTarget.value.replace(/\D/g, '').slice(0, 3))}
              data-testid="counter-typed"
            />
            <button class="btn btn-secondary" disabled={busy || typed === ''} data-testid="counter-add-typed">{m.counter.addTyped}</button>
          </div>
        </form>
      </div>
      {#if error}<p class="error" role="alert" data-testid="counter-error">{error}</p>{/if}

      <label class="codes">
        <input type="checkbox" checked={withCode} disabled={busy} onchange={(e) => setCodes(e.currentTarget.checked)} data-testid="counter-codes" />
        <span><b>{m.counter.useCodes}</b><br />{m.counter.codesHelp}</span>
      </label>

      {#if fresh}
        <div class="fresh" data-testid="counter-fresh">
          <div class="qr small-qr" role="img" aria-label={m.counter.orderQr}>{#if fresh.qr}{@html fresh.qr}{/if}</div>
          <p>
            <b>{m.counter.orderQr} · <bdi class="num">{fresh.number}</bdi></b><br />{m.counter.orderQrHelp}<br />
            <a href={fresh.href} target="_blank" rel="noopener" data-testid="counter-fresh-link">{m.counter.openGuest}</a>
          </p>
        </div>
      {/if}

      {#if venue.orders.length === 0}
        <p class="empty" data-testid="counter-empty">{m.counter.empty}</p>
      {:else}
        <ul class="orders">
          {#each venue.orders as o (o.orderId)}
            <li data-testid="counter-order" data-number={o.number} data-status={o.status}>
              <span class="who">
                <bdi class="num number" data-testid="counter-number">{o.number}{#if o.checkCode}<span class="cc" data-testid="counter-code"> · {o.checkCode}</span>{/if}</bdi>
                <span class="meta">
                  <span class="pill" data-status={o.status}>{m.guest.status[o.status]}</span>
                  {#if o.typed}<span class="tag">{m.counter.typedTag}</span>{/if}
                  {#if o.acknowledgedAt && o.status === 'ready'}<span class="tag ok">✓ {m.staff.acknowledged}</span>{/if}
                </span>
              </span>
              <span class="acts">
                {#if o.status === 'waiting' || o.status === 'preparing'}
                  <button class="btn btn-primary" disabled={busy} onclick={() => setStatus(o, 'ready')} data-testid="counter-ready">{m.staff.ready}</button>
                {:else if o.status === 'ready'}
                  <button class="btn btn-secondary" disabled={busy} onclick={() => setStatus(o, 'completed')} data-testid="counter-done">{m.staff.completed}</button>
                {/if}
              </span>
            </li>
          {/each}
        </ul>
      {/if}
    </section>
    <p class="small">{m.counter.expires}</p>
  {/if}
</div>

<style>
  .counter {
    display: grid;
    gap: var(--s4);
  }
  .qrbox {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s4);
    align-items: center;
    background: var(--white);
    border-radius: var(--r-tile);
    padding: var(--s4);
  }
  .qr {
    width: 160px;
    aspect-ratio: 1;
    flex: none;
    background: var(--white);
  }
  .qr :global(svg) {
    width: 100%;
    height: 100%;
  }
  .small-qr {
    width: 104px;
  }
  .qrtext {
    display: grid;
    gap: var(--s2);
    flex: 1 1 200px;
    justify-items: start;
  }
  h2 {
    font-size: 20px;
  }
  .panel {
    display: grid;
    gap: var(--s4);
    background: var(--ink);
    color: var(--white);
    border-radius: var(--r-tile);
    padding: var(--s5);
  }
  .new {
    display: grid;
    gap: var(--s4);
  }
  .big {
    min-height: 64px;
    font-size: 22px;
  }
  form {
    display: grid;
    gap: var(--s2);
  }
  form label {
    font-size: 14px;
    color: #d6d4ce;
  }
  .row {
    display: flex;
    gap: var(--s3);
  }
  .row input {
    width: 96px;
    flex: none;
    text-align: center;
    font-size: 24px;
    font-weight: var(--w-display);
    border-radius: 14px;
    border: 2px solid #8a8a84;
    background: transparent;
    color: var(--white);
    padding: var(--s2);
  }
  .row input:focus-visible {
    outline: none;
    border-color: var(--orange);
  }
  .row .btn {
    flex: 1;
  }
  .btn-secondary {
    color: var(--white);
    background: transparent;
    border-color: #8a8a84;
  }
  .qrbox .btn-secondary {
    color: var(--ink);
  }
  .btn[disabled] {
    opacity: 0.4;
  }
  .codes {
    display: flex;
    gap: var(--s3);
    align-items: flex-start;
    font-size: 14px;
    color: #d6d4ce;
  }
  .codes input {
    width: 22px;
    height: 22px;
    flex: none;
    accent-color: var(--orange);
  }
  .codes b {
    color: var(--white);
    font-size: 16px;
  }
  .fresh {
    display: flex;
    gap: var(--s3);
    align-items: center;
    background: var(--white);
    color: var(--ink);
    border-radius: 18px;
    padding: var(--s3);
    font-size: 14px;
  }
  .orders {
    list-style: none;
    display: grid;
    gap: var(--s2);
    padding: 0;
    margin: 0;
  }
  li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s3);
    border-top: 1px solid #3a3a37;
    padding-top: var(--s3);
  }
  .who {
    display: grid;
    gap: var(--s2);
  }
  .number {
    /* A number is left-to-right text, so on a right-to-left page it must be told to sit at the row's start. */
    justify-self: start;
    font-size: 40px;
    line-height: 1;
    font-weight: var(--w-display);
  }
  .cc {
    color: var(--orange);
  }
  .meta {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s2);
    align-items: center;
  }
  .pill[data-status='ready'] {
    background: var(--orange);
  }
  .tag {
    font-size: 13px;
    color: #d6d4ce;
  }
  .ok {
    color: #3ccf8e;
  }
  .acts .btn {
    min-height: 52px;
    min-width: 120px;
  }
  .empty,
  .small {
    font-size: 14px;
    color: #d6d4ce;
  }
  .counter > .small,
  .qrbox .small {
    color: #4f4f4b;
  }
  .error {
    color: #ffb4a6;
    font-weight: var(--w-label);
  }
</style>
