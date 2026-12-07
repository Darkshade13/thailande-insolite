"use strict";
const query=`SELECT ?city ?cityLabel ?population WHERE {
 ?country wdt:P297 "CO".
 ?city wdt:P17 ?country; wdt:P31 wd:Q515; wdt:P1082 ?population.
 SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,en". }
} ORDER BY DESC(?population) LIMIT 8`;
async function run(){
 const u=new URL("https://query.wikidata.org/sparql");u.search=new URLSearchParams({query,format:"json"}).toString();
 try{const response=await fetch(u,{headers:{Accept:"application/sparql-results+json","User-Agent":"EvasionLab/21.1 (https://github.com/Darkshade13/thailande-insolite; public-source-check)"},signal:AbortSignal.timeout(25000)});const body=await response.json();console.log("COUNTRY_SOURCE",JSON.stringify({status:response.status,results:(body.results?.bindings||[]).map(x=>x.cityLabel?.value)}));}catch(e){console.log("COUNTRY_SOURCE",JSON.stringify({error:e.message}))}
 for(const host of ["https://overpass.kumi.systems/api/interpreter","https://overpass.private.coffee/api/interpreter","https://overpass-api.de/api/interpreter"]){
  const u=new URL(host);u.search=new URLSearchParams({data:'[out:json][timeout:8];node["tourism"="hotel"](around:1500,44.8378,-0.5792);out 3;'}).toString();
  try{const r=await fetch(u,{headers:{Accept:"application/json","User-Agent":"EvasionLab/21.1 (https://github.com/Darkshade13/thailande-insolite; public-source-check)"},signal:AbortSignal.timeout(12000)});let j=null;if(r.ok)j=await r.json();console.log("HOTEL_SOURCE",JSON.stringify({host:u.hostname,status:r.status,count:j?.elements?.length||0}));}catch(e){console.log("HOTEL_SOURCE",JSON.stringify({host:u.hostname,error:e.message}))}
 }
}
run();
