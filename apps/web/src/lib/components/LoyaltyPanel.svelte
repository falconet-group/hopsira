<script lang="ts">
  // The guest's stamp card on the order screen. The server owns every number shown here: this
  // component only asks for the card, and asks again when the order changes or the server says
  // the card changed. The card itself is the approved design (showcase/LoyaltyCard).
  import { fmt } from '@hopsira/i18n';
  import type { LoyaltyState } from '@hopsira/contracts';
  import type { GuestSession } from '$lib/games/session.svelte';
  import LoyaltyCard from './showcase/LoyaltyCard.svelte';

  let { s }: { s: GuestSession } = $props();
  const m = $derived(s.m);

  let loy = $state<LoyaltyState | null>(null);
  let failed = $state(false);
  let busy = $state(false);
  let confirming = $state(false);
  /** Redraws the card from scratch when stamps go down (reward used, card deleted). */
  let round = $state(0);
  let asked = 0;

  async function call(method: 'POST' | 'DELETE', join = false) {
    const mine = ++asked;
    try {
      const res = await fetch(`${s.orderApi}/loyalty`, {
        method,
        ...(method === 'POST' ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify({ join }) } : {}),
      });
      if (mine !== asked) return; // a newer answer is on its way
      if (res.ok) {
        const next = (await res.json()) as LoyaltyState;
        if ((next.card?.stamps ?? -1) < (loy?.card?.stamps ?? -1)) round++;
        loy = next;
        failed = false;
      } else if (res.status !== 404) failed = true;
    } catch {
      if (mine === asked) failed = true;
    }
  }

  // Ask again on every order status change, on reconnect, and when the server nudges.
  $effect(() => {
    void s.loyaltyTick;
    void s.order?.status;
    void call('POST');
  });

  async function act(fn: () => Promise<void>) {
    busy = true;
    await fn();
    busy = false;
    confirming = false;
  }

  const total = $derived(loy?.stampsRequired ?? 8);
  const card = $derived(loy?.card ?? null);
  const filled = $derived(Math.min(card?.stamps ?? 0, total));
  const reward = $derived(loy?.rewardText?.[s.locale] ?? loy?.rewardText?.default ?? fmt(m.loyalty.reward, { n: total }));
</script>

{#if loy}
  <section class="loyalty" aria-labelledby="loyalty-h" data-testid="loyalty" data-stamps={card ? card.stamps : ''} data-reward={card?.rewardReady ?? false}>
    <h2 id="loyalty-h">{m.loyalty.title}</h2>
    {#key round}
      <LoyaltyCard {m} {filled} {total} reward={loy.rewardText ? reward : ''} />
    {/key}

    {#if !card}
      <p class="sub">{m.loyalty.sub}</p>
      <button class="btn btn-primary" disabled={busy} onclick={() => act(() => call('POST', true))} data-testid="loyalty-start">{m.loyalty.start}</button>
      <p class="fine">{m.loyalty.startNote}</p>
    {:else}
      {#if card.rewardReady}
        <div class="won" role="status" data-testid="loyalty-reward">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11h16v9H4zm-1-4h18v3H3zm8 0h2v13h-2zM12 7s-1-4-4-4a2 2 0 0 0 0 4Zm0 0s1-4 4-4a2 2 0 0 1 0 4Z" /></svg>
          <div>
            <strong>{m.loyalty.rewardReady}</strong>
            <span>{m.loyalty.rewardHow}</span>
          </div>
        </div>
      {:else}
        <div class="bar" aria-hidden="true"><i style:width="{(filled / total) * 100}%"></i></div>
        <p class="left" data-testid="loyalty-left">{fmt(m.loyalty.left, { n: total - filled })}</p>
      {/if}
      {#if card.order}
        <p class="fine" role="status" data-testid="loyalty-order" data-order={card.order}>
          {card.order === 'earned' ? `✓ ${m.loyalty.earned}` : card.order === 'pending' ? m.loyalty.pending : m.loyalty.otherCard}
        </p>
      {/if}
      {#if confirming}
        <div class="confirm" role="group" aria-label={m.loyalty.remove}>
          <p>{m.loyalty.removeConfirm}</p>
          <button class="btn btn-secondary" disabled={busy} onclick={() => (confirming = false)}>{m.loyalty.removeNo}</button>
          <button class="btn btn-dark" disabled={busy} onclick={() => act(() => call('DELETE'))} data-testid="loyalty-remove-yes">{m.loyalty.removeYes}</button>
        </div>
      {:else}
        <button class="link" onclick={() => (confirming = true)} data-testid="loyalty-remove">{m.loyalty.remove}</button>
      {/if}
    {/if}
    {#if failed}
      <p class="fine err" role="alert">{m.loyalty.error} <button class="link" onclick={() => call('POST')}>{m.loyalty.retry}</button></p>
    {/if}
  </section>
{/if}

<style>
  .loyalty {
    display: grid;
    gap: var(--s3);
    padding: var(--s4);
    border-radius: var(--r-tile);
    background: var(--white);
    box-shadow: var(--shadow-card);
  }
  h2 {
    font-size: 20px;
    font-weight: var(--w-headline);
    letter-spacing: -0.02em;
  }
  .sub {
    color: var(--grey);
  }
  .btn {
    min-height: 52px;
    width: 100%;
  }
  .fine {
    font-size: 14px;
    color: var(--grey);
  }
  .err {
    color: var(--orange-dark);
  }
  .bar {
    height: 8px;
    border-radius: 999px;
    background: rgb(20 20 60 / 0.1);
    overflow: hidden;
    margin-top: var(--s1);
  }
  .bar i {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: var(--orange);
    transition: width 0.6s ease;
  }
  .left {
    font-weight: var(--w-headline);
  }
  .won {
    display: grid;
    grid-template-columns: auto 1fr;
    align-items: center;
    gap: var(--s3);
    padding: var(--s3) var(--s4);
    border-radius: 16px;
    background: var(--orange-tint);
    animation: won-in 0.5s cubic-bezier(0.2, 0.9, 0.3, 1.3) both;
  }
  .won svg {
    width: 34px;
    height: 34px;
    fill: var(--orange-dark);
  }
  .won div {
    display: grid;
    gap: 2px;
    font-size: 14px;
  }
  .won strong {
    font-size: 18px;
  }
  @keyframes won-in {
    from {
      opacity: 0;
      scale: 0.92;
    }
  }
  .confirm {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--s2);
    font-size: 14px;
  }
  .confirm p {
    grid-column: 1 / -1;
  }
  .link {
    justify-self: start;
    padding: var(--s1) 0;
    border: 0;
    background: none;
    font: inherit;
    font-size: 14px;
    color: var(--grey);
    text-decoration: underline;
    cursor: pointer;
  }
</style>
