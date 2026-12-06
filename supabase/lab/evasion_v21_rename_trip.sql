create or replace function public.evasion_rename_trip_v21(p_trip uuid, p_title text, p_previous text) returns boolean language plpgsql security invoker set search_path = '' as $$
declare n integer;
begin
 if auth.uid() is null or not evasion_internal.has_trip_role(p_trip,ARRAY['owner']) then raise exception 'Accès refusé' using errcode='42501'; end if;
 if p_title is null or length(btrim(p_title)) not between 1 and 160 or p_previous is null then raise exception 'Nom invalide' using errcode='22023'; end if;
 update public.evasion_trips set title=btrim(p_title) where id=p_trip and title=p_previous;
 get diagnostics n=row_count; return n=1;
end $$;
revoke all on function public.evasion_rename_trip_v21(uuid,text,text) from public,anon;
grant execute on function public.evasion_rename_trip_v21(uuid,text,text) to authenticated;
