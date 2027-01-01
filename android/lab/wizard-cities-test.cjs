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
 searchCountryCities:async country=>{
  const extras=["Almería","Cadix","Córdoba","Grenade","Malaga","Murcie","Salamanque","Saragosse","Alicante","Nantes"];
  const results=country==="ES"&&window.testSpanishProposals
   ? extras.map((name,index)=>({name,id:"fixture-"+index,latitude:37+index/3,longitude:-2,country:index===9?"France":"Espagne",
    countryCode:index===9?"FR":"ES",region:"",timezone:"Europe/Madrid",currency:"EUR"}))
   : CITIES.slice(0,2);
  return {source:"GeoNames via Open-Meteo",observedAt:new Date().toISOString(),results};
 },
 searchLocations:async q=>({source:"GeoNames via Open-Meteo",observedAt:new Date().toISOString(),results:CITIES.filter(x=>x.name===q)}),
 travelAdvice:async country=>{
  const slug={CO:"colombia",JP:"japan",ES:"spain"}[country];
  if(!slug)return null;
  const now=new Date().toISOString();
  const alerts=country==="JP"?["avoid_all_travel_to_whole_country"]:[];
  return {status:"ok",country,source:"UK FCDO",alerts,updatedAt:now,observedAt:now,
   sourceUrl:"https://www.gov.uk/foreign-travel-advice/"+slug,
   ...(alerts.length?{reason:"Fixture only: FCDO advises against travel due to a simulated alert."}:{})};
 },
 seasonalContext:async()=>null,
 destinationBrief:async({name})=>{
  const descriptions={
   Tokyo:["Tokyo réunit des quartiers commerçants et des sites historiques.","#643745"],
   Alicante:["Alicante est une ville côtière ouverte sur la Méditerranée.","#185b7f"]
  };
  if(!Object.hasOwn(descriptions,name))return null;
  (window.testBriefCalls??=[]).push(name);
  const [sentence,color]=descriptions[name],canvas=document.createElement("canvas");
  canvas.width=320;canvas.height=180;
  const context=canvas.getContext("2d");
  context.fillStyle=color;context.fillRect(0,0,320,180);
  return {status:"ok",title:name,intro:sentence+" Cette seconde phrase appartient à la présentation complète.",
   source:"https://fr.wikipedia.org/wiki/"+name,sourceLicense:"CC BY-SA",
   photo:{name:"Image de test de "+name,author:"Auteur de test",license:"CC BY-SA 4.0",
    licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0/",
    file:"https://commons.wikimedia.org/wiki/File:Test_"+name+".jpg",data:canvas.toDataURL("image/jpeg")}};
 },
 roadRoute:async(from,to)=>{
  (window.testRoadCalls??=[]).push([from.latitude,to.latitude]);
  const short=from.latitude===3.45&&to.latitude===2.44;
  return {status:"ok",source:"openrouteservice",route:{mode:"driving-car",from,to,
   distanceMeters:short?125000:465000,durationSeconds:short?5400:25200,observedAt:new Date().toISOString()}};
 },
 createItineraryTrip:async payload=>{
  window.testCreatedTrip=payload;
  if(window.holdCreation)await new Promise(resolve=>window.finishCreation=resolve);
  throw Object.assign(Error("Enregistrement simulé"),{status:400});
 },
 discoverExperiences:async(latitude,longitude,kind)=>{
  (window.testDesignerCalls??=[]).push(latitude);
  const place=(id,title,kind,tag)=>({id:"node/"+id,title,kind,tag,latitude:latitude+0.001,longitude,
   sourceUrl:"https://www.openstreetmap.org/node/"+id});
  const key=Math.round(latitude*100);
  const places=[place(key*10,"Musée local "+key,"culture","museum")];
  if(latitude!==2.44)places.push(place(key*10+1,"Hôtel cartographié "+key,"hotel","hotel"));
  return {status:"ok",source:"OpenStreetMap",kind,radiusMeters:kind==="highlights"?10000:5000,latitude,longitude,
   observedAt:new Date().toISOString(),places};
 },
 hotelSandbox:async request=>{
  const live={mode:"sandbox",provider:"LiteAPI"};
  if(request.action==="sandbox-availability-status")return {...live,status:window.fixtureSandboxDisabled?"not-configured":"ready"};
  if(request.action==="sandbox-hotel-photos")return {...live,status:"ok",id:request.id,
   photos:["https://static.cupid.travel/hotels/101.jpg","https://static.cupid.travel/hotels/102.jpg"]};
  if(request.action!=="sandbox-availability")throw Error("unexpected supplier request");
  window.testHotelRequest=request;
  window.testSandboxSearches=(window.testSandboxSearches||0)+1;
  if(window.testSandboxResult){
   const failure=window.testSandboxResult;
   return {...live,status:"ok",currency:request.currency,offset:0,observedAt:new Date().toISOString(),
    legs:request.stages.map(stage=>({checkin:stage.checkin,checkout:stage.checkout,
     offers:failure==="no-offers"?[]:null,...(failure==="no-offers"?{}:{failure})}))};
  }
  const offset=window.fixtureHotelOffset??(request.offsets.includes(1)?1:0);
  const shift=date=>new Date(Date.parse(date)+offset*86400000).toISOString().slice(0,10);
  return {...live,status:"ok",currency:request.currency,offset,observedAt:new Date().toISOString(),
   legs:request.stages.map(stage=>({checkin:shift(stage.checkin),checkout:shift(stage.checkout),
    offers:offset||["2099-01-11","2027-05-11"].includes(stage.checkin)?Array.from({length:8},(_,i)=>({id:"lp"+i,
     name:i?"Hôtel de test "+i:"Collection O 83775 Hôtel Méditerranée-sur-la-promenade-de-la-Calanque-et-du-Port",
     amount:350+25*i,photo:"https://static.cupid.travel/hotels/101.jpg",rating:8.7,reviews:100,
     latitude:stage.latitude,longitude:stage.longitude})):[]}))};
 },
 discoverPlaces:async()=>null,
 discoverWikidataHotels:async(latitude,longitude)=>({status:"ok",source:"Wikidata",latitude,longitude,radiusMeters:5000,observedAt:new Date().toISOString(),places:[{id:"Q123",title:"Hôtel documenté (fixture)",latitude,longitude,sourceUrl:"https://www.wikidata.org/wiki/Q123"}]})
};
(async()=>{
 const options=process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE,args:["--no-sandbox"]}:{};
 const browser=await chromium.launch(options);
 try{
  const page=await browser.newPage({viewport:{width:412,height:915},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(75000);
  // Poll from Node so the WebView's script policy also applies in the browser fixture.
  async function waitForPage(predicate,arg){
   const deadline=Date.now()+30000;
   do {
    if(await page.evaluate(predicate,arg))return;
    await new Promise(resolve=>setTimeout(resolve,100));
   }while(Date.now()<deadline);
   assert.fail("Browser state did not settle for "+predicate.toString());
  }
  page.on("pageerror",e=>console.error(e.message));
  await page.route("**/*",route=>{
   const u=new URL(route.request().url());if(u.origin!=="https://appassets.androidplatform.net"||!u.pathname.startsWith("/assets/lab/"))return route.abort();
   const f=path.join(root,u.pathname.split("/assets/lab/")[1]);
   // Advance only the mocked tourism queue. destination-summary-test covers real cooldown semantics.
   if(f.endsWith("/cloud-ui.js")){
    const source=fs.readFileSync(f,"utf8");
    const queue="const queueTourism=createTourismQueue();";
    assert(source.includes(queue));
    return route.fulfill({contentType:"application/javascript",body:source.replace(queue,
     "let fixtureClock=0;const queueTourism=createTourismQueue(()=>fixtureClock,(fn,delay)=>setTimeout(()=>{fixtureClock+=delay;fn()},0));")});
   }
   if(f.endsWith("/auth.js"))return route.fulfill({contentType:"application/javascript",body:"const CITIES="+JSON.stringify(cities)+";globalThis.LabAuth={"+Object.entries(fake).map(([k,v])=>k+":"+v.toString()).join(",")+"};"});
   return fs.existsSync(f)?route.fulfill({path:f}):route.fulfill({status:404});
  });
  await page.route("https://static.cupid.travel/hotels/*.jpg",route=>route.fulfill({
   contentType:"image/png",body:Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aalsAAAAASUVORK5CYII=","base64")
  }));
  await page.goto("https://appassets.androidplatform.net/assets/lab/index.html");
  await page.locator("input[type=email]").fill("fake@example.invalid");
  await page.locator("input[type=password]").fill("fixture");
  await page.getByRole("button",{name:"Se connecter",exact:true}).click();
  await page.getByRole("button",{name:"Créer un voyage",exact:true}).click();
  async function checkHeader(step){
   const layout=await page.evaluate(()=>{
    const rect=selector=>document.querySelector(selector).getBoundingClientRect();
    const [intro,title,subtitle]=Array.from(document.querySelectorAll(".trip-heading>*"),x=>x.getBoundingClientRect());
    const bars=rect(".wizard-bars"),label=rect(".wizard-label");
    return {gaps:[title.top-intro.bottom,subtitle.top-title.bottom,bars.top-subtitle.bottom,label.top-bars.bottom],
     heights:Array.from(document.querySelectorAll(".wizard-bars button"),x=>x.getBoundingClientRect().height)};
   });
   assert(layout.gaps.every(g=>g>=-1&&g<=3),JSON.stringify(layout));
   assert.equal(layout.heights.length,5);
   assert(layout.heights.every(h=>h>=44));
   assert.equal(await page.locator(".wizard-label small").textContent(),"Étape "+step+" sur 5");
  }
  await checkHeader(1);
  assert.equal(await page.getByText("Autres villes à inclure dans ce voyage",{exact:false}).count(),0);
  await page.getByLabel("Où rêves-tu de partir ?").fill("Colombie");
  await page.getByRole("button",{name:/Colombie · Pays/}).click();
  await page.getByRole("button",{name:"Par mois",exact:true}).click();
  await page.getByLabel("Premier mois possible").fill("2099-01");
  await page.getByLabel("Dernier mois possible").fill("2099-02");
  await page.getByLabel("Durée souhaitée (nuits)").fill("12");
  await page.getByRole("button",{name:"Continuer · personnaliser",exact:true}).click();
  await page.getByLabel("D’où pars-tu ?").fill("Toulouse");
  await page.getByRole("button",{name:"Standard",exact:true}).click();
  assert.deepEqual(await page.getByRole("group",{name:"Quel type de séjour veux-tu ?"}).getByRole("button").allTextContents(),
   ["Une seule ville","Plusieurs villes, même pays","Plusieurs pays"]);
  await page.getByRole("button",{name:"Plusieurs villes, même pays",exact:true}).click();
  await page.getByRole("button",{name:"Voir les propositions",exact:true}).click();
  for(const name of ["Bogotá","Cali"])await page.getByRole("button",{name:"Choisir "+name,exact:true}).click();
  await page.getByLabel("Nom de ville",{exact:true}).fill("Alicante");
  await page.getByRole("button",{name:"Rechercher",exact:true}).click();
  await page.getByText("Aucune ville trouvée dans le pays retenu · Colombie.",{exact:true}).waitFor();
  assert.equal(await page.getByRole("button",{name:"Choisir Alicante",exact:true}).count(),0);
  await page.getByLabel("Nom de ville",{exact:true}).fill("Popayán");
  await page.getByRole("button",{name:"Rechercher",exact:true}).click();
  await page.getByRole("button",{name:"Choisir Popayán",exact:true}).click();
  assert.deepEqual(await page.locator(".selected-city-list button").allTextContents(),["1. Bogotá · Retirer","2. Cali · Retirer","3. Popayán · Retirer"]);
  await page.getByRole("button",{name:"3. Popayán · Retirer",exact:true}).click();
  await page.getByRole("button",{name:"Choisir Popayán",exact:true}).click();
  await waitForPage(()=>!Array.from(document.querySelectorAll(".destination-advice:not([hidden])")).some(n=>n.textContent.includes("Consultation")));
  await page.getByRole("button",{name:"Continuer · mon itinéraire",exact:true}).click();
  assert.deepEqual(await page.locator(".route-timeline .route-node strong").allTextContents(),["Bogotá","Cali","Popayán"]);
  const extraStage=page.getByLabel("Ajouter une étape de ton choix",{exact:true});
  await extraStage.fill("Alicante");
  await page.getByText("Aucune ville trouvée dans le pays retenu · Colombie.",{exact:true}).filter({visible:true}).waitFor();
  assert.equal(await page.getByRole("button",{name:"Alicante · Espagne",exact:true}).count(),0);
  await extraStage.fill("");
  const timeline=page.locator(".route-timeline .route-node strong");
  await page.getByText("Voiture suggérée.",{exact:true}).waitFor();
  await page.getByText("Retour · Popayán → Bogotá",{exact:true}).waitFor();
  await waitForPage(()=>window.testRoadCalls?.length===3);
  await waitForPage(()=>window.testDesignerCalls?.includes(4.71));
  assert.equal(await page.evaluate(()=>window.testCreatedTrip),undefined);
  assert.equal(await page.getByRole("heading",{name:"Sécurité",exact:true}).count(),0);
  assert.deepEqual(await page.evaluate(()=>window.testRoadCalls),[[4.71,3.45],[3.45,2.44],[2.44,4.71]]);
  const estimate=page.locator(".itinerary-budget");
  await estimate.getByText("Détail du budget",{exact:true}).click();
  const costLines=estimate.locator(".itinerary-budget-lines p");
  await costLines.first().getByText(/Vol aller · Toulouse → Bogotá/).waitFor();
  await costLines.nth(1).getByText(/Vol retour · Bogotá → Toulouse/).waitFor();
  const suggested=(await estimate.locator(":scope > strong").textContent()).replace(/\D/g,"");
  const keep=estimate.getByRole("button",{name:"Garder ce budget",exact:true});
  await keep.click();
  assert.match(await estimate.locator(":scope > :first-child").textContent(),/^Budget retenu · /);
  assert.equal(await estimate.locator("strong").isVisible(),false);
  assert.equal(await costLines.first().isVisible(),false);
  await estimate.getByText("Détail du budget",{exact:true}).click();
  assert(await keep.isDisabled());
  await costLines.getByText(/Transfert · Bogotá → Cali/).waitFor();
  await estimate.getByText("Détail du budget",{exact:true}).click();
  await page.getByRole("button",{name:"Modifier le montant",exact:true}).click();
  const budget=page.getByLabel("Budget total pour tous les voyageurs",{exact:true});
  assert.equal(await budget.inputValue(),suggested);
  assert(await budget.evaluate(el=>el===document.activeElement));
  await budget.fill("10");
  await budget.press("Tab");
  await estimate.getByText(/Budget insuffisant selon cette estimation\. Il manque au moins/).waitFor();
  assert.equal(await estimate.locator("strong").isVisible(),false);
  await estimate.getByText("Détail du budget",{exact:true}).click();
  await budget.fill("2500");
  await budget.press("Tab");
  await page.locator(".itinerary-budget-allocation").getByText(/Budget indiqué.*2.*500/).waitFor();
  const proposeRoute=page.getByRole("button",{name:"Proposer le meilleur itinéraire",exact:true});
  assert.equal(await proposeRoute.count(),0);
  assert.equal(await page.getByRole("button",{name:/^(Monter|Descendre) /}).count(),0);
  await page.getByText(/Ordre proposé .* de trajets estimés/).waitFor();
  assert.deepEqual(await timeline.allTextContents(),["Bogotá","Cali","Popayán"]);
  const duration=page.getByLabel("Trajet depuis Bogotá (minutes, facultatif)");
  await duration.fill("777");
  const rise=page.getByRole("button",{name:"Déplacer Popayán avec les flèches haut et bas",exact:true});
  await rise.press("ArrowUp");
  assert.deepEqual(await timeline.allTextContents(),["Bogotá","Popayán","Cali"]);
  assert(await rise.evaluate(button=>button===document.activeElement));

  await page.setViewportSize({width:320,height:915});
  const rowAt=index=>page.locator('[data-route-index="'+index+'"]');
  const firstRow=rowAt(0);
  const geometry=await firstRow.locator(".route-stage-heading").evaluate(heading=>{
   const [title,grip]=heading.children,original=title.textContent;
   title.textContent="1. Une ville avec un intitulé suffisamment long pour passer sur plusieurs lignes · Colombie";
   const range=document.createRange();range.selectNodeContents(title);
   const boxes={
    title:title.getBoundingClientRect().toJSON(),grip:grip.getBoundingClientRect().toJSON(),
    header:heading.getBoundingClientRect().toJSON(),lines:range.getClientRects().length,
    strokes:(grip.querySelector("svg path").getAttribute("d").match(/M/g)||[]).length,
    action:getComputedStyle(grip).touchAction,label:grip.textContent
   };
   title.textContent=original;return boxes;
  });
  assert(geometry.lines>1&&geometry.title.right<=geometry.grip.left);
  assert(Math.abs(geometry.grip.right-geometry.header.right)<1&&Math.abs(geometry.grip.top-geometry.title.top)<1);
  assert(geometry.grip.width>=44&&geometry.grip.height>=44);
  assert.equal(geometry.strokes,3);
  assert.equal(geometry.label,"");
  assert.equal(geometry.action,"none");

  const touch=await page.context().newCDPSession(page);
  const center=rect=>({x:rect.x+rect.width/2,y:rect.y+rect.height/2});
  const send=(type,...touchPoints)=>touch.send("Input.dispatchTouchEvent",{type,touchPoints});
  async function moveFinger(a,b){
   await send("touchStart",a);
   for(let i=1;i<=8;i++)await send("touchMove",{x:a.x+(b.x-a.x)*i/8,y:a.y+(b.y-a.y)*i/8});
  }
  async function dragStage(from,to){
   await firstRow.evaluate(row=>{row.scrollIntoView({block:"start"});window.scrollBy(0,-104)});
   const grip=await rowAt(from).locator(".route-stage-grip").boundingBox();
   const target=await rowAt(to).locator(".route-stage-heading").boundingBox();
   assert(grip&&target);
   await moveFinger(center(grip),center(target));
   await rowAt(to).evaluate(row=>new Promise(resolve=>requestAnimationFrame(()=>resolve(row.classList.contains("route-drop-target"))))).then(assert.ok);
   await send("touchEnd");
   assert.equal(await page.locator(".route-drop-target").count(),0);
  }

  const originalOrder=await timeline.allTextContents();
  await firstRow.evaluate(row=>row.scrollIntoView({block:"center"}));
  const titleArea=center(await firstRow.locator(".route-stage-heading strong").boundingBox());
  const beforeScroll=await page.evaluate(()=>scrollY);
  await moveFinger(titleArea,{x:titleArea.x,y:titleArea.y-130});
  await send("touchEnd");
  await waitForPage(previous=>scrollY>previous,beforeScroll);
  assert.deepEqual(await timeline.allTextContents(),originalOrder);

  await page.waitForTimeout(500); // Laisser finir le défilement inertiel avant de saisir la poignée.
  await firstRow.evaluate(row=>row.scrollIntoView({block:"center"}));
  const draggable=center(await firstRow.locator(".route-stage-grip").boundingBox());
  const beforeAutoScroll=await page.evaluate(()=>scrollY);
  await moveFinger(draggable,{x:draggable.x,y:page.viewportSize().height-35});
  await waitForPage(previous=>scrollY>previous,beforeAutoScroll);
  await send("touchCancel");
  assert.deepEqual(await timeline.allTextContents(),originalOrder);

  await dragStage(1,0);
  assert.deepEqual(await timeline.allTextContents(),["Popayán","Bogotá","Cali"]);
  await dragStage(0,1);
  assert.deepEqual(await timeline.allTextContents(),originalOrder);
  await dragStage(1,0);
  await touch.detach();
  assert.deepEqual(await timeline.allTextContents(),["Popayán","Bogotá","Cali"]);
  await page.setViewportSize({width:412,height:915});
  console.log("PASS: right-aligned 44 px three-line grips on a 320 px screen, touch reorder both ways, keyboard focus, native scrolling and drag auto-scroll.");
  assert.equal(await duration.inputValue(),"777");
  await costLines.first().getByText(/Vol aller · Toulouse → Popayán/).waitFor();
  await costLines.nth(1).getByText(/Vol retour · Popayán → Toulouse/).waitFor();
  assert.equal(await budget.inputValue(),"2500");
  await estimate.getByText(/Budget retenu · 2.*500/).waitFor();
  await waitForPage(()=>window.testRoadCalls.some(([from,to])=>from===2.44&&to===4.71));
  assert.equal(await page.evaluate(()=>window.testRoadCalls.filter(([from,to])=>from===4.71&&to===3.45).length),1);
  await page.getByRole("button",{name:"Voir mon séjour",exact:true}).click();
  await page.getByText("La disponibilité des hôtels sera recherchée quand le séjour aura des dates précises.",{exact:true}).waitFor();
  assert.equal(await page.getByText("Hôtel documenté (fixture)",{exact:true}).count(),0);
  await page.locator(".designer-programme").getByText("Musée local 345",{exact:true}).waitFor();
  const documentedHotels=page.locator(".documented-hotel-stage").filter({hasText:"Popayán"});
  await documentedHotels.getByText("Popayán · Hébergements documentés",{exact:true}).click();
  const documentedHotel=documentedHotels.locator("article").filter({hasText:"Hôtel documenté (fixture)"});
  await documentedHotel.getByRole("button",{name:"Retenir cet hébergement",exact:true}).click();
  await page.locator(".designer-programme").getByText("Hébergement proposé · Hôtel documenté (fixture)",{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>window.testSandboxSearches),undefined);
  assert.equal(await page.evaluate(()=>window.testCreatedTrip),undefined);
  await page.evaluate(()=>window.holdCreation=true);
  await page.getByRole("button",{name:"Créer ce voyage",exact:true}).click();
  await waitForPage(()=>Boolean(window.testCreatedTrip));
  const saving=page.locator(".trip-saving");
  assert.deepEqual(await saving.boundingBox(),{x:0,y:0,...page.viewportSize()});
  assert.match(await saving.evaluate(e=>getComputedStyle(e,"::before").backgroundImage),/05[.]png/);
  await page.evaluate(()=>{window.holdCreation=false;window.finishCreation()});
  await page.getByText(/Enregistrement simulé/).waitFor();
  assert.equal(await saving.count(),0);
  const payload=await page.evaluate(()=>window.testCreatedTrip);
  if(process.env.TRIP_FIXTURES)fs.writeFileSync(path.join(process.env.TRIP_FIXTURES,"v20.json"),JSON.stringify(payload));
  assert.equal(payload.p_trip.p_title,"Escales · Popayán → Bogotá → Cali");
  assert.equal(payload.p_trip.p_destination,"Popayán");
  assert.equal(payload.p_preferences.geographic_stops[0].name,"Popayán");
  assert.equal(payload.p_trip.p_destination_id,payload.p_preferences.geographic_stops[0].id);
  assert.equal(payload.p_preferences.budget,2500);
  const monthHotels=await page.evaluate(id=>JSON.parse(localStorage.getItem("evasion-designer-pending-v1:test-account:"+id)).filter(item=>item.p_kind==="hotel"),payload.p_trip.p_id);
  assert.deepEqual(monthHotels.map(item=>[item.p_title,item.p_destination,item.p_day,item.p_end_day,item.p_confirmed,item.p_expense]),
   [["Hôtel documenté (fixture)",payload.p_trip.p_destination_id,null,null,false,null]]);
  assert.match(monthHotels[0].p_notes,/Tarif, disponibilité et horaires non vérifiés/);
  console.log("PASS: a deliberately selected documented hotel saves without dates, a price, or a provider query; Colombia keeps the manual route and budget.");

  async function newTrip(){
   await page.goto("https://appassets.androidplatform.net/assets/lab/index.html");
   await page.locator("input[type=email]").fill("fake@example.invalid");
   await page.locator("input[type=password]").fill("fixture");
   await page.getByRole("button",{name:"Se connecter",exact:true}).click();
   await page.getByRole("button",{name:"Créer un voyage",exact:true}).click();
  }
  async function preferences(nights){
   await page.getByRole("button",{name:"Par mois",exact:true}).click();
   await page.getByLabel("Premier mois possible").fill("2099-01");
   await page.getByLabel("Durée souhaitée (nuits)").fill(nights);
   await page.getByRole("button",{name:"Continuer · personnaliser",exact:true}).click();
   await page.getByLabel("D’où pars-tu ?").fill("Toulouse");
  }
  const proposals=page.getByRole("button",{name:"Voir les propositions",exact:true});
  const directItinerary=page.getByRole("button",{name:"Voir l’itinéraire proposé",exact:true});
  const stay=page.getByRole("button",{name:"Une seule ville",exact:true});
  const city=page.getByLabel("Ville du séjour");
  const matches=page.locator(".route-timeline .route-node strong");

  await newTrip();
  await page.getByRole("button",{name:"Inspirez-moi",exact:true}).click();
  await preferences("7");
  await page.getByText("Le budget sera estimé après le choix des villes.",{exact:true}).waitFor();
  assert.equal(await page.getByLabel("Budget total pour tous les voyageurs (facultatif)").inputValue(),"");
  await stay.click();
  await proposals.click();
  await city.waitFor();
  await waitForPage(()=>!Array.from(document.querySelectorAll(".destination-advice:not([hidden])")).some(n=>n.textContent.includes("Consultation")));
  const advice=page.locator(".destination-advice:visible").getByRole("checkbox");
  for(const field of await advice.all())await field.check();
  await page.getByRole("button",{name:"Continuer · mon itinéraire",exact:true}).click();
  await page.locator(".itinerary-budget").getByRole("heading",{name:"Budget estimé",exact:true}).waitFor();
  assert(await page.locator(".itinerary-budget").getByRole("button",{name:"Garder ce budget",exact:true}).isEnabled());
  console.log("PASS: open destination defers the budget until a city is selected and offers an estimate without a manually entered amount.");

  {
   await newTrip();
   await page.getByRole("button",{name:"Inspirez-moi",exact:true}).click();
   await preferences("7");
   assert(await page.locator(".event-wish").isHidden());
   await page.getByLabel("Adultes",{exact:true}).fill("2");
   await page.getByLabel("Enfants",{exact:true}).fill("0");
   await page.getByRole("checkbox",{name:"Gastronomie",exact:true}).check();
   await page.getByRole("button",{name:"Standard",exact:true}).click();
   await page.getByLabel("Budget total pour tous les voyageurs (facultatif)").fill("2100");
   await page.getByRole("button",{name:"Une seule ville",exact:true}).click();
   await proposals.click();
   const results=page.locator(".destination-proposals .destination-choice");
   const more=page.getByRole("button",{name:"Charger plus de destinations",exact:true});
   const end=page.getByText("Toutes les propositions disponibles sont affichées.",{exact:true});
   const expected=await page.evaluate(()=>LabModel.destinationIdeas("open",[],{
    origin:"Toulouse",adults:2,children:0,interests:["food"],budget:2100,budget_currency:"EUR",comfort:"standard",trip_nights:7
   },Infinity).map(x=>"Choisir "+x.name));
   expected.unshift(...expected.splice(expected.indexOf("Choisir Bordeaux"),1));
   assert(expected.length>24&&expected.length%8!==0);
   assert.deepEqual(await results.allTextContents(),expected.slice(0,8));
   assert.equal(await more.evaluate(el=>el.nextElementSibling.textContent),"Continuer · mon itinéraire");
   await results.first().click();
   for(const shown of [16,24]){
    await more.tap();
    assert.deepEqual(await results.allTextContents(),expected.slice(0,shown));
    assert.equal(await results.first().getAttribute("aria-pressed"),"true");
    assert(await results.nth(shown-8).evaluate(button=>button===document.activeElement));
   }
   for(let shown=24;shown<expected.length;shown+=8){
    await more.tap();
    assert.deepEqual(await results.allTextContents(),expected.slice(0,shown+8));
   }
   assert(await end.isVisible());
   assert.equal(await more.isVisible(),false);
   assert.equal(new Set(await results.allTextContents()).size,expected.length);

   await newTrip();
   await page.evaluate(()=>{window.testSpanishProposals=true});
   await page.getByRole("button",{name:"Inspirez-moi",exact:true}).click();
   await preferences("12");
   await page.getByRole("button",{name:"Plusieurs villes, même pays",exact:true}).click();
   await proposals.click();
   assert(await page.locator(".destination-country-proposals .destination-choice").count()>1);
   assert.equal(await page.getByLabel("Nom de ville",{exact:true}).count(),0);
   await page.getByLabel("Nom du pays",{exact:true}).fill("Espagne");
   const countryPhoto=page.getByRole("heading",{name:"Chercher un autre pays",exact:true}).locator("..").locator(".destination-suggestion-photo img").first();
   await page.getByLabel("Nom du pays",{exact:true}).scrollIntoViewIfNeeded();
   await countryPhoto.waitFor({timeout:8000});
   assert(await countryPhoto.evaluate(async img=>{await img.decode();return img.naturalWidth>0}));
   await page.getByRole("heading",{name:"Chercher un autre pays",exact:true}).locator("..").getByRole("button",{name:"Choisir Espagne",exact:true}).click();
   const search=page.getByRole("heading",{name:"Ajouter une autre ville",exact:true}).locator("..");
   await search.getByLabel("Nom de ville",{exact:true}).fill("Alicante");
   await search.getByRole("button",{name:"Rechercher",exact:true}).click();
   await search.getByRole("button",{name:"Choisir Alicante",exact:true}).click();
   await more.waitFor();
   const firstPage=await results.allTextContents();
   assert.equal(firstPage.length,8);
   await more.tap();
   const spain=await results.allTextContents();
   assert.deepEqual(spain.slice(0,8),firstPage);
   assert.equal(spain.length,13);
   assert.equal(new Set(spain).size,13);
   assert.equal(spain.includes("Choisir Nantes"),false);
   assert.equal(await results.filter({hasText:/^Choisir Alicante$/}).getAttribute("aria-pressed"),"true");
   assert(await end.isVisible());
   console.log("PASS: ordered batches of eight, preserved selections, final short batch and deduplicated live results limited to the chosen country.");
  }

  {
   await newTrip();
   await page.getByRole("button",{name:"Inspirez-moi",exact:true}).click();
   await preferences("12");
   const sameCountry=page.getByRole("button",{name:"Plusieurs villes, même pays",exact:true});
   const manualBudget=page.getByLabel("Budget total pour tous les voyageurs (facultatif)");
   await manualBudget.fill("2500");
   await page.getByRole("button",{name:"Équilibré",exact:true}).click();
   await sameCountry.click();
   await proposals.click();
   const scope=page.locator(".destination-country-scope");
   const search=page.getByRole("heading",{name:"Ajouter une autre ville",exact:true}).locator("..");
   async function chooseSearch(name){
    await search.getByLabel("Nom de ville",{exact:true}).fill(name);
    await search.getByRole("button",{name:"Rechercher",exact:true}).click();
    await search.getByRole("button",{name:"Choisir "+name,exact:true}).click();
   }
   const picks=page.locator(".selected-city-list:visible button");
   await page.getByRole("heading",{name:"Choisir un pays",exact:true}).waitFor();
   assert(await page.locator(".destination-country-proposals .destination-choice").count()>1);
   await page.getByLabel("Nom du pays",{exact:true}).fill("Espagne");
   await page.getByRole("heading",{name:"Chercher un autre pays",exact:true}).locator("..").getByRole("button",{name:"Choisir Espagne",exact:true}).click();
   await chooseSearch("Alicante");
   await scope.getByText("Espagne",{exact:true}).waitFor();
   await page.getByRole("button",{name:"Continuer · mon itinéraire",exact:true}).click();
   assert.equal(await page.locator(".wizard-label small").textContent(),"Étape 3 sur 5");
   await checkHeader(3);
   await page.getByRole("status").filter({hasText:/^Choisis au moins deux villes différentes dans le même pays\.$/}).waitFor();
   await page.getByRole("button",{name:"Choisir Valence",exact:true}).click();
   assert.deepEqual(await picks.allTextContents(),["1. Alicante · Retirer","2. Valence · Retirer"]);
   await page.getByRole("button",{name:"Modifier mes préférences",exact:true}).click();
   assert.equal(await sameCountry.getAttribute("aria-pressed"),"true");
   assert.equal(await manualBudget.inputValue(),"2500");
   assert.equal(await page.getByRole("button",{name:"Équilibré",exact:true}).getAttribute("aria-pressed"),"true");
   await proposals.click();
   await picks.first().click();
   await scope.getByText("Espagne",{exact:true}).waitFor();
   await scope.getByRole("button",{name:"Changer de pays",exact:true}).click();
   assert.deepEqual(await picks.allTextContents(),[]);
   await page.getByRole("heading",{name:"Choisir un pays",exact:true}).waitFor();
   await page.getByLabel("Nom du pays",{exact:true}).fill("Portugal");
   await page.getByRole("heading",{name:"Chercher un autre pays",exact:true}).locator("..").getByRole("button",{name:"Choisir Portugal",exact:true}).click();
   await chooseSearch("Lisbonne");
   await scope.getByText("Portugal",{exact:true}).waitFor();
   assert.deepEqual(await picks.allTextContents(),["1. Lisbonne · Retirer"]);
   await page.getByRole("button",{name:"Modifier les destinations et dates",exact:true}).click();
   await page.getByRole("button",{name:"Je sais où partir",exact:true}).click();
   await page.getByLabel("Où rêves-tu de partir ?").fill("Alicante");
   await page.getByRole("button",{name:"Alicante · Espagne",exact:true}).click();
   await page.getByRole("button",{name:"Continuer · personnaliser",exact:true}).click();
   assert.equal(await manualBudget.inputValue(),"2500");
   await proposals.click();
   await scope.getByText("Espagne",{exact:true}).waitFor();
   assert.deepEqual(await picks.allTextContents(),["1. Alicante · Retirer"]);
   console.log("PASS: explicit country-first selection, several suggested countries, country scope retained on back, and changing country drops incompatible selections.");

   await newTrip();
   await page.getByLabel("Où rêves-tu de partir ?").fill("Colombie");
   await page.getByRole("button",{name:/Colombie · Pays/}).click();
   await preferences("12");
   await page.getByRole("button",{name:"Plusieurs pays",exact:true}).click();
   await proposals.click();
   await page.getByLabel("Nom du pays",{exact:true}).fill("Espagne");
   await page.getByRole("button",{name:"Espagne",exact:true}).click();
   await page.getByRole("button",{name:"Choisir les villes",exact:true}).click();
   await page.getByRole("button",{name:"Choisir Bogotá",exact:true}).click();
   await page.getByRole("button",{name:"Continuer · mon itinéraire",exact:true}).click();
   assert.equal(await page.locator(".wizard-label small").textContent(),"Étape 3 sur 5");
   await page.getByRole("status").filter({hasText:/^Choisis au moins deux pays différents pour ce type de séjour\.$/}).waitFor();
   await chooseSearch("Alicante");
   assert.deepEqual(await picks.allTextContents(),["1. Bogotá · Colombie · Retirer","2. Alicante · Espagne · Retirer"]);
   await waitForPage(()=>!Array.from(document.querySelectorAll(".destination-advice:not([hidden])")).some(node=>node.textContent.includes("Consultation")));
   await page.getByRole("button",{name:"Continuer · mon itinéraire",exact:true}).click();
   assert.deepEqual(await matches.allTextContents(),["Bogotá","Alicante"]);
   await page.locator("[data-route-index=\"1\"]").getByRole("button",{name:"Retirer",exact:true}).click();
   assert(await page.getByRole("button",{name:"Voir mon séjour",exact:true}).isDisabled());
   await page.locator(".itinerary-preview").getByRole("alert").filter({hasText:/^Choisis au moins deux pays différents pour ce type de séjour\.$/}).waitFor();
   await page.getByLabel("Ajouter une étape de ton choix").fill("Alicante");
   await page.getByRole("button",{name:"Alicante · Espagne",exact:true}).click();
   assert.deepEqual(await matches.allTextContents(),["Bogotá","Alicante"]);
   await page.getByRole("button",{name:"Retour · destination",exact:true}).click();
   assert.deepEqual(await picks.allTextContents(),["1. Bogotá · Colombie · Retirer","2. Alicante · Espagne · Retirer"]);
   console.log("PASS: several countries can be selected and restored in a trip that started with a known country.");
  }

  {
   await newTrip();
   await page.getByLabel("Où rêves-tu de partir ?").fill("Colombie");
   await page.getByRole("button",{name:/Colombie · Pays/}).click();
   await preferences("10");
   await page.getByRole("button",{name:"Détendu",exact:true}).click();
   await page.getByRole("button",{name:"Plusieurs villes, même pays",exact:true}).click();
   await proposals.click();
   for(const name of ["Bogotá","Cali"])await page.getByRole("button",{name:"Choisir "+name,exact:true}).click();
   await page.getByLabel("Nom de ville",{exact:true}).fill("Popayán");
   await page.getByRole("button",{name:"Rechercher",exact:true}).click();
   await page.getByRole("button",{name:"Choisir Popayán",exact:true}).click();
   const next=page.getByRole("button",{name:"Continuer · mon itinéraire",exact:true});
   const warning=page.locator(".itinerary-night-warning:visible");
   const picks=page.locator(".selected-city-list:visible button");
   await next.click();
   await warning.getByRole("alert").getByText(/3 destinations pour 10 nuits.*au moins 12 nuits/).waitFor();
   assert.equal(await page.locator(".wizard-label small").textContent(),"Étape 3 sur 5");
   assert.equal(await warning.getByRole("button").count(),3);
   await warning.getByRole("button",{name:"Revoir mes préférences",exact:true}).click();
   assert.equal(await page.evaluate(()=>document.activeElement.textContent),"Détendu");
   await page.getByRole("button",{name:"Équilibré",exact:true}).click();
   await proposals.click();
   assert.deepEqual(await picks.allTextContents(),["1. Bogotá · Retirer","2. Cali · Retirer","3. Popayán · Retirer"]);
   await next.click();
   const final=page.getByRole("button",{name:"Voir mon séjour",exact:true});
   await final.waitFor();
   await page.getByRole("button",{name:"Déplacer Popayán avec les flèches haut et bas",exact:true}).press("ArrowUp");
   assert.deepEqual(await matches.allTextContents(),["Bogotá","Popayán","Cali"]);
   await page.getByRole("button",{name:"Modifier le montant",exact:true}).click();
   const budget=page.getByLabel("Budget total pour tous les voyageurs",{exact:true});
   await budget.fill("2700");
   await budget.press("Tab");
   const minutes=page.getByLabel("Trajet depuis Bogotá (minutes, facultatif)");
   await minutes.fill("1500");
   await warning.getByRole("alert").getByText(/3 destinations pour 10 nuits.*au moins 11 nuits/).waitFor();
   assert(await final.isDisabled());
   await minutes.fill("60");
   assert(await final.isEnabled());
   await page.getByRole("button",{name:"Retour · destination",exact:true}).click();
   assert.deepEqual(await picks.allTextContents(),["1. Bogotá · Retirer","2. Popayán · Retirer","3. Cali · Retirer"]);
   await next.click();
   assert.deepEqual(await matches.allTextContents(),["Bogotá","Popayán","Cali"]);
   assert.equal(await minutes.inputValue(),"60");
   await page.getByRole("button",{name:"Modifier mes préférences",exact:true}).click();
   await page.getByRole("button",{name:"Détendu",exact:true}).click();
   assert.equal(await page.getByLabel("Budget total pour tous les voyageurs (facultatif)").inputValue(),"2700");
   await proposals.click();
   await next.click();
   await page.locator(".wizard-bars button").first().click();
   assert.equal(await page.getByLabel("Durée souhaitée (nuits)").inputValue(),"10");
   await page.getByLabel("Durée souhaitée (nuits)").fill("12");
   await page.getByRole("button",{name:"Continuer · personnaliser",exact:true}).click();
   assert.equal(await page.getByRole("button",{name:"Détendu",exact:true}).getAttribute("aria-pressed"),"true");
   await proposals.click();
   assert.deepEqual(await picks.allTextContents(),["1. Bogotá · Retirer","2. Popayán · Retirer","3. Cali · Retirer"]);
   await next.click();
   assert.equal(await minutes.inputValue(),"60");
   await page.getByRole("button",{name:"Modifier le montant",exact:true}).click();
   assert.equal(await budget.inputValue(),"2700");
   await final.click();
   await page.locator(".wizard-label small").getByText("Étape 5 sur 5",{exact:true}).waitFor();
   await checkHeader(5);
   console.log("PASS: night limit before itinerary, transfer-driven limit, direct focus on rhythm/duration, and retained order, budget and route details through step 5.");
   const stepButton=n=>page.locator(".wizard-bars button").nth(n-1);
   await stepButton(1).click();
   await page.getByLabel("Durée souhaitée (nuits)").fill("10");
   await stepButton(2).click();
   await stepButton(3).click();
   await stepButton(4).click();
   await warning.getByRole("button",{name:"Continuer comme ça"}).click();
   await final.waitFor();
   assert(await final.isEnabled());
   await stepButton(3).click();
   await stepButton(4).click();
   await warning.getByRole("button",{name:"Ajouter 2 nuits"}).click();
   await final.waitFor();
   await stepButton(5).click();
   await page.locator(".wizard-label small").getByText("Étape 5 sur 5",{exact:true}).waitFor();
   await stepButton(1).click();
   assert.equal(await page.getByLabel("Durée souhaitée (nuits)").inputValue(),"12");
   console.log("PASS: wizard shortcuts, optional pace and persisted extension");
   if(process.env.QA_NIGHT_RECOVERY==="1")return;
  }

  // Isolate this cold-cache photo-provider assertion from earlier Alicante scenarios.
  // Preserve production caching and all other browser assertions.
  await page.evaluate(()=>localStorage.removeItem("evasion-public-photo-cache-v2:test-account"));
  await newTrip();
  await page.getByRole("button",{name:"J’hésite",exact:true}).click();
  await page.setViewportSize({width:393,height:854});
  await page.getByLabel(/Destinations à comparer/).fill("Tokyo\nAlicante");
  await preferences("14");
  await page.getByRole("checkbox",{name:"Shopping",exact:true}).check();
  await proposals.click();
  assert(await page.getByText("Choisis le type de séjour avant de voir les propositions.",{exact:true}).isVisible());
  assert.equal(await page.locator(".destination-choice").count(),0);
  await stay.click();
  assert.equal(await stay.getAttribute("aria-pressed"),"true");
  await proposals.click();
  assert.equal(await city.inputValue(),"Tokyo");
  const tokyoCard=page.locator(".destination-suggestion").filter({has:page.getByRole("button",{name:"Choisir Tokyo",exact:true})});
  const alicanteCard=page.locator(".destination-suggestion").filter({has:page.getByRole("button",{name:"Choisir Alicante",exact:true})});
  const tokyoSummary=tokyoCard.locator(".destination-introduction");
  assert(await tokyoCard.locator(".city-bubble > summary small").first().innerText());
  const tileA=await tokyoCard.boundingBox(),tileB=await alicanteCard.boundingBox();
  assert(Math.abs(tileA.y-tileB.y)<2&&tileA.x!==tileB.x,"two city columns");

  await tokyoCard.scrollIntoViewIfNeeded();
  await tokyoCard.locator(".city-cover").waitFor();
  assert(!await tokyoSummary.isVisible());
  await tokyoCard.locator(".city-bubble > summary").click();
  assert((await tokyoCard.boundingBox()).width>tileA.width*1.7);
  await tokyoSummary.getByText(/Pour tes envies, Tokyo.*Ginza et Shibuya/).waitFor();
  assert(await tokyoSummary.getByText(/Sensō-ji/).isVisible());
  await tokyoCard.getByRole("img",{name:"Image de test de Tokyo",exact:true}).waitFor();
  assert.equal(await page.getByText(/Tokyo réunit des quartiers commerçants|Cette seconde phrase/).count(),0);
  await tokyoCard.getByText("Crédit photo",{exact:true}).click();
  assert(await tokyoCard.getByText(/Auteur de test · CC BY-SA 4.0/).isVisible());
  await alicanteCard.locator(".city-bubble > summary").click();
  await alicanteCard.scrollIntoViewIfNeeded();
  await alicanteCard.getByRole("img",{name:"Image de test de Alicante",exact:true}).waitFor();
  assert((await alicanteCard.locator(".destination-introduction").textContent()).includes("plage du Postiguet"));
  assert.equal(await page.getByText("Alicante est une ville côtière ouverte sur la Méditerranée.",{exact:false}).count(),0);
  assert.equal(await alicanteCard.getByRole("button",{name:"Choisir Alicante",exact:true}).getAttribute("aria-pressed"),"false");
  assert(!await tokyoSummary.isVisible());
  assert(await alicanteCard.getByText("Crédit photo",{exact:true}).isVisible());
  assert.deepEqual(await page.evaluate(()=>window.testBriefCalls.slice().sort()),["Alicante","Tokyo"]);
  assert.equal(await page.locator(".destination-introduction").getByText(/Wikipédia|Cette seconde phrase/).count(),0);
  console.log("PASS: cards summarize documented attractions and display their own credited photos without copying the supplied articles.");
  await tokyoCard.getByText("Voyage déconseillé dans tout le pays.",{exact:true}).waitFor();
  assert(await tokyoCard.getByText(/Motif publié par le FCDO.*simulated alert/).isVisible());
  assert.equal(await tokyoCard.getByRole("link",{name:"Lire l’avis officiel",exact:true}).getAttribute("href"),
   "https://www.gov.uk/foreign-travel-advice/japan");
  await page.getByRole("button",{name:"Continuer · mon itinéraire",exact:true}).click();
  assert(await page.getByText("Consulte l’avertissement affiché sous la ville retenue.",{exact:true}).isVisible());
  await page.getByRole("button",{name:"Modifier mes préférences",exact:true}).click();
  await page.getByRole("checkbox",{name:"Shopping",exact:true}).uncheck();
  await page.getByRole("checkbox",{name:"Culture et patrimoine",exact:true}).check();
  await page.getByRole("checkbox",{name:"Bien-être",exact:true}).check();
  await proposals.click();
  await tokyoCard.locator(".city-bubble > summary").click();
  await tokyoSummary.locator("p").first().getByText(/Sensō-ji/).waitFor();
  await tokyoSummary.getByText(/Les quartiers animés le soir.*détente/).waitFor();
  assert.equal(await tokyoCard.locator(".destination-advice").getByText("À savoir",{exact:true}).count(),0);
  assert.equal(await alicanteCard.getByText("À savoir",{exact:true}).count(),0);
  await page.getByRole("button",{name:"Choisir Alicante",exact:true}).click();
  assert(!(await tokyoCard.getByText("Voyage déconseillé dans tout le pays.",{exact:true}).isVisible()));
  assert.equal(await city.inputValue(),"Alicante");
  await waitForPage(()=>!Array.from(document.querySelectorAll(".destination-advice:not([hidden])")).some(n=>n.textContent.includes("Consultation")));
  await page.getByRole("button",{name:"Continuer · mon itinéraire",exact:true}).click();
  assert.deepEqual(await matches.allTextContents(),["Alicante"]);
  assert.equal(await page.getByLabel("Ajouter une étape de ton choix").count(),0);
  assert(!(await stay.isVisible()),"The stay-type controls stay in preferences");
  console.log("PASS: changing the preferences changes Tokyo's opening sentence and shows only a documented tradeoff, separate from safety. Alicante can still replace the city.");

  await newTrip();
  await page.getByLabel("Où rêves-tu de partir ?").fill("Colombie");
  await page.getByRole("button",{name:/Colombie · Pays/}).click();
  await preferences("14");
  await stay.click();
  await proposals.click();
  await city.waitFor();
  const recommendation=await city.inputValue();
  assert(["Bogotá","Cali"].includes(recommendation));
  const unprofiled=page.locator(".destination-suggestion").filter({has:page.getByRole("button",{name:"Choisir "+recommendation,exact:true})});
  await unprofiled.locator(".city-bubble > summary").click();
  await unprofiled.getByRole("button",{name:"Découvrir les lieux à visiter",exact:true}).waitFor();
  if(!await unprofiled.getByRole("link",{name:/Musée local/}).count()){
   const lookup=unprofiled.getByRole("button",{name:"Découvrir les lieux à visiter",exact:true});
   if(await lookup.isEnabled())await lookup.click();
  }
  await unprofiled.getByRole("link",{name:/Musée local/}).waitFor();
  assert.match(await unprofiled.getByRole("link",{name:/Musée local/}).getAttribute("href"),/^https:\/\/www\.openstreetmap\.org\/node\//);
  assert.equal(await unprofiled.locator(".destination-introduction").getByText(/Wikipédia|Cette seconde phrase/).count(),0);
  assert.equal(await unprofiled.getByText("À savoir",{exact:true}).count(),0);
  await waitForPage(()=>!Array.from(document.querySelectorAll(".destination-advice:not([hidden])")).some(n=>n.textContent.includes("Consultation")));
  await page.getByRole("button",{name:"Continuer · mon itinéraire",exact:true}).click();
  assert.deepEqual(await matches.allTextContents(),[recommendation]);
  console.log("PASS: the country lookup recommends a single verified city when the local catalog has no match.");

  await newTrip();
  await page.getByLabel("Où rêves-tu de partir ?").fill("Tokyo");
  await page.getByRole("button",{name:"Tokyo · Japon",exact:true}).click();
  const earlyAdvice=page.locator(".known-destination-advice");
  await earlyAdvice.getByText("Voyage déconseillé dans tout le pays.",{exact:true}).waitFor();
  assert(await earlyAdvice.getByText(/Motif publié par le FCDO.*simulated alert/).isVisible());
  await preferences("7");
  await stay.click();
  await directItinerary.click();
  await page.getByText("Consulte l’avertissement affiché sous la ville retenue.",{exact:true}).waitFor();
  assert.equal(await page.locator(".wizard-label small").textContent(),"Étape 2 sur 5");
   await checkHeader(2);
  await page.locator(".known-stay-destination").getByRole("checkbox",{name:/pris connaissance/}).check();
  await directItinerary.click();
  assert.equal(await page.locator(".wizard-label small").textContent(),"Étape 4 sur 5");
   await checkHeader(4);
  assert.deepEqual(await matches.allTextContents(),["Tokyo"]);
  assert.equal(await page.locator(".destination-suggestion").count(),0);
  await page.getByRole("button",{name:"Modifier mes préférences",exact:true}).click();
  assert.equal(await page.locator(".wizard-label small").textContent(),"Étape 2 sur 5");
  await page.getByRole("button",{name:"Plusieurs villes, même pays",exact:true}).click();
  await proposals.click();
  assert.equal(await page.locator(".wizard-label small").textContent(),"Étape 3 sur 5");
  console.log("PASS: known single city goes from preferences to itinerary after the early official warning; a staged stay still opens city selection.");

  await newTrip();
  const knownDestination=page.getByLabel("Où rêves-tu de partir ?");
  await knownDestination.fill("Tokyo");
  await page.getByRole("button",{name:"Tokyo · Japon",exact:true}).click();
  await page.locator(".known-destination-advice").getByRole("checkbox",{name:/pris connaissance/}).check();
  await preferences("7");
  const manualBudget=page.getByLabel("Budget total pour tous les voyageurs (facultatif)");
  const manualCurrency=page.getByRole("textbox",{name:"Devise du budget",exact:true});
  const amount=page.locator(".budget-advice strong");
  await manualBudget.fill("2740");
  const expectedBudget=city=>{
   const model=require(path.join(root,"model.js"));
   const profile={adults:2,children:0,budget:2740,budget_currency:"EUR",origin:"Toulouse",comfort:"any"};
   const number=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR",maximumFractionDigits:0});
   return number.format(model.planningBudget({destination:city,period:{nights:7}},profile).suggested);
  };
  assert.equal(await amount.innerText(),expectedBudget("Tokyo"));
  await stay.click();
  await directItinerary.click();
  assert.deepEqual(await matches.allTextContents(),["Tokyo"]);
  await page.getByRole("button",{name:"Modifier la destination ou les dates",exact:true}).click();
  await knownDestination.fill("Alicante");
  await page.getByRole("button",{name:"Alicante · Espagne",exact:true}).click();
  await page.getByRole("button",{name:"Continuer · personnaliser",exact:true}).click();
  assert.notEqual(expectedBudget("Tokyo"),expectedBudget("Alicante"));
  assert.equal(await amount.innerText(),expectedBudget("Alicante"));
  assert.equal(await manualBudget.inputValue(),"2740");
  console.log("PASS: changing a known city from Tokyo to Alicante refreshes the suggested budget and preserves the manual 2740 EUR.");

  await manualBudget.fill("120000");
  await manualCurrency.fill("JPY");
  await directItinerary.click();
  const itineraryEstimate=page.locator(".itinerary-budget");
  const allocation=page.locator(".itinerary-budget-allocation");
  await itineraryEstimate.getByText("Fourchette indicative indisponible en JPY. Elle est calculée en EUR.",{exact:true}).waitFor();
  assert.equal(await itineraryEstimate.locator("strong").count(),0);
  const manualYen=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"JPY"}).format(120000);
  await allocation.getByText("Budget indiqué · "+manualYen,{exact:true}).waitFor();
  await page.getByRole("button",{name:"Modifier mes préférences",exact:true}).click();
  assert.equal(await manualBudget.inputValue(),"120000");
  assert.equal(await manualCurrency.inputValue(),"JPY");
  await manualCurrency.fill("EUR");
  await directItinerary.click();
  assert.equal(await itineraryEstimate.locator("strong").isVisible(),false);
  await itineraryEstimate.getByText("Détail du budget",{exact:true}).click();
  await itineraryEstimate.locator("strong").waitFor();
  await allocation.getByText("Disponible pour les étapes",{exact:false}).waitFor();
  console.log("PASS: JPY explains the missing estimate, preserves the entered amount, and switching to EUR restores the range.");

  await newTrip();
  await page.setViewportSize({width:320,height:780});
  await page.getByLabel("Où rêves-tu de partir ?").fill("Alicante");
  await page.getByRole("button",{name:/Alicante · Espagne/}).click();
  await page.getByRole("button",{name:"± 3 jours",exact:true}).click();
  assert(await page.getByRole("button",{name:"Mois précédent",exact:true}).isDisabled());
  assert.equal(await page.locator(".calendar .cal-day:disabled").count(),await page.evaluate(()=>new Date().getDate()-1));
  await page.getByRole("button",{name:"Mois suivant",exact:true}).click();
  await page.locator(".calendar .cal-day").nth(9).click();
  await page.locator(".calendar .cal-day").nth(14).click();
  await page.getByRole("button",{name:"Continuer · personnaliser",exact:true}).click();
  await page.getByRole("button",{name:"Prix",exact:true}).click();
  await stay.click();
  await directItinerary.click();
  assert.equal(await page.locator(".wizard-label small").textContent(),"Étape 4 sur 5");
  assert.deepEqual(await matches.allTextContents(),["Alicante"]);
  await page.getByRole("button",{name:"Voir mon séjour",exact:true}).click();
  const hotels=page.locator(".wizard-verified-hotels");
  const disclosure=hotels.getByText(/Évasion transmet à LiteAPI/);
  await disclosure.waitFor();
  assert(await disclosure.evaluate(el=>Boolean(el.compareDocumentPosition(el.closest("fieldset").querySelector("button"))&Node.DOCUMENT_POSITION_FOLLOWING)));
  assert.equal(await page.evaluate(()=>window.testHotelRequest??null),null);
  await hotels.getByLabel(/Nationalité du voyageur principal/).fill("FR");
  const verifyHotels=hotels.getByRole("button",{name:"Vérifier la disponibilité",exact:true});
  for(const [failure,message] of [
   ["provider-timeout","LiteAPI Sandbox n’a pas répondu à temps."],
   ["no-offers","Aucune offre de test compatible pour ces dates et ces chambres."]
  ]){
   await page.evaluate(status=>{window.testSandboxResult=status},failure);
   if(failure==="provider-timeout"){await hotels.getByRole("button",{name:"Recherche rapide · dates exactes"}).click();assert.deepEqual(await page.evaluate(()=>window.testHotelRequest.offsets),[0])}else await verifyHotels.click();
   const actual=await hotels.locator(".verified-hotel-stage p").last().textContent();
   assert.equal(actual,message);
   assert.equal(await hotels.locator(".verified-hotel-card").count(),0);
  }
  await page.evaluate(()=>{window.testSandboxResult=null});
  await verifyHotels.click();
  await hotels.getByText(/Disponibilité trouvée aux dates suivantes/).waitFor();
  assert.equal(await page.evaluate(()=>window.testSandboxSearches),3,"a failed HTTP 200 must not block a fresh search");
  assert.equal(await hotels.getByRole("button",{name:"Hôtel retenu",exact:true}).count(),0);
  const featured=hotels.locator(".verified-hotel-card").first();
  assert.equal(await featured.getByRole("heading").textContent(),"Hôtel Méditerranée-sur-la-promenade-de-la-Calanque-et-du-Port");
  assert(await featured.getByRole("heading").evaluate(h=>h.scrollWidth<=h.clientWidth));
  assert(await featured.getByText(/Tarif privilégié.*8.7\/10/).isVisible());
  await waitForPage(()=>document.querySelectorAll(".verified-hotel-card img").length===2&&
   [...document.querySelectorAll(".verified-hotel-card img")].every(img=>img.complete&&img.naturalWidth>0));
  assert.equal(await hotels.locator(".verified-hotel-card:visible").count(),1);
  assert(await hotels.evaluate(el=>Boolean(el.compareDocumentPosition(document.querySelector(".designer-programme"))&Node.DOCUMENT_POSITION_FOLLOWING)));
  await hotels.getByRole("button",{name:"Adopter ces dates",exact:true}).click();
  await hotels.getByRole("button",{name:"Hôtel retenu",exact:true}).waitFor();
  const adoptedActivities=await page.locator(".designer-day").evaluateAll(days=>days.flatMap(day=>
   [...day.querySelectorAll(".designer-unscheduled-card strong")].map(title=>[title.textContent,day.dataset.programmeKey.slice(2)])));
  assert(adoptedActivities.length>0);
  await hotels.getByText("Autres hôtels disponibles",{exact:true}).click();
  await hotels.getByRole("button",{name:"Montrer plus d’hôtels",exact:true}).waitFor();
  assert.equal(await hotels.locator(".verified-hotel-card:visible").count(),5);
  await hotels.getByRole("button",{name:"Montrer plus d’hôtels",exact:true}).click();
  assert.equal(await hotels.locator(".verified-hotel-card:visible").count(),8);
  if(process.env.VISUAL_QA_DIR){
   for(const [name,selector] of [["hotels-step",".hotel-rail"],["activities-step",".designer-programme"]]){
    await page.locator(selector).first().evaluate(el=>el.scrollIntoView({block:"start"}));
    await page.screenshot({path:path.join(process.env.VISUAL_QA_DIR,name+".png")});
   }
  }
  if(!process.env.SPLIT_TEST){
   const compare=hotels.locator(".hotel-compare-choice");
   await compare.nth(1).click();await compare.nth(2).click();
   assert.equal(await hotels.locator(".hotel-compare div").count(),2);
  }
  assert.equal(await hotels.getByRole("button",{name:"Hôtel retenu",exact:true}).count(),1);
  if(process.env.SPLIT_TEST)await hotels.getByRole("button",{name:"Ajouter au séjour",exact:true}).first().click();
  else await hotels.getByText("Répartir mes nuits entre ces hôtels",{exact:true}).click();
  assert.equal(await hotels.getByRole("button",{name:"Hôtel retenu",exact:true}).count(),0);
  const nightsFields=hotels.locator(".night-allocation input");
  await nightsFields.first().fill("1");
  await nightsFields.last().fill("2");
  assert.equal(await nightsFields.first().inputValue(),"3");
  if(!process.env.SPLIT_TEST)await hotels.getByText("Revenir à un seul hôtel",{exact:true}).click();
  assert.equal(await page.evaluate(()=>window.testCreatedTrip),undefined);
  await page.getByRole("button",{name:"Créer ce voyage",exact:true}).click();
  await waitForPage(()=>Boolean(window.testCreatedTrip));
  const checked=await page.evaluate(()=>{
   const payload=window.testCreatedTrip,request=window.testHotelRequest;
   const pending=JSON.parse(localStorage.getItem("evasion-designer-pending-v1:test-account:"+payload.p_trip.p_id));
   return {payload,request,pending};
  });
  const [bookedStage]=checked.payload.p_preferences.itinerary_draft.stops;
  assert.equal(checked.payload.p_preferences.stay_mode,"stay");
  assert.equal(checked.request.action,"sandbox-availability");
  if(process.env.SPLIT_TEST){
   const stays=checked.pending.filter(x=>x.p_kind==="hotel");
   const trips=checked.pending.filter(x=>x.p_kind==="transport");
   assert.equal(trips.length,5);assert.equal(trips[2].p_day,stays[1].p_day);
   assert(trips[2].p_title.startsWith("Changement d’hôtel"));
   assert.equal(stays.length,2);assert.equal(stays[0].p_day,bookedStage.arrival);assert.equal(stays[0].p_end_day,stays[1].p_day);assert.equal(stays[1].p_end_day,bookedStage.departure);
   assert(stays.every(x=>!x.p_confirmed&&x.p_expense===null));console.log("PASS: split stay");return;
  }
  assert(checked.pending.some(x=>x.p_kind==="hotel"&&x.p_notes.includes("TEST SANDBOX")));
  assert.equal(checked.payload.p_trip.p_start,checked.request.stages[0].checkin);
  assert.notEqual(bookedStage.arrival,checked.payload.p_trip.p_start);
  const booking=checked.pending.find(x=>x.p_kind==="hotel");
  assert.equal(booking.p_day,bookedStage.arrival);
  assert.equal(booking.p_end_day,bookedStage.departure);
  assert.equal(booking.p_confirmed,false);
  assert.equal(booking.p_expense,null);
  assert.deepEqual(checked.pending.filter(item=>item.p_kind==="activity").map(item=>[item.p_title,item.p_day]),adoptedActivities);
  console.log("PASS: featured verified hotel with wrapped name and two photos, five visible choices before expansion, explicit date adoption and shifted hotel draft without a booking.");

  await page.clock.setFixedTime(new Date("2027-04-14T12:00:00Z"));
  async function reviewFlorence({returnDay,departDay=15,monthsAhead=0,flexible=false,nextMonth=false,beforeItinerary}){
   await newTrip();
   await page.getByLabel("Où rêves-tu de partir ?").fill("Florence");
   await page.getByRole("button",{name:"Florence · Italie",exact:true}).click();
   if(flexible)await page.getByRole("button",{name:"± 3 jours",exact:true}).click();
   const monthForward=page.getByRole("button",{name:"Mois suivant",exact:true});
   for(let i=0;i<monthsAhead;i++)await monthForward.click();
   await page.locator(".calendar .cal-day").nth(departDay-1).click();
   if(nextMonth)await monthForward.click();
   await page.locator(".calendar .cal-day").nth(returnDay-1).click();
   await page.getByRole("button",{name:"Continuer · personnaliser",exact:true}).click();
   await page.getByLabel("Budget total pour tous les voyageurs (facultatif)").fill("1850");
   await page.getByRole("textbox",{name:"Devise du budget",exact:true}).fill("EUR");
   await page.getByRole("button",{name:"Une seule ville",exact:true}).click();
   await page.locator(".known-stay-destination").getByRole("checkbox",{name:/pris connaissance/}).check();
   if(beforeItinerary)await page.evaluate(beforeItinerary);
   await page.evaluate(()=>{
    window.hotelActionsForDuration=[];
    const sandbox=LabAuth.hotelSandbox;
    LabAuth.hotelSandbox=async query=>{window.hotelActionsForDuration.push(query.action);return sandbox(query)};
   });
   await page.getByRole("button",{name:"Voir l’itinéraire proposé",exact:true}).click();
   await page.getByRole("button",{name:"Voir mon séjour",exact:true}).click();
  }
  const submittedFlorence=()=>page.evaluate(()=>{
   const payload=window.testCreatedTrip;
   const pending=JSON.parse(localStorage.getItem("evasion-designer-pending-v1:test-account:"+payload.p_trip.p_id))||[];
   return {payload,pending,hotelActions:window.hotelActionsForDuration};
  });
  await reviewFlorence({returnDay:28,beforeItinerary:()=>{
   window.fixtureSandboxDisabled=true;
   const schedule=window.setTimeout, cancel=window.clearTimeout;
   const deferred=new Map();
   window.setTimeout=(callback,delay,...args)=>{
    if(delay!==300)return schedule(callback,delay,...args);
    const id=schedule(callback,30000,...args);
    deferred.set(id,()=>callback(...args));
    return id;
   };
   window.clearTimeout=id=>{deferred.delete(id);cancel(id)};
   window.finishHotelPrefetch=()=>{
    window.setTimeout=schedule;
    window.clearTimeout=cancel;
    for(const [id,callback] of deferred){cancel(id);callback()}
   };
  }});
  await hotels.getByText(/Le service de test LiteAPI est indisponible/).waitFor();
  await page.evaluate(()=>window.finishHotelPrefetch());
  assert.deepEqual(await page.evaluate(()=>window.hotelActionsForDuration),["sandbox-availability-status"]);
  const retry=hotels.getByRole("button",{name:"Actualiser la recherche",exact:true});
  assert.equal(await retry.count(),1);
  await retry.click();
  await hotels.getByText(/Le service de test LiteAPI est indisponible/).waitFor();
  assert.equal(await retry.count(),1);
  assert.deepEqual(await page.evaluate(()=>window.hotelActionsForDuration),["sandbox-availability-status","sandbox-availability-status"]);
  await page.evaluate(()=>{window.fixtureSandboxDisabled=false});
  await reviewFlorence({returnDay:16,nextMonth:true});
  await hotels.getByText(/limitée à 30 nuits par étape/).waitFor();
  assert.equal(await hotels.getByRole("button",{name:"Vérifier la disponibilité",exact:true}).count(),0);
  await page.getByRole("button",{name:"Créer ce voyage",exact:true}).click();
  await waitForPage(()=>Boolean(window.testCreatedTrip));
  const longStay=await submittedFlorence();
  assert.deepEqual(longStay.hotelActions,[]);
  assert.equal(longStay.payload.p_trip.p_start,"2027-04-15");
  assert.equal(longStay.payload.p_trip.p_end,"2027-05-16");
  assert.equal(longStay.payload.p_preferences.itinerary_draft.stops[0].nights,31);
  assert.equal(longStay.payload.p_preferences.budget,1850);
  assert(longStay.pending.every(item=>item.p_kind!=="hotel"));
  await reviewFlorence({returnDay:15,nextMonth:true});
  await hotels.getByLabel(/Nationalité du voyageur principal/).fill("FR");
  await verifyHotels.click();
  await hotels.getByText("Aucune offre de test compatible pour ces dates et ces chambres.",{exact:true}).waitFor();
  const boundary=await page.evaluate(()=>({request:window.testHotelRequest,actions:window.hotelActionsForDuration}));
  assert.deepEqual(boundary.actions,["sandbox-availability-status","sandbox-availability"]);
  assert.equal(boundary.request.stages[0].checkin,"2027-04-15");
  assert.equal(boundary.request.stages[0].checkout,"2027-05-15");
  console.log("PASS: Sandbox explains the stage limit before a 31-night request, preserves travel creation and allows the 30-night boundary");

  await reviewFlorence({returnDay:20,monthsAhead:13,flexible:true});
  await hotels.getByText(/Dates hors de la période couverte par le fournisseur/).waitFor();
  assert.equal(await verifyHotels.count(),0);
  await page.getByRole("button",{name:"Créer ce voyage",exact:true}).click();
  await waitForPage(()=>Boolean(window.testCreatedTrip));
  const outside=await submittedFlorence();
  assert.deepEqual(outside.hotelActions,[]);
  assert.equal(outside.payload.p_trip.p_mode,"flex");
  assert.equal(outside.payload.p_trip.p_start,"2028-05-15");
  assert.equal(outside.payload.p_trip.p_end,"2028-05-20");
  assert.equal(outside.payload.p_preferences.budget,1850);
  assert(outside.pending.every(item=>item.p_kind!=="hotel"));

  await reviewFlorence({departDay:9,returnDay:15,monthsAhead:12,flexible:true});
  await hotels.getByLabel(/Nationalité du voyageur principal/).fill("FR");
  assert.deepEqual(await page.evaluate(()=>window.hotelActionsForDuration),["sandbox-availability-status"]);
  await page.evaluate(()=>{window.fixtureHotelOffset=-2});
  await verifyHotels.click();
  await hotels.getByText(/Disponibilité trouvée aux dates suivantes/).waitFor();
  assert.equal(await hotels.getByRole("button",{name:"Hôtel retenu",exact:true}).count(),0);
  await hotels.getByRole("button",{name:"Adopter ces dates",exact:true}).click();
  await hotels.getByRole("button",{name:"Hôtel retenu",exact:true}).waitFor();
  const hotelBeforeBudget=await hotels.locator(".verified-hotel-card h5").first().textContent();
  await page.locator(".designer-programme").getByText("Hôtel retenu · "+hotelBeforeBudget+" · offre simulée",{exact:true}).waitFor();
  const summaryBudget=page.locator(".designer-budget-editor");
  await summaryBudget.getByText("Modifier mon budget",{exact:true}).click();
  await summaryBudget.getByLabel("Budget total pour tous les voyageurs (EUR)",{exact:true}).fill("1925");
  await summaryBudget.getByRole("button",{name:"Enregistrer le budget",exact:true}).click();
  await summaryBudget.getByText("Budget mis à jour. Tes choix d’hôtels et d’activités sont conservés.",{exact:true}).waitFor();
  await hotels.getByRole("button",{name:"Hôtel retenu",exact:true}).waitFor();
  assert.equal(await hotels.locator(".verified-hotel-card h5").first().textContent(),hotelBeforeBudget);
  assert.equal(await page.evaluate(()=>window.testSandboxSearches),1);
  await page.getByRole("button",{name:"Créer ce voyage",exact:true}).click();
  await waitForPage(()=>Boolean(window.testCreatedTrip));
  const inside=await submittedFlorence();
  const hotelDraft=inside.pending.find(item=>item.p_kind==="hotel");
  assert.equal(hotelDraft.p_day,"2028-04-07");
  assert.equal(hotelDraft.p_end_day,"2028-04-13");
  assert.equal(hotelDraft.p_confirmed,false);
  assert.equal(inside.payload.p_trip.p_start,"2028-04-09");
  assert.equal(inside.payload.p_trip.p_end,"2028-04-15");
  assert.equal(inside.payload.p_preferences.budget,1925);
  console.log("PASS: trips outside the Sandbox date window can be saved without hotel searches, and a feasible offset keeps the boundary searchable");

  await reviewFlorence({returnDay:20,flexible:true});
  await hotels.getByLabel(/Nationalité du voyageur principal/).fill("FR");
  await page.evaluate(()=>{window.fixtureHotelOffset=-1});
  const adoptRefreshedDates=hotels.getByRole("button",{name:"Adopter ces dates",exact:true});
  const retainedHotel=hotels.getByRole("button",{name:"Hôtel retenu",exact:true});
  const createTrip=page.getByRole("button",{name:"Créer ce voyage",exact:true});
  await verifyHotels.click();
  await adoptRefreshedDates.click();
  await retainedHotel.waitFor();
  await page.clock.setFixedTime(new Date("2027-04-14T12:16:00Z"));
  await createTrip.click();
  const expiredNotice=page.getByText("La vérification des hôtels a expiré. Actualise les disponibilités.",{exact:true});
  await expiredNotice.waitFor();
  assert.equal(await page.evaluate(()=>window.testCreatedTrip),undefined);
  await page.evaluate(()=>{window.fixtureHotelOffset=1});
  await verifyHotels.click();
  await adoptRefreshedDates.waitFor();
  assert.equal(await retainedHotel.count(),0);
  await adoptRefreshedDates.click();
  await retainedHotel.waitFor();
  assert.equal(await expiredNotice.count(),0);
  await createTrip.click();
  await waitForPage(()=>Boolean(window.testCreatedTrip));
  const refreshed=await submittedFlorence();
  assert(refreshed.hotelActions.every(action=>action.startsWith("sandbox-")));
  assert.deepEqual(refreshed.hotelActions.filter(action=>action!=="sandbox-hotel-photos"),
   ["sandbox-availability-status","sandbox-availability","sandbox-availability"]);
  assert.equal(refreshed.payload.p_preferences.budget,1850);
  assert.deepEqual(refreshed.pending.filter(item=>item.p_kind==="hotel").map(item=>[item.p_day,item.p_end_day,item.p_confirmed]),
   [["2027-04-16","2027-04-21",false]]);
  console.log("PASS: refreshing an expired Sandbox offer clears its warning and saves only the newly adopted stay dates");

  await reviewFlorence({returnDay:20,flexible:true});
  await hotels.getByLabel(/Nationalité du voyageur principal/).fill("FR");
  await page.evaluate(()=>{window.fixtureHotelOffset=-1});
  await verifyHotels.click();
  await adoptRefreshedDates.click();
  await retainedHotel.waitFor();
  await page.clock.setFixedTime(new Date("2027-04-14T12:32:00Z"));
  await createTrip.click();
  await expiredNotice.waitFor();
  assert.equal(await page.evaluate(()=>window.testCreatedTrip),undefined);
  await retainedHotel.click();
  await hotels.getByRole("button",{name:"Retenir cet hôtel",exact:true}).first().waitFor();
  assert.equal(await expiredNotice.count(),0);
  await createTrip.click();
  await waitForPage(()=>Boolean(window.testCreatedTrip));
  const withoutHotel=await submittedFlorence();
  assert.deepEqual(withoutHotel.hotelActions.filter(action=>action!=="sandbox-hotel-photos"),
   ["sandbox-availability-status","sandbox-availability"]);
  assert.equal(withoutHotel.payload.p_preferences.budget,1850);
  const adoptedStage=withoutHotel.payload.p_preferences.itinerary_draft.stops[0];
  assert.equal(adoptedStage.arrival,"2027-04-14");
  assert.equal(adoptedStage.departure,"2027-04-19");
  assert(withoutHotel.pending.every(item=>item.p_kind!=="hotel"));
  console.log("PASS: deselecting an expired Sandbox offer clears the warning and saves the adopted dates without a hotel");

  await reviewFlorence({returnDay:20,flexible:true,beforeItinerary:()=>{
   window.hotelAreaRequests=[];
   LabAuth.discoverExperiences=async(latitude,longitude,kind)=>{
    if(kind!=="designer")return null;
    const activity=(id,title,shift)=>({id:"node/"+id,title,latitude:latitude+shift,longitude,kind:"culture",
     tag:"museum",sourceUrl:"https://www.openstreetmap.org/node/"+id});
    return {status:"ok",kind,source:"OpenStreetMap",latitude,longitude,radiusMeters:5000,
     observedAt:new Date().toISOString(),places:[activity(311,"Musée fictif Nord",0.006),activity(312,"Galerie fictive Sud",0.025)]};
   };
   const sandbox=LabAuth.hotelSandbox;
   LabAuth.hotelSandbox=async query=>{
    if(query.action!=="sandbox-availability")return sandbox(query);
    const attempt=window.hotelAreaRequests.push(query),offset=attempt===2?1:0;
    const response={mode:"sandbox",provider:"LiteAPI",status:"ok",currency:query.currency,offset,
     observedAt:new Date().toISOString(),legs:query.stages.map(stage=>({
      checkin:LabModel.shift(stage.checkin,offset),checkout:LabModel.shift(stage.checkout,offset),
      offers:[{id:"auto-"+attempt,name:"Hôtel automatique "+attempt,amount:221,latitude:stage.latitude,longitude:stage.longitude},
       {id:"manual-"+attempt,name:"Hôtel choisi "+attempt,amount:380,latitude:stage.latitude,longitude:stage.longitude}]
     }))};
    if(attempt===2)return new Promise(resolve=>{window.releaseOldHotelArea=()=>resolve(response)});
    return response;
   };
  }});
  await hotels.getByLabel(/Nationalité du voyageur principal/).fill("FR");
  await page.locator(".designer-programme").getByText(/^\d+ activité\(s\) proposées$/).waitFor();
  await page.getByText("Modifier les choix par étape",{exact:true}).click();
  const areaActivities=page.locator(".designer-stage details.designer-options");
  await areaActivities.locator(":scope > summary").click();
  const north=areaActivities.getByRole("checkbox",{name:"Musée fictif Nord",exact:true});
  const south=areaActivities.getByRole("checkbox",{name:"Galerie fictive Sud",exact:true});
  await north.check();await south.uncheck();
  await verifyHotels.click();
  const previousOffer=hotels.getByRole("heading",{name:"Hôtel automatique 1",exact:true});
  await previousOffer.waitFor();
  await south.check();await north.uncheck();
  const oldArea=hotels.getByText(/Les offres automatiques précédentes sont retirées/);
  await oldArea.waitFor();
  assert.equal(await previousOffer.count(),0);
  assert.equal(await retainedHotel.count(),0);
  assert.equal(await page.evaluate(()=>window.hotelAreaRequests.length),1);

  await verifyHotels.click();
  await waitForPage(()=>typeof window.releaseOldHotelArea==="function");
  await north.check();await south.uncheck();
  await page.evaluate(()=>window.releaseOldHotelArea());
  await oldArea.waitFor();
  assert.equal(await hotels.getByRole("heading",{name:"Hôtel automatique 2",exact:true}).count(),0);
  assert.equal(await adoptRefreshedDates.count(),0);
  const anchors=await page.evaluate(()=>window.hotelAreaRequests.map(query=>query.stages[0].latitude));
  assert.equal(anchors.length,2);
  assert(Math.abs(anchors[1]-anchors[0]-0.019)<1e-8);

  await verifyHotels.click();
  const currentOffer=hotels.getByRole("heading",{name:/Hôtel automatique [13]/});
  await currentOffer.waitFor();
  await hotels.getByText("Autres hôtels disponibles",{exact:true}).click();
  const manual=hotels.locator(".verified-hotel-card").filter({has:page.getByRole("heading",{name:/Hôtel choisi [13]/})});
  const picked=await manual.getByRole("heading").textContent();
  await manual.getByRole("button",{name:"Retenir cet hôtel",exact:true}).click();
  await south.check();await north.uncheck();
  await oldArea.waitFor();
  assert.equal(await currentOffer.count(),0);
  await manual.getByRole("button",{name:"Hôtel retenu",exact:true}).waitFor();
  await createTrip.click();
  await waitForPage(()=>Boolean(window.testCreatedTrip));
  const areaTrip=await submittedFlorence();
  assert(areaTrip.hotelActions.every(action=>action.startsWith("sandbox-")));
  assert.equal(areaTrip.payload.p_preferences.budget,1850);
  assert.deepEqual(areaTrip.pending.filter(item=>item.p_kind==="hotel")
   .map(item=>[item.p_title,item.p_day,item.p_end_day,item.p_confirmed]),[[picked,"2027-04-15","2027-04-20",false]]);
  console.log("PASS: Sandbox withdraws automatic hotel offers from the old activity area, discards late replies and keeps a manual hotel");
  await newTrip();
  await page.getByLabel("Où rêves-tu de partir ?").fill("Tokyo");
  await page.getByRole("button",{name:"Tokyo · Japon",exact:true}).click();
  await page.locator(".known-destination-advice").getByRole("checkbox",{name:/pris connaissance/}).check();
  await page.getByRole("button",{name:"Mois suivant",exact:true}).click();
  await page.locator(".calendar .cal-day").nth(9).click();
  await page.locator(".calendar .cal-day").nth(19).click();
  await page.getByRole("button",{name:"Continuer · personnaliser",exact:true}).click();
  await page.getByLabel("D’où pars-tu ?").fill("Toulouse");
  await manualBudget.fill("2900");
  await stay.click();
  await directItinerary.click();
  const nights=page.locator(".itinerary-preview");
  await nights.getByText(/Dates et durées estimées/).waitFor();
  await nights.getByRole("heading",{name:"Nuits d’hôtel à prévoir · 8"}).waitFor();
  assert.match(await itineraryEstimate.locator(":scope > :first-child").textContent(),/^Budget retenu · 2.*900/);
  assert.equal(await itineraryEstimate.locator("strong").isVisible(),false);
  await itineraryEstimate.getByText("Détail du budget",{exact:true}).click();
  await itineraryEstimate.getByText(/Vol aller-retour · Toulouse ↔ Tokyo/).waitFor();
  const transport=await itineraryEstimate.locator(".itinerary-budget-lines p").first().textContent();
  const hotelBefore=await itineraryEstimate.locator(".itinerary-budget-lines p").filter({hasText:/^Hébergement/}).textContent();
  const flights=page.locator(".itinerary-flight-dates");
  assert.equal(await flights.count(),0);
  await nights.getByRole("heading",{name:"Nuits d’hôtel à prévoir · 8"}).waitFor();
  assert.equal(await nights.getByText(/Trajet de nuit/).count(),0);
  assert.equal(await itineraryEstimate.locator(".itinerary-budget-lines p").first().textContent(),transport);
  assert.equal(await itineraryEstimate.locator(".itinerary-budget-lines p").filter({hasText:/^Hébergement/}).textContent(),hotelBefore);
  await itineraryEstimate.getByText(/Budget retenu.*2.*900/).waitFor();
  await page.getByRole("button",{name:"Modifier mes préférences",exact:true}).click();
  await directItinerary.click();
  await nights.getByRole("heading",{name:"Nuits d’hôtel à prévoir · 8"}).waitFor();
  await page.getByRole("button",{name:"Voir mon séjour",exact:true}).click();
  await hotels.getByLabel(/Nationalité du voyageur principal/).fill("FR");
  await hotels.getByRole("button",{name:"Vérifier la disponibilité",exact:true}).click();
  await hotels.getByRole("button",{name:"Hôtel retenu",exact:true}).waitFor();
  await page.getByRole("button",{name:"Créer ce voyage",exact:true}).click();
  await page.waitForFunction(()=>Boolean(window.testCreatedTrip));
  const airborne=await page.evaluate(()=>{
   const payload=window.testCreatedTrip,request=window.testHotelRequest;
   const pending=JSON.parse(localStorage.getItem("evasion-designer-pending-v1:test-account:"+payload.p_trip.p_id));
   return {payload,request,pending};
  });
  assert.deepEqual([airborne.payload.p_trip.p_mode,airborne.payload.p_trip.p_start,airborne.payload.p_trip.p_end],
   ["exact","2027-05-10","2027-05-20"]);
  if(process.env.TRIP_FIXTURES)fs.writeFileSync(path.join(process.env.TRIP_FIXTURES,"v21.json"),JSON.stringify(airborne.payload));
  const stayDraft=airborne.payload.p_preferences.itinerary_draft;
  const legs=airborne.pending.filter(x=>x.p_kind==="transport");
  assert.deepEqual(legs.map(x=>[x.p_day,x.p_end_day]),[["2027-05-10","2027-05-11"],["2027-05-11",null],["2027-05-19",null],["2027-05-19","2027-05-20"]]);
  assert(legs.every(x=>!x.p_time&&!x.p_confirmed&&x.p_expense===null));
  assert.deepEqual([stayDraft.nights,stayDraft.start,stayDraft.end],[8,"2027-05-11","2027-05-19"]);
  assert.equal(stayDraft.flight_gateway.calendar.outbound.arrival.timezone,"Asia/Tokyo");
  assert.equal(airborne.payload.p_preferences.budget,2900);
  assert.deepEqual(airborne.request.offsets,[0]);
  assert.deepEqual(airborne.request.stages.map(stage=>[stage.checkin,stage.checkout]),[["2027-05-11","2027-05-19"]]);
  const hotel=airborne.pending.find(x=>x.p_kind==="hotel");
  assert.deepEqual([hotel.p_day,hotel.p_end_day,hotel.p_confirmed,hotel.p_expense],["2027-05-11","2027-05-19",false,null]);
  console.log("PASS: estimated local dates exclude both flight nights from the hotel quote, budget and trip draft.");
  await reviewFlorence({returnDay:20,beforeItinerary:()=>{
   LabAuth.discoverExperiences=()=>new Promise(()=>{});
  }});
  const saveNow=page.getByRole("button",{name:"Créer sans attendre les autres activités",exact:true});
  await saveNow.waitFor();
  assert(await page.getByRole("button",{name:"Créer ce voyage",exact:true}).isDisabled());
  await saveNow.click();
  await waitForPage(()=>Boolean(window.testCreatedTrip));
  const partial=await submittedFlorence();
  assert.equal(partial.payload.p_preferences.budget,1850);
  assert(!partial.pending.some(item=>item.p_kind==="activity"));
  console.log("PASS: optional activity lookup cannot block explicit trip creation");
  await page.evaluate(()=>localStorage.setItem("evasion-account-settings-v1:"+LabAuth.localAccountId(),JSON.stringify({hotelMode:"live"})));
  await reviewFlorence({returnDay:20,beforeItinerary:()=>{
   LabAuth.hotelSandbox=async()=>({provider:"LiteAPI",mode:"sandbox",status:"ready"});
  }});
  await page.getByText(/Tarifs réels indisponibles/).waitFor();
  assert.deepEqual(await page.evaluate(()=>window.hotelActionsForDuration),["availability-status"]);
  assert.equal(await page.getByLabel(/Nationalité du voyageur principal/).count(),0);
  await reviewFlorence({returnDay:20,beforeItinerary:()=>{
   LabAuth.hotelSandbox=async()=>({provider:"LiteAPI",mode:"live",status:"ready"});
  }});
  await page.getByLabel(/Nationalité du voyageur principal/).waitFor();
  assert.deepEqual(await page.evaluate(()=>window.hotelActionsForDuration),["availability-status"]);
  console.log("PASS: live mode requires live provider and rejects simulated responses");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
