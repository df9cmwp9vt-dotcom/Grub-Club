-- DRAFT ONLY: apply after 001 and 002 in disposable tests, not production.
-- Other invitation writers must adopt the same pair lock before enabling accounts.
begin;
create function qp_family_private.lock_pair(p_student uuid, p_parent uuid)
returns void language sql volatile security invoker
set search_path = pg_catalog, pg_temp
as $$
  select pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('quickplates-family:' || p_student::text || ':' || p_parent::text, 0)
  );
$$;
revoke all on function qp_family_private.lock_pair(uuid,uuid) from public, anon, authenticated;
grant execute on function qp_family_private.lock_pair(uuid,uuid) to service_role;

-- Actor is derived from the authenticated JWT, not a supplied actor ID.
create function public.revoke_family_link(p_student uuid, p_parent uuid)
returns void language plpgsql volatile security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  actor uuid := auth.uid();
begin
  if actor is null or p_student is null or p_parent is null
     or p_student = p_parent or actor not in (p_student,p_parent) then
    raise exception 'Family access denied' using errcode = '42501';
  end if;
  perform qp_family_private.lock_pair(p_student,p_parent);
  update qp_family_private.invitations
     set cancelled_at = clock_timestamp()
   where student_id = p_student and recipient_id = p_parent
     and consumed_at is null and cancelled_at is null;
  delete from public.family_links
   where student_id = p_student and parent_id = p_parent;
end;
$$;
revoke all on function public.revoke_family_link(uuid,uuid) from public, anon, authenticated, service_role;
grant execute on function public.revoke_family_link(uuid,uuid) to authenticated;
revoke delete on public.family_links from public, anon, authenticated;
drop policy family_links_revoke on public.family_links;
-- Trusted service still has direct write privileges from baseline migrations.
-- Restrict those privileges when issuance/redemption functions are implemented.
commit;
