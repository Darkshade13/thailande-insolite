"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const {stripTypeScriptTypes}=require("node:module");
const source=fs.readFileSync(require("node:path").join(__dirname,"../../supabase/functions/evasion-destination-brief/index.ts"),"utf8");
const ctx=vm.createContext({URL,URLSearchParams,Response,Request,AbortSignal,Uint8Array,btoa,Deno:{serve(){}},console});
vm.runInContext(stripTypeScriptTypes(source),ctx);
const original="https://thumb.wikimedia.org/wikipedia/commons/thumb/4/49/photo.jpg/960px-photo.jpg";
const tracked=original+"?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail";
assert.equal(ctx.safePhotoUrl(tracked).href,original);
assert.equal(ctx.safePhotoUrl(original).href,original);
for(const value of [
 original+"?redirect=https://example.com/",
 original+"?utm_source=commons.wikimedia.org&unexpected=x",
 original+"#fragment",
 original.replace("thumb.wikimedia.org","example.com"),
 original.replace("thumb.wikimedia.org","thumb.wikimedia.org.example.com"),
 original.replace("thumb.wikimedia.org","test@thumb.wikimedia.org"),
 original.replace("thumb.wikimedia.org","thumb.wikimedia.org:8080"),
 original.replace("/wikipedia/commons/","/other/"),
 original.replace("https:","http:")
])assert.equal(ctx.safePhotoUrl(value),null,value);
console.log("Destination photo URL regression tests OK");

const cities=[["Tartu","EE","Estonia",58.378,26.729],["Plovdiv","BG","Bulgaria",42.135,24.745],["Mostar","BA","Bosnia and Herzegovina",43.344,17.807]];
const photo=(name,country)=>({source:"flickr",provider:"flickr",mature:false,category:"photograph",title:name+", "+country+" — historic center",creator:"Test photographer",license:"by-sa",license_version:"4.0",license_url:"https://creativecommons.org/licenses/by-sa/4.0/",foreign_landing_url:"https://www.flickr.com/photos/test/12345/",url:"https://live.staticflickr.com/1234/12345_abc123.jpg",tags:[]});
for(const [name,code,country] of cities){
 const p=photo(name,country),result=ctx.openverseCandidate(p,name,code);assert(result,name);assert.equal(result.provider,"openverse");assert.equal(result.asset,"https://live.staticflickr.com/1234/12345_abc123_z.jpg");assert.equal(result.verification,"city-country-metadata");
 for(const bad of [{...p,title:name+", Canada"},{...p,title:"New "+name+" airport, "+country},{...p,license:"by-nc"},{...p,license_url:"https://evil.example/"},{...p,foreign_landing_url:"https://www.flickr.com/photos/test/9999/"},{...p,url:"https://live.staticflickr.com.evil.example/1234/12345_abc123.jpg"},{...p,url:p.url+"?x=y"},{...p,mature:true},{...p,source:"wikimedia"}])assert.equal(ctx.openverseCandidate(bad,name,code),null,JSON.stringify(bad));
}
// Regression: a real live Openverse result had the correct Mostar location but showed a waitress.
const mostar=photo("Mostar","Bosnia and Herzegovina");
assert.equal(ctx.openverseCandidate({...mostar,title:"Waitress - Mostar - Bosnia and Herzegovina",tags:[{name:"street"}]},"Mostar","BA"),null);
assert.equal(ctx.openverseCandidate({...mostar,title:"Mostar - Bosnia and Herzegovina"},"Mostar","BA"),null);
assert(ctx.openverseCandidate({...mostar,title:"Mostar Old Town Panorama - Bosnia and Herzegovina"},"Mostar","BA"));
assert(ctx.openverseCandidate({...mostar,title:"Mostar - Bosnia and Herzegovina",tags:[{name:"historic center"}]},"Mostar","BA"));
console.log("PASS: real Mostar waitress regression; scenic metadata required");
const bytes=new Uint8Array(120);bytes.set([255,216,255]);
let calls=[];
ctx.fetch=async (u,o)=>{const url=new URL(u);calls.push(url.hostname);assert.equal(o.redirect,"error");if(url.hostname==="fr.wikipedia.org")return Response.json({query:{pages:[{missing:true}]}});if(url.hostname==="api.openverse.org"){const q=url.searchParams.get("q");const city=cities.find(([name])=>q.startsWith(name+" "));return Response.json({results:city?[photo(city[0],city[2])]:[]})}if(url.hostname==="live.staticflickr.com")return new Response(bytes,{headers:{"Content-Type":"image/jpeg"}});throw Error("Unexpected host "+url.hostname)};
(async()=>{for(const [name,code,,lat,lon] of cities){const result=await ctx.lookup(name,"city",code,lat,lon);assert.equal(result.status,"photo_only",name);assert.equal(result.photo.provider,"openverse");assert(result.photo.data.startsWith("data:image/jpeg;base64,"))}assert.equal((await ctx.lookup("Ville inconnue","city","FR",45,2)).status,"unavailable");assert(calls.includes("api.openverse.org"));console.log("PASS: Openverse fallback for Tartu, Plovdiv and Mostar with simulated provider responses; no false picture when unavailable")})().catch(e=>{console.error(e);process.exitCode=1});

;(async()=>{const isolated=vm.createContext({URL,URLSearchParams,Response,Request,AbortSignal,Uint8Array,btoa,Deno:{serve(){}},console});vm.runInContext(stripTypeScriptTypes(source),isolated);let photoCalls=0;isolated.fetch=async(u)=>{const url=new URL(u);assert.equal(url.hostname,"fr.wikipedia.org");assert.equal(url.searchParams.get("pageids"),"123");return Response.json({query:{pages:[{pageid:123,title:"Musée de test",coordinates:[{lat:44.84,lon:-.58}],pageimage:"Test.jpg",pageprops:{}}]}})};isolated.photograph=async(file,width)=>{photoCalls++;assert.equal(file,"Test.jpg");assert.equal(width,"640");return {name:"Test.jpg"}};assert.equal((await isolated.placeArticlePhoto("Musée de test",44.84,-.58,"fr","123")).status,"photo_only");assert.equal((await isolated.placeArticlePhoto("Autre musée",44.84,-.58,"fr","123")).status,"unavailable");assert.equal((await isolated.placeArticlePhoto("Musée de test",45,-.58,"fr","123")).status,"unavailable");assert.equal(photoCalls,1);console.log("PASS: place photograph requires matching article ID, title and coordinates; no unrelated image")})().catch(e=>{console.error(e);process.exitCode=1});

assert.equal(ctx.scenicCoverScore({name:"San Sebastian fishing nets",width:1280,height:720,qualityMark:true}),-1);
assert.equal(ctx.scenicCoverScore({name:"San Sebastián - filets de pêche",width:1280,height:720}),-1);
assert.equal(ctx.scenicCoverScore({name:"Dubai satellite map",width:1280,height:720}),-1);
assert.equal(ctx.scenicCoverScore({name:"Florence panorama",width:400,height:225}),-1);
assert(ctx.scenicCoverScore({name:"Florence skyline at sunset",width:1280,height:720})>ctx.scenicCoverScore({name:"Florence",width:1280,height:720,qualityMark:true}));
console.log("PASS: scenic cover selection rejects irrelevant fishing gear, satellite maps and small photographs");
