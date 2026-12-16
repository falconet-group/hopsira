<script lang="ts">
  // The slim bar on top of the library and every game (spec 11 §1): order number, live status,
  // time left, the way back to the order screen, and the game-sound switch.
  import { fmt } from '@hopsira/i18n';
  import { getSession } from '../session.svelte';

  let { title = '' }: { title?: string } = $props();
  const s = getSession();
  let soundOff = $state(s.sound.muted);

  const status = $derived(s.order?.status ?? 'waiting');
  const remaining = $derived(s.order ? Math.max(0, Math.ceil((s.etaAt - s.now) / 60_000)) : 0);

  function toggleSound() {
    soundOff = !soundOff;
    s.sound.setMuted(soundOff);
    if (!soundOff) s.sound.play('tap');
  }
</script>

<header class="bar" data-testid="order-bar">
  <a class="back" href={s.href()} data-testid="back-to-order">
    <span class="arrow" aria-hidden="true">‹</span>
    <span class="visually-hidden">{s.g.shell.backLong}</span>
    <span aria-hidden="true">{s.g.shell.back}</span>
  </a>

  {#if s.order}
    <a class="chip" href={s.href()} data-status={status} aria-live="polite" tabindex="-1">
      <bdi class="num">{s.order.number}</bdi>
      <span class="state" data-testid="bar-status">{s.m.guest.status[status]}</span>
      {#if status === 'waiting' || status === 'preparing'}
        <span class="eta">{fmt(s.g.shell.readyIn, { time: s.etaClock })}</span>
        <span class="ring" style:--p={s.fraction} aria-hidden="true"></span>
      {/if}
    </a>
  {/if}

  <button
    class="sound"
    onclick={toggleSound}
    aria-pressed={!soundOff}
    aria-label={soundOff ? s.g.shell.soundOff : s.g.shell.soundOn}
    data-testid="game-sound"
  >
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
      {#if soundOff}
        <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
      {:else}
        <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
      {/if}
    </svg>
  </button>
  {#if title}<h1 class="visually-hidden">{title}</h1>{/if}
</header>

<style>
  .bar {
    position: sticky;
    top: 0;
    z-index: 10;
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: var(--s2);
    padding: max(var(--s2), env(safe-area-inset-top)) var(--s3) var(--s2);
    background: rgb(245 245 249 / 0.92);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border-bottom: 1px solid var(--line);
  }
  .back {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    min-height: 44px;
    padding-inline: var(--s2) var(--s3);
    border-radius: var(--r-pill);
    color: var(--ink);
    font-weight: var(--w-headline);
    text-decoration: none;
  }
  .arrow {
    font-size: 26px;
    line-height: 1;
    margin-top: -3px;
  }
  :global([dir='rtl']) .arrow {
    transform: scaleX(-1);
  }
  .chip {
    justify-self: center;
    display: inline-flex;
    align-items: center;
    gap: var(--s2);
    min-height: 36px;
    padding: 4px 6px 4px 12px;
    border-radius: var(--r-pill);
    background: var(--white);
    box-shadow: var(--shadow-card);
    color: var(--ink);
    text-decoration: none;
    font-size: 14px;
    white-space: nowrap;
    overflow: hidden;
  }
  .chip[data-status='ready'] {
    background: var(--orange);
    animation: pulse 1s ease-in-out infinite;
  }
  @keyframes pulse {
    50% {
      transform: scale(1.04);
    }
  }
  .num {
    font-weight: var(--w-display);
    font-size: 16px;
  }
  .state {
    font-weight: var(--w-label);
  }
  .eta {
    color: var(--grey);
    font-weight: var(--w-label);
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .ring {
    flex: none;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: conic-gradient(var(--orange) calc(var(--p) * 360deg), var(--stone) 0);
    mask: radial-gradient(circle, transparent 6px, #000 6.5px);
    -webkit-mask: radial-gradient(circle, transparent 6px, #000 6.5px);
  }
  @media (max-width: 359px) {
    .eta {
      display: none;
    }
  }
  .sound {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--ink);
    cursor: pointer;
  }
  .sound svg {
    width: 24px;
    height: 24px;
  }
  .sound[aria-pressed='false'] {
    color: var(--grey);
  }
</style>
