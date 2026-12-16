<script lang="ts">
  // An iPhone drawn in CSS: titanium frame, black bezel, Dynamic Island, side buttons.
  // The screen is a size container, so its content can use cqw units and scale with the phone.
  let { children }: { children?: import('svelte').Snippet } = $props();
</script>

<div class="iphone">
  <span class="key action"></span>
  <span class="key up"></span>
  <span class="key down"></span>
  <span class="key power"></span>
  <div class="frame">
    <div class="bezel">
      <div class="screen">
        {@render children?.()}
        <span class="island"></span>
      </div>
    </div>
  </div>
</div>

<style>
  .iphone {
    position: relative;
    width: 100%;
    aspect-ratio: 9 / 19.3;
    direction: ltr;
  }
  .frame {
    position: absolute;
    inset: 0;
    padding: 1.2%;
    border-radius: 17.6% / 8.2%;
    background: linear-gradient(140deg, #8a8a92 0%, #3a3a42 18%, #1d1d23 50%, #3a3a42 82%, #7b7b84 100%);
    box-shadow:
      0 2px 4px rgb(20 20 60 / 0.2),
      0 30px 60px rgb(20 20 60 / 0.22),
      inset 0 0 0 1px rgb(255 255 255 / 0.12);
  }
  .bezel {
    height: 100%;
    padding: 2.7%;
    border-radius: 16.6% / 7.7%;
    background: #050507;
  }
  .screen {
    position: relative;
    height: 100%;
    overflow: hidden;
    border-radius: 13.6% / 6.3%;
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
  .key {
    position: absolute;
    width: 1.3%;
    border-radius: 2px;
    background: linear-gradient(90deg, #2a2a31, #6d6d76);
  }
  .action,
  .up,
  .down {
    left: -0.9%;
  }
  .action {
    top: 16.5%;
    height: 3.8%;
  }
  .up {
    top: 23.5%;
    height: 7.4%;
  }
  .down {
    top: 32.6%;
    height: 7.4%;
  }
  .power {
    right: -0.9%;
    top: 27%;
    height: 11.6%;
    background: linear-gradient(270deg, #2a2a31, #6d6d76);
  }
</style>
