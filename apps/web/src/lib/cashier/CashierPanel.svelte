<script lang="ts">
  // The screen a cashier keeps open at the counter (docs/cashier-panel.md). Tablet and counter
  // PC: add form and QR on the left, running orders on the right; one column on a narrow screen.
  import { onMount } from 'svelte';
  import Logo from '$lib/components/Logo.svelte';
  import { publicOrigin, qrSvg } from '$lib/public-origin';
  import AddOrder from './AddOrder.svelte';
  import CashierHistory from './CashierHistory.svelte';
  import OrderTile from './OrderTile.svelte';
  import type { CashierStore } from './panel.svelte';
  import { dayText, fill, hm, t, waitText } from './i18n.svelte';
  import PanelPrefs from './PanelPrefs.svelte';

  let { store }: { store: CashierStore } = $props();
  let showHistory = $state(false);
  let showDone = $state(false);
  let venueQr = $state('');
  const s = $derived(store.state);
  const guestPath = $derived(`/v/${store.slug}?lang=tr`);

  onMount(async () => {
    const o = await publicOrigin();
    venueQr = await qrSvg(`${o.origin}/v/${store.slug}`);
  });
</script>

<div class="panel" data-testid="kasa-panel">
  <header>
    <Logo height={24} />
    <h1>{s?.name ?? store.name}</h1>
    <span class="conn" data-conn={store.conn} role="status" data-testid="kasa-conn">
      <i aria-hidden="true"></i>{store.conn === 'open' ? t.live : store.conn === 'offline' ? t.offline : t.connecting}
    </span>
    <span class="clock num">{hm(store.now)}</span>
    <PanelPrefs />
    <button class="btn btn-secondary small" onclick={() => (showHistory = !showHistory)} data-testid="kasa-history-toggle">{showHistory ? t.history.close : t.history.open}</button>
    <button class="btn btn-quiet small" onclick={() => store.logout()} data-testid="kasa-logout">{t.logout}</button>
  </header>

  {#if !s}
    <p>{t.loading}</p>
  {:else}
    <section class="stats" aria-label={t.stats.today}>
      <div class="stat main">
        <b class="num" data-testid="kasa-total">{s.today.orders}</b>
        <span>{t.stats.today}</span>
      </div>
      <div class="stat"><b class="num" data-testid="kasa-open-count">{store.preparing.length}</b><span>{t.stats.open}</span></div>
      <div class="stat"><b class="num" data-testid="kasa-ready-count">{store.ready.length}</b><span>{t.stats.ready}</span></div>
      <div class="stat"><b class="num small-num">{waitText(s.today.avgWaitSeconds)}</b><span>{t.stats.avg}</span></div>
      <p class="day">{fill(t.stats.day, { day: dayText(s.businessDay), cutoff: s.dayCutoff })}</p>
    </section>

    {#if store.error}<p class="error" role="alert" data-testid="kasa-error">{store.error}</p>{/if}

    {#if showHistory}
      <CashierHistory {store} />
    {:else}
      <div class="work">
        <aside>
          <AddOrder {store} />
          <section class="side">
            <h2>{t.printer.title}</h2>
            <p data-testid="kasa-printer">{s.intakeLastAt ? fill(t.printer.last, { time: hm(s.intakeLastAt) }) : t.printer.never}</p>
          </section>
          <section class="side qrbox">
            <div class="qr" role="img" aria-label={t.qr.title}>{#if venueQr}{@html venueQr}{/if}</div>
            <div>
              <h2>{t.qr.title}</h2>
              <p>{t.qr.help}</p>
              <a href={guestPath} target="_blank" rel="noopener" data-testid="kasa-open-guest">{t.qr.open}</a>
            </div>
          </section>
        </aside>

        <main id="main">
          <section>
            <h2>{t.sections.preparing} <span class="count">{store.preparing.length}</span></h2>
            {#if store.preparing.length === 0}
              <p class="empty" data-testid="kasa-empty">{t.sections.emptyPreparing}</p>
            {:else}
              <ul class="tiles" data-testid="kasa-preparing">
                {#each store.preparing as o (o.orderId)}<OrderTile {store} order={o} />{/each}
              </ul>
            {/if}
          </section>
          <section>
            <h2>{t.sections.ready} <span class="count">{store.ready.length}</span></h2>
            {#if store.ready.length === 0}
              <p class="empty">{t.sections.emptyReady}</p>
            {:else}
              <ul class="tiles" data-testid="kasa-ready-list">
                {#each store.ready as o (o.orderId)}<OrderTile {store} order={o} />{/each}
              </ul>
            {/if}
          </section>
          {#if store.done.length > 0}
            <section>
              <button class="fold" aria-expanded={showDone} onclick={() => (showDone = !showDone)} data-testid="kasa-done-toggle">
                {t.sections.done} <span class="count">{store.done.length}</span>
              </button>
              {#if showDone}
                <ul class="done" data-testid="kasa-done-list">
                  {#each store.done as o (o.orderId)}
                    <li><bdi class="num">{o.number}</bdi>{#if o.note}<span>{o.note}</span>{/if}</li>
                  {/each}
                </ul>
              {/if}
            </section>
          {/if}
        </main>
      </div>
    {/if}
  {/if}
</div>

<style>
  .panel {
    min-height: 100vh;
    min-height: 100dvh;
    display: grid;
    align-content: start;
    gap: var(--s4);
    padding: var(--s4) clamp(12px, 2.4vw, 32px) var(--s7);
  }
  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--s3) var(--s4);
  }
  h1 {
    font-size: 22px;
    font-weight: var(--w-display);
    margin-inline-end: auto;
  }
  h2 {
    font-size: 18px;
    display: flex;
    align-items: center;
    gap: var(--s2);
  }
  .conn {
    display: inline-flex;
    align-items: center;
    gap: var(--s2);
    font-size: 14px;
    font-weight: var(--w-label);
    color: var(--grey);
  }
  .conn i {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--warning);
  }
  .conn[data-conn='open'] i {
    background: var(--success);
  }
  .conn[data-conn='offline'] {
    color: var(--danger);
  }
  .conn[data-conn='offline'] i {
    background: var(--danger);
  }
  .clock {
    font-size: 20px;
    font-weight: var(--w-headline);
  }
  .small {
    min-height: 44px;
    padding-inline: var(--s4);
    font-size: 15px;
  }
  .stats {
    display: grid;
    grid-template-columns: 1.4fr repeat(3, 1fr);
    gap: var(--s3);
  }
  .stat {
    display: grid;
    align-content: center;
    gap: var(--s1);
    background: var(--white);
    border-radius: var(--r-tile);
    box-shadow: var(--shadow-card);
    padding: var(--s3) var(--s4);
    color: var(--grey);
    font-size: 14px;
    font-weight: var(--w-label);
  }
  .stat b {
    color: var(--ink);
    font-size: 36px;
    line-height: 1;
    font-weight: var(--w-display);
  }
  .stat .small-num {
    font-size: 22px;
    line-height: 36px;
  }
  /* On Hop Orange the text is dark ink in both looks. */
  .stat.main {
    background: var(--orange);
    color: #14143c;
  }
  .stat.main b {
    color: #14143c;
    font-size: 56px;
  }
  .day {
    grid-column: 1 / -1;
    font-size: 13px;
    color: var(--grey);
  }
  .work {
    display: grid;
    grid-template-columns: minmax(300px, 360px) 1fr;
    gap: var(--s5);
    align-items: start;
  }
  aside,
  main {
    display: grid;
    gap: var(--s4);
  }
  main section {
    display: grid;
    gap: var(--s3);
  }
  .side {
    background: var(--white);
    border-radius: var(--r-tile);
    padding: var(--s4);
    display: grid;
    gap: var(--s2);
    font-size: 14px;
    color: var(--grey);
  }
  .side h2 {
    font-size: 16px;
    color: var(--ink);
  }
  .qrbox {
    grid-template-columns: 96px 1fr;
    align-items: center;
    gap: var(--s3);
  }
  .qr {
    /* Always dark on white, also in the dark look, or phones cannot read it. */
    background: #fff;
    padding: 4px;
    border-radius: 6px;
    width: 96px;
    aspect-ratio: 1;
  }
  .qr :global(svg) {
    width: 100%;
    height: 100%;
  }
  .tiles {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
    gap: var(--s3);
  }
  .count {
    font-size: 14px;
    padding: 2px 10px;
    border-radius: var(--r-pill);
    background: var(--stone);
  }
  .empty {
    color: var(--grey);
    background: var(--white);
    border-radius: var(--r-tile);
    padding: var(--s5);
  }
  .fold {
    font: inherit;
    font-size: 18px;
    font-weight: var(--w-headline);
    color: var(--ink);
    background: none;
    border: 0;
    padding: var(--s2) 0;
    min-height: 44px;
    text-align: start;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: var(--s2);
  }
  .fold::before {
    content: '▸';
  }
  .fold[aria-expanded='true']::before {
    content: '▾';
  }
  .done {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: var(--s2);
  }
  .done li {
    display: flex;
    gap: var(--s2);
    align-items: baseline;
    background: var(--white);
    border-radius: var(--r-pill);
    padding: 6px 14px;
    color: var(--grey);
    font-size: 14px;
  }
  .done bdi {
    color: var(--ink);
    font-weight: var(--w-headline);
    font-size: 16px;
  }
  .error {
    position: sticky;
    top: var(--s2);
    z-index: 2;
    background: var(--danger);
    color: var(--white);
    font-weight: var(--w-label);
    border-radius: var(--r-input);
    padding: var(--s3) var(--s4);
  }
  @media (max-width: 820px) {
    .work {
      grid-template-columns: 1fr;
    }
    .stats {
      grid-template-columns: repeat(3, 1fr);
    }
    .stat.main {
      grid-column: 1 / -1;
    }
  }
</style>
