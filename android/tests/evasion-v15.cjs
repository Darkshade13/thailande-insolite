const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const app=fs.readFileSync('private-carnet/app.js','utf8'),html=fs.readFileSync('private-carnet/index.html','utf8');
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))assert(html.includes('sha256-'+crypto.createHash('sha256').update(m[1]).digest('base64')));
const start=app.indexOf('function nextHotel('),end=app.indexOf('function renderNextHotel(',start);assert(start>=0&&end>start);
const c={validISODate:d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)};vm.createContext(c);vm.runInContext(app.slice(start,end),c);
const h={section:'hotels',day:'2027-01-16',id:'a',status:'Confirmé'};const h2={...h,day:'2027-01-17',id:'b'};
assert.equal(c.nextHotel([h2,h],'2026-12-05').id,'a');assert.equal(c.nextHotel([h,h2],'2027-01-17').id,'b');assert.equal(c.nextHotel([{...h,status:'Terminé'}],'2026-12-05'),null);
assert(html.includes('data-release="17.1"'));assert(app.includes("const primary=['home','atlas','planning','hotels']"));assert(app.includes("target.id='evasion-openlayers-map'"));assert(app.includes('renderCuratedActivities(out)'));
assert(app.includes("summary.append(destinationMedia(context?.phase==='stay'&&context.theme?context.theme:tripProfile.cover))"));assert(html.includes('evasion-wordmark'));assert(app.includes("let explorerView='map'"));console.log('V15.1: CSP, navigation, destination and hotel banner checks passed');

assert(app.includes("function ensureQuickTheme()"));assert(html.includes("#evasion-converter-bubble.floating-converter-bubble"));assert(fs.readFileSync('private-carnet/offline.js','utf8').includes('document.body.append(bubble,dialog)'));

assert(app.includes("const tripSections=['planning','transports','checklist','documents','budget']"));assert(app.includes("for(const id of ['budget','infos','transports','checklist','documents'])extras.append(tab(id))"));assert(html.includes('nav#nav .nav-rail{grid-template-columns:repeat(5,minmax(0,1fr))!important}'));

assert(app.includes("palette:'warm-sunset-lagoon'"));assert(html.includes('left:auto!important;right:max(12px,env(safe-area-inset-right))!important;bottom:calc(88px + env(safe-area-inset-bottom))!important;width:52px!important'));assert(fs.readFileSync('private-carnet/offline.js','utf8').includes("bubble.append(symbols,node('span','Convertir'));bubble.id="));

assert(html.includes('id="evasion-brand-slot"'));assert(app.includes("route.className='immersion-route'"));assert(html.includes('V15.7 — targeted finishing'));console.log('V15.7: floating currency, compact travel strip and brand slot checked');

// Official V0 branding assets.
for(const [file,w,h] of [['evasion-icon-192.png',192,192],['evasion-icon-512.png',512,512],['evasion-logo-v0.png',1060,415]]){const b=fs.readFileSync('private-carnet/'+file);assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(b.readUInt32BE(16),w);assert.equal(b.readUInt32BE(20),h);assert.equal(b[25],6);}
assert(html.includes('src="./evasion-logo-v0.png"'));assert(fs.readFileSync('private-carnet/sw.js','utf8').includes("'evasion-logo-v0.png'"));console.log('V15.8: official transparent artwork and offline references checked');

const atlas=fs.readFileSync('index.html','utf8');const home=app.slice(app.indexOf('function renderHome(out)'),app.indexOf('const dateLabel='));assert(!home.includes('mainTile('));assert(home.includes('renderRecommendationShelf(home,'));assert(!home.includes('renderTripAudit(out)'));assert(app.includes("renderRecommendationShelf(out,{day,limit:2"));assert(!app.includes("mapBox.className='integrated-map'"));assert(html.includes("frame-src 'self'"));assert(atlas.includes("EVASION_ATLAS_PLACE"));assert(atlas.includes("requestAnimationFrame(()=>{$('liveMapBtn').click()})"));assert(!app.includes("frame.id='evasion-original-map'"));assert(html.includes("V16 — travel dashboard"));const recStart=app.indexOf('function recommendationChoices('),recEnd=app.indexOf('function renderRecommendationShelf(',recStart);const rec={curatedMatches:p=>p[0]==='already'};vm.createContext(rec);vm.runInContext(app.slice(recStart,recEnd),rec);const picks=rec.recommendationChoices([['a','khao','a','Nature',0],['b','khao','b','Nature',1],['already','khao','a','Nature',1],['planned','khao','p','Nature',2],['other','mae','o','Nature',1]],'khao',2);assert.deepEqual(Array.from(picks,p=>p[0]),['b','a']);console.log('V16: map restoration, shared-place bridge, home deduplication and contextual selection checks passed');

const ctxStart=app.indexOf('function dayRecommendationContext('),ctxEnd=app.indexOf('function comparisonLinks(',ctxStart);const cx={eventOnDay:x=>x.slice};vm.createContext(cx);vm.runInContext(app.slice(ctxStart,ctxEnd),cx);const busy=cx.dayRecommendationContext([{section:'transports',slice:{from:540,to:900}}],'2027-01-19');assert.equal(busy.travelDay,true);assert.equal(busy.occupied,360);assert.equal(busy.restrict,true);assert.equal(cx.dayRecommendationContext([],'2027-01-20').restrict,false);assert.equal(cx.dayRecommendationContext([{section:'activites',slice:{from:600,to:null}}],'2027-01-20').unknown,true);assert.deepEqual(Array.from(cx.contextRecommendationRows([['a','lanta','Snorkeling','Mer',1,'Journée'],['b','lanta','Balade','Nature',1,'2–3 h']],busy),p=>p[0]),['b']);assert(app.includes('hotelRecommendationBlock(a,x)'));assert(app.includes("explorerView='atlas';navigate('atlas')"));assert(app.includes("comparisonLinks('activity',location+' Thailand')"));console.log('V16.1: contextual travel-day, hotel suggestions and comparison link checks passed');

assert(app.includes("function explorerCandidates("));assert(app.includes("scope:explorerScope"));assert(atlas.includes("function drawEmbeddedPins(rows)"));assert(atlas.includes("function embeddedGroups("));assert(atlas.includes("leafletMap.fitBounds"));assert(atlas.includes("className='ev-map-filters'"));assert(html.includes('V16.2 — Explorer only'));console.log('V16.2: scoped original map and contextual Explorer filters checked');

assert(!app.includes("const frame=node('iframe')"));assert(app.includes("import('./explorer-map.js?v=17.1')"));assert(app.includes("disposeExplorerMap();networkGeneration++"));assert(app.includes('openExplorerPlace(p,current)'));assert(html.includes('V16.3 — OpenLayers embedded directly'));assert(fs.readFileSync('private-carnet/sw.js','utf8').includes("'vendor/openlayers/ol.js'"));console.log('V16.3: direct map, lifecycle, local assets, original atlas and existing features retained');

assert(app.includes("Voir la fiche détaillée →"));assert(app.includes("lookupExplorerPhotos"));assert(app.includes("Sources et vérifications"));assert(app.includes("const plan=atlasSchedule(p)"));assert(html.includes('V16.5 — two-level place sheet'));console.log('V16.5 place preview, full detail, photo search and planning checks');

const design=fs.readFileSync('private-carnet/design-v1.css','utf8');
assert(html.includes('href="./design-v1.css?v=17.1"'));assert(fs.readFileSync('private-carnet/sw.js','utf8').includes("'design-v1.css?v='+VERSION"));
assert(design.includes('--ev-petrol:#073D48'));assert(design.includes('--ev-canvas:#10272F'));assert(design.includes('prefers-reduced-motion:reduce'));assert(design.includes(':focus-visible'));
console.log('V16.6: design tokens, offline stylesheet and accessible focus references checked');

const hs=app.indexOf('function homeTripContext('),he=app.indexOf('function renderHomeDay(',hs);assert(hs>=0&&he>hs);
const hc={validISODate:d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d),curatedRegions:{khao:'Khao Yai',mae:'Mae Kampong'},eventOnDay:(x,d)=>x.day===d?x.slice:null};
vm.createContext(hc);vm.runInContext(app.slice(hs,he),hc);
const ds=['2027-01-16','2027-01-17','2027-01-18'],theme=d=>d===ds[0]?'airport':d===ds[1]?'khao':'mae';
assert.equal(hc.homeTripContext(ds[0],ds[2],'2026-12-05',ds,theme).phase,'prepare');
assert.equal(hc.homeTripContext(ds[0],ds[2],ds[0],ds,theme).recommendationDay,ds[1]);
assert.equal(hc.homeTripContext(ds[0],ds[2],ds[2],ds,theme).theme,'mae');
assert.equal(hc.homeTripContext(ds[0],ds[2],'2027-01-19',ds,theme).phase,'complete');
assert.equal(hc.homeTripContext(null,null,'2026-12-05',[],theme).phase,'empty');
const events=[{title:'later',section:'activites',day:ds[1],slice:{from:900}},{title:'earlier',section:'transports',day:ds[1],slice:{from:600}},{title:'done',section:'activites',status:'Terminé',day:ds[1],slice:{from:500}}];
assert.deepEqual(Array.from(hc.homeDayRows(events,ds[1]),r=>r.x.title),['earlier','later']);
assert.deepEqual(Array.from(hc.homePendingRows([{title:'B',section:'checklist',status:'À organiser'},{title:'A',section:'transports',status:'En attente',day:ds[1]},{title:'C',section:'budget',status:'En attente'}]),x=>x.title),['A','B']);
assert(!home.includes('renderTravelAction('));assert(home.includes('renderHomePending(home)'));assert(home.includes('home:true'));assert(app.includes("if(!home)body.append(node('small',price"));
assert(design.includes('.ev167-home'));console.log('V16.7: trip phases, contextual dates, sorted events, pending tasks, price visibility and home references checked');

const sw168=fs.readFileSync('private-carnet/sw.js','utf8');
assert(sw168.includes("VERSION='17.1'"));assert(sw168.includes("'design-v1.css?v='+VERSION"));assert(sw168.includes("['app.js','offline.js','explorer-map.js','design-v1.css']"));
assert(design.includes('--ev-canvas:#FBF4E9'));assert(design.includes('--ev-canvas:#17262F'));assert(design.includes('background:#F3DBC1!important'));assert(design.includes('linear-gradient(150deg,#FFF1D9,#FBF4E9 48%,#F8E6E3)'));
console.log('V17.1: warm editorial palette, converter and versioned stylesheet references checked');

assert(app.includes('renderHomeShortcuts(home)'));assert(home.indexOf('renderHomeShortcuts(home)')<home.indexOf('renderRecommendationShelf(home,'));assert(app.includes("tools.append(b)")&&app.includes('function openAccount()'));assert(app.includes("out.append(overview);if(theme"));assert(design.includes('evasion-tropical-night.svg'));assert(design.includes('min-height:38px!important'));assert(sw168.includes("'evasion-tropical.svg'"));console.log('V17.1: illustrated warm themes, shortcuts, account and planning hierarchy checks');

const htStart=app.indexOf('function hotelTileDate('),htEnd=app.indexOf('const HOTEL_PUBLIC_PHOTOS=',htStart);assert(htStart>=0&&htEnd>htStart);const ht=app.slice(htStart,htEnd);assert(ht.includes('()=>openHotel(x.id)'));assert(ht.includes('HOTEL_PUBLIC_PHOTOS.find'));assert(ht.includes("caption.textContent='Paysage de la région'"));assert(ht.includes("copy.className='ev1610-hotel-copy'"));assert(ht.includes("img.onerror="));assert(design.includes('.ev1610-hotel-tile'));assert(design.includes('object-fit:cover!important;object-position:center!important'));assert(design.includes('grid-template-columns:repeat(2,minmax(0,1fr))'));const dateContext={hotelDateShort:d=>d||'à préciser'};vm.createContext(dateContext);vm.runInContext(app.slice(htStart,app.indexOf('function hotelTilePhoto(',htStart)),dateContext);assert.equal(dateContext.hotelTileDate('17 janv.','19 janv.'),'17–19 janv.');assert.equal(dateContext.hotelTileDate('31 janv.','1 févr.'),'31 janv. – 1 févr.');console.log('V17.1: hotel tiles, source fallback, click and date formatting checked');

assert(app.includes("function openTrips(shared=false)"));assert(app.includes("from('evasion_trip_entries').select"));assert(app.includes(".eq('trip_id',trip.id)"));assert(app.includes("trip_id:trip.id,section:key"));assert(app.includes("function ensureQuickTheme(){$('evasion-theme-quick')?.remove()}"));assert(design.includes('.device-settings .theme-preference{display:none!important}'));assert(design.includes('.ev170-destination-light'));console.log('V17.1: account navigation, isolated trip references and atmospheric style checks');

assert(app.includes("from('evasion_trip_invites').insert"));assert(app.includes("from('evasion_trip_invites').update({state})"));assert(app.includes("const PRIVATE_TRIP_DOC_BUCKET='evasion-trip-documents'"));assert(app.includes('privateDocPath(trip,f.name)'));assert(app.includes('bucket.upload(path,f,{contentType:f.type,upsert:false,cacheControl:'));assert(app.includes("clearPrivateDocUrls();accountGeneration++"));assert(app.includes("carnet-network',()=>{closeAccount();"));console.log('V17.1: invitations, scoped document paths and session cleanup checked');
