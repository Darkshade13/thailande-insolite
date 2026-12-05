const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const app=fs.readFileSync('private-carnet/app.js','utf8'),html=fs.readFileSync('private-carnet/index.html','utf8');
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))assert(html.includes('sha256-'+crypto.createHash('sha256').update(m[1]).digest('base64')));
const start=app.indexOf('function nextHotel('),end=app.indexOf('function renderNextHotel(',start);assert(start>=0&&end>start);
const c={validISODate:d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)};vm.createContext(c);vm.runInContext(app.slice(start,end),c);
const h={section:'hotels',day:'2027-01-16',id:'a',status:'Confirmé'};const h2={...h,day:'2027-01-17',id:'b'};
assert.equal(c.nextHotel([h2,h],'2026-12-05').id,'a');assert.equal(c.nextHotel([h,h2],'2027-01-17').id,'b');assert.equal(c.nextHotel([{...h,status:'Terminé'}],'2026-12-05'),null);
assert(html.includes('data-release="16.0"'));assert(app.includes("const primary=['home','atlas','planning','hotels']"));assert(app.includes("frame.id='evasion-original-map'"));assert(app.includes('renderCuratedActivities(out)'));
assert(app.includes("summary.append(destinationMedia(tripProfile.cover))"));assert(html.includes('evasion-wordmark'));assert(app.includes("let explorerView='map'"));console.log('V15.1: CSP, navigation, destination and hotel banner checks passed');

assert(app.includes("function ensureQuickTheme()"));assert(html.includes("#evasion-converter-bubble.floating-converter-bubble"));assert(fs.readFileSync('private-carnet/offline.js','utf8').includes('document.body.append(bubble,dialog)'));

assert(app.includes("const tripSections=['planning','transports','checklist','documents','budget']"));assert(app.includes("for(const id of ['budget','infos','transports','checklist','documents'])extras.append(tab(id))"));assert(html.includes('nav#nav .nav-rail{grid-template-columns:repeat(5,minmax(0,1fr))!important}'));

assert(app.includes("palette:'warm-sunset-lagoon'"));assert(html.includes('left:auto!important;right:max(12px,env(safe-area-inset-right))!important;bottom:calc(88px + env(safe-area-inset-bottom))!important;width:52px!important'));assert(fs.readFileSync('private-carnet/offline.js','utf8').includes("bubble.append(symbols,node('span','Convertir'));bubble.id="));

assert(html.includes('id="evasion-brand-slot"'));assert(app.includes("route.className='immersion-route'"));assert(html.includes('V15.7 — targeted finishing'));console.log('V15.7: floating currency, compact travel strip and brand slot checked');

// Official V0 branding assets.
for(const [file,w,h] of [['evasion-icon-192.png',192,192],['evasion-icon-512.png',512,512],['evasion-logo-v0.png',1060,415]]){const b=fs.readFileSync('private-carnet/'+file);assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(b.readUInt32BE(16),w);assert.equal(b.readUInt32BE(20),h);assert.equal(b[25],6);}
assert(html.includes('src="./evasion-logo-v0.png"'));assert(fs.readFileSync('private-carnet/sw.js','utf8').includes("'evasion-logo-v0.png'"));console.log('V15.8: official transparent artwork and offline references checked');

const atlas=fs.readFileSync('index.html','utf8');const home=app.slice(app.indexOf('function renderHome(out)'),app.indexOf('const dateLabel='));assert(!home.includes('mainTile('));assert(home.includes('renderRecommendationShelf(out)'));assert(!home.includes('renderTripAudit(out)'));assert(app.includes("renderRecommendationShelf(out,{day,limit:2"));assert(!app.includes("mapBox.className='integrated-map'"));assert(html.includes("frame-src 'self'"));assert(atlas.includes("EVASION_ATLAS_PLACE"));assert(atlas.includes("requestAnimationFrame(()=>{$('liveMapBtn').click()})"));assert(app.includes("event.source!==explorerFrame.contentWindow"));assert(html.includes("V16 — travel dashboard"));const recStart=app.indexOf('function recommendationChoices('),recEnd=app.indexOf('function renderRecommendationShelf(',recStart);const rec={curatedMatches:p=>p[0]==='already'};vm.createContext(rec);vm.runInContext(app.slice(recStart,recEnd),rec);const picks=rec.recommendationChoices([['a','khao','a','Nature',0],['b','khao','b','Nature',1],['already','khao','a','Nature',1],['planned','khao','p','Nature',2],['other','mae','o','Nature',1]],'khao',2);assert.deepEqual(Array.from(picks,p=>p[0]),['b','a']);console.log('V16: map restoration, shared-place bridge, home deduplication and contextual selection checks passed');
