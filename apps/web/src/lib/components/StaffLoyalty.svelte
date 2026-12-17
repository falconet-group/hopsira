<script lang="ts">
  // The stamp card linked to the order on the staff screen, with "reward given" when it is full.
  import type { Messages } from '@hopsira/i18n';
  import type { LoyaltyState } from '@hopsira/contracts';

  /** `tick` goes up whenever the card may have changed. */
  let { m, base, tick }: { m: Messages; base: string; tick: number } = $props();

  let loy = $state<LoyaltyState | null>(null);
  let busy = $state(false);
  let error = $state('');

  $effect(() => {
    void tick;
    fetch(`${base}/loyalty`, { cache: 'no-store' })
      .then(async (res) => {
        if (res.ok) loy = (await res.json()) as LoyaltyState;
      })
      .catch(() => {});
  });

  async function redeem() {
    busy = true;
    error = '';
    try {
      const res = await fetch(`${base}/loyalty/redeem`, { method: 'POST' });
      if (res.ok) loy = (await res.json()) as LoyaltyState;
      else if (res.status !== 409) error = m.staff.error;
    } catch {
      error = m.staff.error;
    } finally {
      busy = false;
    }
  }

  const card = $derived(loy?.card ?? null);
</script>

{#if loy}
  <div class="stampbox" data-testid="staff-loyalty" data-reward={card?.rewardReady ?? false}>
    <div class="row">
      <span class="t">{m.loyalty.staffTitle}</span>
      {#if card}
        <bdi class="n" data-testid="staff-stamps">{Math.min(card.stamps, loy.stampsRequired)}/{loy.stampsRequired}</bdi>
      {/if}
    </div>
    {#if !card}
      <p class="hint">{m.loyalty.staffNone}</p>
    {:else if card.rewardReady}
      <p class="ready" role="status">{m.loyalty.staffReady}</p>
      <button class="btn btn-primary" disabled={busy} onclick={redeem} data-testid="redeem">{m.loyalty.staffRedeem}</button>
      <p class="hint">{m.loyalty.staffRedeemHelp}</p>
    {/if}
    {#if error}<p class="error" role="alert">{error}</p>{/if}
  </div>
{/if}

<style>
  .stampbox {
    display: grid;
    gap: var(--s2);
    padding-top: var(--s4);
    border-top: 1px solid rgb(255 255 255 / 0.16);
  }
  .row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--s3);
  }
  .t {
    font-weight: var(--w-headline);
  }
  .n {
    font-size: 22px;
    font-weight: var(--w-display);
  }
  .ready {
    color: var(--orange);
    font-weight: var(--w-headline);
  }
  .btn {
    min-height: 56px;
  }
  .btn[disabled] {
    opacity: 0.4;
  }
  .hint {
    font-size: 14px;
    color: #d6d4ce;
  }
  .error {
    color: #ffb4a6;
  }
</style>
