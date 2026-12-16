import { afterEach, describe, expect, it } from 'vitest';
import { LEAD_CONSENT_VERSION } from '@hopsira/contracts';
import { lead } from '@hopsira/db';
import { testApp } from './helpers.ts';

let t: Awaited<ReturnType<typeof testApp>>;
afterEach(async () => t?.close());

const valid = {
  name: 'Ayşe Test',
  venueName: 'Test Kahve',
  phone: '+90 555 000 00 00',
  email: '',
  city: 'İzmir',
  message: '',
  consent: true,
  consentTextVersion: LEAD_CONSENT_VERSION,
  locale: 'tr',
  website: '',
};
const post = (payload: Record<string, unknown>) => t.app.inject({ method: 'POST', url: '/api/v1/public/leads', payload });

describe('leads', () => {
  it('stores a lead with the consent time and notice version', async () => {
    t = await testApp();
    const res = await post(valid);
    expect(res.statusCode).toBe(201);
    const rows = await t.db.select().from(lead);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      name: 'Ayşe Test',
      venueName: 'Test Kahve',
      email: null,
      consentTextVersion: LEAD_CONSENT_VERSION,
      locale: 'tr',
    });
    expect(rows[0]!.consentAt).toBeInstanceOf(Date);
  });

  it('refuses a lead without consent, without contact, or with an old notice version', async () => {
    t = await testApp();
    expect((await post({ ...valid, consent: false })).json()).toMatchObject({ error: 'invalid', fields: ['consent'] });
    expect((await post({ ...valid, phone: '', email: '' })).json()).toMatchObject({ fields: ['phone'] });
    expect((await post({ ...valid, consentTextVersion: 'old' })).statusCode).toBe(400);
    expect((await post({ ...valid, email: 'not-an-email' })).json()).toMatchObject({ fields: ['email'] });
    expect(await t.db.select().from(lead)).toHaveLength(0);
  });

  it('answers a filled honeypot like a success but stores nothing', async () => {
    t = await testApp();
    expect((await post({ ...valid, website: 'http://spam.example' })).statusCode).toBe(201);
    expect(await t.db.select().from(lead)).toHaveLength(0);
  });

  it('rate-limits per IP', async () => {
    t = await testApp({ LEAD_LIMIT_PER_HOUR: '1' });
    expect((await post(valid)).statusCode).toBe(201);
    expect((await post(valid)).statusCode).toBe(429);
  });
});
