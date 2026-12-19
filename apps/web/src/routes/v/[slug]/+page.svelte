<script lang="ts">
  // Branch landing after scanning the counter QR (spec 08 §1.1): the guest types the order
  // number, and the 2-character check code where the branch uses one.
  import { onMount, untrack } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { dirOf, fmt, loadMessages, type Locale } from '@hopsira/i18n';
  import type { VenueInfo, VenueLookupResponse } from '@hopsira/contracts';
  import LangSwitcher from '$lib/components/LangSwitcher.svelte';

  let { data } = $props();
  let locale = $state<Locale>(untrack(() => data.locale));
  let m = $state(untrack(() => data.m));
  const pick = async (l: Locale) => {
    m = await loadMessages(l);
    locale = l;
    try {
      localStorage.setItem('hopsira.lang', l);
    } catch {
      /* storage blocked */
    }
  };

  const api = $derived(`/api/v1/public/demo/venues/${page.params.slug ?? ''}`);
  let venue = $state<VenueInfo | null>(null);
  let gone = $state(false);
  let number = $state('');
  let code = $state('');
  let busy = $state(false);
  /** Which message to show; kept as a key so it follows a language change. */
  let problem = $state<'notFound' | 'collected' | 'otherDay' | 'error' | 'wait' | null>(null);
  let waitUntil = $state(0);
  let now = $state(Date.now());
  let codeInput = $state<HTMLInputElement>();

  const waitSeconds = $derived(Math.max(0, Math.ceil((waitUntil - now) / 1000)));
  const complete = $derived(/^\d{1,3}$/.test(number) && Number(number) >= 1 && (!venue?.needsCode || code.length === 2));

  $effect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dirOf(locale);
    document.title = `${m.venue.title} · Hopsira`;
  });
  $effect(() => {
    if (problem === 'wait' && waitSeconds === 0) problem = null;
  });

  /** A random id for this browser, used by the server only to count wrong tries. */
  function clientKey(): string | undefined {
    try {
      let k = localStorage.getItem('hopsira.ck');
      if (!k || !/^[A-Za-z0-9_-]{8,64}$/.test(k)) {
        k = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
        localStorage.setItem('hopsira.ck', k);
      }
      return k;
    } catch {
      return undefined;
    }
  }

  onMount(() => {
    const tick = setInterval(() => (now = Date.now()), 500);
    void fetch(api)
      .then(async (r) => {
        if (r.ok) venue = (await r.json()) as VenueInfo;
        else gone = true;
      })
      .catch(() => (gone = true));
    return () => clearInterval(tick);
  });

  const onNumber = (e: Event) => {
    number = (e.currentTarget as HTMLInputElement).value.replace(/\D/g, '').slice(0, 3);
    if (number.length === 3) codeInput?.focus(); // on to the check code
    problem = problem === 'wait' ? problem : null;
  };
  const onCode = (e: Event) => {
    code = (e.currentTarget as HTMLInputElement).value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 2);
    problem = problem === 'wait' ? problem : null;
  };

  async function track(e: SubmitEvent) {
    e.preventDefault();
    if (!complete || busy || waitSeconds > 0) return;
    busy = true;
    problem = null;
    try {
      const res = await fetch(`${api}/lookup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ number: Number(number), ...(venue?.needsCode ? { code } : {}), clientKey: clientKey() }),
      });
      if (res.ok) {
        const { guestToken } = (await res.json()) as VenueLookupResponse;
        await goto(`/demo/o/${guestToken}?lang=${locale}`);
        return;
      }
      if (res.status === 429) {
        waitUntil = Date.now() + (Number(res.headers.get('retry-after')) || 30) * 1000;
        now = Date.now();
        problem = 'wait';
      } else {
        const err = ((await res.json().catch(() => null)) as { error?: string } | null)?.error;
        problem = err === 'collected' ? 'collected' : err === 'other_day' ? 'otherDay' : err === 'not_found' || res.status === 400 ? 'notFound' : 'error';
      }
    } catch {
      problem = 'error';
    } finally {
      busy = false;
    }
  }
</script>

<svelte:head>
  <meta name="description" content={m.venue.help} />
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="page">
  <header>
    <span class="banner">{m.venue.demoBanner}</span>
    <LangSwitcher {locale} label={m.langLabel} hrefFor={(l) => `?lang=${l}`} onpick={pick} />
  </header>

  <main id="main">
    {#if gone}
      <p class="box" role="alert" data-testid="venue-gone">{m.venue.gone}</p>
    {:else if venue}
      <form class="box" onsubmit={track} novalidate data-testid="venue-form">
        <p class="venue">{m.guest.venue}</p>
        <h1><label for="order-number">{m.venue.title}</label></h1>
        <div class="fields">
          <input
            id="order-number"
            class="num big"
            dir="ltr"
            inputmode="numeric"
            pattern="[0-9]*"
            autocomplete="off"
            maxlength="3"
            placeholder="57"
            value={number}
            oninput={onNumber}
            aria-describedby="venue-help"
            data-testid="venue-number"
          />
          {#if venue.needsCode}
            <div class="code">
              <label for="order-code">{m.venue.codeLabel}</label>
              <input
                id="order-code"
                class="num"
                dir="ltr"
                autocomplete="off"
                autocapitalize="characters"
                spellcheck="false"
                maxlength="2"
                placeholder="KM"
                value={code}
                oninput={onCode}
                bind:this={codeInput}
                data-testid="venue-code"
              />
            </div>
          {/if}
        </div>
        <button class="btn btn-primary go" disabled={!complete || busy || waitSeconds > 0} data-testid="venue-track">
          {busy ? m.venue.checking : m.venue.track}
        </button>
        {#if problem}
          <p class="problem" role="alert" data-testid="venue-problem" data-problem={problem}>
            {problem === 'wait' ? fmt(m.venue.wait, { seconds: waitSeconds }) : m.venue[problem]}
          </p>
        {/if}
        <p class="help" id="venue-help">{m.venue.help}</p>
      </form>
    {/if}
  </main>

  <footer><img src="/brands/hopsira-logo.svg" alt="Hopsira" height="18" /><span>{m.venue.with}</span></footer>
</div>

<style>
  .page {
    min-height: 100dvh;
    display: grid;
    grid-template-rows: auto 1fr auto;
    gap: var(--s4);
    width: min(480px, 100%);
    margin-inline: auto;
    padding: var(--s3) var(--s4) var(--s4);
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .banner {
    font-size: 13px;
    font-weight: var(--w-label);
    color: var(--grey);
  }
  main {
    display: grid;
    align-content: start;
  }
  .box {
    display: grid;
    gap: var(--s4);
    background: var(--white);
    border-radius: var(--r-tile);
    padding: var(--s5);
    text-align: center;
  }
  .venue {
    font-weight: var(--w-label);
    color: var(--grey);
  }
  h1 {
    font-size: 28px;
    font-weight: var(--w-display);
    line-height: 1.15;
  }
  .fields {
    display: grid;
    gap: var(--s4);
    justify-items: center;
  }
  input {
    width: 100%;
    text-align: center;
    font-weight: var(--w-display);
    color: var(--ink);
    background: var(--stone, #f4f2ec);
    border: 2px solid transparent;
    border-radius: 18px;
    padding: var(--s3);
  }
  input:focus-visible {
    outline: none;
    border-color: var(--orange);
  }
  .big {
    font-size: 72px;
    line-height: 1.1;
    letter-spacing: 0.04em;
  }
  .code {
    display: grid;
    gap: var(--s2);
    width: min(220px, 100%);
  }
  .code label {
    font-size: 15px;
    font-weight: var(--w-label);
  }
  .code input {
    font-size: 36px;
    letter-spacing: 0.2em;
  }
  .go {
    min-height: 60px;
    font-size: 20px;
    width: 100%;
    border-radius: 18px;
  }
  .go[disabled] {
    opacity: 0.45;
  }
  .problem {
    color: var(--danger);
    font-weight: var(--w-label);
  }
  .help {
    font-size: 15px;
    color: #4f4f4b;
  }
  footer {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--s2);
    font-size: 13px;
    color: var(--grey);
  }
  footer img {
    height: 18px;
    width: auto;
  }
</style>
