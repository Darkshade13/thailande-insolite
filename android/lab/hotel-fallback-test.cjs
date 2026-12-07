"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),{stripTypeScriptTypes}=require("node:module"),M=require("../app/src/main/assets/lab/model.js");
const source=fs.readFileSync(path.join(__dirname,"../../supabase/functions/evasion-experience-discovery/index.ts"),"utf8");
const loc=M.exactCity({name:"Bordeaux"});let handler,providerCalls=0;
const context=vm.createContext({URL,URLSearchParams,Request,Response,AbortSignal,console,Deno:{serve(fn){handler=fn},env:{get:k=>k==="SUPABASE_URL"?"https://mock.invalid":"test-only"}},fetch:async(url)=>{
 const u=new URL(String(url));if(u.pathname==="/auth/v1/user")return Response.json({id:"synthetic",is_anonymous:false});
 if(u.pathname==="/rest/v1/evasion_accounts")return Response.json([{enabled:true}]);
 providerCalls++;const query=u.searchParams.get("data")||"";
 if(providerCalls<=4)return new Response("unavailable",{status:503});
 assert.equal(u.hostname,"overpass.private.coffee");
 assert(query.includes('tourism')&&!query.includes('archaeological_site'));
 return Response.json({elements:[{type:"node",id:12,lat:loc.latitude,lon:loc.longitude,tags:{name:"Hotel test",tourism:"hotel"}}]});
}});
vm.runInContext(stripTypeScriptTypes(source),context);
(async()=>{const req=new Request("https://mock.invalid/functions/v1/evasion-experience-discovery",{method:"POST",headers:{Authorization:"Bearer fixture","Content-Type":"application/json",Origin:"https://appassets.androidplatform.net"},body:JSON.stringify({latitude:loc.latitude,longitude:loc.longitude,kind:"designer"})});
 const response=await handler(req),raw=await response.json(),found=M.mergeDesignerSources(raw,null,loc,{interests:[]});
 assert.equal(raw.status,"ok");assert.equal(raw.partial,true);assert.equal(found.partial,true);assert.equal(found.hotels.length,1);assert.equal(found.hotels[0].title,"Hotel test");assert.equal(providerCalls,5);
 console.log("PASS: lightweight hotel search on provider failure, partial results identified");
})().catch(e=>{console.error(e);process.exitCode=1});
