<script lang="ts">
  // Guest page for a demo order (spec 08 §1.2–1.5, spec 10 §3).
  import { onDestroy, onMount, untrack } from 'svelte';
  import { page } from '$app/state';
  import type { DemoOrderState } from '@hopsira/contracts';
  import { dirOf, fmt, intlTag, loadMessages, type Locale } from '@hopsira/i18n';
  import { follow, type ConnectionStatus, type Follower } from '@hopsira/realtime-client';
  import LangSwitcher from '$lib/components/LangSwitcher.svelte';
  import Takeover from '$lib/components/Takeover.svelte';
  import TrackingCard from '$lib/components/TrackingCard.svelte';
  import { Alerter, isIos, setReadyFavicon } from '$lib/alert';
  import { homeHref } from '$lib/i18n';

  let { data } = $props();
  const token = page.params.token ?? '';
  const base = `/api/v1/public/demo/guest/${token}`;

  let locale = $state<Locale>(untrack(() => data.locale));
  let m = $state(untrack(() => data.m));
  let order = $state<DemoOrderState | null>(null);
  let conn = $state<ConnectionStatus>('connecting');
  let notFound = $state(false);
  let unlocked = $state(false);
  let wakeOn = $state(false);
  let ringing = $state(false);
  let muted = $state(false);
  let dismissed = $state(false); // closed by "Geliyorum", before the server confirms
  let now = $state(Date.now());
  let ios = $state(false);

  const alerter = new Alerter();
  let follower: Follower | undefined;
  let tick: ReturnType<typeof setInterval> | undefined;
  let rangFor = ''; // readyAt we already rang for

  $effect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dirOf(locale);
  });

  $effect(() => {
    const o = order;
    if (!o) return;
    if (o.status === 'ready') {
      document.title = fmt(m.guest.readyTabTitle, { number: o.number });
      setReadyFavicon(true);
      // Ring once per Ready, unless acknowledged or muted, and only within 2 minutes of it.
      const fresh = o.readyAt ? Date.now() - Date.parse(o.readyAt) < 120_000 : false;
      if (!o.acknowledgedAt && !muted && fresh && rangFor !== o.readyAt) {
        rangFor = o.readyAt ?? '';
        alerter.startRinging();
        ringing = true;
      }
      if (o.acknowledgedAt && ringing) stopRing();
    } else {
      document.title = `${m.guest.order} ${o.number} · ${m.guest.venue}`;
      setReadyFavicon(false);
    }
  });

  function stopRing() {
    alerter.stopRinging();
    ringing = false;
  }

  async function unlock() {
    const r = await alerter.unlock();
    unlocked = r.sound;
    wakeOn = r.wake;
  }

  // Closes the Ready card at once. keepalive lets the request finish while the review tab opens.
  async function coming() {
    dismissed = true;
    stopRing();
    const res = await fetch(`${base}/ack`, { method: 'POST', keepalive: true }).catch(() => null);
    if (res?.ok) order = (await res.json()) as DemoOrderState;
    else if (res?.status !== 409) dismissed = false; // not recorded: bring the card back to try again
  }

  function mute() {
    muted = true;
    stopRing();
  }

  const onVisible = async () => {
    if (document.visibilityState === 'visible') wakeOn = await alerter.resume();
  };

  onMount(() => {
    ios = isIos();
    follower = follow<DemoOrderState>({
      stateUrl: base,
      streamUrl: `${base}/stream`,
      eventTypes: ['order.status', 'order.scheduled', 'order.acknowledged'],
      onState: (s) => (order = s),
      onConnection: (c) => (conn = c),
      onNotFound: () => (notFound = true),
    });
    tick = setInterval(() => (now = Date.now()), 1000);
    document.addEventListener('visibilitychange', onVisible);
  });

  onDestroy(() => {
    follower?.stop();
    clearInterval(tick);
    alerter.release();
    setReadyFavicon(false);
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisible);
  });

  const showTakeover = $derived(order?.status === 'ready' && !order.acknowledgedAt && !dismissed);
  const etaAt = $derived(order ? Date.parse(order.createdAt) + order.etaSeconds * 1000 : 0);
  const etaText = $derived(
    order && order.status !== 'ready' && order.status !== 'completed'
      ? fmt(m.guest.eta, {
          time: new Intl.DateTimeFormat(intlTag(locale), { hour: '2-digit', minute: '2-digit' }).format(etaAt),
        })
      : null,
  );
  const fraction = $derived(order ? Math.max(0, etaAt - now) / (order.etaSeconds * 1000) : 1);
  const pickLang = async (l: Locale) => {
    m = await loadMessages(l);
    locale = l;
    const u = new URL(location.href);
    u.searchParams.set('lang', l);
    history.replaceState(history.state, '', u);
  };
</script>

<svelte:head>
  <meta name="description" content={m.guest.demoBanner} />
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="page">
  <header>
    <span class="banner">{m.guest.demoBanner}</span>
    <LangSwitcher {locale} label={m.langLabel} hrefFor={(l) => `?lang=${l}`} onpick={pickLang} />
  </header>

  <main id="main">
    {#if notFound}
      <div class="box" role="alert">
        <p>{m.guest.notFound}</p>
        <a class="btn btn-primary" href="{homeHref(locale)}#demo">{m.guest.tryAgain}</a>
      </div>
    {:else if order?.status === 'completed'}
      <div class="box thanks" data-testid="thanks">
        <h1>{m.guest.thanks}</h1>
        {#if order.reviewUrl}
          <a class="btn btn-primary" href={order.reviewUrl} target="_blank" rel="noopener noreferrer" data-testid="review"
            >{m.guest.review}</a
          >
        {:else}
          <p class="tip" data-testid="review-demo">{m.guest.reviewDemoThanks}</p>
        {/if}
        <p>{m.guest.thanksSub}</p>
        <a class="btn btn-secondary" href="{homeHref(locale)}#contact">{m.nav.cta}</a>
      </div>
    {:else if order}
      <TrackingCard {m} number={order.number} status={order.status} {etaText} {fraction}>
        {#if unlocked}
          <p class="unlocked" role="status" data-testid="sound-on">✓ {wakeOn ? m.guest.unlocked : m.guest.unlockedNoWake}</p>
        {:else}
          <button class="btn btn-primary unlock" onclick={unlock} data-testid="unlock">
            <span class="u1">{m.guest.unlock}</span>
            <span class="u2">{m.guest.unlockSub}</span>
          </button>
        {/if}
        {#if ios}<p class="tip">{m.guest.iphoneTip}</p>{/if}
        {#if order.status === 'ready' && !showTakeover}
          <p class="unlocked" role="status" data-testid="ack">✓ {m.guest.acknowledged}</p>
          {#if order.reviewUrl}
            <a class="btn btn-primary" href={order.reviewUrl} target="_blank" rel="noopener noreferrer" data-testid="review"
              >{m.guest.review}</a
            >
          {:else}
            <p class="tip" data-testid="review-demo">{m.guest.reviewDemo}</p>
          {/if}
        {/if}
      </TrackingCard>
    {/if}
    {#if conn === 'offline' && !notFound}
      <p class="offline" role="status">{m.guest.offline}</p>
    {/if}
  </main>

  <footer>{m.guest.with}</footer>
</div>

{#if order && showTakeover}
  <Takeover
    {m}
    number={order.number}
    pickupPoint={order.pickupPoint}
    reviewUrl={order.reviewUrl}
    {ringing}
    onComing={coming}
    onMute={mute}
  />
{/if}

<style>
  .page {
    min-height: 100dvh;
    display: grid;
    grid-template-rows: auto 1fr auto;
    gap: var(--s4);
    width: min(480px, 100%);
    margin-inline: auto;
    padding: var(--s3) var(--s4) var(--s4);
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .banner {
    font-size: 13px;
    font-weight: var(--w-label);
    color: var(--grey);
  }
  main {
    display: grid;
    align-content: start;
    gap: var(--s4);
  }
  .unlock {
    display: grid;
    gap: 2px;
    min-height: 72px;
    width: 100%;
    border-radius: 18px;
    padding: var(--s3);
  }
  .u1 {
    font-size: 20px;
  }
  .u2 {
    font-size: 15px;
    font-weight: var(--w-label);
  }
  .unlocked {
    color: var(--success);
    font-weight: var(--w-headline);
  }
  .tip {
    font-size: 14px;
    color: var(--grey);
  }
  .box {
    background: var(--white);
    border-radius: var(--r-tile);
    padding: var(--s5);
    display: grid;
    gap: var(--s4);
    justify-items: center;
    text-align: center;
  }
  .thanks h1 {
    font-size: 40px;
    font-weight: var(--w-display);
  }
  .offline {
    background: var(--ink);
    color: var(--white);
    padding: var(--s3) var(--s4);
    border-radius: 12px;
    text-align: center;
  }
  footer {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--s2);
    font-size: 13px;
    color: var(--grey);
  }
</style>
