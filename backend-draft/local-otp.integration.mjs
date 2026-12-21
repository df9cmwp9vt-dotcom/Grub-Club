// Opt-in local Mailpit fixture only; not included in CI until provisioning is wired.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { localAuthVerifier } from './local-auth-adapter.mjs';
import { verifiedActor } from './verified-actor.mjs';

test('local email ownership rejects wrong and replayed codes', async () => {
  const key = process.env.QP_LOCAL_AUTH_KEY;
  const email = process.env.QP_LOCAL_OTP_EMAIL;
  const code = process.env.QP_LOCAL_OTP_CODE;
  const expectedId = process.env.QP_LOCAL_OTP_ID;
  assert.ok(process.env.QP_DISPOSABLE_AUTH === 'yes' && key && email && expectedId &&
    /^\d{6,8}$/.test(code ?? ''), 'Disposable OTP fixture required');
  assert.ok(email.endsWith('@example.invalid'), 'Synthetic address required');
  const origin = 'http://127.0.0.1:54321';
  async function verifyCode(token) {
    const response = await fetch(origin + '/auth/v1/verify', {
      method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, token, type: 'email' }),
      redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(10000)
    });
    return { status: response.status, ok: response.ok, body: await response.json() };
  }
  function rejected(result) {
    assert.ok([400, 403, 422].includes(result.status), 'Unexpected rejection status');
    assert.ok((result.body.error_code ?? result.body.code) === 'otp_expired', 'Expected OTP rejection');
    assert.ok(!result.body.access_token && !result.body.refresh_token, 'Unexpected session');
  }
  const wrong = (code[0] === '0' ? '1' : '0') + code.slice(1);
  rejected(await verifyCode(wrong));
  const valid = await verifyCode(code);
  assert.ok(valid.ok && typeof valid.body.access_token === 'string', 'OTP verification failed');
  const actor = await verifiedActor('Bearer ' + valid.body.access_token, localAuthVerifier(origin, key));
  assert.ok(actor?.id === expectedId, 'OTP actor mismatch');
  rejected(await verifyCode(code));
});
