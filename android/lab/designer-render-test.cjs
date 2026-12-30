"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),{chromium}=require("playwright");
const root=path.join(__dirname,"../app/src/main/assets/lab"),source=fs.readFileSync(path.join(root,"cloud-ui.js"),"utf8");
const line=p=>{const x=source.split("\n").find(x=>x.trim().startsWith(p));assert(x,p);return x},start=source.indexOf(" const designerCache="),end=source.indexOf("\n function showDesigner(",start);assert(start>=0&&end>start);
const queueStart=source.indexOf(" function createTourismQueue(");assert(queueStart>=0&&queueStart<start);
const queueEnd=source.indexOf(" const queueTourism=createTourismQueue();",queueStart);assert(queueEnd>queueStart);
const snippets=["function make(","function button("].map(line).join("\n")+"\n"+source.slice(queueStart,queueEnd)+"\nlet fixtureClock=0;const queueTourism=createTourismQueue(()=>fixtureClock,(fn,delay)=>setTimeout(()=>{fixtureClock+=delay;fn()},0));\n"+source.slice(start,end);
assert(source.includes("if(submitting||stage!==5)return;"));assert(source.includes('writeDesignerPending(payload.p_trip.p_id,items)'));assert(source.includes('await applyDesignerPending({id:r.p_id},items)'));
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE,args:["--no-sandbox"]}:{})});try{const page=await browser.newPage({viewport:{width:412,height:915}});await page.route("https://appassets.androidplatform.net/**",r=>r.fulfill({contentType:"text/html",body:"<html><body><main id='designer'></main></body></html>"}));await page.goto("https://appassets.androidplatform.net/assets/lab/designer-test.html");await page.addStyleTag({path:path.join(root,"style.css")});await page.addStyleTag({path:path.join(root,"v1919-theme.css")});await page.addScriptTag({path:path.join(root,"model.js")});
const pre='const M=LabModel,loc=M.exactCity({name:"Bordeaux"});window.items=[];window.saved=[];window.failSecond=true;window.calls=0;const stageId="test-stage",tripId="test-trip";const events=[],expenses=[{id:"empty-hotel",destination_id:stageId,category:"hotel",event_id:null,source_id:null,amount:null,paid_amount:null,manual_override:false},{id:"existing-price",destination_id:stageId,category:"activity",event_id:null,source_id:null,amount:123,paid_amount:null,manual_override:true}];const auth={localAccountId:()=>"test-account",discoverExperiences:async(lat,lon,kind)=>{window.calls++;const p=(id,kind,tag,title,extra={})=>({id:"node/"+id,sourceUrl:"https://www.openstreetmap.org/node/"+id,kind,tag,title,latitude:lat,longitude:lon,...extra});return {status:"ok",source:"OpenStreetMap",kind,radiusMeters:5000,latitude:lat,longitude:lon,observedAt:new Date().toISOString(),places:[p(1,"hotel","hotel","Hotel test",{stars:4}),p(2,"hotel","resort","Resort test",{stars:5,spa:true}),p(3,"culture","museum","Museum test"),p(4,"nature","garden","Garden test")]}} ,discoverPlaces:async()=>null,searchLocations:async()=>({}),destinations:async()=>[{id:stageId}],reservationData:async()=>({events:[...events]}),tripBudget:async()=>expenses,addReservation:async p=>{if(p.p_kind==="activity"&&window.failSecond){window.failSecond=false;throw Error("fixture interruption")}events.push({id:p.p_id});window.saved.push(p);return p.p_id}};';
await page.addScriptTag({content:pre+"\n"+snippets+"\nconst stages=[{...loc,id:stageId,nights:3,arrival:'2099-01-15',departure:'2099-01-18'}],choices=[{hotel:null,activities:[]}],profile={comfort:'premium',pace:'balanced',interests:['culture'],adults:2,children:0,assignDesignerDates:true,origin:'Toulouse',budget_currency:'EUR',budget:1200};window.render=()=>designerPanel(document.querySelector('#designer'),stages,profile,()=>true,choices);window.render();window.autoRender=()=>{choices[0]={hotel:null,activities:[]};designerPanel(document.querySelector('#designer'),stages,{...profile,autoDesigner:true},()=>true,choices)};window.choice=()=>choices[0];window.prepare=()=>{window.items=M.designerDrafts(stages,choices,profile).map(d=>({p_id:d.id,p_trip:tripId,p_destination:stageId,p_kind:d.kind,p_title:d.title,p_day:d.day,p_end_day:d.endDay,p_time:null,p_confirmed:false,p_url:d.sourceUrl,p_notes:d.notes,p_expense:null}));writeDesignerPending(tripId,window.items)};window.apply=()=>applyDesignerPending({id:tripId},readDesignerPending(tripId));window.pending=()=>readDesignerPending(tripId);"});
const longDesignerResume=await page.evaluate(async()=>{
 const id=crypto.randomUUID(),longStages=Array.from({length:7},(_,index)=>({
  id:crypto.randomUUID(),name:"Étape fictive "+(index+1),nights:8,
  arrival:M.shift("2099-01-15",index*8),departure:M.shift("2099-01-15",(index+1)*8)
 }));
 const choices=longStages.map((_,index)=>{
  const place=(number,kind,title)=>{
   const osmId=100+index*20+number;
   return {id:"node/"+osmId,kind,title,source:"OpenStreetMap",
    sourceUrl:"https://www.openstreetmap.org/node/"+osmId,latitude:44.84+index/10,longitude:-0.58};
  };
  return {hotel:place(0,"hotel","Hôtel fictif "+(index+1)),activities:Array.from({length:12},(_,visit)=>
   place(visit+1,"activity","Visite fictive "+(index+1)+"."+(visit+1)))};
 });
 const drafts=M.designerDrafts(longStages,choices,{pace:"balanced",assignDesignerDates:true});
 const requests=drafts.map(d=>({p_id:d.id,p_trip:id,p_destination:longStages[d.stageIndex].id,p_kind:d.kind,
  p_title:d.title,p_day:d.day,p_end_day:d.endDay,p_time:null,p_confirmed:false,p_url:d.sourceUrl,p_notes:d.notes,p_expense:null}));
 writeDesignerPending(id,requests);
 const saved=[],originals={destinations:auth.destinations,reservationData:auth.reservationData,tripBudget:auth.tripBudget,addReservation:auth.addReservation};
 let first=true,interrupted=false;
 try{
  auth.destinations=async()=>longStages;
  auth.reservationData=async()=>({events:saved.map(item=>({id:item.p_id}))});
  auth.tripBudget=async()=>[];
  auth.addReservation=async item=>{
   saved.push(item);
   if(first){first=false;throw Error("Confirmation de la première réservation perdue")}
   return item.p_id;
  };
  try{await applyDesignerPending({id},requests)}catch(error){interrupted=error.message==="Confirmation de la première réservation perdue"}
  const afterInterruption=readDesignerPending(id);
  const added=await applyDesignerPending({id},afterInterruption);
  return {interrupted,expected:requests.length,pendingBefore:afterInterruption.length,added,
   exact:saved.length===requests.length&&saved.every((item,i)=>item.p_id===requests[i].p_id&&item.p_confirmed===false),
   pendingAfter:readDesignerPending(id).length};
 }finally{Object.assign(auth,originals);writeDesignerPending(id,[])}
});
assert.deepEqual(longDesignerResume,{interrupted:true,expected:91,pendingBefore:91,added:90,exact:true,pendingAfter:0});
console.log("PASS: seven existing stages resume all 91 unconfirmed drafts once after a lost acknowledgement");
await page.getByText("Hotel test",{exact:true}).waitFor();await page.locator("article").filter({hasText:"Hotel test"}).getByText("Pourquoi ce choix ?").click();const booking=await page.locator("article").filter({hasText:"Hotel test"}).getByRole("link",{name:"Comparer les tarifs aux dates du séjour"}).getAttribute("href");assert.equal(new URL(booking).searchParams.get("checkin"),"2099-01-15");await page.locator("article").filter({hasText:"Hotel test"}).getByRole("button",{name:"Retenir cet hôtel"}).click();await page.getByRole("checkbox",{name:"Museum test"}).check();await page.getByText("1 hébergement(s) · 1 activité(s) sélectionné(s)").waitFor();await page.evaluate(()=>window.prepare());const items=await page.evaluate(()=>window.items);assert.equal(items.length,2);assert.equal(items[0].p_day,"2099-01-15");assert.equal(items[0].p_end_day,"2099-01-18");assert.equal(items[1].p_day,"2099-01-16");assert(items.every(x=>!x.p_confirmed));await page.evaluate(()=>window.apply().catch(()=>null));assert.equal((await page.evaluate(()=>window.pending())).length,1);await page.evaluate(()=>window.apply());const saved=await page.evaluate(()=>window.saved);assert.equal(saved.length,2);assert.equal(saved[0].p_expense,"empty-hotel");assert.equal(saved[1].p_expense,null);assert.equal((await page.evaluate(()=>window.pending())).length,0);assert.equal(await page.evaluate(()=>window.calls),1);await page.evaluate(()=>window.autoRender());await page.getByText("1 hébergement(s) · 2 activité(s) sélectionné(s)").waitFor();await page.getByText("Hébergement proposé · Hotel test").waitFor();
await page.getByText("Modifier les choix par étape",{exact:true}).click();
const hotelOptions=page.locator(".designer-options").filter({has:page.getByText("Hébergements",{exact:true})});
const activityOptions=page.locator(".designer-options").filter({has:page.getByText("Activités et visites",{exact:true})});
assert.equal(await hotelOptions.evaluate(el=>el.open),false);
assert.equal(await activityOptions.evaluate(el=>el.open),false);
await hotelOptions.locator(":scope > summary").click();
await activityOptions.locator(":scope > summary").click();
const stay=page.locator(".designer-stay-summary");
assert.equal(await stay.count(),1);
await stay.getByText("Hébergement proposé · Hotel test").waitFor();
const stayDays=stay.locator("details.designer-day");
assert.equal(await stayDays.count(),4);
assert.equal(await stayDays.first().evaluate(el=>el.open),true);
assert.equal(await stayDays.nth(1).evaluate(el=>el.open),false);
await stayDays.nth(1).locator("summary").click();
await stayDays.nth(1).getByText("Museum test",{exact:true}).waitFor();
await page.getByText(/Objectif pour cette étape/).waitFor();const quote=page.locator("article").filter({hasText:"Hotel test"}).getByLabel("Tarif total trouvé (EUR, toutes chambres)");await quote.fill("999999");await page.getByText(/au-dessus de l’objectif hébergement/).waitFor();await page.evaluate(()=>{designerLast=0});await page.getByRole("button",{name:"Actualiser les propositions"}).click();await page.waitForFunction(()=>[...document.querySelectorAll(".designer-option input[type=number]")].some(x=>x.value==="999999"));assert.equal(await page.locator(".designer-stay-summary").count(),1);await page.getByRole("checkbox",{name:"Museum test"}).uncheck();await page.getByText("1 hébergement(s) · 1 activité(s) sélectionné(s)").waitFor();await page.getByRole("button",{name:"Retirer toutes les suggestions"}).click();await page.getByText("0 hébergement(s) · 0 activité(s) sélectionné(s)").waitFor();await page.evaluate(()=>{designerLast=0});await page.getByRole("button",{name:"Actualiser les propositions"}).click();await page.getByText("2 hébergement(s) et 2 idée(s) trouvés.").waitFor();assert.equal((await page.evaluate(()=>window.choice())).activities.length,0);assert.equal((await page.evaluate(()=>window.choice())).hotel,null);await page.getByText("Mes critères d’hébergement",{exact:true}).click();await page.getByRole("checkbox",{name:"Piscine privée dans la chambre ou villa",exact:true}).check();await page.getByText(/Aucun hôtel avec tous les critères documentés/).waitFor();await page.locator("article").filter({hasText:"Hotel test"}).getByText(/À vérifier auprès de l’hôtel : Piscine privée/).waitFor();assert.equal(new URL(await page.getByRole("link",{name:"Rechercher les hébergements correspondant à mes critères"}).getAttribute("href")).searchParams.get("q").includes("Piscine privée"),true);await page.getByRole("button",{name:"Proposer un séjour pour cette étape"}).click();await page.getByText("0 hébergement(s) · 2 activité(s) sélectionné(s)").waitFor();assert.equal((await page.evaluate(()=>window.choice())).hotel,null);await page.locator("article").filter({hasText:"Hotel test"}).getByRole("button",{name:"Retenir cet hôtel"}).click();await page.getByText(/Critères restent inconnus/i).waitFor();assert.equal((await page.evaluate(()=>window.choice())).hotel.title,"Hotel test");await page.evaluate(()=>{designerLast=0});await page.getByRole("button",{name:"Actualiser les propositions"}).click();await page.getByText(/Critères restent inconnus/i).waitFor();assert.equal((await page.evaluate(()=>window.choice())).hotelCriteria[0],"privatePool");await page.evaluate(()=>{
 designerCache.clear();designerLast=0;
 auth.discoverExperiences=async()=>null;auth.discoverPlaces=async()=>null;
 auth.discoverWikidataHotels=async(latitude,longitude)=>({status:"ok",source:"Wikidata",latitude,longitude,radiusMeters:5000,observedAt:new Date().toISOString(),places:[{id:"Q123",title:"Hôtel secours",latitude,longitude,sourceUrl:"https://www.wikidata.org/wiki/Q123"}]});
 window.autoRender();
});
await page.getByText("Modifier les choix par étape",{exact:true}).click();
await page.getByText("Hôtel secours",{exact:true}).waitFor();
assert.equal((await page.evaluate(()=>window.choice())).hotel,null);
await page.locator("article").filter({hasText:"Hôtel secours"}).getByRole("button",{name:"Retenir cet hôtel"}).click();
assert.equal((await page.evaluate(()=>window.choice())).hotel.source,"Wikidata");
const manualStart=source.indexOf(" function manualSearchLinks(parent,stage)"),manualEnd=source.indexOf("\n for(const [index,s] of stages.entries())",manualStart);
assert(manualStart>=0&&manualEnd>manualStart);
await page.evaluate(()=>{const box=document.createElement("section");box.id="manual-links";document.body.append(box)});
await page.addScriptTag({content:source.slice(manualStart,manualEnd)+"\nmanualSearchLinks(document.querySelector('#manual-links'),{name:'Bordeaux',country:'France',arrival:'2099-01-15',departure:'2099-01-18'});"});
const fallback=page.locator("#manual-links");
const bookingURL=new URL(await fallback.getByRole("link",{name:"Rechercher un hébergement sur Booking.com"}).getAttribute("href"));
assert.equal(bookingURL.hostname,"www.booking.com");assert.equal(bookingURL.searchParams.get("checkin"),"2099-01-15");
assert.equal(new URL(await fallback.getByRole("link",{name:"Rechercher des activités sur GetYourGuide"}).getAttribute("href")).hostname,"www.getyourguide.com");
const appSource=fs.readFileSync(path.join(root,"app.js"),"utf8");
const fieldsStart=appSource.indexOf("function el("),fieldsEnd=appSource.indexOf("\nfunction travelHabits(",fieldsStart);
assert(fieldsStart>=0&&fieldsEnd>fieldsStart);
await page.evaluate(()=>{const form=document.createElement("form");form.id="multi-test";document.body.append(form)});
await page.addScriptTag({content:appSource.slice(fieldsStart,fieldsEnd)+"\nwindow.multiRead=buildTripFields(document.querySelector('#multi-test'));"});
const form=page.locator("#multi-test");
await form.getByLabel("Où rêves-tu de partir ?").fill("Tokyo");
assert.equal(await form.getByLabel("Autres villes à inclure dans ce voyage (facultatif)").count(),0);
await form.getByRole("button",{name:"Par mois"}).click();
await form.getByLabel("Premier mois possible").fill("2099-01");
await form.getByLabel("Dernier mois possible").fill("2099-02");
const requested=await page.evaluate(()=>window.multiRead().requestedDestinations);
assert.deepEqual(requested,["Tokyo"]);
assert(await page.locator(".designer-stage").evaluate(el=>!!(el.compareDocumentPosition(document.querySelector(".designer-programme"))&Node.DOCUMENT_POSITION_PRECEDING)));
console.log("PASS: actual designer UI auto-populates, selects hotel and visit, drafts correct dates, preserves confirmed=false, reuses only empty budget line and retries interrupted integration without duplicates (simulated services).");
await page.evaluate(() => {
 const city = LabModel.exactCity({name:"Florence", countryCode:"IT"});
 const stage = {...city, id:"florence-stage", nights:13, arrival:"2099-01-15", departure:"2099-01-28",
  existingActivities:["Visite réservée (fixture)"]};
 const choices = [{hotel:null, activities:[]}];
 const requests = [];
 auth.discoverWikidataHotels = async () => null;
 auth.discoverPlaces = async () => null;
 auth.discoverExperiences = async (latitude, longitude, kind) => {
  requests.push(kind);
  const place = (id, title, offset = 0.002) => ({id, title, tag:"museum", latitude:latitude+offset, longitude,
   sourceUrl:"https://www.wikidata.org/wiki/"+id});
  return {status:"ok", kind, latitude, longitude, observedAt:new Date().toISOString(),
   source:kind==="designer"?"OpenStreetMap":"Wikidata", radiusMeters:kind==="designer"?5000:10000,
   places:kind==="designer"?[]:[
    place("Q10","Musée de Florence (fixture)"),
    place("Q11","Visite réservée (fixture)"),
    place("Q12","Musée éloigné (fixture)",0.08)
   ]};
 };
 const area = document.createElement("section");
 area.id = "florence-designer";
 document.body.append(area);
 designerPanel(area,[stage],{...profile,autoDesigner:true,hotelProviderMode:"sandbox"},()=>true,choices);
 window.florenceResult = () => ({requests, stage, activities:choices[0].activities,
  drafts:LabModel.designerDrafts([stage],choices,profile)});
});
const florence=page.locator("#florence-designer");
await florence.getByRole("heading",{name:"Florence · 13 nuit(s)"}).waitFor();
await florence.getByText("0 hébergement(s) · 1 activité(s) sélectionné(s)").waitFor({timeout:5000});
const florenceResult=await page.evaluate(()=>window.florenceResult());
assert.deepEqual(florenceResult.requests,["designer","highlights"]);
assert.deepEqual(florenceResult.activities.map(x=>[x.title,x.source,x.confirmed]),[
 ["Musée de Florence (fixture)","Wikidata",false]
]);
assert.deepEqual(florenceResult.stage.existingActivities,["Visite réservée (fixture)"]);
assert.equal(florenceResult.stage.departure,"2099-01-28");
assert.deepEqual(florenceResult.drafts.map(x=>[x.day,x.sourceUrl]),[
 ["2099-01-16","https://www.wikidata.org/wiki/Q10"]
]);
console.log("PASS: thirteen nights in Florence use sourced fallback visits when the primary catalogue is empty.");
await page.evaluate(()=>{
 const city=LabModel.exactCity({name:"Florence",countryCode:"IT"});
 const stage={...city,id:"florence-health",nights:13,arrival:"2099-01-15",departure:"2099-01-28"};
 const panel=document.createElement("section");panel.id="florence-health";document.body.append(panel);
 window.renderFlorenceHealth=mode=>{
  designerCache.clear();
  const data=(kind,latitude,longitude,places=[])=>({status:"ok",kind,latitude,longitude,places,observedAt:new Date().toISOString(),
   source:kind==="designer"?"OpenStreetMap":"Wikidata",radiusMeters:kind==="designer"?5000:10000});
  window.florenceHotelCalls=0;
  auth.discoverWikidataHotels=async()=>{
   window.florenceHotelCalls++;
   return mode==="slow"?new Promise(()=>{}):null;
  };
  auth.discoverPlaces=async(latitude,longitude)=>{
   if(mode!=="empty")throw Error("Wikipedia fixture unavailable");
   return {...data(null,latitude,longitude),source:"Wikipedia",language:"fr",radiusMeters:10000};
  };
  auth.discoverExperiences=async(latitude,longitude,kind)=>{
   if(mode==="empty"||(mode==="partial"&&kind==="designer"))return data(kind,latitude,longitude);
   if(mode==="slow"&&kind==="highlights"){
    await new Promise(resolve=>{window.releaseFlorenceHighlights=resolve});
    return data(kind,latitude,longitude,[{id:"Q20",title:"Galerie fictive après attente",tag:"gallery",latitude,longitude,
     sourceUrl:"https://www.wikidata.org/wiki/Q20"}]);
   }
   return {status:"unavailable",places:[]};
  };
  designerPanel(panel,[stage],{...profile,autoDesigner:true,requireLiveHotels:true,hotelProviderMode:"sandbox"},()=>true,[{hotel:null,activities:[]}]);
 };
});
const florenceHealth=page.locator("#florence-health");
for(const [mode,message] of [
 ["empty","Les sources consultées n’ont renvoyé aucune activité compatible."],
 ["unavailable","Les sources d’activités sont momentanément indisponibles."],
 ["partial","Aucune activité trouvée dans les sources accessibles. La recherche est partielle."]
]){
 await page.evaluate(mode=>window.renderFlorenceHealth(mode),mode);
 await florenceHealth.getByText("0 activité(s) proposées",{exact:true}).waitFor({timeout:5000});
 assert.equal(await florenceHealth.locator(".designer-stay-summary").getByText(message,{exact:true}).count(),1);
}
await page.evaluate(()=>window.renderFlorenceHealth("slow"));
await florenceHealth.getByText(/Préparation en cours/).waitFor();
await page.waitForFunction(()=>typeof window.releaseFlorenceHighlights==="function",undefined,{timeout:5000});
assert.equal(await florenceHealth.locator(".designer-stay-summary").getByText(/aucune activité compatible|momentanément indisponibles/).count(),0);
assert.equal(await page.evaluate(()=>window.florenceHotelCalls),0,"the Sandbox wizard must not wait for an unused hotel catalogue");
await page.evaluate(()=>window.releaseFlorenceHighlights());
await florenceHealth.getByText("1 activité(s) proposées",{exact:true}).waitFor({timeout:5000});
assert.equal(await florenceHealth.getByText("Galerie fictive après attente",{exact:true}).count()>=1,true);
assert.equal(await florenceHealth.getByRole("heading",{name:"Florence · 13 nuit(s)"}).count(),1);
await florenceHealth.getByText("Modifier les choix par étape",{exact:true}).click();
await page.evaluate(()=>{
 auth.discoverExperiences=async()=>({status:"unavailable",places:[]});
 auth.discoverPlaces=async()=>({status:"unavailable",places:[]});
});
await florenceHealth.getByRole("button",{name:"Actualiser les propositions",exact:true}).click();
await florenceHealth.locator(".designer-stay-summary").getByText("Les sources d’activités sont momentanément indisponibles.",{exact:true}).waitFor();
await florenceHealth.getByText("1 activité(s) proposées",{exact:true}).waitFor();
assert(await florenceHealth.locator(".designer-stay-summary").getByText("Galerie fictive après attente",{exact:true}).count());
console.log("PASS: Florence separates empty, partial, unavailable and waiting states, and preserves a sourced visit on outage after refresh.");

}finally{await browser.close()}})().then(()=>{require("./wizard-cities-test.cjs");require("./planning-day-render-test.cjs")}).catch(e=>{console.error(e);process.exitCode=1});
