<script lang="ts">
  // The one-word logo from brand/logo (never redrawn, never paired with a separate h icon).
  import color from '../../../../../brand/logo/hopsira-logo-color.svg?raw';
  // `fluid` fills the width of its box instead of taking a fixed height (the big footer wordmark).
  let { height = 28, fluid = false }: { height?: number; fluid?: boolean } = $props();
</script>

<span class="logo" class:fluid style:height={fluid ? undefined : `${height}px`}>{@html color}</span>

<style>
  .logo {
    display: inline-flex;
    direction: ltr;
  }
  .logo :global(svg) {
    height: 100%;
    width: auto;
  }
  .logo.fluid {
    display: block;
  }
  .logo.fluid :global(svg) {
    width: 100%;
    height: auto;
    display: block;
  }
</style>
