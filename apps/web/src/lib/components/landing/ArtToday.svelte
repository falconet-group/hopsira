<script lang="ts">
  // Moving pictures for the order, alert, till and kitchen cards (see FeatureArt.svelte).
  import type { Messages } from '@hopsira/i18n';
  import { SHOWCASE_BRAND as brand } from '$lib/showcase';

  let { kind, m }: { kind: 'track' | 'notify' | 'pos' | 'kds'; m: Messages } = $props();
  const no = brand.orderNumber;
</script>

<div class="art {kind}" aria-hidden="true">
  {#if kind === 'track'}
    <div class="ocard">
      <b class="no"><bdi>{no}</bdi></b>
      <span class="st">
        <i class="s1">{m.platform.preparing}</i>
        <i class="s2">{m.platform.ready}</i>
      </span>
      <span class="bar"><i></i></span>
    </div>
  {:else if kind === 'notify'}
    <div class="ptop">
      <span class="island"></span>
      <div class="banner">
        <svg viewBox="0 0 24 24"><path d="M12 3a6 6 0 0 0-6 6v3.6L4.3 16a1 1 0 0 0 .9 1.5h13.6a1 1 0 0 0 .9-1.5L18 12.6V9a6 6 0 0 0-6-6Zm-2.2 16a2.3 2.3 0 0 0 4.4 0Z" /></svg>
        <span><b><bdi>{no}</bdi></b> {m.guest.readyTitle}</span>
      </div>
    </div>
  {:else if kind === 'pos'}
    <div class="screen">
      {#each [0, 1, 2] as i (i)}
        <span class="row" style:--i={i}><i></i><i class="amt"></i></span>
      {/each}
      <span class="pay"><b>{m.platform.total}</b><i></i></span>
    </div>
  {:else}
    <div class="tickets">
      {#each [1, 0, -1] as d, i (d)}
        <span class="tk" class:done={i === 1}>
          <b><bdi>{Number(no) - d}</bdi></b><i></i><i></i>
          {#if i === 1}<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>{/if}
        </span>
      {/each}
    </div>
  {/if}
</div>

<style>
  .art {
    --t: 6s;
    position: relative;
    height: 100%;
    min-height: 132px;
    display: grid;
    place-items: center;
    border-radius: 20px;
    background: var(--paper);
    overflow: hidden;
    font-size: 14px;
    direction: ltr;
  }
  i,
  b {
    font-style: normal;
  }
  svg {
    display: block;
  }

  /* Order card: the bar fills, then the card turns orange and says Ready. */
  .ocard {
    display: grid;
    grid-template-columns: auto 1fr;
    align-items: center;
    gap: 10px 12px;
    width: min(78%, 250px);
    padding: 14px 16px;
    border-radius: 18px;
    background: var(--white);
    box-shadow: var(--shadow-card);
    animation: ocard var(--t) infinite;
  }
  .no {
    font-size: 26px;
    font-weight: 800;
    letter-spacing: -0.04em;
  }
  .st {
    display: grid;
    justify-items: end;
    font-weight: 700;
    font-size: 13px;
  }
  .st i {
    grid-area: 1 / 1;
    padding: 4px 10px;
    border-radius: 99px;
    background: var(--stone);
    animation: st1 var(--t) infinite;
  }
  .st .s2 {
    background: var(--ink);
    color: var(--white);
    animation-name: st2;
  }
  .bar {
    grid-column: 1 / -1;
    height: 6px;
    border-radius: 3px;
    background: var(--stone);
    overflow: hidden;
  }
  .bar i {
    display: block;
    height: 100%;
    background: var(--orange);
    transform-origin: left;
    animation: fill var(--t) infinite cubic-bezier(0.4, 0, 0.3, 1);
  }
  @keyframes fill {
    0% {
      transform: scaleX(0.06);
    }
    58%,
    100% {
      transform: scaleX(1);
    }
  }
  @keyframes st1 {
    0%,
    58% {
      opacity: 1;
    }
    62%,
    100% {
      opacity: 0;
    }
  }
  @keyframes st2 {
    0%,
    58% {
      opacity: 0;
      scale: 0.7;
    }
    64%,
    100% {
      opacity: 1;
      scale: 1;
    }
  }
  @keyframes ocard {
    0%,
    58%,
    100% {
      background: var(--white);
      scale: 1;
    }
    64% {
      background: var(--orange);
      scale: 1.05;
    }
    70%,
    94% {
      background: var(--orange);
      scale: 1;
    }
  }

  /* Top of a phone: the alert drops in and the bell shakes. */
  .ptop {
    position: relative;
    align-self: end;
    width: min(70%, 220px);
    height: 84%;
    border: 5px solid var(--ink);
    border-bottom: 0;
    border-radius: 30px 30px 0 0;
    background: var(--white);
  }
  .island {
    position: absolute;
    top: 9px;
    left: 50%;
    width: 34%;
    height: 12px;
    margin-left: -17%;
    border-radius: 8px;
    background: var(--ink);
  }
  .banner {
    position: absolute;
    inset: 32px 8px auto;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 9px 10px;
    border-radius: 14px;
    background: var(--orange);
    font-size: 12px;
    font-weight: 700;
    line-height: 1.2;
    animation: banner var(--t) infinite cubic-bezier(0.3, 1.3, 0.5, 1);
  }
  .banner svg {
    flex: none;
    width: 18px;
    fill: var(--ink);
    transform-origin: 50% 10%;
    animation: bell var(--t) infinite;
  }
  @keyframes banner {
    0%,
    14% {
      translate: 0 -160%;
    }
    24%,
    82% {
      translate: 0 0;
    }
    92%,
    100% {
      translate: 0 -160%;
    }
  }
  @keyframes bell {
    0%,
    24%,
    48%,
    100% {
      rotate: 0deg;
    }
    28%,
    36%,
    44% {
      rotate: 16deg;
    }
    32%,
    40% {
      rotate: -16deg;
    }
  }

  /* Till: order lines arrive, then the total lights up. */
  .screen {
    display: grid;
    gap: 7px;
    width: min(76%, 230px);
    padding: 12px;
    border-radius: 14px;
    background: var(--ink);
  }
  .row {
    display: flex;
    justify-content: space-between;
    padding: 7px 8px;
    border-radius: 8px;
    background: rgb(255 255 255 / 0.1);
    animation: row var(--t) infinite;
    animation-delay: calc(var(--i) * 0.5s);
  }
  .row i {
    width: 46%;
    height: 6px;
    border-radius: 3px;
    background: rgb(255 255 255 / 0.75);
  }
  .row .amt {
    width: 18%;
    background: rgb(255 255 255 / 0.4);
  }
  .pay {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 7px 10px;
    border-radius: 8px;
    background: var(--orange);
    font-size: 12px;
    font-weight: 800;
    animation: pay var(--t) infinite;
  }
  .pay i {
    width: 26%;
    height: 7px;
    border-radius: 4px;
    background: var(--ink);
  }
  @keyframes row {
    0%,
    6% {
      opacity: 0;
      translate: -14px 0;
    }
    14%,
    92% {
      opacity: 1;
      translate: 0 0;
    }
    100% {
      opacity: 0;
    }
  }
  @keyframes pay {
    0%,
    34%,
    100% {
      opacity: 0.25;
      scale: 1;
    }
    42% {
      opacity: 1;
      scale: 1.05;
    }
    48%,
    92% {
      opacity: 1;
      scale: 1;
    }
  }

  /* Kitchen display: the middle ticket is marked done and leaves. */
  .tickets {
    display: flex;
    gap: 8px;
    width: min(84%, 260px);
  }
  .tk {
    position: relative;
    flex: 1;
    display: grid;
    gap: 6px;
    padding: 10px 9px 14px;
    border-radius: 10px;
    background: var(--white);
    box-shadow: var(--shadow-card);
    font-size: 15px;
  }
  .tk i {
    height: 5px;
    border-radius: 3px;
    background: var(--stone);
  }
  .tk i + i {
    width: 60%;
  }
  .tk.done {
    animation: tk var(--t) infinite;
  }
  .tk svg {
    position: absolute;
    inset: auto 6px 6px auto;
    width: 22px;
    padding: 3px;
    border-radius: 50%;
    background: var(--success);
    fill: none;
    stroke: var(--white);
    stroke-width: 3.4;
    stroke-linecap: round;
    stroke-linejoin: round;
    animation: check var(--t) infinite cubic-bezier(0.3, 1.6, 0.5, 1);
  }
  @keyframes check {
    0%,
    30% {
      scale: 0;
    }
    38%,
    100% {
      scale: 1;
    }
  }
  @keyframes tk {
    0%,
    52% {
      translate: 0 0;
      opacity: 1;
    }
    64%,
    84% {
      translate: 0 -120%;
      opacity: 0;
    }
    85% {
      translate: 0 60%;
      opacity: 0;
    }
    96%,
    100% {
      translate: 0 0;
      opacity: 1;
    }
  }

  /* In the narrow picture slot on phones these three shrink as a whole to stay readable. */
  @media (max-width: 560px) {
    .track,
    .notify,
    .kds {
      zoom: 0.66;
    }
    .ocard {
      width: 94%;
    }
    .ptop {
      width: 88%;
    }
    .tickets {
      width: 96%;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .art :is(*, *::before) {
      animation: none !important;
    }
    .st .s1 {
      opacity: 0;
    }
  }
</style>
