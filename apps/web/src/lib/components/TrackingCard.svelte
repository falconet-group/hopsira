<script lang="ts">
  import type { Messages } from '@hopsira/i18n';
  import type { DemoStatus } from '@hopsira/contracts';
  import CountdownRing from './CountdownRing.svelte';

  let {
    m,
    number,
    status,
    etaText,
    fraction,
    children,
  }: {
    m: Messages;
    number: number;
    status: DemoStatus;
    etaText: string | null;
    fraction: number;
    children?: import('svelte').Snippet;
  } = $props();
</script>

<section class="card" aria-live="polite">
  <p class="venue">{m.guest.venue}</p>
  <CountdownRing {fraction} ready={status === 'ready'}>
    <span class="label order-label">{m.guest.order}</span>
    <bdi class="num number" data-testid="order-number">{number}</bdi>
  </CountdownRing>
  <p class="status">
    <span class="pill" data-status={status} data-testid="status-pill">{m.guest.status[status]}</span>
  </p>
  {#if etaText}<p class="eta">{etaText}</p>{/if}
  {@render children?.()}
</section>

<style>
  .card {
    display: grid;
    gap: var(--s4);
    text-align: center;
    background: var(--white);
    border-radius: var(--r-tile);
    padding: var(--s5) var(--s4);
  }
  .venue {
    font-weight: var(--w-headline);
    font-size: 20px;
  }
  .order-label {
    color: var(--grey);
  }
  .number {
    font-size: 72px;
    line-height: 1;
    font-weight: var(--w-display);
    letter-spacing: var(--track-display);
  }
  .pill[data-status='preparing'] {
    background: var(--orange-tint);
  }
  .pill[data-status='ready'] {
    background: var(--orange);
  }
  .eta {
    color: var(--grey);
  }
</style>
