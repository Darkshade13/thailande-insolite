"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
const root=path.resolve(__dirname,"../app/src/main/assets/lab"),base="https://appassets.androidplatform.net/assets/lab/";
(async()=>{
 const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
 try{
 const page=await browser.newPage({viewport:{width:360,height:800}});
 async function waitForMap(ready){
  const deadline=Date.now()+10000;
  do{
   if(await page.evaluate(ready))return;
   await new Promise(resolve=>setTimeout(resolve,100));
  }while(Date.now()<deadline);
  assert.fail("Map did not finish loading");
 }
 let fail=false,worker=false,tiles=0;
 page.on("pageerror",e=>console.error(e.message));

 await page.route("**/*",route=>{
  const url=route.request().url();
  if(url==="https://tiles.openfreemap.org/styles/liberty"){
   if(fail)return route.abort();
   return route.fulfill({headers:{"access-control-allow-origin":"*"},json:{version:8,sources:{test:{type:"geojson",data:{type:"Point",coordinates:[-9.14,38.71]}}},
    layers:[{id:"background",type:"background",paint:{"background-color":"#aadbee"}},
     {id:"test",type:"circle",source:"test",paint:{"circle-radius":30}}]}});
  }
  if(url.startsWith("https://tile.openstreetmap.org/")){tiles++;return route.fulfill({path:path.join(root,"photos/lisbonne.jpg")})}
  if(!url.startsWith(base))return route.abort();
  if(url.endsWith("worker.js"))worker=true;
  const file=path.resolve(root,url.slice(base.length));
  if(!file.startsWith(root+"/")||!fs.existsSync(file))return route.abort();
  return route.fulfill({path:file});
 });
 await page.goto(base+"index.html");
 async function open(){
  await page.evaluate(()=>{
   const host=document.createElement("section");host.className="explorer-map-shell";
   const panel=document.querySelector("#onlinePanel");
   for(let p=panel;p;p=p.parentElement)p.hidden=false;
   panel.prepend(host);
   document.querySelector("#fxBubble").hidden=false;
   const p={id:"p",latitude:38.71,longitude:-9.14,title:"Lisbonne"};
   const map=LabExplorerMap.create(host,{onSelect:x=>window.selected=x.id,isCurrent:()=>host.isConnected});
   map.setCenter(p);map.setPlaces([p]);window.testHost=host;
  });
 }
 await open();
 await waitForMap(()=>window.testHost.querySelector(".maplibregl-canvas")&&!window.testHost.querySelector(".explorer-map-state").textContent);
 assert(worker);assert.equal(tiles,0);
 assert(await page.locator("#fxBubble").isHidden());
 assert.equal(await page.locator(".explorer-map-credit a:visible").count(),3);
 await page.evaluate(()=>document.querySelector("#launch-screen")?.remove());
 await page.locator(".explorer-map-canvas").evaluate(el=>el.scrollIntoView({block:"center"}));
 const box=await page.locator(".explorer-map-canvas").boundingBox();
 await page.mouse.click(box.x+box.width/2,box.y+box.height/2-9);
 assert.equal(await page.evaluate(()=>window.selected),"p");
 await page.getByLabel("Zoom avant").click();
 await page.evaluate(()=>window.testHost.remove());
 fail=true;await open();
 await waitForMap(()=>!window.testHost.querySelector(".explorer-vector")&&!window.testHost.querySelector(".explorer-map-state").textContent);
 assert(tiles>0);assert.equal(await page.locator(".explorer-map-credit a:visible").count(),1);
 console.log("PASS: MapLibre worker, marker selection, attribution and raster fallback");
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
