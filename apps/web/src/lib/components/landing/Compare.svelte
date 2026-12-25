<script lang="ts">
  // Buzzer or Hopsira: the device card, stamped as finished, beside the dark Hopsira card.
  // Row n on one side answers row n on the other. The cards close in with the section (--in).
  import type { Messages } from '@hopsira/i18n';

  let { m }: { m: Messages } = $props();
</script>

<div class="compare" data-testid="compare">
  <div class="col buzzer">
    <div class="head">
      <!-- The light is its own layer on top: turning a shape inside an SVG makes the browser lay the
           page out again on every frame, turning a whole layer does not. -->
      <span class="device" aria-hidden="true">
        <svg viewBox="0 0 54 54">
          <rect width="54" height="54" rx="14" />
          <circle class="ring" cx="27" cy="27" r="18" />
          <text class="no" x="27" y="32.5">42</text>
        </svg>
        <svg class="led" viewBox="0 0 54 54"><circle cx="27" cy="9" r="4" /></svg>
      </span>
      <h3>{m.why.pagerTitle}</h3>
      <span class="stamp">{m.why.stamp}</span>
    </div>
    <ul>
      {#each m.why.pager as x (x)}
        <li>
          <svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" /><path d="m8.6 8.6 6.8 6.8m0-6.8-6.8 6.8" /></svg>
          <span>{x}</span>
        </li>
      {/each}
    </ul>
  </div>
  <div class="col hop">
    <div class="head">
      <svg class="phone" viewBox="0 0 34 54" aria-hidden="true">
        <rect x="1.5" y="1.5" width="31" height="51" rx="8" />
        <path d="m11 27.5 4.3 4.3 8-8.6" />
      </svg>
      <h3>{m.why.hopsiraTitle}</h3>
    </div>
    <ul>
      {#each m.why.hopsira as x (x)}
        <li>
          <svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" /><path d="m7.4 12.4 3.1 3.1 6.1-6.6" /></svg>
          <span>{x}</span>
        </li>
      {/each}
    </ul>
  </div>
</div>

<style>
  .compare {
    display: grid;
    gap: var(--s4);
    grid-template-columns: minmax(0, 7fr) minmax(0, 8fr);
  }
  .col {
    display: grid;
    gap: var(--s5);
    align-content: start;
    padding: var(--s6);
    border-radius: var(--r-card);
  }
  /* The two sides close in from left and right as the section arrives. */
  .buzzer {
    --side: -1;
    background: var(--white);
    box-shadow: var(--shadow-card);
  }
  .hop {
    --side: 1;
    background: var(--ink);
    color: var(--white);
  }
  .col {
    translate: calc((1 - var(--in, 1)) * 90px * var(--side) * var(--flip, 1)) 0;
    rotate: calc((1 - var(--in, 1)) * 3deg * var(--side) * var(--flip, 1));
  }
  :global([dir='rtl']) .compare {
    --flip: -1;
  }
  .head {
    display: flex;
    align-items: center;
    gap: var(--s4);
    min-height: 60px;
  }
  h3 {
    font-size: clamp(20px, 2vw, 26px);
    font-weight: var(--w-headline);
    letter-spacing: var(--track-headline);
  }
  .device,
  .phone {
    flex: none;
    height: 60px;
  }
  .device {
    position: relative;
    width: 60px;
  }
  .device svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .device rect {
    fill: #24242b;
  }
  .ring {
    fill: none;
    stroke: #4a4a55;
    stroke-width: 2.5;
  }
  .led {
    fill: #ff3b30;
    /* The red light runs around the number, for everyone (founders' decision, see docs/STATUS.md). */
    animation: led 2.4s linear infinite;
  }
  @keyframes led {
    to {
      transform: rotate(360deg);
    }
  }
  .no {
    fill: var(--white);
    font-size: 16px;
    font-weight: var(--w-display);
    text-anchor: middle;
    direction: ltr;
  }
  .phone rect {
    fill: var(--orange);
    stroke: var(--white);
    stroke-width: 3;
  }
  .phone path {
    fill: none;
    stroke: var(--ink);
    stroke-width: 3.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .stamp {
    margin-inline-start: auto;
    align-self: start;
    padding: 5px 12px;
    border: 3px solid currentColor;
    border-radius: 10px;
    color: var(--danger);
    font-size: clamp(14px, 1.4vw, 19px);
    font-weight: var(--w-display);
    line-height: 1.3;
    text-align: center;
    rotate: -12deg;
    /* Lands on the card at the end of the section's arrival. */
    scale: calc(1 + (1 - var(--in, 1)) * 1.2);
    opacity: var(--in, 1);
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: var(--s4);
  }
  li {
    display: flex;
    align-items: flex-start;
    gap: var(--s3);
    font-size: 17px;
    line-height: 24px;
  }
  .mark {
    flex: none;
    width: 24px;
    height: 24px;
  }
  .mark path {
    fill: none;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .buzzer .mark circle {
    fill: #f5e2e0; /* the same tint, for browsers without color-mix */
    fill: color-mix(in srgb, var(--danger) 13%, var(--white));
  }
  .buzzer .mark path {
    stroke: var(--danger);
  }
  .hop .mark circle {
    fill: #1fa86a;
  }
  .hop .mark path {
    stroke: var(--white);
  }
  @media (max-width: 760px) {
    .compare {
      grid-template-columns: minmax(0, 1fr);
    }
    .col {
      padding: var(--s5);
    }
    .head {
      gap: var(--s3);
    }
  }
</style>
