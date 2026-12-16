// Resilient SSE follower for the guest and staff pages (spec 04 §5.1, spec 10 §3.2).
// - Fetches full state first, then opens the stream with `after=<seq>` so missed events replay.
// - Never trusts a stream that was in the background: on visible/pageshow/online it closes,
//   re-fetches state and reopens.
// - Watchdog: no message for 35 s while visible → reconnect with backoff 1, 2, 4, 8, 15 s.
// - After 3 failed connects in a row, polls the state every 5 s and retries the stream now and then.

export type ConnectionStatus = 'connecting' | 'open' | 'offline';

export interface FollowOptions<S extends { seq: number }> {
  stateUrl: string;
  streamUrl: string;
  eventTypes: string[];
  /** Event types whose data is the whole state (default: the `order.*` types). */
  stateEvents?: string[];
  onState: (state: S, source: 'fetch' | 'event' | 'poll') => void;
  onEvent?: (type: string, data: unknown) => void;
  onConnection?: (status: ConnectionStatus) => void;
  onNotFound?: () => void;
  heartbeatTimeoutMs?: number;
  offlineAfterMs?: number;
  pollMs?: number;
}

export interface Follower {
  stop(): void;
  resync(): void;
}

const BACKOFF = [1000, 2000, 4000, 8000, 15000];

export function follow<S extends { seq: number }>(o: FollowOptions<S>): Follower {
  const heartbeatTimeout = o.heartbeatTimeoutMs ?? 35_000;
  const offlineAfter = o.offlineAfterMs ?? 10_000;
  const pollMs = o.pollMs ?? 5_000;
  const stateEvents = o.stateEvents ?? o.eventTypes.filter((t) => t.startsWith('order.'));

  let es: EventSource | null = null;
  let seq = 0;
  let failures = 0;
  let stopped = false;
  let status: ConnectionStatus = 'connecting';
  let lastOpenAt = Date.now();
  let watchdog: ReturnType<typeof setTimeout> | undefined;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let poller: ReturnType<typeof setInterval> | undefined;
  let offlineTimer: ReturnType<typeof setInterval> | undefined;
  let generation = 0;

  const setStatus = (s: ConnectionStatus) => {
    if (s === status) return;
    status = s;
    o.onConnection?.(s);
  };

  const accept = (state: S, source: 'fetch' | 'event' | 'poll') => {
    if (state.seq < seq) return; // never go backwards
    seq = state.seq;
    o.onState(state, source);
  };

  async function fetchState(source: 'fetch' | 'poll'): Promise<boolean> {
    try {
      const res = await fetch(o.stateUrl, { cache: 'no-store' });
      if (res.status === 404) {
        o.onNotFound?.();
        stop();
        return false;
      }
      if (!res.ok) return false;
      accept((await res.json()) as S, source);
      return true;
    } catch {
      return false;
    }
  }

  function closeStream() {
    clearTimeout(watchdog);
    es?.close();
    es = null;
  }

  function armWatchdog() {
    clearTimeout(watchdog);
    watchdog = setTimeout(() => {
      if (document.visibilityState === 'visible') fail();
    }, heartbeatTimeout);
  }

  function fail() {
    closeStream();
    failures++;
    if (failures >= 3) startPolling();
    const delay = BACKOFF[Math.min(failures - 1, BACKOFF.length - 1)] ?? 15000;
    clearTimeout(retry);
    retry = setTimeout(() => void connect(), delay);
  }

  function startPolling() {
    if (poller) return;
    poller = setInterval(() => {
      if (document.visibilityState === 'visible') void fetchState('poll');
    }, pollMs);
  }

  function stopPolling() {
    clearInterval(poller);
    poller = undefined;
  }

  async function connect() {
    if (stopped) return;
    const gen = ++generation;
    closeStream();
    setStatus(status === 'open' ? 'connecting' : status);
    const ok = await fetchState('fetch');
    if (stopped || gen !== generation) return;
    if (!ok) return fail();
    const sep = o.streamUrl.includes('?') ? '&' : '?';
    const source = new EventSource(`${o.streamUrl}${sep}after=${seq}`);
    es = source;
    armWatchdog();
    const alive = () => {
      if (es !== source) return;
      failures = 0;
      lastOpenAt = Date.now();
      stopPolling();
      setStatus('open');
      armWatchdog();
    };
    source.addEventListener('heartbeat', alive);
    source.addEventListener('ready-to-stream', alive);
    for (const type of o.eventTypes) {
      source.addEventListener(type, (e) => {
        alive();
        const data = JSON.parse((e as MessageEvent).data) as unknown;
        if (stateEvents.includes(type)) accept(data as S, 'event');
        o.onEvent?.(type, data);
      });
    }
    // EventSource would retry on its own; we take over so state is always re-fetched first.
    source.onerror = () => {
      if (es === source) fail();
    };
  }

  function resync() {
    if (stopped) return;
    failures = 0;
    clearTimeout(retry);
    void connect();
  }

  const onVisible = () => {
    if (document.visibilityState === 'visible') resync();
  };
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('pageshow', resync);
  window.addEventListener('online', resync);
  document.addEventListener('resume', resync);

  offlineTimer = setInterval(() => {
    if (status !== 'open' && Date.now() - lastOpenAt > offlineAfter) setStatus('offline');
  }, 1000);

  function stop() {
    stopped = true;
    closeStream();
    clearTimeout(retry);
    stopPolling();
    clearInterval(offlineTimer);
    document.removeEventListener('visibilitychange', onVisible);
    window.removeEventListener('pageshow', resync);
    window.removeEventListener('online', resync);
    document.removeEventListener('resume', resync);
  }

  void connect();
  return { stop, resync };
}
