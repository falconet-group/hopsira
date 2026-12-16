<script lang="ts">
  // Library artwork: one square Higgsfield illustration per game in static/assets/games/<game>/
  // (docs/games/game-design-system.md §6), 256 and 512 px WebP, a few KB each. Decorative: the
  // game's name is always written next to it, so the picture has no alt text.
  import type { GameKey } from '@hopsira/games';

  let { game, sizes = '96px' }: { game: GameKey; sizes?: string } = $props();
  const base = $derived(`/assets/games/${game}/card`);
</script>

<img
  class="art"
  data-game={game}
  src="{base}-256.webp"
  srcset="{base}-256.webp 256w, {base}-512.webp 512w"
  {sizes}
  width="256"
  height="256"
  alt=""
  decoding="async"
/>

<style>
  .art {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 1;
    object-fit: cover;
    background: #fbf3ec;
  }
</style>
