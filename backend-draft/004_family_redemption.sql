-- DRAFT ONLY: trusted server must verify session, recipient and explicit consent.
-- Apply after 003 in disposable tests only. Issuance is a separate migration.
begin;
create function qp_family_private.redeem_invitation(p_digest bytea, p_verified_recipient uuid)
returns boolean language plpgsql volatile security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  pair_student uuid;
  pair_parent uuid;
  invitation qp_family_private.invitations%rowtype;
begin
  if p_digest is null or octet_length(p_digest) <> 32 or p_verified_recipient is null then
    return false;
  end if;
  select student_id, recipient_id into pair_student, pair_parent
    from qp_family_private.invitations where token_digest = p_digest;
  if not found or pair_parent <> p_verified_recipient then return false; end if;
  perform qp_family_private.lock_pair(pair_student,pair_parent);
  select * into invitation from qp_family_private.invitations
    where token_digest = p_digest for update;
  if not found or invitation.student_id <> pair_student
     or invitation.recipient_id <> pair_parent
     or invitation.consumed_at is not null or invitation.cancelled_at is not null
     or invitation.expires_at <= clock_timestamp() then return false; end if;
  insert into public.family_links(student_id,parent_id,share_groceries,share_plans)
    values(pair_student,pair_parent,invitation.share_groceries,invitation.share_plans)
    on conflict (student_id,parent_id) do nothing;
  if not found then return false; end if;
  update qp_family_private.invitations set consumed_at = clock_timestamp()
    where token_digest = p_digest;
  return true;
end;
$$;
revoke all on function qp_family_private.redeem_invitation(bytea,uuid) from public, anon, authenticated, service_role;
grant execute on function qp_family_private.redeem_invitation(bytea,uuid) to service_role;
-- Direct link mutation is no longer needed by the trusted service.
revoke insert, update, delete on public.family_links from service_role;
-- Invitation table writes remain temporarily available for draft issuance;
-- remove them when serialized issuance/cancellation and cleanup are implemented.
commit;
