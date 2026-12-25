<script lang="ts">
  // Guest session for a demo order (spec 08 §1.2–1.5, spec 10 §3). Owns the live order
  // connection, the unlocked sound, Wake Lock and the Ready takeover for every guest page under
  // it: the order screen, the game library and the games. So a game never stops the alert.
  import { onDestroy, onMount, untrack } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { dirOf, fmt } from '@hopsira/i18n';
  import Takeover from '$lib/components/Takeover.svelte';
  import { setReadyFavicon } from '$lib/alert';
  import { GuestSession, setSession } from '$lib/games/session.svelte';

  let { data, children } = $props();

  const session = new GuestSession(
    page.params.token ?? '',
    untrack(() => data.locale),
    untrack(() => data.m),
    untrack(() => data.g),
  );
  setSession(session);
  let rangFor = ''; // readyAt we already rang for

  const inGames = $derived(page.url.pathname.includes('/games'));

  $effect(() => {
    document.documentElement.lang = session.locale;
    document.documentElement.dir = dirOf(session.locale);
  });

  $effect(() => {
    const o = session.order;
    if (!o) return;
    if (o.status === 'ready') {
      document.title = fmt(session.m.guest.readyTabTitle, { number: o.number });
      setReadyFavicon(true);
      // Ring once per Ready, unless acknowledged or muted, and only within 2 minutes of it.
      // "Tekrar çal" on the cashier panel is a new ring: it brings the Ready card and the sound
      // back, also after "Geliyorum" or mute.
      const key = o.rungAt ?? o.readyAt ?? '';
      const fresh = key ? Date.now() - Date.parse(key) < 120_000 : false;
      if (o.rungAt && fresh && rangFor !== key) {
        session.stopRing();
        session.dismissed = false;
        session.muted = false;
      }
      if (!o.acknowledgedAt && !session.muted && fresh && rangFor !== key) {
        rangFor = key;
        session.alerter.startRinging();
        session.ringing = true;
      }
      if (o.acknowledgedAt && session.ringing) session.stopRing();
    } else {
      document.title = `${session.m.guest.order} ${o.number} · ${session.m.guest.venue}`;
      setReadyFavicon(false);
    }
  });

  // Nothing from a game may sound over the Ready alert.
  $effect(() => {
    session.sound.suspended = session.showTakeover;
  });

  const backToOrder = () => goto(session.href());

  async function coming() {
    const fromGame = inGames;
    await session.coming();
    if (fromGame) await backToOrder();
  }

  onMount(() => session.start());

  onDestroy(() => {
    session.stop();
    setReadyFavicon(false);
  });
</script>

<svelte:head>
  <meta name="description" content={`${session.m.guest.venue} · Hopsira`} />
  <meta name="robots" content="noindex" />
</svelte:head>

{@render children()}

{#if session.order && session.showTakeover}
  <Takeover
    m={session.m}
    number={session.order.number}
    pickupPoint={session.order.pickupPoint}
    reviewUrl={session.order.reviewUrl}
    ringing={session.ringing}
    kicker={inGames ? session.g.shell.readyKicker : null}
    backLabel={inGames ? session.g.shell.backToOrder : null}
    onBack={backToOrder}
    onComing={coming}
    onMute={() => session.mute()}
  />
{/if}
