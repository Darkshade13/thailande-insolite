-- Run once in a new Supabase project. No personal data in Git.
begin;
create table if not exists public.trip_members (
 user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.trip_members enable row level security;
revoke all on public.trip_members from anon, authenticated;
create or replace function public.is_trip_member()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.trip_members where user_id = auth.uid()); $$;
revoke all on function public.is_trip_member() from public;
grant execute on function public.is_trip_member() to authenticated;
create table if not exists public.trip_items (
 id uuid primary key default gen_random_uuid(),
 section text not null check (section in ('planning','hotels','transports','budget','checklist','activites','infos')),
 title text not null check (length(title) between 1 and 250),
 day date,
 notes text not null default '',
 status text not null default 'À organiser' check (status in ('À organiser','En attente','Confirmé','Terminé')),
 amount numeric(12,2) check (amount >= 0),
 currency text check (currency in ('EUR','THB','USD')),
 updated_at timestamptz not null default now()
);
alter table public.trip_items enable row level security;
revoke all on public.trip_items from anon;
grant select,insert,update,delete on public.trip_items to authenticated;
create policy trip_read on public.trip_items for select to authenticated using (public.is_trip_member());
create policy trip_insert on public.trip_items for insert to authenticated with check (public.is_trip_member());
create policy trip_update on public.trip_items for update to authenticated using (public.is_trip_member()) with check (public.is_trip_member());
create policy trip_delete on public.trip_items for delete to authenticated using (public.is_trip_member());
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('trip-documents','trip-documents',false,10485760,array['application/pdf','image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy trip_docs_read on storage.objects for select to authenticated using (bucket_id='trip-documents' and public.is_trip_member());
create policy trip_docs_insert on storage.objects for insert to authenticated with check (bucket_id='trip-documents' and public.is_trip_member());
create policy trip_docs_delete on storage.objects for delete to authenticated using (bucket_id='trip-documents' and public.is_trip_member());
commit;
-- Create exactly two users via Authentication > Users, then add their UUIDs:
-- insert into public.trip_members(user_id) values ('UUID_1'), ('UUID_2');
-- Disable public signup in Auth settings. Never expose the secret/service_role key.
