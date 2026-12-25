// The guest's order session, shared by the order screen, the game library and every game.
// It lives in the guest layout, so the live order connection, the unlocked sound, the screen
// wake lock and the Ready alert keep running while the guest moves between them.
import { getContext, setContext } from 'svelte';
import type { DemoOrderState } from '@hopsira/contracts';
import { fmt, intlTag, loadMessages, type Locale, type Messages } from '@hopsira/i18n';
import { loadGameMessages, type GameMessages } from '@hopsira/i18n/games';
import { follow, type ConnectionStatus, type Follower } from '@hopsira/realtime-client';
import { Alerter, isIos } from '$lib/alert';
import { SoundBus } from './sound';

const KEY = Symbol('guest-session');

export class GuestSession {
  readonly token: string;
  readonly orderApi: string;
  readonly gamesApi: string;

  locale = $state<Locale>('tr');
  m = $state<Messages>() as Messages;
  g = $state<GameMessages>() as GameMessages;
  order = $state<DemoOrderState | null>(null);
  conn = $state<ConnectionStatus>('connecting');
  notFound = $state(false);
  unlocked = $state(false);
  wakeOn = $state(false);
  ringing = $state(false);
  muted = $state(false);
  /** Closed by "Geliyorum" before the server confirmed it. */
  dismissed = $state(false);
  now = $state(Date.now());
  ios = $state(false);
  /** Opened by number alone at the counter QR: status and the Ready alert only (spec 12 §5). */
  reduced = $state(false);
  /** Goes up whenever the stamp card may have changed; the card on the order screen fetches again. */
  loyaltyTick = $state(0);

  readonly alerter = new Alerter();
  readonly sound = new SoundBus();
  private follower: Follower | undefined;
  private tick: ReturnType<typeof setInterval> | undefined;

  showTakeover = $derived(this.order?.status === 'ready' && !this.order.acknowledgedAt && !this.dismissed);
  etaAt = $derived(this.order ? Date.parse(this.order.createdAt) + this.order.etaSeconds * 1000 : 0);
  /** Share of the estimated wait still left, 1 → 0. */
  fraction = $derived(this.order ? Math.max(0, this.etaAt - this.now) / (this.order.etaSeconds * 1000) : 1);
  etaClock = $derived(
    this.order ? new Intl.DateTimeFormat(intlTag(this.locale), { hour: '2-digit', minute: '2-digit' }).format(this.etaAt) : '',
  );
  etaText = $derived(
    this.order && this.order.status !== 'ready' && this.order.status !== 'completed'
      ? fmt(this.m.guest.eta, { time: this.etaClock })
      : null,
  );

  constructor(token: string, locale: Locale, m: Messages, g: GameMessages) {
    this.token = token;
    this.orderApi = `/api/v1/public/demo/guest/${token}`;
    this.gamesApi = `/api/v1/public/games/guest/${token}`;
    this.locale = locale;
    this.m = m;
    this.g = g;
  }

  /** Link inside the guest pages that keeps the chosen language. */
  href(path = '') {
    return `/demo/o/${this.token}${path}?lang=${this.locale}`;
  }

  private onVisible = async () => {
    if (document.visibilityState === 'visible') this.wakeOn = await this.alerter.resume();
  };

  start() {
    this.ios = isIos();
    this.follower = follow<DemoOrderState>({
      stateUrl: this.orderApi,
      streamUrl: `${this.orderApi}/stream`,
      eventTypes: ['order.status', 'order.scheduled', 'order.acknowledged', 'order.eta', 'order.ring', 'loyalty'],
      onState: (s, source) => {
        this.order = s;
        if (source !== 'event') {
          this.reduced = s.reduced === true; // only the state fetch says so; stream events never do
          this.loyaltyTick++; // first load, reconnect, back to the foreground
        }
      },
      onEvent: (type) => {
        if (type === 'loyalty') this.loyaltyTick++;
      },
      onConnection: (c) => (this.conn = c),
      onNotFound: () => (this.notFound = true),
    });
    this.tick = setInterval(() => (this.now = Date.now()), 1000);
    document.addEventListener('visibilitychange', this.onVisible);
  }

  stop() {
    this.follower?.stop();
    clearInterval(this.tick);
    this.alerter.release();
    this.sound.close();
    document.removeEventListener('visibilitychange', this.onVisible);
  }

  async unlock() {
    const r = await this.alerter.unlock();
    this.unlocked = r.sound;
    this.wakeOn = r.wake;
  }

  stopRing() {
    this.alerter.stopRinging();
    this.ringing = false;
  }

  /** "Geliyorum": closes the Ready card at once; keepalive lets the request finish while the review tab opens. */
  async coming() {
    this.dismissed = true;
    this.stopRing();
    if (this.reduced) return; // a number-only session closes the card on this phone only
    const res = await fetch(`${this.orderApi}/ack`, { method: 'POST', keepalive: true }).catch(() => null);
    if (res?.ok) this.order = (await res.json()) as DemoOrderState;
    else if (res?.status !== 409) this.dismissed = false; // not recorded: bring the card back to try again
  }

  mute() {
    this.muted = true;
    this.stopRing();
  }

  async pickLang(l: Locale) {
    const [m, g] = await Promise.all([loadMessages(l), loadGameMessages(l)]);
    this.m = m;
    this.g = g;
    this.locale = l;
    const u = new URL(location.href);
    u.searchParams.set('lang', l);
    history.replaceState(history.state, '', u);
  }
}

export const setSession = (s: GuestSession) => setContext(KEY, s);
export const getSession = () => getContext<GuestSession>(KEY);
