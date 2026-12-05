const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const app=fs.readFileSync('private-carnet/app.js','utf8'),html=fs.readFileSync('private-carnet/index.html','utf8');
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))assert(html.includes('sha256-'+crypto.createHash('sha256').update(m[1]).digest('base64')));
const start=app.indexOf('function nextHotel('),end=app.indexOf('function renderNextHotel(',start);assert(start>=0&&end>start);
const c={validISODate:d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)};vm.createContext(c);vm.runInContext(app.slice(start,end),c);
const h={section:'hotels',day:'2027-01-16',id:'a',status:'Confirmé'};const h2={...h,day:'2027-01-17',id:'b'};
assert.equal(c.nextHotel([h2,h],'2026-12-05').id,'a');assert.equal(c.nextHotel([h,h2],'2027-01-17').id,'b');assert.equal(c.nextHotel([{...h,status:'Terminé'}],'2026-12-05'),null);
assert(html.includes('data-release="15.5"'));assert(app.includes("const primary=['home','atlas','planning','hotels']"));assert(app.includes("a.href='../index.html?from=evasion&view='+view"));assert(app.includes('renderCuratedActivities(out)'));
assert(app.includes("summary.append(destinationMedia(tripProfile.cover))"));assert(html.includes('evasion-wordmark'));assert(app.includes("feature('map','Carte interactive'"));console.log('V15.1: CSP, navigation, destination and hotel banner checks passed');

assert(app.includes("function ensureQuickTheme()"));assert(html.includes("#evasion-converter-bubble.floating-converter-bubble"));assert(fs.readFileSync('private-carnet/offline.js','utf8').includes('document.body.append(bubble,dialog)'));

assert(app.includes("const tripSections=['planning','transports','checklist','documents','budget']"));assert(app.includes("for(const id of ['budget','infos','transports','checklist','documents'])extras.append(tab(id))"));assert(html.includes('nav#nav .nav-rail{grid-template-columns:repeat(5,minmax(0,1fr))!important}'));

assert(app.includes("palette:'editorial-lagoon-gold'"));assert(html.includes('left:max(10px,env(safe-area-inset-left))!important;right:auto!important;bottom:auto!important;width:36px!important'));assert(fs.readFileSync('private-carnet/offline.js','utf8').includes('bubble.append(symbols);bubble.id='));

assert(html.includes('Evasion editorial design system'));assert(!html.includes('warm editorial travel direction'));assert(app.includes("heading.append(node('h2','Votre voyage, à votre rythme'))"));assert(app.includes("lanta:'Long Beach',bangkok:"));assert(html.includes('--ev-accent-soft'));console.log('V15.5: consolidated editorial layout checks passed');
