// Local disposable stack only; configure confirmation template as {{ .Token }}.
import { randomUUID, randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
const auth = 'http://127.0.0.1:54321';
const mail = 'http://127.0.0.1:54324';
const key = process.env.QP_LOCAL_AUTH_KEY;
const admin = process.env.QP_LOCAL_ADMIN_KEY;
if (process.env.QP_DISPOSABLE_AUTH !== 'yes' || !key || !admin || key === admin)
  throw new Error('Disposable local stack and separate keys required');
const email = 'qp-otp-' + randomUUID() + '@example.invalid';
let id;
async function request(url, options = {}) {
  return fetch(url, { ...options, redirect: 'error', cache: 'no-store',
    signal: AbortSignal.timeout(5000) });
}
try {
  const signup = await request(auth + '/auth/v1/signup', {
    method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: randomBytes(32).toString('hex') })
  });
  if (!signup.ok) throw new Error('Signup failed');
  const body = await signup.json();
  const user = body.user ?? body;
  if (!/^[0-9a-f-]{36}$/i.test(user.id ?? '')) throw new Error('Missing fixture ID');
  id = user.id;
  if (user.email !== email || user.email_confirmed_at || body.access_token || body.refresh_token)
    throw new Error('Unexpected signup state');
  let code;
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline && !code) {
    const query = new URLSearchParams({ query: 'to:' + email, limit: '10' });
    const search = await request(mail + '/api/v1/search?' + query);
    if (!search.ok) throw new Error('Mail search failed');
    const result = await search.json();
    for (const summary of result.messages ?? []) {
      if (typeof summary.ID !== 'string') continue;
      const response = await request(mail + '/api/v1/message/' + encodeURIComponent(summary.ID));
      if (!response.ok) throw new Error('Mail retrieval failed');
      const message = await response.json();
      if (!Array.isArray(message.To) || !message.To.some(x => x.Address === email)) continue;
      const text = (message.Text ?? '').trim();
      if (!/^\d{6,8}$/.test(text)) throw new Error('Expected code-only confirmation template');
      code = text;
      break;
    }
    if (!code) await delay(500);
  }
  if (!code) throw new Error('No matching confirmation email');
  const child = spawnSync(process.execPath, ['--test', 'backend-draft/local-otp.integration.mjs'], {
    env: { PATH: process.env.PATH, QP_DISPOSABLE_AUTH: 'yes', QP_LOCAL_AUTH_KEY: key,
      QP_LOCAL_OTP_EMAIL: email, QP_LOCAL_OTP_CODE: code, QP_LOCAL_OTP_ID: id },
    stdio: 'ignore', timeout: 60000
  });
  if (child.status !== 0) throw new Error('OTP suite failed');
  console.log('Local OTP suite exited successfully');
} catch {
  console.error('Local OTP fixture or test failed; inspect disposable stack privately');
  process.exitCode = 1;
} finally {
  if (id) {
    try {
      const response = await request(auth + '/auth/v1/admin/users/' + id, {
        method: 'DELETE', headers: { apikey: admin, Authorization: 'Bearer ' + admin }
      });
      if (!response.ok) throw new Error('Cleanup failed');
    } catch {
      console.error('OTP fixture cleanup failed; destroy disposable stack');
      process.exitCode = 1;
    }
  }
}
