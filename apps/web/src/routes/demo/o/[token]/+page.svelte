<script lang="ts">
  // The order screen of the guest page. State and the Ready alert live in the layout.
  import LangSwitcher from '$lib/components/LangSwitcher.svelte';
  import LoyaltyPanel from '$lib/components/LoyaltyPanel.svelte';
  import TrackingCard from '$lib/components/TrackingCard.svelte';
  import ReviewStars from '$lib/components/ReviewStars.svelte';
  import GameArt from '$lib/games/components/GameArt.svelte';
  import { isPlayable } from '$lib/games/registry';
  import { getSession } from '$lib/games/session.svelte';
  import { GAMES } from '@hopsira/games';
  import { homeHref } from '$lib/i18n';

  const s = getSession();
  const m = $derived(s.m);
  const showGames = $derived(s.order && s.order.status !== 'completed');
  /** Games that can be played now, one tap from the order screen; the library lists all of them. */
  const ready = GAMES.filter(isPlayable);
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
          <a class="btn btn-primary rv" href={s.order.reviewUrl} target="_blank" rel="noopener noreferrer" data-testid="review"
            >{m.guest.review}<ReviewStars /></a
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
            <a class="btn btn-primary rv" href={s.order.reviewUrl} target="_blank" rel="noopener noreferrer" data-testid="review"
              >{m.guest.review}<ReviewStars /></a
            >
          {:else}
            <p class="tip" data-testid="review-demo">{m.guest.reviewDemo}</p>
          {/if}
        {/if}
      </TrackingCard>
    {/if}

    {#if s.order && s.reduced}
      <p class="reduced" data-testid="reduced-note">{m.venue.reduced}</p>
    {:else if s.order}
      <LoyaltyPanel {s} />
    {/if}

    {#if showGames}
      <a class="games" href={s.href('/games')} data-testid="open-games">
        <span class="arts" aria-hidden="true">
          <GameArt game="four-in-a-row" sizes="40px" />
          <GameArt game="snake" sizes="40px" />
          <GameArt game="dots-and-boxes" sizes="40px" />
        </span>
        <span class="copy">
          <strong>{s.g.library.entryTitle}</strong>
          <span>{s.g.library.entrySub}</span>
        </span>
        <span class="go" aria-hidden="true">›</span>
      </a>
      <nav class="quick" aria-label={s.g.library.entryTitle} data-testid="quick-games">
        {#each ready as game (game.key)}
          <a href={s.href(`/games/${game.key}`)} data-testid="quick-game" data-game={game.key}>
            <GameArt game={game.key} sizes="64px" />
            <span>{s.g.games[game.key].title}</span>
          </a>
        {/each}
      </nav>
    {/if}

    {#if s.conn === 'offline' && !s.notFound}
      <p class="offline" role="status">{m.guest.offline}</p>
    {/if}
  </main>

  <footer data-testid="guest-powered"><img src="/brands/hopsira-logo.svg" alt="Hopsira" height="18" /><span>Powered by <b>TheFalconetGroup</b></span></footer>
</div>

<style>
  .rv {
    flex-direction: column;
    gap: 3px;
    padding-block: 9px;
  }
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
  .reduced {
    text-align: center;
    font-size: 15px;
    color: var(--grey);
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
  /* One row of the ready games; it scrolls sideways when they do not fit. */
  .quick {
    display: flex;
    gap: var(--s2);
    overflow-x: auto;
    scroll-snap-type: x mandatory;
    margin-top: calc(var(--s2) * -1);
    padding: var(--s1) 2px var(--s2);
  }
  .quick a {
    flex: 0 0 84px;
    display: grid;
    justify-items: center;
    align-content: start;
    gap: var(--s1);
    padding: var(--s2) var(--s1);
    border-radius: var(--r-tile);
    background: var(--white);
    box-shadow: var(--shadow-card);
    color: var(--ink);
    font-size: 12px;
    font-weight: var(--w-label);
    line-height: 1.2;
    text-align: center;
    text-decoration: none;
    scroll-snap-align: start;
  }
  .quick a:active {
    transform: scale(0.97);
  }
  .quick :global(.art) {
    width: 64px;
    height: 64px;
    border-radius: 14px;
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
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--s2);
    font-size: 13px;
    color: var(--grey);
  }
</style>
