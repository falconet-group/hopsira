<script lang="ts">
  import type { GameMeta } from '@hopsira/games';
  import { isPlayable } from '../registry';
  import { getSession } from '../session.svelte';
  import GameArt from './GameArt.svelte';

  let { meta, index = 0 }: { meta: GameMeta; index?: number } = $props();
  const s = getSession();
  const text = $derived(s.g.games[meta.key]);
  const playable = $derived(isPlayable(meta));
  const tag = $derived(meta.mode === 'versus' ? s.g.library.tagVersus : s.g.library.tagSolo);
</script>

<article class="card" class:soon={!playable} style:--i={index} data-testid="game-card" data-game={meta.key}>
  <div class="art"><GameArt game={meta.key} /></div>
  <div class="body">
    <p class="meta">
      <span class="tag" data-mode={meta.mode}>{tag}</span>
      {#if !playable}<span class="tag soon-tag">{s.g.library.soon}</span>{/if}
    </p>
    <h3>{text.title}</h3>
    <p class="desc">{text.desc}</p>
  </div>
  {#if playable}
    <a class="btn btn-primary play" href={s.href(`/games/${meta.key}`)} data-testid="play">
      {s.g.library.play}<span class="visually-hidden">: {text.title}</span>
    </a>
  {:else}
    <span class="btn play" aria-disabled="true">{s.g.library.soon}</span>
  {/if}
</article>

<style>
  .card {
    display: grid;
    grid-template-columns: 76px 1fr;
    grid-template-areas: 'art body' 'art play';
    gap: var(--s2) var(--s3);
    padding: var(--s3);
    border-radius: var(--r-tile);
    background: var(--white);
    box-shadow: var(--shadow-card);
    animation: rise 420ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
    animation-delay: calc(var(--i) * 50ms);
  }
  @keyframes rise {
    from {
      opacity: 0;
      translate: 0 12px;
    }
  }
  .art {
    grid-area: art;
    align-self: start;
  }
  .art :global(.art) {
    border-radius: 18px;
  }
  .soon .art {
    filter: grayscale(0.55);
    opacity: 0.75;
  }
  .body {
    grid-area: body;
    display: grid;
    gap: 2px;
    min-width: 0;
  }
  .meta {
    display: flex;
    gap: var(--s1);
  }
  .tag {
    padding: 2px 8px;
    border-radius: var(--r-pill);
    background: var(--ink);
    color: var(--white);
    font-size: 11px;
    font-weight: var(--w-display);
    letter-spacing: 0.04em;
  }
  .tag[data-mode='solo'] {
    background: var(--stone);
    color: var(--ink);
  }
  .soon-tag {
    background: var(--orange-tint);
    color: var(--orange-dark);
  }
  h3 {
    font-size: 18px;
  }
  .desc {
    font-size: 14px;
    line-height: 1.4;
    color: var(--grey);
  }
  .play {
    grid-area: play;
    justify-self: start;
    min-height: 44px;
    padding-inline: var(--s5);
  }
  .soon .play {
    background: var(--paper);
    color: var(--grey);
    cursor: default;
  }
</style>
