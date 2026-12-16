<script lang="ts">
  // The whole platform in eight cards, each with a small moving picture. Two parts exist today;
  // the other six are planned and carry the "soon" badge, so nothing unbuilt reads as built.
  import type { Messages } from '@hopsira/i18n';
  import { reveal, tilt } from '$lib/motion';
  import { scrub } from '$lib/scroll';
  import FeatureArt, { type ArtKind } from './FeatureArt.svelte';

  let { m }: { m: Messages } = $props();
  const kinds: ArtKind[] = ['track', 'notify', 'pos', 'kds', 'loyalty', 'rewards', 'reports', 'games'];
  const LIVE = 2; // the first two cards are what works today
</script>

<section id="platform" class="platform card wrap rise" use:scrub>
  <header use:reveal>
    <p class="label eyebrow">{m.platform.eyebrow}</p>
    <h2>
      <span class="draw">{m.platform.title}</span>
      <span class="draw muted" style:--d="0.25s">{m.platform.titleMuted}</span>
    </h2>
    <p class="lead rise-in" style:--d="0.45s">{m.platform.lead}</p>
  </header>

  <ul class="grid">
    {#each m.platform.items as f, i (f.title)}
      <li class="tile lift" class:live={i < LIVE} use:reveal={{ delay: (i % 3) * 90 }} use:tilt data-testid="feature-{kinds[i]}">
        <div class="pic"><FeatureArt kind={kinds[i] ?? 'track'} {m} /></div>
        <div class="txt">
          <span class="pill state" class:on={i < LIVE}>{i < LIVE ? m.platform.live : m.soon.badge}</span>
          <h3>{f.title}</h3>
          <p>{f.text}</p>
        </div>
      </li>
    {/each}
  </ul>
</section>

<style>
  .platform {
    padding: var(--s7) var(--s6) var(--s6);
    display: grid;
    gap: var(--s6);
  }
  header {
    display: grid;
    gap: var(--s3);
    justify-items: center;
    text-align: center;
  }
  .eyebrow {
    color: var(--orange-dark);
  }
  h2 {
    font-size: clamp(32px, 5.2vw, 68px);
    font-weight: 600;
    letter-spacing: -0.045em;
    line-height: 1.08;
  }
  h2 span {
    display: block;
  }
  .muted {
    color: #8e8fa8;
  }
  .lead {
    max-width: 58ch;
    color: var(--grey);
  }
  .grid {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: var(--s4);
  }
  .tile {
    grid-column: span 2;
    display: grid;
    grid-template-rows: 150px 1fr;
    gap: var(--s4);
    padding: var(--s3) var(--s3) var(--s5);
    border-radius: 28px;
    border: 1px solid var(--line);
    background: var(--white);
  }
  .tile.live {
    grid-column: span 3;
    grid-template-rows: 190px 1fr;
  }
  .txt {
    display: grid;
    gap: var(--s2);
    align-content: start;
    justify-items: start;
    padding-inline: var(--s3);
  }
  h3 {
    font-size: 19px;
    letter-spacing: -0.02em;
  }
  .txt p {
    color: var(--grey);
    font-size: 15px;
  }
  .state {
    background: var(--orange-tint);
    font-size: 12px;
    padding: 3px 10px;
  }
  .state.on {
    background: var(--ink);
    color: var(--white);
  }
  @media (max-width: 900px) {
    .platform {
      padding: var(--s6) var(--s4) var(--s4);
    }
    .grid {
      grid-template-columns: repeat(2, 1fr);
      gap: var(--s3);
    }
    .tile,
    .tile.live {
      grid-column: span 1;
      grid-template-rows: 140px 1fr;
    }
  }
  /* Phone: one card per row, picture beside the words. */
  @media (max-width: 560px) {
    .grid {
      grid-template-columns: 1fr;
    }
    .tile,
    .tile.live {
      grid-template-rows: none;
      grid-template-columns: 116px 1fr;
      align-items: stretch;
      gap: var(--s3);
      padding: var(--s3);
      border-radius: 22px;
    }
    .pic {
      font-size: 11px;
    }
    .txt {
      padding-inline: 0;
      padding-block: var(--s1);
    }
    h3 {
      font-size: 17px;
    }
    .txt p {
      font-size: 14px;
    }
  }
</style>
