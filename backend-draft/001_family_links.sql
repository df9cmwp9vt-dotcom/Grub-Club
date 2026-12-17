-- DRAFT ONLY: not deployed; requires Supabase Auth and local policy tests.
-- Trusted invitation redemption service must verify recipient and student consent
-- before inserting a link. No client can create or expand a grant.
begin;
create table public.family_links (
  student_id uuid not null references auth.users(id) on delete cascade,
  parent_id uuid not null references auth.users(id) on delete cascade,
  share_groceries boolean not null default false,
  share_plans boolean not null default false,
  granted_at timestamptz not null default now(),
  primary key (student_id,parent_id),
  check (student_id <> parent_id),
  check (share_groceries or share_plans)
);
create index family_links_parent_idx on public.family_links(parent_id);
alter table public.family_links enable row level security;
revoke all on public.family_links from public, anon, authenticated;
grant select, delete on public.family_links to authenticated;
grant select, insert, delete on public.family_links to service_role;
create policy family_links_read on public.family_links for select to authenticated
using ((select auth.uid()) in (student_id,parent_id));
create policy family_links_revoke on public.family_links for delete to authenticated
using ((select auth.uid()) in (student_id,parent_id));
-- Scope changes require revoke and a new explicit consent flow.
-- Future shared content must check the current link and specific scope on every read.
commit;
