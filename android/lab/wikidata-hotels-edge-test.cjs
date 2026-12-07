"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),{stripTypeScriptTypes}=require("node:module"),M=require("../app/src/main/assets/lab/model.js");
const source=fs.readFileSync(path.join(__dirname,"../../supabase/functions/evasion-wikidata-hotels/index.ts"),"utf8"),loc=M.exactCity({name:"Bordeaux"});
let handler,providerCalls=0,enabled=true;
const context=vm.createContext({URL,URLSearchParams,Request,Response,AbortSignal,console,Deno:{serve(fn){handler=fn},env:{get:k=>k==="SUPABASE_URL"?"https://mock.invalid":"test-only"}},fetch:async(url)=>{
 const u=new URL(String(url));if(u.pathname==="/auth/v1/user")return Response.json({id:"synthetic",is_anonymous:false});
 if(u.pathname==="/rest/v1/evasion_accounts")return Response.json([{enabled}]);
 providerCalls++;assert.equal(u.hostname,"query.wikidata.org");assert(u.searchParams.get("query").includes("wdt:P3999"));
 const binding=(id,name,coord)=>({hotel:{value:id},hotelLabel:{value:name},location:{value:coord}});
 return Response.json({results:{bindings:[
  binding("http://www.wikidata.org/entity/Q123","Hôtel documenté","Point(-0.5792 44.8378)"),
  binding("http://evil.invalid/Q999","Hôtel invalide","Point(-0.5792 44.8378)"),
  binding("http://www.wikidata.org/entity/Q456","Hôtel lointain","Point(20 30)")
 ]}});
}});
vm.runInContext(stripTypeScriptTypes(source),context);
const req=(body,authenticated=true)=>new Request("https://mock.invalid/functions/v1/evasion-wikidata-hotels",{method:"POST",headers:{...(authenticated?{Authorization:"Bearer fixture"}:{}),"Content-Type":"application/json",Origin:"https://appassets.androidplatform.net"},body:JSON.stringify(body)});
(async()=>{
 assert.equal((await handler(req({latitude:loc.latitude,longitude:loc.longitude},false))).status,401);
 enabled=false;assert.equal((await handler(req({latitude:loc.latitude,longitude:loc.longitude}))).status,403);enabled=true;
 assert.equal((await handler(req({latitude:999,longitude:0}))).status,400);assert.equal(providerCalls,0);
 const response=await handler(req({latitude:loc.latitude,longitude:loc.longitude})),raw=await response.json();
 assert.equal(response.status,200);assert.equal(raw.status,"ok");assert.equal(raw.places.length,2);
 const hotels=M.normalizeWikidataHotels(raw,loc);assert.equal(hotels.length,1);assert.equal(hotels[0].title,"Hôtel documenté");assert.equal(hotels[0].needsCurrentCheck,true);
 const merged=M.mergeDesignerSources(null,null,loc,{interests:[]},Date.now(),raw);assert.equal(merged.status,"ok");assert.equal(merged.partial,true);assert.equal(merged.hotels[0].source,"Wikidata");
 assert.equal(M.designerAutoChoice({...loc,nights:3},merged,{interests:[]}).hotel,null);
 const draft=M.designerDrafts([{...loc,nights:3}],[{hotel:hotels[0],activities:[]}],{},()=>"draft");
 assert.equal(draft.length,1);assert(draft[0].notes.includes("Wikidata (CC0)"));assert(draft[0].notes.includes("Tarif, disponibilité et horaires non vérifiés."));
 assert.equal((await handler(req({latitude:loc.latitude,longitude:loc.longitude}))).status,200);assert.equal(providerCalls,1);
 console.log("PASS: authenticated Wikidata hotel discovery, validation, caching, partial and unconfirmed results");
})().catch(e=>{console.error(e);process.exitCode=1});
