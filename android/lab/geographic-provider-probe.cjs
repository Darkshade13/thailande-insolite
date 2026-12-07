"use strict";
const query=`SELECT ?city ?cityLabel ?population ?capital WHERE {
 ?country wdt:P297 "CO".
 { { ?country wdt:P36 ?city. BIND(1 AS ?capital) } UNION { ?city wdt:P17 ?country; wdt:P31 wd:Q515. BIND(0 AS ?capital) } }
 OPTIONAL { ?city wdt:P1082 ?population. }
 SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,en". }
} ORDER BY DESC(?capital) DESC(?population) LIMIT 30`;
async function run(){
 const u=new URL("https://query.wikidata.org/sparql");u.search=new URLSearchParams({query,format:"json"}).toString();
 try{const response=await fetch(u,{headers:{Accept:"application/sparql-results+json","User-Agent":"EvasionLab/21.1 (https://github.com/Darkshade13/thailande-insolite; public-source-check)"},signal:AbortSignal.timeout(25000)});const body=await response.json();const names=[...new Set((body.results?.bindings||[]).map(x=>x.cityLabel?.value).filter(x=>x&&!/^Q[0-9]+$/.test(x)))].slice(0,8);
 console.log("COUNTRY_SOURCE",JSON.stringify({status:response.status,results:names}));
 const lookup=await Promise.all(names.map(async name=>{try{const u=new URL("https://geocoding-api.open-meteo.com/v1/search");u.search=new URLSearchParams({name,count:"10",language:"fr",format:"json"}).toString();const r=await fetch(u,{signal:AbortSignal.timeout(8000)});const body=await r.json();return (body.results||[]).filter(x=>x.country_code==="CO"&&x.name?.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()===name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()).slice(0,1).map(x=>({name:x.name,timezone:x.timezone}))[0]||null}catch{return null}}));
 console.log("COUNTRY_GEOCODING",JSON.stringify(lookup.filter(Boolean)));}catch(e){console.log("COUNTRY_SOURCE",JSON.stringify({error:e.message}))}
 try{
  const hotelsQuery=`SELECT DISTINCT ?hotel ?hotelLabel ?location WHERE {
   SERVICE wikibase:around { ?hotel wdt:P625 ?location. bd:serviceParam wikibase:center "Point(-0.5792 44.8378)"^^geo:wktLiteral; wikibase:radius "5". }
   ?hotel wdt:P31 wd:Q27686.
   SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,en". }
  } LIMIT 12`;
  const address=new URL("https://query.wikidata.org/sparql");address.search=new URLSearchParams({query:hotelsQuery,format:"json"}).toString();
  const response=await fetch(address,{headers:{Accept:"application/sparql-results+json","User-Agent":"EvasionLab/21.1 (https://github.com/Darkshade13/thailande-insolite; hotel-source-check)"},signal:AbortSignal.timeout(18000)});
  const body=await response.json();console.log("WIKIDATA_HOTELS",JSON.stringify({status:response.status,results:(body.results?.bindings||[]).map(x=>({name:x.hotelLabel?.value,position:x.location?.value}))}));
 }catch(e){console.log("WIKIDATA_HOTELS",JSON.stringify({error:e.message}))}
 for(const host of ["https://overpass.kumi.systems/api/interpreter","https://overpass.private.coffee/api/interpreter","https://overpass-api.de/api/interpreter"]){
  const u=new URL(host);u.search=new URLSearchParams({data:'[out:json][timeout:8];node["tourism"="hotel"](around:1500,44.8378,-0.5792);out 3;'}).toString();
  try{const r=await fetch(u,{headers:{Accept:"application/json","User-Agent":"EvasionLab/21.1 (https://github.com/Darkshade13/thailande-insolite; public-source-check)"},signal:AbortSignal.timeout(12000)});let j=null;if(r.ok)j=await r.json();console.log("HOTEL_SOURCE",JSON.stringify({host:u.hostname,status:r.status,count:j?.elements?.length||0}));}catch(e){console.log("HOTEL_SOURCE",JSON.stringify({host:u.hostname,error:e.message}))}
 }
}
run();
