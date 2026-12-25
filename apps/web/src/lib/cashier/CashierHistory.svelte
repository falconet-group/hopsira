<script lang="ts">
  // Saved daily totals and the monthly reports. The CSV is built on request from the saved
  // totals, so the month in progress can be downloaded too.
  import { onMount } from 'svelte';
  import type { CashierStore } from './panel.svelte';
  import { dayText, fill, monthText, t, waitText } from './i18n.svelte';

  let { store }: { store: CashierStore } = $props();
  onMount(() => void store.loadHistory());

  const thisMonth = $derived(store.state?.businessDay.slice(0, 7) ?? '');
  const csv = (month: string) => `${store.base}/reports/${month}.csv`;
  const monthTotal = $derived((store.history?.days ?? []).filter((d) => d.businessDay.startsWith(thisMonth)).reduce((n, d) => n + d.orders, 0));
</script>

<div class="history" data-testid="kasa-history">
  <section class="card">
    <h2>{t.history.months}</h2>
    <p class="help">{t.history.monthsHelp}</p>
    <ul>
      {#if thisMonth}
        <li>
          <span><b>{monthText(thisMonth)}</b> · {t.history.thisMonth}<br /><span class="sub">{fill(t.history.total, { n: monthTotal })}</span></span>
          <a class="btn btn-secondary" href={csv(thisMonth)} download data-testid="kasa-csv-current">{t.history.download}</a>
        </li>
      {/if}
      {#each store.history?.reports ?? [] as r (r.month)}
        <li data-testid="kasa-report" data-month={r.month}>
          <span>
            <b>{monthText(r.month)}</b> · {fill(t.history.total, { n: r.totalOrders })}<br />
            <span class="sub">{r.sentTo ? fill(t.history.sent, { to: r.sentTo }) : t.history.notSent}</span>
          </span>
          <a class="btn btn-secondary" href={csv(r.month)} download>{t.history.download}</a>
        </li>
      {/each}
    </ul>
  </section>

  <section class="card">
    <h2>{t.history.days}</h2>
    {#if !store.history || store.history.days.length === 0}
      <p class="help">{store.history ? t.history.none : t.loading}</p>
    {:else}
      <table>
        <thead>
          <tr><th>{t.history.day}</th><th>{t.history.orders}</th><th>{t.history.printer}</th><th>{t.history.avg}</th></tr>
        </thead>
        <tbody>
          {#each store.history.days as d (d.businessDay)}
            <tr data-testid="kasa-day" data-day={d.businessDay}>
              <td>{dayText(d.businessDay)}</td>
              <td class="num"><b>{d.orders}</b></td>
              <td class="num">{d.printer}</td>
              <td class="num">{waitText(d.avgWaitSeconds)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    {/if}
  </section>
</div>

<style>
  .history {
    display: grid;
    gap: var(--s4);
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 380px), 1fr));
    align-items: start;
  }
  .card {
    display: grid;
    gap: var(--s3);
    background: var(--white);
    border-radius: var(--r-tile);
    box-shadow: var(--shadow-card);
    padding: var(--s5);
  }
  h2 {
    font-size: 20px;
  }
  .help,
  .sub {
    color: var(--grey);
    font-size: 14px;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
  }
  li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s3);
    padding: var(--s3) 0;
    border-top: 1px solid var(--line);
  }
  .sub {
    overflow-wrap: anywhere;
  }
  .btn {
    flex: none;
    min-height: 44px;
    padding-inline: var(--s4);
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-variant-numeric: tabular-nums;
  }
  th {
    text-align: left;
    font-size: 13px;
    color: var(--grey);
    font-weight: var(--w-label);
  }
  th,
  td {
    padding: var(--s2) var(--s1);
    border-bottom: 1px solid var(--line);
  }
  th:not(:first-child),
  td.num {
    text-align: right;
  }
</style>
