<script lang="ts">
  // The loyalty card: a large card and the same card on the guest's phone. The numbers here are
  // an example; the working card is in the live demo, which the link under the text opens.
  import { fmt, type Messages } from '@hopsira/i18n';
  import { reveal, tilt } from '$lib/motion';
  import { scrub } from '$lib/scroll';
  import IPhone from '../showcase/IPhone.svelte';
  import LoyaltyCard from '../showcase/LoyaltyCard.svelte';

  let { m }: { m: Messages } = $props();
  const FILLED = 5;
  const TOTAL = 8;
</script>

<section id="loyalty" class="loyalty card wrap rise" use:scrub data-testid="loyalty-section">
  <div class="txt" use:reveal>
    <h2><span class="draw">{m.loyalty.title}</span></h2>
    <p class="lead">{m.loyalty.sub}</p>
    <a class="note" href="#demo" data-testid="loyalty-try">{m.loyalty.tryIt} <span class="arr" aria-hidden="true">→</span></a>
  </div>

  <div class="stage" use:reveal={{ delay: 120 }}>
    <div class="big" use:tilt={{ max: 7 }}><LoyaltyCard {m} filled={FILLED} total={TOTAL} /></div>
    <div class="phone" aria-hidden="true">
      <IPhone>
        <div class="screen">
          <img class="logo" src="/brands/hopsira-logo.svg" alt="" />
          <p class="h">{m.loyalty.card}</p>
          <LoyaltyCard {m} filled={FILLED} total={TOTAL} />
          <div class="bar"><i style:width="{(FILLED / TOTAL) * 100}%"></i></div>
          <p class="left">{fmt(m.loyalty.left, { n: TOTAL - FILLED })}</p>
          <p class="reward">{fmt(m.loyalty.reward, { n: TOTAL })}</p>
        </div>
      </IPhone>
    </div>
  </div>
</section>

<style>
  .loyalty {
    display: grid;
    grid-template-columns: minmax(260px, 0.8fr) 1.2fr;
    align-items: center;
    gap: var(--s6);
    padding: var(--s7) var(--s6);
    overflow: hidden;
  }
  .txt {
    display: grid;
    gap: var(--s3);
    justify-items: start;
  }
  h2 {
    font-size: clamp(30px, 4.4vw, 56px);
    font-weight: 600;
    letter-spacing: -0.04em;
    line-height: 1.05;
  }
  .lead {
    font-size: 18px;
    color: var(--grey);
    max-width: 40ch;
  }
  .note {
    font-size: 15px;
    font-weight: 600;
    color: var(--orange-dark);
  }
  .arr {
    display: inline-block;
  }
  :global([dir='rtl']) .arr {
    transform: scaleX(-1);
  }
  .stage {
    position: relative;
    display: grid;
    grid-template-columns: 1.5fr 1fr;
    align-items: center;
    gap: var(--s5);
  }
  .big {
    rotate: -5deg;
    transition: transform 0.25s ease;
  }
  /* Only the top of the phone shows; the rest fades out, so the card stays the subject. */
  .phone {
    width: min(100%, 250px);
    height: 330px;
    overflow: hidden;
    justify-self: center;
    mask-image: linear-gradient(#000 78%, transparent);
  }
  .screen {
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: 3.5cqw;
    padding: 17cqw 6cqw 6cqw;
    background: #f8f8fb;
    color: var(--ink);
  }
  .logo {
    height: 7cqw;
    width: auto;
    align-self: flex-start;
  }
  .h {
    font-size: 7cqw;
    font-weight: 600;
    letter-spacing: -0.03em;
  }
  .bar {
    height: 2.4cqw;
    border-radius: 999px;
    background: rgb(20 20 60 / 0.1);
    overflow: hidden;
    margin-top: 2cqw;
  }
  .bar i {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: var(--orange);
  }
  .left {
    font-size: 5cqw;
    font-weight: 600;
  }
  .reward {
    font-size: 4cqw;
    color: var(--grey);
  }
  @media (max-width: 900px) {
    .loyalty {
      grid-template-columns: 1fr;
      padding: var(--s6) var(--s4);
    }
    .stage {
      grid-template-columns: 1fr;
    }
    .big {
      rotate: -3deg;
      width: min(100%, 420px);
      justify-self: center;
    }
    .phone {
      width: min(66%, 240px);
      height: 310px;
    }
  }
</style>
