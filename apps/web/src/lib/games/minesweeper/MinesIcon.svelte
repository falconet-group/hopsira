<script lang="ts">
  // The two Minesweeper pictures, drawn to match the game's card art: an orange flag on a
  // light pole, and a round navy mine with spikes.
  let { kind, size = '62%' }: { kind: 'flag' | 'mine'; size?: string } = $props();
</script>

<svg viewBox="0 0 24 24" aria-hidden="true" style:width={size} style:height={size}>
  {#if kind === 'flag'}
    <path d="M8 3.5v16M5 20h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
    <path d="M9 4l10 4.2L9 12.4z" fill="var(--orange)" />
  {:else}
    <path
      d="M12 3v3.5M12 17.5V21M3 12h3.5M17.5 12H21M5.6 5.6l2.5 2.5M15.9 15.9l2.5 2.5M18.4 5.6l-2.5 2.5M8.1 15.9l-2.5 2.5"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
    />
    <circle cx="12" cy="12" r="5.6" fill="currentColor" />
    <circle cx="10.2" cy="10.2" r="1.5" fill="var(--white)" />
  {/if}
</svg>
