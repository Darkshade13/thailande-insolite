const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const app=fs.readFileSync('private-carnet/app.js','utf8'),html=fs.readFileSync('private-carnet/index.html','utf8');
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))assert(html.includes('sha256-'+crypto.createHash('sha256').update(m[1]).digest('base64')));
const start=app.indexOf('function nextHotel('),end=app.indexOf('function renderNextHotel(',start);assert(start>=0&&end>start);
const c={validISODate:d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)};vm.createContext(c);vm.runInContext(app.slice(start,end),c);
const h={section:'hotels',day:'2027-01-16',id:'a',status:'Confirmé'};const h2={...h,day:'2027-01-17',id:'b'};
assert.equal(c.nextHotel([h2,h],'2026-12-05').id,'a');assert.equal(c.nextHotel([h,h2],'2027-01-17').id,'b');assert.equal(c.nextHotel([{...h,status:'Terminé'}],'2026-12-05'),null);
assert(html.includes('data-release="15.7"'));assert(app.includes("const primary=['home','atlas','planning','hotels']"));assert(app.includes("a.href='../index.html?from=evasion&view='+view"));assert(app.includes('renderCuratedActivities(out)'));
assert(app.includes("summary.append(destinationMedia(tripProfile.cover))"));assert(html.includes('evasion-wordmark'));assert(app.includes("feature('map','Carte interactive'"));console.log('V15.1: CSP, navigation, destination and hotel banner checks passed');

assert(app.includes("function ensureQuickTheme()"));assert(html.includes("#evasion-converter-bubble.floating-converter-bubble"));assert(fs.readFileSync('private-carnet/offline.js','utf8').includes('document.body.append(bubble,dialog)'));

assert(app.includes("const tripSections=['planning','transports','checklist','documents','budget']"));assert(app.includes("for(const id of ['budget','infos','transports','checklist','documents'])extras.append(tab(id))"));assert(html.includes('nav#nav .nav-rail{grid-template-columns:repeat(5,minmax(0,1fr))!important}'));

assert(app.includes("palette:'warm-sunset-lagoon'"));assert(html.includes('left:auto!important;right:max(12px,env(safe-area-inset-right))!important;bottom:calc(88px + env(safe-area-inset-bottom))!important;width:52px!important'));assert(fs.readFileSync('private-carnet/offline.js','utf8').includes('bubble.append(symbols,node('span','Convertir'));bubble.id='));

assert(html.includes('id="evasion-brand-slot"'));assert(app.includes("route.className='immersion-route'"));assert(html.includes('V15.7 — targeted finishing'));console.log('V15.7: floating currency, compact travel strip and brand slot checked');
