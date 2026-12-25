// State of one open cashier panel: sign-in, the live order list and the actions on an order.
// Live updates: the stream sends a small "panel" event on every change at this cafe (from this
// till, another till, the printer or a guest); the panel then fetches the state. The follower
// reconnects by itself and falls back to polling on a bad connection.
import type { CounterOrder, HistoryResponse, PanelState } from '@hopsira/contracts';
import { follow, type ConnectionStatus, type Follower } from '@hopsira/realtime-client';
import { t } from './tr';

export type Phase = 'loading' | 'missing' | 'login' | 'panel';

export class CashierStore {
  readonly base: string;
  phase = $state<Phase>('loading');
  name = $state('');
  state = $state<PanelState | null>(null);
  conn = $state<ConnectionStatus>('connecting');
  now = $state(Date.now());
  /** Order id (or "add") with a request in flight: its buttons wait. */
  busy = $state<string | null>(null);
  error = $state('');
  loginError = $state('');
  history = $state<HistoryResponse | null>(null);
  /** The order just added by hand: its own QR is offered once (the token is never stored). */
  fresh = $state<{ orderId: string; number: number; guestPath: string } | null>(null);

  private follower: Follower | undefined;
  private tick: ReturnType<typeof setInterval> | undefined;
  private poll: ReturnType<typeof setInterval> | undefined;
  private errorTimer: ReturnType<typeof setTimeout> | undefined;

  preparing = $derived(
    (this.state?.orders ?? [])
      .filter((o) => o.status === 'waiting' || o.status === 'preparing')
      .sort((a, b) => Date.parse(a.etaAt ?? a.createdAt) - Date.parse(b.etaAt ?? b.createdAt)),
  );
  ready = $derived(
    (this.state?.orders ?? []).filter((o) => o.status === 'ready').sort((a, b) => Date.parse(a.readyAt ?? '') - Date.parse(b.readyAt ?? '')),
  );
  done = $derived((this.state?.orders ?? []).filter((o) => o.status === 'completed'));

  constructor(readonly slug: string) {
    this.base = `/api/v1/cashier/${slug}`;
  }

  async start() {
    const res = await fetch(this.base, { cache: 'no-store' }).catch(() => null);
    if (!res || res.status === 404) return void (this.phase = res ? 'missing' : 'loading');
    if (!res.ok) return;
    const info = (await res.json()) as { name: string; signedIn: boolean };
    this.name = info.name;
    if (info.signedIn) this.open();
    else this.phase = 'login';
  }

  async login(pin: string) {
    this.loginError = '';
    const res = await fetch(`${this.base}/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ pin }) }).catch(() => null);
    if (res?.ok) return this.open();
    if (res?.status === 429) {
      const minutes = Math.max(1, Math.ceil(Number(res.headers.get('retry-after') ?? 60) / 60));
      this.loginError = t.login.locked.replace('{minutes}', String(minutes));
    } else this.loginError = res?.status === 401 ? t.login.wrong : t.errors.generic!;
  }

  async logout() {
    await fetch(`${this.base}/session`, { method: 'DELETE' }).catch(() => null);
    this.close();
    this.state = null;
    this.phase = 'login';
  }

  private open() {
    this.phase = 'panel';
    this.follower = follow<PanelState>({
      stateUrl: `${this.base}/state`,
      streamUrl: `${this.base}/stream`,
      eventTypes: ['panel'],
      stateEvents: [],
      onState: (s) => this.accept(s),
      onEvent: () => void this.refresh(),
      onConnection: (c) => (this.conn = c),
    });
    this.tick = setInterval(() => (this.now = Date.now()), 1000);
    // Also without any event: the day rolls over, a device is signed out, a missed event is caught up.
    this.poll = setInterval(() => void this.refresh(), 20_000);
  }

  close() {
    this.follower?.stop();
    clearInterval(this.tick);
    clearInterval(this.poll);
  }

  private accept(s: PanelState) {
    if (this.state && s.seq < this.state.seq) return;
    this.state = s;
  }

  async refresh() {
    const res = await fetch(`${this.base}/state`, { cache: 'no-store' }).catch(() => null);
    if (res?.ok) this.accept((await res.json()) as PanelState);
    else if (res?.status === 401) {
      this.close();
      this.phase = 'login';
    }
  }

  private fail(code?: string) {
    this.error = t.errors[code ?? ''] ?? t.errors.generic!;
    clearTimeout(this.errorTimer);
    this.errorTimer = setTimeout(() => (this.error = ''), 6000);
  }

  private async post<T>(key: string, path: string, body: object = {}): Promise<T | null> {
    if (this.busy) return null;
    this.busy = key;
    this.error = '';
    try {
      const res = await fetch(`${this.base}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      if (res.ok) return (await res.json()) as T;
      if (res.status === 401) {
        this.close();
        this.phase = 'login';
        return null;
      }
      this.fail(((await res.json().catch(() => null)) as { error?: string } | null)?.error);
      return null;
    } catch {
      this.fail();
      return null;
    } finally {
      this.busy = null;
      void this.refresh();
    }
  }

  async add(input: { number?: number; note?: string; etaMinutes?: number }): Promise<boolean> {
    const made = await this.post<{ order: CounterOrder; guestToken: string }>('add', '/orders', input);
    if (!made) return false;
    this.fresh = { orderId: made.order.orderId, number: made.order.number, guestPath: `/demo/o/${made.guestToken}?lang=tr` };
    return true;
  }

  plus5 = (o: CounterOrder) => this.post(o.orderId, `/orders/${o.orderId}/eta`, { addMinutes: 5 });
  setMinutes = (o: CounterOrder, minutes: number) => this.post(o.orderId, `/orders/${o.orderId}/eta`, { minutesFromNow: minutes });
  markReady = (o: CounterOrder) => this.post(o.orderId, `/orders/${o.orderId}/status`, { status: 'ready' });
  ringAgain = (o: CounterOrder) => this.post(o.orderId, `/orders/${o.orderId}/ring`);
  async markDone(o: CounterOrder) {
    await this.post(o.orderId, `/orders/${o.orderId}/status`, { status: 'completed' });
    if (this.fresh?.orderId === o.orderId) this.fresh = null;
  }

  async loadHistory() {
    const res = await fetch(`${this.base}/history?days=60`, { cache: 'no-store' }).catch(() => null);
    if (res?.ok) this.history = (await res.json()) as HistoryResponse;
  }
}
