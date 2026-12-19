-- Disposable database only. Verify schema contract and actual service-role RPC.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(5);
select is((select count(*) from information_schema.columns where table_schema='qp_family_private' and table_name='invitations' and column_name in ('created_at','expires_at') and column_default is null and is_nullable='NO'),2::bigint,'both timestamps required with no defaults');
insert into auth.users(id,email) values ('00000000-0000-4000-8000-000000000011','timestamp-a@example.invalid'),('00000000-0000-4000-8000-000000000012','timestamp-b@example.invalid');
set local role service_role;
select ok(qp_family_private.issue_invitation(decode(repeat('ab',32),'hex'),'00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000012',true,false),'actual service role issues');
reset role;
select ok((select expires_at=created_at+interval '24 hours' from qp_family_private.invitations where token_digest=decode(repeat('ab',32),'hex')),'exact expiry interval');
set local role service_role;
select ok(qp_family_private.redeem_invitation(decode(repeat('ab',32),'hex'),'00000000-0000-4000-8000-000000000012'),'actual service role redeems');
reset role;
select is((select count(*) from public.family_links where student_id='00000000-0000-4000-8000-000000000011' and parent_id='00000000-0000-4000-8000-000000000012'),1::bigint,'one link created');
select * from finish();
rollback;
