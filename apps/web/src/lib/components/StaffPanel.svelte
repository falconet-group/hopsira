<script lang="ts">
  // Simplified staff screen for the demo: drive one sandbox order (spec 06 §2.6).
  import { onDestroy, onMount } from 'svelte';
  import { fmt, type Messages } from '@hopsira/i18n';
  import type { DemoOrderState, DemoStatus } from '@hopsira/contracts';
  import { follow, type ConnectionStatus, type Follower } from '@hopsira/realtime-client';
  import StaffLoyalty from './StaffLoyalty.svelte';

  let { m, token, compact = false }: { m: Messages; token: string; compact?: boolean } = $props();

  let order = $state<DemoOrderState | null>(null);
  let guests = $state(0);
  let conn = $state<ConnectionStatus>('connecting');
  let busy = $state(false);
  let error = $state('');
  let notFound = $state(false);
  let now = $state(Date.now());
  let loyaltyTick = $state(0);
  let follower: Follower | undefined;
  let tick: ReturnType<typeof setInterval> | undefined;

  const base = $derived(`/api/v1/public/demo/staff/${token}`);

  onMount(() => {
    follower = follow<DemoOrderState>({
      stateUrl: base,
      streamUrl: `${base}/stream`,
      eventTypes: ['order.status', 'order.scheduled', 'order.acknowledged', 'order.eta', 'order.ring', 'presence', 'loyalty'],
      onState: (s) => {
        order = s;
        loyaltyTick++; // a status change may have added a stamp
        if (typeof s.guestsOnline === 'number') guests = s.guestsOnline;
      },
      onEvent: (type, data) => {
        if (type === 'presence') guests = (data as { presence: number }).presence;
        if (type === 'loyalty') loyaltyTick++;
      },
      onConnection: (c) => (conn = c),
      onNotFound: () => (notFound = true),
    });
    tick = setInterval(() => (now = Date.now()), 500);
  });
  onDestroy(() => {
    follower?.stop();
    clearInterval(tick);
  });

  async function set(status: DemoStatus, delaySeconds = 0) {
    busy = true;
    error = '';
    try {
      const res = await fetch(`${base}/status`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ status, delaySeconds }),
      });
      if (res.ok) {
        const s = (await res.json()) as DemoOrderState;
        if (!order || s.seq >= order.seq) order = s;
      } else if (res.status !== 409) error = m.staff.error;
    } catch {
      error = m.staff.error;
    } finally {
      busy = false;
    }
  }

  const scheduledIn = $derived(
    order?.scheduledReadyAt && order.status !== 'ready'
      ? Math.max(0, Math.ceil((Date.parse(order.scheduledReadyAt) - now) / 1000))
      : null,
  );
  const canPrepare = $derived(order?.status === 'waiting');
  const canReady = $derived(order?.status === 'waiting' || order?.status === 'preparing');
</script>

<div class="staff" class:compact data-testid="staff-panel">
  {#if notFound}
    <p role="alert">{m.staff.notFound}</p>
  {:else if order}
    <div class="head">
      <bdi class="num number" data-testid="staff-number">{order.number}</bdi>
      <span class="pill" data-status={order.status} data-testid="staff-status">{m.guest.status[order.status]}</span>
    </div>
    <p class="presence" data-online={guests > 0} data-testid="guest-presence">
      <span class="dot" aria-hidden="true"></span>{guests > 0 ? m.staff.guestOnline : m.staff.guestOffline}
    </p>
    <div class="actions">
      <button class="btn btn-secondary" disabled={!canPrepare || busy} onclick={() => set('preparing')}>{m.staff.preparing}</button>
      <button class="btn btn-primary big" disabled={!canReady || busy} onclick={() => set('ready')} data-testid="press-ready">{m.staff.ready}</button>
      <button class="btn btn-secondary" disabled={!canReady || busy || scheduledIn !== null} onclick={() => set('ready', 20)}>{m.staff.readyIn}</button>
      <button class="btn btn-secondary" disabled={order.status !== 'ready' || busy} onclick={() => set('completed')}>{m.staff.completed}</button>
    </div>
    {#if scheduledIn !== null}
      <p class="note" role="status">{fmt(m.staff.scheduled, { seconds: scheduledIn })}</p>
    {:else if canReady}
      <p class="hint">{m.staff.readyInHelp}</p>
    {/if}
    {#if order.status === 'ready'}
      <p class="ack" role="status" data-testid="ack-state" data-ack={Boolean(order.acknowledgedAt)}>
        {order.acknowledgedAt ? `✓ ${m.staff.acknowledged}` : m.staff.waitingAck}
      </p>
    {/if}
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <StaffLoyalty {m} {base} tick={loyaltyTick} />
    {#if conn === 'offline'}<p class="error" role="status">{m.guest.offline}</p>{/if}
  {/if}
</div>

<style>
  .staff {
    display: grid;
    gap: var(--s4);
    background: var(--ink);
    color: var(--white);
    border-radius: var(--r-tile);
    padding: var(--s5);
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s4);
  }
  .number {
    font-size: 64px;
    line-height: 1;
    font-weight: var(--w-display);
    letter-spacing: var(--track-display);
  }
  .pill[data-status='ready'] {
    background: var(--orange);
  }
  .presence {
    display: flex;
    align-items: center;
    gap: var(--s2);
    font-size: 15px;
    color: #d6d4ce;
  }
  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--grey);
  }
  [data-online='true'] .dot {
    background: #3ccf8e;
  }
  .actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--s3);
  }
  .actions .btn {
    min-height: 56px;
  }
  .btn-secondary {
    color: var(--white);
    border-color: #8a8a84;
  }
  .btn-secondary:hover:not([disabled]) {
    background: #2a2a28;
  }
  .big {
    font-size: 20px;
  }
  .hint,
  .note {
    font-size: 14px;
    color: #d6d4ce;
  }
  .ack {
    font-weight: var(--w-headline);
  }
  .error {
    color: #ffb4a6;
  }
  .btn[disabled] {
    opacity: 0.4;
  }
</style>
