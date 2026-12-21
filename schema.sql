-- Run once in a fresh Supabase project after replacing the UUID below.
create function public.is_portfolio_owner() returns boolean
language sql stable security invoker set search_path = '' as $$
 select auth.uid() = 'REPLACE_WITH_OWNER_USER_UUID'::uuid
$$;
create table public.portfolio (
 id integer primary key check (id=1),
 content jsonb not null
);
alter table public.portfolio enable row level security;
revoke all on public.portfolio from anon, authenticated;
grant select on public.portfolio to anon, authenticated;
grant insert, update on public.portfolio to authenticated;
create policy read_portfolio on public.portfolio for select to anon, authenticated using (true);
create policy insert_portfolio on public.portfolio for insert to authenticated with check (public.is_portfolio_owner());
create policy update_portfolio on public.portfolio for update to authenticated using (public.is_portfolio_owner()) with check (public.is_portfolio_owner());
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('portfolio','portfolio',true,5242880,array['image/png','image/jpeg','image/webp','application/pdf']);
create policy upload_portfolio on storage.objects for insert to authenticated with check (bucket_id='portfolio' and public.is_portfolio_owner());
