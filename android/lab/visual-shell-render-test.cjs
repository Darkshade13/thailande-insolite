"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),{chromium}=require("playwright");
const root=path.join(__dirname,"../app/src/main/assets/lab"),start="2027-04-15",end="2027-04-18";
const trip={id:"11111111-1111-4111-8111-111111111111",title:"Un printemps à Lisbonne",destination:"Lisbonne",date_mode:"exact",start_date:start,end_date:end,currency:"EUR",timezone:"Europe/Lisbon"};
const stage={id:"stage",name:"Lisbonne",position:0,arrival_date:start,departure_date:end,currency:"EUR",timezone:"Europe/Lisbon"};
const events=[{id:"hotel",kind:"hotel",title:"Hôtel de test",day:start,end_day:end,destination_id:stage.id,confidence:"confirmed"},{id:"visit",kind:"activity",title:"Visite du musée",day:start,local_time:"13:30",destination_id:stage.id,confidence:"confirmed"},{id:"train",kind:"transport",title:"Correspondance ferroviaire internationale jusqu’à la gare de Lisboa Oriente",day:start,local_time:"09:10",destination_id:stage.id,confidence:"confirmed"},{id:"ferry",kind:"transport",title:"Bateau à organiser",destination_id:stage.id}];
const previewImage="iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZEAAAAASUVORK5CYII=";
const documentFixture={id:"hotel-confirmation",name:"Confirmation de réservation.png",category:"hotel",mime:"image/png",bytes:Buffer.from(previewImage,"base64").length,ready:true};
const auth='globalThis.LabAuth={connected:()=>true,localAccountId:()=>"22222222-2222-4222-8222-222222222222",signIn:async()=>{},trips:async()=>['+JSON.stringify(trip)+'],destinations:async()=>['+JSON.stringify(stage)+'],reservationData:async()=>({events:'+JSON.stringify(events)+',sources:[]}),getPreferences:async()=>null,tripBudget:async()=>[{id:"expense-a",title:"Hôtel de test",category:"hotel",destination_id:"stage",amount:220,paid_amount:80,currency:"EUR",event_id:"hotel"},{id:"expense-b",title:"Musée de test",category:"activity",destination_id:"stage",amount:30,paid_amount:0,currency:"EUR",source_id:null},{id:"expense-c",title:"=Location fictive",category:"transport",destination_id:"stage",amount:60,paid_amount:null,currency:"USD",source_id:null},{id:"expense-d",title:"Bagages à chiffrer",category:"other",destination_id:null,amount:null,paid_amount:null,currency:"CAD",source_id:null}],documents:async({action})=>action==="read"?{data:'+JSON.stringify(previewImage)+'}:{documents:['+JSON.stringify(documentFixture)+']},destinationBrief:async()=>null,searchLocations:async()=>null,travelAdvice:async()=>null,discoverPlaces:async(latitude,longitude)=>({status:"ok",source:"Wikipedia",language:"fr",latitude,longitude,radiusMeters:10000,observedAt:new Date().toISOString(),places:[{id:"123",title:"Musée de test",description:"Musée et galerie",latitude,longitude,sourceUrl:"https://fr.wikipedia.org/?curid=123"}]})};';
const executablePath=process.env.CHROMIUM_EXECUTABLE;
const createTripFixture=`const discoverPlacesFixture=LabAuth.discoverPlaces;
LabAuth.discoverPlaces=(...args)=>document.querySelector(".wizard-progress")?Promise.resolve(null):discoverPlacesFixture(...args);
LabAuth.discoverExperiences=async(latitude,longitude,kind)=>{
 if(!document.querySelector(".wizard-progress")||kind!=="designer")return null;
 const place=(id,title,offset,opening_hours)=>({id:"node/"+id,title,latitude:latitude+offset,longitude,
  kind:"culture",tag:"museum",sourceUrl:"https://www.openstreetmap.org/node/"+id,details:{opening_hours}});
 return {status:"ok",kind,source:"OpenStreetMap",latitude,longitude,radiusMeters:5000,observedAt:new Date().toISOString(),
  places:[place(101,"Zèle, musée fictif",0.001,"Fr 09:30-11:30"),place(102,"Musée distant fictif",0.024),
   place(103,"Art, galerie fictive",0.003,"Fr 13:00-17:00"),place(104,"Cour fermée fictive",0.002,"Mo-Su off")]};
};
LabAuth.hotelSandbox=async()=>({status:"not-configured"});
const existingDestinations=LabAuth.destinations,existingReservations=LabAuth.reservationData;
let createdItinerary=null;
const createdEvents=[];
LabAuth.createItineraryTrip=async payload=>{
 window.fixtureCreatedTrip=payload.p_trip.p_id;
 createdItinerary=payload.p_preferences.itinerary_draft;
};
LabAuth.destinations=async id=>id===window.fixtureCreatedTrip?createdItinerary.stops.map((stop,position)=>({
 id:stop.id,name:stop.name,position,arrival_date:stop.arrival,departure_date:stop.departure,currency:stop.currency,timezone:stop.timezone
})):existingDestinations(id);
LabAuth.reservationData=async id=>id===window.fixtureCreatedTrip?{events:createdEvents.slice().reverse(),sources:[]}:existingReservations(id);
LabAuth.addReservation=async row=>{
 createdEvents.push({id:row.p_id,kind:row.p_kind,title:row.p_title,day:row.p_day,end_day:row.p_end_day,local_time:row.p_time,
  confidence:row.p_confirmed?"confirmed":"pending",notes:row.p_notes,destination_id:row.p_destination});
 return row.p_id;
};`;
(async()=>{const browser=await chromium.launch(executablePath?{executablePath,args:["--no-sandbox"]}:{});try{
 for(const [theme,width] of [["light",320],["dark",393]]){
  const page=await browser.newPage({viewport:{width,height:854},colorScheme:theme,isMobile:true,hasTouch:true,deviceScaleFactor:1});
  await page.clock.setFixedTime(new Date("2027-04-14T12:00:00Z"));
  await page.route("**/*",route=>{
  const url=new URL(route.request().url()),prefix="/assets/lab/";if(url.origin!=="https://appassets.androidplatform.net"||!url.pathname.startsWith(prefix))return route.abort();
   const relative=url.pathname.slice(prefix.length),file=path.join(root,relative);
   if(relative==="document-preview.mjs"&&!fs.existsSync(file))return route.fulfill({path:path.join(__dirname,"../../private-carnet/document-preview.mjs"),contentType:"text/javascript"});
   if(file.endsWith("/auth.js"))return route.fulfill({contentType:"application/javascript",body:auth+createTripFixture});return fs.existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404});
  });
  await page.addInitScript(()=>localStorage.setItem("evasion-account-settings-v1:22222222-2222-4222-8222-222222222222",JSON.stringify({homeCurrency:"USD",nickname:"Camille"})));
  await page.route("https://api.frankfurter.dev/v2/rate/USD/EUR",route=>route.fulfill({json:{base:"USD",quote:"EUR",rate:0.91,date:"2027-04-13"}}));
  await page.route("https://api.frankfurter.dev/v2/rate/USD/CAD",route=>route.fulfill({json:{base:"USD",quote:"CAD",rate:1.32,date:"2027-04-13"}}));
  const url="https://appassets.androidplatform.net/assets/lab/index.html";
  const check=async(name,selector)=>{
   const node=page.locator(selector).first();await node.waitFor({timeout:5000});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),name+" overflows at "+width+"px");
   if(process.env.VISUAL_QA_DIR)await page.screenshot({path:path.join(process.env.VISUAL_QA_DIR,theme+"-"+name+".png")});
  };
  const androidBack=()=>page.evaluate(()=>window.evasionAndroidBack());
  const nav=async name=>page.locator("#tripBottomNav").getByRole("button",{name,exact:true}).click();
  const more=async name=>{await nav("Plus");await nav(name)};
  const tripReturn=page.locator("#onlinePanel").getByRole("button",{name:"Mes voyages",exact:true});
  const checkTripHeader=async()=>{
   assert.equal(await tripReturn.count(),1);
   assert(await tripReturn.evaluate(el=>el===el.parentElement.firstElementChild&&el.nextElementSibling?.matches("h1")));
  };
  const checkImage=async selector=>{
   const naturalWidth=await page.locator(selector).evaluate(async image=>{
    await image.decode();
    return image.naturalWidth;
   },undefined,{timeout:5000});
   assert(naturalWidth>0,selector+" did not decode");
  };
  await page.goto(url);
  if(fs.existsSync(path.join(root,"logo.png")))await checkImage("body>header img");
  await check("connexion",".access-card");
  await page.locator("input[type=email]").fill("fake@example.invalid");
  await page.locator("input[type=password]").fill("fixture");
  await page.getByRole("button",{name:"Se connecter",exact:true}).click();
  await page.locator(".journey-cover.has-photo img").first().waitFor({timeout:5000});
  await check("mes-voyages",".journey-card");
  const tripCard=page.locator(".journey-card").first(),choice=page.getByRole("button",{name:"Sélectionner",exact:true});
  const tripPhoto=tripCard.locator(".journey-cover"),tripCopy=tripCard.locator(".journey-card-copy");
  const coverBox=await tripPhoto.boundingBox();
  assert(Math.abs(coverBox.width/coverBox.height-16/9)<0.02,"trip cover remains 16:9");
  assert((await tripCopy.boundingBox()).y>=coverBox.y+coverBox.height-1,"trip text remains below cover");
  const selectBox=await choice.boundingBox(),cardBox=await tripCard.boundingBox();
  assert(selectBox.y>=cardBox.y+cardBox.height-1&&selectBox.height>=44,"Select stays below cards and is easy to tap");
  await choice.click();
  const bar=page.locator(".trip-selection-bar");
  await bar.getByRole("status").getByText("Choisis les voyages à sélectionner",{exact:true}).waitFor();
  assert(await bar.getByRole("button",{name:"Archiver (0)",exact:true}).isDisabled());
  await tripCard.click();
  assert.equal(await tripCard.getAttribute("aria-pressed"),"true");
  await bar.getByRole("status").getByText("1 voyage sélectionné",{exact:true}).waitFor();
  await bar.getByRole("button",{name:"Annuler",exact:true}).waitFor();
  assert.equal(await androidBack(),true,"Android Back consumes the active trip selection");
  assert(await bar.isHidden());
  assert.equal(await tripCard.getAttribute("aria-pressed"),null);
  await page.getByRole("button",{name:"Voyages archivés",exact:true}).click();
  await page.getByRole("button",{name:"Voyages actifs",exact:true}).waitFor();
  assert.equal(await androidBack(),true);
  await tripCard.waitFor();
  assert.equal(await androidBack(),false,"only the library root requests a native exit");
  await page.getByRole("button",{name:"Créer un voyage",exact:true}).click();
  await check("creation",".wizard-progress");
  const wizard=page.locator(".wizard-progress");
  await wizard.getByText("Étape 1 sur 5",{exact:true}).waitFor();
  assert.equal(await wizard.locator(".wizard-bars .reached").count(),1);
  const markerRows=await wizard.locator(".wizard-bars span").evaluateAll(bars=>bars.map(bar=>bar.getBoundingClientRect().y));
  assert.equal(markerRows.length,5);assert.equal(new Set(markerRows).size,1,"all five wizard stages share one row");
  await page.getByLabel("Où rêves-tu de partir ?").fill("Lisbonne");
  await page.getByRole("button",{name:"Lisbonne · Portugal",exact:true}).click();
  await page.locator(".calendar .cal-day").nth(14).click();
  await page.locator(".calendar .cal-day").nth(17).click();
  const continueWizard=page.getByRole("button",{name:"Continuer · personnaliser",exact:true});
  await continueWizard.click();
  await wizard.getByText("Étape 2 sur 5",{exact:true}).waitFor();
  assert.equal(await androidBack(),true);
  await wizard.getByText("Étape 1 sur 5",{exact:true}).waitFor();
  assert.equal(await page.getByLabel("Où rêves-tu de partir ?").inputValue(),"Lisbonne");
  await continueWizard.click();
  await page.getByRole("button",{name:"Une seule ville",exact:true}).click();
  await page.locator(".known-stay-destination").getByRole("checkbox",{name:/pris connaissance/}).check();
  await page.getByRole("button",{name:"Voir l’itinéraire proposé",exact:true}).click();
  await page.getByRole("button",{name:"Voir mon séjour",exact:true}).click();
  await wizard.getByText("Étape 5 sur 5",{exact:true}).waitFor();
  assert.equal(await androidBack(),true);
  await wizard.getByText("Étape 4 sur 5",{exact:true}).waitFor();
  await page.getByRole("button",{name:"Voir mon séjour",exact:true}).click();
  const routeDay=page.locator('.designer-day[data-programme-key="0:2027-04-16"]');
  await routeDay.getByText("Parcours proposé · horaires à confirmer",{exact:true}).waitFor({state:"attached"});
  await routeDay.locator(":scope > summary").click();
  const visitOrder=await routeDay.locator("ol li strong").allTextContents();
  assert.deepEqual(visitOrder,["Zèle, musée fictif","Art, galerie fictive"]);
  await routeDay.getByText(/Hypothèses pour la journée.*min de pause/).waitFor();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert(await page.locator('[data-programme-key="0:2027-04-17"] li').getByText("Musée distant fictif",{exact:true}).count());
  await page.getByText("Activités proposées sans date",{exact:true}).waitFor();
  await page.locator(".designer-stay-summary > ul").getByText("Cour fermée fictive",{exact:true}).waitFor();
  await page.getByRole("button",{name:"Créer ce voyage",exact:true}).click();
  const checkHome=async()=>{
   await checkImage(".home-split-cover.photo-ready img");
   await check("accueil",".home-split-cover");
   await page.locator(".home-split-cover .home-countdown").getByText("J−1",{exact:true}).waitFor();
   assert.equal(await tripReturn.count(),1);
   const home=await page.locator("#onlinePanel").evaluate(panel=>{
    const cover=panel.querySelector(".home-split-cover"),row=panel.querySelector(".home-greeting"),back=panel.querySelector(".trip-return");
    const greeting=row.querySelector("h2"),network=row.querySelector(".network-switch");
    const css=getComputedStyle(back);
    return {
     ordered:row===panel.firstElementChild&&row.nextElementSibling===cover&&cover.nextElementSibling===back,
     greetingAbove:row.getBoundingClientRect().bottom<=cover.getBoundingClientRect().top,
     sameRow:network.getBoundingClientRect().left>greeting.getBoundingClientRect().right,
     returnBelow:back.getBoundingClientRect().top>=cover.getBoundingClientRect().bottom,
     compact:back.getBoundingClientRect().height>=44&&css.borderTopWidth==="0px"
    };
   });
   assert(Object.values(home).every(Boolean),JSON.stringify(home));
  };
  await checkHome();
  assert(await page.evaluate(()=>Boolean(window.fixtureCreatedTrip)));
  await nav("Mon voyage");
  await check("parcours-enregistre",".planning-day-counter");
  const nextDay=page.getByRole("button",{name:"Jour suivant",exact:true});
  await nextDay.click();
  const savedRoute=page.locator(".planning-day-untimed").filter({has:page.getByRole("heading",{name:"Parcours proposé · horaires à confirmer",exact:true})});
  const persisted=savedRoute.locator(".planning-entry[data-kind=activity] summary");
  await persisted.first().waitFor();
  const savedOrder=await persisted.evaluateAll(rows=>rows.map(row=>
   [...row.childNodes].find(node=>node.nodeType===Node.TEXT_NODE).textContent));
  assert.deepEqual(savedOrder,visitOrder);
  assert.equal(await page.locator(".planning-day-timed time").count(),0);
  assert.equal(await page.evaluate(()=>createdEvents.find(event=>event.title==="Cour fermée fictive")?.day),null);
  await page.locator(".planning-group").filter({has:page.getByRole("heading",{name:/Dates à confirmer/})})
   .locator(".planning-entry summary").filter({hasText:"Cour fermée fictive"}).waitFor();
  await tripReturn.tap();
  await tripCard.click();
  await checkHome();
  await page.locator("#fxBubble").click();
  await check("convertisseur","#fxDialog[open]");
  assert.equal(await page.locator("#fxDialog .fx-amounts input").count(),2);
  await page.locator("#fxClose").click();
  await nav("Mon voyage");
  await check("planning",".planning-day-heading h2");
  await checkTripHeader();
  assert.equal(await page.locator(".planning-day-counter").textContent(),"Jour 1 / 4");
  await tripReturn.focus();
  await tripReturn.press("Enter");
  await tripCard.click();
  await nav("Hôtels");await check("hotels",".hotel-tile");
  await checkTripHeader();
  const hotelGrid=page.locator(".hotel-grid"),hotel=hotelGrid.locator(".hotel-tile");
  assert(Math.abs((await hotelGrid.boundingBox()).width-(await hotel.boundingBox()).width)<2,"single hotel fills the row");
  const hotelName=page.getByRole("searchbox",{name:"Rechercher un hôtel"});
  await hotelName.fill("Sans correspondance");assert.equal(await hotel.count(),0);
  await hotelName.fill("");await hotel.waitFor();
  await nav("Explorer");await check("explorer",".explorer-map-canvas");
  await checkTripHeader();
  const map=page.locator(".explorer-map-shell"),filters=page.locator(".explorer-controls");
  assert((await map.boundingBox()).y<(await filters.boundingBox()).y,"map before filters");
  await map.getByRole("button",{name:"Zoom avant",exact:true}).click();
  await page.getByRole("button",{name:"Pour vous",exact:true}).click();
  await page.getByRole("button",{name:"Localiser",exact:true}).click();
  await page.locator(".explorer-detail").getByRole("heading",{name:"Musée de test"}).waitFor();
  await page.getByRole("button",{name:"♡ Ajouter aux favoris",exact:true}).click();
  await page.getByRole("button",{name:"Favoris & proximité",exact:true}).click();
  await page.locator(".explorer-list").getByText("♥ Musée de test",{exact:true}).waitFor();
  await more("Budget");await check("budget",".budget-category-bar");
  const budgetHeader=page.locator(".budget-header"),budgetTitle=budgetHeader.getByRole("heading",{name:"Budget",exact:true});
  const addExpense=budgetHeader.getByRole("button",{name:"+ Dépense",exact:true});
  assert(await budgetHeader.evaluate(header=>header.previousElementSibling?.matches(".trip-return")&&header.firstElementChild.matches("h1")));
  assert.equal(await tripReturn.count(),1);
  assert((await budgetTitle.boundingBox()).x<(await addExpense.boundingBox()).x);
  assert((await addExpense.boundingBox()).height>=44);
  const global=page.locator(".budget-summary-new").filter({has:page.getByRole("heading",{name:"Budget global",exact:true})});
  assert.equal(await page.getByRole("heading",{name:"Dépenses par catégorie",exact:true}).count(),1,"budget groups are organised by category");
  const euro=global.locator('[data-currency="EUR"]'),usd=global.locator('[data-currency="USD"]');
  const manage=page.getByText("Gérer le budget",{exact:true});
  assert((await global.boundingBox()).y<(await manage.boundingBox()).y,"recorded totals before management");
  const amounts=euro.locator(".budget-line b");
  assert.deepEqual(await amounts.allTextContents(),["80 EUR","170 EUR","0 EUR"]);
  assert.deepEqual(await usd.locator(".budget-line b").allTextContents(),["0 USD","0 USD","60 USD"]);
  assert.deepEqual(await euro.locator(".budget-payment-bar > span").evaluateAll(segments=>segments.map(s=>parseFloat(s.style.width))),[32,68,0]);
  assert.deepEqual(await usd.locator(".budget-payment-bar > span").evaluateAll(segments=>segments.map(s=>parseFloat(s.style.width))),[0,0,100]);
  await global.getByText("1 dépense(s) sans montant.",{exact:true}).waitFor();
  const groups=page.locator(".budget-category-group");
  assert.deepEqual(await groups.locator(".budget-group-name strong").allTextContents(),["Hôtels","Transports","Activités","Autres dépenses"]);
  const groupColors=await groups.locator("summary.budget-category-summary").evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).backgroundColor));
  assert.deepEqual(groupColors,theme==="light"?["rgb(255, 240, 217)","rgb(217, 244, 243)","rgb(255, 231, 223)","rgb(225, 237, 240)"]:
   ["rgb(65, 49, 34)","rgb(22, 56, 63)","rgb(71, 43, 48)","rgb(32, 58, 68)"]);
  assert.deepEqual(await groups.locator(".budget-group-total").allTextContents(),["220 EUR","60 USD","30 EUR","À renseigner"]);
  const budgetActions=page.locator(".budget-group-actions");
  await budgetActions.getByRole("button",{name:"Tout déplier",exact:true}).click();
  assert.equal(await groups.filter({has:page.getByText("Bagages à chiffrer",{exact:true})}).locator("summary.budget-category-summary").count(),1);
  assert.equal(await page.locator(".budget-category-group[open]").count(),4);
  await budgetActions.getByRole("button",{name:"Tout replier",exact:true}).click();
  assert.equal(await page.locator(".budget-category-group[open]").count(),0);
  await page.locator(".budget-category-bar").getByRole("button",{name:"Hôtels",exact:true}).click();
  assert.equal(await page.locator(".budget-category-group[open]").count(),1);
  assert.deepEqual(await amounts.allTextContents(),["80 EUR","170 EUR","0 EUR"]);
  const filtered=page.locator(".budget-summary-new").filter({has:page.getByRole("heading",{name:"Sous-total filtré",exact:true})});
  assert.deepEqual(await filtered.locator(".budget-line b").allTextContents(),["80 EUR","140 EUR","0 EUR"]);
  const expense=page.locator('[data-expense-id="expense-a"]');
  await expense.locator("summary").click();
  await expense.getByRole("button",{name:"Réservation associée",exact:true}).waitFor();
  await expense.getByRole("button",{name:"Modifier",exact:true}).click();
  assert.equal(await page.getByLabel("Montant total (vide = à renseigner)").inputValue(),"220");
  assert.equal(await page.getByLabel("Déjà payé",{exact:true}).inputValue(),"80");
  await page.getByRole("button",{name:"Annuler",exact:true}).click();
  await page.locator(".budget-category-chip[aria-pressed=true]").getByText("Hôtels",{exact:true}).waitFor();
  const audit=page.locator("details.budget-extra").filter({has:page.getByText("Contrôle détaillé des totaux",{exact:true})});
  await audit.locator(":scope > summary").click();
  await audit.getByText("Bagages à chiffrer",{exact:true}).waitFor();
  assert.deepEqual(await audit.locator("table").first().locator("tbody tr").last().locator("td").allTextContents(),["250","80","170","0"]);
  const budgetTools=page.locator(".budget-tools"),rate=page.locator("#fxRate"),from=page.locator("#fxEUR"),to=page.locator("#fxForeign");
  const openConverter=budgetTools.getByRole("button",{name:"Ouvrir le convertisseur et consulter le taux",exact:true});
  await budgetTools.locator("summary").click();
  await page.locator("#fxBubble").click();
  await rate.getByText(/1 USD = 0,91 EUR/).waitFor();
  await to.fill("91");
  assert.equal(await from.inputValue(),"100");
  await page.locator("#fxClose").click();
  await budgetTools.getByLabel("Devise à convertir").selectOption("CAD");
  await openConverter.click();
  await rate.getByText(/1 USD = 1,32 CAD/).waitFor();
  await from.fill("20");
  assert.equal(await to.inputValue(),"26,4");
  assert.equal(await androidBack(),true);
  await page.waitForFunction(()=>document.activeElement?.textContent==="Ouvrir le convertisseur et consulter le taux");
  await page.locator("#fxBubble").click();
  await rate.getByText(/1 USD = 0,91 EUR/).waitFor();
  assert.equal(await to.inputValue(),"91","Budget conversion must preserve the earlier entry in the floating converter");
  await page.locator("#fxClose").click();
  const downloadPromise=page.waitForEvent("download");
  await budgetTools.getByRole("button",{name:"Exporter la liste filtrée (CSV)",exact:true}).click();
  const download=await downloadPromise;
  assert.equal(download.suggestedFilename(),"budget-voyage.csv");
  const csv=fs.readFileSync(await download.path(),"utf8");
  assert(csv.startsWith('\ufeff"Catégorie";"Destination";'));
  assert(csv.includes('"Hôtel de test"')&&!csv.includes('"Musée de test"')&&!csv.includes("Bagages à chiffrer"));
  await page.evaluate(()=>{
   window.nativeBudgetExport=null;
   window.LabBudgetExport={postMessage(raw){window.nativeBudgetExport=JSON.parse(raw)}};
  });
  const exportAll=budgetTools.getByRole("button",{name:"Exporter le budget complet (CSV)",exact:true});
  const answerNativeExport=(result,matching=true)=>page.evaluate(({result,matching})=>{
   const id=matching?window.nativeBudgetExport.id:"ancienne-demande";
   LabBudgetExport.onmessage({data:id+":"+result});
  },{result,matching});
  await exportAll.click();
  assert(await exportAll.isDisabled());
  await answerNativeExport("ok",false);
  assert(await exportAll.isDisabled());
  await answerNativeExport("cancelled");
  await budgetTools.getByText("Export annulé.",{exact:true}).waitFor();
  assert(await exportAll.isEnabled());
  await exportAll.click();
  await answerNativeExport("ok");
  await budgetTools.getByText("Budget CSV enregistré.",{exact:true}).waitFor();
  const nativeCsv=await page.evaluate(()=>{delete window.LabBudgetExport;return window.nativeBudgetExport.csv});
  assert(nativeCsv.includes('"\'=Location fictive"')&&nativeCsv.includes('"Bagages à chiffrer"')&&nativeCsv.includes('"Musée de test"'));
  await manage.click();await page.getByRole("button",{name:"Compléter le budget automatique",exact:true}).waitFor();
  await page.evaluate(()=>{window.savedBudgetFixture=LabAuth.tripBudget;LabAuth.tripBudget=async()=>[]});
  await more("Budget");
  await global.getByText("Aucun montant renseigné.",{exact:true}).waitFor();
  await page.locator(".budget-category-bar").getByRole("button",{name:"Tout",exact:true}).click();
  await page.locator(".budget-filtered-results").getByText("Aucune dépense enregistrée.",{exact:true}).waitFor();
  assert.equal(await global.locator(".budget-payment-bar").count(),0);
  await page.evaluate(()=>{LabAuth.tripBudget=window.savedBudgetFixture;delete window.savedBudgetFixture});
  await nav("Plus");
  const extras=page.locator(".trip-nav-extras");
  await extras.waitFor();
  assert.equal(await androidBack(),true);
  assert(await extras.isHidden());
  assert.equal(await page.getByRole("heading",{name:"Budget",exact:true}).count(),1);
  await more("Documents");await check("documents",".documents-panel");
  const files=page.locator(".document-group"),upload=page.locator(".document-upload");
  await files.getByText(documentFixture.name,{exact:true}).waitFor();
  assert((await files.boundingBox()).y<(await upload.boundingBox()).y,"saved documents before upload");
  const preview=files.getByRole("button",{name:"Aperçu",exact:true});
  assert((await preview.boundingBox()).height>=44);
  await preview.click();
  await checkImage(".ev185-preview-content img");
  assert.equal(await androidBack(),true);
  assert.equal(await page.locator(".ev185-document-preview").count(),0);
  await files.getByText(documentFixture.name,{exact:true}).waitFor();
  await upload.getByRole("button",{name:"Ajouter le document",exact:true}).click();
  await upload.getByRole("status").getByText(/Choisis un PDF/).waitFor();
  await more("Transports");await check("transports",".transport-metrics");
  const transportCards=page.locator(".planning-entry[data-kind=transport]"),metrics=page.locator(".transport-metrics");
  assert.equal(await transportCards.count(),2);
  assert((await metrics.boundingBox()).height<=135,"transport overview height: "+(await metrics.boundingBox()).height);
  const transportSizes=await transportCards.first().locator("summary").evaluate(e=>({wrap:e.scrollWidth<=e.clientWidth+1,badge:parseFloat(getComputedStyle(e.querySelector(".transport-state")).fontSize)}));
  assert(transportSizes.wrap&&transportSizes.badge>=12,"long title fits next to readable status");
  assert.deepEqual(await metrics.locator("strong").allTextContents(),["2","1","1","1"]);
  const noTime=metrics.getByRole("button",{name:/Sans heure/});
  await noTime.click();assert.equal(await noTime.getAttribute("aria-pressed"),"true");
  assert.equal(await transportCards.count(),1);
  await transportCards.getByText("Bateau à organiser",{exact:true}).click();
  await transportCards.getByRole("button",{name:"Modifier",exact:true}).waitFor();
  await metrics.getByRole("button",{name:/Trajets/}).click();assert.equal(await transportCards.count(),2);
  await page.getByRole("button",{name:"+ Trajet",exact:true}).waitFor();
  const fakeLocalSecret="f".repeat(44);
  await page.evaluate(({tripId,secret})=>{
   const account=LabAuth.localAccountId(),scope=LabVault.scope(account,tripId);
   LabSecureAccess.forAccount=id=>id===account?secret:null;
   return LabVault.seal(scope,secret,{v:1,snapshot:null,docs:[],checked:["passport"]}).then(raw=>localStorage.setItem(scope,raw));
  },{tripId:trip.id,secret:fakeLocalSecret});
  await more("Checklist");await check("checklist",".checklist-tasks");
  const taskList=page.locator(".checklist-tasks"),done=taskList.locator(".checklist-completed"),insurance=taskList.getByRole("checkbox",{name:/assurance/});
  assert.equal(await done.getAttribute("open"),null);
  assert.equal(await taskList.locator(".checklist-progress").textContent(),"1 / 4 tâches cochées");
  const manageCopy=page.getByText("Gérer la copie locale",{exact:true});
  assert((await taskList.boundingBox()).y<(await manageCopy.boundingBox()).y);
  await insurance.check();await done.getByText("Terminées · 2",{exact:true}).waitFor();
  await more("Documents");
  await more("Checklist");await done.getByText("Terminées · 2",{exact:true}).waitFor();
  await done.locator("summary").click();
  assert(await insurance.isChecked());await insurance.uncheck();
  await taskList.locator(".checklist-progress").getByText("1 / 4 tâches cochées",{exact:true}).waitFor();
  assert(await done.getAttribute("open")!==null);
  await page.locator("#headerAccount").click();
  await check("compte","#onlinePanel h1");
  assert.equal(await page.locator("#onlinePanel h1").textContent(),"Mon compte");
  assert.deepEqual(await page.locator("#onlinePanel section>h2").allTextContents(),["Mes préférences","Voyage actif","Accès sécurisé"]);
  const accountNav=page.locator(".account-navigation"),accountPrefs=page.locator(".account-preferences");
  assert((await accountNav.boundingBox()).y<(await accountPrefs.boundingBox()).y);
  const themeChoice=accountPrefs.getByLabel("Apparence");
  await themeChoice.selectOption(theme);assert.equal(await page.locator("html").getAttribute("data-theme"),theme);
  await accountPrefs.getByLabel("Pseudo").fill("Nouveau pseudo");
  await accountPrefs.getByRole("button",{name:"Enregistrer mes préférences"}).click();
  await accountPrefs.getByText("Préférences enregistrées sur cet appareil.").waitFor();
  await page.getByText("Sources et informations juridiques",{exact:true}).click();
  await page.locator(".account-legal").getByRole("link",{name:/OpenStreetMap/}).waitFor();
  await page.evaluate(({trip,stage})=>{
   const journey={...trip,id:"101",title:"Escales au Portugal",date_mode:"month",start_date:null,end_date:null};
   const slow={...journey,id:"102",title:"Étape en attente",destination:"Rome"};
   const empty={...journey,id:"103",title:"Étape sans résultat",destination:"Marrakech"};
   const lisbon={...stage,latitude:38.7223,longitude:-9.1393,countryCode:"PT"};
   const porto={...stage,id:"porto",name:"Porto",latitude:41.1579,longitude:-8.6291,countryCode:"PT"};
   const rome={...stage,id:"rome",name:"Rome",latitude:41.9028,longitude:12.4964,countryCode:"IT"};
   const marrakech={...stage,id:"marrakech",name:"Marrakech",latitude:31.6295,longitude:-7.9811,countryCode:"MA"};
   const stagesByTrip={101:[lisbon,porto],102:[rome],103:[marrakech]};
   window.fixturePlaceSearches=[];
   window.fixtureBriefRequests=[];
   LabAuth.trips=async()=>[journey,slow,empty];
   LabAuth.destinations=async id=>stagesByTrip[id];
   LabAuth.getPreferences=async()=>({interests:["nature"]});
   LabAuth.discoverPlaces=async(latitude,longitude)=>{
    window.fixturePlaceSearches.push(latitude);
    const result={status:"ok",source:"Wikipedia",language:"fr",latitude,longitude,radiusMeters:10000,observedAt:new Date().toISOString()};
    const place=(id,title,description)=>({id,title,description,latitude,longitude,sourceUrl:"https://fr.wikipedia.org/?curid="+id});
    if(latitude===lisbon.latitude)return {...result,places:[
     place("81","Musée des mosaïques","Musée consacré à l’histoire des mosaïques."),
     place("82","Jardin des fontaines","jardin botanique avec des bassins et des serres.")
    ]};
    if(latitude===porto.latitude)return {...result,places:[
     place("81","Musée des mosaïques","Musée."),
     place("83","Galerie des quais","Galerie d’art au bord du fleuve.")
    ]};
    if(latitude===rome.latitude){
     document.documentElement.dataset.fixturePending="true";
     return new Promise(resolve=>{window.fixtureReleasePlaces=()=>resolve({...result,places:[
      place("84","Musée de la réponse tardive","Musée.")
     ]})});
    }
    return {...result,places:[]};
   };
   LabAuth.destinationBrief=async request=>{
    window.fixtureBriefRequests.push(request);
    if(request.kind==="place"&&!["81","82"].includes(request.pageId))return null;
    const canvas=document.createElement("canvas");
    canvas.width=320;canvas.height=180;
    const ctx=canvas.getContext("2d");
    ctx.fillStyle="#674735";ctx.fillRect(0,0,320,180);
    return {status:"photo_only",title:request.pageId==="82"?"Image d’un autre lieu":request.name,photo:{
     name:"Photo de test de ce lieu",author:"Auteur fictif",license:"CC BY-SA 4.0",
     licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0/",
     file:"https://commons.wikimedia.org/wiki/File:Lieu_de_test.jpg",data:canvas.toDataURL("image/jpeg")
    }};
   };
  },{trip,stage});
  await accountNav.getByRole("button",{name:"Mes voyages",exact:true}).click();
  const openTrip=title=>page.locator(".journey-card").filter({hasText:title}).click();
  const discovery=page.locator(".destination-intro");
  const openDiscovery=()=>discovery.locator("summary").first().click();
  const card=title=>discovery.locator(".home-place-card").filter({has:page.getByRole("heading",{name:title,exact:true})});
  await openTrip("Escales au Portugal");
  await discovery.waitFor();
  assert.deepEqual(await page.evaluate(()=>window.fixturePlaceSearches),[]);
  await openDiscovery();
  const museum=card("Musée des mosaïques"),garden=card("Jardin des fontaines"),gallery=card("Galerie des quais");
  await museum.getByRole("img",{name:"Musée des mosaïques",exact:true}).waitFor({timeout:30000});
  await museum.getByText("Lisbonne",{exact:true}).waitFor();
  await museum.getByText("Musée consacré à l’histoire des mosaïques.",{exact:true}).waitFor();
  await museum.getByText("Crédit photo",{exact:true}).click();
  await museum.getByText(/Auteur fictif.*CC BY-SA/).waitFor();
  assert.equal(await museum.getByRole("link",{name:"Source du lieu"}).getAttribute("href"),"https://fr.wikipedia.org/?curid=81");
  await garden.getByText("Photo du lieu indisponible.",{exact:true}).waitFor({timeout:15000});
  assert.equal(await garden.getByRole("img").count(),0);
  assert.equal(await discovery.locator(".home-place-card h3").first().textContent(),"Jardin des fontaines");
  await gallery.getByText("Porto",{exact:true}).waitFor();
  assert.equal(await museum.count(),1);
  assert.deepEqual(await page.evaluate(()=>window.fixturePlaceSearches),[38.7223,41.1579]);
  await tripReturn.tap();
  await openTrip("Étape en attente");
  await openDiscovery();
  await page.locator('html[data-fixture-pending="true"]').waitFor({state:"attached",timeout:10000});
  await tripReturn.tap();
  await openTrip("Étape sans résultat");
  await openDiscovery();
  await page.evaluate(()=>window.fixtureReleasePlaces());
  await discovery.getByText("Aucun lieu documenté trouvé pour le moment.",{exact:true}).waitFor({timeout:15000});
  assert.equal(await discovery.locator(".home-place-card").count(),0);
  assert.equal(await discovery.getByText("Musée de la réponse tardive",{exact:true}).count(),0);
  assert.equal(await page.evaluate(()=>window.fixtureBriefRequests.some(request=>request.pageId==="84")),false);
  await page.close();
 }
 console.log("PASS: Lab layouts, Budget V19.19, saved day routes, trip return and verified destination places at 320px light and 393px dark.");
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
