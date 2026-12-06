const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require(path.join(process.env.RUNNER_TEMP,'ev163-browser/node_modules/playwright-core'));
const dataset=JSON.parse(fs.readFileSync('index.html','utf8').match(/<script[^>]*id="dataset"[^>]*>([\s\S]*?)<\/script>/)[1]);
const html='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \x27none\x27; script-src \x27self\x27; style-src \x27self\x27 \x27unsafe-inline\x27; img-src \x27self\x27 https: data: blob:; connect-src \x27self\x27 https://vector.openstreetmap.org; font-src \x27self\x27 data:; worker-src \x27self\x27"><style>body{margin:0;font:14px system-ui}.ev163-map{height:400px;width:100%;position:relative;touch-action:none}.ev163-map .ol-viewport,.ev163-map canvas{touch-action:none!important}.ev163-map-results{height:200px;overflow:auto}.ev163-place-row{display:flex;width:100%}.ev163-filters{display:flex}</style><main id="map"></main><script type="module" src="/fixture.js"></script>';
const fixture="import {createExplorerMap} from '/private-carnet/explorer-map.js'; const places=await (await fetch('/dataset.json')).json();let ctrl;window.opened=[];window.recreate=async scope=>{ctrl?.dispose();ctrl=await createExplorerMap(document.getElementById('map'),{places,scope,openPlace:p=>window.opened.push(p.id),isCurrent:()=>true});window.mapReady=!!ctrl};window.disposeMap=()=>ctrl?.dispose();window.viewState=()=>ctrl.getViewState();await window.recreate('');";
const assets=new Set(['/private-carnet/explorer-map.js','/private-carnet/vendor/openlayers/ol.js','/private-carnet/vendor/openlayers/ol.css']);
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://127.0.0.1');let body,type;
 if(u.pathname==='/'){body=html;type='text/html'}else if(u.pathname==='/fixture.js'){body=fixture;type='text/javascript'}else if(u.pathname==='/dataset.json'){body=JSON.stringify(dataset.places);type='application/json'}else if(assets.has(u.pathname)){body=fs.readFileSync('.'+u.pathname);type=u.pathname.endsWith('.css')?'text/css':'text/javascript'}else{res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':type});res.end(body)
});
(async()=>{let browser;try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 browser=await chromium.launch({executablePath:process.env.CHROME_BIN,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});const errors=[],requests=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.route('https://tile.openstreetmap.org/**',route=>{requests.push(route.request().url());return route.fulfill({status:200,contentType:'image/png',headers:{'access-control-allow-origin':'*'},body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZEAAAAASUVORK5CYII=','base64')})});
 await page.route('https://vector.openstreetmap.org/**',route=>{requests.push(route.request().url());return route.fulfill({status:200,contentType:'application/vnd.mapbox-vector-tile',headers:{'access-control-allow-origin':'*'},body:Buffer.alloc(0)})});
 await page.goto('http://127.0.0.1:'+server.address().port);
 await page.waitForFunction(()=>window.mapReady===true);
 assert.equal(await page.locator('.ol-viewport').count(),1);
 assert.match(await page.locator('.ev163-map-toolbar').innerText(),/415 lieux sur la carte/);
 await page.waitForFunction(()=>document.querySelector('.ev163-map canvas')?.width>0);
 await page.waitForTimeout(500);
 const cdp=await page.context().newCDPSession(page);const box=await page.locator('.ev163-map').boundingBox();const before=await page.evaluate(()=>window.viewState());const x=Math.round(box.x+box.width*.50),y=Math.round(box.y+box.height*.50);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:0}]});
 for(let i=1;i<=8;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+10*i,y:y+5*i,id:0}]});await page.waitForTimeout(25)}
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await page.waitForFunction(old=>{const now=window.viewState();return Math.hypot(now.center[0]-old.center[0],now.center[1]-old.center[1])>1000},before);
 assert(requests.some(url=>url.includes('vector.openstreetmap.org')),'Expected vector basemap requests');
 await page.waitForTimeout(500);const themeBefore=await page.evaluate(()=>window.viewState());await page.evaluate(()=>document.documentElement.dataset.theme='dark');await page.waitForFunction(()=>document.querySelector('.ev163-map').dataset.mapTheme==='dark');assert.equal(await page.locator('.ol-viewport').count(),1);assert.match(await page.locator('.ev163-map-toolbar').innerText(),/415 lieux sur la carte/);const themeAfter=await page.evaluate(()=>window.viewState());assert.equal(themeAfter.zoom,themeBefore.zoom);await page.evaluate(()=>document.documentElement.dataset.theme='light');await page.waitForFunction(()=>document.querySelector('.ev163-map').dataset.mapTheme==='light');assert.match(await page.locator('.ev163-map-toolbar').innerText(),/415 lieux sur la carte/);

 await page.getByRole('button',{name:'Noms locaux',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('.ev163-map-mode').textContent==='Noms lisibles');
 await page.getByRole('button',{name:'Noms lisibles',exact:true}).click();
 const input=page.getByRole('searchbox');await input.fill('Wat Paknam Phasi Charoen');
 await page.waitForFunction(()=>document.querySelector('.ev163-map-toolbar').textContent.includes('1 lieux sur la carte'));
 await page.locator('.ev163-place-row').first().click();assert.equal(await page.evaluate(()=>window.opened.at(-1)),'2');
 await page.locator('.ol-zoom-in').click();
 await page.evaluate(()=>window.recreate('lanta'));
 const expected=dataset.places.filter(p=>['Krabi','Trang'].includes(p.province)).filter(p=>Array.isArray(p.gps)).length;
 assert.match(await page.locator('.ev163-map-toolbar').innerText(),new RegExp('^'+expected+' lieux sur la carte'));
 assert.equal(await page.locator('.ol-viewport').count(),1);
 await page.getByRole('searchbox').fill('xxxxxxxxxxxxxxxxx');await page.waitForFunction(()=>document.querySelector('.ev163-map-toolbar').textContent.includes('0 lieux sur la carte'));
 assert.match(await page.locator('.ev163-map-results').innerText(),/Aucun lieu/);
 await page.evaluate(()=>window.disposeMap());assert.equal(await page.locator('.ol-viewport').count(),0);
 assert(requests.length>0,'Expected public OSM tile requests');assert.deepEqual(errors,[]);
 console.log('Chromium mobile viewport: real OpenLayers canvas, tile requests, source pin count, search, place actions, one-finger touch pan, live dark/light theme, basemap toggle, zoom control, scope change and disposal verified');
 }finally{await browser?.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
