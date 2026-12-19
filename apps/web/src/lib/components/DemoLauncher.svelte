<script lang="ts">
  // "Make your phone ring": a real sandbox order, a QR for the phone, and the staff panel
  // on this screen as the second screen (spec 01 W-3, spec 06 §2.6).
  import type { CreateDemoOrderResponse, CreateVenueResponse, Locale } from '@hopsira/contracts';
  import type { Messages } from '@hopsira/i18n';
  import StaffPanel from './StaffPanel.svelte';

  let { m, locale }: { m: Messages; locale: Locale } = $props();

  let phase = $state<'idle' | 'creating' | 'ready' | 'error'>('idle');
  let errorText = $state('');
  let order = $state<CreateDemoOrderResponse | null>(null);
  let guestUrl = $state('');
  let qrSvg = $state('');
  let usesLan = $state(false);

  const isLocalHost = () => ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

  async function start() {
    phase = 'creating';
    order = null;
    qrSvg = '';
    try {
      const res = await fetch('/api/v1/public/demo/orders', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ locale }),
      });
      if (res.status === 429) throw new Error(m.demo.rateLimited);
      if (!res.ok) throw new Error(m.demo.error);
      order = (await res.json()) as CreateDemoOrderResponse;

      // Public origin for the QR: the configured one (e.g. HTTPS tunnel), else this page's,
      // else (when opened as localhost) this PC's address on the Wi-Fi.
      let origin = location.origin;
      const cfg = await fetch('/api/v1/public/demo/config').then((r) => (r.ok ? r.json() : null)).catch(() => null);
      if (cfg?.publicOrigin && (isLocalHost() || cfg.publicOrigin.startsWith('https://'))) origin = cfg.publicOrigin;
      usesLan = origin !== location.origin && origin.startsWith('http://');
      guestUrl = `${origin}/demo/o/${order.guestToken}?lang=${locale}`;
      phase = 'ready';
      const QR = await import('qrcode');
      qrSvg = await QR.toString(guestUrl, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#111111', light: '#ffffff' } });
    } catch (e) {
      errorText = e instanceof Error && e.message ? e.message : m.demo.error;
      phase = 'error';
    }
  }

  /** The other way in: one QR on the counter, the guest types the order number. */
  let counterBusy = $state(false);
  async function startCounter() {
    counterBusy = true;
    try {
      const res = await fetch('/api/v1/public/demo/venues', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ locale }),
      });
      if (res.status === 429) throw new Error(m.demo.rateLimited);
      if (!res.ok) throw new Error(m.demo.error);
      const { staffToken } = (await res.json()) as CreateVenueResponse;
      location.assign(`/demo/c/${staffToken}?lang=${locale}`);
    } catch (e) {
      errorText = e instanceof Error && e.message ? e.message : m.demo.error;
      phase = 'error';
      counterBusy = false;
    }
  }

  const localGuestHref = $derived(order ? `/demo/o/${order.guestToken}?lang=${locale}` : '#');
  const staffHref = $derived(order ? `/demo/s/${order.staffToken}?lang=${locale}` : '#');
</script>

<div class="launcher">
  {#if phase !== 'ready'}
    <button class="btn btn-primary start" onclick={start} disabled={phase === 'creating'} data-testid="start-demo">
      {phase === 'creating' ? m.demo.starting : m.demo.start}
    </button>
    <button class="btn btn-secondary" onclick={startCounter} disabled={counterBusy || phase === 'creating'} data-testid="start-counter">
      {m.counter.start}
    </button>
    {#if phase === 'error'}<p class="error" role="alert">{errorText}</p>{/if}
    <p class="small">{m.demo.expires}</p>
  {:else if order}
    <div class="grid">
      <div class="panel scan">
        <h3>{m.demo.scanTitle}</h3>
        <div class="qr" role="img" aria-label={guestUrl}>
          {#if qrSvg}{@html qrSvg}{/if}
        </div>
        <p class="small">{m.demo.scanHelp}</p>
        {#if usesLan}<p class="small">{m.demo.lanNote}</p>{/if}
        <a class="btn btn-secondary" href={localGuestHref} data-testid="open-guest">{m.demo.openHere}</a>
      </div>
      <div class="panel">
        <h3>{m.demo.staffTitle}</h3>
        <StaffPanel {m} token={order.staffToken} compact />
        <a class="staff-link" href={staffHref} target="_blank" rel="noopener" data-testid="open-staff">{m.demo.staffOpen}</a>
      </div>
    </div>
    <button class="btn btn-quiet" onclick={start}>{m.demo.again}</button>
  {/if}
</div>

<style>
  .launcher {
    display: grid;
    gap: var(--s4);
    justify-items: start;
  }
  .start {
    min-height: 56px;
    font-size: 18px;
  }
  .grid {
    width: 100%;
    display: grid;
    gap: var(--s5);
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  }
  .panel {
    display: grid;
    gap: var(--s3);
    align-content: start;
  }
  .scan {
    background: var(--white);
    border-radius: var(--r-tile);
    padding: var(--s5);
  }
  h3 {
    font-size: 20px;
  }
  .qr {
    width: min(240px, 100%);
    aspect-ratio: 1;
    background: var(--white);
  }
  .qr :global(svg) {
    width: 100%;
    height: 100%;
  }
  .small {
    font-size: 14px;
    color: #4f4f4b; /* grey on stone is only 4.3:1 */
  }
  .staff-link {
    font-size: 15px;
    font-weight: var(--w-label);
  }
  .error {
    color: var(--danger);
    font-weight: var(--w-label);
  }
</style>
