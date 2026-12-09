"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),{chromium}=require("playwright");
const root=path.join(__dirname,"../app/src/main/assets/lab");
const java=fs.readFileSync(path.join(__dirname,"../app/src/main/java/fr/evasion/carnet/MainActivity.java"),"utf8");
const native=java.split("\n").find(x=>x.includes('if(("POST".equals(m)&&'));
assert(native);
for(const method of ['POST','OPTIONS']){
 const allow=native.split('"'+method+'".equals(m)&&')[1].split(/\|\|\("(?:GET|OPTIONS)"\.equals\(m\)/)[0];
 assert(allow.includes('"/functions/v1/evasion-wikidata-hotels".equals(p)'),method);
}
const cities=[
 {name:"Bogotá",id:"1",latitude:4.71,longitude:-74.07},
 {name:"Cali",id:"2",latitude:3.45,longitude:-76.53},
 {name:"Popayán",id:"3",latitude:2.44,longitude:-76.62}
].map(x=>({...x,country:"Colombie",countryCode:"CO",region:"",timezone:"America/Bogota",currency:"COP"}));
const fake={
 connected:()=>true,localAccountId:()=>"test-account",signIn:async()=>{},trips:async()=>[],
 searchCountryCities:async()=>({source:"GeoNames via Open-Meteo",observedAt:new Date().toISOString(),results:CITIES.slice(0,2)}),
 searchLocations:async q=>({source:"GeoNames via Open-Meteo",observedAt:new Date().toISOString(),results:CITIES.filter(x=>x.name===q)}),
 travelAdvice:async()=>null,seasonalContext:async()=>null,destinationBrief:async()=>null,
 roadRoute:async()=>null,discoverExperiences:async()=>null,discoverPlaces:async()=>null,
 discoverWikidataHotels:async(latitude,longitude)=>({status:"ok",source:"Wikidata",latitude,longitude,radiusMeters:5000,observedAt:new Date().toISOString(),places:[{id:"Q123",title:"Hôtel documenté (fixture)",latitude,longitude,sourceUrl:"https://www.wikidata.org/wiki/Q123"}]})
};
async function checkUnsupportedBudgetCurrency(page){
 await page.goto("https://appassets.androidplatform.net/assets/lab/index.html");
 await page.locator("input[type=email]").fill("fake@example.invalid");
 await page.locator("input[type=password]").fill("fixture");
 await page.getByRole("button",{name:"Se connecter",exact:true}).click();
 await page.getByRole("button",{name:"Créer un voyage",exact:true}).click();
 await page.getByLabel("Où rêves-tu de partir ?").fill("Tokyo");
 await page.getByRole("button",{name:"Tokyo · Japon",exact:true}).click();
 await page.getByRole("button",{name:"Par mois",exact:true}).click();
 await page.getByLabel("Premier mois possible").fill("2099-01");
 await page.getByRole("button",{name:"Continuer · personnaliser",exact:true}).click();
 await page.getByLabel("D’où pars-tu ?").fill("Toulouse");
 const budget=page.getByLabel("Budget total pour tous les voyageurs (facultatif)");
 const currency=page.getByRole("textbox",{name:"Devise du budget",exact:true});
 await budget.fill("120000");
 await currency.fill("JPY");

 async function openRoute(){
  await page.getByRole("button",{name:"Voir les propositions",exact:true}).click();
  await page.getByRole("button",{name:"Continuer · mon itinéraire",exact:true}).click();
 }
 await openRoute();
 const estimate=page.locator(".itinerary-budget");
 const allocation=page.locator(".itinerary-budget-allocation");
 const amount=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"JPY"}).format(120000);
 assert(await estimate.getByText("Fourchette indicative indisponible en JPY. Elle est calculée en EUR.",{exact:true}).isVisible());
 assert.equal(await estimate.locator("strong").count(),0);
 assert(await allocation.getByText("Budget indiqué · "+amount,{exact:true}).isVisible());
 await page.getByRole("button",{name:"Modifier mes préférences",exact:true}).click();
 assert.equal(await budget.inputValue(),"120000");
 assert.equal(await currency.inputValue(),"JPY");
 await currency.fill("EUR");
 await openRoute();
 assert(await estimate.locator("strong").isVisible());
 assert(await allocation.getByText("Disponible pour les étapes",{exact:false}).isVisible());
 console.log("PASS: itinerary explains the JPY limitation, preserves the manual amount and shows the EUR range again.");
}
(async()=>{
 const options=process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE,args:["--no-sandbox"]}:{};
 const browser=await chromium.launch(options);
 try{
  const page=await browser.newPage({viewport:{width:412,height:915}});
  page.on("pageerror",e=>console.error(e.message));
  await page.route("**/*",route=>{
   const u=new URL(route.request().url());if(u.origin!=="https://appassets.androidplatform.net"||!u.pathname.startsWith("/assets/lab/"))return route.abort();
   const f=path.join(root,u.pathname.split("/assets/lab/")[1]);
   if(f.endsWith("/auth.js"))return route.fulfill({contentType:"application/javascript",body:"const CITIES="+JSON.stringify(cities)+";globalThis.LabAuth={"+Object.entries(fake).map(([k,v])=>k+":"+v.toString()).join(",")+"};"});
   return fs.existsSync(f)?route.fulfill({path:f}):route.fulfill({status:404});
  });
  await checkUnsupportedBudgetCurrency(page);
  await page.goto("https://appassets.androidplatform.net/assets/lab/index.html");
  await page.locator("input[type=email]").fill("fake@example.invalid");
  await page.locator("input[type=password]").fill("fixture");
  await page.getByRole("button",{name:"Se connecter",exact:true}).click();
  await page.getByRole("button",{name:"Créer un voyage",exact:true}).click();
  assert.equal(await page.getByText("Autres villes à inclure dans ce voyage",{exact:false}).count(),0);
  await page.getByLabel("Où rêves-tu de partir ?").fill("Colombie");
  await page.getByRole("button",{name:/Colombie · Pays/}).click();
  await page.getByRole("button",{name:"Par mois",exact:true}).click();
  await page.getByLabel("Premier mois possible").fill("2099-01");
  await page.getByLabel("Dernier mois possible").fill("2099-02");
  await page.getByLabel("Durée souhaitée (nuits)").fill("12");
  await page.getByRole("button",{name:"Continuer · personnaliser",exact:true}).click();
  await page.getByRole("button",{name:"Voir les propositions",exact:true}).click();
  for(const name of ["Bogotá","Cali"])await page.getByRole("button",{name:"Choisir "+name,exact:true}).click();
  await page.getByLabel("Nom de ville",{exact:true}).fill("Popayán");
  await page.getByRole("button",{name:"Rechercher",exact:true}).click();
  await page.getByRole("button",{name:"Choisir Popayán",exact:true}).click();
  assert.deepEqual(await page.locator(".selected-city-list button").allTextContents(),["1. Bogotá · Retirer","2. Cali · Retirer","3. Popayán · Retirer"]);
  await page.getByRole("button",{name:"3. Popayán · Retirer",exact:true}).click();
  await page.getByRole("button",{name:"Choisir Popayán",exact:true}).click();
  await page.getByRole("button",{name:"Continuer · mon itinéraire",exact:true}).click();
  assert.deepEqual(await page.locator(".route-timeline .route-node strong").allTextContents(),["Bogotá","Cali","Popayán"]);
  await page.getByRole("checkbox",{name:/J’ai pris connaissance des avertissements/}).check();
  await page.getByRole("button",{name:"Valider cet itinéraire et lancer les recherches",exact:true}).click();
  const first=page.locator(".designer-stage").first();
  await first.getByText("Hôtel documenté (fixture)",{exact:true}).waitFor();
  await first.getByRole("button",{name:"Retenir cet hôtel",exact:true}).click();
  await page.locator(".designer-programme").getByText("Hébergement proposé · Hôtel documenté (fixture)",{exact:true}).waitFor();
  console.log("PASS: Colombia multi-city and manual lookup, itinerary, Android route definitions and fallback hotel selection in the live application UI with simulated services.");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
