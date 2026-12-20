// Disposable integration adapter only. Never use hosted credentials here.
export function localAuthVerifier(origin, publishableKey) {
  if (origin !== 'http://127.0.0.1:54321' ||
      typeof publishableKey !== 'string' || !publishableKey)
    throw new Error('Local Auth configuration required');
  return async function verifyUser(jwt) {
    try {
      const response = await fetch(origin + '/auth/v1/user', {
        headers: { apikey: publishableKey, Authorization: 'Bearer ' + jwt },
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(5000)
      });
      if (!response.ok) return { error: true };
      return { data: { user: await response.json() }, error: null };
    } catch {
      return { error: true };
    }
  };
}
