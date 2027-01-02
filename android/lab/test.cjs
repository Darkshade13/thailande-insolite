const assert=require("node:assert/strict");const M=require("../app/src/main/assets/lab/model.js");const t=M.makeTrip("Japon","2027-04-10","2027-04-24","JPY");assert.equal(M.addDestination(t,"Tokyo"),4);assert.equal(M.generate(t),0);assert(t.expenses.every(x=>x.amount===null));M.setExpense(t.expenses[0],"25000","JPY","10000");assert.equal(M.addDestination(t,"Kyoto"),4);assert.equal(M.generate(t),0);assert.equal(t.expenses.length,8);assert.equal(t.expenses[0].amount,25000);assert.equal(t.expenses[0].paid,10000);assert.throws(()=>M.setExpense(t.expenses[0],"10","JPY","20"));const other=M.makeTrip("Islande","2027-05-01","2027-05-02","ISK");assert.equal(other.expenses.length,0);assert.throws(()=>M.makeTrip("Bad","2027-05-02","2027-05-01","EUR"));console.log("PASS: destinations, budget, no duplicates, payments, validation, separate trips");
const exact=M.period("exact","2027-04-10","2027-04-24");assert.equal(exact.nights,14);const flex=M.period("flex","2027-04-10","2027-04-24");assert.equal(flex.earliestDeparture,"2027-04-07");assert.equal(flex.latestReturn,"2027-04-27");const month=M.period("month",null,null,"2027-04","2027-05",14);assert.equal(month.latestDeparture,"2027-05-17");const planned=M.makeTrip("Flexible","","","EUR",month);assert.equal(planned.start,null);assert.equal(planned.period.nights,14);assert.throws(()=>M.period("exact","2027-02-30","2027-03-10"));assert.throws(()=>M.period("month",null,null,"2027-04","2027-04",31));console.log("PASS: exact, flexible, month dates and duration");
const r=M.makeTrip("Test réservations","2027-04-10","2027-04-24","JPY");M.addDestination(r,"Tokyo");const d=r.destinations[0].id;
const val={title:"Hôtel test",destination:d,category:"hotel",start:"2027-04-10",end:"2027-04-12",time:"15:00",status:"confirmed",url:"https://example.com/hotel"};
const e1=M.addReservation(r,val);assert.equal(r.expenses.length,4);assert.equal(M.eventsOn(r,"2027-04-11")[0].id,e1.id);
const exp=r.expenses.find(x=>x.id===e1.expenseId);M.setExpense(exp,"25000","JPY","10000");M.editReservation(r,e1.id,{...val,title:"Hôtel modifié",end:"2027-04-13"});assert.equal(exp.title,"Hôtel modifié");assert.equal(exp.paid,10000);assert.equal(M.eventsOn(r,"2027-04-13").length,1);assert.equal(M.eventsOn(r,"2027-04-14").length,0);
M.addReservation(r,{...val,title:"Second hôtel",start:null,end:null,time:null});assert.equal(r.expenses.length,5);assert.equal(M.unscheduled(r).length,1);assert.equal(M.generate(r),0);
const transport=r.expenses.find(x=>x.category==="transport");M.setExpense(transport,"1000","JPY","0");const tv={...val,title:"Train",category:"transport"};assert.throws(()=>M.addReservation(r,tv));assert.equal(r.expenses.length,5);const train=M.addReservation(r,{...tv,linkExisting:true});assert.equal(train.expenseId,transport.id);assert.equal(transport.amount,1000);assert.equal(r.expenses.length,5);
assert.throws(()=>M.addReservation(r,{...val,url:"javascript:alert(1)"}));assert.throws(()=>M.addReservation(r,{...val,destination:"wrong"}));assert.equal(M.events(other).length,0);assert.equal(M.events(JSON.parse(JSON.stringify(r))).length,3);console.log("PASS: reservations link budget, preserve prices, multi-day, unscheduled, validation, serialization");

assert.deepEqual(M.tripDateBounds({date_mode:"exact",start_date:"2027-04-10",end_date:"2027-04-24"}),{min:"2027-04-10",max:"2027-04-24",preferredStart:"2027-04-10",preferredEnd:"2027-04-24",mode:"exact"});assert.equal(M.reservationDateStatus(t,"2027-04-09",null),"outside");assert.equal(M.reservationDateStatus(t,"2027-04-24","2027-04-25"),"outside");assert.equal(M.reservationDateStatus(t,"2027-04-10","2027-04-24"),"inside");assert.equal(M.reservationDateStatus(t,null,null),"unknown");const tf=M.makeTrip("Flex","2027-04-10","2027-04-24","EUR",flex);assert.equal(M.reservationDateStatus(tf,"2027-04-07",null),"flexible");assert.equal(M.reservationDateStatus(tf,"2027-04-06",null),"outside");assert.equal(M.reservationDateStatus(tf,"2027-04-24","2027-04-27"),"flexible");assert.equal(M.reservationDateStatus(planned,"2027-05-31",null),"inside");assert.equal(M.reservationDateStatus(planned,"2027-06-01",null),"outside");assert.equal(M.reservationDateStatus({date_mode:"month",window_start:"2027-04-01",window_end:"2027-05-31"},"2027-03-31",null),"outside");console.log("PASS: reservation dates exact, flexible, month, inclusive boundaries and unknown");

const searchable=[{id:"a",title:"Hôtel Élysée",destination_id:"tok",kind:"hotel",day:"2027-04-12",end_day:"2027-04-14",confidence:"confirmed"},{id:"b",title:"Train",destination_id:"kyo",kind:"transport",day:"2027-04-11",confidence:"unknown"},{id:"c",title:"Excursion",destination_id:"tok",kind:"activity",day:null,confidence:"unknown"},{id:"d",title:"Parking",destination_id:"tok",kind:"other",day:"2027-04-09",confidence:"confirmed"}],ds=[{id:"tok",name:"Tokyo"},{id:"kyo",name:"Kyoto"}];assert.deepEqual(M.filterReservations(t,searchable,ds).map(e=>e.id),["d","b","a","c"]);assert.deepEqual(M.filterReservations(t,searchable,ds,{query:"hotel elysee tokyo"}).map(e=>e.id),["a"]);assert.deepEqual(M.filterReservations(t,searchable,ds,{destination:"tok",category:"activity",status:"undated"}).map(e=>e.id),["c"]);assert.deepEqual(M.filterReservations(t,searchable,ds,{status:"outside"}).map(e=>e.id),["d"]);assert.equal(M.filterReservations(t,searchable,ds,{status:"confirmed"}).length,2);assert.equal(M.filterReservations(t,searchable,ds,{destination:"kyo",category:"hotel"}).length,0);console.log("PASS: reservation search, accent-insensitive, combined filters, outside date and chronology");

const costs=[{id:"a",title:"Hôtel Tokyo",amount:250,currency:"EUR",destination_id:"tok",category:"hotel",event_id:null,source_id:null,generation_key:null},{id:"b",title:"Hébergement",amount:null,destination_id:"kyo",category:"hotel",event_id:null,source_id:null,generation_key:"destination:kyo:hotel"},{id:"c",title:"Hôtel Tokyo déjà relié",amount:250,destination_id:"tok",category:"hotel",event_id:"r",source_id:null,generation_key:null}];assert.deepEqual(M.expenseCandidates(costs,{destination_id:"kyo",kind:"hotel"}).map(x=>x.id),["b","a"]);assert.deepEqual(M.expenseCandidates(costs,{destination_id:"kyo",kind:"hotel"},"hotel tokyo 250").map(x=>x.id),["a"]);console.log("PASS: whole-trip manual expense search, preferred scope, linked expense excluded");

const v19Rows=[{id:"a",title:"Hôtel Tokyo",amount:250,currency:"EUR",paid_amount:50,destination_id:"tok",category:"hotel",event_id:"r"},{id:"b",title:"Taxi",amount:20,currency:"EUR",paid_amount:null,destination_id:"tok",category:"transport",event_id:null},{id:"c",title:"Assurance",amount:30,currency:"EUR",paid_amount:0,destination_id:null,category:"other",event_id:null},{id:"d",title:"À renseigner",amount:null,currency:null,paid_amount:null,destination_id:"tok",category:"activity",event_id:null}];assert.deepEqual(M.expenseTotals(v19Rows),{totals:[{currency:"EUR",total:30000,paid:5000,due:23000,unknown:2000}],missing:1});assert.equal(M.expensePaymentState(v19Rows[1]),"unknown");assert.equal(M.expensePaymentState(v19Rows[0]),"partial");assert.deepEqual(M.filterExpenses(v19Rows,[{id:"tok",name:"Tokyo"}],{query:"hotel tokyo 250",link:"linked"}).map(x=>x.id),["a"]);assert.deepEqual(M.filterExpenses(v19Rows,[],{destination:"general",payment:"due"}).map(x=>x.id),["c"]);console.log("PASS: V19.19 budget payment distinctions, integer cents, combined filters and missing amounts");

const profile={adults:"2",children:"0",budget:"3000",budget_currency:"eur",origin:" Toulouse ",pace:"balanced",comfort:"premium",priority:"experiences",interests:["nature","food","nature"],notes:""};assert.deepEqual(M.tripPreferences(profile),{...profile,adults:2,children:0,budget:3000,budget_currency:"EUR",origin:"Toulouse",interests:["nature","food"]});assert.equal(M.tripPreferences({...profile,budget:""}).budget,null);assert.throws(()=>M.tripPreferences({...profile,adults:0}));assert.throws(()=>M.tripPreferences({...profile,interests:["invalid"]}));console.log("PASS: trip profile validation");

{
 const profile={adults:2,children:0,budget:null,budget_currency:"EUR",comfort:"standard",origin:"Toulouse"};
 const recommend=(interests,nights)=>{
  const prefs={...profile,interests};
  const cities=M.destinationIdeas("compare",["Tokyo","Alicante"],prefs);
  return M.bestStayCity(cities,prefs,nights).name;
 };
 assert.equal(recommend(["shopping"],14),"Tokyo");
 assert.equal(recommend(["beach"],14),"Alicante");
 assert.equal(recommend(["shopping"],7),"Alicante");
 const tightBudget={...profile,interests:["shopping"],budget:2000};
 const cities=M.destinationIdeas("compare",["Tokyo","Alicante"],tightBudget);
 assert.equal(M.bestStayCity(cities,tightBudget,14).name,"Alicante");
 assert.equal(tightBudget.budget,2000);
 assert.equal(M.bestStayCity([{name:"À identifier"}],profile,7),null);
 console.log("PASS: single-city recommendation respects interests and reachable travel times");
}

{
 const fs = require("node:fs");
 const path = require("node:path");
 const vm = require("node:vm");
 const storage = new Map();
 let account = "first-account";
 const sandbox = {
  LabModel: M,
  LabAuth: {localAccountId: () => account},
  document: {documentElement: {dataset: {}}},
  window: {addEventListener() {}},
  matchMedia: () => ({matches: false, addEventListener() {}}),
  localStorage: {getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value)}
 };
 const app = fs.readFileSync(path.join(__dirname, "../app/src/main/assets/lab/app.js"), "utf8");
 vm.runInNewContext(app, sandbox);
 const key = "evasion-travel-habits-v1:" + account;
 storage.set(key, JSON.stringify({origins: [{name: "Toulouse", count: 3}], adults: 2, children: 0, currency: "EUR"}));
 const legacy = sandbox.travelHabits();
 assert.equal(legacy.origins[0].name, "Toulouse");
 assert.equal(legacy.pinnedOrigins.length, 0);
 assert(sandbox.saveTravelHabits({...legacy, pinnedOrigins: ["Lyon", "lyon"]}));
 assert.deepEqual(Array.from(sandbox.travelHabits().pinnedOrigins), ["Lyon"]);
 sandbox.rememberTravelHabits({origin: "Toulouse", adults: 2, children: 0, budget_currency: "EUR"});
 assert.equal(sandbox.travelHabits().origins[0].count, 4);
 assert.deepEqual(Array.from(sandbox.travelHabits().pinnedOrigins), ["Lyon"]);
 account = "other-account";
 assert.equal(sandbox.travelHabits().pinnedOrigins.length, 0);
 console.log("PASS: pinned origins preserve legacy histories and stay scoped to the local account");
}

const budgetTrip={destination:"Tokyo",period:{mode:"exact",start:"2027-04-10",end:"2027-04-24",nights:14}},bp=M.tripPreferences(profile),ctx=M.budgetContext(budgetTrip,bp),now=1000000000;const market={context:ctx,observedAt:now,tiers:[{level:"standard",low:2500,median:3000,high:3500,sampleCount:4,complete:true,sources:["https://a.example","https://b.example"]},{level:"premium",low:4000,median:4500,high:5500,sampleCount:4,complete:true,sources:["https://a.example","https://b.example"]}]};assert.equal(M.budgetDiagnostic(budgetTrip,bp).status,"unverified");let bd=M.budgetDiagnostic(budgetTrip,bp,market,now);assert.equal(bd.status,"below");assert.equal(bd.alternative,"standard");assert.equal(bd.additional,1500);assert.equal(bd.perTraveler,1500);assert.equal(M.budgetDiagnostic(budgetTrip,{...bp,budget:4200},market,now).status,"tight");assert.equal(M.budgetDiagnostic(budgetTrip,{...bp,budget:4500},market,now).status,"within");assert.equal(M.budgetDiagnostic({...budgetTrip,destination:"Kyoto"},bp,market,now).status,"unverified");assert.equal(M.budgetDiagnostic(budgetTrip,bp,market,now+73*3600000).status,"unverified");assert.equal(M.budgetDiagnostic(budgetTrip,bp,{...market,tiers:market.tiers.map(t=>({...t,complete:false}))},now).status,"unverified");console.log("PASS: market budget diagnostic, scope, freshness, incomplete data, lower tier and suggested adjustment");

assert.equal(M.destinationMatches("Tokyo")[0].timezone,"Asia/Tokyo");assert.equal(M.destinationMatches("Thaïlande").length,3);assert.equal(M.destinationMatches("Lisbonne, Portugal")[0].currency,"EUR");assert.equal(M.destinationIdeas("known",["Tokyo"],{interests:["food"]})[0].name,"Tokyo");assert.equal(M.destinationIdeas("known",["Ville inconnue"],{interests:[]})[0].catalog,false);assert(M.destinationIdeas("compare",["Japon","Portugal"],{interests:["culture"]}).some(x=>x.name==="Lisbonne"));assert(M.destinationIdeas("open",[],{interests:["beach","nature"]}).every(x=>x.score>=1));console.log("PASS: known/compare/open destination selection, country matches, metadata, custom fallback and interest ranking");

const geo={source:"GeoNames via Open-Meteo",observedAt:"2026-12-06T12:00:00Z",results:[{id:"1",name:"Luang Prabang",country:"Laos",countryCode:"LA",region:"Louangphabang",timezone:"Asia/Vientiane",currency:"",latitude:19.89,longitude:102.14},{id:"2",name:"Invalid",country:"",region:"",timezone:"bad",latitude:190,longitude:20}]};assert.equal(M.normalizeLocationResults(geo).length,1);assert.equal(M.normalizeLocationResults(geo)[0].timezone,"Asia/Vientiane");assert.equal(M.normalizeLocationResults(geo)[0].currency,"");assert.deepEqual(M.normalizeLocationResults({...geo,source:"unknown"}),[]);console.log("PASS: live geographic response validation and unknown currency fallback");

const exactSearch=M.dateSearchCandidates(M.period("exact","2027-01-16","2027-02-01"));assert.equal(exactSearch.count,1);assert.equal(exactSearch.candidates[0].end,"2027-02-01");const flexSearch=M.dateSearchCandidates(M.period("flex","2027-01-16","2027-02-01"));assert.equal(flexSearch.count,7);assert.equal(flexSearch.candidates[0].start,"2027-01-16");assert(flexSearch.candidates.every(x=>M.days(x.start,x.end)===16));const monthSearch=M.dateSearchCandidates(M.period("month",null,null,"2027-01","2027-03",10));assert.equal(monthSearch.candidates.length,7);assert(monthSearch.candidates.every(x=>x.end<="2027-03-31"&&M.days(x.start,x.end)===10));assert.deepEqual(M.seasonalMonths(M.period("exact","2027-12-25","2028-01-03")),[12,1]);const climateLocation={latitude:35,longitude:139},climate={source:"Open-Meteo / ERA5",from:"2020-01-01",to:"2024-12-31",...climateLocation,months:[155,142,155,150,155,150,155,155,150,155,150,155].map((sampleDays,i)=>({month:i+1,sampleDays,meanHighC:20,meanLowC:10,wetDayPct:30,meanMonthlyPrecipMm:90}))};assert.equal(M.normalizeSeasonalContext(climate,climateLocation).months.length,12);assert.equal(M.normalizeSeasonalContext({...climate,latitude:36},climateLocation),null);assert.equal(M.normalizeSeasonalContext({...climate,months:climate.months.slice(1)},climateLocation),null);console.log("PASS: fixed-duration candidate dates, cross-year seasonal months, complete climate history and location matching");

// Synthetic quotes exercise the model only; never shown as live prices.
const rqTrip={destination:"Tokyo",period:M.period("exact","2027-04-10","2027-04-24")},rqProfile={...M.tripPreferences({adults:2,children:0,budget:3000,budget_currency:"EUR",origin:"Toulouse",pace:"balanced",comfort:"premium",priority:"balanced",interests:[],notes:""})},rq=M.fareResearchPlan(rqTrip,rqProfile,[{name:"Tokyo"}]);assert.equal(rq.slots.length,6);assert.equal(rq.status,"awaiting-provider");assert.equal(rq.providers.every(x=>x.status==="not-configured"),true);
const rqCtx={destination:"tokyo",origin:"toulouse",start:"2027-04-10",end:"2027-04-24",adults:2,children:0,currency:"EUR"},rqNow=1000000000;const rqOffers=(i)=>M.costSlots.map(([slot],j)=>({id:i+"-"+j,provider:j===1?"booking-demand":j===3?"viator":"duffel",slot,label:slot,amount:[1000,1800,200,300,500,200][j]+i*10,currency:"EUR",mode:"live",availability:"available",partyTotal:true,taxesIncluded:true,mandatoryFeesKnown:true,requiredExtrasIncluded:true,context:rqCtx,observedAt:rqNow-1000,expiresAt:rqNow+100000,sourceUrl:"https://example.com/"+i+"/"+j}));
assert.equal(M.normalizeFareOffer({...rqOffers(0)[0],mode:"test"},rqCtx,rqNow),null);assert.equal(M.normalizeFareOffer({...rqOffers(0)[0],taxesIncluded:false},rqCtx,rqNow),null);assert.equal(M.normalizeFareOffer({...rqOffers(0)[0],expiresAt:rqNow},rqCtx,rqNow),null);assert.equal(M.normalizeFareOffer({...rqOffers(0)[0],currency:"JPY"},rqCtx,rqNow),null);assert.equal(M.normalizeFareOffer({...rqOffers(0)[0],context:{...rqCtx,adults:1}},rqCtx,rqNow),null);
const full=M.priceScenario({comfort:"premium",offers:rqOffers(0)},rqCtx,rqNow);assert.equal(full.total,4000);assert.equal(full.complete,true);const partial=M.priceScenario({comfort:"premium",offers:rqOffers(0).slice(0,5)},rqCtx,rqNow);assert.equal(partial.total,null);assert.deepEqual(partial.missing,["other"]);assert.equal(M.priceScenario({comfort:"premium",offers:[...rqOffers(0),rqOffers(0)[0]]},rqCtx,rqNow),null);
const rqScenarios=[0,1,2].map(i=>({comfort:"premium",offers:rqOffers(i)}));const rqMarket=M.marketFromScenarios(rqTrip,rqProfile,rqScenarios,rqNow);assert.equal(rqMarket.tiers[0].median,4060);assert.equal(M.budgetDiagnostic(rqTrip,rqProfile,rqMarket,rqNow).status,"below");assert.equal(M.marketFromScenarios(rqTrip,rqProfile,[rqScenarios[0],rqScenarios[0],rqScenarios[0]],rqNow),null);assert.equal(M.marketFromScenarios(rqTrip,{...rqProfile,children:1},rqScenarios,rqNow),null);console.log("PASS: whole-party, dated, live, non-expired complete quotes, duplicate rejection and budget evidence");

const adviceProfile={...rqProfile,budget:3300};const adviceMarket={context:M.budgetContext(rqTrip,adviceProfile),observedAt:rqNow,tiers:[{level:"standard",low:3000,median:3300,high:3600,sampleCount:3,complete:true,sources:["https://a.example","https://b.example"]},{level:"premium",low:4500,median:5000,high:5500,sampleCount:3,complete:true,sources:["https://a.example","https://b.example"]}]};const beforeAdvice=JSON.stringify(adviceProfile);const advice=M.budgetAdvice(rqTrip,adviceProfile,adviceMarket,rqNow);assert.equal(advice.visible,true);assert.equal(advice.alternative,"standard");assert.equal(advice.suggestedBudget,5000);assert.equal(advice.requestedBudget,3300);assert.equal(JSON.stringify(adviceProfile),beforeAdvice);assert.equal(M.budgetAdvice(rqTrip,adviceProfile,null,rqNow).visible,false);assert.equal(M.budgetAdvice(rqTrip,{...adviceProfile,budget:5000},adviceMarket,rqNow).visible,false);console.log("PASS: optional budget advice with no implicit preference changes");

const wish=M.eventWish("Concert","2027-04-15",true);assert.equal(wish.verified,false);assert.equal(M.eventWish("","",false),null);assert.throws(()=>M.eventWish("","2027-04-15",false));assert.equal(M.eventDateOptions(M.period("exact","2027-04-10","2027-04-20"),wish).status,"inside");assert.equal(M.eventDateOptions(M.period("exact","2027-04-10","2027-04-14"),wish).status,"outside");assert.equal(M.eventDateOptions(M.period("exact","2027-04-15","2027-04-20"),wish).status,"travel-day");const evFlex=M.eventDateOptions(M.period("flex","2027-04-10","2027-04-14"),wish);assert.equal(evFlex.status,"inside");assert(evFlex.candidates.every(x=>x.start>="2027-04-07"&&x.end<="2027-04-17"&&M.days(x.start,x.end)===4));const evLoc={name:"Tokyo",countryCode:"JP"},evPeriod=M.period("exact","2027-04-10","2027-04-20"),evRaw={status:"ok",source:"Ticketmaster Discovery",observedAt:"2026-12-06T12:00:00Z",events:[{id:"one",title:"Concert",date:"2027-04-15",city:"Tokyo",countryCode:"JP",sourceUrl:"https://example.com/event",status:"onsale"},{id:"two",title:"Wrong location",date:"2027-04-15",city:"Osaka",countryCode:"JP",sourceUrl:"https://example.com/event2"},{id:"three",title:"Cancelled",date:"2027-04-15",city:"Tokyo",countryCode:"JP",sourceUrl:"https://example.com/event3",status:"cancelled"}]};assert.equal(M.normalizeEvents(evRaw,evLoc,evPeriod).length,1);console.log("PASS: optional event wish, fixed-duration date matching, travel-day caution, source and destination filtering");

const routeP=M.period("exact","2027-04-10","2027-04-24"),routePrefs={pace:"balanced",interests:["culture","food"]},routeStops=[{name:"Tokyo",country:"Japon",tags:["culture","food"]},{name:"Kyoto",country:"Japon",tags:["culture"]},{name:"Osaka",country:"Japon",tags:["food"]}];const routeDraft=M.itineraryDraft(routeP,routePrefs,routeStops,[{minutes:180},{minutes:90}]);assert.equal(routeDraft.stops.reduce((s,x)=>s+x.nights,0),14);assert.equal(routeDraft.stops[0].arrival,"2027-04-10");assert.equal(routeDraft.stops[2].departure,"2027-04-24");assert.equal(routeDraft.stops[0].departure,routeDraft.stops[1].arrival);assert.equal(routeDraft.confirmed,false);assert.equal(M.itineraryDraft(M.period("exact","2027-04-10","2027-04-14"),routePrefs,routeStops).status,"too-many-stops");assert.equal(M.itineraryDraft(routeP,routePrefs,routeStops).transfers[0].minutes,null);const anchored=M.itineraryDraft(routeP,routePrefs,routeStops,[],{date:"2027-04-16",city:"Kyoto"});assert.equal(anchored.eventFit,"inside");assert(anchored.stops[1].arrival<"2027-04-16"&&anchored.stops[1].departure>"2027-04-16");assert.equal(M.itineraryDraft(routeP,routePrefs,routeStops,[],{date:"2027-04-16",city:"Paris"}).eventFit,"location-unknown");assert.equal(M.itineraryDraft(M.period("month",null,null,"2027-04","2027-05",14),routePrefs,routeStops).start,null);assert(M.itinerarySuggestions(routeStops[0],routePrefs,14).every(x=>x.country==="Japon"&&x.name!=="Tokyo"));assert.throws(()=>M.itineraryDraft(routeP,routePrefs,[routeStops[0],routeStops[0]]));console.log("PASS: itinerary nights, pace minimum, unverified transfers, event anchoring and month flexibility");

const routeIds=["aaaaaaaa-0000-4000-8000-000000000001","aaaaaaaa-0000-4000-8000-000000000002","aaaaaaaa-0000-4000-8000-000000000003"],routeMeta=routeStops.map(x=>({...x,timezone:"Asia/Tokyo",currency:"JPY"}));const materialized=M.materializeDraft(routeDraft,routeMeta,routeIds);assert.equal(materialized.materialized,true);assert.equal(materialized.stops[1].id,routeIds[1]);assert.equal(materialized.stops[1].currency,"JPY");assert.equal(routeDraft.materialized,undefined);assert.throws(()=>M.materializeDraft(routeDraft,routeMeta.map(x=>({...x,currency:""})),routeIds));assert.throws(()=>M.materializeDraft(routeDraft,routeMeta,[routeIds[0],routeIds[0],routeIds[2]]));console.log("PASS: itinerary materialization payload, metadata and stable unique ids");

const geoA={name:"A",latitude:0,longitude:0},geoB={name:"B",latitude:0,longitude:3},geoC={name:"C",latitude:0,longitude:1},geoD={name:"D",latitude:0,longitude:2};const opt=M.optimizeGeoOrder([geoA,geoB,geoC,geoD]);assert.deepEqual(opt.stops.map(x=>x.name),["A","C","D","B"]);assert(opt.optimizedKm<opt.originalKm);assert.equal(M.optimizeGeoOrder([geoA,{name:"unknown"}]).status,"missing-coordinates");assert.equal(M.optimizeGeoOrder([geoA,geoB,geoC,geoD],{lockLast:true}).stops.at(-1).name,"D");assert.equal(M.optimizeGeoOrder([geoA,geoB,geoC],{returnToFirst:true}).returnToFirst,true);const byTime=M.optimizeGeoOrder([geoA,geoB,geoC,geoD],{lockLast:true,returnToFirst:true,legMinutes:(a,b)=>({"AB":5,"BC":5,"CD":5,"DA":5}[a.name+b.name]||90)});assert.deepEqual(byTime.stops.map(x=>x.name),["A","B","C","D"]);assert.equal(byTime.optimizedMinutes,20);const routeNow=Date.parse("2026-12-06T12:00:00Z"),roadFixture={status:"ok",source:"openrouteservice",route:{from:geoA,to:geoC,mode:"driving-car",distanceMeters:150000,durationSeconds:7200,observedAt:"2026-12-06T11:00:00Z"}};assert.equal(M.normalizeRoadRoute(roadFixture,geoA,geoC,routeNow).minutes,120);assert.equal(M.normalizeRoadRoute(roadFixture,geoA,geoB,routeNow),null);assert.equal(M.normalizeRoadRoute({...roadFixture,status:"not-configured"},geoA,geoC,routeNow),null);assert.equal(M.geoDistance(geoA,{}),null);console.log("PASS: geographical route ordering, fixed endpoints, return scoring, source-matched road estimate");

{
 const origin={name:"Ville A",countryCode:"FR",latitude:45,longitude:0};
 const close={name:"Ville B",countryCode:"FR",latitude:45,longitude:1};
 const far={name:"Ville C",countryCode:"FR",latitude:45,longitude:13};
 const balanced={priority:"balanced",comfort:"standard"};
 assert.equal(M.suggestLegTransport(origin,{...origin,name:"Ville A · étape 2"},balanced),"local");
 assert.equal(M.suggestLegTransport(origin,close,balanced,{minutes:95}),"road");
 assert.equal(M.suggestLegTransport(origin,close,{...balanced,priority:"price"},{minutes:95}),"rail");
 assert.equal(M.suggestLegTransport(origin,close,balanced),"compare");
 assert.equal(M.suggestLegTransport(origin,far,balanced),"air");
 assert.equal(M.suggestLegTransport(origin,{name:"Ville sans coordonnées"},balanced),null);
 console.log("PASS: suggestions use distance, route evidence and travel preferences without inventing schedules");
}

const gatewayStops=[{name:"Bangkok"},{name:"Chiang Mai"},{name:"Krabi"}],gatewayProfile={comfort:"standard",priority:"balanced"};assert.equal(M.flightRoutingPreference(gatewayProfile),"roundtrip-first");assert.equal(M.flightRoutingPreference({comfort:"budget"}),"roundtrip-first");assert.equal(M.flightRoutingPreference({comfort:"premium",priority:"balanced"}),"best-fit");const gpDraft=M.flightGatewayPlan(gatewayStops,gatewayProfile);assert.equal(gpDraft.departureCity,"Bangkok");assert.equal(gpDraft.returnTransfer.from,"Krabi");assert.equal(gpDraft.returnTransfer.amount,null);assert.equal(gpDraft.arrivalAirport,null);assert.equal(M.flightGatewayPlan(gatewayStops,gatewayProfile,false).departureCity,"Krabi");assert.equal(M.flightGatewayCandidates(gatewayStops,gatewayProfile)[0].draftGateway,"same-airport");const gwBase={context:rqCtx,mode:"live",available:true,partyTotal:true,feesIncluded:true,currency:"EUR",observedAt:rqNow-1000,expiresAt:rqNow+1000,connectionFeasible:true,groundTransfersComplete:true,extraNightsComplete:true,outboundOrigin:"TLS",returnAirport:"TLS",arrivalAirport:"BKK",flightTotal:900,gatewayTransferTotal:250,extraNightTotal:100,otherRequiredTotal:0};const gwRound={...gwBase,kind:"roundtrip",departureAirport:"BKK",singleBooking:true},gwOpen={...gwBase,kind:"open-jaw",departureAirport:"KBV",flightTotal:1150,gatewayTransferTotal:0,extraNightTotal:0};assert.equal(M.chooseGatewayQuote([gwRound,gwOpen],rqCtx,gatewayProfile,rqNow).choice.kind,"open-jaw");assert.equal(M.chooseGatewayQuote([{...gwRound,gatewayTransferTotal:100},gwOpen],rqCtx,gatewayProfile,rqNow).choice.kind,"roundtrip");assert.equal(M.chooseGatewayQuote([gwRound,{...gwOpen,extraNightsComplete:false}],rqCtx,gatewayProfile,rqNow).status,"insufficient-evidence");assert.equal(M.comparableGatewayCost({...gwRound,gatewayTransferTotal:null},rqCtx,rqNow),null);assert.equal(M.comparableGatewayCost({...gwRound,mode:"test"},rqCtx,rqNow),null);console.log("PASS: roundtrip-first economy/standard, explicit gateway return, whole-cost comparison and no assumptions");

{
 const origin=M.exactCity({name:"Toulouse"}),tokyo=M.exactCity({name:"Tokyo"}),dubai=M.exactCity({name:"Dubaï"});
 const profile={origin:origin.name,origin_location:origin,adults:2,children:0,budget_currency:"EUR",comfort:"standard",pace:"balanced"};
 const period=M.period("flex","2027-04-10","2027-04-20");
 const schedule={
  departHome:{day:"2027-04-10",time:"19:00"},arriveThere:{day:"2027-04-11",time:"18:00"},
  departThere:{day:"2027-04-19",time:"23:00"},arriveHome:{day:"2027-04-20",time:"07:00"}
 };
 for(const returnToFirst of [false,true]){
  const locations=[tokyo,dubai],gateway=M.flightGatewayPlan(locations,profile,returnToFirst);
  const departure=returnToFirst?tokyo:dubai;
  const calendar=M.flightStayWindow(period,schedule,{origin,arrival:tokyo,departure});
  assert.deepEqual([calendar.start,calendar.end,calendar.nights],["2027-04-11","2027-04-19",8]);
  assert.equal(calendar.outbound.durationMinutes,960);
  assert.equal(calendar.inbound.durationMinutes,returnToFirst?900:600);
  assert.equal(calendar.outbound.overnight,true);
  assert.equal(calendar.inbound.overnight,true);
  assert.equal(calendar.inbound.departure.city,gateway.departureCity);
  assert.equal(calendar.inbound.departure.timezone,departure.timezone);
  const groundPeriod=M.period("exact",calendar.start,calendar.end);
  const draft=M.itineraryDraft(groundPeriod,profile,locations);
  assert.equal(draft.stops.reduce((sum,stop)=>sum+stop.nights,0),8);
  assert.deepEqual(M.hotelDateOffsets(period,{...draft,flight_gateway:{...gateway,calendar}},null),[0]);
  const estimate=p=>M.planningBudget({period:p,destination:tokyo.name},profile,
   {stops:M.itineraryDraft(p,profile,locations).stops.map((row,i)=>({...locations[i],nights:row.nights})),returnToFirst});
  const original=estimate(period),adjusted=estimate(groundPeriod);
  assert.deepEqual(adjusted.gatewayTransport,original.gatewayTransport);
  assert.equal(adjusted.gatewayTransport[1].from,departure.name);
  assert(adjusted.costs.find(c=>c.id==="hotel").high<original.costs.find(c=>c.id==="hotel").high);
  const trip={date_mode:"exact",start_date:schedule.departHome.day,end_date:schedule.arriveHome.day};
  const stages=draft.stops.map((s,position)=>({id:String(position),name:s.name,position,arrival_date:s.arrival,departure_date:s.departure}));
  const saved={itinerary_draft:{flight_gateway:{...gateway,calendar}}};
  assert.deepEqual(M.plannedDayRange(trip,stages,saved),{start:"2027-04-10",end:"2027-04-20",source:"trip"});
  for(const [day,title] of [["2027-04-10","Trajet aller"],["2027-04-20","Trajet retour"]]){
   const programme=M.dailyProgramme(trip,stages,saved,[],day);
   assert.equal(programme.type,"travel");
   assert.equal(programme.stages.length,0);
   assert(programme.ideas.some(x=>x.title===title));
   assert(programme.ideas.every(x=>x.kind==="logistics"));
  }
 }
 const rome=M.exactCity({name:"Rome"});
 const daytime={...schedule,departHome:{day:"2027-04-10",time:"10:00"},arriveThere:{day:"2027-04-10",time:"12:00"},
  departThere:{day:"2027-04-20",time:"13:00"},arriveHome:{day:"2027-04-20",time:"15:00"}};
 const daysOnly=Object.fromEntries(Object.entries(daytime).map(([field,{day}])=>[field,{day}]));
 const europe={origin,arrival:rome,departure:rome};
 const local=M.flightStayWindow(period,daytime,europe);
 assert.equal(local.nights,10);
 assert.equal(local.outbound.durationMinutes,120);
 assert.equal(local.inbound.overnight,false);
 assert.equal(M.flightStayWindow(period,daysOnly,europe).inbound.durationMinutes,null);
 assert.throws(()=>M.flightStayWindow(period,{...daytime,arriveThere:{day:"2027-04-10",time:"09:00"}},europe),/ordre des départs/);
 assert.throws(()=>M.flightStayWindow(period,{...daysOnly,arriveHome:{day:"2027-04-24"}},europe),/période du voyage/);
 assert.equal(M.flightStayWindow(period,{...daysOnly,departThere:{day:"2027-04-10"}},europe).nights,0);
 const losAngeles=M.exactCity({name:"Los Angeles"});
 const crossing=M.flightStayWindow(period,{
  departHome:{day:"2027-04-10",time:"00:30"},arriveThere:{day:"2027-04-09",time:"18:00"},
  departThere:{day:"2027-04-19",time:"11:00"},arriveHome:{day:"2027-04-20",time:"15:00"}
 },{origin:tokyo,arrival:losAngeles,departure:losAngeles});
 assert.equal(crossing.start,"2027-04-09");
 assert.equal(crossing.outbound.durationMinutes,570);
 assert.equal(crossing.inbound.overnight,false);
 console.log("PASS: lodging nights exclude overnight flights, preserve both fares, use local dates and handle both gateway routes and the date line.");

 const trip={date_mode:"exact",start_date:"2027-04-10",end_date:"2027-04-20",timezone:"America/Los_Angeles"};
 const crossingProfile={itinerary_draft:{flight_gateway:{calendar:crossing}}};
 const stage={id:"la",name:"Los Angeles",timezone:"America/Los_Angeles",arrival_date:crossing.start,departure_date:crossing.end};
 const hotel={id:"local-stay",kind:"hotel",title:"Hôtel à l’arrivée locale",destination_id:stage.id,day:crossing.start,end_day:crossing.end};
 const outside={...hotel,id:"outside-stay",title:"Hôtel hors période",day:"2027-04-08",end_day:"2027-04-09"};
 assert.equal(M.reservationDateStatus(trip,hotel.day,hotel.end_day),"outside");
 assert.equal(M.reservationDateStatus(trip,hotel.day,hotel.end_day,crossingProfile),"inside");
 assert.deepEqual(M.filterReservations(trip,[hotel,outside],[stage],{status:"outside"},crossingProfile),[outside]);
 assert.equal(M.tripHomeSummary(trip,[stage],[outside,hotel],Date.parse("2027-04-01T12:00:00Z"),crossingProfile).nextHotel.id,hotel.id);
 const issues=M.auditTrip(trip,[stage],[outside,hotel],[],crossingProfile).issues;
 assert.equal(issues.some(issue=>issue.code==="stage-outside"),false);
 assert.equal(issues.find(issue=>issue.code==="booking-outside").detail,outside.title);
 const forecast={itinerary_draft:{flight_gateway:{calendar:{...crossing,estimated:true}}}};
 assert.equal(M.reservationDateStatus(trip,hotel.day,hotel.end_day,forecast),"outside");
 const invalidCalendar=structuredClone(crossingProfile);
 invalidCalendar.itinerary_draft.flight_gateway.calendar.outbound.arrival.day="2027-04-08";
 assert.equal(M.reservationDateStatus(trip,hotel.day,hotel.end_day,invalidCalendar),"outside");

 const eastbound=M.flightStayWindow(period,{
  departHome:{day:"2027-04-10",time:"12:00"},arriveThere:{day:"2027-04-11",time:"15:00"},
  departThere:{day:"2027-04-21",time:"01:30"},arriveHome:{day:"2027-04-20",time:"18:00"}
 },{origin:losAngeles,arrival:tokyo,departure:tokyo});
 const returnProfile={itinerary_draft:{flight_gateway:{calendar:eastbound}}};
 assert.equal(M.reservationDateStatus(trip,eastbound.start,eastbound.end,returnProfile),"inside");
 assert.equal(M.reservationDateStatus(trip,eastbound.start,"2027-04-22",returnProfile),"outside");
 console.log("PASS: confirmed local dates extend trip coverage across the date line without suppressing genuine reservation conflicts.");
}

const dpTrip={date_mode:"exact",start_date:"2027-04-10",end_date:"2027-04-18"},dpStages=[{id:"a",name:"Tokyo",position:0,arrival_date:"2027-04-10",departure_date:"2027-04-14"},{id:"b",name:"Kyoto",position:1,arrival_date:"2027-04-14",departure_date:"2027-04-18"}],dpProfile={pace:"balanced",interests:["culture","food","nature"]};assert.equal(M.dailyProgramme(dpTrip,dpStages,dpProfile,[],"2027-04-10").type,"arrival");assert.equal(M.dailyProgramme(dpTrip,dpStages,dpProfile,[],"2027-04-14").type,"transfer");assert.equal(M.dailyProgramme(dpTrip,dpStages,dpProfile,[],"2027-04-18").type,"departure");assert.equal(M.dailyProgramme(dpTrip,dpStages,dpProfile,[],"2027-04-11").ideas.length,2);assert.equal(M.dailyProgramme(dpTrip,dpStages,{...dpProfile,pace:"relaxed"},[],"2027-04-11").ideas.filter(x=>x.title!=="Temps libre").length,1);const dpBooked=M.dailyProgramme(dpTrip,dpStages,dpProfile,[{kind:"activity",title:"Excursion",day:"2027-04-11"}],"2027-04-11");assert.equal(dpBooked.bookingCount,1);assert(dpBooked.ideas.every(x=>x.kind!=="idea"));const dpHotel=M.dailyProgramme(dpTrip,dpStages,dpProfile,[{kind:"hotel",day:"2027-04-10",end_day:"2027-04-14"}],"2027-04-11");assert.equal(dpHotel.ideas.length,2);const dpEvent=M.dailyProgramme(dpTrip,dpStages,{...dpProfile,selected_event:{title:"Concert",date:"2027-04-15",city:"Kyoto"}},[],"2027-04-15");assert.equal(dpEvent.ideas[0].kind,"wish");assert.equal(dpEvent.ideas.length,1);const dpLoop={...dpProfile,itinerary_draft:{flight_gateway:{returnTransfer:{from:"Kyoto",to:"Tokyo"}}}};assert(M.dailyProgramme(dpTrip,dpStages,dpLoop,[],"2027-04-17").ideas.every(x=>x.kind!=="idea"));assert.equal(M.dailyProgramme(dpTrip,dpStages,dpProfile,[],"2027-04-19"),null);assert.equal(M.plannedDayRange({date_mode:"month",window_start:"2027-04-01",window_end:"2027-05-31"},[]),null);assert.equal(M.dailyProgramme(dpTrip,dpStages,dpProfile,[],"2027-04-11").confirmed,false);console.log("PASS: day structure, transfers, booking priority, event wish and return buffer");

{
 const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
 const {stripTypeScriptTypes}=require("node:module");
 const edge=fs.readFileSync(path.join(__dirname,"../../supabase/functions/evasion-travel-advice/index.ts"),"utf8");
 const context={Deno:{serve(){}}};
 vm.runInNewContext(stripTypeScriptTypes(edge),context);
 const sections=html=>[{slug:"warnings-and-insurance",body:[{content_type:"text/html",content:html}]}];
 const warning="FCDO advises against all travel to parts of this country due to flooding in the affected provinces.";
 assert.equal(context.extractAdvisoryReason(sections("<p><strong>"+warning+"</strong></p>")),warning);
 assert.equal(context.extractAdvisoryReason(sections("<p>FCDO advises against travel to the area.</p><p>This advice is due to flooding.</p>")),"This advice is due to flooding.");
 assert.equal(context.extractAdvisoryReason(sections("<p>FCDO advises against travel to the area.</p><p>The train service is delayed due to works.</p>")),null);
 const now=Date.now(),date=new Date(now).toISOString();
 const raw={status:"ok",country:"FR",source:"UK FCDO",sourceUrl:"https://www.gov.uk/foreign-travel-advice/france",
  updatedAt:date,observedAt:date,alerts:["avoid_all_travel_to_parts"],reason:warning};
 assert.equal(M.assessTravelAdvice(raw,"FR",now).reason,warning);
 assert.equal(M.assessTravelAdvice({...raw,alerts:[]},"FR",now).reason,undefined);
 assert.equal(M.assessTravelAdvice(raw,"DE",now).reason,undefined);
 console.log("PASS: bounded reasons come from official warning text and retain the country scope");
}

const safetyNow=Date.parse("2026-12-06T12:00:00Z"),safetyRaw={status:"ok",country:"TH",source:"UK FCDO",sourceUrl:"https://www.gov.uk/foreign-travel-advice/thailand",updatedAt:"2026-11-30T12:00:00Z",observedAt:"2026-12-06T11:55:00Z",alerts:["avoid_all_but_essential_travel_to_parts"]};assert.equal(M.advisoryCountry({country:"Thaïlande"}),"TH");assert.equal(M.assessTravelAdvice(safetyRaw,"TH",safetyNow).level,"regional");assert.equal(M.assessTravelAdvice({...safetyRaw,alerts:["avoid_all_travel_to_whole_country"]},"TH",safetyNow).level,"avoid-country");assert.equal(M.assessTravelAdvice({...safetyRaw,alerts:[]},"TH",safetyNow).level,"no-formal-alert");assert.equal(M.assessTravelAdvice({...safetyRaw,alerts:["new-token"]},"TH",safetyNow).level,"unknown");assert.equal(M.assessTravelAdvice(safetyRaw,"JP",safetyNow).level,"unknown");assert.equal(M.assessTravelAdvice(safetyRaw,"TH",safetyNow+7200000).level,"unknown");assert.equal(M.assessTravelAdvice(null,"TH",safetyNow).requiresReview,true);console.log("PASS: safety country scope, freshness, explicit unknown and regional caution");

const pdNow=Date.parse("2026-12-06T12:00:00Z"),pdLocation={latitude:35,longitude:139},pdBase={status:"ok",source:"Wikipedia",language:"fr",...pdLocation,radiusMeters:10000,observedAt:"2026-12-06T11:55:00Z"},pd=(id,title,description,latitude=35.01)=>({id:String(id),title,description,latitude,longitude:139,sourceUrl:"https://fr.wikipedia.org/?curid="+id});const pdPlaces=M.normalizeDiscoveredPlaces({...pdBase,places:[pd(1,"Musée A","musée historique"),pd(2,"École A","école de Tokyo"),pd(3,"Lac A","lac naturel"),pd(4,"Musée lointain","musée historique",40),pd(5,"Ancien musée","ancien musée démoli"),pd(6,"Musée A","musée historique")]},pdLocation,{interests:["nature"]},pdNow);assert.deepEqual(pdPlaces.map(x=>x.title),["Lac A","Musée A"]);assert.equal(pdPlaces[0].confirmed,false);assert.equal(M.normalizeDiscoveredPlaces({...pdBase,places:[pd(1,"Musée A","musée historique")]},{latitude:0,longitude:0},{},pdNow).length,0);assert.equal(M.dayPlaceCandidates(M.dailyProgramme(dpTrip,dpStages,dpProfile,[],"2027-04-11"),pdPlaces,[{title:"Lac A"}],dpProfile).length,1);assert.equal(M.dayPlaceCandidates(M.dailyProgramme(dpTrip,dpStages,dpProfile,[],"2027-04-14"),pdPlaces,[],dpProfile).length,0);assert.equal(M.dayPlaceCandidates(dpBooked,pdPlaces,[],dpProfile).length,0);console.log("PASS: source-bound nearby places, conservative tourism classification, booking dedup and day constraints");

const xpNow=Date.parse("2026-12-06T12:00:00Z"),xpCenter={latitude:35,longitude:139},xpRaw={status:"ok",source:"OpenStreetMap",kind:"food",...xpCenter,radiusMeters:3000,observedAt:"2026-12-06T11:55:00Z",places:[{id:"node/1",title:"Restaurant exemple",tag:"restaurant",kind:"food",latitude:35.001,longitude:139,sourceUrl:"https://www.openstreetmap.org/node/1"},{id:"node/2",title:"Café exemple",tag:"cafe",kind:"food",latitude:35.002,longitude:139,sourceUrl:"https://www.openstreetmap.org/node/2"},{id:"node/3",title:"Lieu incorrect",tag:"airport",kind:"food",latitude:35.001,longitude:139,sourceUrl:"https://www.openstreetmap.org/node/3"},{id:"node/4",title:"Trop loin",tag:"restaurant",kind:"food",latitude:36,longitude:139,sourceUrl:"https://www.openstreetmap.org/node/4"}]};const xp=M.normalizeExperiences(xpRaw,xpCenter,"food",{interests:["food"]},xpNow);assert.equal(xp.length,2);assert.equal(xp[0].matched[0],"food");assert.equal(xp[0].confirmed,false);assert.equal(M.normalizeExperiences(xpRaw,xpCenter,"culture",{},xpNow).length,0);assert.equal(M.mergePlaceCandidates(xp,xp).length,2);const xpGroups=M.nearbyGroups([...xp,{id:"far",title:"Far",latitude:35.03,longitude:139}]);assert.equal(xpGroups.length,2);assert.equal(xpGroups[0].places.length,2);assert(xpGroups[0].spanKm<1.5);console.log("PASS: OSM category allowlist, geographic bound, attribution, dedup and proximity groups");

const xpWiki={...xp[0],id:"fr:123",source:"Wikipedia",sourceUrl:"https://fr.wikipedia.org/?curid=123",description:"Restaurant historique",matched:["food"],distanceKm:0.1};
const xpMerged=M.mergePlaceCandidates(xp,[xpWiki]);assert.equal(xpMerged.length,2);assert.equal(xpMerged[0].assessment.sourceCount,2);assert.equal(xpMerged[0].assessment.quality,"unverified");assert.equal(xpMerged[0].assessment.availability,"unknown");assert.equal(xpMerged[0].evidence.length,2);assert.equal(xpMerged[0].description,"Restaurant historique");assert.equal(M.experienceAssessment({...xp[0],evidence:[{source:"Wikipedia",sourceUrl:"https://evil.example/"}]}).sourceCount,0);
const xpNear={...xp[1],distanceKm:0.01,matched:[]};assert.equal(M.rankExperienceCandidates([xpNear,xpMerged[0]])[0].id,xpMerged[0].id);assert.equal(M.mergePlaceCandidates(xp,[{...xpWiki,latitude:35.02}]).length,3);assert.equal(M.dayPlaceCandidates(dpBooked,xpMerged,[],dpProfile).length,0);console.log("PASS: evidence retention, preference-first ranking, proximity identity, explicit unknown quality and booking constraints");

const xpDetails=M.normalizeExperiences({...xpRaw,places:[{...xpRaw.places[0],details:{opening_hours:"Mo-Sa 09:00-17:00",fee:"no",reservation:"recommended",outdoor_seating:"yes",wheelchair:"limited",heritage:"2",takeaway:"only",junk:"ignore"}}]},xpCenter,"food",{},xpNow)[0];
assert.equal(xpDetails.osmDetails.fee,"no");assert.equal(xpDetails.osmDetails.junk,undefined);assert(M.experiencePractical(xpDetails).some(x=>x.includes("gratuit indiqué")));assert(M.experiencePractical(xpDetails).some(x=>x.includes("Mo-Sa")));assert.equal(M.experienceAssessment(xpDetails).hours,"unknown");assert.equal(M.experienceAssessment(xpDetails).availability,"unknown");assert.deepEqual(M.osmExperienceDetails({fee:"free",opening_hours:"<script>",reservation:"guaranteed",heritage:"99"}),{});assert.equal(M.mergePlaceCandidates([xpWiki],[xpDetails])[0].osmDetails.fee,"no");assert.deepEqual(M.experiencePractical({}),[]);
const xpView=M.normalizeExperiences({...xpRaw,kind:"culture",places:[{...xpRaw.places[0],kind:"culture",tag:"viewpoint"}]},xpCenter,"culture",{},xpNow);assert.equal(xpView[0].description,"Point de vue");console.log("PASS: optional practical OSM evidence, strict enums, source merging and no live availability");

const exLocation={name:"Kyoto",region:"Kyoto",country:"Japon",latitude:35,longitude:135};const ex=M.excursionResearch(exLocation,"private");assert.equal(ex.status,"external-search");assert.equal(ex.offers.length,0);assert(ex.query.includes("Kyoto, Japon"));assert(ex.query.includes("private guided tour"));assert.equal(new URL(ex.providers[0].url).searchParams.get("q"),ex.query);assert.equal(new URL(ex.providers[1].url).searchParams.get("text"),ex.query);assert.equal(M.excursionResearch({...exLocation,country:""},"private"),null);assert.equal(M.excursionResearch({...exLocation,latitude:NaN},"private"),null);assert.equal(M.excursionResearch(exLocation,"invalid"),null);assert.equal(M.excursionThemeOrder({interests:["food"]})[0],"food");assert.equal(M.excursionThemeOrder({comfort:"premium"})[0],"premium");assert(!JSON.stringify(M.excursionResearch({...exLocation,notes:"PRIVATE SECRET",email:"private@example.invalid"},"food")).includes("PRIVATE SECRET"));assert.equal(M.mergePlaceCandidates([xpWiki],[xpDetails])[0].osmDetails.fee,"no");console.log("PASS: optional external excursion research, preference ordering, public-only query and practical merge repair");

const xc={day:"2027-01-21",travelers:2,destinationId:"stage-a"},xo={title:"Visite privée",provider:"Prestataire A",url:"https://example.com/tour",day:xc.day,travelers:"2",amount:"120",currency:"EUR",priceBasis:"party-total",fees:"included",rating:"4.8",reviews:"120",duration:"180",availability:"reported-available"};
const xn=M.normalizeExcursionComparison(xo,xc);assert.equal(xn.comparable,true);assert.equal(xn.verified,false);assert.equal(M.normalizeExcursionComparison({...xo,amount:""},xc).amount,null);assert.equal(M.normalizeExcursionComparison({...xo,fees:"unknown"},xc).comparable,false);assert.equal(M.normalizeExcursionComparison({...xo,travelers:1},xc).comparable,false);assert.equal(M.normalizeExcursionComparison({...xo,day:"2027-01-22"},xc).comparable,false);assert.equal(M.normalizeExcursionComparison({...xo,priceBasis:"per-person"},xc).comparable,false);assert.throws(()=>M.normalizeExcursionComparison({...xo,rating:6},xc));assert.throws(()=>M.normalizeExcursionComparison({...xo,url:"javascript:alert(1)"},xc));
const xcomp=M.compareExcursions([xn,{...xo,title:"Visite B",amount:110},{...xo,title:"Visite C",amount:10,currency:"THB"},{...xo,title:"Visite D",amount:5,availability:"reported-unavailable"}],xc);assert.deepEqual(xcomp.priceGroups,[{currency:"EUR",lowest:110,count:2}]);assert.equal(xcomp.qualityWinner,null);assert.equal(xcomp.verified,false);assert.equal(M.compareExcursions([xn],xc).priceGroups.length,0);assert.equal(M.compareExcursions([{...xo,amount:"",currency:""}],xc).rows[0].amount,null);console.log("PASS: manual excursion comparison, scope, comparable total prices, currency separation and no fabricated quality");

const xd=M.excursionReservationDraft(xn,xc);assert.equal(xd.kind,"excursion-draft");assert.equal(xd.confirmed,false);assert.equal(xd.verified,false);assert.equal(xd.day,xc.day);assert.equal(xd.destinationId,xc.destinationId);assert.equal(xd.sourceUrl,xo.url);assert(xd.notes.includes("120 EUR"));assert.equal(xd.amount,undefined);assert.equal(M.excursionReservationDraft({...xo,day:"2027-01-22"},xc),null);assert.equal(M.excursionReservationDraft({...xo,travelers:1},xc),null);assert.equal(M.excursionReservationDraft({...xo,availability:"reported-unavailable"},xc),null);assert.equal(M.excursionReservationDraft({...xo,amount:"",url:""},xc).sourceUrl,"");assert.throws(()=>M.normalizeExcursionComparison({...xo,destinationId:"stage-b"},xc));console.log("PASS: explicit excursion draft, scope, no confirmed booking and no automatic budget amount");

const dsProg=M.dailyProgramme(dpTrip,dpStages,dpProfile,[],"2027-04-11"),dsPlaces=[xp[0],xp[1]],dsSettings={start:"09:00",end:"13:00",bufferMinutes:20,restMinutes:30,durations:[60,60]};const dsPlan=M.optimizeDaySector(dsProg,dsPlaces,dsSettings);assert.equal(dsPlan.status,"fits");assert.equal(dsPlan.totalMinutes,210);assert.equal(dsPlan.remainingMinutes,30);assert.equal(dsPlan.stops[0].start,"09:20");assert.equal(dsPlan.verified,false);assert.equal(M.optimizeDaySector(dsProg,dsPlaces,{...dsSettings,end:"10:00"}).status,"overloaded");assert(M.optimizeDaySector(dsProg,dsPlaces,{...dsSettings,end:"10:00"}).stops.every(x=>x.start===null));assert.equal(M.optimizeDaySector(dpBooked,dsPlaces,dsSettings).status,"blocked");assert.equal(M.optimizeDaySector(dsProg,[xp[0],xp[0]],dsSettings).status,"invalid-places");assert.equal(M.optimizeDaySector(dsProg,[xp[0],{...xp[1],latitude:36}],dsSettings).status,"outside-sector");assert.equal(M.optimizeDaySector(dsProg,dsPlaces,{...dsSettings,bufferMinutes:0}).status,"invalid-settings");assert.equal(M.optimizeDaySector(dsProg,dsPlaces,{...dsSettings,start:"17:00"}).status,"invalid-settings");console.log("PASS: day-sector optimization, explicit time assumptions, overload, reserve and booking priority");

assert.equal(M.optimizeDaySector(dpHotel,dsPlaces,dsSettings).status,"fits");assert.equal(M.optimizeDaySector(dsProg,[xp[0]],{...dsSettings,durations:[60]}).totalMinutes,130);assert.equal(M.optimizeDaySector(dsProg,[],{...dsSettings,durations:[]}).status,"invalid-places");console.log("PASS: hotel-only days remain eligible and visit selection is supported");

const adIndoor={...xp[0],distanceKm:0.4,osmDetails:{fee:"no"}},adOutdoor={...xp[1],experienceType:"park",tags:["nature"],distanceKm:0.2,osmDetails:{fee:"no"}},adUnknown={...xp[1],distanceKm:2,osmDetails:{}};const adRain=M.adaptiveDayIdeas(dsProg,[adIndoor,adOutdoor],[],dpProfile,{weather:"rain"});assert.deepEqual(adRain.places.map(x=>x.id),[adIndoor.id]);assert.equal(adRain.verified,false);assert.equal(M.adaptiveDayIdeas(dsProg,[adUnknown],[],dpProfile,{energy:"low"}).status,"no-match");assert.equal(M.adaptiveDayIdeas(dsProg,[adUnknown],[],dpProfile,{budget:"limited"}).status,"no-match");assert.equal(M.adaptiveDayIdeas(dsProg,[adIndoor],[],dpProfile,{budget:"limited"}).status,"ok");assert.equal(M.adaptiveDayIdeas(dsProg,[adIndoor],[],dpProfile,{excluded:[adIndoor.id]}).status,"no-match");assert.equal(M.adaptiveDayIdeas(dpBooked,[adIndoor],[],dpProfile,{weather:"rain"}).status,"blocked");assert.equal(M.adaptiveDayIdeas(dsProg,[adIndoor],[{title:adIndoor.title}],dpProfile,{}).status,"no-match");assert.equal(M.adaptiveDayIdeas(dsProg,[adIndoor],[],dpProfile,{weather:"invented"}).status,"invalid-settings");console.log("PASS: user-reported weather, fatigue, declared free access, exclusions, source and booking guards");

const auditHotels=[{id:"ha",kind:"hotel",title:"Hôtel A",day:"2027-04-10",end_day:"2027-04-14",destination_id:"a",confidence:"confirmed"},{id:"hb",kind:"hotel",title:"Hôtel B",day:"2027-04-14",end_day:"2027-04-18",destination_id:"b",confidence:"confirmed"}],auditTransport={id:"tr",title:"Train",kind:"transport",day:"2027-04-14",destination_id:"b",local_time:"10:00",confidence:"confirmed"},auditExpenses=[...auditHotels,auditTransport].map(e=>({event_id:e.id,amount:100,paid_amount:100,currency:"JPY"}));const audit=M.auditTrip(dpTrip,dpStages,[...auditHotels,auditTransport],auditExpenses,dpProfile);assert.equal(audit.status,"ok");assert.equal(audit.checks.nights.total,8);assert.equal(audit.checks.nights.noHotel,0);assert.equal(audit.checks.nights.multipleHotels,0);assert.equal(audit.issues.length,0);const auditGap=M.auditTrip(dpTrip,[{...dpStages[0],arrival_date:"2027-04-11"},dpStages[1]],auditHotels.slice(0,1),[],dpProfile);assert.equal(auditGap.checks.nights.unassigned,1);assert.equal(auditGap.checks.nights.noHotel,4);assert(auditGap.issues.some(x=>x.code==="transfer-missing"));assert(auditGap.issues.some(x=>x.code==="budget-link"));const auditOverlap=M.auditTrip(dpTrip,[{...dpStages[0],departure_date:"2027-04-15"},dpStages[1]],[...auditHotels,auditTransport,{...auditTransport,id:"tr2",title:"Autre train"},{...auditHotels[0],id:"out",day:"2027-04-09"}],[{amount:null,paid_amount:null,currency:"JPY"}],dpProfile);assert(auditOverlap.issues.some(x=>x.code==="stage-overlap"&&x.severity==="conflict"));assert(auditOverlap.issues.some(x=>x.code==="same-start"));assert(auditOverlap.issues.some(x=>x.code==="booking-outside"));assert(auditOverlap.issues.some(x=>x.code==="budget-missing"));assert.equal(M.auditTrip(dpTrip,null,[],[]).status,"unavailable");assert.equal(audit.verified,false);console.log("PASS: whole-trip audit, exclusive checkout, exact period, transfers, recorded time conflicts and budget gaps");

const resolveBase=JSON.stringify([dpTrip,dpStages,auditHotels,auditExpenses]);const resolve=M.tripResolutionOptions(dpTrip,dpStages,auditHotels.slice(0,1),[],dpProfile);const resolveHotel=resolve.options.find(x=>x.code==="hotel-gap").drafts[0];assert.equal(resolveHotel.day,"2027-04-14");assert.equal(resolveHotel.endDay,"2027-04-18");assert.equal(resolveHotel.destinationId,"b");assert.equal(resolveHotel.preview.before,4);assert.equal(resolveHotel.preview.after,0);assert.equal(resolveHotel.preview.amount,null);assert.equal(resolveHotel.preview.confirmed,false);const resolveTransport=resolve.options.find(x=>x.code==="transfer-missing").drafts[0];assert.equal(resolveTransport.category,"transport");assert.equal(resolveTransport.preview.after,0);assert.equal(M.tripResolutionOptions(dpTrip,dpStages,[...auditHotels,auditTransport],auditExpenses,dpProfile).options.length,0);assert.equal(M.tripResolutionOptions(dpTrip,[],[],[],dpProfile).options.find(x=>x.code==="hotel-gap").drafts.length,0);assert.equal(JSON.stringify([dpTrip,dpStages,auditHotels,auditExpenses]),resolveBase);console.log("PASS: resolution drafts, simulated impact, exact hotel nights, transfer, no mutation and unknown cost");

const scBefore=JSON.stringify([dpTrip,dpStages,auditHotels,auditExpenses]);const scBase={allocations:[{id:"a",nights:4},{id:"b",nights:4}]};const scRef=M.compareTripScenario(dpTrip,dpStages,[...auditHotels,auditTransport],auditExpenses,dpProfile,scBase);assert.equal(scRef.status,"ok");assert.equal(scRef.affected.length,0);assert.equal(scRef.estimate.amount,null);const scAlt=M.compareTripScenario({...dpTrip,currency:"JPY"},dpStages,[...auditHotels,auditTransport],auditExpenses,dpProfile,{allocations:[{id:"a",nights:0},{id:"b",nights:8}],amount:400,travelMinutes:90,comfort:"premium"});assert.equal(scAlt.stageCount,1);assert.equal(scAlt.transfers,0);assert.equal(scAlt.confirmedAffected,2);assert.equal(scAlt.estimate.amount,400);assert.equal(scAlt.recordedAtRisk.totals[0].total,20000);assert.equal(M.compareTripScenario(dpTrip,dpStages,[],[],dpProfile,{allocations:[{id:"a",nights:3},{id:"b",nights:4}]}).status,"invalid-allocation");assert.equal(M.compareTripScenario(dpTrip,dpStages,[],[],dpProfile,{...scBase,travelMinutes:-1}).status,"invalid-estimate");assert.equal(M.scenarioContext(dpTrip,[{...dpStages[0],departure_date:"2027-04-15"},dpStages[1]]),null);assert.equal(JSON.stringify([dpTrip,dpStages,auditHotels,auditExpenses]),scBefore);console.log("PASS: scenarios retain window, explicit estimates, booking impact, recorded sums and no mutation");

const recData=JSON.stringify([dpTrip,dpStages,auditHotels,auditExpenses]);const rec=M.recommendTripScenarios(dpTrip,dpStages,[...auditHotels,auditTransport],auditExpenses,dpProfile,"balanced");assert.equal(rec.status,"ok");assert.equal(rec.recommended,"keep-reference");assert(rec.alternatives.length<=3);assert(rec.alternatives.every(a=>a.allocations[0].nights>0&&a.allocations.at(-1).nights>0&&a.scenario.nights===8&&a.scenario.estimate.amount===null));assert.equal(M.recommendTripScenarios(dpTrip,dpStages,[],[],{...dpProfile,selected_event:{date:"2027-04-12",city:"Unknown"}},"balanced").alternatives.length,0);assert.equal(M.recommendTripScenarios(dpTrip,dpStages,[],[],dpProfile,"price").recommended,"keep-reference");assert.equal(M.recommendTripScenarios(dpTrip,dpStages,[],[],dpProfile,"invalid").status,"invalid-priority");assert.equal(JSON.stringify([dpTrip,dpStages,auditHotels,auditExpenses]),recData);const rec3Stages=[{id:"a",name:"Tokyo",arrival_date:"2027-04-10",departure_date:"2027-04-13"},{id:"b",name:"Osaka",arrival_date:"2027-04-13",departure_date:"2027-04-14"},{id:"c",name:"Kyoto",arrival_date:"2027-04-14",departure_date:"2027-04-18"}];const rec3=M.recommendTripScenarios(dpTrip,rec3Stages,[],[],{...dpProfile,pace:"relaxed"},"relaxed");assert.equal(rec3.recommended,"alternative");assert(rec3.alternatives.some(a=>a.scenario.stageCount===2));console.log("PASS: bounded scenario recommendations, protected endpoints, event constraint, no invented prices and booking priority");

{
const evNow=Date.parse("2026-12-06T12:00:00Z"),evStage={...dpStages[0],timezone:"Asia/Tokyo",currency:"JPY"},evLoc={name:"Tokyo",timezone:"Asia/Tokyo",currency:"JPY",country:"Japon",countryCode:"JP",latitude:35,longitude:139,source:"GeoNames via Open-Meteo",observedAt:"2026-12-06T11:55:00Z"};assert(M.scenarioLocation(evStage,evLoc,evNow));assert.equal(M.scenarioLocation(evStage,{...evLoc,name:"Kyoto"},evNow),null);assert.equal(M.scenarioLocation(evStage,evLoc,evNow+86400000),null);const evScenario={status:"ok",stages:[evStage,{...dpStages[1],timezone:"Asia/Tokyo",currency:"JPY"}]},evAdvice={...safetyRaw,country:"JP",sourceUrl:"https://www.gov.uk/foreign-travel-advice/japan",alerts:["avoid_all_travel_to_whole_country"]};const ev=M.scenarioEvidence(evScenario,{a:{location:evLoc,advice:evAdvice}},[],evNow);assert.equal(ev.severe,true);assert.equal(ev.review,true);assert.equal(ev.roadMinutes,null);assert.equal(ev.priceStatus,"not-configured");assert.equal(ev.stages[1].advice.level,"unknown");assert.equal(M.scenarioEvidence(evScenario,{a:{location:{...evLoc,name:"Wrong"},advice:evAdvice}},[],evNow).severe,false);assert.equal(M.scenarioEvidence(evScenario,{a:{location:evLoc,advice:evAdvice}},[],evNow+7200000).severe,false);console.log("PASS: scenario evidence scope, current official advice, unknown route and commercial data");

}

{
const cb=M.scenarioCostBreakdown({"stay":100.5,"meals":0},"EUR");assert.equal(cb.subtotal,100.5);assert.equal(cb.total,null);assert.equal(cb.missing.length,4);const complete=M.scenarioCostBreakdown(Object.fromEntries(M.costSlots.map(([id])=>[id,10])),"EUR");assert.equal(complete.total,60);assert.equal(complete.verified,false);assert.equal(M.scenarioCostBreakdown({stay:-1},"EUR").status,"invalid");assert.equal(M.scenarioCostBreakdown({stay:"10"},"EUR").status,"invalid");assert.equal(M.scenarioCostBreakdown({extra:10},"EUR").status,"invalid");const evidence=M.scenarioEvidence({status:"ok",stages:dpStages});assert.deepEqual(evidence.coverage,{locations:0,climate:0,advice:0,roads:0,stageCount:2,legCount:1});console.log("PASS: incomplete cost breakdown, explicit zero, full sum, source coverage");
}

{
const trip={...dpTrip,id:"trip-a",currency:"JPY"},profile={...dpProfile,adults:2,children:0,budget_currency:"JPY"},scenario=M.compareTripScenario(trip,dpStages,[],[],profile,{allocations:[{id:"a",nights:3},{id:"b",nights:5}],amount:100,travelMinutes:60,comfort:"premium"});const snap=M.makeScenarioSnapshot(trip,dpStages,[],[],profile,[scenario]);assert(snap);assert.equal(snap.rows[0].amount,100);assert.equal(snap.rows[0].affected,undefined);const restored=M.restoreScenarioSnapshot(JSON.parse(JSON.stringify(snap)),trip,dpStages,[...auditHotels,auditTransport],auditExpenses,profile);assert.equal(restored.status,"ok");assert(restored.scenarios[0].confirmedAffected>0);assert.equal(M.restoreScenarioSnapshot(snap,{...trip,id:"trip-b"},dpStages,[],[],profile).status,"stale");assert.equal(M.restoreScenarioSnapshot(snap,trip,dpStages,[],[],{...profile,adults:3}).status,"stale");assert.equal(M.restoreScenarioSnapshot({...snap,rows:[{allocations:[]}]},trip,dpStages,[],[],profile).status,"invalid");assert.equal(M.restoreScenarioSnapshot({...snap,rows:[{allocations:[null,null]}]},trip,dpStages,[],[],profile).status,"invalid");console.log("PASS: local scenario snapshot scope, revalidation, current bookings and no saved evidence");
}

{
const trip={...dpTrip,id:"visual-trip",currency:"JPY"};const original=M.compareTripScenario(trip,dpStages,[],[],dpProfile,{allocations:[{id:"a",nights:4},{id:"b",nights:4}]});const alternative=M.compareTripScenario(trip,dpStages,[],[],dpProfile,{allocations:[{id:"b",nights:5},{id:"a",nights:3}],amount:100,travelMinutes:60});const visual=M.scenarioVisualComparison(original,[alternative]);assert.equal(visual.status,"ok");assert.equal(visual.nights,8);assert.deepEqual(visual.rows[1].segments.map(x=>[x.id,x.offset,x.nights,x.color]),[["b",0,5,1],["a",5,3,0]]);assert.equal(visual.rows[0].amount,null);assert.equal(visual.rows[1].amount,100);assert.equal(M.scenarioVisualComparison(original,[{...alternative,nights:9}]).status,"invalid");const reduced=M.compareTripScenario(trip,dpStages,[],[],dpProfile,{allocations:[{id:"a",nights:0},{id:"b",nights:8}]});assert.equal(M.scenarioVisualComparison(original,[reduced]).rows[1].transferDelta,-1);assert.equal(M.scenarioVisualComparison(original,[{...alternative,stages:[{...alternative.stages[0],arrival_date:"2027-04-11"},alternative.stages[1]]}]).status,"invalid");console.log("PASS: common scenario timeline, stable destination colors, reduced stages and no fabricated baseline estimate");
}

{
const now=Date.parse("2027-04-10T12:00:00Z"),stage={...dpStages[0],timezone:"Asia/Tokyo",currency:"JPY"},loc={name:"Tokyo",timezone:"Asia/Tokyo",currency:"JPY",country:"Japon",countryCode:"JP",region:"Tokyo",latitude:35,longitude:139,source:"GeoNames via Open-Meteo",observedAt:new Date(now).toISOString()};
const req=M.forecastRequest(stage,loc,now);assert(req);assert.equal(new URL(req.url).host,"api.open-meteo.com");assert.equal(M.forecastRequest({...stage,arrival_date:"2027-05-01",departure_date:"2027-05-05"},loc,now),null);
const raw={latitude:35,longitude:139,timezone:"Asia/Tokyo",daily_units:{temperature_2m_max:"°C",temperature_2m_min:"°C",precipitation_probability_max:"%"},daily:{time:["2027-04-10","2027-04-11","2027-04-12","2027-04-13"],temperature_2m_max:[22,23,24,25],temperature_2m_min:[10,11,12,13],precipitation_probability_max:[20,30,40,50],weather_code:[1,2,3,61]}};
const f=M.normalizeScenarioForecast(raw,stage,loc,new Date(now).toISOString(),now);assert.equal(f.days.length,4);assert.equal(f.complete,true);assert.equal(M.normalizeScenarioForecast({...raw,latitude:0},stage,loc,new Date(now).toISOString(),now),null);assert.equal(M.normalizeScenarioForecast(raw,stage,loc,new Date(now-7200000).toISOString(),now),null);assert.equal(M.destinationPhoto("Bangkok").name,"Wat Yan Nawa");assert.equal(M.destinationPhoto("Unknown"),null);assert.deepEqual(M.scenarioResearchLinks({status:"ok",stages:[stage]},{adults:2,children:0},{}),[]);console.log("PASS: bounded forecast, source freshness and coordinates, curated photo fallback, research requires a resolved place");
}

{
const p={latitude:13.7563,longitude:100.5018},xy=M.explorerProject(p,13),back=M.explorerUnproject(xy.x,xy.y,13);assert(Math.abs(back.latitude-p.latitude)<1e-8);assert(Math.abs(back.longitude-p.longitude)<1e-8);const tiles=M.explorerVisibleTiles(p,13,360,400);assert(tiles.length>0&&tiles.length<=9);assert(tiles.every(t=>t.url.startsWith("https://tile.openstreetmap.org/13/")));assert.equal(M.explorerProject({latitude:90,longitude:0},13),null);assert.equal(M.explorerVisibleTiles(p,13,0,300).length,0);assert.equal(M.explorerCandidates(p,[[{id:"fake",title:"Fake",...p}]]).length,0);console.log("PASS: real Mercator projection, viewport-only tiles and sourced places");
}

{
const now=Date.parse("2026-12-06T12:00:00Z"),raw={base:"EUR",quote:"THB",rate:38.5,date:"2026-12-04"},fresh=M.normalizeReferenceRate(raw,"THB",new Date(now).toISOString(),now);assert.equal(fresh.rate,38.5);assert.equal(fresh.stale,false);assert.equal(M.referenceConversion(10,fresh.rate,"eur"),385);assert.equal(M.referenceConversion(385,fresh.rate,"foreign"),10);assert.equal(M.referenceConversion(-1,fresh.rate,"eur"),null);assert.equal(M.normalizeReferenceRate(raw,"USD",new Date(now).toISOString(),now),null);assert.equal(M.normalizeReferenceRate({...raw,date:"2026-12-07"},"THB",new Date(now).toISOString(),now),null);assert.equal(M.normalizeReferenceRate(raw,"THB",new Date(now-172800000).toISOString(),now).stale,true);console.log("PASS: dated FX rates, reciprocal conversion, stale and mismatched quote safeguards");
}

{
const trip={...dpTrip,timezone:"Asia/Tokyo"},now=Date.parse("2027-04-09T16:00:00Z"),s=M.tripHomeSummary(trip,dpStages,[...auditHotels,auditTransport],now);assert.equal(s.today,"2027-04-10");assert.equal(s.phase,"stay");assert.equal(s.dayNumber,1);assert.equal(M.tripHomeSummary(trip,dpStages,null,now).pending,null);assert.equal(M.tripHomeSummary(trip,dpStages,[],Date.parse("2027-04-08T12:00:00Z")).daysUntil,2);assert.equal(M.homeLocalDay("Invalid/Zone",now),null);assert.equal(M.tripHomeSummary({...trip,timezone:"Invalid/Zone"},dpStages,[],now).phase,"undetermined");assert.equal(M.destinationPhoto("Thaïlande").name,"Baie de Phang Nga · Thaïlande");console.log("PASS: home phase, destination timezone, unavailable bookings and approved country cover");
}

{
const events=[{id:"h",kind:"hotel",title:"Hôtel",day:"2027-04-10",end_day:"2027-04-14",destination_id:"a",confidence:"confirmed"},{id:"t",kind:"transport",title:"Trajet",day:"2027-04-13",end_day:"2027-04-14",local_time:"19:35"}];const view=M.planningDayView(dpStages,events,"2027-04-14");assert.equal(view.entries.length,2);assert.equal(view.departure.length,1);assert.equal(view.overnight.length,0);assert.equal(view.entries.find(x=>x.event.id==="t").time,null);for(const local_time of ["19:35","19:35:00"])assert.equal(M.planningDayView(dpStages,[{...events[1],local_time}],"2027-04-13").entries[0].time,"19:35");assert.equal(M.hotelCardData(dpTrip,dpStages,events[0],[],[]).nights,4);assert.equal(M.hotelCardData(dpTrip,dpStages,events[1],[],[]),null);console.log("PASS: day continuity, checkout distinction, hotel facts without invented hours");
}

{
const now=Date.parse("2027-01-15T00:00:00Z");assert.equal(M.reminderInstant("2027-01-16","19:35","Asia/Bangkok"),Date.parse("2027-01-16T12:35:00Z"));assert.equal(M.reminderInstant("2027-03-28","02:30","Europe/Paris"),null);assert.equal(M.reminderInstant("2027-10-31","02:30","Europe/Paris"),null);const e={id:"e",kind:"transport",day:"2027-01-17",local_time:"19:35",confidence:"confirmed",destination_id:"a"};assert.equal(M.reminderOptions(e,[{id:"a",timezone:"Asia/Bangkok"}],now).length,2);assert.equal(M.reminderOptions({...e,confidence:"pending"},[{id:"a",timezone:"Asia/Bangkok"}],now).length,0);assert.equal(M.reminderOptions({...e,local_time:null},[{id:"a",timezone:"Asia/Bangkok"}],now).length,0);console.log("PASS: confirmed local-time reminders, DST ambiguity and missing-time safeguards");
}

{
const p=M.destinationPhoto("Thaïlande"),c=M.photoCandidates(p);assert.equal(c[0],"photos/thailande.jpg");assert(c.length>=3);assert(c.slice(1).every(u=>/^https:\/\/(upload|thumb)\.wikimedia\.org\/wikipedia\/commons\//.test(u)));assert.equal(M.photoCandidates(null).length,0);assert.equal(M.photoCandidates({local:"../secret.jpg",alternatives:[]}).length,0);assert.equal(M.destinationPhoto("lieu inconnu"),null);console.log("PASS: public photo local-first and exact source alternatives");
}

{assert.equal(M.hotelPhotoReference("Anda Lanta Resort").name,"Anda Lanta Resort");assert.equal(M.hotelPhotoReference("Hyatt Regency Paris"),null);assert.equal(M.hotelPhotoReference("Un hôtel inconnu"),null);assert.equal(M.compactHotelDates("2027-01-23","2027-01-25"),"23–25 janv.");assert.equal(M.dayRail("2027-01-16","2027-02-01","2027-01-19").filter(d=>d.active).length,1);console.log("PASS: known hotel identity only, compact dates and daily rail");}

{const now=Date.parse("2027-01-15T00:00:00Z"),st=[{id:"a",timezone:"Asia/Bangkok"}],ev={id:"12345678-1234-4234-8234-123456789abc",kind:"transport",day:"2027-01-17",local_time:"19:35",confidence:"confirmed",destination_id:"a"};assert.equal(M.reminderSchedule([ev],st,{enabled:true,kinds:["transport"],offsets:[60]},now).length,1);assert.equal(M.reminderSchedule([ev,ev],st,{enabled:true,kinds:["transport"],offsets:[60]},now).length,1);assert.equal(M.reminderSchedule([ev],st,{enabled:false},now).length,0);assert.equal(M.reminderSchedule([ev],st,{enabled:true,kinds:["hotel"]},now).length,0);console.log("PASS: reminder preferences, selected offsets and duplicate prevention");}

{const trip={...dpTrip,timezone:"Asia/Tokyo"},now=Date.parse("2027-04-08T12:00:00Z");const selection=M.homeDiscovery(trip,dpStages,[],dpProfile,now);assert.equal(selection.date,"2027-04-11");assert.equal(selection.stage.id,"a");assert(selection.ideas.length>0&&selection.ideas.length<=3);assert.equal(selection.verified,false);assert.equal(M.homeDiscovery(trip,dpStages,null,dpProfile,now),null);assert.equal(M.homeDiscovery(trip,dpStages,[{kind:"activity",title:"Excursion",day:"2027-04-11",end_day:"2027-04-13"}],dpProfile,now).date,"2027-04-15");assert.equal(M.destinationPhoto("Ko Lanta").local,"photos/koh-lanta.jpg");assert.equal(M.destinationPhoto("Bangkok, Thailande").local,"photos/bangkok.jpg");assert.equal(M.destinationPhoto("Bangkok, Japon"),null);console.log("PASS: home discovery uses unbooked days only, photo identity aliases");}

{const r={date_mode:"exact",start_date:"2027-01-16",end_date:"2027-02-01",timezone:"Asia/Bangkok",currency:"THB",archived:false},now=Date.parse("2027-01-20T12:00:00Z");assert.equal(M.activeCurrencyTrip([r],now),r);assert.equal(M.activeCurrencyTrip([r,r],now),null);assert.equal(M.activeCurrencyTrip([r],Date.parse("2027-01-10T12:00:00Z")),null);assert.equal(M.tripCurrency(r,[{arrival_date:"2027-01-19",departure_date:"2027-01-22",timezone:"Asia/Tokyo",currency:"JPY"}],now),"JPY");assert.equal(M.normalizePairRate({base:"USD",quote:"EUR",date:"2027-01-20",rate:.9},"USD","EUR","2027-01-20T12:00:00Z",now).base,"USD");assert.equal(M.normalizePairRate({base:"THB",quote:"EUR",date:"2027-01-20",rate:.9},"USD","EUR","2027-01-20T12:00:00Z",now),null);console.log("PASS: active-date currency selection, multiple trips, generic currency pair");}

{assert.equal(M.countryChoice("Égypte").countryCode,"EG");assert.equal(M.locationChoices("Egypte")[0].type,"country");assert(M.locationCandidates("Égypte",[{name:"Égypte",country:"France",countryCode:"FR"}]).every(x=>x.countryCode==="EG"));assert.equal(M.exactCity({name:"Alicante",timezone:"Europe/Madrid",currency:"EUR"}).countryCode,"ES");assert.equal(M.exactCity({name:"Alicante",timezone:"Europe/Paris",currency:"EUR"}),null);assert.equal(M.exactCity({name:"Égypte"}),null);assert(M.recommendedCities(M.countryChoice("Maroc"),{interests:["beach"]}).some(x=>x.name==="Essaouira"));assert(M.destinationIdeas("known",["Égypte"],{interests:["culture"]}).every(x=>x.countryCode==="EG"));console.log("PASS: country/city separation, Egypt and Alicante regressions, country itineraries");}

{const trip={destination:"Marrakech",period:{nights:7}},p={adults:2,children:0,budget_currency:"EUR",origin:"Toulouse",comfort:"standard",budget:null},a=M.planningBudget(trip,p);assert(a.assumption&&a.low<a.suggested&&a.suggested<a.high);assert(M.planningBudget(trip,{...p,comfort:"luxury"}).low>a.low);assert(M.planningBudget({...trip,period:{nights:14}},p).suggested>a.suggested);assert.equal(M.planningBudget(trip,{...p,budget:100}).fit,"below");assert.equal(M.planningBudget(trip,{...p,budget_currency:"JPY"}),null);console.log("PASS: indicative budget reacts to comfort, duration, budget fit and refuses unsupported currency");}

{assert.deepEqual(M.destinationBriefRequest("Égypte"),{name:"Égypte",countryCode:"EG",kind:"country"});assert.equal(M.destinationBriefRequest("Alicante").countryCode,"ES");assert.equal(M.destinationBriefRequest("Inconnu"),null);const good={status:"ok",title:"Alicante",intro:"Ville espagnole",source:"https://fr.wikipedia.org/wiki/Alicante",sourceLicense:"CC BY-SA",photo:{name:"Ville.jpg",author:"Auteur",license:"CC BY 4.0",licenseUrl:"https://creativecommons.org/licenses/by/4.0/",file:"https://commons.wikimedia.org/wiki/File:Ville.jpg",data:"data:image/jpeg;base64,/9j/AAAA"}};assert(M.normalizeDestinationBrief(good).photo);assert.equal(M.normalizeDestinationBrief({...good,photo:{...good.photo,data:"data:text/html;base64,AAAA"}}).photo,null);assert.equal(M.normalizeDestinationBrief({...good,source:"https://example.com"}),null);console.log("PASS: verified destination guide request, image provenance and unsafe data rejection");}

{const good=new Uint8Array(20);good.set([37,80,68,70,45]);assert(M.validDocumentBytes(good,"application/pdf"));assert(!M.validDocumentBytes(good,"image/png"));assert(!M.validDocumentBytes(new Uint8Array(10),"application/pdf"));assert(!M.validDocumentBytes(new Uint8Array(5000001),"application/pdf"));console.log("PASS: document signature and size checks");}

{const trip={destination:"Marrakech",period:{nights:7}},p={adults:2,children:0,budget_currency:"EUR",origin:"Toulouse",comfort:"luxury",budget:100};assert.equal(M.planningBudget(trip,p).fit,"below");assert(M.planningBudget(trip,{...p,comfort:"premium"}).low<M.planningBudget(trip,p).low);console.log("PASS: luxury budget compromise remains indicative")}

{const fs=require("node:fs"),vm=require("node:vm");const src=fs.readFileSync(require("node:path").join(__dirname,"../app/src/main/assets/lab/cloud-ui.js"),"utf8").split("\n").find(l=>l.trim().startsWith("function loadPhoto("));let seq=0;const timers=new Map();const load=vm.runInNewContext(src.trim()+";loadPhoto",{M:{photoCandidates:()=>["photos/local.jpg","https://upload.wikimedia.org/a.jpg"]},URL,document:{baseURI:"https://appassets.androidplatform.net/assets/lab/"},setTimeout:f=>{timers.set(++seq,f);return seq},clearTimeout:id=>timers.delete(id)});const img={naturalWidth:800,naturalHeight:500,removeAttribute(k){delete this[k]}};let ok=0,bad=0;load(img,{},()=>ok++,()=>bad++);assert(img.src.endsWith("local.jpg"));[...timers.values()][0]();assert(img.src.endsWith("a.jpg"));img.onload();assert.equal(ok,1);assert.equal(bad,0);assert.equal(timers.size,0);assert.equal(img.onload,null);load(img,{},()=>ok++,()=>bad++);img.onerror();img.onerror();assert.equal(bad,1);assert.equal(timers.size,0);assert.equal(img.src,undefined);console.log("PASS: photo timeout, fallback, cleanup and single completion");}

{const fs=require("node:fs"),path=require("node:path");for(const [name,file] of [["Marrakech","marrakech"],["Lisbonne","lisbonne"],["Égypte","egypte"],["Espagne","espagne"]]){const photo=M.destinationPhoto(name);assert.equal(photo.local,"photos/"+file+".jpg");assert.deepEqual(M.photoCandidates(photo),[photo.local]);const bytes=fs.readFileSync(path.join(__dirname,"../app/src/main/assets/lab",photo.local));assert(bytes.length>10000);assert.equal(bytes.readUInt16BE(0),0xffd8);assert.equal(bytes.readUInt16BE(bytes.length-2),0xffd9)}console.log("PASS: four destination covers bundled without a remote fallback");}

{const places=[["Tartu","EE",58.378,26.729],["Plovdiv","BG",42.135,24.745],["Mostar","BA",43.344,17.807]];for(const [name,countryCode,latitude,longitude] of places){assert.equal(M.destinationPhoto(name),null);const fromCreate=M.destinationBriefRequest(name,{name,countryCode,latitude,longitude}),fromExisting=M.destinationBriefRequest(name,{name,country_code:countryCode,latitude,longitude});assert.deepEqual(fromCreate,fromExisting);assert(M.photoIdentity(fromCreate));assert.notEqual(M.photoIdentity(fromCreate),M.photoIdentity({...fromCreate,countryCode:"CA"}));assert.notEqual(M.photoIdentity(fromCreate),M.photoIdentity({...fromCreate,latitude:latitude+1}));const photo={name,author:"Test",license:"CC BY 4.0",licenseUrl:"https://creativecommons.org/licenses/by/4.0/",file:"https://www.flickr.com/photos/test/1234/",data:"data:image/jpeg;base64,/9j/AAAA",provider:"openverse",verification:"city-country-metadata"};const brief=M.normalizeDestinationBrief({status:"photo_only",title:name,photo});assert(brief?.photo);assert.equal(brief.intro,null);assert.equal(brief.source,null);assert.equal(M.normalizeDestinationBrief({status:"photo_only",title:name,photo:{...photo,file:"https://evil.test/"}}),null);assert.equal(M.normalizeDestinationBrief({status:"photo_only",title:name,photo:{...photo,verification:"unknown"}}),null)}console.log("PASS: off-catalog destinations, identical create/existing identity, no fabricated guide, source validation")}

{const p={origin:"Toulouse",trip_nights:2,interests:["romance"],comfort:"standard",pace:"balanced",adults:2,children:0,budget_currency:"EUR",budget:null},origin=M.originLocation(p),rome=M.exactCity({name:"Rome"}),las=M.exactCity({name:"Las Vegas"}),bordeaux=M.exactCity({name:"Bordeaux"});assert(origin&&las&&bordeaux);assert.equal(M.travelFit(origin,las,2).status,"too-far");assert.equal(M.travelFit(origin,bordeaux,2).status,"fits");const ideas=M.destinationIdeas("open",[],p,100);assert(ideas.length>0&&ideas.every(x=>x.travelFit.status==="fits"));assert(!ideas.some(x=>["Las Vegas","Tokyo","Bangkok","Sydney"].includes(x.name)));assert(ideas.some(x=>x.name==="Bordeaux"));assert.equal(M.destinationBriefRequest("Las Vegas").countryCode,"US");assert.equal(M.destinationBriefRequest("Las Vegas · étape 2").countryCode,"US");const second=M.sameCityStage([las],las);assert.equal(second.name,"Las Vegas · étape 2");const draft=M.itineraryDraft(M.period("exact","2027-01-15","2027-01-17"),p,[las,second]);assert.equal(draft.status,"needs-verification");assert.deepEqual(draft.stops.map(x=>x.nights),[1,1]);assert.equal(draft.confirmed,false);assert.equal(M.flightGatewayCandidates([las],p).length,1);assert.equal(M.flightGatewayCandidates([las,second],p).length,1);assert.equal(M.flightGatewayPlan([las,second],p,false).returnTransfer,null);const near=M.planningBudget({destination:"Bordeaux",period:{nights:2}},p);assert(near&&near.high<1000&&near.costs.length===4);assert.equal(M.planningBudget({destination:"Bordeaux",period:{nights:2}},{...p,origin:""}),null);assert(M.planningBudget({destination:"Las Vegas",period:{nights:2}},p).suggested>near.suggested);const weather=M.forecastRequest({name:bordeaux.name,timezone:bordeaux.timezone,currency:bordeaux.currency,arrival_date:"2027-01-15",departure_date:"2027-01-17"},bordeaux,Date.parse("2027-01-10T12:00:00Z"));assert(weather);console.log("PASS: Toulouse romantic weekend filters long-haul, Las Vegas identity, same-city stages, one gateway, near-trip budgets and automatic forecast eligibility")}

{const p=M.destinationPhoto("Las Vegas");assert.equal(p.local,"photos/las-vegas.jpg");assert.equal(p.author,"Clément Bardot");assert.equal(M.destinationPhoto("Las Vegas, Nevada").local,p.local);const fs=require("node:fs"),src=fs.readFileSync(require("node:path").join(__dirname,"../app/src/main/assets/lab/cloud-ui.js"),"utf8");assert(src.includes('evasion-public-photo-cache-v2:"+account'));assert(src.includes('email.addEventListener("click",onCredentialTap);password.addEventListener("click",onCredentialTap)'));assert(!src.includes('login(undefined,true)'));assert(src.includes('else if(s.phase==="prepare")'));assert(src.includes('()=>token===selectionEpoch&&stage===3,true'));console.log("PASS: Las Vegas local cover mapping, account-specific photo cache, automatic weather on future trip and native biometric readiness wiring")}

{const fs=require("node:fs"),vm=require("node:vm");const src=fs.readFileSync(require("node:path").join(__dirname,"../app/src/main/assets/lab/cloud-ui.js"),"utf8").split("\n").find(l=>l.trim().startsWith("function loadPhoto("));let made=0,revoked=0,ready=0,failed=0;const data=Buffer.alloc(120);data.set([255,216,255]);const mockedURL={createObjectURL(blob){assert.equal(blob.type,"image/jpeg");made++;return "blob:https://appassets.androidplatform.net/test"},revokeObjectURL(){revoked++}};const load=vm.runInNewContext(src.trim()+";loadPhoto",{M:{},URL:mockedURL,Blob,Uint8Array,atob,setTimeout,clearTimeout});const img={naturalWidth:640,naturalHeight:400,removeAttribute(k){delete this[k]}};load(img,{data:"data:image/jpeg;base64,"+data.toString("base64")},()=>ready++,()=>failed++);assert(img.src.startsWith("blob:"));img.onload();assert.equal(made,1);assert.equal(revoked,1);assert.equal(ready,1);load(img,{data:"data:text/html;base64,abc"},()=>ready++,()=>failed++);assert.equal(failed,1);console.log("PASS: verified JPEG renders through local blob URL, releases object, rejects unsafe data")}

{const p={origin:"Toulouse",comfort:"standard",adults:2,children:0,budget_currency:"EUR",budget:null},city=name=>M.exactCity({name}),bordeaux=city("Bordeaux"),bangkok=city("Bangkok"),chiang=city("Chiang Mai"),krabi=city("Krabi");
const trip=(destination,nights)=>({destination,period:{nights}});
const single=M.planningBudget(trip("Bordeaux",2),p),split=M.planningBudget(trip("Bordeaux",2),p,{stops:[{...bordeaux,nights:1},{...bordeaux,name:"Bordeaux · étape 2",nights:1}],returnToFirst:true});
assert.deepEqual(single,split);
const circuit=M.planningBudget(trip("Bangkok",12),p,{stops:[{...bangkok,nights:4},{...chiang,nights:4},{...krabi,nights:4}],returnToFirst:true});
const open=M.planningBudget(trip("Bangkok",12),p,{stops:[{...bangkok,nights:4},{...chiang,nights:4},{...krabi,nights:4}],returnToFirst:false});
assert(circuit&&open);assert.equal(circuit.transferCount,3);assert.equal(open.transferCount,2);assert(circuit.suggested>=open.suggested);
assert.deepEqual(circuit.gatewayTransport.map(x=>[x.from,x.to,x.mode]),[["Toulouse","Bangkok","air"],["Bangkok","Toulouse","air"]]);
assert.deepEqual(open.gatewayTransport.map(x=>[x.from,x.to]),[["Toulouse","Bangkok"],["Krabi","Toulouse"]]);
const reordered=M.planningBudget(trip("Krabi",12),{...p,adults:3},{stops:[{...krabi,nights:4},{...bangkok,nights:4},{...bordeaux,nights:4}],returnToFirst:false});
assert.deepEqual(reordered.gatewayTransport.map(x=>[x.from,x.to,x.mode]),[["Toulouse","Krabi","air"],["Bordeaux","Toulouse","compare"]]);
for(const estimate of [single,circuit,open,reordered]){
 const transport=estimate.costs.find(x=>x.id==="transport");
 assert.equal(estimate.gatewayTransport.reduce((sum,leg)=>sum+leg.low,0),transport.low);
 assert.equal(estimate.gatewayTransport.reduce((sum,leg)=>sum+leg.high,0),transport.high);
}
for(const est of [single,split,circuit,open]){assert.equal(est.low,est.costs.reduce((sum,c)=>sum+c.low,0));assert.equal(est.high,est.costs.reduce((sum,c)=>sum+c.high,0));assert(est.suggested>=est.low&&est.suggested<=est.high);assert.equal(est.costs.filter(c=>c.id==="reserve").length,1)}
assert.equal(M.planningBudget(trip("Bangkok",12),p,{stops:[{...bangkok,nights:4},{name:"Unknown",countryCode:"TH",nights:8}]}),null);
const results=[];for(const [destination,n] of [["Bordeaux",2],["Barcelone",2],["Rome",3],["Marrakech",7],["Bangkok",12],["Las Vegas",7]]){const ranges=["budget","standard","premium","luxury"].map(comfort=>M.planningBudget(trip(destination,n),{...p,comfort}));assert(ranges.every(Boolean));for(let i=1;i<ranges.length;i++)assert(ranges[i].suggested>=ranges[i-1].suggested);results.push({destination,nights:n,standard:ranges[1].suggested,low:ranges[1].low,high:ranges[1].high})}console.log("BUDGET QA (hypotheses, not market prices)",JSON.stringify(results));console.log("PASS: whole-party budget totals, visible reserve, same-city invariance, itinerary transfer and return costs, comfort order, missing route rejection")}

{const loc=M.exactCity({name:"Bordeaux"}),now=Date.parse("2026-12-07T12:00:00Z"),base={latitude:loc.latitude,longitude:loc.longitude,details:{},sourceUrl:""},p=(id,kind,tag,title,extra={})=>({...base,id:"node/"+id,sourceUrl:"https://www.openstreetmap.org/node/"+id,kind,tag,title,...extra}),raw={status:"ok",source:"OpenStreetMap",kind:"designer",radiusMeters:5000,latitude:loc.latitude,longitude:loc.longitude,observedAt:new Date(now).toISOString(),places:[p(1,"hotel","hostel","Budget fixture",{stars:2}),p(2,"hotel","hotel","Premium fixture",{stars:4,pool:true}),p(3,"hotel","resort","Romantic fixture",{stars:5,spa:true,pool:true}),p(4,"culture","viewpoint","Panorama fixture"),p(5,"nature","garden","Garden fixture"),p(6,"culture","museum","Museum fixture"),p(7,"hotel","hotel","False place",{latitude:0}),p(8,"hotel","hotel","Unsafe source",{sourceUrl:"https://example.invalid"})]};
const premium=M.normalizeDesigner(raw,loc,{comfort:"luxury",interests:["romance"]},now),cheap=M.normalizeDesigner(raw,loc,{comfort:"budget",interests:[]},now);assert.equal(premium.hotels[0].title,"Romantic fixture");assert.equal(cheap.hotels[0].title,"Budget fixture");assert.equal(premium.hotels.length,3);assert.equal(premium.activities[0].matched[0],"romance");assert(premium.hotels.every(x=>x.price===null&&!x.confirmed));assert.equal(M.normalizeDesigner({...raw,latitude:0},loc,{},now).status,"unavailable");assert.equal(M.normalizeDesigner({...raw,status:"limited"},loc,{},now).status,"limited");let i=0;const draft=M.designerDrafts([{name:"Bordeaux",nights:3,arrival:"2027-01-15",departure:"2027-01-18"}],[{hotel:premium.hotels[0],activities:[...premium.activities,premium.activities[0]]}],{pace:"relaxed",assignDesignerDates:true},()=>String(++i));assert.equal(draft.length,4);assert.deepEqual(draft.map(x=>x.day),["2027-01-15","2027-01-16","2027-01-17",null]);assert.equal(draft[0].endDay,"2027-01-18");assert(draft.every(x=>x.notes.includes("non vérifiés")));assert.equal(M.designerDrafts([{name:"Bordeaux",nights:2,arrival:null,departure:null}],[{hotel:premium.hotels[0],activities:[]}],{},()=>String(++i))[0].day,null);console.log("PASS: real-source designer identity, distance, comfort and romance ranking, no invented prices, pace-limited draft dates and duplicate filtering")}

{const loc=M.exactCity({name:"Bordeaux"}),now=Date.parse("2026-12-07T12:00:00Z"),wiki={status:"ok",source:"Wikipedia",language:"fr",latitude:loc.latitude,longitude:loc.longitude,radiusMeters:10000,observedAt:new Date(now).toISOString(),places:[{id:"123",title:"Musée de test",description:"musée d'art",latitude:loc.latitude,longitude:loc.longitude,sourceUrl:"https://fr.wikipedia.org/?curid=123"}]},res=M.mergeDesignerSources(null,wiki,loc,{interests:["culture"]},now);assert.equal(res.status,"ok");assert.equal(res.partial,true);assert.equal(res.hotels.length,0);assert.equal(res.activities.length,1);const p=res.activities[0];assert.equal(M.designerArticleRequest(p).pageId,"123");assert.equal(M.designerArticleRequest({...p,sourceUrl:"https://evil.invalid",evidence:[]}),null);const links=M.designerResearchLinks({...p,kind:"hotel"},{name:"Bordeaux",arrival:"2099-01-15",departure:"2099-01-18"},{adults:4,children:0});const booking=new URL(links[0].url);assert.equal(booking.hostname,"www.booking.com");assert.equal(booking.searchParams.get("no_rooms"),"2");assert.equal(booking.searchParams.get("checkin"),"2099-01-15");assert.equal(M.designerResearchLinks({...p,kind:"hotel"},{name:"Bordeaux",arrival:"2099-01-15",departure:"2099-01-18"},{adults:2,children:1})[0].url.startsWith("https://www.google.com/"),true);console.log("PASS: independent sourced activity fallback, article identity, dated booking research and safe family fallback")}

{const loc=M.exactCity({name:"Bordeaux"}),now=Date.parse("2026-12-07T12:00:00Z"),p=(id,kind,tag,title,extra={})=>({id:"node/"+id,sourceUrl:"https://www.openstreetmap.org/node/"+id,kind,tag,title,latitude:loc.latitude,longitude:loc.longitude,...extra}),raw={status:"ok",source:"OpenStreetMap",kind:"designer",radiusMeters:5000,latitude:loc.latitude,longitude:loc.longitude,observedAt:new Date(now).toISOString(),places:[p(1,"hotel","hotel","Hotel A",{stars:4}),p(2,"hotel","hostel","Hostel",{stars:2}),p(3,"culture","museum","Museum"),p(4,"nature","garden","Garden"),p(5,"culture","viewpoint","Panorama"),p(6,"food","restaurant","Restaurant")]},profile={comfort:"premium",interests:["culture","romance"],pace:"relaxed",assignDesignerDates:true},stage={...loc,name:"Bordeaux",nights:3,arrival:"2027-01-15",departure:"2027-01-18"},found=M.normalizeDesigner(raw,loc,profile,now),choice=M.designerAutoChoice(stage,found,profile);
assert.equal(choice.hotel.title,"Hotel A");assert.equal(choice.activities.length,2);assert.equal(choice.initialized,true);assert(choice.activities.every(x=>x.confirmed===false));const programme=M.designerProgramme([stage],[choice],profile)[0];assert.deepEqual(programme.days.map(x=>x.type),["arrival","stay","stay","departure"]);assert.deepEqual(programme.days.map(x=>x.activities.length),[0,1,1,0]);const drafts=M.designerDrafts([stage],[choice],profile,()=>"fixture");assert.deepEqual(programme.days.flatMap(x=>x.activities).map(x=>[x.title,x.day]),drafts.filter(x=>x.kind==="activity").map(x=>[x.title,x.day]));assert.equal(M.designerAutoChoice({...stage,existingHotel:true,existingActivities:["Museum"]},found,profile).hotel,null);assert(!M.designerAutoChoice({...stage,existingActivities:["Museum"]},found,profile).activities.some(x=>x.title==="Museum"));assert(!M.designerAutoChoice(stage,found,profile,choice.activities).activities.some(x=>choice.activities.some(y=>x.id===y.id)));const short={...stage,nights:1,departure:"2027-01-16"},shortChoice=M.designerAutoChoice(short,found,profile);assert.equal(shortChoice.activities.length,1);assert.equal(M.designerProgramme([short],[shortChoice],profile)[0].unscheduled.length,1);assert.equal(M.designerAutoChoice(stage,{hotels:[],activities:[]},profile).hotel,null);console.log("PASS: automatic editable stay, preference ranking, free travel days, same draft/preview dates, existing hotel and activity preservation, cross-stage duplicate exclusion")}

{
 const stage={id:"centre",name:"Bordeaux",nights:4,arrival:"2027-04-12",departure:"2027-04-16"};
 const next={id:"suivante",name:"Libourne",nights:2,arrival:"2027-04-16",departure:"2027-04-18"};
 const place=(id,title,latitude,opening_hours)=>({id:"osm:node/"+id,kind:"activity",title,latitude,longitude:-0.57,
  source:"OpenStreetMap",sourceUrl:"https://www.openstreetmap.org/node/"+id,tags:["culture"],
  osmDetails:opening_hours?{opening_hours}:{}});
 const museum=place(101,"Zèle, musée",44.84,"Tu 09:00-14:00; We-Fr off");
 const distant=place(102,"Atelier distant",44.88);
 const gallery=place(103,"Art, galerie",44.842);
 const closed=place(104,"Cour fermée",44.843,"Mo-Su off");
 const short=place(105,"Petit créneau",44.841,"Mo-Su 10:00-10:30");
 const nextVisit=place(106,"Visite de la deuxième étape",44.91);
 const reservations=[
  {id:"train",kind:"transport",confidence:"confirmed",destination_id:"centre",day:"2027-04-14",local_time:"12:00"},
  {id:"hotel",kind:"hotel",confidence:"confirmed",destination_id:"centre",day:stage.arrival,end_day:stage.departure}
 ];
 const choices=[{activities:[museum,distant,gallery,closed,short]},{activities:[nextVisit]}];
 const profile={pace:"balanced",assignDesignerDates:true,reservations};
 const stages=[stage,next],before=JSON.stringify([stages,reservations,choices]);
 const programme=M.designerProgramme(stages,choices,profile);
 const route=programme[0].days[1].activities;
 assert.deepEqual(route.map(a=>a.title),[museum.title,gallery.title]);
 assert.deepEqual(programme[0].days.map(d=>d.activities.length),[0,2,0,1]);
 assert.equal(programme.flatMap(s=>s.days).filter(d=>d.date===programme[1].days[0].date).length,1);
 assert.deepEqual(programme[0].unscheduled.map(a=>a.title),[closed.title,short.title]);
 assert.deepEqual(programme[1].days.map(d=>d.activities.length),[0,1,0]);
 assert.equal(JSON.stringify([stages,reservations,choices]),before);
 const drafts=M.designerDrafts(stages,choices,profile,()=>"fixture");
 assert.deepEqual(programme.flatMap(p=>[...p.days.flatMap(d=>d.activities),...p.unscheduled]).map(a=>[a.title,a.day]),
  drafts.map(a=>[a.title,a.day]));
 const saved=drafts.filter(a=>a.day==="2027-04-13").map(a=>({kind:a.kind,title:a.title,day:a.day,notes:a.notes,
  confidence:"pending",local_time:null,destination_id:"centre"})).reverse();
 const timeline=M.planningDayView([{...stage,arrival_date:stage.arrival,departure_date:stage.departure}],
  [...reservations,...saved], "2027-04-13");
 assert.deepEqual(timeline.entries.filter(x=>x.event.kind==="activity").map(x=>[x.event.title,x.time]),
  [[museum.title,null],[gallery.title,null]]);
 const relaxed=M.designerProgramme(stages,choices,{...profile,pace:"relaxed"});
 assert(relaxed[0].days.every(d=>d.activities.length<=1));
 const flexible=M.designerProgramme([{...stage,arrival:null,departure:null}],choices.slice(0,1),profile);
 assert.equal(flexible[0].unscheduled.length,5);
 console.log("PASS: day routes combine nearby visits, honor known hours and reservations, and keep the saved untimed order.");
}

{const loc=M.exactCity({name:"Bordeaux"}),now=Date.parse("2026-12-07T12:00:00Z"),p=(id,title,description)=>({id:String(id),title,description,latitude:loc.latitude,longitude:loc.longitude,sourceUrl:"https://fr.wikipedia.org/?curid="+id}),wiki={status:"ok",source:"Wikipedia",language:"fr",latitude:loc.latitude,longitude:loc.longitude,radiusMeters:10000,observedAt:new Date(now).toISOString(),places:[p(1,"Hotel test","Hôtel à Bordeaux"),p(2,"Ancien hotel","Ancien hôtel"),p(3,"Hôtel de ville","Hôtel de ville"),p(4,"Hotel particulier","Hôtel particulier"),p(5,"Museum","Musée d'art")]};const result=M.mergeDesignerSources(null,wiki,loc,{comfort:"premium",interests:["culture"]},now);assert.equal(result.status,"ok");assert.equal(result.hotels.length,1);assert.equal(result.hotels[0].title,"Hotel test");assert.equal(result.hotels[0].stars,null);assert.equal(result.hotels[0].price,null);assert.equal(result.activities.length,1);assert.equal(M.designerArticleRequest(result.hotels[0]).pageId,"1");assert.equal(M.designerWikiHotels({...wiki,latitude:0},loc,{},now).length,0);console.log("PASS: conservative independent hotel fallback, excludes former hotels, city halls and private mansions; no fabricated prices or stars")}

{const loc=M.exactCity({name:"Bordeaux"}),now=Date.parse("2026-12-07T12:00:00Z"),p=(id,title,description)=>({id:String(id),title,description,latitude:loc.latitude,longitude:loc.longitude,sourceUrl:"https://fr.wikipedia.org/?curid="+id}),wiki={status:"ok",source:"Wikipedia",language:"fr",latitude:loc.latitude,longitude:loc.longitude,radiusMeters:10000,observedAt:new Date(now).toISOString(),places:[p(1,"Hotel test","Hôtel à Bordeaux")]},result=M.mergeDesignerSources(null,wiki,loc,{},now);assert.equal(result.hotels[0].needsCurrentCheck,true);assert.equal(M.designerAutoChoice({...loc,nights:2},result,{}).hotel,null);console.log("PASS: encyclopedia-only accommodation stays manually selectable, never auto-selected as current")}
{const origin=M.exactCity({name:"Toulouse"}),bordeaux=M.exactCity({name:"Bordeaux"}),rome=M.exactCity({name:"Rome"}),stages=[{...bordeaux,nights:2},{...rome,nights:3}],profile={origin:"Toulouse",origin_location:origin,adults:2,children:0,budget_currency:"EUR",comfort:"standard",budget:1500},budget=M.designerBudget(stages,profile,false);assert(budget);assert.equal(budget.total,1500);assert.equal(budget.fixed+budget.rows.reduce((a,x)=>a+x.hotel+x.activities+x.mealsAndLocal,0),1500);assert(budget.rows.every(x=>x.hotel>=0&&x.activities>=0&&x.mealsAndLocal>=0));assert(budget.rows[1].hotel>budget.rows[0].hotel);const low=M.designerBudget(stages,{...profile,budget:20},false);assert.equal(low.fit,"below");assert.equal(low.available,0);assert.equal(M.designerBudget(stages,{...profile,budget_currency:"USD"},false),null);assert.equal(M.designerQuoteAssessment("",budget.rows[0]).status,"unknown");assert.equal(M.designerQuoteAssessment("   ",budget.rows[0]).status,"unknown");assert.equal(M.designerQuoteAssessment("0",budget.rows[0]).status,"within");assert.equal(M.designerQuoteAssessment(budget.rows[0].hotel+25,budget.rows[0]).delta,-25);assert.equal(M.designerQuoteAssessment("1e2",budget.rows[0]).status,"unknown");console.log("PASS: stage budget reconciles total, covers return and transport, protects low budget, compares explicit whole-stay quotes without inventing costs")}

{const loc=M.exactCity({name:"Bordeaux"}),now=Date.parse("2026-12-07T12:00:00Z"),p=(id,title,extra)=>({id:"node/"+id,sourceUrl:"https://www.openstreetmap.org/node/"+id,kind:"hotel",tag:"hotel",title,latitude:loc.latitude,longitude:loc.longitude,...extra}),raw={status:"ok",source:"OpenStreetMap",kind:"designer",radiusMeters:5000,latitude:loc.latitude,longitude:loc.longitude,observedAt:new Date(now).toISOString(),places:[p(1,"Central hotel",{stars:4,details:{wheelchair:"no"}}),p(2,"Pool resort",{stars:4,pool:true,spa:true,details:{wheelchair:"yes"}})]},profile={comfort:"premium",pace:"balanced"},found=M.normalizeDesigner(raw,loc,profile,now),stage={...loc,name:"Bordeaux",nights:3,arrival:"2027-01-15",departure:"2027-01-18"},hotel=found.hotels.find(x=>x.title==="Pool resort");
assert.deepEqual(M.designerCriteriaKeys(["pool","pool","invalid","privatePool"]),["pool","privatePool"]);assert.deepEqual(M.designerHotelFit(hotel,["pool","privatePool","spa","breakfast","accessible"]),{keys:["pool","privatePool","spa","breakfast","accessible"],matched:["pool","spa","accessible"],unknown:["privatePool","breakfast"],unmet:[],allKnown:false});assert.deepEqual(M.designerHotelFit(found.hotels.find(x=>x.title==="Central hotel"),["accessible"]).unmet,["accessible"]);assert.equal(M.rankDesignerHotels(found.hotels,["pool","spa"])[0].title,"Pool resort");assert.equal(M.designerAutoChoice(stage,found,{...profile,hotelCriteria:["pool"]}).hotel.title,"Pool resort");assert.equal(M.designerAutoChoice(stage,found,{...profile,hotelCriteria:["privatePool"]}).hotel,null);assert.equal(M.designerAutoChoice(stage,found,{...profile,hotelCriteria:["pool","breakfast"]}).hotel,null);assert.equal(M.designerAutoChoice(stage,found,{...profile,hotelCriteria:["pool"],requireHotelCriteria:true}).hotel.title,"Pool resort");
const link=new URL(M.designerCriteriaLink(stage,hotel,["privatePool"]));assert.equal(link.hostname,"www.google.com");assert(link.searchParams.get("q").includes("Piscine privée"));assert.equal(M.designerCriteriaLink(stage,hotel,[]),null);const draft=M.designerDrafts([stage],[{hotel,activities:[],hotelCriteria:["privatePool"]}],profile,()=>"fixture")[0];assert(draft.notes.includes("Critères souhaités"));assert(draft.notes.includes("à confirmer"));assert(draft.notes.includes("Piscine privée"));console.log("PASS: per-stage hotel criteria, documented evidence only, shared pool never implies private pool, strict auto-selection, targeted room research, requested criteria saved as unconfirmed notes")}

{const profile={origin:"Toulouse",interests:["romance"],comfort:"standard",pace:"balanced",adults:2,children:0,budget_currency:"EUR",budget:null},ideas=n=>M.destinationIdeas("open",[],{...profile,trip_nights:n},8),short=ideas(2),four=ideas(4),week=ideas(7),long=ideas(12);assert(short.every(d=>d.travelFit.status==="fits"&&d.travelFit.km<4500));assert(!short.some(d=>d.name==="Toulouse"));assert(four.some(d=>d.travelFit.km>1000));assert(week.some(d=>d.travelFit.band==="medium"));assert(week.some(d=>d.travelFit.band==="long"));assert(long.some(d=>d.travelFit.band==="long"));assert(new Set(long.map(d=>d.travelFit.band)).size>=3);assert(new Set(long.map(d=>d.countryCode)).size>=4);const exact=M.destinationIdeas("known",["Tokyo"],{...profile,trip_nights:2});assert(exact.some(d=>d.name==="Tokyo"));const all=M.destinationIdeas("open",[],{...profile,trip_nights:12},100);assert.deepEqual([...M.destinationIdeas("open",[],{...profile,trip_nights:12},8),...M.destinationIdeas("open",[],{...profile,trip_nights:12},6,8)],all.slice(0,14));const small=M.destinationIdeas("open",[],{...profile,trip_nights:12,budget:700},8);assert(small.every(d=>d.budgetRange&&d.budgetFit));console.log("PASS: diversified inspiration by actual duration (2,4,7,12 nights), long-haul for longer stays, home city excluded, explicit destinations preserved, consistent pagination and indicative budget flags");console.log("DESTINATION QA",JSON.stringify([2,4,7,12].map(n=>({nights:n,cities:ideas(n).map(d=>({name:d.name,band:d.travelFit.band,km:d.travelFit.km}))}))))}

for(const [city,asset] of [["San Sebastián","san-sebastian"],["Florence","florence"],["Dubaï","dubai"]]){const photo=M.destinationPhoto(city);assert(photo&&photo.local==="photos/"+asset+".jpg");assert(photo.file.startsWith("https://commons.wikimedia.org/wiki/File:"));assert(photo.author&&photo.licenseUrl)}
console.log("PASS: curated scenic cover aliases for all three user-reported cities");

{
 const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
 const source=fs.readFileSync(path.join(__dirname,"../app/src/main/assets/lab/app.js"),"utf8");
 const start=source.indexOf(" read.setBudget=(amount,unit)=>{"),end=source.indexOf("\n read.setOrigin=",start);
 assert(start>=0&&end>start);
 const initial={adults:2,children:0,budget:1000,budget_currency:"EUR",origin:"Toulouse",pace:"balanced",comfort:"standard",priority:"balanced",interests:[],notes:""};
 const budget={value:"1000"},currency={value:"EUR"},read=()=>({...initial,budget:budget.value,budget_currency:currency.value});
 const context={read,budget,currency,M,kept:"previous",assess:()=>{}};
 vm.runInNewContext(source.slice(start,end),context);
 assert.equal(read.setBudget("1750.50","eur").budget,1750.5);
 assert.equal(read().budget,"1750.5");assert.equal(read().budget_currency,"EUR");
 assert.throws(()=>read.setBudget("-1","EUR"));assert.equal(read().budget,"1750.5");
 read.setBudget("","USD");assert.equal(read().budget,"");assert.equal(read().budget_currency,"USD");
 console.log("PASS: itinerary budget updates the saved preferences and rejects invalid values without changing them");
}

{
 const period=M.period("exact","2027-04-10","2027-04-22");
 const stages=[{name:"Tokyo",country:"Japon",tags:["culture","food"]},{name:"Kyoto",country:"Japon",tags:[]}];
 const result=M.itineraryDraft(period,{pace:"balanced",interests:["culture","food"]},stages);
 assert(result.stops[0].nights>result.stops[1].nights);
 assert.equal(result.stops.reduce((sum,stage)=>sum+stage.nights,0),12);
 assert.deepEqual(result.stops[0].matched,["culture","food"]);
 console.log("PASS: nights follow documented interests and preserve total duration");
}

{
 const loc=M.exactCity({name:"Bordeaux"}),now=Date.parse("2026-12-07T12:00:00Z");
 const place=(id,kind,tag,title,lat)=>({id:"node/"+id,sourceUrl:"https://www.openstreetmap.org/node/"+id,kind,tag,title,latitude:lat,longitude:loc.longitude});
 const raw={status:"ok",source:"OpenStreetMap",kind:"designer",radiusMeters:5000,latitude:loc.latitude,longitude:loc.longitude,observedAt:new Date(now).toISOString(),places:[
  place(1,"hotel","hotel","Près du centre",loc.latitude),
  place(2,"hotel","hotel","Près du musée",loc.latitude+0.03),
  place(3,"culture","museum","Musée choisi",loc.latitude+0.03)]};
 const profile={pace:"balanced",comfort:"standard",interests:["culture"]},found=M.normalizeDesigner(raw,loc,profile,now);
 const ranked=M.rankDesignerHotels(found.hotels,[],found.activities);
 assert.equal(ranked[0].title,"Près du musée");
 assert.equal(M.designerAutoChoice({...loc,nights:3},found,profile).hotel.title,"Près du musée");
 assert(M.designerReasons(ranked[0],{...profile,nearbyActivities:found.activities}).some(x=>x.includes("Musée choisi")));
 console.log("PASS: hotels ranked near relevant activities rather than town center");
}

{
 const stage={latitude:4.71,longitude:-74.07},activities=[
  {latitude:4.77,longitude:-74.10},{latitude:4.772,longitude:-74.10},{latitude:4.775,longitude:-74.10}
 ];
 assert.deepEqual(M.hotelSearchAnchor(stage,activities),activities[1]);
 assert.deepEqual(M.hotelSearchAnchor(stage,[{latitude:100},activities[2]]),activities[2]);
 assert.deepEqual(M.hotelSearchAnchor(stage,[]),stage);
 assert.equal(M.hotelSearchAnchor({},[]),null);
 console.log("PASS: hotel search uses the activity closest to the other selected venues or falls back to the stage");
}

// Mode selection must remain valid through review, route edits and creation.
{
 const a={name:"Alicante",countryCode:"ES"},b={name:"Valence",countryCode:"ES"},c={name:"Lisbonne",countryCode:"PT"},repeat={...a,name:"Alicante · étape 2"};
 assert.equal(M.stayModeCheck("stay",[a]).ok,true);
 assert.equal(M.stayModeCheck("stay",[a,b]).ok,false);
 assert.equal(M.stayModeCheck("stay",[a,repeat]).ok,false);
 assert.equal(M.stayModeCheck("same-country",[a]).ok,false);
 assert.equal(M.stayModeCheck("same-country",[a,repeat]).ok,false);
 assert.equal(M.stayModeCheck("same-country",[a,b]).ok,true);
 assert.equal(M.stayModeCheck("same-country",[a,c]).ok,false);
 assert.equal(M.stayModeCheck("countries",[a,b]).ok,false);
 assert.equal(M.stayModeCheck("countries",[a,c]).ok,true);
 assert.equal(M.stayModeCheck("countries",[a,{name:"Unknown"}]).ok,false);
 assert.equal(M.stayModeCheck("",[a]).ok,false);
 console.log("PASS: strict stay mode validation across distinct cities and countries");
}

{
 const p={origin:"Toulouse",adults:2,children:0,interests:["food","culture"],budget:2500,budget_currency:"EUR",comfort:"standard",trip_nights:12};
 const ideas=M.stayCountryIdeas("open",[],p);
 assert(ideas.length>1);assert.equal(new Set(ideas.map(x=>x.countryCode)).size,ideas.length);
 assert(ideas.every(x=>x.type==="country"&&x.examples.length>0&&x.cities.every(c=>c.countryCode===x.countryCode)));
 assert.deepEqual(M.stayCountryIdeas("known",["Espagne"],p).map(x=>x.countryCode),["ES"]);
 console.log("PASS: country inspiration groups ranked cities without mixing countries.");
}
{
 const from=M.exactCity({name:"Toulouse"}),to=M.exactCity({name:"Tokyo"});
 const dates=M.period("exact","2027-05-10","2027-05-20");
 const c=M.estimateTripCalendar(dates,{origin:from,arrival:to,departure:to});
 assert.deepEqual([c.outbound.departure.city,c.outbound.departure.day,c.start,c.end,c.inbound.arrival.day,c.inbound.arrival.city,c.nights],["Toulouse","2027-05-10","2027-05-11","2027-05-19","2027-05-20","Toulouse",8]);
 const flex=M.period("flex","2027-05-10","2027-05-20");
 assert.deepEqual(M.hotelDateOffsets(flex,{start:c.start,end:c.end,stops:[],flight_gateway:{calendar:c}},null),[0,-1,1,-2,2,-3,3]);
 assert.equal(M.shiftTripCalendar(c,2).inbound.arrival.day,"2027-05-22");
 assert.equal(M.estimateTripCalendar(M.period("exact","2027-05-10","2027-05-12"),{origin:from,arrival:to,departure:to}).status,"too-short");
 const a={name:"A",latitude:0,longitude:10},b={name:"B",latitude:1,longitude:1},d={name:"D",latitude:0,longitude:1},home={name:"Chez moi",latitude:0,longitude:0};
 const best=M.optimizeGeoOrder([a,b,d],{origin:home,legMinutes:()=>10,accessMinutes:M.geoDistance,lockLast:true});
 assert.deepEqual(best.stops.map(x=>x.name),["B","A","D"]);
 const confirmed=M.optimizeGeoOrder([a,b,d],{
  origin:home,legMinutes:()=>10,accessMinutes:M.geoDistance,lockFirst:true,lockLast:true
 });
 assert.deepEqual(confirmed.stops.map(x=>x.name),["A","B","D"]);
 console.log("PASS : trajet de la ville d’origine à la ville d’origine, nuits en transit et marge flexible.");
}

{
 const hotel={kind:"hotel",title:"Hotel",source:"Wikidata",sourceUrl:"https://www.wikidata.org/wiki/Q123"};
 assert.equal(M.hotelDatesCurrent({name:"Tokyo",arrival:"2027-01-15",departure:"2027-01-17"},Date.parse("2027-01-15T15:00:00Z")),false);
 const dated=(timezone,instant)=>{
  const stage={name:"Centre",timezone,arrival:"2027-01-15",departure:"2027-01-17"};
  const links=M.designerResearchLinks(hotel,stage,{adults:2},Date.parse(instant));
  return new URL(links[0].url).searchParams.has("checkin");
 };
 assert.equal(dated("Asia/Tokyo","2027-01-15T15:00:00Z"),false);
 assert.equal(dated("America/Los_Angeles","2027-01-16T07:59:59Z"),true);
 assert.equal(dated("America/Los_Angeles","2027-01-16T08:00:00Z"),false);
 assert.equal(dated("unknown","2027-01-15T23:59:59Z"),true);
 assert.equal(dated(undefined,"2027-01-16T00:00:00Z"),false);
 console.log("PASS: hotel comparison uses destination midnight with UTC fallback");
}
{
 const stops=["A","B","C"].map(name=>({name})),profile={pace:"relaxed"};
 const plan=(n,minutes,override)=>M.itineraryDraft(M.period("month",null,null,"2029-01","2029-01",n),profile,stops,[{minutes}],null,override);
 assert.equal(plan(10,60,false).canCompress,true);
 const fast=plan(10,60,true);
 assert.equal(fast.stops.reduce((n,s)=>n+s.nights,0),10);
 assert(fast.stops.every(s=>s.nights>=1));
 assert.equal(plan(4,1500,true).canCompress,false);
 assert.equal(plan(4,1500,true).status,"too-many-stops");
 assert.equal(plan(5,1500,true).stops[1].nights,3);
 console.log("PASS: optional pace preserves nights and transfer constraints");
}

{
 const stops=["Bangkok","Tokyo","Porto"].map((name,i)=>({...M.exactCity({name}),nights:i?6:7}));
 const profile={origin:"Bordeaux",adults:2,children:0,budget_currency:"EUR",comfort:"budget",budget:4500};
 for(const returnToFirst of [true,false]){
  const estimate=M.planningBudget({period:{nights:19}},profile,{stops,returnToFirst});
  assert.equal(estimate.fit,returnToFirst?"below":"tight");
  assert(estimate.suggested>4500);
  assert.deepEqual(estimate.transferLegs.map(l=>l.to),returnToFirst?["Tokyo","Porto","Bangkok"]:["Tokyo","Porto"]);
  assert.equal(estimate.transferLegs.reduce((sum,l)=>sum+l.low,0),estimate.costs.find(c=>c.id==="transfers").low);
 }
 assert.match(M.travelDuration(155),/2 h 35 min/);
 console.log("PASS: Bordeaux, Bangkok, Tokyo, Porto with open-jaw and roundtrip costs");
}
{
 const s={name:"Porto",nights:4,arrival:"2028-02-28"};
 const hotels=[{name:"A",nights:1},{name:"B",nights:2},{name:"C",nights:1}];
 assert.deepEqual(M.hotelSegments(s,hotels).map(h=>[h.arrival,h.departure]),[
  ["2028-02-28","2028-02-29"],["2028-02-29","2028-03-02"],["2028-03-02","2028-03-03"]]);
 assert.throws(()=>M.hotelSegments(s,hotels.slice(1)),/Répartis/);
 assert(M.hotelSegments({...s,arrival:null},hotels).every(h=>!h.arrival&&!h.departure));
 assert.equal(M.journeyTitle([{name:"Rome"},{name:"Venise"}]),"Escales · Rome → Venise");
 assert.equal(M.dailyProgramme(dpTrip,dpStages,dpLoop,[],"2027-04-18").ideas.some(x=>x.title==="Retour vers Tokyo"),false);
 console.log("PASS: one return transfer and contiguous hotel stays");
}

{
 require("../app/src/main/assets/lab/practical.js");
 const guides=(name,stages,profile)=>globalThis.LabPractical.guides(M,{destination:name},stages,profile);
 for(const place of M.destinationCatalog){
  const [g]=guides(place.name,[place]);
  assert.equal(g.code,place.countryCode);
  assert.equal(g.blocks.length,8);
  assert.equal(g.blocks[7].title,"Depuis l’aéroport");
  assert(!g.blocks[7].lines[0].startsWith("Vérifier le terminal"));
  assert(g.blocks[6].lines.length<=3&&!g.blocks[6].lines.includes("Fiche locale à compléter."));
  const lines=g.blocks.flatMap(x=>x.lines);
  assert.equal(new Set(lines).size,lines.length);
  assert.match(g.url,/^https:\/\/(www\.diplomatie\.gouv\.fr|france-visas\.gouv\.fr)\//);
 }
 assert.equal(guides("Japon",[])[0].blocks.length,7);
 assert.equal(guides("Tokyo",[{name:"Tokyo"}],{destination_mode:"known",requested_destinations:["Japon"]})[0].blocks.length,7);
 const circuit=guides("Lisbonne",["Lisbonne","Séville","Porto"].map(name=>({name})));
 assert.deepEqual(circuit.map(x=>[x.code,x.blocks.length]),[["PT",7],["ES",7]]);
 console.log("PASS: country, city, airport and multi-country practical guides");
}

{
 const stops=[{id:"a",name:"Tokyo",arrival:"2027-05-11",departure:"2027-05-15"},{id:"b",name:"Kyoto",arrival:"2027-05-15",departure:"2027-05-19"}];
 const calendar={estimated:true,outbound:{departure:{day:"2027-05-10"},arrival:{day:"2027-05-11"}},inbound:{departure:{day:"2027-05-19"},arrival:{day:"2027-05-20"}}};
 const draft={stops,flight_gateway:{...M.flightGatewayPlan(stops,{},true),calendar}};
 const payload={p_trip:{p_id:"trip"},p_preferences:{origin:"Paris",itinerary_draft:draft}};
 const hotel=(title,day)=>({p_kind:"hotel",p_title:title,p_day:day,p_destination:"a"});
 let counter=0;
 const build=()=>M.transportDrafts(payload,[hotel("Second","2027-05-13"),hotel("Premier","2027-05-11")],()=>String(++counter));
 const rows=build();
 assert.deepEqual(rows.map(x=>x.p_day),["2027-05-10","2027-05-11","2027-05-13","2027-05-15","2027-05-19","2027-05-19"]);
 assert.equal(rows[0].p_end_day,"2027-05-11");
 assert.equal(rows[5].p_end_day,"2027-05-20");
 assert.match(rows[1].p_title,/Aéroport de Tokyo → Premier/);
 assert.match(rows[2].p_title,/Premier → Second/);
 assert.match(rows[3].p_title,/Second → .*Kyoto/);
 assert.match(rows[4].p_title,/Kyoto → Aéroport de Tokyo/);
 assert.match(rows[5].p_title,/Tokyo → Paris/);
 assert(rows.every(x=>x.p_kind==="transport"&&x.p_confirmed===false&&x.p_time===null&&x.p_expense===null));
 assert.equal(new Set(rows.map(x=>x.p_id)).size,rows.length);
 const events=rows.map(x=>({kind:x.p_kind,title:x.p_title,notes:x.p_notes}));
 const adjusted=M.transportSchedule(events,{...calendar,outbound:{...calendar.outbound,departure:{day:"2027-05-10",time:"13:20"}}});
 assert.equal(adjusted[0].local_time,"13:20");assert.equal(adjusted[1].local_time,null);
 assert.equal(M.transportSchedule([{...events[0],local_time:"16:00"}],calendar)[0].local_time,"16:00");
 draft.flight_gateway=M.flightGatewayPlan(stops,{},false);
 assert.match(build().at(-1).p_title,/Kyoto → Paris/);
 draft.stops=[{name:"Tokyo",id:"a"}];draft.flight_gateway={};
 const flexible=M.transportDrafts(payload,[],()=>String(++counter));
 assert.equal(flexible.length,4);assert(flexible.every(x=>x.p_day===null&&x.p_end_day===null));
 console.log("PASS: generated transports, local dates, hotel changes, open and round trips, flexible dates");
}
