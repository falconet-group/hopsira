<script lang="ts">
  // Game library inside the guest page: two-player games first, then solo games.
  import LangSwitcher from '$lib/components/LangSwitcher.svelte';
  import GameCard from '$lib/games/components/GameCard.svelte';
  import OrderBar from '$lib/games/components/OrderBar.svelte';
  import { soloGames, versusGames } from '$lib/games/registry';
  import { getSession } from '$lib/games/session.svelte';

  const s = getSession();
</script>

<svelte:head><title>{s.g.library.title} · Hopsira</title></svelte:head>

<OrderBar />

<main class="library" id="main" data-testid="game-library">
  <div class="head">
    <div>
      <h1>{s.g.library.title}</h1>
      <p class="sub">{s.g.library.sub}</p>
    </div>
    <LangSwitcher locale={s.locale} label={s.m.langLabel} hrefFor={(l) => `?lang=${l}`} onpick={(l) => s.pickLang(l)} />
  </div>

  <section aria-labelledby="versus-h">
    <h2 id="versus-h" class="label">{s.g.library.versus}</h2>
    <div class="grid">
      {#each versusGames as meta, i (meta.key)}<GameCard {meta} index={i} />{/each}
    </div>
  </section>

  <section aria-labelledby="solo-h">
    <h2 id="solo-h" class="label">{s.g.library.solo}</h2>
    <div class="grid">
      {#each soloGames as meta, i (meta.key)}<GameCard {meta} index={i + 4} />{/each}
    </div>
  </section>
</main>

<style>
  .library {
    width: min(560px, 100%);
    margin-inline: auto;
    padding: var(--s4) var(--s4) var(--s7);
    display: grid;
    gap: var(--s5);
  }
  .head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--s3);
  }
  h1 {
    font-size: 34px;
    font-weight: var(--w-display);
    letter-spacing: var(--track-display);
  }
  .sub {
    margin-top: var(--s1);
    color: var(--grey);
    font-size: 15px;
  }
  section {
    display: grid;
    gap: var(--s3);
  }
  h2 {
    color: var(--grey);
  }
  .grid {
    display: grid;
    gap: var(--s3);
  }
  @media (min-width: 520px) {
    .grid {
      grid-template-columns: 1fr 1fr;
    }
  }
</style>
