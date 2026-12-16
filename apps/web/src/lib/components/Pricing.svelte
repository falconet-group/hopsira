<script lang="ts">
  // Lira prices approved by the founders on 16 December 2026 (spec 02 §3.1).
  import { fmt, formatLira, type Locale, type Messages } from '@hopsira/i18n';

  let { m, locale }: { m: Messages; locale: Locale } = $props();

  const PLANS = [
    { key: 'free', monthly: 0, yearly: null, featured: false },
    { key: 'starter', monthly: 1049, yearly: 10490, featured: false },
    { key: 'pro', monthly: 2699, yearly: 26990, featured: true },
    { key: 'enterprise', monthly: null, yearly: null, featured: false },
  ] as const;
</script>

<div class="plans">
  {#each PLANS as p (p.key)}
    {@const plan = m.pricing.plans[p.key]}
    <article class="plan" class:featured={p.featured} data-testid="plan-{p.key}">
      <h3>{plan.name}</h3>
      <p class="price">
        {#if p.monthly === null}
          <span class="amount">{m.pricing.quote}</span>
        {:else if p.monthly === 0}
          <span class="amount">{m.pricing.free}</span>
        {:else}
          <span class="amount"><bdi>{formatLira(p.monthly, locale)}</bdi></span>
          <span class="per">{m.pricing.perMonth}</span>
        {/if}
      </p>
      {#if p.yearly}
        <p class="yearly">{fmt(m.pricing.yearly, { price: formatLira(p.yearly, locale) })}</p>
      {/if}
      <ul>
        {#each plan.features as f (f)}<li>{f}</li>{/each}
      </ul>
    </article>
  {/each}
</div>
<p class="note">{m.pricing.note}</p>

<style>
  .plans {
    display: grid;
    gap: var(--s4);
    grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  }
  .plan {
    display: grid;
    align-content: start;
    gap: var(--s3);
    background: var(--white);
    border-radius: var(--r-tile);
    padding: var(--s5);
    border: 2px solid transparent;
  }
  .featured {
    border-color: var(--orange);
  }
  h3 {
    font-size: 20px;
  }
  .price {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px;
  }
  .amount {
    font-size: 32px;
    font-weight: var(--w-display);
    letter-spacing: var(--track-display);
  }
  .per,
  .yearly {
    color: var(--grey);
    font-size: 14px;
  }
  ul {
    margin: 0;
    padding-inline-start: 20px;
    display: grid;
    gap: 6px;
    font-size: 15px;
  }
  .note {
    margin-top: var(--s4);
    color: var(--grey);
    font-size: 14px;
    max-width: 70ch;
  }
</style>
