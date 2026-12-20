// Offline unit regression; no hosted accounts or credentials.
import test from 'node:test';
import assert from 'node:assert/strict';
import { verifiedActor } from './verified-actor.mjs';

const id = '12345678-1234-1234-1234-123456789abc';
const user = { id, role: 'authenticated', is_anonymous: false,
  email: 'student@example.invalid', email_confirmed_at: '2026-01-01T00:00:00Z' };
const token = 'abc.def.ghi';
const header = 'Bearer ' + token;
const response = (u = user) => ({ data: { user: u }, error: null });

test('returns only immutable verified actor and forwards exact token', async () => {
  const actor = await verifiedActor(header, async jwt => {
    assert.equal(jwt, token);
    return response();
  });
  assert.deepEqual(actor, { id });
  assert.ok(Object.isFrozen(actor));
});

for (const value of [null, '', 'Basic abc', 'Bearer abc', 'Bearer abc.def.ghi extra',
  'Bearer ' + 'a'.repeat(8192) + '.b.c']) {
  test('malformed or oversized header rejected: ' + String(value).slice(0, 24), async () => {
    let calls = 0;
    assert.equal(await verifiedActor(value, async () => { calls++; return response(); }), null);
    assert.equal(calls, 0);
  });
}

for (const patch of [{ role: 'service_role' }, { is_anonymous: true },
  { is_anonymous: undefined }, { email: '' }, { email_confirmed_at: null },
  { email_confirmed_at: 'invalid' }, { id: 'spoof' }]) {
  test('rejects invalid identity: ' + JSON.stringify(patch), async () => {
    assert.equal(await verifiedActor(header, async () => response({ ...user, ...patch })), null);
  });
}

test('provider error overrides returned user', async () => {
  assert.equal(await verifiedActor(header, async () => ({ ...response(), error: new Error('denied') })), null);
});
test('provider outage fails closed', async () => {
  assert.equal(await verifiedActor(header, async () => { throw new Error('offline'); }), null);
});
