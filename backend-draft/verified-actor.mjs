// Isolated draft; not wired into the public app or deployed.
// verifyUser must be a server-owned adapter to the configured project's
// auth.getUser(jwt), never a client-supplied callback or decoded JWT.
export async function verifiedActor(authorization, verifyUser) {
  const match = typeof authorization === 'string' &&
    /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i.exec(authorization);
  if (!match || authorization.length > 8192) return null;
  try {
    const { data, error } = await verifyUser(match[1]);
    const user = data?.user;
    if (error || !user || user.role !== 'authenticated' ||
        user.is_anonymous !== false ||
        typeof user.id !== 'string' ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user.id) ||
        typeof user.email !== 'string' || !user.email ||
        typeof user.email_confirmed_at !== 'string' ||
        !Number.isFinite(Date.parse(user.email_confirmed_at))) return null;
    return Object.freeze({ id: user.id });
  } catch {
    return null;
  }
}
