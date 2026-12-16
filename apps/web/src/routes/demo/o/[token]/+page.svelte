<script lang="ts">
  // The order screen of the guest page. State and the Ready alert live in the layout.
  import LangSwitcher from '$lib/components/LangSwitcher.svelte';
  import TrackingCard from '$lib/components/TrackingCard.svelte';
  import GameArt from '$lib/games/components/GameArt.svelte';
  import { getSession } from '$lib/games/session.svelte';
  import { homeHref } from '$lib/i18n';

  const s = getSession();
  const m = $derived(s.m);
  const showGames = $derived(s.order && s.order.status !== 'completed');
</script>

<div class="page">
  <header>
    <span class="banner">{m.guest.demoBanner}</span>
    <LangSwitcher locale={s.locale} label={m.langLabel} hrefFor={(l) => `?lang=${l}`} onpick={(l) => s.pickLang(l)} />
  </header>

  <main id="main">
    {#if s.notFound}
      <div class="box" role="alert">
        <p>{m.guest.notFound}</p>
        <a class="btn btn-primary" href="{homeHref(s.locale)}#demo">{m.guest.tryAgain}</a>
      </div>
    {:else if s.order?.status === 'completed'}
      <div class="box thanks" data-testid="thanks">
        <h1>{m.guest.thanks}</h1>
        {#if s.order.reviewUrl}
          <a class="btn btn-primary" href={s.order.reviewUrl} target="_blank" rel="noopener noreferrer" data-testid="review"
            >{m.guest.review}</a
          >
        {:else}
          <p class="tip" data-testid="review-demo">{m.guest.reviewDemoThanks}</p>
        {/if}
        <p>{m.guest.thanksSub}</p>
        <a class="btn btn-secondary" href="{homeHref(s.locale)}#contact">{m.nav.cta}</a>
      </div>
    {:else if s.order}
      <TrackingCard {m} number={s.order.number} status={s.order.status} etaText={s.etaText} fraction={s.fraction}>
        {#if s.unlocked}
          <p class="unlocked" role="status" data-testid="sound-on">✓ {s.wakeOn ? m.guest.unlocked : m.guest.unlockedNoWake}</p>
        {:else}
          <button class="btn btn-primary unlock" onclick={() => s.unlock()} data-testid="unlock">
            <span class="u1">{m.guest.unlock}</span>
            <span class="u2">{m.guest.unlockSub}</span>
          </button>
        {/if}
        {#if s.ios}<p class="tip">{m.guest.iphoneTip}</p>{/if}
        {#if s.order.status === 'ready' && !s.showTakeover}
          <p class="unlocked" role="status" data-testid="ack">✓ {m.guest.acknowledged}</p>
          {#if s.order.reviewUrl}
            <a class="btn btn-primary" href={s.order.reviewUrl} target="_blank" rel="noopener noreferrer" data-testid="review"
              >{m.guest.review}</a
            >
          {:else}
            <p class="tip" data-testid="review-demo">{m.guest.reviewDemo}</p>
          {/if}
        {/if}
      </TrackingCard>
    {/if}

    {#if showGames}
      <a class="games" href={s.href('/games')} data-testid="open-games">
        <span class="arts" aria-hidden="true">
          <GameArt game="tic-tac-toe" sizes="40px" />
          <GameArt game="four-in-a-row" sizes="40px" />
          <GameArt game="2048" sizes="40px" />
        </span>
        <span class="copy">
          <strong>{s.g.library.entryTitle}</strong>
          <span>{s.g.library.entrySub}</span>
        </span>
        <span class="go" aria-hidden="true">›</span>
      </a>
    {/if}

    {#if s.conn === 'offline' && !s.notFound}
      <p class="offline" role="status">{m.guest.offline}</p>
    {/if}
  </main>

  <footer>{m.guest.with}</footer>
</div>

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
  .games {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: var(--s3);
    padding: var(--s3) var(--s4);
    border-radius: var(--r-tile);
    background: var(--ink);
    color: var(--white);
    text-decoration: none;
    transition: transform 120ms ease;
  }
  .games:active {
    transform: scale(0.98);
  }
  .arts {
    display: flex;
  }
  .arts :global(.art) {
    width: 40px;
    height: 40px;
    border-radius: 12px;
    box-shadow: 0 0 0 2px var(--ink);
  }
  .arts :global(.art + .art) {
    margin-inline-start: -12px;
  }
  .copy {
    display: grid;
    gap: 2px;
    font-size: 14px;
    color: rgb(255 255 255 / 0.75);
  }
  .copy strong {
    font-size: 17px;
    color: var(--white);
  }
  .go {
    font-size: 28px;
    line-height: 1;
    color: var(--orange);
  }
  :global([dir='rtl']) .go {
    transform: scaleX(-1);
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
