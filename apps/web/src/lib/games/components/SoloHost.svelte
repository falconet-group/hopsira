<script lang="ts">
  // Runs any one-player game. The game draws itself; the host tells it when it must stop:
  // while the Ready alert shows (spec 11 §1) and while the page is hidden (spec 11 §3).
  import { onMount, type Component } from 'svelte';
  import type { GameKey, KeyValueStore } from '@hopsira/games';
  import { SOLO_LOADERS } from '../registry';
  import { getSession } from '../session.svelte';
  import type { SoloGameProps } from '../types';

  let { game }: { game: GameKey } = $props();
  const s = getSession();

  let Board = $state<Component<SoloGameProps> | null>(null);
  let failed = $state(false);
  let hidden = $state(false);
  const blocked = $derived(s.showTakeover || hidden);

  // localStorage can be missing or blocked (private mode); the games then just keep no bests.
  const store: KeyValueStore | null = (() => {
    try {
      return typeof localStorage === 'undefined' ? null : localStorage;
    } catch {
      return null;
    }
  })();

  onMount(() => {
    const onVis = () => (hidden = document.visibilityState === 'hidden');
    onVis();
    document.addEventListener('visibilitychange', onVis);
    SOLO_LOADERS[game]?.()
      .then((m) => (Board = m.default))
      .catch(() => (failed = true));
    return () => document.removeEventListener('visibilitychange', onVis);
  });
</script>

{#if Board}
  <Board g={s.g} sound={s.sound} {blocked} {store} />
{:else if failed}
  <div class="fail" role="alert">
    <p>{s.g.shell.loadError}</p>
    <button class="btn btn-primary" onclick={() => location.reload()}>{s.g.shell.retry}</button>
  </div>
{/if}

<style>
  .fail {
    display: grid;
    gap: var(--s3);
    justify-items: center;
    padding: var(--s4);
    border-radius: 12px;
    background: var(--ink);
    color: var(--white);
    text-align: center;
  }
</style>
