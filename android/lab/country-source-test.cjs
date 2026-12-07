"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),{stripTypeScriptTypes}=require("node:module");
const source=fs.readFileSync(path.join(__dirname,"../../supabase/functions/evasion-location-search/index.ts"),"utf8");
let handler,upstreamCalls=0,enabled=true,userId="synthetic";
const context=vm.createContext({URL,URLSearchParams,Request,Response,AbortSignal,console,Deno:{serve(fn){handler=fn},env:{get:k=>k==="SUPABASE_URL"?"https://mock.invalid":"test-only"}},fetch:async(url)=>{
 const u=new URL(String(url));
 if(u.pathname==="/auth/v1/user")return Response.json({id:userId,is_anonymous:false});
 if(u.pathname==="/rest/v1/evasion_accounts")return Response.json([{enabled}]);
 upstreamCalls++;
 if(u.hostname==="query.wikidata.org"){
  assert(u.searchParams.get("query").includes('wdt:P297 "CO"'));
  return Response.json({results:{bindings:[{cityLabel:{value:"Bogotá"}},{cityLabel:{value:"Medellín"}}]}});
 }
 assert.equal(u.hostname,"geocoding-api.open-meteo.com");
 const name=u.searchParams.get("name");
 return Response.json({results:[{id:name==="Bogotá"?1:2,name,country:"Colombie",country_code:"CO",admin1:"",timezone:"America/Bogota",latitude:4.7,longitude:-74}]});
}});
vm.runInContext(stripTypeScriptTypes(source),context);
const request=(body,authenticated=true)=>new Request("https://mock.invalid/functions/v1/evasion-location-search",{method:"POST",headers:{...(authenticated?{Authorization:"Bearer fixture"}:{}),"Content-Type":"application/json",Origin:"https://appassets.androidplatform.net"},body:JSON.stringify(body)});
(async()=>{
 assert.equal((await handler(request({countryCode:"CO"},false))).status,401);
 enabled=false;assert.equal((await handler(request({countryCode:"CO"}))).status,403);enabled=true;
 assert.equal((await handler(request({countryCode:'CO" invalid'}))).status,400);assert.equal(upstreamCalls,0);
 const response=await handler(request({countryCode:"CO"})),data=await response.json();
 assert.equal(response.status,200);assert.deepEqual(data.results.map(x=>x.name),["Bogotá","Medellín"]);
 assert(data.results.every(x=>x.countryCode==="CO"&&x.timezone==="America/Bogota"&&x.currency==="COP"));
 assert.equal(data.source,"GeoNames via Open-Meteo");assert.equal(data.countrySource,"Wikidata");assert.equal(upstreamCalls,3);
 userId="legacy";
 const single=await handler(request({query:"Bogotá"})),legacy=await single.json();
 assert.equal(single.status,200);assert.equal(legacy.results[0].name,"Bogotá");assert.equal(legacy.source,"GeoNames via Open-Meteo");

 console.log("PASS: authenticated country search, bounded country code, country-matched cities with timezone and currency");
})().catch(e=>{console.error(e);process.exitCode=1});
