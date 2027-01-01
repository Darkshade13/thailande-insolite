"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({viewport:{width:360,height:800}});
  const base="https://appassets.androidplatform.net/assets/lab/index.html",root=path.resolve(__dirname,"../app/src/main/assets/lab");
  await page.route("**/*",route=>{
   const url=new URL(route.request().url()),file=path.resolve(root,url.pathname.slice("/assets/lab/".length));
   if(url.origin!==new URL(base).origin||!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.abort();
   return route.fulfill({path:file});
  });
  await page.goto(base);
  const splash=page.locator("#launch-screen");
  for(const [width,height,theme] of [[360,800,"light"],[800,360,"dark"]]){
   await page.setViewportSize({width,height});
   await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   assert.deepEqual(await splash.boundingBox(),{x:0,y:0,width,height});
   assert((await splash.evaluate(e=>getComputedStyle(e).backgroundImage)).includes("14.png"));
   assert.equal(await page.locator("html").getAttribute("data-motion"),null);
  }
  await splash.click();
  assert.equal(await splash.count(),0);
  await page.reload();
  await splash.waitFor();
  await splash.waitFor({state:"detached",timeout:6000});
  for(let i=1;i<=14;i++){
   const png=fs.readFileSync(path.join(root,"animations",String(i).padStart(2,"0")+".png"));
   assert.equal(png[25],6,"RGBA");
   const control=png.indexOf("acTL");
   assert(control>0 && png.readUInt32BE(control+4)>1,"animated PNG");
   assert.equal(png.readUInt32BE(control+8),0,"continuous loop");
  }
  const outcomes=await page.evaluate(async()=>{
   const ids=Array.from({length:14},(_,i)=>String(i+1).padStart(2,"0"));
   const result=[];
   for(const id of ids){
    const image=new Image();image.src="animations/"+id+".png";
    await image.decode();result.push(image.naturalWidth);
   }
   return result;
  });
  assert.equal(outcomes.length,14);assert(outcomes.every(x=>x>=420));
  await page.evaluate(()=>{const p=document.createElement("p");p.id="test-wait";p.textContent="Recherche de la photographie…";document.body.append(p)});
  const icon=page.locator("#test-wait");
  for(const theme of ["light","dark"]){
   await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   assert((await icon.evaluate(e=>getComputedStyle(e,"::before").backgroundImage)).includes("09.png"));
  }
  await icon.evaluate(e=>e.textContent="Calcul du trajet en arrière-plan…");
  assert.equal(await icon.getAttribute("data-wait"),"08");
  await page.setViewportSize({width:360,height:800});
  const width=()=>icon.evaluate(e=>parseFloat(getComputedStyle(e,"::before").width));
  assert.equal(await width(),144);
  for(const label of ["Évasion prépare les activités…","Recherche d’hébergements documentés…"]){
   await icon.evaluate((e,label)=>{e.classList.add("ev-loading");e.textContent=label},label);
   const overlay=page.locator("#wait-overlay");
   await overlay.waitFor();
   assert.equal(await overlay.evaluate(e=>getComputedStyle(e).position),"fixed");
   assert.equal(await page.locator("html").getAttribute("data-motion"),null);
   await overlay.evaluate(async e=>{await Promise.all(e.getAnimations().map(a=>a.finished))});
   const box=await overlay.boundingBox();
   assert(box.width>240&&box.width<=300);
   await icon.evaluate(e=>{e.classList.remove("ev-loading");e.textContent="Chargement…"});
   await icon.evaluate(e=>e.textContent="Terminé");
   await overlay.waitFor({state:"hidden"});
  }
  await page.emulateMedia({reducedMotion:"reduce"});
  assert.equal(await icon.evaluate(e=>getComputedStyle(e,"::before").backgroundImage),"none");
  await icon.evaluate(e=>e.textContent="Terminé");
  assert.equal(await icon.getAttribute("data-wait"),null);
  await page.reload();
  assert.equal(await splash.count(),0);
  console.log("PASS: fullscreen startup, skip, timeout, 14 APNGs, day/night, routing, reduced motion and cleanup");
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
