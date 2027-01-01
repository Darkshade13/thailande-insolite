"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),{chromium}=require("playwright");
const root=path.join(__dirname,"../app/src/main/assets/lab");
const trip={id:"11111111-1111-4111-8111-111111111111",title:"Lisbonne",destination:"Lisbonne",date_mode:"exact",start_date:"2027-04-15",end_date:"2027-04-18",currency:"EUR",timezone:"Europe/Lisbon"};
const flexible=process.env.QA_FLEX==="1";
if(flexible)Object.assign(trip,{date_mode:"month",start_date:null,end_date:null,window_start:"2028-07-01",window_end:"2028-07-31"});
const stage={id:"test-stage",name:"Lisbonne",position:0,arrival_date:trip.start_date,departure_date:trip.end_date,timezone:trip.timezone,currency:trip.currency};
const events=[
 {id:"visit",day:trip.start_date,title:"Visite du musée",kind:"activity",local_time:"13:30",notes:"Suggestion à confirmer · Wikidata (CC0). GPS : 40.721672, -73.99377. Tarif, disponibilité et horaires non vérifiés. Durées indicatives pour cette journée · 90 min de visite, 40 min de déplacements avec marges et 60 min de pause. Entrée côté cour"},
 {id:"transfer",day:trip.start_date,title:"Transfert depuis la gare",kind:"transport",local_time:"09:05:00"},
 {id:"market",day:"2027-04-16",title:"Marché du quartier",kind:"activity"},
 {id:"hotel",day:trip.start_date,end_day:trip.end_date,title:"Hôtel de test",kind:"hotel"}
].map(x=>({...x,destination_id:stage.id,confidence:"confirmed"}));
const fake={
 connected:()=>true,localAccountId:()=>"test-account",signIn:async()=>{},
 trips:async()=>[TRIP],destinations:async()=>[STAGE],
 reservationData:async()=>({events:EVENTS,sources:[]}),getPreferences:async()=>null,
 tripBudget:()=>new Promise((resolve,reject)=>{globalThis.failBudget=()=>reject(Error("Fixture budget indisponible"))}),
 destinationBrief:async()=>null,searchLocations:async()=>null,discoverExperiences:async()=>null,
 discoverPlaces:async(latitude,longitude,language)=>{
  globalThis.testDiscoveryCalls=(globalThis.testDiscoveryCalls||0)+1;
  const place=(id,title,offset)=>({id:String(id),title,description:"musée historique",latitude:latitude+offset,
   longitude,sourceUrl:"https://"+language+".wikipedia.org/?curid="+id});
  return {status:"ok",source:"Wikipedia",language,radiusMeters:10000,latitude,longitude,
   observedAt:new Date().toISOString(),places:[place(1,"Musée des arts",0.001),place(2,"Musée du port",0.002)]};
 }
};
const options=process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE,args:["--no-sandbox"]}:{};
(async()=>{const browser=await chromium.launch(options);try{
 const width=Number(process.env.QA_WIDTH||393),theme=process.env.QA_THEME||"dark";
 const page=await browser.newPage({viewport:{width,height:854},colorScheme:theme,isMobile:true,hasTouch:true});
 await page.route("**/*",route=>{
  const u=new URL(route.request().url());if(u.origin!=="https://appassets.androidplatform.net"||!u.pathname.startsWith("/assets/lab/"))return route.abort();
  const file=path.join(root,u.pathname.split("/assets/lab/")[1]);
  if(file.endsWith("/auth.js"))return route.fulfill({contentType:"application/javascript",
   body:"const TRIP="+JSON.stringify(trip)+",STAGE="+JSON.stringify(stage)+",EVENTS="+JSON.stringify(flexible?[]:events)
    +";globalThis.LabAuth={"+Object.entries(fake).map(([k,v])=>k+":"+v.toString()).join(",")+"};"});
  return fs.existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404});
 });
 await page.goto("https://appassets.androidplatform.net/assets/lab/index.html");
 await page.locator("input[type=email]").fill("fake@example.invalid");
 await page.locator("input[type=password]").fill("fixture");
 await page.getByRole("button",{name:"Se connecter",exact:true}).click();
 await page.locator(".journey-card").click();
 await page.getByRole("button",{name:"Mon voyage",exact:true}).click();
 await page.getByRole("heading",{name:"Fil de la journée",exact:true}).waitFor({timeout:5000});
 const order=await page.locator("#onlinePanel").evaluate(panel=>[...panel.children].filter(x=>x.matches(".planning-tabs,.planning-navigation,.planning-filters")).map(x=>x.className.split(" ").find(c=>c.startsWith("planning-"))));
 assert.deepEqual(order,["planning-tabs","planning-navigation","planning-filters"]);
 const prev=page.getByRole("button",{name:"Jour précédent",exact:true}),next=page.getByRole("button",{name:"Jour suivant",exact:true});
 assert.equal(await prev.isDisabled(),!flexible);
 assert.equal(await next.isEnabled(),true);
 const navigation=page.getByRole("region",{name:"Navigation dans les journées"});
 assert.deepEqual(await navigation.evaluate(nav=>[...nav.children].map(el=>el.className)),
  ["planning-day-navigation","day-rail","planning-date-tools"]);
 async function assertNavigationLayout(){
  const {left,right,heading,dateSpans,rail}=await navigation.evaluate(nav=>{
   const [prev,title,next]=nav.querySelector(".planning-day-navigation").children;
   const range=document.createRange();range.selectNodeContents(title.querySelector("h2"));
   return {left:prev.getBoundingClientRect().toJSON(),right:next.getBoundingClientRect().toJSON(),
    heading:title.getBoundingClientRect().toJSON(),dateSpans:[...range.getClientRects()].map(box=>box.toJSON()),
    rail:nav.querySelector(".day-rail").getBoundingClientRect().toJSON()};
  });
  assert.ok([left,right].every(box=>box.width>=44&&box.height>=44&&box.bottom<=rail.top));
  assert.ok(left.right<=heading.left&&heading.right<=right.left);
  assert.ok(dateSpans.every(box=>left.right<=box.left&&box.right<=right.left));
  assert.equal(Math.abs(left.y-right.y)<1,true);
 }
 await assertNavigationLayout();
 assert.equal(await navigation.getByText("Choisir une autre date",{exact:true}).isVisible(),true);
 console.log(`Navigation ${width}px ${theme} : ${Math.round((await navigation.boundingBox()).height)} px`);
 if(flexible){
  assert.equal(await page.locator(".planning-day-counter").textContent(),"Dates flexibles");
  assert.equal(await page.locator(".day-tile").count(),31);
  assert.equal(await page.locator(".planning-day-heading h2").textContent(),"samedi 1 juillet 2028");
  assert.equal(await page.locator(".day-tile[aria-pressed=true] strong").textContent(),"1");
  assert.equal(await page.locator(".planning-day-cover").count(),0);
  await next.tap();
  assert.equal(await page.locator(".day-tile[aria-pressed=true] strong").textContent(),"2");
  assert.equal(await page.locator(".planning-day-heading h2").textContent(),"dimanche 2 juillet 2028");
  await prev.tap();
  assert.equal(await page.locator(".day-tile[aria-pressed=true] strong").textContent(),"1");
  if(process.env.QA_CAPTURE)await page.locator(".planning-navigation").screenshot({path:process.env.QA_CAPTURE});
  console.log("PASS: flexible dates retain a visible date rail and selected day with no timed stages.");
  return;
 }
 assert.equal(await page.locator(".planning-day-counter").textContent(),"Jour 1 / 4");
 assert.equal(await page.locator(".day-tile").count(),4);
 assert.deepEqual(await page.locator(".planning-timeline-row time").allTextContents(),["09:05","13:30"]);
 await page.getByText("Visite du musée",{exact:false}).first().click();
 await page.getByText("Entrée côté cour",{exact:true}).waitFor();
 assert.equal(await page.locator(".planning-entry[open]").getByText(/GPS :|Durées indicatives/).count(),0);
 await page.getByText(/Choisis une collection/).first().waitFor();
 await page.evaluate(()=>window.failBudget());
 await next.tap();
 assert.equal(await page.locator(".planning-day-counter").textContent(),"Jour 2 / 4");
 await page.getByRole("heading",{name:"Horaires à confirmer",exact:true}).waitFor();
 await page.getByText("Marché du quartier",{exact:false}).first().waitFor();
 assert.equal(await page.locator(".daily-visit-plan").count(),0);
 await page.getByRole("button",{name:"Toutes les réservations",exact:true}).click();
 assert.equal(await page.locator(".planning-navigation").isVisible(),false);
 assert.equal(await page.locator(".planning-filters").isVisible(),true);
 await page.getByRole("button",{name:"Jour par jour",exact:true}).click();
 assert.equal(await page.locator(".planning-day-counter").textContent(),"Jour 2 / 4");
 await page.getByRole("button",{name:/samedi 17 avril/}).click();
 const plan=page.locator(".daily-visit-plan");
 await plan.getByRole("heading",{name:"Parcours suggéré",exact:true}).waitFor();
 assert.deepEqual(await plan.locator("ol li").allTextContents(),["Musée des arts","Musée du port"]);
 assert.equal(await page.getByText(/Idée à rechercher/).count(),0);
 await plan.getByText("Ajuster les durées et les marges",{exact:true}).click();
 await plan.getByLabel("Fin de la plage souhaitée").fill("10:00");
 await plan.getByLabel("Fin de la plage souhaitée").press("Tab");
 await plan.getByText(/Le parcours dépasse cette plage/).waitFor();
 await page.getByRole("button",{name:/vendredi 16 avril/}).click();
 await assertNavigationLayout();
 assert.equal(await plan.count(),0);
 await page.getByRole("button",{name:/samedi 17 avril/}).click();
 await plan.getByRole("heading",{name:"Parcours suggéré",exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>window.testDiscoveryCalls),1);
 await page.getByRole("button",{name:/dimanche 18 avril/}).click();
 await page.getByText("Départ de l’hôtel",{exact:true}).waitFor();
 assert.equal(await plan.count(),0);
 assert.equal(await next.isDisabled(),true);
 await prev.tap();
 assert.equal(await page.locator(".planning-day-counter").textContent(),"Jour 3 / 4");
 assert.equal(await page.locator(".day-tile[aria-pressed=true] strong").textContent(),"17");
 assert.equal(await next.isEnabled(),true);
 console.log("PASS: saved trip day-by-day, chronological times, foldable cards, unstamped events and checkout, with a failing budget connection.");
 console.log("PASS: free day is filled automatically with a sourced visit route, recalculates on input and reuses the catalogue.");
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
