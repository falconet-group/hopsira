<script lang="ts">
  // Demo request with a KVKK notice and the consent version stored with the lead (spec 01 W-4).
  import type { Locale } from '@hopsira/contracts';
  import { LEAD_CONSENT_VERSION } from '@hopsira/contracts/constants';
  import type { Messages } from '@hopsira/i18n';
  import { docHref } from '$lib/i18n';

  let { m, locale }: { m: Messages; locale: Locale } = $props();

  type Field = 'name' | 'venueName' | 'phone' | 'email' | 'city' | 'message' | 'consent';
  let v = $state({ name: '', venueName: '', phone: '', email: '', city: '', message: '', website: '' });
  let consent = $state(false);
  let errors = $state<Partial<Record<Field, string>>>({});
  let phase = $state<'idle' | 'sending' | 'done'>('idle');
  let formError = $state('');

  const emailOk = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
  const phoneOk = (s: string) => /^\+?[0-9 ()-]{7,25}$/.test(s);

  function validate() {
    const e: Partial<Record<Field, string>> = {};
    if (v.name.trim().length < 2) e.name = m.form.errors.required;
    if (v.venueName.trim().length < 2) e.venueName = m.form.errors.required;
    if (v.city.trim().length < 2) e.city = m.form.errors.required;
    if (v.phone.trim() && !phoneOk(v.phone.trim())) e.phone = m.form.errors.invalid;
    if (v.email.trim() && !emailOk(v.email.trim())) e.email = m.form.errors.invalid;
    if (!v.phone.trim() && !v.email.trim()) e.phone = m.form.errors.contact;
    if (!consent) e.consent = m.form.errors.consent;
    return e;
  }

  async function submit(ev: SubmitEvent) {
    ev.preventDefault();
    formError = '';
    errors = validate();
    const first = Object.keys(errors)[0];
    if (first) {
      document.getElementById(`lead-${first}`)?.focus();
      return;
    }
    phase = 'sending';
    try {
      const res = await fetch('/api/v1/public/leads', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...v, consent, consentTextVersion: LEAD_CONSENT_VERSION, locale }),
      });
      if (res.status === 201) {
        phase = 'done';
        return;
      }
      phase = 'idle';
      if (res.status === 429) formError = m.form.errors.rateLimited;
      else if (res.status === 400) {
        const body = (await res.json()) as { fields?: string[] };
        for (const f of body.fields ?? []) errors[f as Field] = m.form.errors.invalid;
        formError = m.form.errors.invalid;
      } else formError = m.form.errors.server;
    } catch {
      phase = 'idle';
      formError = m.form.errors.server;
    }
  }

  const fields: Array<{ key: Exclude<Field, 'consent' | 'message'>; label: string; type: string; auto: import('svelte/elements').FullAutoFill; optional?: boolean }> = $derived([
    { key: 'name', label: m.form.name, type: 'text', auto: 'name' },
    { key: 'venueName', label: m.form.venue, type: 'text', auto: 'organization' },
    { key: 'phone', label: m.form.phone, type: 'tel', auto: 'tel', optional: true },
    { key: 'email', label: m.form.email, type: 'email', auto: 'email', optional: true },
    { key: 'city', label: m.form.city, type: 'text', auto: 'address-level2' },
  ]);
</script>

{#if phase === 'done'}
  <p class="success" role="status" data-testid="lead-success">{m.form.success}</p>
{:else}
  <form novalidate onsubmit={submit} data-testid="lead-form">
    <p class="hint">{m.form.contactHint}</p>
    <div class="row">
      {#each fields as f (f.key)}
        <div class="field">
          <label for="lead-{f.key}">{f.label}{#if f.optional}<span class="opt"> ({m.form.optional})</span>{/if}</label>
          <input
            id="lead-{f.key}"
            name={f.key}
            type={f.type}
            autocomplete={f.auto}
            dir={f.type === 'tel' || f.type === 'email' ? 'ltr' : undefined}
            bind:value={v[f.key]}
            aria-invalid={errors[f.key] ? 'true' : undefined}
            aria-describedby={errors[f.key] ? `lead-${f.key}-err` : undefined}
          />
          {#if errors[f.key]}<p class="err" id="lead-{f.key}-err">{errors[f.key]}</p>{/if}
        </div>
      {/each}
    </div>
    <div class="field">
      <label for="lead-message">{m.form.message}<span class="opt"> ({m.form.optional})</span></label>
      <textarea id="lead-message" name="message" rows="3" maxlength="1000" bind:value={v.message}></textarea>
    </div>
    <div class="trap" aria-hidden="true">
      <label for="lead-website">Website</label>
      <input id="lead-website" name="website" type="text" tabindex="-1" autocomplete="off" bind:value={v.website} />
    </div>
    <p class="notice">{m.form.notice} <a href={docHref(locale, 'kvkk')}>{m.form.noticeLink}</a></p>
    <div class="consent">
      <input
        id="lead-consent"
        type="checkbox"
        bind:checked={consent}
        aria-invalid={errors.consent ? 'true' : undefined}
        aria-describedby={errors.consent ? 'lead-consent-err' : undefined}
      />
      <label for="lead-consent">{m.form.consent}</label>
    </div>
    {#if errors.consent}<p class="err" id="lead-consent-err">{errors.consent}</p>{/if}
    {#if formError}<p class="err" role="alert">{formError}</p>{/if}
    <button class="btn btn-primary submit" type="submit" disabled={phase === 'sending'}>
      {phase === 'sending' ? m.form.sending : m.form.submit}
    </button>
  </form>
{/if}

<style>
  form {
    display: grid;
    gap: var(--s4);
  }
  .row {
    display: grid;
    gap: var(--s4);
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  }
  .field {
    display: grid;
    gap: 6px;
  }
  label {
    font-weight: var(--w-label);
  }
  .opt {
    color: var(--grey);
    font-weight: var(--w-body);
  }
  input[type='text'],
  input[type='tel'],
  input[type='email'],
  textarea {
    width: 100%;
    min-height: 52px;
    padding: 12px 14px;
    border: 2px solid #b9b6ae;
    border-radius: var(--r-input);
    background: var(--white);
    color: var(--ink);
    font: inherit;
  }
  input:focus-visible,
  textarea:focus-visible {
    border-color: var(--orange-dark);
  }
  [aria-invalid='true'] {
    border-color: var(--danger) !important;
  }
  .hint,
  .notice {
    font-size: 14px;
    color: var(--grey);
  }
  .consent {
    display: grid;
    grid-template-columns: 28px 1fr;
    gap: var(--s3);
    align-items: start;
  }
  .consent input {
    width: 24px;
    height: 24px;
    margin: 2px 0 0;
    accent-color: var(--orange-dark);
  }
  .consent label {
    font-weight: var(--w-body);
  }
  .err {
    color: var(--danger);
    font-size: 14px;
    font-weight: var(--w-label);
  }
  .trap {
    position: absolute;
    inset-inline-start: -10000px;
    width: 1px;
    height: 1px;
    overflow: hidden;
  }
  .submit {
    justify-self: start;
    min-height: 56px;
    min-width: 160px;
  }
  .success {
    background: var(--white);
    border-radius: var(--r-tile);
    padding: var(--s5);
    font-weight: var(--w-headline);
    font-size: 18px;
  }
</style>
