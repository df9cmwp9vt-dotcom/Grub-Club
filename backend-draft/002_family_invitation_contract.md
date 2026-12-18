# Family invitation protocol — draft, not deployed

Use a trusted server endpoint, not browser-side privileged credentials. Existing family_links grants remain unchanged. No account discovery or public directory.

1. Student signs in and selects grocery and/or meal-plan scope (neither preselected). Server verifies session with Auth, derives student ID from verified identity, never request body. Student confirms intended recipient email and scope.
2. Server generates 32 random bytes using a cryptographic RNG, stores only SHA-256 digest, intended verified recipient email, student ID, scopes, creation/expiry and status. Expiry proposed 24 hours. Store in a non-exposed schema; deny anon/authenticated direct access. Do not log token or email in URLs/analytics; use fragment or manual code and POST body over HTTPS. No automatic redemption on GET or email scanner.
3. Recipient signs in, verifies email and explicitly accepts displayed scope. Server checks verified email against intended recipient using consistent provider normalization (no plus/dot alias guessing), rejects self-link, expired/revoked/used token and mismatched recipient. Generic failure response. Rate-limit creation and redemption by authenticated identity and network, with abuse monitoring and minimal retention.
4. In one database transaction lock invitation row, recheck status/expiry and identity, insert exact scope into family_links and mark consumed. Existing pair must not be silently upgraded; require revocation and fresh consent. Concurrent redemption must yield at most one success. Server-only function should use invoker privileges where possible; if definer is necessary, private schema, empty search_path, explicit qualified references and narrow grants. Never expose service credentials.
5. Student can cancel pending invitation; either participant can revoke active link. Serialize cancellation/redemption on same row. Revoking a link must also invalidate outstanding invitations for that pair (including invitations bound to recipient email); do not allow stale invitation to recreate access. Clear shared client views after denial. Exported shopping lists cannot be recalled.
6. Delete expired/cancelled/consumed token digests and recipient email on a documented retention schedule; retain only minimal consent evidence subject to privacy review. Account deletion must remove pending invitations and links. No payment or retailer integration.

## Acceptance tests (all NOT RUN)
- Anonymous create/redeem/cancel denied; forged student ID ignored/rejected.
- Direct invitation table access denied for both client roles.
- Empty scope, self-link, wrong verified email, unverified email, expired token, cancelled token, reused token rejected.
- Valid acceptance creates exactly one link with exact scope; no pre-acceptance content access.
- Concurrent redemption and cancellation race; one atomic outcome, no partial link.
- Existing link cannot be expanded by invitation; revoked link cannot be restored by stale token.
- Multiple students remain isolated; deletion removes pending invitations and active links.
- Token never in logs, referrer, analytics or persistent browser storage; rate limits and generic errors verified.
- Real device consent screen, email delivery, session expiry, account switch and revocation tests.

References checked 18 December 2026: https://supabase.com/docs/guides/database/functions and https://supabase.com/docs/guides/database/postgres/row-level-security (updated 16 December). This is an implementation contract, not executable authentication or a security certification. Email provider, hosted backend, retention and age/privacy assessment require approval. No external outreach.
