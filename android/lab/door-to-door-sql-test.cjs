"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),{PGlite}=require("@electric-sql/pglite");
(async()=>{
 const db=new PGlite();
 try{
  await db.exec(`
   CREATE ROLE anon; CREATE ROLE authenticated;
   CREATE SCHEMA auth; CREATE SCHEMA evasion_internal;
   CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE SQL AS $$ SELECT nullif(current_setting('app.test_actor',true),'')::uuid $$;
   CREATE FUNCTION evasion_internal.account_enabled() RETURNS boolean LANGUAGE SQL AS $$ SELECT auth.uid() IS NOT NULL $$;
   CREATE TABLE public.evasion_trips(id uuid PRIMARY KEY, created_by uuid);
   CREATE TABLE public.evasion_trip_preferences(trip_id uuid,user_id uuid,preferences jsonb);
   CREATE TABLE public.evasion_destinations(id uuid PRIMARY KEY,trip_id uuid,name text,timezone text,currency text,position integer,arrival_date date,departure_date date);
   CREATE FUNCTION public.evasion_create_personalized_trip_v20(p jsonb,q jsonb) RETURNS uuid LANGUAGE plpgsql AS $$
   DECLARE i uuid:=(p->>'p_id')::uuid;
   BEGIN
    INSERT INTO public.evasion_trips VALUES(i,auth.uid());
    INSERT INTO public.evasion_trip_preferences VALUES(i,auth.uid(),q);
    INSERT INTO public.evasion_destinations(id,trip_id,name,timezone,currency,position)
    VALUES((p->>'p_destination_id')::uuid,i,p->>'p_destination',p->>'p_timezone',p->>'p_currency',0);
    RETURN i;
   END $$;`);
  const sql=fs.readFileSync(path.join(__dirname,"../../supabase/lab/evasion_v21_door_to_door.sql"),"utf8");
  await db.exec(sql);await db.exec(sql);
  const exec=(p,d)=>db.query("SELECT public.evasion_create_itinerary_trip_v21($1::jsonb,$2::jsonb) AS id",[JSON.stringify(p),JSON.stringify({itinerary_draft:d})]);
  const id="00000000-0000-4000-8000-000000000001",sid="00000000-0000-4000-8000-000000000002";
  const trip={p_id:id,p_destination_id:sid,p_destination:"Tokyo",p_timezone:"Asia/Tokyo",p_currency:"JPY",p_mode:"exact",p_start:"2027-05-10",p_end:"2027-05-20"};
  const calendar={outbound:{departure:{day:"2027-05-10",city:"Toulouse"},arrival:{day:"2027-05-11",city:"Tokyo"}},inbound:{departure:{day:"2027-05-19",city:"Tokyo"},arrival:{day:"2027-05-20",city:"Toulouse"}}};
  const draft={materialized:true,confirmed:false,start:"2027-05-11",end:"2027-05-19",nights:8,flight_gateway:{calendar},stops:[{id:sid,name:"Tokyo",timezone:"Asia/Tokyo",currency:"JPY",arrival:"2027-05-11",departure:"2027-05-19",nights:8}]};
  await db.exec("SET ROLE anon");await assert.rejects(exec(trip,draft),/permission denied/);await db.exec("RESET ROLE");
  await assert.rejects(exec(trip,draft),/Accès refusé/);
  await db.exec("SET app.test_actor='00000000-0000-4000-8000-000000000003'");
  await assert.rejects(exec({...trip,p_end:"2027-05-19"},draft),/hors de la période/);
  await assert.rejects(exec({...trip,p_mode:"flex",p_start:"2027-05-06",p_end:"2027-05-16"},draft),/hors de la période/);
  const mismatch=structuredClone(draft);mismatch.flight_gateway.calendar.inbound.arrival.city="Paris";
  await assert.rejects(exec(trip,mismatch),/Dates locales/);
  assert.equal((await exec(trip,draft)).rows[0].id,id);
  assert.equal((await exec(trip,draft)).rows[0].id,id);
  assert.deepEqual((await db.query("SELECT arrival_date::text AS a,departure_date::text AS b FROM public.evasion_destinations")).rows,[{a:"2027-05-11",b:"2027-05-19"}]);
  const flexTrip={...trip,p_id:"00000000-0000-4000-8000-000000000004",p_destination_id:"00000000-0000-4000-8000-000000000005",p_mode:"flex",p_start:"2027-05-08",p_end:"2027-05-18"};
  const flexDraft={...draft,stops:[{...draft.stops[0],id:flexTrip.p_destination_id}]};
  assert.equal((await exec(flexTrip,flexDraft)).rows[0].id,flexTrip.p_id);
  console.log("PASS : fenêtre porte-à-porte, nuits d’hôtel distinctes, flex, autorisations et reprise idempotente.");
  if(process.env.TRIP_FIXTURES){
   await db.exec(fs.readFileSync(path.join(__dirname,"../../docs/sql/v20_atomic_itinerary_trip_creation.sql"),"utf8"));
   const {createClient}=require("../app/src/main/assets/lab/auth.js");
   for(const version of ["v20","v21"]){
    const fixture=JSON.parse(fs.readFileSync(path.join(process.env.TRIP_FIXTURES,version+".json"),"utf8"));
    const rpc="evasion_create_itinerary_trip_"+version;
    const client=createClient(async(url,options)=>{
     const endpoint=new URL(url).pathname;
     if(endpoint==="/auth/v1/token")return Response.json({access_token:"test-access",expires_in:3600,user:{id:"00000000-0000-4000-8000-000000000003"}});
     if(endpoint==="/rest/v1/evasion_accounts")return Response.json([{enabled:true}]);
     assert.equal(endpoint,"/rest/v1/rpc/"+rpc);
     assert.equal(options.headers.Authorization,"Bearer test-access");
     const body=JSON.parse(options.body);
     const args=[JSON.stringify(body.p_trip),JSON.stringify(body.p_preferences)];
     const result=await db.query("SELECT public."+rpc+"($1::jsonb,$2::jsonb) AS id",args);
     return Response.json(result.rows[0].id);
    },"https://test.invalid","sb_publishable_test");
    await client.signIn("test@example.invalid","test");
    const tripId=fixture.p_trip.p_id;
    for(let i=0;i<2;i++)assert.equal(await client.createItineraryTrip(fixture),tripId);
    const saved=await db.query("SELECT name,arrival_date::text AS arrival,departure_date::text AS departure FROM public.evasion_destinations WHERE trip_id=$1 ORDER BY position",[tripId]);
    assert.deepEqual(saved.rows,fixture.p_preferences.itinerary_draft.stops.map(({name,arrival,departure})=>({name,arrival,departure})));
    const prefs=await db.query("SELECT octet_length(preferences::text) AS bytes FROM public.evasion_trip_preferences WHERE trip_id=$1",[tripId]);
    assert.equal(prefs.rows.length,1);
    assert(prefs.rows[0].bytes<=10000,"Server preference size limit");
    console.log("PASS: browser → client → local PostgreSQL, retry and saved stops",version);
   }
  }
 }finally{await db.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
