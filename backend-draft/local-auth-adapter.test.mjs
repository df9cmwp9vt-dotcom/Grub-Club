import test from 'node:test';
import assert from 'node:assert/strict';
import { localAuthVerifier } from './local-auth-adapter.mjs';
import { verifiedActor } from './verified-actor.mjs';

const origin = 'http://127.0.0.1:54321';
const verify = localAuthVerifier(origin, 'synthetic-key');
const user = { id: '12345678-1234-1234-1234-123456789abc', role: 'authenticated',
  is_anonymous: false, email: 'test@example.invalid', email_confirmed_at: '2026-01-01T00:00:00Z' };

test('rejects nonlocal origins and missing key', () => {
  for (const url of ['https://example.invalid', origin + '/', origin + '@example.invalid'])
    assert.throws(() => localAuthVerifier(url, 'key'));
  assert.throws(() => localAuthVerifier(origin, ''));
});

test('maps successful response and forwards exact request', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json(user));
  assert.deepEqual(await verifiedActor('Bearer a.b.c', verify), { id: user.id });
  const [url, options] = mock.mock.calls[0].arguments;
  assert.equal(url, origin + '/auth/v1/user');
  assert.deepEqual(options.headers, { apikey: 'synthetic-key', Authorization: 'Bearer a.b.c' });
  assert.equal(options.redirect, 'error');
  assert.equal(options.cache, 'no-store');
  assert.ok(options.signal instanceof AbortSignal);
});

for (const status of [301, 401, 403, 429, 500]) {
  test('fails closed on HTTP ' + status, async t => {
    t.mock.method(globalThis, 'fetch', async () => new Response(null, { status }));
    assert.equal(await verifiedActor('Bearer a.b.c', verify), null);
  });
}
test('fails closed on malformed JSON', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('not json'));
  assert.equal(await verifiedActor('Bearer a.b.c', verify), null);
});
test('fails closed on network or redirect rejection', async t => {
  t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('fetch failed'); });
  assert.equal(await verifiedActor('Bearer a.b.c', verify), null);
});
test('fails closed on timeout rejection', async t => {
  t.mock.method(globalThis, 'fetch', async () => { throw new DOMException('timeout', 'TimeoutError'); });
  assert.equal(await verifiedActor('Bearer a.b.c', verify), null);
});
test('rejects unconfirmed user even on HTTP success', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ ...user, email_confirmed_at: null }));
  assert.equal(await verifiedActor('Bearer a.b.c', verify), null);
});
