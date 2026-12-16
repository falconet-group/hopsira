<script lang="ts">
  // Full-screen Ready card (spec 08 §1.4). Covers everything, takes focus, is announced.
  // With a review link, "Geliyorum" is a link: it closes the card and opens the venue's
  // Google review page in a new tab (founder decision, 16 Dec 2026). A real link, not
  // window.open after a network call, so phones never block it as a pop-up.
  // Over a game it also says "YOUR ORDER IS READY" and offers the way back to the order screen.
  import { fmt, type Messages } from '@hopsira/i18n';
  import { onMount } from 'svelte';

  let {
    m,
    number,
    pickupPoint,
    reviewUrl,
    ringing,
    kicker = null,
    backLabel = null,
    onBack,
    onComing,
    onMute,
  }: {
    m: Messages;
    number: number;
    pickupPoint: string;
    reviewUrl: string | null;
    ringing: boolean;
    kicker?: string | null;
    backLabel?: string | null;
    onBack?: () => void;
    onComing: () => void;
    onMute: () => void;
  } = $props();

  let dialog: HTMLDivElement;
  onMount(() => dialog.focus());
</script>

<div
  class="takeover"
  role="alertdialog"
  aria-modal="true"
  aria-labelledby="ready-title"
  aria-describedby="ready-number ready-pickup"
  tabindex="-1"
  bind:this={dialog}
  data-testid="ready-takeover"
  data-ringing={ringing}
>
  <div class="content">
    {#if kicker}<p class="kicker" data-testid="ready-kicker">{kicker}</p>{/if}
    <h1 id="ready-title">{m.guest.readyTitle}</h1>
    <p id="ready-number" class="number"><bdi class="num">{number}</bdi></p>
    <p id="ready-pickup" class="pickup">{fmt(m.guest.pickup, { point: pickupPoint })}</p>
  </div>
  <div class="actions">
    {#if reviewUrl}
      <a
        class="btn coming"
        href={reviewUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-describedby="review-hint"
        onclick={onComing}
        data-testid="coming">{m.guest.coming}</a
      >
      <p id="review-hint" class="hint">{m.guest.reviewHint}</p>
    {:else}
      <button class="btn coming" onclick={onComing} data-testid="coming">{m.guest.coming}</button>
    {/if}
    {#if backLabel && onBack}
      <button class="btn back" onclick={onBack} data-testid="ready-back">{backLabel}</button>
    {/if}
    {#if ringing}
      <button class="btn btn-quiet mute" onclick={onMute}>{m.guest.mute}</button>
    {/if}
  </div>
</div>

<style>
  .takeover {
    position: fixed;
    inset: 0;
    z-index: 100;
    display: grid;
    grid-template-rows: 1fr auto;
    padding: max(var(--s6), env(safe-area-inset-top)) var(--s5) max(var(--s6), env(safe-area-inset-bottom));
    background: var(--orange);
    color: var(--ink);
    text-align: center;
    animation: flash 1.2s steps(1, end) 1;
  }
  .takeover:focus {
    outline: none;
  }
  @keyframes flash {
    0%,
    50% {
      background: var(--orange);
    }
    25%,
    75% {
      background: var(--white);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .takeover {
      animation: none;
    }
  }
  .content {
    align-self: center;
    display: grid;
    gap: var(--s4);
  }
  h1 {
    font-size: clamp(34px, 9vw, 48px);
    font-weight: var(--w-display);
    letter-spacing: var(--track-display);
  }
  .number {
    font-size: clamp(96px, 34vw, 168px);
    line-height: 1;
    font-weight: var(--w-display);
    letter-spacing: var(--track-display);
  }
  .pickup {
    font-size: 22px;
    font-weight: var(--w-headline);
  }
  .actions {
    display: grid;
    gap: var(--s3);
    justify-items: center;
  }
  .coming {
    width: min(100%, 360px);
    min-height: 64px;
    font-size: 22px;
    background: var(--white);
    color: var(--ink);
  }
  .kicker {
    justify-self: center;
    padding: 6px 16px;
    border-radius: var(--r-pill);
    background: var(--ink);
    color: var(--white);
    font-size: 15px;
    font-weight: var(--w-display);
    letter-spacing: 0.08em;
  }
  .back {
    width: min(100%, 360px);
    min-height: 56px;
    font-size: 18px;
    background: transparent;
    color: var(--ink);
    border-color: var(--ink);
  }
  .mute {
    min-height: 48px;
    color: var(--ink);
  }
  .hint {
    font-size: 15px;
    font-weight: var(--w-label);
  }
</style>
