<script lang="ts" module>
  export type ArtKind = 'track' | 'notify' | 'pos' | 'kds' | 'loyalty' | 'rewards' | 'reports' | 'games';
</script>

<script lang="ts">
  // Small moving pictures for the platform cards. They are drawings of how each part works or
  // will work, not screenshots: the card they sit in says whether the part exists today.
  // Each loop is six seconds, uses only transform and opacity, and stops for reduced motion.
  import type { Messages } from '@hopsira/i18n';
  import ArtNext from './ArtNext.svelte';
  import ArtToday from './ArtToday.svelte';

  let { kind, m }: { kind: ArtKind; m: Messages } = $props();
</script>

{#if kind === 'track' || kind === 'notify' || kind === 'pos' || kind === 'kds'}
  <ArtToday {kind} {m} />
{:else}
  <ArtNext {kind} />
{/if}
