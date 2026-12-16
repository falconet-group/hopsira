<script lang="ts">
  // The venue's logo, top left of every screen. The official file when one is set in
  // lib/showcase.ts; until then the name as heavy italic text. No logo artwork is drawn here.
  import { SHOWCASE_BRAND, type ShowcaseBrand } from '$lib/showcase';

  let { brand = SHOWCASE_BRAND }: { brand?: ShowcaseBrand } = $props();
</script>

{#if brand.logo}
  <img class="bm" src={brand.logo} alt="" />
{:else}
  <span class="bm text">{brand.name}</span>
{/if}

<style>
  .bm {
    display: block;
    height: 9.5cqw;
    width: auto;
  }
  .text {
    height: auto;
    font-family: var(--venue-font);
    font-size: 11cqw;
    font-weight: 800;
    font-style: italic;
    line-height: 0.9;
    letter-spacing: -0.01em;
    color: var(--brand-dark);
    direction: ltr;
    /* Three short stripes under the name, from the venue's stripe pattern. */
    padding-bottom: 1.6cqw;
    background: repeating-linear-gradient(90deg, var(--brand) 0 2.4cqw, transparent 2.4cqw 3.6cqw) 0 100% / 9.6cqw 1cqw no-repeat;
  }
</style>
