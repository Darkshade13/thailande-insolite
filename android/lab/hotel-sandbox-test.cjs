"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),{stripTypeScriptTypes}=require("node:module");
const M=require("../app/src/main/assets/lab/model.js");
const source=fs.readFileSync(path.join(__dirname,"../../supabase/functions/evasion-hotel-sandbox/index.ts"),"utf8").replace(/export function /g,"function ");
let providerCalls=0,enabled=false,accountEnabled=true,secret="sand_fixture",liveEnabled=false,liveSecret="live_fixture";
let liveMonthlyLimit="20",sharedUsed=0,quotaOffline=false,emptyRates=false,photoCalls=0,serverKey="server-fixture",sandboxPlanCalls=0,sandboxPhotoCalls=0,sandboxWrongMarker=false;
const liveCalls=[];
let sandboxReply=null;
const future=new Date(Date.now()+10*86400000).toISOString().slice(0,10),end=new Date(Date.now()+13*86400000).toISOString().slice(0,10);
const request={latitude:44.84,longitude:-.58,checkin:future,checkout:end,adults:2,children:0,nationality:"FR"};
const fixture={sandbox:true,hotels:[{id:"a",name:"Test hotel",address:"Test street"},{id:"b",name:"Wrong currency"}],data:[{hotelId:"a",roomTypes:[{rates:[{name:"Double",boardName:"Breakfast",retailRate:{total:[{amount:250,currency:"EUR"}],taxesAndFees:[{included:false}]},cancellationPolicies:{refundableTag:"RFN"}}]}]},{hotelId:"b",roomTypes:[{rates:[{retailRate:{total:[{amount:10,currency:"USD"}]}}]}]}]};
const shift=(day,n)=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10);
const rooms=[{adults:2,children:[7]},{adults:1,children:[4,9]}];
const liveRequest={action:"availability",nationality:"FR",currency:"EUR",offsets:[0,-1,1,-2,2,-3,3],occupancies:rooms,
 stages:[{latitude:44.84,longitude:-.58,checkin:future,checkout:end},
  {latitude:46.16,longitude:-1.15,checkin:end,checkout:shift(end,2)}]};
const media=["https://static.cupid.travel/hotels/101.jpg","https://snaphotelapi.com/hotels/102.jpg"];
const exactRate={offerId:"multi-room-offer",offerRetailRate:{amount:450,currency:"EUR"},rates:rooms.map((room,i)=>({
 rateId:"room-"+i,adultCount:room.adults,childCount:room.children.length,childrenAges:room.children
}))};
const album=[...media,...Array.from({length:8},(_,i)=>"https://static.cupid.travel/hotels/"+(103+i)+".jpg")];
const hotels=[{id:"lpValid",name:"Hôtel disponible",main_photo:media[0]},{id:"lpMismatch",name:"Chambre incomplète"}];
const inventory={sandbox:false,hotels,
 data:[{hotelId:"lpValid",roomTypes:[exactRate]},
  {hotelId:"lpMismatch",roomTypes:[{...exactRate,rates:[exactRate.rates[0]]}]}]};
const compiled=stripTypeScriptTypes(source);
function makeInstance(){let handler;const context=vm.createContext({URL,URLSearchParams,Request,Response,AbortSignal,console,Deno:{serve(fn){handler=fn},env:{get:k=>({"SUPABASE_URL":"https://mock.invalid","SUPABASE_ANON_KEY":"anon-fixture","LITEAPI_SANDBOX_KEY":secret,"LITEAPI_SANDBOX_ENABLED":String(enabled),"LITEAPI_LIVE_KEY":liveSecret,"LITEAPI_LIVE_ENABLED":String(liveEnabled),"LITEAPI_LIVE_MONTHLY_CALL_LIMIT":liveMonthlyLimit,"SUPABASE_SERVICE_ROLE_KEY":serverKey})[k]}},fetch:async(url,options)=>{
 if(url==="https://mock.invalid/auth/v1/user")return Response.json({id:"synthetic",is_anonymous:false});
 if(url==="https://mock.invalid/rest/v1/evasion_accounts?select=enabled")return Response.json([{enabled:accountEnabled}]);
 if(url==="https://mock.invalid/rest/v1/rpc/evasion_reserve_liteapi_live_calls"){
  assert.equal(options.headers.Authorization,"Bearer "+serverKey);
  const body=JSON.parse(options.body);assert.deepEqual(Object.keys(body).sort(),["p_calls","p_monthly_limit"]);
  if(quotaOffline)return Response.json({}, {status:503});
  if(sharedUsed+body.p_calls>body.p_monthly_limit)return Response.json(false);
  sharedUsed+=body.p_calls;
  return Response.json(true);
 }
 if(options.headers["X-API-Key"]===liveSecret){
  assert.equal(options.redirect,"error");
  if(url.startsWith("https://api.liteapi.travel/v3.0/data/hotel?")){
   photoCalls++;assert.equal(new URL(url).searchParams.get("hotelId"),"lpValid");
   return Response.json({data:{id:"lpValid",main_photo:media[0],
    hotelImages:[...album.map(url=>({url})),{url:"https://snaphotelapi.com/not-hotel/999.jpg"},{url:"https://unrelated.invalid/x.jpg"}]}});
  }
  assert.equal(url,"https://api.liteapi.travel/v3.0/hotels/rates");
  const body=JSON.parse(options.body);liveCalls.push(body);
  assert.deepEqual(body.occupancies,rooms);
  assert.equal(body.guestNationality,"FR");
  assert(!("email" in body)&&!("name" in body));
  const stage=liveRequest.stages.find(s=>s.latitude===body.latitude);
  assert(stage);
  return Response.json(!emptyRates&&body.checkin===shift(stage.checkin,1)?inventory:{...inventory,data:[]});
 }
 if(options.headers["X-API-Key"]===secret&&url.startsWith("https://api.liteapi.travel/v3.0/data/hotel?")){sandboxPhotoCalls++;return Response.json({data:{id:"lpValid",main_photo:media[0]}})}
 if(options.headers["X-API-Key"]===secret&&JSON.parse(options.body||"{}").limit===15){
  sandboxPlanCalls++;
  const body=JSON.parse(options.body);
  assert.deepEqual(body.occupancies,rooms);
  return sandboxReply?sandboxReply():Response.json({...inventory,sandbox:!sandboxWrongMarker});
 }
 assert.equal(url,"https://api.liteapi.travel/v3.0/hotels/rates");assert.equal(options.headers["X-API-Key"],secret);assert.equal(options.redirect,"error");providerCalls++;const p=JSON.parse(options.body);assert.deepEqual(p.occupancies,[{adults:2}]);assert.equal(p.checkin,future);assert.equal(p.checkout,end);assert.equal(p.currency,"EUR");assert.equal(p.limit,12);assert(!("email" in p));return Response.json(fixture);
}});
vm.runInContext(compiled,context);
const call=(body,auth=true)=>handler(new Request("https://mock.invalid/functions/v1/evasion-hotel-sandbox",{method:"POST",headers:{...(auth?{Authorization:"Bearer fixture"}:{}),"Content-Type":"application/json",Origin:"https://appassets.androidplatform.net"},body:JSON.stringify(body)}));
return {context,call}}
const {context,call}=makeInstance();
const thirtyNights={...liveRequest.stages[0],checkout:shift(future,30)};
const thirtyOneNights={...thirtyNights,checkout:shift(future,31)};
assert(context.validateAvailability({...liveRequest,stages:[thirtyNights]}));
assert.equal(context.validateAvailability({...liveRequest,stages:[thirtyOneNights]}),null);
assert(context.validateAvailability({...liveRequest,stages:[thirtyNights,
 {...liveRequest.stages[1],checkin:thirtyNights.checkout,checkout:thirtyOneNights.checkout}]}));
const calendarTime=Date.parse("2027-04-14T12:00:00Z");
const nearHorizon={...liveRequest.stages[0],checkin:"2028-04-09",checkout:"2028-04-15"};
assert.deepEqual(Array.from(context.validateAvailability({...liveRequest,stages:[nearHorizon]},calendarTime).offsets),[-2,-3]);
assert.deepEqual(Array.from(context.validateAvailability({...liveRequest,stages:[{...nearHorizon,checkout:"2028-04-20"}]},calendarTime).offsets),[]);
assert.equal(context.validateAvailability({...liveRequest,stages:[{...nearHorizon,checkin:"2028-05-15",checkout:"2028-05-20"}]},calendarTime),null);
(async()=>{
 assert.equal((await call({action:"status"},false)).status,401);
 accountEnabled=false;
 assert.equal((await call({action:"status"})).status,403);
 assert.equal((await call(liveRequest)).status,403);
 accountEnabled=true;
 assert.equal((await(await call({action:"status"})).json()).status,"not-configured");
 assert.equal((await(await call(request)).json()).status,"not-configured");
 enabled=true;secret="prod_fixture";
 assert.equal((await(await call({action:"status"})).json()).status,"not-configured");
 assert.equal(providerCalls,0);secret="sand_fixture";
 assert.equal((await(await call({action:"status"})).json()).status,"ready");
 assert.equal((await call({...request,children:1})).status,400);
 assert.equal((await call({...request,adults:3})).status,400);
 assert.equal(providerCalls,0);
 const r=await(await call(request)).json();
 assert.equal(r.status,"ok");assert.equal(r.mode,"sandbox");assert.equal(r.offers.length,1);
 assert.equal(r.offers[0].price,250);assert.equal(r.offers[0].taxStatus,"extra");assert.equal(r.offers[0].refundable,true);
 assert(!JSON.stringify(r).includes(secret));
 assert.equal((await(await call(request)).json()).status,"limited");assert.equal(providerCalls,1);
 assert.equal(context.normalizeSandbox({...fixture,sandbox:false},request).status,"unavailable");
 assert.equal(context.normalizeSandbox({...fixture,hotels:[]},request).offers.length,0);
 console.log("PASS: sandbox remains disabled by default, rejects a live key and returns simulated offers only.");
 const sandboxRequest={...liveRequest,action:"sandbox-availability"};
 assert.equal((await(await call({action:"sandbox-availability-status"})).json()).status,"ready");
 const simulated=await(await makeInstance().call(sandboxRequest)).json();
 assert.equal(simulated.mode,"sandbox");assert.equal(simulated.legs.length,2);assert.equal(simulated.legs[0].offers[0].amount,450);
 assert.equal(M.liveHotelPlan(simulated,sandboxRequest),null);
 assert.equal(M.liveHotelPlan(simulated,sandboxRequest,Date.now(),"sandbox").legs[0].offers[0].name,"Hôtel disponible");
 assert.equal((await(await makeInstance().call({action:"sandbox-hotel-photos",id:"lpValid"})).json()).mode,"sandbox");
 assert.equal(sandboxPlanCalls,2);assert.equal(sandboxPhotoCalls,1);assert.equal(sharedUsed,0);assert.equal(liveCalls.length,0);
 sandboxWrongMarker=true;const wrong=await(await makeInstance().call(sandboxRequest)).json();assert(wrong.legs.every(x=>x.offers===null));sandboxWrongMarker=false;
 enabled=false;assert.equal((await(await call(sandboxRequest)).json()).status,"not-configured");enabled=true;
 console.log("PASS: full sandbox itinerary, photos, strict response marker, zero live calls and zero quota usage.");
 const exactSandbox={...sandboxRequest,offsets:[0]};
 for(const [status,category] of [[401,"provider-access"],[403,"provider-access"],[422,"provider-request"],[429,"provider-limited"],[503,"provider-unavailable"],[504,"provider-timeout"]]){
  sandboxReply=()=>Response.json({message:"upstream fixture detail"},{status});
  const response=await makeInstance().call(exactSandbox),body=await response.json();
  assert.equal(response.status,200);
  assert(body.legs.every(leg=>leg.offers===null&&leg.failure===category));
  assert(!JSON.stringify(body).includes("upstream fixture detail"));
  assert(M.liveHotelPlan(body,exactSandbox,Date.now(),"sandbox").legs.every(leg=>leg.failure===category));
 }
 sandboxReply=()=>{throw Object.assign(Error("internal timeout fixture"),{name:"TimeoutError"})};
 const timedOut=await(await makeInstance().call(exactSandbox)).json();
 assert(timedOut.legs.every(leg=>leg.offers===null&&leg.failure==="provider-timeout"));
 const legacy={...timedOut,legs:timedOut.legs.map(({failure,...leg})=>leg)};
 assert(M.liveHotelPlan(legacy,exactSandbox,Date.now(),"sandbox").legs.every(leg=>leg.failure==="provider-unknown"));
 sandboxReply=()=>Response.json({...inventory,sandbox:true,data:[]});
 const noOffers=await(await makeInstance().call(exactSandbox)).json();
 assert(noOffers.legs.every(leg=>Array.isArray(leg.offers)&&!leg.offers.length&&!leg.failure));
 assert(M.liveHotelPlan(noOffers,exactSandbox,Date.now(),"sandbox").legs.every(leg=>leg.failure==="no-offers"));
 sandboxReply=null;
 assert(wrong.legs.every(leg=>leg.failure==="provider-response"));
 assert.equal(liveCalls.length,0);assert.equal(sharedUsed,0);
 console.log("PASS: Sandbox HTTP 200 separates valid empty offers, supplier rejection, rate limits, timeouts and legacy unknown failures.");

 assert.equal((await call(liveRequest,false)).status,401);
 assert.equal((await(await call(liveRequest)).json()).status,"not-configured");
 liveEnabled=true;liveSecret="sand_fixture";
 assert.equal((await(await call(liveRequest)).json()).status,"not-configured");
 liveSecret="live_fixture";const realFixtureServerKey=serverKey;serverKey="";
 assert.equal((await(await call(liveRequest)).json()).status,"quota-unavailable");
 assert.equal(liveCalls.length,0);serverKey=realFixtureServerKey;
 assert.equal((await(await call({action:"availability-status"})).json()).status,"ready");
 assert.equal((await call({...liveRequest,offsets:[0,4]})).status,400);
 assert.equal((await call({...liveRequest,nationality:""})).status,400);
 assert.equal(liveCalls.length,0);
 const plan=await(await call(liveRequest)).json();
 assert.equal(plan.mode,"live");assert.equal(plan.offset,1);assert.equal(plan.legs.length,2);
 for(const [i,leg] of plan.legs.entries()){
  assert.equal(leg.checkin,shift(liveRequest.stages[i].checkin,1));
  assert.equal(leg.checkout,shift(liveRequest.stages[i].checkout,1));
  assert.deepEqual(leg.offers.map(offer=>offer.id),["lpValid"]);
  assert.equal(leg.offers[0].amount,450);assert.equal(leg.offers[0].photo,media[0]);
 }
 assert.equal(liveCalls.length,6);
 assert.deepEqual(liveCalls.slice(0,2).map(p=>p.checkin),[future,end]);
 assert(!JSON.stringify(plan).includes(liveSecret));
 assert.equal(context.normalizeLive({...inventory,sandbox:true},rooms,"EUR"),null);
 assert.equal(context.normalizeLive({...inventory,sandbox:undefined},rooms,"EUR"),null);
 assert.equal(context.normalizeLive(inventory,rooms,"USD").length,0);
 assert.equal((await call({action:"hotel-photos",id:"../../secrets"})).status,400);
 assert.deepEqual((await(await call({action:"hotel-photos",id:"lpValid"})).json()).photos,album.slice(0,8));
 const period=M.period("flex",future,shift(end,2));
 const draft={start:future,end:shift(end,2),stops:liveRequest.stages.map((s,i)=>({
  name:i===0?"Bordeaux":"La Rochelle",arrival:s.checkin,departure:s.checkout
 }))};
 assert.deepEqual(M.hotelDateOffsets({...period,mode:"exact"},draft),[0]);
 assert(!M.hotelDateOffsets(period,draft,{city:"Bordeaux",date:shift(future,1)}).includes(1));
 assert.deepEqual(M.hotelOccupancies(1,[3,7,10]),[{adults:1,children:[3,7,10]}]);
 assert.equal(M.liveHotelPlan(plan,liveRequest).legs[0].offers[0].name,"Hôtel disponible");
 assert.equal(M.liveHotelPlan(plan,{...liveRequest,offsets:[0]}),null);
 assert.equal(M.liveHotelPlan({...plan,observedAt:new Date(Date.now()-16*60000).toISOString()},liveRequest),null);
 assert.equal(M.liveHotelPlan({...plan,mode:"sandbox"},liveRequest),null);
 console.log("PASS: live search tries the original dates first, shifts every stage together, verifies a complete room offer and binds photos to the supplier hotel ID.");
 const already=liveCalls.length;
 quotaOffline=true;
 assert.equal((await(await makeInstance().call(liveRequest)).json()).status,"quota-unavailable");
 assert.equal((await(await call({action:"hotel-photos",id:"lpValid"})).json()).status,"quota-unavailable");
 assert.equal(liveCalls.length,already);assert.equal(photoCalls,1);
 quotaOffline=false;sharedUsed=0;liveMonthlyLimit="1";
 const pair=await Promise.all([makeInstance().call({action:"hotel-photos",id:"lpValid"}),makeInstance().call({action:"hotel-photos",id:"lpValid"})]);
 assert.deepEqual((await Promise.all(pair.map(r=>r.json()))).map(r=>r.status).sort(),["ok","quota-reached"]);
 assert.equal(sharedUsed,1);assert.equal(photoCalls,2);
 assert.equal((await(await makeInstance().call(liveRequest)).json()).status,"quota-reached");
 assert.equal(liveCalls.length,already);
 sharedUsed=0;liveMonthlyLimit="3";emptyRates=true;
 const stopped=await(await makeInstance().call(liveRequest)).json();
 assert.equal(stopped.status,"ok");assert.equal(stopped.offset,0);assert.equal(stopped.legs.length,2);
 assert.equal(stopped.limitReason,"quota-reached");assert.equal(liveCalls.length,already+2);
 sharedUsed=0;liveMonthlyLimit="100";
 const capped=await(await makeInstance().call(liveRequest)).json();
 assert.equal(capped.limitReason,"search-limit");assert.equal(capped.legs.length,2);assert.equal(sharedUsed,10);
 assert.equal(liveCalls.length,already+12);
 console.log("PASS: shared quota covers rates and photos across instances; insufficient or unavailable quota blocks supplier calls; search cap retains original results.");
})().catch(e=>{console.error(e);process.exitCode=1});
