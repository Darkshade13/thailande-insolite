"use strict";
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),{stripTypeScriptTypes}=require("node:module");
const source=fs.readFileSync(path.join(__dirname,"../../supabase/functions/evasion-destination-brief/index.ts"),"utf8");
const ctx=vm.createContext({URL,URLSearchParams,Response,Request,AbortSignal,Uint8Array,btoa,Deno:{serve(){}},console,fetch});
vm.runInContext(stripTypeScriptTypes(source),ctx);
const cities=[["Tartu","EE",58.378,26.729],["Plovdiv","BG",42.135,24.745],["Mostar","BA",43.344,17.807],["Las Vegas","US",36.1699,-115.1398]];
(async()=>{for(const [city,code,lat,lon] of cities){let fallback=null,normal=null;try{fallback=await ctx.independentPhoto(city,code)}catch(e){console.warn("Live independent provider:",city,e.message)}try{normal=await ctx.lookup(city,"city",code,lat,lon)}catch(e){console.warn("Live combined lookup:",city,e.message)}console.log("LIVE",city,JSON.stringify({openverse:fallback?{title:fallback.name,source:fallback.file,license:fallback.license}:null,combined:normal?.photo?{title:normal.photo.name,source:normal.photo.file,license:normal.photo.license}:null,manualRequired:!normal?.photo}));}})().catch(e=>{console.error(e);process.exitCode=1});
