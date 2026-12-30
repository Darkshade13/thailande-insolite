"use strict";
// Run with a real, small JPEG (e.g. extracted from the Lab APK's photos directory).
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const {stripTypeScriptTypes}=require("node:module");
const image=fs.readFileSync(process.argv[2]);
const source=fs.readFileSync(require("node:path").join(__dirname,"../../supabase/functions/evasion-destination-brief/index.ts"),"utf8");
const nativeNow=Date.now();
let clock=nativeNow,attempt=0,handler;
const requests=[];
const thumb="https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Alicante_panorama.jpg/500px-Alicante_panorama.jpg", full="https://upload.wikimedia.org/wikipedia/commons/a/ab/Alicante_panorama.jpg", redirected=new URL(thumb);redirected.hostname="thumb.wikimedia.org";
const respond=v=>Response.json(v);
const mock=async v=>{
  const u=new URL(v);requests.push(u.href);
  if(u.hostname==="test.invalid"){
    if(u.pathname==="/auth/v1/user")return respond({id:"test-account"});
    if(u.pathname==="/rest/v1/evasion_accounts")return respond([{enabled:true}]);
  }
  if(u.hostname==="fr.wikipedia.org")return respond({query:{pages:[{title:"Alicante",extract:"Description de test",pageimage:"Alicante_panorama.jpg",coordinates:[{lat:38.345,lon:-0.481}]}]}});
  if(u.hostname==="commons.wikimedia.org")return respond({query:{pages:[{title:"File:Alicante_panorama.jpg",imageinfo:[{width:1200,height:720,mime:"image/jpeg",thumburl:thumb,url:full,extmetadata:{Artist:{value:"Auteur de test"},LicenseShortName:{value:"CC BY 4.0"},LicenseUrl:{value:"https://creativecommons.org/licenses/by/4.0/"}}}]}]}});
  if(u.href===thumb)return attempt===0?new Response(null,{status:503}):new Response(null,{status:302,headers:{location:redirected.href}});
  if(u.href===redirected.href&&attempt===1)return new Response(image,{headers:{"content-type":"image/jpeg"}});
  if(u.href===full)return new Response(null,{status:503});
  throw Error("Unexpected URL: "+u.href);
};
class Clock extends Date{static now(){return clock}}
vm.runInNewContext(stripTypeScriptTypes(source),{URL,URLSearchParams,Response,AbortSignal,Uint8Array,btoa,Date:Clock,fetch:mock,Deno:{serve:fn=>handler=fn,env:{get:k=>k==="SUPABASE_URL"?"https://test.invalid":"test"}}});
const get=()=>handler(new Request("https://test.invalid/functions/v1/evasion-destination-brief",{method:"POST",headers:{Authorization:"Bearer test",Origin:"https://appassets.androidplatform.net"},body:JSON.stringify({name:"Alicante",kind:"city",countryCode:"ES",latitude:38.345,longitude:-0.481})}));
(async()=>{
 let r=await (await get()).json();assert.equal(r.status,"ok");assert.equal(r.photo,null);
 assert.equal(requests.filter(u=>u===thumb).length,1);
 clock+=2000;attempt=1;
 r=await (await get()).json();assert.equal(r.status,"ok");
 assert(r.photo,"The simulated panorama meets the city cover requirements.");
 assert.equal(requests.filter(u=>u===redirected.href).length,1);
 assert.deepEqual(Buffer.from(r.photo.data.split(",")[1],"base64"),image);
 assert.equal(requests.filter(u=>u===thumb).length,2);
 clock+=2000;
 const cached=await (await get()).json();
 assert.deepEqual(cached.photo,r.photo);
 assert.equal(requests.filter(u=>u===thumb).length,2);
 console.log("PASS: missing photo is not cached; retry follows an approved redirect and returns exact bytes of a real JPEG; successful photo is cached.");
})().catch(err=>{console.error(err);process.exitCode=1});
