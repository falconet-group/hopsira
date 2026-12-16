<script lang="ts">
  // A photo of a hand holding a phone, with the live screen laid exactly over the phone's display.
  // The photo was generated (see static/img/README.md); the numbers below are the display's
  // measured place in it. The box of this component is the phone itself, so it can stand in for
  // IPhone.svelte; the hand spills out to the left, right and bottom.
  let { children }: { children?: import('svelte').Snippet } = $props();
</script>

<div class="hp">
  <img src="/img/hero-hand.webp" alt="" width="880" height="1168" decoding="async" fetchpriority="high" />
  <div class="screen">
    {@render children?.()}
    <span class="island"></span>
  </div>
</div>

<style>
  /* Photo 880 x 1168. Phone body 491 x 965 at (195, 17). Display 465 x 939 at (208, 30), radius 50. */
  .hp {
    position: relative;
    width: 100%;
    aspect-ratio: 491 / 965;
    direction: ltr;
  }
  img {
    position: absolute;
    left: -39.71%;
    top: -1.76%;
    width: 179.23%;
    max-width: none;
    height: auto;
    /* The photo's white backdrop disappears into the white card. */
    mix-blend-mode: multiply;
    /* A parent may fade the wrist out where the photo's lower edge would show. */
    mask-image: var(--hand-mask, none);
    pointer-events: none;
    user-select: none;
  }
  .screen {
    position: absolute;
    left: 2.6%;
    top: 1.3%;
    width: 94.8%;
    height: 97.4%;
    overflow: hidden;
    border-radius: 10.75% / 5.33%;
    background: var(--white);
    container-type: size;
  }
  .island {
    position: absolute;
    top: 1.7%;
    left: 50%;
    width: 30%;
    height: 4.1%;
    border-radius: 999px;
    background: #050507;
    translate: -50% 0;
  }
</style>
