<script lang="ts">
  // The stamp card in Apple Wallet, as a simulation: tap to add, the pass sheet, the card in the
  // wallet, a stamp arriving, the reward on the lock screen, and the back of the pass.
  // Not built yet. By the founders' decision (24 December 2026) the section carries no "coming soon"
  // or "illustration" label: they show it in person to venue owners. Look at the wording again
  // before the site is public (docs/STATUS.md). All screens are drawn here; no Apple artwork is used. Behaviour follows docs/spec/09: a stamp updates the pass
  // quietly, and only "reward ready" shows a message on the lock screen.
  import type { Messages } from '@hopsira/i18n';
  import { reveal } from '$lib/motion';
  import { scrub } from '$lib/scroll';
  import IPhone from '../showcase/IPhone.svelte';
  import LoyaltyCard from '../showcase/LoyaltyCard.svelte';
  import WalletPass from '../showcase/WalletPass.svelte';

  let { m }: { m: Messages } = $props();
  const TOTAL = 8;
  const VIEWS = ['add', 'sheet', 'wallet', 'stamp', 'reward', 'back'] as const;
  let step = $state(0);
  let auto = $state(true);
  const view = $derived(VIEWS[step] ?? 'add');
  const filled = $derived(view === 'stamp' ? 6 : view === 'reward' || view === 'back' ? TOTAL : 5);

  $effect(() => {
    if (!auto || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => (step = (step + 1) % VIEWS.length), 3200);
    return () => clearInterval(id);
  });
  function replay() {
    step = 0;
    auto = true;
  }
  function pick(i: number) {
    auto = false;
    step = i;
  }
</script>

<section id="wallet" class="wallet card wrap rise" use:scrub data-testid="wallet-section">
  <div class="txt" use:reveal>
    <h2><span class="draw">{m.wallet.title}</span></h2>
    <p class="lead">{m.wallet.sub}</p>
    <ol class="steps">
      {#each m.wallet.steps as s, i (s.title)}
        <li>
          <button type="button" class:on={step === i} aria-pressed={step === i} onclick={() => pick(i)} data-testid="wallet-step-{i}">
            <b>{s.title}</b><span>{s.text}</span>
          </button>
        </li>
      {/each}
    </ol>
    <button type="button" class="replay" onclick={replay} data-testid="wallet-replay">↻ {m.wallet.replay}</button>
  </div>

  <div class="stage" use:reveal={{ delay: 120 }}>
    <div class="phone" role="img" aria-label={m.wallet.alt} data-view={view} data-testid="wallet-phone">
      <IPhone>
        {#if view === 'add' || view === 'sheet'}
          <div class="page">
            <img class="logo" src="/brands/hopsira-logo.svg" alt="" />
            <p class="h">{m.loyalty.card}</p>
            <LoyaltyCard {m} filled={5} total={TOTAL} />
            <span class="addbtn" class:tap={view === 'add'}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3Zm2 3v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7h-4a3 3 0 0 1-6 0Z" /></svg>
              {m.wallet.add}
            </span>
          </div>
          {#if view === 'sheet'}
            <div class="dim"></div>
            <div class="sheet">
              <div class="bar"><span>{m.wallet.cancel}</span><b>{m.wallet.sheetAdd}</b></div>
              <WalletPass {m} filled={5} total={TOTAL} />
            </div>
          {/if}
        {:else if view === 'reward'}
          <div class="lock">
            <p class="date">{m.wallet.lockDate}</p>
            <p class="clock">14:32</p>
            <div class="notif">
              <img src="/brands/hopsira-mark-reversed.svg" alt="" />
              <div><b>Hopsira</b><span>{m.wallet.notif}</span></div>
            </div>
          </div>
        {:else}
          <div class="wal">
            <p class="wt">{m.wallet.app}</p>
            <i class="other a"></i><i class="other b"></i>
            <div class="in" class:flip={view === 'back'}>
              {#key view === 'back'}
                <WalletPass {m} {filled} total={TOTAL} back={view === 'back'} />
              {/key}
            </div>
          </div>
        {/if}
      </IPhone>
    </div>
  </div>
</section>

<style>
  .wallet {
    display: grid;
    grid-template-columns: minmax(280px, 1fr) 1fr;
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
    max-width: 42ch;
  }
  .steps {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: 6px;
    width: 100%;
  }
  .steps button {
    width: 100%;
    display: grid;
    gap: 2px;
    text-align: start;
    padding: 10px 14px;
    border-radius: 14px;
    border: 1px solid transparent;
    background: none;
    color: var(--grey);
    font: inherit;
    cursor: pointer;
  }
  .steps button b {
    color: var(--ink);
    font-size: 16px;
  }
  .steps button span {
    font-size: 14px;
    display: none;
  }
  .steps button.on {
    border-color: rgb(20 20 60 / 0.12);
    background: #f8f8fb;
  }
  .steps button.on span {
    display: block;
  }
  .replay {
    font: inherit;
    font-size: 15px;
    font-weight: 600;
    padding: 10px 18px;
    border-radius: 999px;
    border: 1px solid rgb(20 20 60 / 0.2);
    background: none;
    color: var(--ink);
    cursor: pointer;
  }
  .stage {
    display: grid;
    justify-items: center;
  }
  .phone {
    width: min(100%, 340px);
  }
  .page,
  .wal,
  .lock {
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: 3.5cqw;
    padding: 17cqw 6cqw 6cqw;
  }
  .page {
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
  .addbtn {
    margin-top: 3cqw;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 2.4cqw;
    padding: 4cqw;
    border-radius: 3.4cqw;
    background: #000;
    color: #fff;
    font-size: 4.6cqw;
    font-weight: 600;
  }
  .addbtn svg {
    width: 6cqw;
    fill: #fff;
  }
  .addbtn.tap {
    animation: tap 1.6s ease-in-out infinite;
  }
  @keyframes tap {
    50% {
      scale: 0.96;
    }
  }
  .dim {
    position: absolute;
    inset: 0;
    background: rgb(0 0 0 / 0.45);
  }
  .sheet {
    position: absolute;
    inset: 12cqw 0 0;
    padding: 4cqw 7cqw;
    border-radius: 6cqw 6cqw 0 0;
    background: #f2f2f7;
    display: grid;
    align-content: start;
    gap: 5cqw;
    animation: up 0.45s cubic-bezier(0.2, 0.8, 0.2, 1) both;
  }
  @keyframes up {
    from {
      translate: 0 100%;
    }
  }
  .bar {
    display: flex;
    justify-content: space-between;
    font-size: 4.6cqw;
    color: #007aff;
  }
  .wal {
    background: #000;
    color: #fff;
    position: relative;
  }
  .wt {
    font-size: 9cqw;
    font-weight: 700;
    letter-spacing: -0.02em;
  }
  .other {
    position: absolute;
    inset-inline: 6cqw;
    height: 30cqw;
    border-radius: 4.5cqw;
  }
  .other.a {
    top: 31cqw;
    background: #2c2c2e;
  }
  .other.b {
    top: 37cqw;
    background: #3a3a3c;
  }
  .in {
    position: relative;
    margin-top: 14cqw;
    animation: drop 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) both;
  }
  .in.flip {
    animation: flip 0.5s ease both;
  }
  @keyframes drop {
    from {
      translate: 0 -30cqw;
    }
  }
  @keyframes flip {
    from {
      transform: perspective(900px) rotateY(90deg);
    }
  }
  .lock {
    background: linear-gradient(160deg, #14143c, #2a1a4a);
    color: #fff;
    align-items: center;
  }
  .date {
    font-size: 5cqw;
    margin-top: 6cqw;
  }
  .clock {
    font-size: 24cqw;
    font-weight: 600;
    letter-spacing: -0.03em;
    line-height: 1;
  }
  .notif {
    margin-top: auto;
    margin-bottom: 14cqw;
    width: 100%;
    display: flex;
    gap: 3cqw;
    align-items: center;
    padding: 3.4cqw;
    border-radius: 5cqw;
    background: rgb(255 255 255 / 0.2);
    backdrop-filter: blur(12px);
    animation: up 0.45s cubic-bezier(0.2, 0.8, 0.2, 1) both;
  }
  .notif img {
    width: 10cqw;
    height: 10cqw;
    padding: 2cqw;
    border-radius: 2.4cqw;
    background: #ff5a20;
  }
  .notif div {
    display: grid;
    font-size: 4.2cqw;
  }
  @media (max-width: 900px) {
    .wallet {
      grid-template-columns: 1fr;
      padding: var(--s6) var(--s4);
    }
    .phone {
      width: min(74%, 280px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .addbtn.tap,
    .sheet,
    .in,
    .in.flip,
    .notif {
      animation: none;
    }
  }
</style>
