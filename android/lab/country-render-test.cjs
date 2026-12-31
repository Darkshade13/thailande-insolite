"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),{chromium}=require("playwright");
const root=path.join(__dirname,"../app/src/main/assets/lab"),source=fs.readFileSync(path.join(root,"cloud-ui.js"),"utf8");
const start=source.indexOf('   const pageSize=8,endOfProposals='),end=source.indexOf('\n   const live=make("section")',start);
assert(start>=0&&end>start);
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE,args:["--no-sandbox"]}:{})});
 try{
  const page=await browser.newPage();
  await page.setContent("<main><div id='cards'></div></main>");
  await page.addScriptTag({path:path.join(root,"model.js")});
  const setup=`const M=LabModel,cards=document.querySelector("#cards"),requestedCountry=M.countryChoice("Colombie"),ideas=[],p={interests:[],pace:"balanced"},nights=10;let stage=3;
  const severalCountries=false,displayed=[],candidates=[],countryToSearch=requestedCountry,internationalIdeas=[],singleStay=true,country=requestedCountry,fixedCountry=true,v={destinationMode:"known"},cityKey=city=>M.cityIdentity(city.name)+"|"+city.countryCode;
  const withMatches=city=>({...city,matched:[],score:0}),recommendCountryCity=()=>{};
  const make=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e},button=(text,action)=>{const b=make("button",text);b.onclick=action;return b},addCard=(city,parent)=>{const el=document.createElement("p");el.textContent=city.name;parent.append(el);displayed.push(city)};
  const auth={searchCountryCities:async code=>({source:"GeoNames via Open-Meteo",observedAt:new Date().toISOString(),results:[
   {id:"1",name:"Bogotá",country:"Colombie",countryCode:code,region:"",timezone:"America/Bogota",currency:"COP",latitude:4.7,longitude:-74},
   {id:"2",name:"Medellín",country:"Colombie",countryCode:code,region:"",timezone:"America/Bogota",currency:"COP",latitude:6.25,longitude:-75.5}
  ]})};
  `+source.slice(start,end)+`
  window.getCountryCities=()=>displayed;
  `;
  await page.addScriptTag({content:setup});
  await page.getByText("Bogotá",{exact:true}).waitFor();await page.getByText("Medellín",{exact:true}).waitFor();
  const result=await page.evaluate(()=>window.getCountryCities().map(x=>({name:x.name,countryCode:x.countryCode,currency:x.currency})));
  assert.deepEqual(result,[{name:"Bogotá",countryCode:"CO",currency:"COP"},{name:"Medellín",countryCode:"CO",currency:"COP"}]);
  const suggestions=await page.evaluate(()=>LabModel.itinerarySuggestions(window.getCountryCities()[0],{pace:"balanced",interests:[]},10,window.getCountryCities()).map(x=>x.name));
  assert.deepEqual(suggestions,["Medellín"]);
  console.log("PASS: country lookup renders sourced cities and carries them into itinerary suggestions");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
