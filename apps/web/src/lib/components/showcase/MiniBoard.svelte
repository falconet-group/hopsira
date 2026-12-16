<script lang="ts">
  // A Four in a Row position for the phone illustration. Not a playable game (games are phase 3).
  // 0 empty, 1 the guest (brand colour), 2 the opponent (white). The last guest disc drops in.
  const rows = [
    [0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 3, 0, 0, 0],
    [0, 0, 2, 1, 0, 0, 0],
    [0, 1, 1, 2, 2, 0, 0],
    [2, 1, 2, 1, 1, 2, 0],
  ];
</script>

<div class="board" aria-hidden="true">
  {#each rows as row, r (r)}
    {#each row as cell, c (c)}
      <span class="hole" data-v={cell}></span>
    {/each}
  {/each}
</div>

<style>
  .board {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 2.6cqw;
    padding: 3.6cqw;
    border-radius: 6cqw;
    background: var(--brand-dark, var(--ink));
    direction: ltr;
  }
  .hole {
    aspect-ratio: 1;
    border-radius: 50%;
    background: rgb(255 255 255 / 0.14);
  }
  .hole[data-v='1'],
  .hole[data-v='3'] {
    background: var(--brand);
  }
  .hole[data-v='2'] {
    background: var(--white);
  }
  .hole[data-v='3'] {
    animation: drop 3.2s cubic-bezier(0.3, 0, 0.6, 1) infinite;
  }
  @keyframes drop {
    0%,
    12% {
      translate: 0 -340%;
      opacity: 0;
    }
    14% {
      opacity: 1;
    }
    34% {
      translate: 0 0;
    }
    40% {
      translate: 0 -14%;
    }
    46%,
    100% {
      translate: 0 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .hole[data-v='3'] {
      animation: none;
    }
  }
</style>
