// Disposable loopback Auth only. Never use hosted credentials.
import { randomUUID, randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
const origin = 'http://127.0.0.1:54321';
const admin = process.env.QP_LOCAL_ADMIN_KEY;
const key = process.env.QP_LOCAL_AUTH_KEY;
if (process.env.QP_DISPOSABLE_AUTH !== 'yes' || !admin || !key || admin === key)
  throw new Error('Explicit disposable Auth opt-in and separate local keys required');
const ids = [];
async function request(path, method, body) {
  return fetch(origin + path, {
    method, headers: { apikey: admin, Authorization: 'Bearer ' + admin,
      'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(10000)
  });
}
async function fixture(confirmed) {
  const email = 'qp-' + randomUUID() + '@example.invalid';
  const password = randomBytes(32).toString('hex');
  const response = await request('/auth/v1/admin/users', 'POST',
    { email, password, email_confirm: confirmed });
  if (!response.ok) throw new Error('Local fixture creation failed: ' + response.status);
  const user = await response.json();
  if (typeof user.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(user.id))
    throw new Error('Fixture ID missing; destroy disposable stack');
  ids.push(user.id);
  if (user.email !== email || Boolean(user.email_confirmed_at) !== confirmed)
    throw new Error('Fixture confirmation state mismatch');
  return { email, password, id: user.id };
}
try {
  const a = await fixture(true), b = await fixture(false);
  const child = spawnSync(process.execPath, ['--test', 'backend-draft/local-auth.integration.mjs'], {
    env: { PATH: process.env.PATH, QP_LOCAL_AUTH_KEY: key,
      QP_LOCAL_CONFIRMED_EMAIL: a.email, QP_LOCAL_CONFIRMED_PASSWORD: a.password,
      QP_LOCAL_CONFIRMED_ID: a.id, QP_LOCAL_UNCONFIRMED_EMAIL: b.email,
      QP_LOCAL_UNCONFIRMED_PASSWORD: b.password },
    stdio: 'ignore', timeout: 60000
  });
  if (child.status !== 0) throw new Error('Local integration suite failed or timed out');
  console.log('Local integration suite exited successfully');
} catch {
  console.error('Local fixture or integration failure; inspect disposable stack privately');
  process.exitCode = 1;
} finally {
  for (const id of ids) {
    try {
      const response = await request('/auth/v1/admin/users/' + id, 'DELETE');
      if (!response.ok) throw new Error('Deletion failed');
    } catch {
      console.error('Fixture cleanup failed; destroy disposable stack');
      process.exitCode = 1;
    }
  }
}
