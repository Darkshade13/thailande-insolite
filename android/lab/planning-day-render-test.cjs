"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),{chromium}=require("playwright");
const root=path.join(__dirname,"../app/src/main/assets/lab");
const trip={id:"11111111-1111-4111-8111-111111111111",title:"Lisbonne",destination:"Lisbonne",date_mode:"exact",start_date:"2027-04-15",end_date:"2027-04-18",currency:"EUR",timezone:"Europe/Lisbon"};
const stage={id:"test-stage",name:"Lisbonne",position:0,arrival_date:trip.start_date,departure_date:trip.end_date,timezone:trip.timezone,currency:trip.currency};
const events=[
 {id:"visit",day:trip.start_date,title:"Visite du musée",kind:"activity",local_time:"13:30",notes:"Entrée côté cour"},
 {id:"transfer",day:trip.start_date,title:"Transfert depuis la gare",kind:"transport",local_time:"09:05:00"},
 {id:"market",day:"2027-04-16",title:"Marché du quartier",kind:"activity"},
 {id:"hotel",day:trip.start_date,end_day:trip.end_date,title:"Hôtel de test",kind:"hotel"}
].map(x=>({...x,destination_id:stage.id,confidence:"confirmed"}));
const options=process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE,args:["--no-sandbox"]}:{};
(async()=>{const browser=await chromium.launch(options);try{
 const page=await browser.newPage({viewport:{width:393,height:854},colorScheme:"dark"});
 await page.route("**/*",route=>{
  const u=new URL(route.request().url());if(u.origin!=="https://appassets.androidplatform.net"||!u.pathname.startsWith("/assets/lab/"))return route.abort();
  const file=path.join(root,u.pathname.split("/assets/lab/")[1]);
  if(file.endsWith("/auth.js"))return route.fulfill({contentType:"application/javascript",body:'globalThis.LabAuth={connected:()=>true,localAccountId:()=>"test-account",signIn:async()=>{},trips:async()=>['+JSON.stringify(trip)+'],destinations:async()=>['+JSON.stringify(stage)+'],reservationData:async()=>({events:'+JSON.stringify(events)+',sources:[]}),getPreferences:async()=>null,tripBudget:()=>new Promise((resolve,reject)=>{globalThis.failBudget=()=>reject(Error("Fixture budget indisponible"))}),destinationBrief:async()=>null,searchLocations:async()=>null};'});
  return fs.existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404});
 });
 await page.goto("https://appassets.androidplatform.net/assets/lab/index.html");
 await page.locator("input[type=email]").fill("fake@example.invalid");
 await page.locator("input[type=password]").fill("fixture");
 await page.getByRole("button",{name:"Se connecter",exact:true}).click();
 await page.locator(".journey-card").click();
 await page.getByRole("button",{name:"Mon voyage",exact:true}).click();
 await page.getByRole("heading",{name:"Fil de la journée",exact:true}).waitFor({timeout:5000});
 assert.equal(await page.locator(".planning-day-counter").textContent(),"Jour 1 / 4");
 assert.equal(await page.locator(".day-tile").count(),4);
 assert.deepEqual(await page.locator(".planning-timeline-row time").allTextContents(),["09:05","13:30"]);
 await page.getByText("Visite du musée",{exact:false}).first().click();
 await page.getByText("Entrée côté cour",{exact:true}).waitFor();
 await page.evaluate(()=>window.failBudget());
 await page.getByRole("button",{name:"Jour suivant ›",exact:true}).click();
 assert.equal(await page.locator(".planning-day-counter").textContent(),"Jour 2 / 4");
 await page.getByRole("heading",{name:"Horaires à confirmer",exact:true}).waitFor();
 await page.getByText("Marché du quartier",{exact:false}).first().waitFor();
 await page.getByRole("button",{name:"Toutes les réservations",exact:true}).click();
 assert.equal(await page.locator(".planning-navigation").isVisible(),false);
 await page.getByRole("button",{name:"Jour par jour",exact:true}).click();
 assert.equal(await page.locator(".planning-day-counter").textContent(),"Jour 2 / 4");
 await page.getByRole("button",{name:/dimanche 18 avril/}).click();
 await page.getByText("Départ de l’hôtel",{exact:true}).waitFor();
 console.log("PASS: saved trip day-by-day, chronological times, foldable cards, unstamped events and checkout, with a failing budget connection.");
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
