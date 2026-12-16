<script lang="ts">
  // The one-word logo from brand/logo (never redrawn, never paired with a separate h icon).
  import color from '../../../../../brand/logo/hopsira-logo-color.svg?raw';
  let { height = 28 }: { height?: number } = $props();
</script>

<span class="logo" style:height="{height}px">{@html color}</span>

<style>
  .logo {
    display: inline-flex;
    direction: ltr;
  }
  .logo :global(svg) {
    height: 100%;
    width: auto;
  }
</style>
