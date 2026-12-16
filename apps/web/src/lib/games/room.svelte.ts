// One two-player room as seen from this phone: follows the room live (same resilient follower
// as the order), sends moves, rematch and leave. The server decides everything; this only shows.
import { ROOM_EVENT, type GameKey, type RoomView } from '@hopsira/games';
import { follow, type ConnectionStatus, type Follower } from '@hopsira/realtime-client';

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data: T & { error?: string; room?: RoomView; roomId?: string; game?: GameKey };
}

export async function gamesPost<T>(url: string, body: unknown = {}): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({}))) as ApiResult<T>['data'];
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: { error: 'offline' } as ApiResult<T>['data'] };
  }
}

/** What the board, player bar and result panel need from a room, wherever it runs: on the
 *  server (RoomClient) or on this phone against the computer (LocalRoom). */
export interface GameRoom<S = unknown> {
  readonly view: RoomView<S> | null;
  readonly conn: ConnectionStatus;
  readonly gone: boolean;
  readonly busy: boolean;
  readonly error: string | null;
  readonly skew: number;
  start(): void;
  stop(): void;
  move(move: unknown): Promise<boolean>;
  rematch(): Promise<boolean>;
  leave(): Promise<void>;
}

export class RoomClient<S = unknown> implements GameRoom<S> {
  view = $state<RoomView<S> | null>(null);
  conn = $state<ConnectionStatus>('connecting');
  /** The server no longer has this room (it ended long ago or the API restarted). */
  gone = $state(false);
  busy = $state(false);
  error = $state<string | null>(null);
  /** Server clock minus this phone's clock, for timers. */
  skew = 0;
  private follower: Follower | undefined;

  constructor(
    private api: string,
    readonly roomId: string,
    initial?: RoomView<S>,
  ) {
    if (initial) this.set(initial);
  }

  private get url() {
    return `${this.api}/rooms/${this.roomId}`;
  }

  start() {
    this.follower = follow<RoomView<S>>({
      stateUrl: this.url,
      streamUrl: `${this.url}/stream`,
      eventTypes: [ROOM_EVENT],
      stateEvents: [ROOM_EVENT],
      onState: (v) => this.set(v),
      onConnection: (c) => (this.conn = c),
      onNotFound: () => (this.gone = true),
    });
  }

  stop() {
    this.follower?.stop();
  }

  private set(v: RoomView<S>) {
    if (this.view && v.seq < this.view.seq) return;
    this.view = v;
    this.skew = Date.parse(v.now) - Date.now();
  }

  /** Server time now, by this phone's clock plus the measured difference. */
  serverNow() {
    return Date.now() + this.skew;
  }

  private async send(path: string, body: unknown = {}): Promise<boolean> {
    this.busy = true;
    this.error = null;
    const r = await gamesPost<RoomView<S>>(`${this.url}${path}`, body);
    this.busy = false;
    if (r.ok) {
      if ('roomId' in r.data) this.set(r.data as RoomView<S>);
      return true;
    }
    if (r.data.room) this.set(r.data.room as RoomView<S>);
    this.error = r.data.error ?? 'error';
    return false;
  }

  /** Ignored while a move is on its way, so a double tap sends one move. */
  move(move: unknown) {
    if (!this.view || this.busy) return Promise.resolve(false);
    return this.send('/moves', { seq: this.view.seq, move });
  }

  rematch() {
    return this.send('/rematch');
  }

  async leave() {
    await this.send('/leave');
    this.stop();
  }
}
