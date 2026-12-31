"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const M=require("../app/src/main/assets/lab/model.js");
const source=fs.readFileSync(path.join(__dirname,"../app/src/main/assets/lab/cloud-ui.js"),"utf8");
async function verify(M,source,assert){
 const start=source.indexOf("   const cityExamples=new Map("),end=source.indexOf('   const picks=make("div"),durationWarning',start);
 assert(start>=0&&end>start,"summary source");
 const section=source.slice(start,end);
 const selection=source.slice(source.indexOf("   function select(d)",end),source.indexOf("   // Fare research",end));
 assert(!/\bguide\s*\(|\.intro\b|Wikipédia/.test(selection),"selected destination must not render encyclopedia prose");
 assert(!/\bguide\s*\(|\.intro\b|discoverPlaces\s*\(|mergeDesignerSources\s*\(/.test(section),"summary must have no article fallback");
 function node(tag,value=""){return {tag,value:String(value),children:[],isConnected:true,disabled:false,append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x;this.value=""},setAttribute(){},set textContent(v){this.value=String(v);this.children=[]},get textContent(){return this.value+this.children.map(x=>typeof x==="string"?x:x.textContent).join(" ")}}}
 const p={interests:[]},document={createTextNode:v=>String(v)},make=(tag,text)=>node(tag,text),button=(label,fn)=>Object.assign(node("button",label),{click:fn}),externalLink=(parent,label,href)=>{const a=Object.assign(node("a",label),{href});parent.append(a);return a};
 let response=null,fail=false,calls=0;
 const auth={localAccountId:()=>"test",discoverExperiences:async()=>{calls++;if(fail)throw Error("fixture offline");return response}};
 const {citySummary,cityExamples}=new Function("M","make","button","externalLink","auth","p","stage","document","queueTourism",section+";return {citySummary,cityExamples};")(M,make,button,externalLink,auth,p,3,document,(_priority,current,run)=>current()?run():Promise.reject(Error("cancelled")));
 assert(cityExamples.size===52,"catalog contains all 52 cities");
 const find=(name,country)=>M.destinationMatches(name).find(x=>M.cityIdentity(x.name)===M.cityIdentity(name)&&x.countryCode===country);
 let covered=0;
 for(const [key,examples] of cityExamples){
  const [country,name]=key.split("|"),loc=find(name,country);
  assert(loc,"catalog location "+key);
  for(const [interest,idea] of examples){
   p.interests=[interest];const summary=citySummary(loc),first=summary.children[0].textContent;
   assert(first.includes(idea),"personalized named activity missing: "+key+" "+interest);
   assert(!/Wikipédia|restent à documenter/.test(summary.textContent),"unexpected fallback: "+key);
  }
  covered++;
 }
 assert(covered===52,"52 cities rendered");assert(calls===0,"catalog must not consume provider quota");
 const tokyo=find("Tokyo","JP");p.interests=["shopping"];assert(citySummary(tokyo).children[0].textContent.includes("Ginza"),"shopping");
 p.interests=["culture"];assert(citySummary(tokyo).children[0].textContent.includes("Sensō-ji"),"culture");
 p.interests=["culture"];
 const loc={name:"Ville hors catalogue",tags:["culture"],countryCode:"CO",latitude:4.71,longitude:-74.07};
 const summary=citySummary(loc),lookup=summary.children.find(x=>x.tag==="button");
 assert(lookup,"unknown city lookup");
 const base={status:"ok",source:"OpenStreetMap",kind:"designer",radiusMeters:5000,latitude:loc.latitude,longitude:loc.longitude,observedAt:new Date().toISOString()};
 const museum={id:"node/1",title:"Musée de test",kind:"culture",tag:"museum",latitude:loc.latitude,longitude:loc.longitude,sourceUrl:"https://www.openstreetmap.org/node/1"};
 response={...base,places:[museum],intro:"WIKIPEDIA_FIXTURE"};
 await lookup.click();assert(summary.textContent.includes("Musée de test")&&summary.textContent.includes("correspond à tes envies"),"OSM result prioritized");
 assert(!summary.children[0].hidden&&summary.children[0].textContent.includes("culture"),"the reason stays visible after loading nearby places");
 assert(!summary.textContent.includes("WIKIPEDIA_FIXTURE"),"article ignored even with valid OSM payload");
 response={...base,source:"Wikipedia",places:[museum],intro:"WIKIPEDIA_FIXTURE"};await lookup.click();
 assert(/Aucun lieu touristique documenté|sources touristiques sont momentanément indisponibles/.test(summary.textContent)&&!summary.textContent.includes("Musée de test")&&!summary.textContent.includes("WIKIPEDIA_FIXTURE"),"non-OSM fallback blocked");
 response={...base,places:[{...museum,sourceUrl:"https://fr.wikipedia.org/wiki/Test"}]};await lookup.click();
 assert(/Aucun lieu touristique documenté|sources touristiques sont momentanément indisponibles/.test(summary.textContent),"wrong URL rejected");
 response={status:"limited",source:"OpenStreetMap",places:[]};await lookup.click();assert(summary.textContent.includes("Recherche limitée"),"rate limit");
 const structured={status:"ok",source:"Wikidata",kind:"highlights",radiusMeters:10000,latitude:loc.latitude,longitude:loc.longitude,observedAt:new Date().toISOString(),places:[{id:"Q123",title:"Musée documenté",tag:"museum",latitude:loc.latitude,longitude:loc.longitude,sourceUrl:"https://www.wikidata.org/wiki/Q123"}],intro:"WIKIPEDIA_FIXTURE"};
 response=structured;await lookup.click();assert(summary.textContent.includes("Musée documenté")&&!summary.textContent.includes("WIKIPEDIA_FIXTURE"),"structured independent fallback");
 response={...structured,places:[{...structured.places[0],sourceUrl:"https://fr.wikipedia.org/wiki/Test"}]};await lookup.click();assert(!summary.textContent.includes("Musée documenté"),"wrong Wikidata URL rejected");
 const abu=citySummary({name:"Abou Dabi",countryCode:"AE",latitude:24.45,longitude:54.37});assert(abu.textContent.includes("Louvre Abu Dhabi"),"Abu Dhabi editorial");
 const ajman=citySummary({name:"Ajman",countryCode:"AE",latitude:25.4,longitude:55.51});assert(ajman.textContent.includes("musée d’Ajman"),"Ajman editorial");
 assert(M.destinationPhoto("Abou Dabi")&&M.destinationPhoto("Abu Dhabi")&&M.destinationPhoto("Ajman"),"licensed photos");
 fail=true;await lookup.click();assert(summary.textContent.includes("sources touristiques sont momentanément indisponibles"),"offline fallback blocked");
 return {cities:covered,checks:"personalization, no article fallback, OSM results, invalid source/URL, rate limit, offline"};
}
verify(M,source,assert.ok).then(result=>console.log("PASS: "+result.cities+" city summaries; "+result.checks)).catch(e=>{console.error(e);process.exitCode=1});

// Drive the real scheduler with a fake clock and a deliberately held upstream response.
async function verifyTourismQueue(){
 const start=source.indexOf(" function createTourismQueue("),end=source.indexOf(" const queueTourism=",start);
 assert(start>=0&&end>start,"shared tourism scheduler");
 const makeQueue=new Function(source.slice(start,end)+";return createTourismQueue;")();
 let clock=0,active=0,slowComplete,valid=true;
 const timers=[],started=[];
 const enqueue=makeQueue(()=>clock,(run,delay)=>{timers.push({at:clock+delay,run});return timers.length});
 const flush=async()=>{for(let turn=0;turn<8;turn++)await Promise.resolve()};
 async function advance(to){
  for(;;){
   timers.sort((a,b)=>a.at-b.at);
   if(!timers.length||timers[0].at>to)break;
   const next=timers.shift();clock=next.at;void next.run();await flush();
  }
  clock=to;await flush();
 }
 const work=(label,slow=false)=>async()=>{
  assert.equal(++active,1,"provider requests must not overlap");
  started.push([label,clock]);
  try{if(slow)await new Promise(r=>{slowComplete=r});return label}
  finally{active--}
 };
 const first=enqueue(2,()=>true,work("slow highlight",true));
 await advance(0);
 const background=enqueue(2,()=>valid,work("obsolete city")).catch(e=>e.message);
 const readyBackground=enqueue(2,()=>true,work("other highlight"));
 const manual=enqueue(1,()=>true,work("manual lookup"));
 const itinerary=enqueue(0,()=>true,work("itinerary activities"));
 await advance(17000);
 assert.deepEqual(started,[["slow highlight",0]],"slow fallback stays exclusive after cooldown");
 valid=false;slowComplete();await flush();await advance(17000);
 assert.equal(await background,"Recherche annulée.");
 assert.equal(await itinerary,"itinerary activities");
 await advance(32999);assert.equal(started.length,2,"fast responses still honor the server cooldown");
 await advance(33000);assert.equal(await manual,"manual lookup");
 await advance(49000);assert.equal(await readyBackground,"other highlight");
 assert.equal(await first,"slow highlight");
 assert.deepEqual(started,[["slow highlight",0],["itinerary activities",17000],["manual lookup",33000],["other highlight",49000]]);
 const failure=enqueue(1,()=>true,()=>{throw Error("fixture unavailable")}).catch(e=>e.message);
 const afterFailure=enqueue(0,()=>true,work("after failure"));
 await advance(65000);assert.equal(await afterFailure,"after failure");
 await advance(81000);assert.equal(await failure,"fixture unavailable");
 const recovered=enqueue(0,()=>true,work("queue recovers"));
 await advance(97000);assert.equal(await recovered,"queue recovers");
 console.log("PASS: slow source, priority, cooldown, stale guards and error recovery");
}
verifyTourismQueue().catch(e=>{console.error(e);process.exitCode=1});
