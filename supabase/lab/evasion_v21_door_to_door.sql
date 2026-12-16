CREATE OR REPLACE FUNCTION public.evasion_create_itinerary_trip_v21(p_trip jsonb, p_preferences jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
DECLARE t uuid; prior jsonb; d jsonb; s jsonb; i integer:=0; n integer:=0; total integer; ar date; dep date; previous date; dated boolean; ds date; de date; ws date; we date; sid uuid; nm text; tz text; cur text; ids uuid[]:=ARRAY[]::uuid[]; names text[]:=ARRAY[]::text[]; flight_calendar jsonb; depart_home date; arrive_home date; date_shift integer;
BEGIN
 IF auth.uid() IS NULL OR NOT evasion_internal.account_enabled() THEN RAISE EXCEPTION 'Accès refusé' USING ERRCODE='42501'; END IF;
 IF jsonb_typeof(p_trip) IS DISTINCT FROM 'object' OR jsonb_typeof(p_preferences) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'Voyage invalide' USING ERRCODE='22023'; END IF;
 t:=(p_trip->>'p_id')::uuid; IF t IS NULL THEN RAISE EXCEPTION 'Identifiant manquant' USING ERRCODE='22023'; END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(t::text,0));
 SELECT preferences INTO prior FROM public.evasion_trip_preferences WHERE trip_id=t AND user_id=auth.uid();
 IF FOUND THEN
  IF prior IS DISTINCT FROM p_preferences OR NOT EXISTS(SELECT 1 FROM public.evasion_trips WHERE id=t AND created_by=auth.uid()) OR prior->'itinerary_draft'->>'materialized' IS DISTINCT FROM 'true' THEN RAISE EXCEPTION 'Voyage déjà existant : vérifie les données' USING ERRCODE='40001'; END IF;
  RETURN t;
 END IF;
 IF EXISTS(SELECT 1 FROM public.evasion_trips WHERE id=t) THEN RAISE EXCEPTION 'Voyage déjà existant' USING ERRCODE='23505'; END IF;
 d:=p_preferences->'itinerary_draft';
 IF jsonb_typeof(d) IS DISTINCT FROM 'object' OR d->>'materialized' IS DISTINCT FROM 'true' OR d->>'confirmed' IS DISTINCT FROM 'false' OR jsonb_typeof(d->'stops') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Itinéraire invalide' USING ERRCODE='22023'; END IF;
 IF jsonb_array_length(d->'stops') NOT BETWEEN 1 AND 6 THEN RAISE EXCEPTION 'Nombre d’étapes invalide' USING ERRCODE='22023'; END IF;
 total:=CASE WHEN p_trip->>'p_mode'='month' THEN (p_trip->>'p_nights')::integer ELSE (p_trip->>'p_end')::date-(p_trip->>'p_start')::date END;
 IF total IS NULL OR total NOT BETWEEN 1 AND 365 THEN RAISE EXCEPTION 'Durée incohérente' USING ERRCODE='22023'; END IF;
 ds:=(d->>'start')::date; de:=(d->>'end')::date;dated:=ds IS NOT NULL;
 flight_calendar:=d#>'{flight_gateway,calendar}';
 IF flight_calendar IS NULL OR jsonb_typeof(flight_calendar) IS DISTINCT FROM 'object'
  OR coalesce(p_trip->>'p_mode','') NOT IN ('exact','flex')
  OR (flight_calendar#>>'{outbound,arrival,day}')::date IS DISTINCT FROM ds
  OR (flight_calendar#>>'{inbound,departure,day}')::date IS DISTINCT FROM de
  OR nullif(btrim(flight_calendar#>>'{outbound,departure,city}'),'') IS NULL
  OR (flight_calendar#>>'{outbound,departure,city}') IS DISTINCT FROM (flight_calendar#>>'{inbound,arrival,city}')
  OR ds IS NULL OR de IS NULL OR de-ds NOT BETWEEN 1 AND 365
 THEN RAISE EXCEPTION 'Dates locales de trajet incohérentes' USING ERRCODE='22023'; END IF;
 depart_home:=(flight_calendar#>>'{outbound,departure,day}')::date;
 arrive_home:=(flight_calendar#>>'{inbound,arrival,day}')::date;
 date_shift:=depart_home-(p_trip->>'p_start')::date;
 IF date_shift IS NULL OR arrive_home IS DISTINCT FROM (p_trip->>'p_end')::date+date_shift
  OR abs(date_shift)>(CASE WHEN p_trip->>'p_mode'='flex' THEN 3 ELSE 0 END)
  OR ds<depart_home-1 OR de>arrive_home+1
 THEN RAISE EXCEPTION 'Trajets hors de la période choisie' USING ERRCODE='22023'; END IF;
 total:=de-ds;
 IF (d->>'nights')::integer IS DISTINCT FROM total THEN RAISE EXCEPTION 'Durée incohérente' USING ERRCODE='22023'; END IF;
 IF (ds IS NULL)<>(de IS NULL) OR (dated AND de-ds<>total) OR (NOT dated AND p_trip->>'p_mode'<>'month') THEN RAISE EXCEPTION 'Dates incohérentes' USING ERRCODE='22023'; END IF;
 IF p_trip->>'p_mode'='month' THEN ws:=(p_trip->>'p_month_from')::date;we:=((p_trip->>'p_month_to')::date+interval '1 month - 1 day')::date; ELSE ws:=(p_trip->>'p_start')::date;we:=(p_trip->>'p_end')::date;IF p_trip->>'p_mode'='flex' THEN ws:=ws-3;we:=we+3;END IF;END IF;
 IF flight_calendar IS NOT NULL THEN
  -- The international date line can move a local lodging date across a trip boundary.
  ws:=ws-1;we:=we+1;
 END IF;
 IF dated AND (ds<ws OR de>we) THEN RAISE EXCEPTION 'Dates hors période' USING ERRCODE='22023'; END IF;
 previous:=ds;
 FOR s IN SELECT value FROM jsonb_array_elements(d->'stops') LOOP
  sid:=(s->>'id')::uuid;nm:=btrim(s->>'name');tz:=s->>'timezone';cur:=s->>'currency';ar:=(s->>'arrival')::date;dep:=(s->>'departure')::date;
  IF sid IS NULL OR sid=ANY(ids) OR nm IS NULL OR length(nm) NOT BETWEEN 1 AND 160 OR lower(nm)=ANY(names) OR tz IS NULL OR NOT EXISTS(SELECT 1 FROM pg_catalog.pg_timezone_names WHERE name=tz) OR cur IS NULL OR cur!~'^[A-Z]{3}$' OR (s->>'nights')::integer IS NULL OR (s->>'nights')::integer NOT BETWEEN 1 AND 365 THEN RAISE EXCEPTION 'Étape invalide' USING ERRCODE='22023'; END IF;
  IF dated THEN IF ar IS DISTINCT FROM previous OR dep IS NULL OR dep-ar IS DISTINCT FROM (s->>'nights')::integer THEN RAISE EXCEPTION 'Chronologie incohérente' USING ERRCODE='22023';END IF;previous:=dep; ELSE IF ar IS NOT NULL OR dep IS NOT NULL THEN RAISE EXCEPTION 'Dates indéterminées incohérentes' USING ERRCODE='22023';END IF; END IF;
  IF i=0 AND (sid IS DISTINCT FROM (p_trip->>'p_destination_id')::uuid OR nm IS DISTINCT FROM btrim(p_trip->>'p_destination') OR tz IS DISTINCT FROM p_trip->>'p_timezone' OR cur IS DISTINCT FROM p_trip->>'p_currency') THEN RAISE EXCEPTION 'Première étape incohérente' USING ERRCODE='22023'; END IF;
  ids:=array_append(ids,sid);names:=array_append(names,lower(nm));n:=n+(s->>'nights')::integer;i:=i+1;
 END LOOP;
 IF n<>total OR (dated AND previous IS DISTINCT FROM de) THEN RAISE EXCEPTION 'Durée incohérente' USING ERRCODE='22023'; END IF;
 PERFORM public.evasion_create_personalized_trip_v20(p_trip,p_preferences);
 i:=0;
 FOR s IN SELECT value FROM jsonb_array_elements(d->'stops') LOOP
  sid:=(s->>'id')::uuid;
  IF i=0 THEN UPDATE public.evasion_destinations SET arrival_date=(s->>'arrival')::date,departure_date=(s->>'departure')::date WHERE trip_id=t AND id=sid;
  ELSE INSERT INTO public.evasion_destinations(id,trip_id,name,timezone,currency,position,arrival_date,departure_date) VALUES(sid,t,btrim(s->>'name'),s->>'timezone',s->>'currency',i,(s->>'arrival')::date,(s->>'departure')::date); END IF;
  i:=i+1;
 END LOOP;
 RETURN t;
END; $function$;

REVOKE ALL ON FUNCTION public.evasion_create_itinerary_trip_v21(jsonb,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.evasion_create_itinerary_trip_v21(jsonb,jsonb) TO authenticated;
