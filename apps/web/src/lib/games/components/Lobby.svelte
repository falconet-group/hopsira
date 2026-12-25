<script lang="ts">
  // Shared lobby for every two-player game: Find opponent (same branch), two people on this
  // phone, the computer (with levels where they mean something), a friend with a 4-digit code,
  // waiting states, cancel, and what to do when nobody came.
  import { formatClock, type AiLevel, type GameKey } from '@hopsira/games';
  import { getSession } from '../session.svelte';
  import GameArt from './GameArt.svelte';

  export type LobbyPhase = 'idle' | 'searching' | 'private' | 'expired';

  let {
    game,
    phase,
    code = null,
    since = 0,
    notice = null,
    pending = false,
    onFind,
    onCreate,
    onJoin,
    onCancel,
    onComputer = null,
    levels = true,
    onShared,
  }: {
    game: GameKey;
    phase: LobbyPhase;
    code?: string | null;
    /** When the current search started (this phone's clock). */
    since?: number;
    notice?: string | null;
    pending?: boolean;
    onFind: () => void;
    onCreate: () => void;
    onJoin: (code: string) => void;
    onCancel: () => void;
    /** Set for games with a computer opponent. */
    onComputer?: ((level: AiLevel) => void) | null;
    /** False when the computer has no levels (a game of pure luck): one button instead. */
    levels?: boolean;
    /** Two people taking turns on this phone. */
    onShared: () => void;
  } = $props();
  const LEVELS: AiLevel[] = ['easy', 'medium', 'hard'];

  const s = getSession();
  const g = $derived(s.g);
  let entered = $state('');
  const canJoin = $derived(/^\d{4}$/.test(entered));

  function submit(e: SubmitEvent) {
    e.preventDefault();
    if (canJoin && !pending) onJoin(entered);
  }
</script>

<!-- Any finger down in the lobby starts the sound system, so the first move of the game is
     not held up by it (about 100 ms on a slow phone). -->
<section class="lobby" data-testid="lobby" data-phase={phase} onpointerdowncapture={() => s.sound.warm()}>
  <div class="hero" class:live={phase === 'searching' || phase === 'private'}>
    <span class="pulse" aria-hidden="true"></span>
    <span class="pulse two" aria-hidden="true"></span>
    <div class="art"><GameArt {game} sizes="112px" /></div>
  </div>
  <h2>{g.games[game].title}</h2>

  {#if phase === 'searching'}
    <div class="state" role="status" aria-live="polite">
      <p class="big" data-testid="searching">{g.lobby.searching}</p>
      <p class="muted">{g.lobby.searchingSub}</p>
      <p class="clock"><bdi class="num">{formatClock(s.now - since)}</bdi></p>
    </div>
    <button class="btn btn-secondary wide" onclick={onCancel} disabled={pending} data-testid="cancel-search">{g.lobby.cancel}</button>
  {:else if phase === 'private'}
    <div class="state" role="status" aria-live="polite">
      <p class="label">{g.lobby.yourCode}</p>
      <p class="code" data-testid="room-code"><bdi>{code}</bdi></p>
      <p class="muted">{g.lobby.shareCode}</p>
      <p class="big small">{g.lobby.waitingFriend}</p>
    </div>
    <button class="btn btn-secondary wide" onclick={onCancel} disabled={pending} data-testid="cancel-search">{g.lobby.cancel}</button>
  {:else}
    {#if phase === 'expired'}
      <div class="state" role="status">
        <p class="big" data-testid="lobby-expired">{g.lobby.expired}</p>
        <p class="muted">{g.lobby.expiredSub}</p>
      </div>
    {/if}
    {#if notice}<p class="notice" role="alert" data-testid="lobby-notice">{notice}</p>{/if}

    <button class="btn btn-primary wide find" onclick={onFind} disabled={pending} data-testid="find-opponent">
      <span class="f1">{phase === 'expired' ? g.lobby.tryAgain : g.lobby.find}</span>
      <span class="f2">{g.lobby.findSub}</span>
    </button>

    <div class="friend" data-testid="this-phone">
      <p class="label">{g.lobby.thisPhone}</p>
      <button class="btn btn-secondary wide two" onclick={onShared} disabled={pending} data-testid="play-shared">
        <span>{g.lobby.shared}</span>
        <span class="f2">{g.lobby.sharedSub}</span>
      </button>
      {#if onComputer}
        <div class="cpu" data-testid="vs-computer">
          <p class="sub">{g.lobby.vsComputer}</p>
          {#if levels}
            <div class="levels">
              {#each LEVELS as l (l)}
                <button class="btn btn-secondary" onclick={() => onComputer(l)} disabled={pending} data-testid="level" data-level={l}>
                  {g.lobby[l]}
                </button>
              {/each}
            </div>
            <p class="muted small">{g.lobby.vsComputerSub}</p>
          {:else}
            <button class="btn btn-secondary wide" onclick={() => onComputer('medium')} disabled={pending} data-testid="play-computer">
              {g.lobby.playComputer}
            </button>
            <p class="muted small" data-testid="no-levels">{g.lobby.noLevels}</p>
          {/if}
        </div>
      {/if}
    </div>

    <div class="friend">
      <p class="label">{g.lobby.friend}</p>
      <button class="btn btn-dark wide" onclick={onCreate} disabled={pending} data-testid="create-code">{g.lobby.create}</button>
      <form class="join" onsubmit={submit}>
        <label class="visually-hidden" for="join-code">{g.lobby.joinLabel}</label>
        <input
          id="join-code"
          inputmode="numeric"
          autocomplete="off"
          pattern="[0-9]*"
          maxlength="4"
          placeholder={g.lobby.joinLabel}
          bind:value={entered}
          oninput={() => (entered = entered.replace(/\D/g, '').slice(0, 4))}
          data-testid="join-code-input"
        />
        <button class="btn btn-secondary" type="submit" disabled={!canJoin || pending} data-testid="join-code">{g.lobby.join}</button>
      </form>
    </div>
    <p class="privacy">{g.lobby.privacy}</p>
  {/if}
</section>

<style>
  .lobby {
    display: grid;
    justify-items: center;
    gap: var(--s4);
    padding: var(--s5) var(--s4);
    border-radius: var(--r-card);
    background: var(--white);
    box-shadow: var(--shadow-card);
    text-align: center;
  }
  .hero {
    position: relative;
    width: 112px;
    height: 112px;
    display: grid;
    place-items: center;
  }
  .art {
    position: relative;
    width: 112px;
  }
  .art :global(.art) {
    border-radius: 28px;
  }
  .pulse {
    position: absolute;
    inset: 0;
    border-radius: 34px;
    border: 3px solid var(--orange);
    opacity: 0;
  }
  .live .pulse {
    animation: ring 1.8s cubic-bezier(0.2, 0.6, 0.4, 1) infinite;
  }
  .live .two {
    animation-delay: 0.9s;
  }
  @keyframes ring {
    from {
      opacity: 0.7;
      scale: 0.95;
    }
    to {
      opacity: 0;
      scale: 1.45;
    }
  }
  h2 {
    font-size: 26px;
    font-weight: var(--w-display);
  }
  .state {
    display: grid;
    gap: var(--s2);
  }
  .big {
    font-size: 20px;
    font-weight: var(--w-headline);
  }
  .big.small {
    font-size: 16px;
  }
  .muted,
  .privacy {
    color: var(--grey);
    font-size: 14px;
  }
  .privacy {
    font-size: 13px;
  }
  .clock {
    font-size: 15px;
    font-weight: var(--w-label);
    color: var(--grey);
  }
  .code {
    font-size: 56px;
    line-height: 1;
    font-weight: var(--w-display);
    letter-spacing: 0.18em;
    font-variant-numeric: tabular-nums;
    direction: ltr;
  }
  .notice {
    padding: var(--s2) var(--s4);
    border-radius: 12px;
    background: var(--orange-tint);
    color: var(--ink);
    font-weight: var(--w-label);
  }
  .wide {
    width: 100%;
    max-width: 360px;
  }
  .find {
    display: grid;
    gap: 0;
    min-height: 68px;
    border-radius: 20px;
  }
  .f1 {
    font-size: 20px;
  }
  .f2 {
    font-size: 13px;
    font-weight: var(--w-label);
  }
  .friend {
    display: grid;
    gap: var(--s2);
    width: 100%;
    max-width: 360px;
    padding-top: var(--s4);
    border-top: 1px solid var(--line);
  }
  .friend .label {
    color: var(--grey);
  }
  .two {
    display: grid;
    gap: 2px;
    min-height: 60px;
  }
  .cpu {
    display: grid;
    gap: var(--s2);
    margin-top: var(--s2);
  }
  .sub {
    font-weight: var(--w-label);
  }
  .levels {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: var(--s2);
  }
  .levels .btn {
    padding-inline: var(--s2);
  }
  .muted.small {
    font-size: 13px;
  }
  .join {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: var(--s2);
  }
  input {
    min-height: 48px;
    padding: 0 var(--s4);
    border: 2px solid var(--stone);
    border-radius: var(--r-pill);
    font: inherit;
    font-size: 18px;
    font-weight: var(--w-headline);
    letter-spacing: 0.12em;
    text-align: center;
    color: var(--ink);
    background: var(--paper);
    direction: ltr;
  }
  input::placeholder {
    letter-spacing: 0;
    font-size: 15px;
    font-weight: var(--w-label);
  }
  input:focus {
    outline: none;
    border-color: var(--orange-dark);
  }
</style>
