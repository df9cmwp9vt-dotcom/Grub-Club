// Opt-in disposable local integration; never run against hosted Auth.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { localAuthVerifier } from './local-auth-adapter.mjs';
import { verifiedActor } from './verified-actor.mjs';

test('real local Auth tokens enforce verified actor boundary', async () => {
  const origin = 'http://127.0.0.1:54321';
  // Supply only disposable local fixtures; never print credentials.
  const key = process.env.QP_LOCAL_AUTH_KEY;
  const email = process.env.QP_LOCAL_CONFIRMED_EMAIL;
  const password = process.env.QP_LOCAL_CONFIRMED_PASSWORD;
  const expectedId = process.env.QP_LOCAL_CONFIRMED_ID;
  assert.ok(key && email && password && expectedId, 'Local confirmed fixture required');
  const response = await fetch(origin + '/auth/v1/token?grant_type=password', {
    method: 'POST',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
    redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(10000)
  });
  assert.ok(response.ok, 'Local fixture sign-in failed');
  const session = await response.json();
  assert.ok(typeof session.access_token === 'string', 'Access token missing');
  const verify = localAuthVerifier(origin, key);
  const actor = await verifiedActor('Bearer ' + session.access_token, verify);
  assert.ok(actor?.id === expectedId, 'Verified actor mismatch');
  const parts = session.access_token.split('.');
  assert.ok(parts.length === 3 && parts[2].length > 0, 'Unexpected token format');
  parts[2] = (parts[2][0] === 'A' ? 'B' : 'A') + parts[2].slice(1);
  assert.ok(await verifiedActor('Bearer ' + parts.join('.'), verify) === null,
    'Modified signature accepted');
  assert.ok(await verifiedActor(undefined, verify) === null, 'Missing token accepted');
});

test('unconfirmed local fixture cannot obtain a password session', async () => {
  const key = process.env.QP_LOCAL_AUTH_KEY;
  const email = process.env.QP_LOCAL_UNCONFIRMED_EMAIL;
  const password = process.env.QP_LOCAL_UNCONFIRMED_PASSWORD;
  assert.ok(key && email && password, 'Local unconfirmed fixture required');
  assert.ok(email !== process.env.QP_LOCAL_CONFIRMED_EMAIL, 'Fixtures must be distinct');
  const response = await fetch('http://127.0.0.1:54321/auth/v1/token?grant_type=password', {
    method: 'POST',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
    redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(10000)
  });
  assert.ok(response.status === 400 || response.status === 403, 'Unexpected sign-in status');
  const result = await response.json();
  assert.ok(result.error_code === 'email_not_confirmed' || result.code === 'email_not_confirmed',
    'Expected explicit email confirmation rejection');
  assert.ok(!result.access_token && !result.refresh_token, 'Unconfirmed session issued');
});
