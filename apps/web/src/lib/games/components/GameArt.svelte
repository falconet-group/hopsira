<script lang="ts">
  // Library artwork drawn in code: no image downloads, sharp on every screen, brand colours.
  // Approved Higgsfield art can replace a tile later (docs/games/game-design-system.md §6).
  import type { GameKey } from '@hopsira/games';

  let { game }: { game: GameKey } = $props();

  const O = '#ff5a20';
  const N = '#14143c';
  const W = '#ffffff';
  const T = '#ffe8de';
</script>

<svg viewBox="0 0 96 96" aria-hidden="true" class="art" data-game={game}>
  {#if game === 'tic-tac-toe'}
    <rect width="96" height="96" rx="22" fill={T} />
    <g stroke={N} stroke-width="4" stroke-linecap="round" opacity="0.25">
      <path d="M38 18v60M58 18v60M18 38h60M18 58h60" />
    </g>
    <path d="M22 22l12 12M34 22L22 34" stroke={O} stroke-width="6" stroke-linecap="round" />
    <path d="M42 42l12 12M54 42L42 54" stroke={O} stroke-width="6" stroke-linecap="round" />
    <circle cx="68" cy="28" r="7" fill="none" stroke={N} stroke-width="5" />
    <circle cx="28" cy="68" r="7" fill="none" stroke={N} stroke-width="5" />
    <path d="M62 62l12 12M74 62L62 74" stroke={O} stroke-width="6" stroke-linecap="round" />
    <path d="M20 20L76 76" stroke={O} stroke-width="3" stroke-linecap="round" opacity="0.5" />
  {:else if game === 'four-in-a-row'}
    <rect width="96" height="96" rx="22" fill={N} />
    {#each [0, 1, 2, 3] as r (r)}
      {#each [0, 1, 2, 3] as c (c)}
        {@const v = [[0, 0, 0, 0], [0, 0, 2, 0], [0, 1, 1, 2], [1, 2, 1, 1]][r]![c]}
        <circle
          cx={21 + c * 18}
          cy={21 + r * 18}
          r="7"
          fill={v === 1 ? O : v === 2 ? W : 'rgb(255 255 255 / 0.14)'}
        />
      {/each}
    {/each}
    <circle cx="57" cy="21" r="7" fill={O} class="bob" />
  {:else if game === 'snake-and-ladders'}
    <rect width="96" height="96" rx="22" fill={T} />
    {#each [0, 1, 2, 3] as r (r)}
      {#each [0, 1, 2, 3] as c (c)}
        {#if (r + c) % 2 === 0}<rect x={12 + c * 18} y={12 + r * 18} width="18" height="18" fill={W} />{/if}
      {/each}
    {/each}
    <g stroke={N} stroke-width="3.5" stroke-linecap="round">
      <path d="M26 80L44 24M38 82L56 26" />
      <path d="M31 66l11 3M35 53l11 3M39 40l11 3" />
    </g>
    <path d="M70 22c-14 6 8 18-6 28s-12 16-4 26" fill="none" stroke={O} stroke-width="6" stroke-linecap="round" />
    <circle cx="70" cy="22" r="5" fill={O} />
  {:else if game === 'dots-and-boxes'}
    <rect width="96" height="96" rx="22" fill={W} />
    <rect x="22" y="22" width="26" height="26" rx="3" fill={O} opacity="0.9" />
    <rect x="48" y="48" width="26" height="26" rx="3" fill={N} opacity="0.85" />
    <g stroke={N} stroke-width="3.5" stroke-linecap="round">
      <path d="M22 22h26v26H22zM48 48h26v26M48 48v26h26M74 22v26" />
    </g>
    {#each [22, 48, 74] as y (y)}
      {#each [22, 48, 74] as x (x)}<circle cx={x} cy={y} r="5" fill={N} />{/each}
    {/each}
  {:else if game === 'snake'}
    <rect width="96" height="96" rx="22" fill={N} />
    <path d="M18 70h28V44h32" fill="none" stroke={W} stroke-width="10" stroke-linejoin="round" stroke-linecap="round" opacity="0.9" />
    <circle cx="78" cy="44" r="8" fill={O} />
    <circle cx="74" cy="22" r="4.5" fill={O} opacity="0.7" class="bob" />
  {:else if game === '2048'}
    <rect width="96" height="96" rx="22" fill={N} />
    <rect x="14" y="14" width="32" height="32" rx="8" fill={T} />
    <rect x="50" y="14" width="32" height="32" rx="8" fill="#ffc2a8" />
    <rect x="14" y="50" width="32" height="32" rx="8" fill="#ff8a5c" />
    <rect x="50" y="50" width="32" height="32" rx="8" fill={O} />
    <g font-family="Manrope, system-ui, sans-serif" font-weight="800" text-anchor="middle" fill={N}>
      <text x="30" y="36" font-size="16">2</text>
      <text x="66" y="36" font-size="16">4</text>
      <text x="30" y="72" font-size="16">8</text>
      <text x="66" y="71" font-size="10.5" fill={W}>2048</text>
    </g>
  {:else if game === 'memory-match'}
    <rect width="96" height="96" rx="22" fill={T} />
    <g transform="rotate(-8 34 50)">
      <rect x="16" y="24" width="36" height="50" rx="8" fill={N} />
      <circle cx="34" cy="49" r="7" fill={O} />
      <circle cx="34" cy="49" r="13" fill="none" stroke={W} stroke-width="2" opacity="0.4" />
    </g>
    <g transform="rotate(8 62 48)">
      <rect x="44" y="22" width="36" height="50" rx="8" fill={W} stroke={N} stroke-width="3" />
      <path d="M62 36l9 16H53z" fill={O} />
    </g>
  {:else if game === 'minesweeper'}
    <rect width="96" height="96" rx="22" fill={W} />
    {#each [0, 1, 2] as r (r)}
      {#each [0, 1, 2] as c (c)}
        <rect x={16 + c * 22} y={16 + r * 22} width="20" height="20" rx="5" fill={(r + c) % 3 === 0 ? N : '#e8e8f0'} />
      {/each}
    {/each}
    <g font-family="Manrope, system-ui, sans-serif" font-weight="800" font-size="13" text-anchor="middle">
      <text x="48" y="31" fill={N}>1</text>
      <text x="26" y="53" fill={O}>2</text>
      <text x="70" y="75" fill={N}>1</text>
    </g>
    <path d="M65 26v16M65 26l9 4-9 4" stroke={O} stroke-width="3" fill={O} stroke-linejoin="round" />
  {/if}
</svg>

<style>
  .art {
    display: block;
    width: 100%;
    height: auto;
  }
  .bob {
    animation: bob 2.4s ease-in-out infinite;
  }
  @keyframes bob {
    50% {
      translate: 0 -3px;
    }
  }
</style>
