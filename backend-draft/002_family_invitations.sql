-- DRAFT ONLY. Private storage; no client or public API access.
-- Bind to a verified account ID at issuance; unknown recipients require a later
-- verified onboarding flow, not an email-only grant.
begin;
create schema qp_family_private;
revoke all on schema qp_family_private from public, anon, authenticated;
grant usage on schema qp_family_private to service_role;
create table qp_family_private.invitations (
  token_digest bytea primary key check (octet_length(token_digest)=32),
  student_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  share_groceries boolean not null,
  share_plans boolean not null,
  created_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null default (clock_timestamp()+interval '24 hours'),
  consumed_at timestamptz,
  cancelled_at timestamptz,
  check (student_id <> recipient_id),
  check (share_groceries or share_plans),
  check (expires_at > created_at and expires_at <= created_at + interval '24 hours'),
  check (consumed_at is null or cancelled_at is null)
);
create index invitations_pair_idx on qp_family_private.invitations(student_id,recipient_id);
alter table qp_family_private.invitations enable row level security;
revoke all on qp_family_private.invitations from public, anon, authenticated, service_role;
grant select, insert, update, delete on qp_family_private.invitations to service_role;
-- Trusted server must verify both sessions and explicit consent. No raw tokens.
-- Redemption and revocation serialization must be implemented before deployment.
commit;
