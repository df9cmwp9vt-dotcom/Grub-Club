-- DRAFT ONLY. Trusted server generates 32 random bytes, hashes with SHA-256,
-- verifies student identity and fresh explicit consent, and rate limits requests.
-- Never pass raw tokens to SQL. No automatic retries after revocation.
begin;
create function qp_family_private.issue_invitation(
  p_digest bytea, p_verified_student uuid, p_verified_recipient uuid,
  p_groceries boolean, p_plans boolean
) returns boolean language plpgsql volatile security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  issued_at timestamptz;
begin
  if p_digest is null or octet_length(p_digest) <> 32
     or p_verified_student is null or p_verified_recipient is null
     or p_verified_student = p_verified_recipient
     or p_groceries is null or p_plans is null
     or not (p_groceries or p_plans) then return false; end if;
  perform qp_family_private.lock_pair(p_verified_student,p_verified_recipient);
  if exists (select 1 from public.family_links
    where student_id=p_verified_student and parent_id=p_verified_recipient)
    then return false; end if;
  if not exists (select 1 from auth.users where id=p_verified_student)
     or not exists (select 1 from auth.users where id=p_verified_recipient)
    then return false; end if;
  issued_at := clock_timestamp();
  insert into qp_family_private.invitations
    (token_digest,student_id,recipient_id,share_groceries,share_plans,created_at,expires_at)
    values (p_digest,p_verified_student,p_verified_recipient,p_groceries,p_plans,
            issued_at,issued_at+interval '24 hours')
    on conflict (token_digest) do nothing;
  if not found then return false; end if;
  update qp_family_private.invitations set cancelled_at=issued_at
    where student_id=p_verified_student and recipient_id=p_verified_recipient
      and token_digest<>p_digest and consumed_at is null and cancelled_at is null;
  return true;
end;
$$;
revoke all on function qp_family_private.issue_invitation(bytea,uuid,uuid,boolean,boolean)
  from public, anon, authenticated, service_role;
grant execute on function qp_family_private.issue_invitation(bytea,uuid,uuid,boolean,boolean)
  to service_role;
-- Revocation already cancels pending invitations. Dedicated cancellation and
-- retention cleanup still need controlled functions; no direct service writes.
revoke insert, update, delete, truncate on qp_family_private.invitations from service_role;
commit;
