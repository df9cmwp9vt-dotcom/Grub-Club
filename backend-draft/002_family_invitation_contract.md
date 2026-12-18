# Family invitation protocol — draft, not deployed

Use a trusted server endpoint, not browser-side privileged credentials. The 001 schema is a baseline only; before invitations are enabled, direct client deletion must be replaced with a serialized revocation endpoint. No account discovery or public directory.

1. Student signs in and selects grocery and/or meal-plan scope (neither preselected). Server verifies session with Auth, derives student ID from verified identity, never request body. Student confirms intended recipient email and scope.
2. Server generates 32 random bytes using a cryptographic RNG, stores only SHA-256 digest, intended verified recipient account ID, student ID, scopes, creation/expiry and status. Expiry proposed 24 hours. Store in a non-exposed schema; deny anon/authenticated direct access. Do not log token or email in URLs/analytics; use fragment or manual code and POST body over HTTPS. No automatic redemption on GET or email scanner.
3. Recipient signs in, verifies email and explicitly accepts displayed scope. Server checks verified session account ID against the stored recipient ID; email is only a server-side lookup input, never a grant identifier. Unknown recipients are deferred until a verified onboarding flow exists; responses must not reveal account existence, rejects self-link, expired/revoked/used token and mismatched recipient. Generic failure response. Rate-limit creation and redemption by authenticated identity and network, with abuse monitoring and minimal retention.
4. In one database transaction acquire the transaction-scoped lock for the ordered student/recipient pair before locking the invitation row, then recheck status/expiry and identity, insert exact scope into family_links and mark consumed. Existing pair must not be silently upgraded; require revocation and fresh consent. Concurrent redemption must yield at most one success. Server-only function should use invoker privileges where possible; if definer is necessary, private schema, empty search_path, explicit qualified references and narrow grants. Never expose service credentials.
5. Student can cancel pending invitation; either participant can revoke active link. All issuance, cancellation, redemption and revocation operations must acquire the same pair lock first, then re-read state. Use a single deterministic lock-key derivation; collisions may serialize unrelated pairs but must never authorize access. Revoke direct authenticated DELETE and route revocation through a narrowly authorized endpoint deriving the actor from the verified session. Trusted service writes must also follow this protocol. Revoking a link must also invalidate outstanding invitations for that pair; do not allow stale invitation to recreate access. Clear shared client views after denial. Exported shopping lists cannot be recalled.
6. Delete expired/cancelled/consumed token digests on a documented retention schedule; retain only minimal consent evidence subject to privacy review. Account deletion must remove pending invitations and links. No payment or retailer integration.

## Acceptance tests (all NOT RUN)
- Anonymous create/redeem/cancel denied; forged student ID ignored/rejected.
- Direct invitation table access denied for both client roles.
- Empty scope, self-link, wrong verified account ID, unverified session, expired token, cancelled token, reused token rejected.
- Valid acceptance creates exactly one link with exact scope; no pre-acceptance content access.
- Concurrent redemption and cancellation race; one atomic outcome, no partial link.
- Existing link cannot be expanded by invitation; revoked link cannot be restored by stale token.
- Multiple students remain isolated; deletion removes pending invitations and active links.
- Token never in logs, referrer, analytics or persistent browser storage; rate limits and generic errors verified.
- Real device consent screen, email delivery, session expiry, account switch and revocation tests.

References checked 18 December 2026: https://supabase.com/docs/guides/database/functions and https://supabase.com/docs/guides/database/postgres/row-level-security (updated 16 December). This is an implementation contract, not executable authentication or a security certification. Email provider, hosted backend, retention and age/privacy assessment require approval. No external outreach.

## Additional transaction acceptance cases (NOT RUN)
- Issuance racing revocation: invitations issued before revocation are invalidated; fresh issuance after revocation requires a new explicit student consent action, not an automatic retry.
- Direct client DELETE denied after replacement migration; participant revocation endpoint succeeds, unrelated actor denied. Update baseline tests for the new contract, retaining all isolation assertions.
- Redemption must re-read after acquiring pair lock; expired or cancelled invitation cannot create a grant. Test two independent database sessions and both lock acquisition orders.
- Account deletion racing redemption must not leave orphan grants; verify foreign-key cascade and transaction rollback.

18 December 2026: reviewed https://www.postgresql.org/docs/18/sql-revoke.html and https://www.postgresql.org/docs/current/ddl-rowsecurity.html . Account-ID binding and pair-first serialization are proposed design decisions, not implemented controls.
