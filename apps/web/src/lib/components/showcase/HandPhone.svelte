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
    <span class="glass"></span>
  </div>
  <span class="rim"></span>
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
    /* The photo is cut out, so it can cast a real shadow on whatever is behind it. */
    filter: drop-shadow(0 26px 34px rgb(20 20 60 / 0.22)) drop-shadow(0 4px 8px rgb(20 20 60 / 0.14));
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
  /* Glass over the display: a faint diagonal reflection and a dark line where it meets the bezel. */
  .glass {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: linear-gradient(118deg, rgb(255 255 255 / 0.16) 0%, rgb(255 255 255 / 0.05) 22%, rgb(255 255 255 / 0) 38%);
    box-shadow:
      inset 0 0 0 1px rgb(0 0 0 / 0.55),
      inset 0 0 6px rgb(0 0 0 / 0.22);
    pointer-events: none;
  }
  /* Light catching the metal band along the top of the phone, above where the hand holds it. */
  .rim {
    position: absolute;
    inset: 0;
    border-radius: 13.4% / 6.8%;
    box-shadow:
      inset 0 1.5px 0 rgb(255 255 255 / 0.5),
      inset 1px 0 0 rgb(255 255 255 / 0.22),
      inset -1px 0 0 rgb(255 255 255 / 0.22);
    mask-image: linear-gradient(#000 0%, #000 9%, transparent 20%);
    pointer-events: none;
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
