-- V12.7: READ-ONLY checks in the private Supabase SQL Editor.
-- Do not paste credentials, JWTs, personal records or user UUIDs into Git.
select current_database() as database_name;
select n.nspname as schema_name,c.relname as table_name,c.relrowsecurity as rls_enabled
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where (n.nspname='public' and c.relname in ('trip_items','trip_members'))
or (n.nspname='storage' and c.relname='objects');
select count(*) as authorized_member_count from public.trip_members;
select schemaname,tablename,policyname,permissive,roles,cmd,qual,with_check
from pg_policies
where (schemaname='public' and tablename in ('trip_items','trip_members'))
or (schemaname='storage' and tablename='objects')
order by schemaname,tablename,policyname;
select id,public,file_size_limit,allowed_mime_types from storage.buckets where id='trip-documents';
select grantee,table_schema,table_name,privilege_type
from information_schema.role_table_grants
where table_schema='public' and table_name in ('trip_members','trip_items')
and grantee in ('anon','authenticated','PUBLIC')
order by table_name,grantee,privilege_type;
select p.proname,p.prosecdef as security_definer,p.proconfig,
has_function_privilege('anon',p.oid,'EXECUTE') as anon_execute,
has_function_privilege('authenticated',p.oid,'EXECUTE') as authenticated_execute
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='public' and p.proname='is_trip_member';
-- Also check in the dashboard: disable public sign-ups; inspect MFA options,
-- backups/restore, and test unauthenticated and non-member access using a test account.
-- The result of these checks does not by itself prove the live service is secure.
