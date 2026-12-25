<script lang="ts">
  // Runs any two-player game: lobby → room → board → result → rematch. The game itself only
  // draws its board (see ../types.ts); everything around it is shared here.
  import { onDestroy, onMount, untrack, type Component } from 'svelte';
  import type { AiLevel, GameKey, RoomView } from '@hopsira/games';
  import { LocalRoom } from '../local-room.svelte';
  import { gamesPost, RoomClient, type ApiResult, type GameRoom } from '../room.svelte';
  import { COMPUTER_LEVELS, COMPUTER_LOADERS, VERSUS_LOADERS, type ComputerFactory } from '../registry';
  import { isShared } from '../seats';
  import { getSession } from '../session.svelte';
  import type { VersusGameProps } from '../types';
  import Lobby, { type LobbyPhase } from './Lobby.svelte';
  import ResultPanel from './ResultPanel.svelte';
  import VersusBar from './VersusBar.svelte';

  let { game }: { game: GameKey } = $props();
  const s = getSession();
  const remember = `hopsira.room.${s.token}.${untrack(() => game)}`;

  let room = $state<GameRoom<unknown> | null>(null);
  let cpu: ReturnType<ComputerFactory> | null = null;
  let pending = $state(false);
  let notice = $state<string | null>(null);
  let since = $state(Date.now());
  let found = $state(false);
  let Board = $state<Component<VersusGameProps> | null>(null);
  let loadFailed = $state(false);
  let announced = '';
  /** The room came from a lobby action now, not from a reload: show "Opponent found". */
  let fresh = false;

  const v = $derived(room?.view ?? null);
  const phase = $derived.by((): LobbyPhase | 'game' => {
    if (!room || !v || room.gone) return 'idle';
    if (v.status === 'waiting') return v.kind === 'private' ? 'private' : 'searching';
    if (v.round === 0) return v.result?.reason === 'expired' ? 'expired' : 'idle';
    return 'game';
  });

  function loadBoard() {
    loadFailed = false;
    VERSUS_LOADERS[game]?.()
      .then((mod) => (Board = mod.default))
      .catch(() => (loadFailed = true));
  }

  function open(roomId: string, initial?: RoomView) {
    room?.stop();
    room = new RoomClient(s.gamesApi, roomId, initial);
    room.start();
    try {
      sessionStorage.setItem(remember, roomId);
    } catch {
      /* storage blocked: a reload starts from the lobby */
    }
  }

  function forget() {
    room?.stop();
    room = null;
    try {
      sessionStorage.removeItem(remember);
    } catch {
      /* ignore */
    }
  }

  const errorText = (code: string | undefined) => {
    const l = s.g.lobby;
    if (code === 'not_found') return l.wrongCode;
    if (code === 'rate_limited') return l.tooFast;
    if (code === 'offline') return l.offline;
    if (code === 'in_game') return l.inGame;
    return l.error;
  };

  async function lobbyCall(path: string, body: unknown) {
    pending = true;
    notice = null;
    const r: ApiResult<RoomView> = await gamesPost<RoomView>(`${s.gamesApi}${path}`, body);
    pending = false;
    if (r.ok) {
      since = Date.now();
      fresh = true;
      open(r.data.roomId, r.data);
      return;
    }
    // Already in a round of this game (another tab, a reload): go back to it.
    if (r.data.error === 'in_game' && r.data.roomId && r.data.game === game) return open(r.data.roomId);
    notice = errorText(r.data.error);
    s.sound.play('error');
  }

  const find = () => lobbyCall('/match', { game });
  const create = () => lobbyCall('/rooms', { game });
  const join = (code: string) => lobbyCall('/rooms/join', { code });

  async function cancel() {
    pending = true;
    await room?.leave();
    pending = false;
    forget();
  }

  /** Against the computer: a room on this phone. Not remembered across reloads. */
  async function playComputer(level: AiLevel) {
    const load = COMPUTER_LOADERS[game];
    if (!load) return;
    pending = true;
    notice = null;
    const make = await load().catch(() => null);
    pending = false;
    if (!make) {
      notice = errorText('offline');
      return;
    }
    forget();
    cpu?.dispose();
    cpu = make(level);
    const local = new LocalRoom(game, cpu.think);
    room = local;
    local.start();
  }

  /** Two people on this phone, taking turns. Not remembered across reloads. */
  function playShared() {
    forget();
    cpu?.dispose();
    cpu = null;
    notice = null;
    const local = new LocalRoom(game, null);
    room = local;
    local.start();
  }

  async function newOpponent() {
    // Against the computer or on a shared phone, back to the lobby to choose again.
    if (room instanceof LocalRoom) return forget();
    if (room && v && v.status !== 'closed') await room.leave();
    forget();
    await find();
  }

  // Sounds and the "Opponent found" moment, once per round and state.
  $effect(() => {
    if (!v) return;
    const key = `${v.roomId}:${v.round}:${v.status}`;
    untrack(() => {
      if (key === announced) return;
      const first = announced === '';
      announced = key;
      if (v.status === 'playing' && v.round === 1 && fresh) {
        fresh = false;
        found = true;
        s.sound.play('match');
        setTimeout(() => (found = false), 1400);
      }
      if (v.status === 'finished' && !first && v.result) {
        const r = v.result;
        s.sound.play(r.draw || r.winner === null ? 'draw' : isShared(v) || r.winner === v.you ? 'win' : 'lose');
      }
    });
  });

  onMount(() => {
    loadBoard();
    let saved: string | null = null;
    try {
      saved = sessionStorage.getItem(remember);
    } catch {
      /* ignore */
    }
    if (saved) open(saved);
  });

  onDestroy(() => {
    room?.stop();
    cpu?.dispose();
  });
</script>

{#if loadFailed}
  <div class="fail" role="alert">
    <p>{s.g.shell.loadError}</p>
    <button class="btn btn-primary" onclick={loadBoard}>{s.g.shell.retry}</button>
  </div>
{:else if phase !== 'game' || !room || !v}
  <Lobby
    {game}
    phase={phase === 'game' ? 'idle' : phase}
    code={v?.code ?? null}
    {since}
    {notice}
    {pending}
    onFind={find}
    onCreate={create}
    onJoin={join}
    onCancel={cancel}
    onComputer={COMPUTER_LOADERS[game] ? playComputer : null}
    levels={COMPUTER_LEVELS[game] ?? true}
    onShared={playShared}
  />
{:else}
  <div class="match" data-testid="match" data-status={v.status}>
    <VersusBar {room} {game} />
    <div class="board">
      {#if Board}
        <Board {room} g={s.g} sound={s.sound} />
      {:else}
        <div class="loading" aria-busy="true"></div>
      {/if}
      {#if found}
        <div class="found" role="status" data-testid="match-found"><span>{s.g.lobby.found}</span></div>
      {/if}
    </div>
    {#if room.conn === 'offline'}<p class="offline" role="status">{s.g.lobby.offline}</p>{/if}
    {#if v.status === 'finished' || v.status === 'closed'}
      <ResultPanel {room} onNewOpponent={newOpponent} />
    {:else}
      <button class="btn btn-quiet leave" onclick={() => (room instanceof LocalRoom ? forget() : room?.leave())} data-testid="leave-game">{s.g.match.leave}</button>
    {/if}
  </div>
{/if}

<style>
  .match {
    display: grid;
  }
  .board {
    position: relative;
    margin-top: var(--s4);
  }
  .loading {
    aspect-ratio: 1;
    border-radius: var(--r-card);
    background: var(--stone);
  }
  .found {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    border-radius: var(--r-card);
    background: rgb(20 20 60 / 0.82);
    animation: fade 1.4s ease both;
    pointer-events: none;
  }
  .found span {
    padding: var(--s3) var(--s5);
    border-radius: var(--r-pill);
    background: var(--orange);
    font-size: 24px;
    font-weight: var(--w-display);
    animation: pop 500ms cubic-bezier(0.3, 1.6, 0.5, 1) both;
  }
  @keyframes fade {
    0%,
    70% {
      opacity: 1;
    }
    100% {
      opacity: 0;
    }
  }
  @keyframes pop {
    from {
      transform: scale(0.6);
    }
  }
  .leave {
    justify-self: center;
    margin-top: var(--s4);
    color: var(--grey);
  }
  .offline,
  .fail {
    margin-top: var(--s3);
    padding: var(--s3) var(--s4);
    border-radius: 12px;
    background: var(--ink);
    color: var(--white);
    text-align: center;
  }
  .fail {
    display: grid;
    gap: var(--s3);
    justify-items: center;
  }
</style>
