"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),{chromium}=require("playwright");
const root=path.join(__dirname,"../app/src/main/assets/lab"),start="2027-04-15",end="2027-04-18";
const trip={id:"11111111-1111-4111-8111-111111111111",title:"Un printemps à Lisbonne",destination:"Lisbonne",date_mode:"exact",start_date:start,end_date:end,currency:"EUR",timezone:"Europe/Lisbon"};
const stage={id:"stage",name:"Lisbonne",position:0,arrival_date:start,departure_date:end,currency:"EUR",timezone:"Europe/Lisbon"};
const events=[{id:"hotel",kind:"hotel",title:"Hôtel de test",day:start,end_day:end,destination_id:stage.id,confidence:"confirmed"},{id:"visit",kind:"activity",title:"Visite du musée",day:start,local_time:"13:30",destination_id:stage.id,confidence:"confirmed"}];
const auth='globalThis.LabAuth={connected:()=>true,localAccountId:()=>"22222222-2222-4222-8222-222222222222",signIn:async()=>{},trips:async()=>['+JSON.stringify(trip)+'],destinations:async()=>['+JSON.stringify(stage)+'],reservationData:async()=>({events:'+JSON.stringify(events)+',sources:[]}),getPreferences:async()=>null,tripBudget:async()=>[],documents:async()=>[],destinationBrief:async()=>null,searchLocations:async()=>null,travelAdvice:async()=>null,discoverPlaces:async()=>({status:"ok",places:[]})};';
const executablePath=process.env.CHROMIUM_EXECUTABLE;
(async()=>{const browser=await chromium.launch(executablePath?{executablePath,args:["--no-sandbox"]}:{});try{
 for(const [theme,width] of [["light",320],["dark",393]]){
  const page=await browser.newPage({viewport:{width,height:854},colorScheme:theme,isMobile:true,hasTouch:true,deviceScaleFactor:1});
  await page.route("**/*",route=>{
  const url=new URL(route.request().url()),prefix="/assets/lab/";if(url.origin!=="https://appassets.androidplatform.net"||!url.pathname.startsWith(prefix))return route.abort();
   const file=path.join(root,url.pathname.slice(prefix.length));if(file.endsWith("/auth.js"))return route.fulfill({contentType:"application/javascript",body:auth});return fs.existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404});
  });
  await page.addInitScript(()=>localStorage.setItem("evasion-account-settings-v1:22222222-2222-4222-8222-222222222222",JSON.stringify({homeCurrency:"USD",nickname:"Camille"})));
  const url="https://appassets.androidplatform.net/assets/lab/index.html";
  const check=async(name,selector)=>{
   const node=page.locator(selector).first();await node.waitFor({timeout:5000});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),name+" overflows at "+width+"px");
   if(process.env.VISUAL_QA_DIR)await page.screenshot({path:path.join(process.env.VISUAL_QA_DIR,theme+"-"+name+".png")});
  };
  const nav=async name=>page.locator("#tripBottomNav").getByRole("button",{name,exact:true}).click();
  const more=async name=>{await nav("Plus");await nav(name)};
  await page.goto(url);
  if(fs.existsSync(path.join(root,"logo.png")))await page.waitForFunction(()=>document.querySelector("body>header img")?.naturalWidth>0);
  await check("connexion",".access-card");
  await page.locator("input[type=email]").fill("fake@example.invalid");
  await page.locator("input[type=password]").fill("fixture");
  await page.getByRole("button",{name:"Se connecter",exact:true}).click();
  await page.locator(".journey-cover.has-photo img").first().waitFor({timeout:5000});
  await check("mes-voyages",".journey-card");
  await page.getByRole("button",{name:"Créer un voyage",exact:true}).click();
  await check("creation",".wizard-progress");
  await page.getByRole("button",{name:"Retour aux voyages",exact:true}).click();
  await page.locator(".journey-card").first().click();
  await page.locator(".home-split-cover.photo-ready img").first().waitFor({timeout:5000});
  await check("accueil",".home-split-cover");
  const home=await page.locator("#onlinePanel").evaluate(panel=>{
   const cover=panel.querySelector(".home-split-cover"),greeting=panel.querySelector(".home-greeting h2"),network=panel.querySelector(".home-greeting .network-switch"),switcher=panel.querySelector(".home-trip-switch");
   return {first:cover===panel.firstElementChild,coverBottom:cover.getBoundingClientRect().bottom,greetTop:greeting.getBoundingClientRect().top,greetRight:greeting.getBoundingClientRect().right,networkLeft:network.getBoundingClientRect().left,greetBottom:greeting.getBoundingClientRect().bottom,switchTop:switcher.getBoundingClientRect().top};
  });
  assert(home.first&&home.greetTop>=home.coverBottom&&home.networkLeft>home.greetRight&&home.switchTop>=home.greetBottom,"cover first, greeting left, network right, trip switch below");
  await page.locator("#fxBubble").click();
  await check("convertisseur","#fxDialog[open]");
  assert.equal(await page.locator("#fxDialog .fx-amounts input").count(),2);
  await page.locator("#fxClose").click();
  await nav("Mon voyage");
  await check("planning",".planning-day-heading h2");
  assert.equal(await page.locator(".planning-day-counter").textContent(),"Jour 1 / 4");
  await nav("Hôtels");await check("hotels",".hotel-tile");
  await nav("Explorer");await check("explorer",".explorer-tabs");
  await more("Budget");await check("budget",".budget-category-bar");
  await more("Documents");await check("documents",".documents-panel");
  await more("Transports");await check("transports",".transport-metrics");
  await more("Checklist");await check("checklist","#onlinePanel .panel");
  await page.locator("#headerAccount").click();
  await check("compte","#onlinePanel h1");
  assert.equal(await page.locator("#onlinePanel h1").textContent(),"Mon compte");
  await page.close();
 }
 console.log("PASS: screen layouts across core Lab flows at 320px light and 393px dark.");
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
