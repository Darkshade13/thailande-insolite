(function(root){
"use strict";
function createClient(request,base,key,now=()=>Date.now()){
 let email="",token=null,refreshToken=null,expires=0,epoch=0,accountId=null;
 const permitted=new Set(["/auth/v1/token?grant_type=password","/auth/v1/token?grant_type=refresh_token","/auth/v1/logout?scope=local","/rest/v1/evasion_accounts?select=enabled","/rest/v1/evasion_trips?select=id,title,destination,start_date,end_date,date_mode,window_start,window_end,preferred_nights,currency,timezone,archived&order=created_at.desc","/rest/v1/rpc/evasion_create_trip_v20","/rest/v1/rpc/evasion_add_destination_v20","/rest/v1/rpc/evasion_edit_expense_v20","/rest/v1/rpc/evasion_add_reservation_v20","/rest/v1/rpc/evasion_edit_reservation_v20","/rest/v1/rpc/evasion_reservation_price_v20","/rest/v1/rpc/evasion_add_expense_v20","/rest/v1/rpc/evasion_relink_reservation_v20","/rest/v1/rpc/evasion_create_personalized_trip_v20","/rest/v1/rpc/evasion_get_preferences_v20","/rest/v1/rpc/evasion_archive_trip_v20","/rest/v1/rpc/evasion_rename_trip_v21","/rest/v1/rpc/evasion_regenerate_budget_v20","/functions/v1/evasion-location-search","/functions/v1/evasion-seasonal-context","/functions/v1/evasion-event-search","/rest/v1/rpc/evasion_create_itinerary_trip_v20","/rest/v1/rpc/evasion_create_itinerary_trip_v21","/functions/v1/evasion-road-route","/functions/v1/evasion-travel-advice","/functions/v1/evasion-place-discovery","/functions/v1/evasion-destination-brief","/functions/v1/evasion-documents-v21","/functions/v1/evasion-experience-discovery","/functions/v1/evasion-hotel-sandbox","/functions/v1/evasion-wikidata-hotels"]);
 async function call(path,method="GET",body,access){
  const ownRead=accountId&&method==="GET"&&[
   "/rest/v1/evasion_profiles?select=first_name,last_name,display_name&user_id=eq."+accountId,
   "/rest/v1/evasion_trip_members?select=trip_id,role&user_id=eq."+accountId,
   "/rest/v1/evasion_trip_invites?select=trip_id&state=eq.accepted"
  ].includes(path);
  const ownWrite=accountId&&method==="POST"&&path==="/rest/v1/evasion_profiles?on_conflict=user_id"&&body?.user_id===accountId;
  if(!ownRead&&!ownWrite&&!permitted.has(path)&&!(/^\/rest\/v1\/evasion_events\?select=id,title,kind,day,end_day,local_time,confidence,notes,destination_id,source_id,revision&trip_id=eq\.[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}&order=day,local_time$/.test(path)&&method==="GET")&&!(/^\/rest\/v1\/evasion_sources\?select=id,url&trip_id=eq\.[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(path)&&method==="GET")&&!(/^\/rest\/v1\/evasion_expenses\?select=id,title,category,amount,currency,paid_amount,destination_id,event_id,source_id,manual_override,generation_key&trip_id=eq\.[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}&order=category$/.test(path)&&method==="GET")&&!(/^\/rest\/v1\/evasion_destinations\?select=id,name,position,arrival_date,departure_date,timezone,currency&trip_id=eq\.[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}&order=position$/.test(path)&&method==="GET"))throw Error("Route interdite.");
  const headers={apikey:key,Accept:"application/json"};
  if(body!==undefined)headers["Content-Type"]="application/json";
  if(ownWrite)headers.Prefer="resolution=merge-duplicates,return=representation";
  if(access)headers.Authorization="Bearer "+access;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),path==="/functions/v1/evasion-documents-v21"?70000:path==="/functions/v1/evasion-destination-brief"?60000:path==="/functions/v1/evasion-seasonal-context"?35000:path==="/functions/v1/evasion-experience-discovery"?65000:path==="/functions/v1/evasion-location-search"&&body?.countryCode?50000:path==="/functions/v1/evasion-hotel-sandbox"?30000:path==="/functions/v1/evasion-wikidata-hotels"?35000:15000);
  try{
   const r=await request(base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:"no-store",credentials:"omit",redirect:"error",signal:controller.signal});
   if(!r.ok){const e=Error(r.status===429?"Trop de tentatives. Réessaie plus tard.":r.status===400||r.status===401?"Connexion refusée ou session expirée.":r.status===403?"Accès refusé.":"Service indisponible.");e.status=r.status;throw e}
   return r.status===204?null:await r.json();
  }finally{clearTimeout(timer)}
 }
 async function signIn(email,password){return establish("password",{email:email.trim(),password})}
 async function resume(value,expected){if(typeof value!=="string"||value.length<8||value.length>8192||typeof expected!=="string")throw Error("Accès protégé invalide.");return establish("refresh_token",{refresh_token:value},expected)}
 async function establish(grant,payload,expected=null){
  const turn=++epoch;token=null;refreshToken=null;expires=0;accountId=null;
  let access=null;
  try{
   const s=await call("/auth/v1/token?grant_type="+grant,"POST",payload);
   if(!s||typeof s.access_token!=="string"||!Number.isFinite(s.expires_in)||s.expires_in<=0)throw Error("Réponse de connexion invalide.");
   access=s.access_token;
   const accounts=await call("/rest/v1/evasion_accounts?select=enabled","GET",undefined,access);
   if(!Array.isArray(accounts)||accounts.length!==1||accounts[0].enabled!==true)throw Error("Ce compte n'est pas encore autorisé dans ÉVASION.");
   if(turn!==epoch||expected&&s.user?.id!==expected)throw Error("Connexion annulée ou compte différent.");
   email=s.user?.email||payload.email||"";token=access;refreshToken=typeof s.refresh_token==="string"&&s.refresh_token.length<=8192?s.refresh_token:null;expires=now()+s.expires_in*1000;accountId=typeof s.user?.id==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s.user.id)?s.user.id.toLowerCase():null;
   return true;
  }catch(e){if(access){try{await call("/auth/v1/logout?scope=local","POST",undefined,access)}catch{}}if(turn===epoch){token=null;refreshToken=null;expires=0;accountId=null}throw e}
 }
 function connected(){return Boolean(token&&expires>now()+1000)}
 async function trips(){if(!connected())throw Error("Reconnecte-toi.");const current=token;const result=await call("/rest/v1/evasion_trips?select=id,title,destination,start_date,end_date,date_mode,window_start,window_end,preferred_nights,currency,timezone,archived&order=created_at.desc","GET",undefined,current);if(token!==current||!connected())throw Error("Session terminée.");return Array.isArray(result)?result:[]}
 function clearLocal(){++epoch;token=null;refreshToken=null;expires=0;accountId=null}
 async function signOut(){const access=token;clearLocal();if(access){try{await call("/auth/v1/logout?scope=local","POST",undefined,access)}catch{return false}}return true}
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
 async function renameTrip(id,title,previous){if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id)||typeof title!=="string"||!title.trim()||title.trim().length>160||typeof previous!=="string")throw Error("Nom de voyage invalide.");const ok=await authorized("/rest/v1/rpc/evasion_rename_trip_v21","POST",{p_trip:id,p_title:title.trim(),p_previous:previous});if(ok!==true)throw Error("Le nom a changé. Actualise le voyage.");return true}
 async function archiveTrip(id,archive){if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id)||typeof archive!=="boolean")throw Error("Voyage invalide.");const v=await authorized("/rest/v1/rpc/evasion_archive_trip_v20","POST",{p_trip:id,p_archived:archive});if(v!==true)throw Error("Archivage non confirmé.");return v}
 async function regenerateBudget(id){if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id))throw Error("Voyage invalide.");const n=await authorized("/rest/v1/rpc/evasion_regenerate_budget_v20","POST",{p_trip:id});if(!Number.isInteger(n)||n<0)throw Error("Résultat non confirmé.");return n}
 async function discoverWikidataHotels(latitude,longitude,language){
  if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>90||Math.abs(longitude)>180)throw Error("Coordonnées invalides.");
  return authorized("/functions/v1/evasion-wikidata-hotels","POST",{latitude,longitude,language:language==="en"?"en":"fr"});
 }
 async function searchCountryCities(countryCode){
  if(typeof countryCode!=="string"||!/^[A-Z]{2}$/.test(countryCode))throw Error("Pays invalide.");
  const data=await authorized("/functions/v1/evasion-location-search","POST",{countryCode});
  if(!data||!Array.isArray(data.results))throw Error("Recherche de villes indisponible.");
  return data;
 }
 async function searchLocations(query){query=String(query||"").trim();if(query.length<2||query.length>100)throw Error("Saisis entre 2 et 100 caractères.");const data=await authorized("/functions/v1/evasion-location-search","POST",{query});if(!data||!Array.isArray(data.results))throw Error("Recherche géographique indisponible.");return data}
 async function seasonalContext(latitude,longitude){if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>90||Math.abs(longitude)>180)throw Error("Coordonnées invalides.");const data=await authorized("/functions/v1/evasion-seasonal-context","POST",{latitude,longitude});if(!data||!Array.isArray(data.months))throw Error("Historique indisponible.");return data}
 async function searchEvents(request){if(!request||typeof request.city!=="string"||!request.city.trim()||request.city.length>100||!/^[A-Z]{2}$/.test(request.country||"")||!/^\d{4}-\d{2}-\d{2}$/.test(request.start||"")||!/^\d{4}-\d{2}-\d{2}$/.test(request.end||""))throw Error("Destination et dates invalides.");const data=await authorized("/functions/v1/evasion-event-search","POST",request);if(!data||!Array.isArray(data.events)||!["ok","not-configured","unavailable"].includes(data.status))throw Error("Recherche événementielle indisponible.");return data}
 async function createItineraryTrip(payload){const method=payload.p_preferences?.itinerary_draft?.flight_gateway?.calendar?"evasion_create_itinerary_trip_v21":"evasion_create_itinerary_trip_v20";const result=await authorized("/rest/v1/rpc/"+method,"POST",payload);if(result!==payload.p_trip.p_id)throw Error("Confirmation serveur inattendue.");return result}
 async function roadRoute(from,to){const point=x=>x&&Number.isFinite(x.latitude)&&Number.isFinite(x.longitude)&&Math.abs(x.latitude)<=90&&Math.abs(x.longitude)<=180;if(!point(from)||!point(to))throw Error("Coordonnées invalides.");const result=await authorized("/functions/v1/evasion-road-route","POST",{from:{latitude:from.latitude,longitude:from.longitude},to:{latitude:to.latitude,longitude:to.longitude}});if(!result||!["ok","not-configured","unavailable"].includes(result.status))throw Error("Trajet indisponible.");return result}
 async function travelAdvice(country){if(typeof country!=="string"||!/^[A-Z]{2}$/.test(country))throw Error("Pays invalide.");const data=await authorized("/functions/v1/evasion-travel-advice","POST",{country});if(!data||!["ok","unsupported","unavailable"].includes(data.status))throw Error("Avis indisponible.");return data}
 async function documents(p){if(!p||!["list","upload","read","delete"].includes(p.action)||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(p.trip||""))throw Error("Demande documentaire invalide.");const r=await authorized("/functions/v1/evasion-documents-v21","POST",p);if(r?.status!=="ok")throw Error("Action documentaire non confirmée.");return r}
 async function destinationBrief(p){if(!p||typeof p.name!=="string"||p.name.length>100||!["city","country","place"].includes(p.kind)||p.kind!=="place"&&!/^[A-Z]{2}$/.test(p.countryCode||"")||p.kind==="place"&&(!["fr","en"].includes(p.language)||typeof p.pageId!=="string"||!/^\d{1,12}$/.test(p.pageId)||!Number.isFinite(p.latitude)||!Number.isFinite(p.longitude)))throw Error("Lieu invalide.");return authorized("/functions/v1/evasion-destination-brief","POST",p)}
 async function hotelSandbox(request){if(!request||typeof request!=="object")throw Error("Recherche invalide.");return authorized("/functions/v1/evasion-hotel-sandbox","POST",request)}
 async function discoverPlaces(latitude,longitude,language="fr"){if(!Number.isFinite(latitude)||Math.abs(latitude)>90||!Number.isFinite(longitude)||Math.abs(longitude)>180||!["fr","en"].includes(language))throw Error("Coordonnées invalides.");const data=await authorized("/functions/v1/evasion-place-discovery","POST",{latitude,longitude,language});if(!data||!["ok","unavailable"].includes(data.status)||!Array.isArray(data.places))throw Error("Découverte indisponible.");return data}
 async function discoverExperiences(latitude,longitude,kind){if(!Number.isFinite(latitude)||Math.abs(latitude)>90||!Number.isFinite(longitude)||Math.abs(longitude)>180||!["food","wellness","adventure","family","culture","nature","shopping","beach","designer","highlights"].includes(kind))throw Error("Recherche invalide.");const data=await authorized("/functions/v1/evasion-experience-discovery","POST",{latitude,longitude,kind});if(!data||!["ok","limited","unavailable"].includes(data.status)||!Array.isArray(data.places))throw Error("Découverte indisponible.");return data}
 async function personalInfo(values){
  if(!accountId)throw Error("Compte indisponible.");
  const rows=values?await authorized("/rest/v1/evasion_profiles?on_conflict=user_id","POST",{user_id:accountId,first_name:values.first,last_name:values.last,display_name:values.nick||values.first})
   :await authorized("/rest/v1/evasion_profiles?select=first_name,last_name,display_name&user_id=eq."+accountId,"GET");
  return rows[0]||{};
 }
 async function sharedTrips(){
  const [rows,members,invites]=await Promise.all([trips(),authorized("/rest/v1/evasion_trip_members?select=trip_id,role&user_id=eq."+accountId,"GET"),authorized("/rest/v1/evasion_trip_invites?select=trip_id&state=eq.accepted","GET")]);
  return rows.filter(t=>!t.archived&&(members.some(m=>m.trip_id===t.id&&m.role!=="owner")||invites.some(i=>i.trip_id===t.id)));
 }
 return {personalInfo,sharedTrips,accountEmail:()=>connected()?email:"",resume,clearLocal,refreshCredentials:()=>connected()&&accountId&&refreshToken?{account:accountId,refresh:refreshToken}:null,documents,destinationBrief,renameTrip,localAccountId:()=>connected()?accountId:null,hotelSandbox,discoverExperiences,discoverPlaces,discoverWikidataHotels,travelAdvice,roadRoute,createItineraryTrip,searchEvents,seasonalContext,searchLocations,searchCountryCities,archiveTrip,regenerateBudget,createPersonalizedTrip,getPreferences,signIn,signOut,connected,trips,createTrip,tripBudget,addDestination,editExpense,destinations,addReservation,reservationData,editReservation,saveReservationPrice,addExpense,relinkReservation};
}
if(typeof module!=="undefined")module.exports={createClient};else root.LabAuth=createClient(root.fetch.bind(root),"https://ehdqdnvrqaoctfuhmchd.supabase.co","sb_publishable_q3oSOvyCrOsniBKXw52qzg_CRUs5Nvu");
})(globalThis);
