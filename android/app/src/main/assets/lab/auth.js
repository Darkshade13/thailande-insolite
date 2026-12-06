(function(root){
"use strict";
function createClient(request,base,key,now=()=>Date.now()){
 let token=null,expires=0,epoch=0;
 const permitted=new Set(["/auth/v1/token?grant_type=password","/auth/v1/logout?scope=local","/rest/v1/evasion_accounts?select=enabled","/rest/v1/evasion_trips?select=id,title,destination,start_date,end_date,date_mode,window_start,window_end,preferred_nights,currency,timezone,archived&order=created_at.desc","/rest/v1/rpc/evasion_create_trip_v20","/rest/v1/rpc/evasion_add_destination_v20","/rest/v1/rpc/evasion_edit_expense_v20","/rest/v1/rpc/evasion_add_reservation_v20","/rest/v1/rpc/evasion_edit_reservation_v20","/rest/v1/rpc/evasion_reservation_price_v20","/rest/v1/rpc/evasion_add_expense_v20","/rest/v1/rpc/evasion_relink_reservation_v20","/rest/v1/rpc/evasion_create_personalized_trip_v20","/rest/v1/rpc/evasion_get_preferences_v20","/rest/v1/rpc/evasion_archive_trip_v20","/rest/v1/rpc/evasion_regenerate_budget_v20","/functions/v1/evasion-location-search","/functions/v1/evasion-seasonal-context","/functions/v1/evasion-event-search","/rest/v1/rpc/evasion_create_itinerary_trip_v20"]);
 async function call(path,method="GET",body,access){
  if(!permitted.has(path)&&!(/^\/rest\/v1\/evasion_events\?select=id,title,kind,day,end_day,local_time,confidence,notes,destination_id,source_id,revision&trip_id=eq\.[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}&order=day,local_time$/.test(path)&&method==="GET")&&!(/^\/rest\/v1\/evasion_sources\?select=id,url&trip_id=eq\.[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(path)&&method==="GET")&&!(/^\/rest\/v1\/evasion_expenses\?select=id,title,category,amount,currency,paid_amount,destination_id,event_id,source_id,manual_override,generation_key&trip_id=eq\.[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}&order=category$/.test(path)&&method==="GET")&&!(/^\/rest\/v1\/evasion_destinations\?select=id,name,position,arrival_date,departure_date,timezone,currency&trip_id=eq\.[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}&order=position$/.test(path)&&method==="GET"))throw Error("Route interdite.");
  const headers={apikey:key,Accept:"application/json"};
  if(body!==undefined)headers["Content-Type"]="application/json";
  if(access)headers.Authorization="Bearer "+access;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),path==="/functions/v1/evasion-seasonal-context"?25000:15000);
  try{
   const r=await request(base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:"no-store",credentials:"omit",redirect:"error",signal:controller.signal});
   if(!r.ok){const e=Error(r.status===429?"Trop de tentatives. Réessaie plus tard.":r.status===400||r.status===401?"Connexion refusée ou session expirée.":r.status===403?"Accès refusé.":"Service indisponible.");e.status=r.status;throw e}
   return r.status===204?null:await r.json();
  }finally{clearTimeout(timer)}
 }
 async function signIn(email,password){
  const turn=++epoch;token=null;expires=0;
  let access=null;
  try{
   const s=await call("/auth/v1/token?grant_type=password","POST",{email:email.trim(),password});
   if(!s||typeof s.access_token!=="string"||!Number.isFinite(s.expires_in)||s.expires_in<=0)throw Error("Réponse de connexion invalide.");
   access=s.access_token;
   const accounts=await call("/rest/v1/evasion_accounts?select=enabled","GET",undefined,access);
   if(!Array.isArray(accounts)||accounts.length!==1||accounts[0].enabled!==true)throw Error("Ce compte n'est pas encore autorisé dans Évasion Lab.");
   if(turn!==epoch)throw Error("Connexion annulée.");
   token=access;expires=now()+s.expires_in*1000;
   return true;
  }catch(e){if(access){try{await call("/auth/v1/logout?scope=local","POST",undefined,access)}catch{}}if(turn===epoch){token=null;expires=0}throw e}
 }
 function connected(){return Boolean(token&&expires>now()+1000)}
 async function trips(){if(!connected())throw Error("Reconnecte-toi.");const current=token;const result=await call("/rest/v1/evasion_trips?select=id,title,destination,start_date,end_date,date_mode,window_start,window_end,preferred_nights,currency,timezone,archived&order=created_at.desc","GET",undefined,current);if(token!==current||!connected())throw Error("Session terminée.");return Array.isArray(result)?result:[]}
 async function signOut(){const access=token;++epoch;token=null;expires=0;if(access){try{await call("/auth/v1/logout?scope=local","POST",undefined,access)}catch{return false}}return true}
 async function authorized(path,method,body){if(!connected())throw Error("Reconnecte-toi.");const current=token;const result=await call(path,method,body,current);if(token!==current||!connected())throw Error("Session terminée.");return result}
 async function createTrip(payload){const result=await authorized("/rest/v1/rpc/evasion_create_trip_v20","POST",payload);if(result!==payload.p_id)throw Error("Confirmation serveur inattendue. Vérifie la liste avant de réessayer.");return result}
 async function tripBudget(id){if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id))throw Error("Identifiant invalide.");const rows=await authorized("/rest/v1/evasion_expenses?select=id,title,category,amount,currency,paid_amount,destination_id,event_id,source_id,manual_override,generation_key&trip_id=eq."+id+"&order=category","GET");if(!Array.isArray(rows))throw Error("Budget indisponible.");return rows}
 async function addDestination(payload){const result=await authorized("/rest/v1/rpc/evasion_add_destination_v20","POST",payload);if(result!==payload.p_id)throw Error("Confirmation serveur inattendue.");return result}
 async function editExpense(payload){const result=await authorized("/rest/v1/rpc/evasion_edit_expense_v20","POST",payload);if(result!==true){const e=Error("Cette dépense a changé depuis sa consultation. Actualise le budget avant de modifier.");e.conflict=true;throw e}return true}
 async function destinations(id){if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id))throw Error("Identifiant invalide.");const rows=await authorized("/rest/v1/evasion_destinations?select=id,name,position,arrival_date,departure_date,timezone,currency&trip_id=eq."+id+"&order=position","GET");if(!Array.isArray(rows))throw Error("Destinations indisponibles.");return rows}
 async function addReservation(payload){const result=await authorized("/rest/v1/rpc/evasion_add_reservation_v20","POST",payload);if(result!==payload.p_id)throw Error("Confirmation serveur inattendue. Vérifie le planning.");return result}
 async function reservationData(id){if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id))throw Error("Identifiant invalide.");const [events,sources]=await Promise.all([authorized("/rest/v1/evasion_events?select=id,title,kind,day,end_day,local_time,confidence,notes,destination_id,source_id,revision&trip_id=eq."+id+"&order=day,local_time","GET"),authorized("/rest/v1/evasion_sources?select=id,url&trip_id=eq."+id,"GET")]);if(!Array.isArray(events)||!Array.isArray(sources))throw Error("Planning indisponible.");return {events,sources}}
 async function editReservation(payload){const result=await authorized("/rest/v1/rpc/evasion_edit_reservation_v20","POST",payload);if(result!==true){const e=Error("La réservation a changé. Reviens au planning et actualise avant de modifier.");e.conflict=true;throw e}return true}
 async function saveReservationPrice(reservation,price,edit){const result=await authorized("/rest/v1/rpc/evasion_reservation_price_v20","POST",{p_reservation:reservation,p_price:price,p_edit:edit});if(result!==true){const e=Error("La réservation a changé. Actualise le planning.");e.conflict=true;throw e}return true}
 async function addExpense(payload){const result=await authorized("/rest/v1/rpc/evasion_add_expense_v20","POST",payload);if(result!==payload.p_id)throw Error("Confirmation serveur inattendue. Actualise le budget.");return result}
 async function relinkReservation(payload){const result=await authorized("/rest/v1/rpc/evasion_relink_reservation_v20","POST",payload);if(result!==true){const e=Error("Les données ont changé. Actualise le planning et le budget.");e.conflict=true;throw e}return true}
 async function createPersonalizedTrip(payload){const result=await authorized("/rest/v1/rpc/evasion_create_personalized_trip_v20","POST",payload);if(result!==payload.p_trip.p_id)throw Error("Confirmation serveur inattendue.");return result}
 async function getPreferences(id){if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id))throw Error("Identifiant invalide.");return await authorized("/rest/v1/rpc/evasion_get_preferences_v20","POST",{p_trip:id})}
 async function archiveTrip(id,archive){if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id)||typeof archive!=="boolean")throw Error("Voyage invalide.");const v=await authorized("/rest/v1/rpc/evasion_archive_trip_v20","POST",{p_trip:id,p_archived:archive});if(v!==true)throw Error("Archivage non confirmé.");return v}
 async function regenerateBudget(id){if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id))throw Error("Voyage invalide.");const n=await authorized("/rest/v1/rpc/evasion_regenerate_budget_v20","POST",{p_trip:id});if(!Number.isInteger(n)||n<0)throw Error("Résultat non confirmé.");return n}
 async function searchLocations(query){query=String(query||"").trim();if(query.length<2||query.length>100)throw Error("Saisis entre 2 et 100 caractères.");const data=await authorized("/functions/v1/evasion-location-search","POST",{query});if(!data||!Array.isArray(data.results))throw Error("Recherche géographique indisponible.");return data}
 async function seasonalContext(latitude,longitude){if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>90||Math.abs(longitude)>180)throw Error("Coordonnées invalides.");const data=await authorized("/functions/v1/evasion-seasonal-context","POST",{latitude,longitude});if(!data||!Array.isArray(data.months))throw Error("Historique indisponible.");return data}
 async function searchEvents(request){if(!request||typeof request.city!=="string"||!request.city.trim()||request.city.length>100||!/^[A-Z]{2}$/.test(request.country||"")||!/^\d{4}-\d{2}-\d{2}$/.test(request.start||"")||!/^\d{4}-\d{2}-\d{2}$/.test(request.end||""))throw Error("Destination et dates invalides.");const data=await authorized("/functions/v1/evasion-event-search","POST",request);if(!data||!Array.isArray(data.events)||!["ok","not-configured","unavailable"].includes(data.status))throw Error("Recherche événementielle indisponible.");return data}
 async function createItineraryTrip(payload){const result=await authorized("/rest/v1/rpc/evasion_create_itinerary_trip_v20","POST",payload);if(result!==payload.p_trip.p_id)throw Error("Confirmation serveur inattendue.");return result}
 return {createItineraryTrip,searchEvents,seasonalContext,searchLocations,archiveTrip,regenerateBudget,createPersonalizedTrip,getPreferences,signIn,signOut,connected,trips,createTrip,tripBudget,addDestination,editExpense,destinations,addReservation,reservationData,editReservation,saveReservationPrice,addExpense,relinkReservation};
}
if(typeof module!=="undefined")module.exports={createClient};else root.LabAuth=createClient(root.fetch.bind(root),"https://ehdqdnvrqaoctfuhmchd.supabase.co","sb_publishable_q3oSOvyCrOsniBKXw52qzg_CRUs5Nvu");
})(globalThis);
