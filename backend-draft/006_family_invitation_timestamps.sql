-- DRAFT ONLY. Require explicit paired timestamps; issuance already supplies both.
-- Preserve NOT NULL and the existing 24-hour check. No existing rows changed.
begin;
alter table qp_family_private.invitations
  alter column created_at drop default,
  alter column expires_at drop default;
commit;
