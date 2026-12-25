<script lang="ts">
  // Game launcher: the order bar on top, then the game. Two-player games go through the shared
  // lobby and room host; solo games run on the phone in the solo host.
  import { page } from '$app/state';
  import { gameMeta, type GameKey } from '@hopsira/games/registry';
  import OrderBar from '$lib/games/components/OrderBar.svelte';
  import SoloHost from '$lib/games/components/SoloHost.svelte';
  import VersusHost from '$lib/games/components/VersusHost.svelte';
  import { isPlayable } from '$lib/games/registry';
  import { getSession } from '$lib/games/session.svelte';

  const s = getSession();
  const key = $derived(page.params.game as GameKey);
  const meta = $derived(gameMeta(key));
  const title = $derived(s.g.games[key].title);
</script>

<svelte:head><title>{title} · Hopsira</title></svelte:head>

<OrderBar {title} />

<main class="stage" id="main" data-testid="game-stage" data-game={key}>
  {#if !isPlayable(meta)}
    <div class="soon" data-testid="game-soon">
      <h2>{s.g.shell.soonTitle}</h2>
      <p>{s.g.shell.soonSub}</p>
      <a class="btn btn-primary" href={s.href('/games')}>{s.g.shell.library}</a>
    </div>
  {:else if meta.mode === 'versus'}
    {#key key}<VersusHost game={key} />{/key}
  {:else}
    {#key key}<SoloHost game={key} />{/key}
  {/if}
</main>

<style>
  .stage {
    width: min(520px, 100%);
    margin-inline: auto;
    padding: var(--s4) var(--s4) var(--s6);
  }
  .soon {
    display: grid;
    gap: var(--s3);
    justify-items: center;
    text-align: center;
    padding: var(--s6) var(--s4);
    border-radius: var(--r-tile);
    background: var(--white);
  }
  .soon p {
    color: var(--grey);
  }
</style>
