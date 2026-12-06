-- Applied to Evasion-Development; exact policies can be inspected with pg_policies.
begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('evasion-v21-documents','evasion-v21-documents',false,5000000,array['application/pdf','image/jpeg','image/png','image/webp']) on conflict (id) do nothing;
create table public.evasion_documents_v21(id uuid primary key,trip_id uuid not null references public.evasion_trips(id) on delete restrict,created_by uuid not null default auth.uid(),name text not null check(length(name) between 1 and 200),mime text not null check(mime in ('application/pdf','image/jpeg','image/png','image/webp')),bytes integer not null check(bytes between 1 and 5000000),category text not null default 'other' check(category in ('hotel','transport','activity','identity','other')),ready boolean not null default false,created_at timestamptz not null default now());
alter table public.evasion_documents_v21 enable row level security;
revoke all on public.evasion_documents_v21 from public,anon,authenticated;
grant select on public.evasion_documents_v21 to authenticated;
grant insert(id,trip_id,created_by,name,mime,bytes,category) on public.evasion_documents_v21 to authenticated;
grant update(ready) on public.evasion_documents_v21 to authenticated;
grant delete on public.evasion_documents_v21 to authenticated;
create policy doc21_read on public.evasion_documents_v21 for select to authenticated using (evasion_internal.has_trip_role(trip_id,array['owner','editor','viewer']));
create policy doc21_create on public.evasion_documents_v21 for insert to authenticated with check (created_by=auth.uid() and ready=false and evasion_internal.has_trip_role(trip_id,array['owner','editor']));
create policy doc21_ready on public.evasion_documents_v21 for update to authenticated using (evasion_internal.has_trip_role(trip_id,array['owner','editor'])) with check (evasion_internal.has_trip_role(trip_id,array['owner','editor']) and ready);
create policy doc21_delete on public.evasion_documents_v21 for delete to authenticated using (evasion_internal.has_trip_role(trip_id,array['owner','editor']));
create index evasion_documents_v21_trip_idx on public.evasion_documents_v21(trip_id);
create policy doc21_storage_read on storage.objects for select to authenticated using (bucket_id='evasion-v21-documents' and case when name~'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f-]{36}$' then evasion_internal.has_trip_role(split_part(name,'/',1)::uuid,array['owner','editor','viewer']) else false end);
create policy doc21_storage_insert on storage.objects for insert to authenticated with check (bucket_id='evasion-v21-documents' and case when name~'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f-]{36}$' then evasion_internal.has_trip_role(split_part(name,'/',1)::uuid,array['owner','editor']) else false end);
create policy doc21_storage_delete on storage.objects for delete to authenticated using (bucket_id='evasion-v21-documents' and case when name~'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f-]{36}$' then evasion_internal.has_trip_role(split_part(name,'/',1)::uuid,array['owner','editor']) else false end);
commit;
