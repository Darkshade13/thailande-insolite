"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),{chromium}=require("playwright");
const root=path.join(__dirname,"../app/src/main/assets/lab"),source=fs.readFileSync(path.join(root,"cloud-ui.js"),"utf8");
const line=p=>{const x=source.split("\n").find(x=>x.trim().startsWith(p));assert(x,p);return x},start=source.indexOf(" const designerCache="),end=source.indexOf("\n function showDesigner(",start);assert(start>=0&&end>start);
const snippets=["function make(","function button("].map(line).join("\n")+"\n"+source.slice(start,end);
assert.match(source,/stage!==5[^;]*return;let payload/);assert(source.includes('writeDesignerPending(payload.p_trip.p_id,items)'));assert(source.includes('await applyDesignerPending({id:r.p_id},items)'));
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE,args:["--no-sandbox"]}:{})});try{const page=await browser.newPage({viewport:{width:412,height:915}});await page.route("https://appassets.androidplatform.net/**",r=>r.fulfill({contentType:"text/html",body:"<html><body><main id='designer'></main></body></html>"}));await page.goto("https://appassets.androidplatform.net/assets/lab/designer-test.html");await page.addStyleTag({path:path.join(root,"style.css")});await page.addStyleTag({path:path.join(root,"v1919-theme.css")});await page.addScriptTag({path:path.join(root,"model.js")});
const pre='const M=LabModel,loc=M.exactCity({name:"Bordeaux"});window.items=[];window.saved=[];window.failSecond=true;window.calls=0;const stageId="test-stage",tripId="test-trip";const events=[],expenses=[{id:"empty-hotel",destination_id:stageId,category:"hotel",event_id:null,source_id:null,amount:null,paid_amount:null,manual_override:false},{id:"existing-price",destination_id:stageId,category:"activity",event_id:null,source_id:null,amount:123,paid_amount:null,manual_override:true}];const auth={localAccountId:()=>"test-account",discoverExperiences:async(lat,lon,kind)=>{window.calls++;const p=(id,kind,tag,title,extra={})=>({id:"node/"+id,sourceUrl:"https://www.openstreetmap.org/node/"+id,kind,tag,title,latitude:lat,longitude:lon,...extra});return {status:"ok",source:"OpenStreetMap",kind,radiusMeters:5000,latitude:lat,longitude:lon,observedAt:new Date().toISOString(),places:[p(1,"hotel","hotel","Hotel test",{stars:4}),p(2,"hotel","resort","Resort test",{stars:5,spa:true}),p(3,"culture","museum","Museum test"),p(4,"nature","garden","Garden test")]}} ,discoverPlaces:async()=>null,searchLocations:async()=>({}),destinations:async()=>[{id:stageId}],reservationData:async()=>({events:[...events]}),tripBudget:async()=>expenses,addReservation:async p=>{if(p.p_kind==="activity"&&window.failSecond){window.failSecond=false;throw Error("fixture interruption")}events.push({id:p.p_id});window.saved.push(p);return p.p_id}};';
await page.addScriptTag({content:pre+"\n"+snippets+"\nconst stages=[{...loc,id:stageId,nights:3,arrival:'2099-01-15',departure:'2099-01-18'}],choices=[{hotel:null,activities:[]}],profile={comfort:'premium',pace:'balanced',interests:['culture'],adults:2,children:0,assignDesignerDates:true,origin:'Toulouse',budget_currency:'EUR',budget:1200};window.render=()=>designerPanel(document.querySelector('#designer'),stages,profile,()=>true,choices);window.render();window.autoRender=()=>{choices[0]={hotel:null,activities:[]};designerPanel(document.querySelector('#designer'),stages,{...profile,autoDesigner:true},()=>true,choices)};window.choice=()=>choices[0];window.prepare=()=>{window.items=M.designerDrafts(stages,choices,profile).map(d=>({p_id:d.id,p_trip:tripId,p_destination:stageId,p_kind:d.kind,p_title:d.title,p_day:d.day,p_end_day:d.endDay,p_time:null,p_confirmed:false,p_url:d.sourceUrl,p_notes:d.notes,p_expense:null}));writeDesignerPending(tripId,window.items)};window.apply=()=>applyDesignerPending({id:tripId},readDesignerPending(tripId));window.pending=()=>readDesignerPending(tripId);"});
await page.getByText("Hotel test",{exact:true}).waitFor();await page.locator("article").filter({hasText:"Hotel test"}).getByText("Pourquoi ce choix ?").click();const booking=await page.locator("article").filter({hasText:"Hotel test"}).getByRole("link",{name:"Comparer les tarifs aux dates du séjour"}).getAttribute("href");assert.equal(new URL(booking).searchParams.get("checkin"),"2099-01-15");await page.locator("article").filter({hasText:"Hotel test"}).getByRole("button",{name:"Retenir cet hôtel"}).click();await page.getByRole("checkbox",{name:"Museum test"}).check();await page.getByText("1 hébergement(s) · 1 activité(s) sélectionné(s)").waitFor();await page.evaluate(()=>window.prepare());const items=await page.evaluate(()=>window.items);assert.equal(items.length,2);assert.equal(items[0].p_day,"2099-01-15");assert.equal(items[0].p_end_day,"2099-01-18");assert.equal(items[1].p_day,"2099-01-16");assert(items.every(x=>!x.p_confirmed));await page.evaluate(()=>window.apply().catch(()=>null));assert.equal((await page.evaluate(()=>window.pending())).length,1);await page.evaluate(()=>window.apply());const saved=await page.evaluate(()=>window.saved);assert.equal(saved.length,2);assert.equal(saved[0].p_expense,"empty-hotel");assert.equal(saved[1].p_expense,null);assert.equal((await page.evaluate(()=>window.pending())).length,0);assert.equal(await page.evaluate(()=>window.calls),1);await page.evaluate(()=>window.autoRender());await page.getByText("1 hébergement(s) · 2 activité(s) sélectionné(s)").waitFor();await page.getByText("Hébergement proposé · Hotel test").waitFor();
await page.getByText("Modifier les choix par étape",{exact:true}).evaluate(el=>{if(!el.parentElement.open)el.click()});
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
await page.getByText("Modifier les choix par étape",{exact:true}).evaluate(el=>{if(!el.parentElement.open)el.click()});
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
assert(await page.locator(".designer-stage").evaluate(el=>!!(el.compareDocumentPosition(document.querySelector(".designer-programme"))&Node.DOCUMENT_POSITION_FOLLOWING)));
// When live availability is unavailable, documented hotels require an explicit choice.
await page.evaluate(async()=>{
 const area=document.createElement("section");area.id="unavailable-hotels-test";document.body.append(area);
 auth.hotelSandbox=async()=>({status:"unavailable"});
 window.fallbackChoices=[{hotel:null,activities:[]}];
 const fallbackProfile={...profile,autoDesigner:true,requireLiveHotels:true};
 const update=designerPanel(area,stages,fallbackProfile,()=>true,window.fallbackChoices);
 const hotels=wizardHotels(area,stages,fallbackProfile,{mode:"exact"},{start:stages[0].arrival,end:stages[0].departure},null,{},()=>true,update,()=>{});
 await hotels.open();
});
const unavailable=page.locator("#unavailable-hotels-test");
await unavailable.getByText("Le service de disponibilité en temps réel est indisponible.",{exact:true}).waitFor();
const documentedHotel=unavailable.locator(".documented-hotel-stage article").filter({hasText:"Hôtel secours"});
await documentedHotel.getByText("Hébergement documenté · prix et disponibilité à vérifier",{exact:true}).waitFor();
assert.equal((await page.evaluate(()=>window.fallbackChoices[0].hotel)),null);
const bookingFallback=new URL(await unavailable.getByRole("link",{name:"Rechercher sur Booking.com"}).getAttribute("href"));
assert.equal(bookingFallback.searchParams.get("checkin"),"2099-01-15");
await documentedHotel.getByRole("button",{name:"Retenir cet hébergement",exact:true}).click();
await unavailable.locator(".designer-programme").getByText("Hébergement proposé · Hôtel secours",{exact:true}).waitFor();
const fallbackDrafts=await page.evaluate(()=>M.designerDrafts(stages,window.fallbackChoices,profile,()=>"fixture"));
assert.equal(fallbackDrafts.find(item=>item.kind==="hotel").title,"Hôtel secours");
await documentedHotel.getByRole("button",{name:"Hébergement retenu",exact:true}).click();
assert.equal(await unavailable.locator(".designer-programme").getByText("Hébergement proposé · Hôtel secours",{exact:true}).count(),0);
console.log("PASS: unavailable live hotels fall back to explicitly chosen, unverified documented hotels and a dated search link.");
// No activity coordinates must not produce an automatic recommendation around the city centre.
await page.evaluate(async()=>{
 const area=document.createElement("section");area.id="unlocated-activity-test";document.body.append(area);
 auth.hotelSandbox=async req=>{
  if(req.action==="availability-status")return {status:"ready",mode:"live",provider:"LiteAPI"};
  if(req.action==="hotel-photos")return {status:"ok",mode:"live",provider:"LiteAPI",id:req.id,photos:[]};
  if(req.action==="availability"){
   window.lastLiveRequest=req;
   return {status:"ok",mode:"live",provider:"LiteAPI",currency:req.currency,offset:0,observedAt:new Date().toISOString(),
    legs:req.stages.map(stage=>({checkin:stage.checkin,checkout:stage.checkout,
     offers:[{id:"fixture",name:"Hôtel à examiner",latitude:stage.latitude,longitude:stage.longitude,amount:300}]}))};
  }
  throw Error("unexpected request");
 };
 window.unlocatedChoices=[{hotel:null,activities:[]}];
 const liveProfile={...profile,autoDesigner:true,requireLiveHotels:true};
 window.unlocatedUpdate=designerPanel(area,stages,liveProfile,()=>true,window.unlocatedChoices);
 const hotels=wizardHotels(area,stages,liveProfile,{mode:"exact"},{start:stages[0].arrival,end:stages[0].departure},null,
  {nationality:"FR",ages:[],searches:new Map(),photos:new Map()},()=>true,window.unlocatedUpdate,()=>{});
 await hotels.open();
});
const unlocated=page.locator("#unlocated-activity-test");
await unlocated.getByText("Offre à examiner",{exact:true}).waitFor();
await unlocated.getByText(/aucun lieu d’activité géolocalisé/).waitFor();
assert.equal(await unlocated.getByRole("button",{name:"Hôtel retenu",exact:true}).count(),0);
await unlocated.getByRole("button",{name:"Retenir cet hôtel",exact:true}).click();
await unlocated.locator(".designer-programme").getByText("Hébergement proposé · Hôtel à examiner",{exact:true}).waitFor();
await page.evaluate(()=>{
 window.unlocatedChoices[0].activities=[{id:"node/99",title:"Lieu retenu",kind:"activity",latitude:loc.latitude+0.02,longitude:loc.longitude,
  source:"OpenStreetMap",sourceUrl:"https://www.openstreetmap.org/node/99"}];
 window.unlocatedUpdate(0);
});
await unlocated.getByText(/Tes activités ont changé/).waitFor();
await unlocated.locator(".designer-programme").getByText("Hébergement proposé · Hôtel à examiner",{exact:true}).waitFor();
console.log("PASS: missing activity location does not automatically select a city-centre hotel; manual choices survive activity changes.");
// Offers returned for the old geographic anchor must not auto-fill the planning.
await page.evaluate(async()=>{
 const area=document.createElement("section");area.id="changed-hotel-area";document.body.append(area);
 const activity=(id,shift)=>({id:"node/"+id,title:"Visite "+id,kind:"activity",latitude:loc.latitude+shift,longitude:loc.longitude,distanceKm:1,matched:[],source:"OpenStreetMap",sourceUrl:"https://www.openstreetmap.org/node/"+id});
 const picks=[{hotel:null,activities:[activity(101,0.01)],initialized:true}];
 const prefs={...profile,autoDesigner:true,requireLiveHotels:true};
 const update=designerPanel(area,stages,prefs,()=>true,picks);
 window.shiftHotelArea=shift=>{picks[0].activities=[activity(102,shift)];update(0)};
 window.changedAreaHotels=wizardHotels(area,stages,prefs,{mode:"exact"},{start:stages[0].arrival,end:stages[0].departure},null,
  {nationality:"FR",ages:[],searches:new Map(),photos:new Map()},()=>true,update,()=>{});
 await window.changedAreaHotels.open();
});
const changedArea=page.locator("#changed-hotel-area");
await changedArea.locator(".designer-programme").getByText("Hébergement proposé · Hôtel à examiner",{exact:true}).waitFor();
assert.equal(await page.evaluate(()=>window.changedAreaHotels.submission().hotels[0]?.id),"fixture");
await page.evaluate(()=>window.shiftHotelArea(0.20));
assert.equal(await changedArea.locator(".designer-programme").getByText("Hébergement proposé · Hôtel à examiner",{exact:true}).count(),0);
assert.equal(await page.evaluate(()=>window.changedAreaHotels.submission().hotels[0]),null);
await changedArea.getByText(/Les offres automatiques précédentes sont retirées/).waitFor();
await changedArea.getByRole("button",{name:"Vérifier la disponibilité",exact:true}).click();
await changedArea.locator(".designer-programme").getByText("Hébergement proposé · Hôtel à examiner",{exact:true}).waitFor();
assert.equal(await page.evaluate(()=>window.lastLiveRequest.stages[0].latitude),await page.evaluate(()=>loc.latitude+0.20));
console.log("PASS: a new activity area clears the old automatic offer from the planning and submission until a new availability search.");
console.log("PASS: actual designer UI auto-populates, selects hotel and visit, drafts correct dates, preserves confirmed=false, reuses only empty budget line and retries interrupted integration without duplicates (simulated services).");
}finally{await browser.close()}})().then(()=>{require("./wizard-cities-test.cjs");require("./planning-day-render-test.cjs")}).catch(e=>{console.error(e);process.exitCode=1});
