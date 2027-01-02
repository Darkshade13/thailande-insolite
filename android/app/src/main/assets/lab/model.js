(function(root){
"use strict";
const categories=[["hotel","Hébergement"],["transport","Transports"],["activity","Activités"],["other","Autres dépenses"]];
function id(){return globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2)}
function validDate(v){if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+"T00:00:00Z");return !Number.isNaN(d.valueOf())&&d.toISOString().slice(0,10)===v}
function days(a,b){return Math.round((Date.parse(b+"T00:00:00Z")-Date.parse(a+"T00:00:00Z"))/86400000)}
function shift(v,n){const d=new Date(v+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
function validMonth(v){return typeof v==="string"&&/^\d{4}-(0[1-9]|1[0-2])$/.test(v)}
function period(mode,start,end,monthFrom,monthTo,nights){
 if(mode==="month"){if(!validMonth(monthFrom)||!validMonth(monthTo)||monthTo<monthFrom||!Number.isInteger(nights)||nights<1||nights>365)throw Error("Vérifie les mois et la durée.");const last=new Date(monthTo+"-01T00:00:00Z");last.setUTCMonth(last.getUTCMonth()+1,0);const latest=last.toISOString().slice(0,10),earliest=monthFrom+"-01";if(days(earliest,latest)<nights)throw Error("La durée dépasse la période choisie.");return {mode,monthFrom,monthTo,nights,earliestDeparture:earliest,latestDeparture:shift(latest,-nights),earliestReturn:shift(earliest,nights),latestReturn:latest}}
 if(!["exact","flex"].includes(mode)||!validDate(start)||!validDate(end)||end<=start)throw Error("Sélectionne le départ puis le retour.");
 const flex=mode==="flex"?3:0;return {mode,start,end,flexDays:flex,earliestDeparture:shift(start,-flex),latestDeparture:shift(start,flex),earliestReturn:shift(end,-flex),latestReturn:shift(end,flex),nights:days(start,end)}
}
function makeTrip(title,start,end,currency,choice){if(!title.trim()||!/^[A-Z]{3}$/.test(currency))throw Error("Vérifie le titre et la devise.");const p=choice?.mode==="month"?period("month",null,null,choice.monthFrom,choice.monthTo,choice.nights):period(choice?.mode||"exact",start,end);return {id:id(),title:title.trim(),start:p.mode==="month"?null:p.start,end:p.mode==="month"?null:p.end,period:p,currency,destinations:[],expenses:[]}}
function generate(trip){let n=0;for(const d of trip.destinations){for(const [category,title] of categories){const key=d.id+":"+category;if(!trip.expenses.some(x=>x.key===key||x.destination===d.id&&x.category===category)){trip.expenses.push({id:id(),key,destination:d.id,category,title,amount:null,currency:null,paid:null,manual:false});n++}}}return n}
function addDestination(trip,name){if(!name.trim())throw Error("Indique la destination.");trip.destinations.push({id:id(),name:name.trim()});return generate(trip)}
function setExpense(e,amount,currency,paid){const a=amount===""?null:Number(amount),p=paid===""?null:Number(paid);if(a!==null&&(!Number.isFinite(a)||a<0||!/^[A-Z]{3}$/.test(currency))||p!==null&&(!Number.isFinite(p)||p<0||a===null||p>a))throw Error("Vérifie le montant et l'acompte.");Object.assign(e,{amount:a,currency:a===null?null:currency,paid:p,manual:true})}

function events(t){return Array.isArray(t.events)?t.events:[]}
function availableExpense(t,destination,category){return t.expenses.find(e=>e.destination===destination&&e.category===category&&!e.eventId)||null}
function normalizeReservation(t,v){
 const title=String(v.title||"").trim(),destination=v.destination,category=v.category;
 if(!title||title.length>160||!t.destinations.some(d=>d.id===destination)||!categories.some(c=>c[0]===category))throw Error("Vérifie le nom, la destination et le type.");
 const start=v.start||null,end=v.end||null,time=v.time||null;
 if(start&&!validDate(start)||end&&(!validDate(end)||!start||end<start)||time&&(!start||!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(time)))throw Error("Vérifie les dates et l'heure.");
 if(!["planned","confirmed"].includes(v.status))throw Error("Statut incorrect.");
 let url=String(v.url||"").trim();
 if(url){let parsed;try{parsed=new URL(url)}catch{throw Error("Lien invalide.")}if(!["https:","http:"].includes(parsed.protocol)||parsed.username||parsed.password||url.length>2048)throw Error("Utilise un lien web HTTP ou HTTPS sans identifiants.")}
 return {title,destination,category,start,end,time,status:v.status,url,notes:String(v.notes||"").trim().slice(0,2000)};
}
function addReservation(t,v){
 const normalized=normalizeReservation(t,v),eventId=id(),candidate=availableExpense(t,v.destination,v.category);
 // An occupied manual line is never silently reassigned; caller must choose.
 let e=null;
 if(candidate&&(v.linkExisting===true||(!candidate.manual&&candidate.amount===null&&candidate.paid===null&&v.linkExisting!==false)))e=candidate;
 else if(candidate&&(candidate.manual||candidate.amount!==null||candidate.paid!==null)&&v.linkExisting!==false)throw Error("Choisis si la dépense existante correspond à cette réservation.");
 if(!e){e={id:id(),key:"reservation:"+eventId,destination:v.destination,category:v.category,title:normalized.title,amount:null,currency:null,paid:null,manual:false};t.expenses.push(e)}
 e.eventId=eventId;e.title=normalized.title;
 const event={id:eventId,...normalized,expenseId:e.id};
 if(!Array.isArray(t.events))t.events=[];
 t.events.push(event);return event;
}
function editReservation(t,eventId,v){
 const event=events(t).find(x=>x.id===eventId);if(!event)throw Error("Réservation introuvable.");
 const e=t.expenses.find(x=>x.id===event.expenseId&&x.eventId===eventId);if(!e)throw Error("Dépense associée introuvable.");
 const normalized=normalizeReservation(t,{...v,destination:event.destination,category:event.category});
 Object.assign(event,normalized);e.title=event.title;return event;
}
function eventsOn(t,day){if(!validDate(day))return [];return events(t).filter(e=>e.start&&e.start<=day&&(e.end||e.start)>=day).sort((a,b)=>(a.start===day?a.time||"99:99":"00:00").localeCompare(b.start===day?b.time||"99:99":"00:00")||a.title.localeCompare(b.title))}
function unscheduled(t){return events(t).filter(e=>!e.start)}

function tripDateBounds(t,profile=null){
 const p=t.period||{},mode=t.date_mode||p.mode||"exact",start=t.start_date||t.start||null,end=t.end_date||t.end||null;
 let min=start,max=end;
 if(mode==="flex"){min=t.window_start||p.earliestDeparture||(validDate(start)?shift(start,-3):null);max=t.window_end||p.latestReturn||(validDate(end)?shift(end,3):null)}
 if(mode==="month"){min=t.window_start||p.earliestDeparture||null;max=t.window_end||p.latestReturn||null}
 if(!validDate(min)||!validDate(max)||min>max)return null;
 const bounds={min,max,preferredStart:validDate(start)?start:min,preferredEnd:validDate(end)?end:max,mode};
 const calendar=profile?.itinerary_draft?.flight_gateway?.calendar;
 const local=calendar&&!calendar.estimated?flightCalendarDayRange(bounds,calendar):null;
 // Crossing the date line can put a confirmed local date outside the dates at home.
 if(local&&local.start<min)bounds.min=bounds.preferredStart=local.start;
 if(local&&local.end>max)bounds.max=bounds.preferredEnd=local.end;
 return bounds;
}
function reservationDateStatus(t,start,end,profile=null){
 const b=tripDateBounds(t,profile);if(!b||!validDate(start)||end&&!validDate(end))return "unknown";
 const finish=end||start;if(start<b.min||finish>b.max)return "outside";
 if(start<b.preferredStart||finish>b.preferredEnd)return "flexible";
 return "inside";
}
function searchText(s){return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim()}
function filterReservations(t,events,destinations,filters={},profile=null){
 const names=new Map(destinations.map(d=>[d.id,d.name]));
 const tokens=searchText(filters.query).split(/\s+/).filter(Boolean);
 return events.filter(e=>{
  const id=e.destination_id,kind=e.kind,day=e.day,end=e.end_day;
  if(filters.destination&&id!==filters.destination||filters.category&&kind!==filters.category)return false;
  const s=filters.status;if(s==="confirmed"&&e.confidence!=="confirmed"||s==="pending"&&e.confidence==="confirmed"||s==="undated"&&day||s==="outside"&&reservationDateStatus(t,day,end,profile)!=="outside")return false;
  const hay=searchText([e.title,names.get(id),categories.find(c=>c[0]===kind)?.[1],e.notes,day,end].filter(Boolean).join(" "));
  return tokens.every(token=>hay.includes(token));
 }).sort((a,b)=>(a.day||"9999-12-31").localeCompare(b.day||"9999-12-31")||(a.local_time||"99:99").localeCompare(b.local_time||"99:99")||transportOrder(a)-transportOrder(b)||a.title.localeCompare(b.title,"fr")||String(a.id).localeCompare(String(b.id)));
}
function expenseCandidates(expenses,event,query=""){
 const terms=searchText(query).split(/\s+/).filter(Boolean);
 const same=x=>x.destination_id===event.destination_id&&x.category===event.kind;
 return expenses.filter(x=>x.event_id===null&&x.source_id===null&&(same(x)||x.generation_key===null)&&terms.every(q=>searchText([x.title,x.amount,x.currency,x.destination_name,x.category_name].join(" ")).includes(q))).sort((a,b)=>Number(same(b))-Number(same(a))||Number(b.amount!==null)-Number(a.amount!==null)||a.title.localeCompare(b.title,"fr"));
}
// Adapted from V19.19 paymentState / totalsFor: a missing payment is not zero.
function expensePaymentState(e){if(e.amount===null||e.amount===undefined)return "missing";if(e.paid_amount===null||e.paid_amount===undefined)return "unknown";if(Number(e.paid_amount)===Number(e.amount))return "paid";return Number(e.paid_amount)===0?"due":"partial"}
function expenseTotals(rows){const totals=new Map();let missing=0;for(const e of rows){if(e.amount===null||e.amount===undefined){missing++;continue}const c=e.currency;if(!totals.has(c))totals.set(c,{currency:c,total:0,paid:0,due:0,unknown:0});const x=totals.get(c),a=Math.round(Number(e.amount)*100);x.total+=a;if(expensePaymentState(e)==="unknown")x.unknown+=a;else{const p=Math.round(Number(e.paid_amount)*100);x.paid+=p;x.due+=a-p}}return {totals:[...totals.values()].sort((a,b)=>a.currency.localeCompare(b.currency)),missing}}
function filterExpenses(rows,dests,f={}){const names=new Map(dests.map(d=>[d.id,d.name]));const terms=searchText(f.query).split(/\s+/).filter(Boolean);return rows.filter(e=>(!f.destination||(f.destination==="general"?e.destination_id===null:e.destination_id===f.destination))&&(!f.category||e.category===f.category)&&(!f.currency||e.currency===f.currency)&&(!f.payment||expensePaymentState(e)===f.payment)&&(!f.link||(f.link==="linked"?Boolean(e.event_id):!e.event_id))&&terms.every(q=>searchText([e.title,e.amount,e.currency,names.get(e.destination_id)||"Dépenses générales",categories.find(c=>c[0]===e.category)?.[1]].join(" ")).includes(q))).sort((a,b)=>a.title.localeCompare(b.title,"fr")||String(a.id).localeCompare(String(b.id)))}
const interestLabels={nature:"Nature",beach:"Plages",culture:"Culture et patrimoine",food:"Gastronomie",adventure:"Aventure",wellness:"Bien-être",shopping:"Shopping",nightlife:"Vie nocturne",events:"Événements",romance:"Romantique",family:"Famille",wildlife:"Animaux"};
const paceLabels={any:"Sans préférence",relaxed:"Détendu",balanced:"Équilibré",intense:"Soutenu"},comfortLabels={any:"Sans préférence",budget:"Économique",standard:"Standard",premium:"Premium",luxury:"Luxe"},priorityLabels={balanced:"Équilibre",price:"Prix",experiences:"Expériences",comfort:"Confort"};
function tripPreferences(p){const adults=Number(p.adults),children=Number(p.children),budget=p.budget===""||p.budget===null?null:Number(p.budget),budget_currency=String(p.budget_currency||"").trim().toUpperCase(),origin=String(p.origin||"").trim(),notes=String(p.notes||"").trim();
 if(!Number.isInteger(adults)||adults<1||adults>20||!Number.isInteger(children)||children<0||children>20||budget!==null&&(!Number.isFinite(budget)||budget<0||budget>1e9||Math.abs(budget*100-Math.round(budget*100))>0.0001)||!/^[A-Z]{3}$/.test(budget_currency)||origin.length>160||notes.length>2000||!Object.hasOwn(paceLabels,p.pace)||!Object.hasOwn(comfortLabels,p.comfort)||!Object.hasOwn(priorityLabels,p.priority)||!Array.isArray(p.interests)||p.interests.some(x=>!Object.hasOwn(interestLabels,x)))throw Error("Vérifie les voyageurs, le budget et les préférences.");
 return {adults,children,budget,budget_currency,origin,pace:p.pace,comfort:p.comfort,interests:[...new Set(p.interests)],priority:p.priority,notes};}
// A market comparison is valid only for a matching, sufficiently supported search.
function budgetContext(trip,p){const period=trip.period||{};return {destination:searchText(trip.destination),origin:searchText(p.origin),dateMode:period.mode,start:period.start||null,end:period.end||null,monthFrom:period.monthFrom||null,monthTo:period.monthTo||null,nights:period.nights,adults:p.adults,children:p.children,currency:p.budget_currency}}
function budgetDiagnostic(trip,p,market=null,now=Date.now()){
 const context=budgetContext(trip,p),travelers=p.adults+p.children,nights=context.nights;
 const base={context,travelers,nights,perTraveler:p.budget===null?null:p.budget/travelers,perTravelerNight:p.budget===null||!nights?null:p.budget/travelers/nights};
 if(p.budget===null)return {...base,status:"no-budget"};
 if(p.comfort==="any")return {...base,status:"no-comfort"};
 if(!market||!market.context||Object.keys(context).some(k=>market.context[k]!==context[k])||!Number.isFinite(market.observedAt)||market.observedAt>now||now-market.observedAt>72*3600000||!Array.isArray(market.tiers))return {...base,status:"unverified"};
 const levels=["budget","standard","premium","luxury"];
 const usable=market.tiers.filter(t=>levels.includes(t.level)&&Number.isInteger(t.sampleCount)&&t.sampleCount>=3&&Number.isFinite(t.low)&&Number.isFinite(t.median)&&Number.isFinite(t.high)&&t.low>=0&&t.low<=t.median&&t.median<=t.high&&t.complete===true&&Array.isArray(t.sources)&&new Set(t.sources.filter(s=>typeof s==="string"&&/^https:\/\//.test(s))).size>=2);
 const target=usable.find(t=>t.level===p.comfort);
 if(!target)return {...base,status:"unverified"};
 if(p.budget>=target.low)return {...base,status:p.budget>=target.median?"within":"tight",target};
 const lower=usable.filter(t=>levels.indexOf(t.level)<levels.indexOf(p.comfort)&&p.budget>=t.low).sort((a,b)=>levels.indexOf(b.level)-levels.indexOf(a.level))[0]||null;
 return {...base,status:"below",target,alternative:lower?.level||null,additional:Math.max(0,target.median-p.budget)};
}
// Starter catalog: inspiration and city metadata only, never availability or prices.
const destinationCatalog=[["Tokyo","Japon","Asia/Tokyo","JPY","culture food shopping nightlife events","japan"],["Kyoto","Japon","Asia/Tokyo","JPY","culture nature food romance","japan"],["Osaka","Japon","Asia/Tokyo","JPY","food nightlife shopping culture events","japan"],["Bangkok","Thaïlande","Asia/Bangkok","THB","culture food shopping nightlife wellness","thailand"],["Chiang Mai","Thaïlande","Asia/Bangkok","THB","nature culture food wellness adventure","thailand"],["Krabi","Thaïlande","Asia/Bangkok","THB","beach nature adventure romance wellness","thailand"],["Lisbonne","Portugal","Europe/Lisbon","EUR","culture food beach romance nightlife","lisbon"],["Porto","Portugal","Europe/Lisbon","EUR","culture food romance",""],["Rome","Italie","Europe/Rome","EUR","culture food romance shopping","roma italy"],["Florence","Italie","Europe/Rome","EUR","culture food romance","firenze italy"],["Barcelone","Espagne","Europe/Madrid","EUR","beach culture food shopping nightlife events","barcelona spain"],["Séville","Espagne","Europe/Madrid","EUR","culture food romance events","seville sevilla spain"],["Athènes","Grèce","Europe/Athens","EUR","culture food romance","athens greece"],["Héraklion","Grèce","Europe/Athens","EUR","beach nature culture food","crete heraklion greece"],["Marrakech","Maroc","Africa/Casablanca","MAD","culture food wellness shopping romance","morocco"],["Istanbul","Turquie","Europe/Istanbul","TRY","culture food shopping wellness","turkey"],["Reykjavik","Islande","Atlantic/Reykjavik","ISK","nature adventure wildlife wellness","iceland"],["New York","États-Unis","America/New_York","USD","culture food shopping nightlife events","usa etats unis"],["Los Angeles","États-Unis","America/Los_Angeles","USD","beach shopping events culture","usa etats unis"],["Montréal","Canada","America/Toronto","CAD","culture food events nightlife","montreal"],["Vancouver","Canada","America/Vancouver","CAD","nature adventure food wildlife",""],["Singapour","Singapour","Asia/Singapore","SGD","food culture shopping family","singapore"],["Hanoï","Vietnam","Asia/Ho_Chi_Minh","VND","culture food adventure","hanoi"],["Da Nang","Vietnam","Asia/Ho_Chi_Minh","VND","beach nature food wellness","danang"],["Ubud","Indonésie","Asia/Makassar","IDR","nature culture wellness romance","bali indonesia"],["Denpasar","Indonésie","Asia/Makassar","IDR","beach culture food wellness","bali indonesia"],["Cape Town","Afrique du Sud","Africa/Johannesburg","ZAR","nature beach wildlife adventure food","le cap south africa"],["Sydney","Australie","Australia/Sydney","AUD","beach nature culture food wildlife","australia"],["Dubaï","Émirats arabes unis","Asia/Dubai","AED","shopping beach family wellness","dubai emirats uae"],["Mexico","Mexique","America/Mexico_City","MXN","culture food events","mexico city"],["Cancún","Mexique","America/Cancun","MXN","beach nature romance adventure","cancun mexico"],["Paris","France","Europe/Paris","EUR","culture food shopping romance events",""],["Alicante","Espagne","Europe/Madrid","EUR","beach food culture romance","alacant"],["Valence","Espagne","Europe/Madrid","EUR","beach culture food","valencia"],["Le Caire","Égypte","Africa/Cairo","EGP","culture food adventure","cairo egypte egypt"],["Louxor","Égypte","Africa/Cairo","EGP","culture adventure romance","luxor egypt"],["Assouan","Égypte","Africa/Cairo","EGP","culture nature romance","aswan egypt"],["Hurghada","Égypte","Africa/Cairo","EGP","beach wellness adventure","egypt"],["Essaouira","Maroc","Africa/Casablanca","MAD","beach culture food","essaouira morocco"],["Agadir","Maroc","Africa/Casablanca","MAD","beach wellness food","morocco"],["Fès","Maroc","Africa/Casablanca","MAD","culture food shopping","fes morocco"],["Casablanca","Maroc","Africa/Casablanca","MAD","culture food shopping","morocco"],["Toulouse","France","Europe/Paris","EUR","culture food",""],["Nice","France","Europe/Paris","EUR","beach culture food romance",""],["Bordeaux","France","Europe/Paris","EUR","culture food romance",""],["Carcassonne","France","Europe/Paris","EUR","culture romance",""],["Biarritz","France","Europe/Paris","EUR","beach romance wellness",""],["San Sebastián","Espagne","Europe/Madrid","EUR","beach food romance","san sebastian donostia"],["Las Vegas","États-Unis","America/Los_Angeles","USD","nightlife events food shopping","nevada las vegas"],["Helsinki","Finlande","Europe/Helsinki","EUR","culture food design shopping","helsinki"],["Turku","Finlande","Europe/Helsinki","EUR","culture food romance","turku"],["Rovaniemi","Finlande","Europe/Helsinki","EUR","nature adventure","rovaniemi lapland"]].map(([name,country,timezone,currency,tags,aliases])=>({name,country,timezone,currency,tags:tags.split(" "),aliases}));
const cityCenters={"Tokyo":[35.6762,139.6503,"JP"],"Kyoto":[35.0116,135.7681,"JP"],"Osaka":[34.6937,135.5023,"JP"],"Bangkok":[13.7563,100.5018,"TH"],"Chiang Mai":[18.7883,98.9853,"TH"],"Krabi":[8.0863,98.9063,"TH"],"Lisbonne":[38.7223,-9.1393,"PT"],"Porto":[41.1579,-8.6291,"PT"],"Rome":[41.9028,12.4964,"IT"],"Florence":[43.7696,11.2558,"IT"],"Barcelone":[41.3874,2.1686,"ES"],"Séville":[37.3891,-5.9845,"ES"],"Athènes":[37.9838,23.7275,"GR"],"Héraklion":[35.3387,25.1442,"GR"],"Marrakech":[31.6295,-7.9811,"MA"],"Istanbul":[41.0082,28.9784,"TR"],"Reykjavik":[64.1466,-21.9426,"IS"],"New York":[40.7128,-74.006,"US"],"Los Angeles":[34.0522,-118.2437,"US"],"Montréal":[45.5019,-73.5674,"CA"],"Vancouver":[49.2827,-123.1207,"CA"],"Singapour":[1.3521,103.8198,"SG"],"Hanoï":[21.0285,105.8542,"VN"],"Da Nang":[16.0544,108.2022,"VN"],"Ubud":[-8.5069,115.2625,"ID"],"Denpasar":[-8.65,115.2167,"ID"],"Cape Town":[-33.9249,18.4241,"ZA"],"Sydney":[-33.8688,151.2093,"AU"],"Dubaï":[25.2048,55.2708,"AE"],"Mexico":[19.4326,-99.1332,"MX"],"Cancún":[21.1619,-86.8515,"MX"],"Paris":[48.8566,2.3522,"FR"],"Alicante":[38.3452,-0.481,"ES"],"Valence":[39.4699,-0.3763,"ES"],"Le Caire":[30.0444,31.2357,"EG"],"Louxor":[25.6872,32.6396,"EG"],"Assouan":[24.0889,32.8998,"EG"],"Hurghada":[27.2579,33.8116,"EG"],"Essaouira":[31.5085,-9.7595,"MA"],"Agadir":[30.4278,-9.5981,"MA"],"Fès":[34.0181,-5.0078,"MA"],"Casablanca":[33.5731,-7.5898,"MA"],"Toulouse":[43.6047,1.4442,"FR"],"Nice":[43.7102,7.262,"FR"],"Bordeaux":[44.8378,-0.5792,"FR"],"Carcassonne":[43.213,2.351,"FR"],"Biarritz":[43.4832,-1.5586,"FR"],"San Sebastián":[43.3183,-1.9812,"ES"],"Las Vegas":[36.1699,-115.1398,"US"],"Helsinki":[60.1699,24.9384,"FI"],"Turku":[60.4518,22.2666,"FI"],"Rovaniemi":[66.5039,25.7294,"FI"]};
for(const d of destinationCatalog){const p=cityCenters[d.name];if(p)Object.assign(d,{latitude:p[0],longitude:p[1],countryCode:p[2],type:"city",geoSource:"Catalogue géographique Évasion · centre-ville indicatif"})}
const countryAliases={finland:"FI",suomi:"FI",egypt:"EG",egypte:"EG",morocco:"MA",maroc:"MA",thailand:"TH",thailande:"TH",spain:"ES",espagne:"ES",france:"FR",japan:"JP",japon:"JP",portugal:"PT",italy:"IT",italie:"IT",greece:"GR",grece:"GR",usa:"US","etats unis":"US","etats-unis":"US","united states":"US",uk:"GB","royaume uni":"GB","royaume-uni":"GB"};
const countriesByName=(()=>{
 const names=new Map();
 if(typeof Intl.DisplayNames!=="function")return names;
 const labels=[new Intl.DisplayNames(["fr"],{type:"region"}),new Intl.DisplayNames(["en"],{type:"region"})];
 for(let a=65;a<=90;a++)for(let b=65;b<=90;b++){
  const code=String.fromCharCode(a,b),name=labels[0].of(code);
  if(!name||name===code)continue;
  for(const label of labels){const value=label.of(code);if(value&&value!==code)names.set(searchText(value),{name,country:name,countryCode:code,type:"country",tags:[],matched:[],catalog:false})}
 }
 return names;
})();
function countryChoice(query){
 const q=searchText(query),code=Object.hasOwn(countryAliases,q)?countryAliases[q]:null,city=destinationCatalog.find(x=>searchText(x.country)===q||code&&x.countryCode===code);
 if(city)return {name:city.country,country:city.country,countryCode:city.countryCode,type:"country",tags:[],matched:[],catalog:true};
 return countriesByName.get(q)||null;
}
function locationChoices(query){const q=searchText(query);if(!q)return [];const countries=[...new Map(destinationCatalog.filter(x=>x.countryCode).map(x=>[x.countryCode,{name:x.country,country:x.country,countryCode:x.countryCode,type:"country",tags:[],matched:[],catalog:true}])).values()].filter(x=>searchText(x.name).startsWith(q));const exact=countryChoice(query);return [...(exact?[exact]:countries),...destinationMatches(query)].filter((x,i,rows)=>rows.findIndex(y=>y.type===x.type&&y.name===x.name&&y.countryCode===x.countryCode)===i).slice(0,8)}
function locationCandidates(query,remote=[]){const country=countryChoice(query);if(country)return locationChoices(query).filter(x=>x.countryCode===country.countryCode);const local=locationChoices(query);return [...local,...remote.map(x=>({...x,type:"city"}))].filter((x,i,rows)=>rows.findIndex(y=>searchText(y.name)===searchText(x.name)&&y.countryCode===x.countryCode&&y.type===x.type)===i).slice(0,10)}
function cityBase(name){return String(name||"").replace(/\s*·\s*étape\s+\d+\s*$/i,"").trim()}
function sameCityStage(stops,place){if(!Array.isArray(stops)||!place||!place.name)return null;const base=cityBase(place.name),count=stops.filter(x=>cityIdentity(x.name)===cityIdentity(base)).length;let number=count+1;let name=count?base+" · étape "+number:base;while(stops.some(x=>searchText(x.name)===searchText(name)))name=base+" · étape "+(++number);return {...place,name}}
function cityIdentity(name){const key=searchText(cityBase(name)).replace(/[,;].*$/,"").trim();const aliases={"abu dhabi":"abou dabi","abou dhabi":"abou dabi",alacant:"alicante",cairo:"le caire",luxor:"louxor",aswan:"assouan",barcelona:"barcelone",lisbon:"lisbonne",marrakesh:"marrakech",valencia:"valence"};return Object.hasOwn(aliases,key)?aliases[key]:key}
function exactCity(stage,candidates=[]){if(!stage?.name||countryChoice(stage.name))return null;const code=stage.countryCode||stage.country_code||null,known=destinationCatalog.filter(x=>cityIdentity(x.name)===cityIdentity(stage.name)&&(!code||x.countryCode===code)&&(!stage.timezone||x.timezone===stage.timezone)&&(!stage.currency||x.currency===stage.currency));const rows=candidates.filter(x=>x&&geoPoint(x)&&cityIdentity(x.name)===cityIdentity(stage.name)&&(!code||x.countryCode===code)&&(!stage.timezone||x.timezone===stage.timezone)&&(!stage.currency||!x.currency||x.currency===stage.currency));if(rows.length===1)return rows[0];if(known.length===1&&(!rows.length||rows.every(x=>x.countryCode===known[0].countryCode&&geoDistance(x,known[0])<35)))return {...known[0]};return null}
function recommendedCities(country,p){const rows=destinationCatalog.filter(x=>x.countryCode===country?.countryCode);return rows.map(x=>({...x,catalog:true,matched:x.tags.filter(t=>(p?.interests||[]).includes(t)),score:x.tags.filter(t=>(p?.interests||[]).includes(t)).length})).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name,"fr"))}
function destinationMatches(query){const q=searchText(query).replace(/[,;]+/g," ").replace(/\s+/g," ");if(!q)return [];return destinationCatalog.filter(d=>{const hay=searchText([d.name,d.country,d.aliases].join(" "));return q.split(" ").every(x=>hay.includes(x))}).sort((a,b)=>Number(searchText(b.name)===q)-Number(searchText(a.name)===q)||a.name.localeCompare(b.name,"fr"))}
// Conservative travel-time screening, not live routing or a claim that direct flights exist.
function originLocation(p){if(geoPoint(p?.origin_location)&&cityIdentity(p.origin_location.name)===cityIdentity(p.origin))return p.origin_location;return exactCity({name:p?.origin||""})}
function travelFit(origin,destination,nights){const km=geoDistance(origin,destination);if(km===null||!Number.isInteger(nights)||nights<1)return {status:"unknown",minutes:null};const same=km<25;const oneWay=same?30:km<=300?Math.ceil(30+km/65*60):km<=650?Math.ceil(45+km/105*60):Math.ceil(210+km/650*60+(km>3500?120:0));const maxOneWay=nights<=2?300:nights===3?420:nights<=5?570:nights<=7?930:nights<=10?1320:nights<=13?1440:nights<=20?1680:1920;return {status:oneWay>maxOneWay?"too-far":"fits",minutes:oneWay,roundTripMinutes:oneWay*2,km:Math.round(km),band:km<350?"near":km<=1800?"regional":km<=4500?"medium":"long",assumption:true}}
function rankReachable(rows,p,nights,{exclude=true}={}){if(!Array.isArray(rows))return [];const origin=originLocation(p);if(!origin||!Number.isInteger(nights))return rows;return rows.map(d=>({...d,travelFit:travelFit(origin,d,nights)})).filter(d=>!exclude||d.travelFit.status==="fits").sort((a,b)=>(a.travelFit.status==="fits"?0:1)-(b.travelFit.status==="fits"?0:1)||((b.score||0)-(a.score||0))||(a.travelFit.minutes??Infinity)-(b.travelFit.minutes??Infinity)||a.name.localeCompare(b.name,"fr"))}
// Inspiration only. Diversify relative to the actual departure; no claim about flight availability.
function rankOpenDestinations(rows,p,nights){
 const ranked=rankReachable(rows,p,nights).filter(d=>!d.travelFit||d.travelFit.km>=25);
 if(!originLocation(p)||!Number.isInteger(nights))return ranked;
 const candidates=ranked.map(d=>{const e=planningBudget({period:{nights},destination:d.name,knownLocation:d},p);return {...d,budgetFit:e?.fit||"unknown",budgetRange:e?{low:e.low,high:e.high,currency:e.currency}:null}});
 const bands=nights<=2?["near","regional"]:nights<=5?["regional","medium","near"]:nights<=7?["medium","regional","long","near"]:["long","medium","regional","near"];
 const out=[],remaining=candidates.slice(),countries=new Map();
 // Prefer affordable candidates, then unknown/indicatively too expensive options, clearly labelled.
 const cost=d=>d.budgetFit==="below"?2:d.budgetFit==="tight"?1:0;
 const choose=(pool)=>pool.sort((a,b)=>cost(a)-cost(b)||(b.score||0)-(a.score||0)||(countries.get(a.countryCode)||0)-(countries.get(b.countryCode)||0)||a.travelFit.minutes-b.travelFit.minutes||a.name.localeCompare(b.name,"fr"))[0];
 while(remaining.length){
  let advanced=false;
  for(const band of bands){
   const bestCost=Math.min(...remaining.map(cost));
   let pool=remaining.filter(d=>d.travelFit.band===band&&cost(d)===bestCost);
   if(!pool.length)continue;
   const d=choose(pool);out.push(d);remaining.splice(remaining.indexOf(d),1);countries.set(d.countryCode,(countries.get(d.countryCode)||0)+1);advanced=true;
  }
  if(!advanced){const d=choose(remaining.slice());out.push(d);remaining.splice(remaining.indexOf(d),1);countries.set(d.countryCode,(countries.get(d.countryCode)||0)+1)}
 }return out;
}
function destinationIdeas(mode,requested,preferences,limit=8,offset=0){
 const queries=Array.isArray(requested)?requested.map(x=>String(x).trim()).filter(Boolean):[];
 if(!["known","compare","open"].includes(mode)||queries.length>8||queries.some(q=>q.length>160))throw Error("Vérifie les destinations proposées.");
 const interests=Array.isArray(preferences.interests)?preferences.interests:[];
 const score=d=>d.tags.filter(t=>interests.includes(t)).length;
 const candidates=new Map();
 function add(d){const k=searchText(d.name+" "+d.country);if(!candidates.has(k))candidates.set(k,{...d,matched:d.tags.filter(t=>interests.includes(t)),score:score(d),catalog:true})}
 if(mode==="open"){for(const d of destinationCatalog)add(d);const ranked=[...candidates.values()].sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name,"fr"));return rankOpenDestinations(ranked,preferences,preferences.trip_nights).slice(offset,offset+limit)}
 for(const q of queries){const country=countryChoice(q);if(country){recommendedCities(country,preferences).forEach(add);continue}const matches=destinationMatches(q),exact=matches.filter(d=>cityIdentity(d.name)===cityIdentity(q));if(exact.length)exact.forEach(add);else if(matches.length)matches.forEach(add);else candidates.set("custom:"+searchText(q),{name:q,country:"",timezone:"",currency:"",tags:[],matched:[],score:0,catalog:false})}
 return [...candidates.values()].sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name,"fr"));
}
// Country inspiration for a multi-city stay: group the ranked destinations, not arbitrary country labels.
function stayCountryIdeas(mode,requested,p){
 const rows=destinationIdeas(mode,requested,p,Infinity);
 const groups=new Map();
 for(const city of rows){
  if(!city.countryCode||!city.country||!geoPoint(city))continue;
  if(!groups.has(city.countryCode))groups.set(city.countryCode,{name:city.country,country:city.country,countryCode:city.countryCode,type:"country",cities:[],matched:[]});
  const group=groups.get(city.countryCode);
  if(!group.cities.some(x=>cityIdentity(x.name)===cityIdentity(city.name)))group.cities.push(city);
  group.matched=[...new Set([...group.matched,...(city.matched||[])])];
 }
 // A country with only one catalog city can still have other cities through geographic search.
 return [...groups.values()].map(group=>({...group,examples:group.cities.slice(0,3).map(x=>x.name)}));
}
function normalizeLocationResults(payload){
 if(!payload||payload.source!=="GeoNames via Open-Meteo"||!Array.isArray(payload.results)||typeof payload.observedAt!=="string"||!Number.isFinite(Date.parse(payload.observedAt)))return [];
 return payload.results.slice(0,10).filter(x=>x&&typeof x.id==="string"&&x.id.length<=40&&typeof x.name==="string"&&x.name.trim()&&x.name.length<=160&&typeof x.country==="string"&&typeof x.region==="string"&&typeof x.timezone==="string"&&Number.isFinite(x.latitude)&&Math.abs(x.latitude)<=90&&Number.isFinite(x.longitude)&&Math.abs(x.longitude)<=180).map(x=>{
 let timezone=x.timezone;try{new Intl.DateTimeFormat("fr",{timeZone:timezone}).format()}catch{timezone=""}
 return {id:x.id,name:x.name,country:x.country,countryCode:/^[A-Z]{2}$/.test(x.countryCode||"")?x.countryCode:"",region:x.region,timezone,currency:/^[A-Z]{3}$/.test(x.currency||"")?x.currency:"",latitude:x.latitude,longitude:x.longitude,source:payload.source,observedAt:payload.observedAt,catalog:false,matched:[],score:0};
 });
}
// Date candidates are proposals for search only; no trip dates are changed.
function dateSearchCandidates(p,limit=7){
 if(!p||!["exact","flex","month"].includes(p.mode)||!Number.isInteger(p.nights)||p.nights<1||!Number.isInteger(limit)||limit<1||limit>31)throw Error("Période invalide.");
 const first=p.mode==="exact"?p.start:p.earliestDeparture,last=p.mode==="exact"?p.start:p.latestDeparture;
 if(!validDate(first)||!validDate(last)||first>last)throw Error("Période invalide.");
 const count=days(first,last)+1;let offsets;
 if(count<=limit)offsets=Array.from({length:count},(_,i)=>i);
 else if(limit===1)offsets=[p.mode==="flex"?days(first,p.start):Math.floor((count-1)/2)];
 else offsets=Array.from({length:limit},(_,i)=>Math.round(i*(count-1)/(limit-1)));
 if(p.mode==="flex"){const preferred=days(first,p.start);if(!offsets.includes(preferred)){let near=0;for(let i=1;i<offsets.length;i++)if(Math.abs(offsets[i]-preferred)<Math.abs(offsets[near]-preferred))near=i;offsets[near]=preferred}}
 const candidates=[...new Set(offsets)].map(i=>{const start=shift(first,i);return {start,end:shift(start,p.nights),preferred:start===p.start}});
 candidates.sort((a,b)=>Number(b.preferred)-Number(a.preferred)||a.start.localeCompare(b.start));return {count,candidates};
}
function seasonalMonths(p){
 const first=p.mode==="exact"?p.start:p.earliestDeparture,last=p.mode==="exact"?p.end:p.latestReturn;
 if(!validDate(first)||!validDate(last)||first>last)return [];
 const a=new Date(first.slice(0,7)+"-01T00:00:00Z"),z=last.slice(0,7),out=[];
 for(let i=0;i<12;i++){const month=a.getUTCMonth()+1;out.push(month);if(a.toISOString().slice(0,7)===z)break;a.setUTCMonth(a.getUTCMonth()+1)}return out;
}
function normalizeSeasonalContext(data,location){
 if(!data||data.source!=="Open-Meteo / ERA5"||data.from!=="2020-01-01"||data.to!=="2024-12-31"||data.latitude!==location.latitude||data.longitude!==location.longitude||!Array.isArray(data.months)||data.months.length!==12)return null;
 const months=data.months.slice().sort((a,b)=>a.month-b.month);
 const expected=[155,142,155,150,155,150,155,155,150,155,150,155];
 if(months.some((x,i)=>x.month!==i+1||x.sampleDays!==expected[i]||![x.meanHighC,x.meanLowC,x.wetDayPct,x.meanMonthlyPrecipMm].every(Number.isFinite)||x.meanHighC<x.meanLowC||x.wetDayPct<0||x.wetDayPct>100||x.meanMonthlyPrecipMm<0))return null;
 return {source:data.source,from:data.from,to:data.to,months};
}
// Provider-neutral research contract. No provider is considered connected by this registry.
const fareProviders=[
 {id:"duffel",name:"Duffel",kind:"transport",status:"not-configured",docs:"https://duffel.com/docs/guides/getting-started-with-flights"},
 {id:"booking-demand",name:"Booking.com Demand API",kind:"hotel",status:"not-configured",docs:"https://developers.booking.com/demand/docs/getting-started/overview"},
 {id:"viator",name:"Viator",kind:"activity",status:"not-configured",docs:"https://docs.viator.com/partner-api/"}
];
const costSlots=[["outbound-return","Transport aller-retour"],["stay","Hébergements"],["local-transit","Transports sur place"],["activities","Activités et événements"],["meals","Repas"],["other","Autres frais"]];
function fareResearchPlan(trip,p,locations){
 const periods=dateSearchCandidates(trip.period),rows=Array.isArray(locations)?locations:[];
 const destinations=rows.filter(d=>d&&typeof d.name==="string"&&d.name.trim()).slice(0,40).map(d=>({name:d.name,country:d.country||"",locationId:d.id||null,latitude:Number.isFinite(d.latitude)?d.latitude:null,longitude:Number.isFinite(d.longitude)?d.longitude:null}));
 return {version:1,context:budgetContext(trip,p),destinations,periods,flightRoutingPriority:flightRoutingPreference(p),slots:costSlots.map(([id,label])=>({id,label})),providers:fareProviders.map(x=>({...x})),missing:[...(!p.origin?["Ville ou aéroport de départ"]:[]),...(p.children>0?["Âges des enfants aux dates du voyage"]:[]),...(!destinations.length?["Destination"]:[])],status:"awaiting-provider"};
}
function normalizeFareOffer(raw,context,now=Date.now()){
 if(!raw||!context||raw.mode!=="live"||raw.availability!=="available"||!fareProviders.some(p=>p.id===raw.provider)||typeof raw.id!=="string"||!raw.id.trim()||raw.id.length>200||!costSlots.some(s=>s[0]===raw.slot)||typeof raw.label!=="string"||!raw.label.trim()||raw.label.length>250||raw.partyTotal!==true||raw.taxesIncluded!==true||raw.mandatoryFeesKnown!==true||raw.requiredExtrasIncluded!==true||!Number.isFinite(raw.amount)||raw.amount<0||raw.amount>1e9||Math.abs(raw.amount*100-Math.round(raw.amount*100))>0.0001||raw.currency!==context.currency||!/^[A-Z]{3}$/.test(raw.currency)||!Number.isFinite(raw.observedAt)||raw.observedAt>now||now-raw.observedAt>24*3600000||!Number.isFinite(raw.expiresAt)||raw.expiresAt<=now||raw.expiresAt<raw.observedAt||!raw.context)return null;
 for(const k of ["destination","origin","start","end","adults","children","currency"])if(raw.context[k]!==context[k])return null;
 if(context.children>0&&(!Array.isArray(context.childAges)||context.childAges.length!==context.children||!Array.isArray(raw.context.childAges)||JSON.stringify(context.childAges)!==JSON.stringify(raw.context.childAges)))return null;
 let url;try{url=new URL(raw.sourceUrl);if(url.protocol!=="https:"||url.username||url.password)return null}catch{return null}
 return {id:raw.id,provider:raw.provider,slot:raw.slot,label:raw.label,amount:raw.amount,currency:raw.currency,observedAt:raw.observedAt,expiresAt:raw.expiresAt,sourceUrl:url.href,context:{...raw.context},mode:"live",availability:"available",partyTotal:true,taxesIncluded:true,mandatoryFeesKnown:true,requiredExtrasIncluded:true};
}
function priceScenario(raw,context,now=Date.now()){
 if(!raw||!context||!validDate(context.start)||!validDate(context.end)||context.end<=context.start||!context.origin||!context.destination||!Number.isInteger(context.adults)||context.adults<1||!Number.isInteger(context.children)||context.children<0||!["budget","standard","premium","luxury"].includes(raw.comfort)||!Array.isArray(raw.offers))return null;
 const accepted=raw.offers.map(x=>normalizeFareOffer(x,context,now)).filter(Boolean);
 const bySlot=new Map(),seen=new Set();for(const x of accepted){const key=x.provider+":"+x.id;if(seen.has(key)||bySlot.has(x.slot))return null;seen.add(key);bySlot.set(x.slot,x)}
 const missing=costSlots.filter(([id])=>!bySlot.has(id)).map(([id])=>id);
 const knownAmount=accepted.reduce((n,x)=>n+Math.round(x.amount*100),0)/100;
 return {comfort:raw.comfort,context:{...context},offers:accepted,missing,knownAmount,total:missing.length?null:knownAmount,complete:!missing.length,sources:[...new Set(accepted.map(x=>x.sourceUrl))],observedAt:accepted.length?Math.min(...accepted.map(x=>x.observedAt)):null,expiresAt:accepted.length?Math.min(...accepted.map(x=>x.expiresAt)):null,fingerprint:accepted.map(x=>x.slot+":"+x.provider+":"+x.id).sort().join("|")};
}
function marketFromScenarios(trip,p,rawScenarios,now=Date.now()){
 const context=budgetContext(trip,p);
 // Do not mix destinations, party sizes, dates, partial budgets, sandbox data or currencies.
 if(context.dateMode!=="exact"||!context.origin||context.children>0)return null;
 const request={destination:context.destination,origin:context.origin,start:context.start,end:context.end,adults:context.adults,children:context.children,currency:context.currency};
 const unique=new Map();
 for(const x of Array.isArray(rawScenarios)?rawScenarios:[]){const s=priceScenario(x,request,now);if(s?.complete&&!unique.has(s.fingerprint))unique.set(s.fingerprint,s)}
 const tiers=[];for(const level of ["budget","standard","premium","luxury"]){const rows=[...unique.values()].filter(x=>x.comfort===level).sort((a,b)=>a.total-b.total);if(rows.length<3)continue;
 const sources=[...new Set(rows.flatMap(x=>x.sources))],providers=new Set(rows.flatMap(x=>x.offers.map(o=>o.provider)));if(providers.size<2)continue;
 const mid=Math.floor(rows.length/2),median=rows.length%2?rows[mid].total:Math.round((rows[mid-1].total+rows[mid].total)*50)/100;
 tiers.push({level,low:rows[0].total,median,high:rows[rows.length-1].total,sampleCount:rows.length,complete:true,sources,observedAt:Math.min(...rows.map(x=>x.observedAt))});
 }
 return tiers.length?{context,observedAt:Math.min(...tiers.map(t=>t.observedAt)),tiers}:null;
}
// User-facing advice, not a comparison screen. A recommendation never mutates the profile.
function budgetAdvice(trip,p,market=null,now=Date.now()){
 const result=budgetDiagnostic(trip,p,market,now);
 if(!["below","tight"].includes(result.status))return {status:result.status,visible:false,requestedComfort:p.comfort};
 return {status:result.status,visible:true,requestedComfort:p.comfort,requestedBudget:p.budget,currency:p.budget_currency,alternative:result.alternative||null,suggestedBudget:result.target.median,additional:Math.max(0,result.target.median-p.budget),observedAt:market.observedAt,sourceCount:result.target.sources.length};
}
// Rank one stay from the eligible cities, without the distance-band diversification used for inspiration.
function bestStayCity(rows,p,nights){
 const ranked=rankReachable(rows.filter(city=>city.type!=="country"&&city.timezone&&city.currency),p,nights,{exclude:false});
 const alternatives=ranked.map(city=>{
  const fit=city.budgetFit??planningBudget({period:{nights},destination:city.name,knownLocation:city},p)?.fit;
  const cost=fit==="below"?2:fit==="tight"?1:0;
  return {city,cost,tooFar:city.travelFit?.status==="too-far"};
 });
 alternatives.sort((a,b)=>Number(a.tooFar)-Number(b.tooFar)||a.cost-b.cost);
 return alternatives[0]?.city??null;
}

// Date-only event wishes are not confirmed bookings. Include both travel dates only as a possible overlap.
function eventWish(name,date,required){name=String(name||"").trim();date=String(date||"");if(!name){if(date||required)throw Error("Indique le nom de l’événement.");return null}if(name.length>120||date&&!validDate(date))throw Error("Vérifie le nom et la date de l’événement.");return {name,date:date||null,required:Boolean(required),source:"user",verified:false}}
function eventDateOptions(p,wish){
 const base=dateSearchCandidates(p);if(!wish?.date||!validDate(wish.date))return {status:"unknown-date",candidates:base.candidates};
 const first=p.mode==="exact"?p.start:p.earliestDeparture,last=p.mode==="exact"?p.start:p.latestDeparture;
 const earliest=shift(wish.date,-p.nights),a=first>earliest?first:earliest,z=last<wish.date?last:wish.date;
 if(a>z)return {status:"outside",candidates:[]};
 // Prefer dates placing the event inside the stay, not on travel days.
 const preferred=p.start&&p.start>=a&&p.start<=z?p.start:null;
 const offsets=[a,z,shift(a,Math.floor(days(a,z)/2)),...(preferred?[preferred]:[])];
 const candidates=[...new Set(offsets)].map(start=>({start,end:shift(start,p.nights),preferred:start===p.start})).sort((x,y)=>Number(wish.date>x.start&&wish.date<x.end)<Number(wish.date>y.start&&wish.date<y.end)?1:Number(wish.date>x.start&&wish.date<x.end)>Number(wish.date>y.start&&wish.date<y.end)?-1:Number(y.preferred)-Number(x.preferred)||x.start.localeCompare(y.start));
 return {status:candidates.some(c=>wish.date>c.start&&wish.date<c.end)?"inside":"travel-day",candidates};
}
function normalizeEvents(payload,location,p){
 if(!payload||payload.status!=="ok"||payload.source!=="Ticketmaster Discovery"||!Array.isArray(payload.events)||!Number.isFinite(Date.parse(payload.observedAt)))return [];
 const start=p.mode==="exact"?p.start:p.earliestDeparture,end=p.mode==="exact"?p.end:p.latestReturn,seen=new Set();
 return payload.events.slice(0,30).filter(e=>{if(!e||typeof e.id!=="string"||!e.id||seen.has(e.id)||typeof e.title!=="string"||!e.title.trim()||!validDate(e.date)||e.date<start||e.date>end||e.countryCode!==location.countryCode||searchText(e.city)!==searchText(location.name)||["cancelled","postponed","rescheduled"].includes(e.status))return false;try{const u=new URL(e.sourceUrl);if(u.protocol!=="https:"||u.username||u.password)return false}catch{return false}seen.add(e.id);return true}).map(e=>({id:e.id,title:e.title,date:e.date,city:e.city,countryCode:e.countryCode,venue:String(e.venue||""),sourceUrl:e.sourceUrl,source:payload.source,observedAt:payload.observedAt,status:e.status}));
}
// Draft only. Catalog interest tags are hints, not verified route or availability data.
function itinerarySuggestions(first,p,nights,additionalCities=[]){
 const min=({relaxed:4,balanced:3,intense:2,any:3})[p.pace]||3;
 if(!first?.country||nights<min*2)return [];
 const count=Math.min(3,Math.max(0,Math.floor(nights/min)-1));
 const combined=[...destinationCatalog,...(Array.isArray(additionalCities)?additionalCities:[])];
 return combined.filter(d=>d&&searchText(d.country)===searchText(first.country)&&searchText(d.name)!==searchText(first.name))
  .filter((d,i,rows)=>rows.findIndex(x=>cityIdentity(x.name)===cityIdentity(d.name)&&x.countryCode===d.countryCode)===i)
  .map(d=>({...d,score:(d.tags||[]).filter(t=>p.interests.includes(t)).length}))
  .sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name,"fr")).slice(0,count);
}
function itineraryDraft(period,profile,stops,legs=[],event=null,compact=false){
 if(!period||!Number.isInteger(period.nights)||period.nights<1||period.nights>365||!Array.isArray(stops)||stops.length<1||stops.length>6)throw Error("Vérifie les étapes et la durée.");
 const n=period.nights,pace=profile.pace||"any",minPace=({relaxed:4,balanced:3,intense:2,any:3})[pace]||3;
 const names=new Set();const places=stops.map(s=>{const name=String(s?.name||"").trim(),country=String(s?.country||"").trim();const key=searchText(name+" "+country);if(!name||name.length>160||country.length>100||names.has(key))throw Error("Chaque étape doit être distincte.");names.add(key);return {name,country,tags:Array.isArray(s.tags)?s.tags.filter(t=>Object.hasOwn(interestLabels,t)):[]}});
 if(!Array.isArray(legs)||legs.length>places.length-1)throw Error("Trajets invalides.");
 const transfers=places.slice(1).map((s,i)=>{const l=legs[i],minutes=l?.minutes===null||l?.minutes===undefined?null:Number(l.minutes);if(minutes!==null&&(!Number.isFinite(minutes)||minutes<=0||minutes>2880))throw Error("Vérifie les durées des déplacements.");const road=l?.source==="openrouteservice"&&Number.isFinite(l.distanceKm)&&l.distanceKm>0&&l.mode==="driving-car"&&Number.isFinite(Date.parse(l.observedAt))&&l.from?.latitude===stops[i].latitude&&l.from?.longitude===stops[i].longitude&&l.to?.latitude===stops[i+1].latitude&&l.to?.longitude===stops[i+1].longitude;return {from:places[i].name,to:s.name,minutes,source:minutes===null?null:road?"openrouteservice":"user-estimate",...(road?{distanceKm:l.distanceKm,mode:l.mode,observedAt:l.observedAt}:{}),verified:false}});
 const minimum=places.map((s,i)=>{const repeat=places.some((other,j)=>j!==i&&cityIdentity(other.name)===cityIdentity(s.name)&&searchText(other.country)===searchText(s.country));return (repeat?1:Math.min(n,minPace))+(i&&transfers[i-1].minutes!==null?Math.floor(transfers[i-1].minutes/720):0)});
 if(places.length===1)minimum[0]=1;
 const minimumNights=minimum.reduce((a,b)=>a+b,0);
 const compressed=minimumNights>n;
 if(compressed){
  // Keep a night in every city and the extra nights required by long transfers.
  const floor=places.map((_,i)=>1+(i?Math.floor((transfers[i-1].minutes||0)/720):0));
  const canCompress=floor.reduce((a,b)=>a+b,0)<=n;
  if(!compact||!canCompress)return {status:"too-many-stops",nights:n,minimumNights,canCompress,stops:[],transfers,warnings:["Réduis le nombre d’étapes ou augmente la durée pour respecter le rythme choisi."]};
  minimum.splice(0,minimum.length,...floor);
 }
 const allocations=minimum.slice(),weights=places.map(s=>1+s.tags.filter(t=>(profile.interests||[]).includes(t)).length);
 for(let remaining=n-allocations.reduce((a,b)=>a+b,0);remaining>0;remaining--){let best=0;for(let i=1;i<places.length;i++)if(weights[i]/(allocations[i]+1)>weights[best]/(allocations[best]+1))best=i;allocations[best]++}
 const warnings=compressed?["Itinéraire plus intense que le rythme choisi."]:[];if(transfers.some(t=>t.minutes===null))warnings.push("Durées et moyens de transport entre les étapes à vérifier.");
 if(transfers.some(t=>t.source==="user-estimate"))warnings.push("Durées de déplacement saisies à titre indicatif, non vérifiées.");if(transfers.some(t=>t.source==="openrouteservice"))warnings.push("Estimations routières : trafic, horaires et disponibilité de transport non vérifiés.");
 const first=period.mode==="exact"?period.start:period.earliestDeparture,last=period.mode==="exact"?period.start:period.latestDeparture;
 if(!validDate(first)||!validDate(last)||first>last)throw Error("Période invalide.");
 let departure=period.mode==="month"?first:period.start,counts=allocations.slice(),eventFit="not-requested";
 if(event?.date&&validDate(event.date)){
  const index=event.city?places.findIndex(x=>searchText(x.name)===searchText(event.city)):-1;
  if(index<0){eventFit="location-unknown";warnings.push("Lieu de l’événement à confirmer avant d’ajuster les étapes.")}
  else {
   const candidateStarts=new Set([departure,first,last]);
   const relative=days(first,event.date);const startMin=Math.max(0,relative-n+1),startMax=Math.min(days(first,last),relative-1);
   if(startMin<=startMax){for(let k=startMin;k<=startMax;k++)candidateStarts.add(shift(first,k))}
   const priorMin=minimum.slice(0,index).reduce((a,b)=>a+b,0),laterMin=minimum.slice(index+1).reduce((a,b)=>a+b,0);
   let best=null;
   for(const start of candidateStarts){if(start<first||start>last)continue;const offset=days(start,event.date);
    if(offset<=0||offset>=n)continue;
    const beforeDefault=allocations.slice(0,index).reduce((a,b)=>a+b,0),afterDefault=allocations.slice(index+1).reduce((a,b)=>a+b,0);
    const before=Math.max(priorMin,Math.min(beforeDefault,offset-1)),after=Math.max(laterMin,Math.min(afterDefault,n-offset-1));
    if((index===0&&before!==0)||(index===places.length-1&&after!==0)||before>=offset||after>=n-offset||n-before-after<minimum[index])continue;
    const a=allocations.slice();
    function adjust(from,to,target){let total=a.slice(from,to).reduce((x,y)=>x+y,0);while(total>target){let j=-1;for(let k=from;k<to;k++)if(a[k]>minimum[k]&&(j<0||a[k]-minimum[k]>a[j]-minimum[j]))j=k;if(j<0)return false;a[j]--;total--}while(total<target){if(from===to)return false;a[from]++;total++}return true}
    if(!adjust(0,index,before)||!adjust(index+1,places.length,after))continue;
    a[index]=n-before-after;
    const score=Math.abs(days(departure,start))*2+a.reduce((s,x,i)=>s+Math.abs(x-allocations[i]),0);
    if(!best||score<best.score)best={start,a,score};
   }
   if(best){departure=best.start;counts=best.a;eventFit="inside"}
   else{eventFit="unresolved";warnings.push("Aucune répartition trouvée garantissant une journée entière sur place pour l’événement. Revois les dates ou les étapes.")}
  }
 }else if(event){eventFit="date-unknown";warnings.push("Date de l’événement à confirmer.")}
 const dated=period.mode==="exact"||period.mode==="flex"||eventFit==="inside";
 let offset=0;const result=places.map((s,i)=>{const row={name:s.name,country:s.country,nights:counts[i],arrival:dated?shift(departure,offset):null,departure:dated?shift(departure,offset+counts[i]):null,matched:s.tags.filter(t=>(profile.interests||[]).includes(t))};offset+=counts[i];return row});
 return {status:warnings.length?"needs-verification":"draft",nights:n,start:dated?departure:null,end:dated?shift(departure,n):null,stops:result,transfers,eventFit,warnings,confirmed:false};
}
function materializeDraft(draft,metadata,ids){
 if(!draft||draft.confirmed!==false||!Array.isArray(draft.stops)||!Array.isArray(metadata)||!Array.isArray(ids)||draft.stops.length!==metadata.length||metadata.length!==ids.length||new Set(ids).size!==ids.length||!draft.stops.length)throw Error("Itinéraire incomplet.");
 return {...draft,materialized:true,stops:draft.stops.map((s,i)=>{const m=metadata[i],id=ids[i],timezone=String(m?.timezone||"").trim(),currency=String(m?.currency||"").trim().toUpperCase();if(m?.name!==s.name||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id)||!/^[A-Z]{3}$/.test(currency))throw Error("Vérifie les informations locales de "+s.name+".");try{new Intl.DateTimeFormat("fr",{timeZone:timezone}).format()}catch{throw Error("Fuseau horaire à préciser pour "+s.name+".")}return {...s,id,timezone,currency}})};
}
function geoPoint(x){return Boolean(x&&Number.isFinite(x.latitude)&&Number.isFinite(x.longitude)&&Math.abs(x.latitude)<=90&&Math.abs(x.longitude)<=180)}
function geoDistance(a,b){if(!geoPoint(a)||!geoPoint(b))return null;const rad=Math.PI/180,lat=(b.latitude-a.latitude)*rad,lon=(b.longitude-a.longitude)*rad,h=Math.sin(lat/2)**2+Math.cos(a.latitude*rad)*Math.cos(b.latitude*rad)*Math.sin(lon/2)**2;return 6371*2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,h))))}
function optimizeGeoOrder(stops,{returnToFirst=false,lockFirst=false,lockLast=false,legMinutes=null,origin=null,accessMinutes=null}={}){
 if(!Array.isArray(stops)||stops.length<2||stops.length>6||!stops.every(geoPoint))return {status:"missing-coordinates"};
 const duration=typeof legMinutes==="function",door=duration&&geoPoint(origin)&&typeof accessMinutes==="function";
 const leg=duration?legMinutes:geoDistance;
 const score=rows=>{
  const first=rows[0],last=rows.at(-1),exit=returnToFirst?first:last;
  return rows.slice(1).reduce((n,x,i)=>n+leg(rows[i],x),0)+(returnToFirst?leg(last,first):0)
   +(door?accessMinutes(origin,first)+accessMinutes(exit,origin):0);
 };
 let best=stops.slice(),cost=score(best);const original=cost,first=stops[0],last=lockLast?stops.at(-1):null;
 function permute(path,remaining){if(!remaining.length){const rows=last?[...path,last]:path,c=score(rows);if(c<cost-1e-8){best=rows;cost=c}return}for(let i=0;i<remaining.length;i++)permute([...path,remaining[i]],remaining.filter((_,j)=>i!==j))}
 const reorderFirst=door&&!lockFirst;
 permute(reorderFirst?[]:[first],stops.slice(reorderFirst?0:1,lockLast?-1:undefined));
 return duration?{status:"ok",stops:best,originalMinutes:original,optimizedMinutes:cost,returnToFirst,lockLast,metric:"estimated-transfer-time"}
  :{status:"ok",stops:best,originalKm:original,optimizedKm:cost,returnToFirst,lockLast,metric:"straight-line"};
}
function normalizeRoadRoute(payload,from,to,now=Date.now()){
 if(!payload||payload.status!=="ok"||payload.source!=="openrouteservice"||!geoPoint(from)||!geoPoint(to))return null;const r=payload.route;
 if(!r||r.mode!=="driving-car"||r.from?.latitude!==from.latitude||r.from?.longitude!==from.longitude||r.to?.latitude!==to.latitude||r.to?.longitude!==to.longitude||!Number.isFinite(r.distanceMeters)||r.distanceMeters<=0||!Number.isFinite(r.durationSeconds)||r.durationSeconds<=0||r.durationSeconds>172800)return null;
 const observed=Date.parse(r.observedAt);if(!Number.isFinite(observed)||observed>now+60000||now-observed>7*86400000)return null;
 return {minutes:Math.ceil(r.durationSeconds/60),distanceKm:Math.round(r.distanceMeters/100)/10,source:"openrouteservice",mode:"driving-car",observedAt:r.observedAt,verified:false,from:{latitude:from.latitude,longitude:from.longitude},to:{latitude:to.latitude,longitude:to.longitude}};
}
// A planning suggestion only. The road provider does not verify rail, air or ferry service.
function suggestLegTransport(from,to,profile,road=null){
 const sameCity=cityIdentity(from.name)===cityIdentity(to.name)&&
  (from.countryCode||searchText(from.country))===(to.countryCode||searchText(to.country));
 if(sameCity)return "local";
 const distance=geoDistance(from,to);
 if(distance===null)return null;
 const economy=profile.priority==="price"||profile.comfort==="budget";
 const comfort=!economy&&(profile.priority==="comfort"||["premium","luxury"].includes(profile.comfort));
 if(road&&road.minutes<=(comfort?180:economy?60:120))return "road";
 if(distance>=(economy?950:650)&&(!road||road.minutes>=360))return "air";
 return road?"rail":"compare";
}

// Round-trip pricing is a research priority, not an assumption that it is always cheaper.
function flightRoutingPreference(profile){return ["budget","standard"].includes(profile?.comfort)||profile?.priority==="price"?"roundtrip-first":"best-fit"}
// Create unconfirmed journeys from the final dates and selected hotel segments.
function transportDrafts(payload,items,makeId){
 const {p_trip:trip,p_preferences:profile}=payload;
 const draft=profile.itinerary_draft,stops=draft.stops;
 if(!stops.length)return [];
 const first=stops[0],last=stops.at(-1),gateway=draft.flight_gateway||{};
 const calendar=gateway.calendar,out=calendar?.outbound,back=calendar?.inbound;
 const home=profile.origin||profile.origin_location?.name||out?.departure?.city||"Départ à préciser";
 const arrival=cityBase(gateway.arrivalCity||first.name);
 const departure=cityBase(gateway.departureCity||(gateway.returnTransfer?first:last).name);
 const airport=city=>"Aéroport de "+city;
 const stays=stops.map(stop=>{
  const hotels=items.filter(x=>x.p_kind==="hotel"&&x.p_destination===stop.id)
   .sort((a,b)=>(a.p_day||"").localeCompare(b.p_day||""));
  return hotels.length?hotels:[{p_title:"Hôtel à préciser à "+cityBase(stop.name),p_day:stop.arrival}];
 });
 const result=[];
 function add(stop,label,from,to,day,detail,end=null,time=null){
  const shrink=value=>value.length>60?value.slice(0,59)+"…":value;
  const start=validDate(day)?day:null;
  result.push({
   p_id:makeId(),p_trip:trip.p_id,p_destination:stop.id,p_kind:"transport",
   p_title:label+" · "+shrink(from)+" → "+shrink(to),
   p_day:start,p_end_day:start&&validDate(end)&&end>start?end:null,p_time:start?time:null,
   p_confirmed:false,p_url:null,p_expense:null,
   p_notes:"Trajet proposé · "+(result.length+1)+"\n"+detail+
    (from.length>60||to.length>60?"\n"+from+" → "+to:"")
  });
 }
 const flightNote="Vérifier les aéroports et les horaires locaux sur les billets.";
 add(first,"Aller",home,arrival,out?.departure.day||trip.p_start,flightNote,out?.arrival.day,calendar?.estimated?null:out?.departure.time);
 add(first,"Arrivée",airport(arrival),stays[0][0].p_title,out?.arrival.day||first.arrival,"Prévoir le temps de récupérer les bagages avant le transfert.");
 stops.forEach((stop,i)=>{
  const hotels=stays[i];
  if(i){
   const previous=stops[i-1],leg=draft.transfers?.[i-1];
   const cities=cityBase(previous.name)+" → "+cityBase(stop.name);
   const duration=leg?.minutes>0?" Durée indicative de liaison entre les villes · "+leg.minutes+" min.":"";
   add(stop,"Transfert",stays[i-1].at(-1).p_title,hotels[0].p_title,previous.departure||stop.arrival,cities+"."+duration+" Vérifier le mode de transport et les correspondances.",stop.arrival);
  }
  for(let j=1;j<hotels.length;j++){
   add(stop,"Changement d’hôtel",hotels[j-1].p_title,hotels[j].p_title,hotels[j].p_day||hotels[j-1].p_end_day,"Vérifier les heures de départ et de remise des clés à "+cityBase(stop.name)+".");
  }
 });
 const departureDay=back?.departure.day||last.departure;
 add(last,"Vers l’aéroport",stays.at(-1).at(-1).p_title,airport(departure),departureDay,
  (gateway.returnTransfer?"Retour depuis "+cityBase(last.name)+" vers "+departure+". Vérifier si un départ la veille est nécessaire. ":"")+"Prévoir une marge pour l’enregistrement et les contrôles.");
 add(gateway.returnTransfer?first:last,"Retour",departure,profile.origin||profile.origin_location?.name||back?.arrival.city||"Retour à préciser",departureDay,flightNote,back?.arrival.day||trip.p_end,calendar?.estimated?null:back?.departure.time);
 return result;
}
function transportOrder(event){
 const order=event.kind==="transport"&&event.notes?.match(/^Trajet proposé · (\d+)\n/);
 return order?Number(order[1]):0;
}
function transportSchedule(events,calendar){
 if(!calendar)return events;
 const {outbound,inbound}=calendar;
 return events.map(event=>{
  if(!transportOrder(event)||event.confidence==="confirmed"||event.local_time||event.revision>1)return event;
  const label=event.title.split(" · ")[0];
  const leg=label==="Aller"?outbound:label==="Retour"?inbound:null;
  const point=leg?.departure||(label==="Arrivée"?outbound?.arrival:label==="Vers l’aéroport"?inbound?.departure:null);
  if(!point?.day)return event;
  return {...event,scheduledLeg:leg,day:point.day,local_time:leg?point.time:null,end_day:leg?.arrival.day>point.day?leg.arrival.day:null};
 });
}
function flightGatewayPlan(stops,profile,returnToFirst=flightRoutingPreference(profile)==="roundtrip-first"){
 if(!Array.isArray(stops)||!stops.length||stops.some(x=>!x||typeof x.name!=="string"||!x.name.trim()))throw Error("Étapes invalides.");
 const first=stops[0].name,last=stops.at(-1).name;
 const closed=stops.length===1||cityIdentity(first)===cityIdentity(last)||Boolean(returnToFirst);
 return {priority:flightRoutingPreference(profile),draftGateway:closed?"same-airport":"open",arrivalCity:first,departureCity:closed?first:last,arrivalAirport:null,departureAirport:null,originAirport:null,returnTransfer:closed&&cityIdentity(first)!==cityIdentity(last)?{from:last,to:first,amount:null,durationMinutes:null,status:"to-research"}:null,requiresAirportResolution:true,confirmed:false};
}
// The trip dates are local to the origin. Hotel nights use the dates at the destinations.
function flightStayWindow(period,schedule,{origin,arrival,departure}){
 function endpoint(value,place){
  if(!validDate(value?.day))throw Error("Renseigne les quatre dates locales des trajets.");
  const time=value.time||null,timezone=place.timezone||null;
  const instant=time?reminderInstant(value.day,time,timezone):null;
  if(time&&instant===null)throw Error("Vérifie l’heure locale à "+place.name+". Tu peux confirmer la date seule.");
  return {day:value.day,time,timezone,city:place.name,instant};
 }
 function leg(from,to){
  const {instant:start,...departure}=from,{instant:end,...arrival}=to;
  if(days(departure.day,arrival.day)<-1||start!==null&&end!==null&&end<=start)throw Error("Vérifie l’ordre des départs et des arrivées.");
  const durationMinutes=start!==null&&end!==null?(end-start)/60000:null;
  const overnight=durationMinutes!==null?homeLocalDay(departure.timezone,end)>departure.day:null;
  return {departure,arrival,durationMinutes,overnight};
 }
 const start=endpoint(schedule?.departHome,origin),arrive=endpoint(schedule?.arriveThere,arrival);
 const leave=endpoint(schedule?.departThere,departure),end=endpoint(schedule?.arriveHome,origin);
 const travelNights=days(start.day,end.day),nights=days(arrive.day,leave.day);
 if(travelNights<1||travelNights>365||start.day<period.earliestDeparture||start.day>period.latestDeparture||
    end.day<period.earliestReturn||end.day>period.latestReturn||period.mode==="month"&&travelNights!==period.nights){
  throw Error("Les dates à l’aller et au retour doivent correspondre à la période du voyage. Modifie d’abord les dates si nécessaire.");
 }
 if(nights<0||nights>365||arrive.instant!==null&&leave.instant!==null&&leave.instant<=arrive.instant){
  throw Error("Le départ de la dernière ville doit suivre l’arrivée à destination.");
 }
 const outbound=leg(start,arrive),inbound=leg(leave,end);
 return {start:arrive.day,end:leave.day,nights,outbound,inbound};
}
// Indicative only: no timetable is inferred. Keep long journeys out of hotel nights.
function estimateTripCalendar(period,{origin,arrival,departure}){
 if(!["exact","flex"].includes(period?.mode)||![origin,arrival,departure].every(geoPoint))return null;
 const out=travelFit(origin,arrival,period.nights).minutes,back=travelFit(departure,origin,period.nights).minutes;
 const nights=minutes=>minutes>=1440?2:minutes>=600?1:0;
 const start=shift(period.start,nights(out)),end=shift(period.end,-nights(back));
 if(start>=end)return {status:"too-short"};
 const c=flightStayWindow(period,{departHome:{day:period.start},arriveThere:{day:start},departThere:{day:end},
  arriveHome:{day:period.end}},{origin,arrival,departure});
 return {...c,estimated:true,outbound:{...c.outbound,durationMinutes:out,overnight:start!==period.start},
  inbound:{...c.inbound,durationMinutes:back,overnight:end!==period.end}};
}
function shiftTripCalendar(calendar,offset){
 if(!calendar||!offset)return calendar;
 const leg=x=>({...x,departure:{...x.departure,day:shift(x.departure.day,offset)},arrival:{...x.arrival,day:shift(x.arrival.day,offset)}});
 return {...calendar,start:shift(calendar.start,offset),end:shift(calendar.end,offset),outbound:leg(calendar.outbound),inbound:leg(calendar.inbound)};
}
function flightGatewayCandidates(stops,profile){
 const closed=flightGatewayPlan(stops,profile,true),open=flightGatewayPlan(stops,profile,false);if(stops.length===1||cityIdentity(stops[0].name)===cityIdentity(stops.at(-1).name))return [closed];
 // Different airport within one city can still matter. Resolve actual IATA codes before live search.
 return flightRoutingPreference(profile)==="roundtrip-first"?[closed,open]:[open,closed];
}
function comparableGatewayCost(candidate,context,now=Date.now()){
 if(!candidate||!context||!["roundtrip","open-jaw"].includes(candidate.kind)||candidate.mode!=="live"||candidate.available!==true||candidate.partyTotal!==true||candidate.feesIncluded!==true||candidate.currency!==context.currency||!candidate.context||!Number.isFinite(candidate.observedAt)||candidate.observedAt>now||now-candidate.observedAt>86400000||!Number.isFinite(candidate.expiresAt)||candidate.expiresAt<=now||candidate.expiresAt<candidate.observedAt)return null;
 for(const k of ["origin","destination","start","end","adults","children","currency"])if(candidate.context[k]!==context[k])return null;
 if(context.children>0&&(!Array.isArray(context.childAges)||context.childAges.length!==context.children||JSON.stringify(candidate.context.childAges)!==JSON.stringify(context.childAges)))return null;
 const airports=[candidate.outboundOrigin,candidate.arrivalAirport,candidate.departureAirport,candidate.returnAirport];if(airports.some(x=>typeof x!=="string"||!/^[A-Z]{3}$/.test(x))||candidate.outboundOrigin!==candidate.returnAirport||candidate.kind==="roundtrip"&&candidate.arrivalAirport!==candidate.departureAirport||candidate.kind==="open-jaw"&&candidate.arrivalAirport===candidate.departureAirport)return null;
 if(candidate.kind==="roundtrip"&&candidate.singleBooking!==true||candidate.connectionFeasible!==true||candidate.groundTransfersComplete!==true||candidate.extraNightsComplete!==true)return null;
 const fields=["flightTotal","gatewayTransferTotal","extraNightTotal","otherRequiredTotal"];if(fields.some(k=>!Number.isFinite(candidate[k])||candidate[k]<0||candidate[k]>1e9||Math.abs(candidate[k]*100-Math.round(candidate[k]*100))>0.0001))return null;
 // Zero requires explicit complete scope above; missing fields are never zero.
 return {kind:candidate.kind,total:fields.reduce((s,k)=>s+Math.round(candidate[k]*100),0)/100,currency:candidate.currency};
}
function chooseGatewayQuote(candidates,context,profile,now=Date.now()){
 const eligible=(Array.isArray(candidates)?candidates:[]).map(x=>comparableGatewayCost(x,context,now)).filter(Boolean);
 if(!eligible.some(x=>x.kind==="roundtrip")||!eligible.some(x=>x.kind==="open-jaw"))return {status:"insufficient-evidence",preferredSearch:flightRoutingPreference(profile),choice:null};
 eligible.sort((a,b)=>a.total-b.total||(flightRoutingPreference(profile)==="roundtrip-first"?Number(b.kind==="roundtrip")-Number(a.kind==="roundtrip"):0));
 return {status:"compared",choice:eligible[0]};
}
// Daily suggestions are derived from CURRENT stages and bookings, never persisted as reservations.
const dayThemes={nature:"Découverte de la nature",beach:"Moment à la plage",culture:"Découverte culturelle",food:"Découverte gastronomique",adventure:"Activité d’aventure",wellness:"Moment de détente",shopping:"Balade et shopping",nightlife:"Découverte de la vie nocturne",events:"Événement local à rechercher",romance:"Moment à deux",family:"Activité en famille",wildlife:"Observation responsable de la faune"};
function flightCalendarDayRange(bounds,calendar){
 if(!calendar||!["exact","flex"].includes(bounds.mode))return null;
 const departure=calendar.outbound?.departure?.day,homecoming=calendar.inbound?.arrival?.day;
 const checkin=calendar.outbound?.arrival?.day,checkout=calendar.inbound?.departure?.day;
 if(![departure,homecoming,checkin,checkout].every(validDate))return null;
 if(departure<bounds.min||homecoming>bounds.max||departure>=homecoming||checkin>checkout||
    checkin<shift(departure,-1)||checkout>shift(homecoming,1))return null;
 return {start:departure<checkin?departure:checkin,end:homecoming>checkout?homecoming:checkout,source:"trip"};
}
function plannedDayRange(trip,stages,profile=null){
 const bounds=tripDateBounds(trip);if(!bounds)return null;
 const flightRange=flightCalendarDayRange(bounds,profile?.itinerary_draft?.flight_gateway?.calendar);
 if(flightRange)return flightRange;
 const dated=stages.filter(s=>validDate(s.arrival_date)&&validDate(s.departure_date)&&s.arrival_date<s.departure_date).slice().sort((a,b)=>a.arrival_date.localeCompare(b.arrival_date));
 if(dated.length){const start=dated[0].arrival_date,end=dated.reduce((z,s)=>s.departure_date>z?s.departure_date:z,dated[0].departure_date);if(start>=bounds.min&&end<=bounds.max&&days(start,end)<=365)return {start,end,source:"stages"}}
 if(bounds.mode==="exact"&&days(bounds.preferredStart,bounds.preferredEnd)<=365)return {start:bounds.preferredStart,end:bounds.preferredEnd,source:"trip"};
 return null;
}
function travelDuration(minutes){
 if(!Number.isFinite(minutes)||minutes<=0)return "";
 const m=Math.round(minutes);
 return " · durée indicative "+(m>=60?Math.floor(m/60)+" h ":"")+(m%60?m%60+" min":"");
}
function dailyProgramme(trip,stages,profile,bookings,date){
 if(!validDate(date)||!Array.isArray(stages)||!Array.isArray(bookings))return null;
 const range=plannedDayRange(trip,stages,profile);if(!range||date<range.start||date>range.end)return null;
 const active=stages.filter(s=>validDate(s.arrival_date)&&validDate(s.departure_date)&&s.arrival_date<=date&&date<s.departure_date);
 const arriving=active.filter(s=>s.arrival_date===date),leaving=stages.filter(s=>s.departure_date===date&&validDate(s.arrival_date)&&s.arrival_date<date);
 const events=bookings.filter(e=>validDate(e.day)&&e.day<=date&&(e.end_day||e.day)>=date);
 const nonHotel=events.filter(e=>e.kind!=="hotel"),transport=nonHotel.filter(e=>e.kind==="transport");
 const calendar=profile?.itinerary_draft?.flight_gateway?.calendar;
 const outbound=calendar?.outbound,inbound=calendar?.inbound;
 const travelLeg=[outbound,inbound].find(leg=>leg?.departure&&leg.arrival&&date>=leg.departure.day&&date<=leg.arrival.day);
 const first=date===(outbound?.arrival?.day||range.start),last=date===(inbound?.departure?.day||range.end),transition=arriving.length>0&&leaving.length>0;
 const warnings=[],ideas=[];let type=first?"arrival":last?"departure":travelLeg?"travel":transition?"transfer":"stay";
 const add=(title,detail,kind="idea")=>ideas.push({title,detail,kind,confirmed:false});
 if(active.length>1){warnings.push("Plusieurs étapes se chevauchent. Vérifie les dates avant de prévoir des activités.");type="overlap"}
 else if(!active.length&&!last&&!travelLeg){warnings.push("Aucune étape datée pour cette journée.");if(!first)type="unassigned"}
 if(type==="arrival"){add("Arrivée et installation","Temps réservé à l’arrivée et à l’installation.","logistics");}
 const pointFor=stage=>geoPoint(stage)?stage:profile?.geographic_stops?.find(x=>x.id===stage.id&&geoPoint(x))||exactCity(stage);
 function legMinutes(a,b){
  const saved=profile?.itinerary_draft?.transfers?.find(t=>t.from===a.name&&t.to===b.name);
  return saved?.minutes||travelFit(pointFor(a),pointFor(b),1).minutes;
 }
 if(type==="transfer"){add("Changement d’étape",leaving.map(s=>s.name).join(" / ")+" → "+arriving.map(s=>s.name).join(" / ")+" · journée réservée au transfert."+travelDuration(legMinutes(leaving[0],arriving[0])),"logistics");}
 if(type==="departure"){add("Départ et retour","Temps réservé au transfert et aux formalités de départ.","logistics");}
 if(travelLeg&&!transport.some(e=>transportOrder(e)&&e.title.startsWith(travelLeg===outbound?"Aller · ":"Retour · "))){
  const endpoint=point=>point.city+" · "+point.day+(point.time?" à "+point.time:"");
  add(travelLeg===outbound?"Trajet aller":"Trajet retour",endpoint(travelLeg.departure)+" → "+endpoint(travelLeg.arrival)+travelDuration(travelLeg.durationMinutes),"logistics");
 }
 const g=profile?.itinerary_draft?.flight_gateway,ordered=stages.slice().sort((a,b)=>(a.position??0)-(b.position??0)),lastStage=ordered.at(-1),firstStage=ordered[0];
 const gateway=Boolean(g?.returnTransfer&&lastStage&&firstStage&&searchText(g.returnTransfer.from)===searchText(lastStage.name)&&searchText(g.returnTransfer.to)===searchText(firstStage.name)&&searchText(lastStage.name)!==searchText(firstStage.name));
 const returnDay=inbound?.departure?.day||range.end;
 const returnBuffer=gateway&&date===shift(returnDay,-1);
 if(returnBuffer){add("Retour vers "+firstStage.name,"Marge réservée pour le retour au point de départ. Transfert non confirmé."+travelDuration(g.returnTransfer.durationMinutes||legMinutes(lastStage,firstStage)),"logistics");}
 const chosen=profile?.selected_event,wish=profile?.event_wish;
 const event=chosen?.date===date?{name:chosen.title,city:chosen.city,source:"published"}:wish?.date===date?{name:wish.name,city:null,source:"wish"}:null;
 if(event?.name&&!events.some(e=>searchText(e.title)===searchText(event.name))){
  const match=active.length===1&&event.city&&searchText(active[0].name)===searchText(event.city);
  add(event.name,match&&type==="stay"?"Événement souhaité sur cette étape · billets et horaires à confirmer.":"Événement souhaité · vérifier le lieu, les horaires et la compatibilité avec les déplacements.","wish");
  if(!match||type!=="stay")warnings.push("Événement à organiser : ne pas considérer sa présence comme garantie.");
 }
 // Full-day reservations or unknown-duration non-hotel entries take precedence over suggestions.
 if(!nonHotel.length&&type==="stay"&&!returnBuffer&&!event&&active.length===1){
  const interests=Array.isArray(profile?.interests)?[...new Set(profile.interests.filter(x=>Object.hasOwn(dayThemes,x)))]:[];
  const stage=active[0],local=destinationCatalog.find(x=>searchText(x.name)===searchText(stage.name));
  const preferred=interests.filter(x=>local?.tags.includes(x)),other=interests.filter(x=>!preferred.includes(x)),themes=[...preferred,...other];
  const count=({relaxed:1,balanced:2,intense:3,any:1})[profile?.pace]||1;
  const offset=Math.max(0,days(stage.arrival_date,date)-1)*count;
  if(themes.length){for(let i=0;i<Math.min(count,themes.length);i++){const tag=themes[(offset+i)%themes.length];add(dayThemes[tag],"Idée à rechercher à "+stage.name+" · lieu, disponibilité, durée et tarif non vérifiés.")}}
  else add("Temps de découverte libre","Choisir une activité adaptée à "+stage.name+". Aucun lieu ni horaire présumé.");
  if(profile?.pace==="relaxed")add("Temps libre","Conserver une marge pour le repos et les imprévus.");
 }
 if(transport.length&&transition)warnings.push("Vérifie que la réservation de transport correspond au changement d’étape.");
 return {date,type,stages:active.map(s=>({id:s.id,name:s.name})),ideas,warnings,bookingCount:events.length,nonHotelBookingCount:nonHotel.length,confirmed:false};
}
const advisoryCountryNames={"japon":"JP","thailande":"TH","portugal":"PT","italie":"IT","espagne":"ES","grece":"GR","maroc":"MA","turquie":"TR","islande":"IS","etats-unis":"US","canada":"CA","singapour":"SG","vietnam":"VN","indonesie":"ID","afrique du sud":"ZA","australie":"AU","emirats arabes unis":"AE","mexique":"MX","france":"FR"};
function advisoryCountry(location){if(typeof location?.countryCode==="string"&&/^[A-Z]{2}$/.test(location.countryCode))return location.countryCode;return advisoryCountryNames[searchText(location?.country)]||null}
function assessTravelAdvice(raw,country,now=Date.now()){
 const unknown={country:country||null,level:"unknown",source:"UK FCDO",requiresReview:true};
 if(!country||!raw||raw.status!=="ok"||raw.country!==country||raw.source!=="UK FCDO"||!Array.isArray(raw.alerts)||!/^https:\/\/www\.gov\.uk\/foreign-travel-advice\/[a-z0-9-]+$/.test(raw.sourceUrl||""))return unknown;
 const observed=Date.parse(raw.observedAt),updated=Date.parse(raw.updatedAt);if(!Number.isFinite(observed)||!Number.isFinite(updated)||observed>now+60000||now-observed>3600000||updated>observed+60000)return unknown;
 const known=["avoid_all_travel_to_whole_country","avoid_all_but_essential_travel_to_whole_country","avoid_all_travel_to_parts","avoid_all_but_essential_travel_to_parts"];
 if(raw.alerts.some(x=>!known.includes(x)))return unknown;
 const level=raw.alerts.includes(known[0])?"avoid-country":raw.alerts.includes(known[1])?"essential-country":raw.alerts.includes(known[2])||raw.alerts.includes(known[3])?"regional":"no-formal-alert";
 const reason=level!=="no-formal-alert"&&typeof raw.reason==="string"&&raw.reason.length<=480?raw.reason.trim():"";
 return {country,level,source:raw.source,requiresReview:level!=="no-formal-alert",updatedAt:raw.updatedAt,observedAt:raw.observedAt,sourceUrl:raw.sourceUrl,alerts:[...raw.alerts],...(reason?{reason}:{})};
}
// Conservative classification of encyclopedic results: only identifiable visitor sites.
const placePatterns={
 culture:/\b(musee|museum|temple|pagode|pagoda|cathedrale|cathedral|eglise|church|mosquee|mosque|chateau|castle|palais|palace|monument|site archeologique|archaeological site|forteresse|fortress|galerie d.art|art gallery|sanctuaire|shrine|historic site|site historique)\b/,
 nature:/\b(parc national|national park|jardin botanique|botanical garden|reserve naturelle|nature reserve|cascade|waterfall|jardin public|public park|lac|lake|parc naturel|nature park)\b/,
 beach:/\b(plage|beach)\b/,
 wildlife:/\b(zoo|aquarium|parc zoologique|wildlife sanctuary|reserve faunique)\b/,
 shopping:/\b(marche couvert|covered market|marche public|public market|centre commercial|shopping mall)\b/,
 food:/\b(marche alimentaire|food market|marche aux poissons|fish market)\b/
};
function classifyPlace(p){const desc=searchText(p?.description),title=searchText(p?.title);if(!desc||/\b(ancienne|ancien|former|demoli|demolished|disparu|closed|ferme definitivement|projet|proposed|fictional|homonymie|disambiguation|liste de|list of|personnalite|person|acteur|actor|film|roman|novel|entreprise|company|gare|station|aeroport|airport|hopital|hospital|ecole|school|universite|university|quartier|district|commune|municipality)\b/.test(desc))return [];return Object.entries(placePatterns).filter(([,re])=>re.test(desc)||(/\b(site|lieu|place|edifice|building|attraction|parc|park)\b/.test(desc)&&re.test(title))).map(([k])=>k)}
function currentPlaceCatalogue(raw,location,radius,now,tolerance=0){
 if(raw?.status!=="ok"||!geoPoint(location)||!Number.isFinite(raw.latitude)||!Number.isFinite(raw.longitude)||
  Math.abs(raw.latitude-location.latitude)>tolerance||Math.abs(raw.longitude-location.longitude)>tolerance||
  raw.radiusMeters!==radius||!Array.isArray(raw.places))return false;
 const observed=Date.parse(raw.observedAt);
 return Number.isFinite(observed)&&observed<=now+60000&&now-observed<=86400000;
}
function currentWikiPlaces(raw,location,now){
 return raw?.source==="Wikipedia"&&["fr","en"].includes(raw.language)&&currentPlaceCatalogue(raw,location,10000,now,0.00001);
}
function normalizeDiscoveredPlaces(raw,location,profile={},now=Date.now()){
 if(!currentWikiPlaces(raw,location,now))return [];
 const seen=new Set(),interests=Array.isArray(profile.interests)?profile.interests:[];
 return raw.places.slice(0,40).map(p=>{if(!p||typeof p.id!=="string"||!/^\d+$/.test(p.id)||typeof p.title!=="string"||!p.title.trim()||p.title.length>200||typeof p.description!=="string"||!geoPoint(p)||p.sourceUrl!=="https://"+raw.language+".wikipedia.org/?curid="+p.id)return null;const km=geoDistance(location,p),tags=classifyPlace(p);if(km===null||km>10.1||!tags.length||seen.has(searchText(p.title)))return null;seen.add(searchText(p.title));const matched=tags.filter(x=>interests.includes(x));return {id:raw.language+":"+p.id,title:p.title,description:p.description,latitude:p.latitude,longitude:p.longitude,distanceKm:Math.round(km*10)/10,tags,matched,source:"Wikipedia",sourceUrl:p.sourceUrl,observedAt:raw.observedAt,confirmed:false}}).filter(Boolean).sort((a,b)=>b.matched.length-a.matched.length||a.distanceKm-b.distanceKm||a.title.localeCompare(b.title,"fr"));
}
function dayPlaceCandidates(programme,places,bookings,profile){
 if(!programme||programme.type!=="stay"||programme.stages.length!==1||!programme.ideas.some(x=>x.kind==="idea")||programme.ideas.some(x=>x.kind==="wish"||x.kind==="logistics"))return [];
 const existing=new Set((Array.isArray(bookings)?bookings:[]).map(e=>searchText(e.title))),limit=({relaxed:2,balanced:4,intense:6,any:3})[profile?.pace]||3;
 return (Array.isArray(places)?places:[]).filter(p=>!existing.has(searchText(p.title))).slice(0,limit);
}
const experienceTags={food:{restaurant:"Restaurant",cafe:"Café",ice_cream:"Glacier",food_court:"Espace de restauration"},wellness:{spa:"Spa",sauna:"Sauna",fitness_centre:"Centre de sport"},adventure:{water_park:"Parc aquatique",climbing:"Site d’escalade",adventure_park:"Parc d’aventure"},family:{theme_park:"Parc à thème",aquarium:"Aquarium",zoo:"Zoo"},culture:{museum:"Musée",gallery:"Galerie",attraction:"Attraction répertoriée",viewpoint:"Point de vue",artwork:"Œuvre d’art"},nature:{park:"Parc",nature_reserve:"Réserve naturelle",garden:"Jardin"},shopping:{marketplace:"Marché"},beach:{beach:"Plage"}};
// Contributor-supplied metadata: descriptive, not live verification.
function osmExperienceDetails(raw){
 const d=raw&&typeof raw==="object"&&!Array.isArray(raw)?raw:{},out={};
 if(typeof d.opening_hours==="string"&&d.opening_hours.trim()&&d.opening_hours.length<=160&&!/[\x00-\x1f<>]/.test(d.opening_hours))out.opening_hours=d.opening_hours.trim();
 const enums={fee:["yes","no"],reservation:["yes","no","required","recommended"],outdoor_seating:["yes","no"],wheelchair:["yes","no","limited"],takeaway:["yes","no","only"]};
 for(const [key,allowed] of Object.entries(enums))if(allowed.includes(d[key]))out[key]=d[key];
 if(typeof d.heritage==="string"&&/^[1-9]$/.test(d.heritage))out.heritage=d.heritage;
 return out;
}
function experiencePractical(p){
 const d=osmExperienceDetails(p?.osmDetails),rows=[];
 if(d.opening_hours)rows.push("Horaires renseignés sur la carte : "+d.opening_hours);
 if(d.fee)rows.push(d.fee==="yes"?"Accès payant indiqué, montant inconnu":"Accès gratuit indiqué");
 if(d.reservation)rows.push("Réservation : "+({yes:"possible",no:"non proposée",required:"nécessaire",recommended:"conseillée"})[d.reservation]+" selon la carte");
 if(d.outdoor_seating==="yes")rows.push("Places en extérieur indiquées");
 if(d.wheelchair)rows.push("Accès fauteuil roulant indiqué : "+({yes:"oui",no:"non",limited:"partiel"})[d.wheelchair]);
 if(d.heritage)rows.push("Statut patrimonial renseigné dans la carte");
 if(d.takeaway==="only")rows.push("Vente à emporter uniquement indiquée");
 return rows;
}
function normalizeExperiences(raw,location,kind,profile={},now=Date.now()){
 if(!Object.hasOwn(experienceTags,kind)||!raw||raw.status!=="ok"||raw.source!=="OpenStreetMap"||raw.kind!==kind||raw.radiusMeters!==3000||!geoPoint(location)||!Number.isFinite(raw.latitude)||!Number.isFinite(raw.longitude)||Math.abs(raw.latitude-location.latitude)>0.00001||Math.abs(raw.longitude-location.longitude)>0.00001||!Array.isArray(raw.places))return [];
 const observed=Date.parse(raw.observedAt);if(!Number.isFinite(observed)||observed>now+60000||now-observed>86400000)return [];
 const seen=new Set(),interests=Array.isArray(profile.interests)?profile.interests:[];
 return raw.places.slice(0,60).map(p=>{if(!p||typeof p.id!=="string"||!/^(node|way|relation)\/\d+$/.test(p.id)||typeof p.title!=="string"||!p.title.trim()||p.title.length>160||p.kind!==kind||!Object.hasOwn(experienceTags[kind],p.tag)||!geoPoint(p)||p.sourceUrl!=="https://www.openstreetmap.org/"+p.id)return null;const km=geoDistance(location,p);if(km===null||km>3.1||seen.has(p.id))return null;seen.add(p.id);return {id:"osm:"+p.id,title:p.title,description:experienceTags[kind][p.tag]+(kind==="food"&&typeof p.cuisine==="string"&&p.cuisine.trim()?" · Cuisine renseignée : "+p.cuisine.slice(0,120):""),latitude:p.latitude,longitude:p.longitude,distanceKm:Math.round(km*10)/10,osmDetails:osmExperienceDetails(p.details),experienceType:p.tag,tags:[kind],matched:interests.includes(kind)?[kind]:[],source:"OpenStreetMap",sourceUrl:p.sourceUrl,observedAt:raw.observedAt,confirmed:false}}).filter(Boolean).sort((a,b)=>a.distanceKm-b.distanceKm||a.title.localeCompare(b.title,"fr"));
}
// Rank editorial relevance, not consumer ratings. Only retained source evidence is used.
function placeEvidence(p){
 const raw=Array.isArray(p?.evidence)?p.evidence:[{source:p?.source,sourceUrl:p?.sourceUrl}];
 return raw.filter(e=>e&&typeof e.sourceUrl==="string"&&((e.source==="OpenStreetMap"&&/^https:\/\/www\.openstreetmap\.org\/(node|way|relation)\/\d+$/.test(e.sourceUrl))||(e.source==="Wikipedia"&&/^https:\/\/(fr|en)\.wikipedia\.org\/\?curid=\d+$/.test(e.sourceUrl))||(e.source==="Wikidata"&&/^https:\/\/www\.wikidata\.org\/wiki\/Q[1-9][0-9]*$/.test(e.sourceUrl)))).filter((e,i,a)=>a.findIndex(x=>x.sourceUrl===e.sourceUrl)===i);
}
function experienceAssessment(p){
 const evidence=placeEvidence(p),sourceCount=new Set(evidence.map(e=>e.source)).size,matchCount=new Set(Array.isArray(p?.matched)?p.matched:[]).size;
 const contextual=evidence.some(e=>e.source==="Wikipedia"),reasons=[];
 if(matchCount)reasons.push("Correspond à vos centres d’intérêt");
 if(sourceCount>1)reasons.push("Nom et position proches dans deux sources");
 else if(contextual)reasons.push("Lieu documenté dans une source encyclopédique");
 else if(sourceCount)reasons.push("Lieu répertorié sur une carte");
 return {evidence,sourceCount,matchCount,contextual,reasons,quality:"unverified",reviews:"unknown",hours:"unknown",availability:"unknown"};
}
function rankExperienceCandidates(places){
 return (Array.isArray(places)?places:[]).map(p=>({...p,assessment:experienceAssessment(p)})).sort((a,b)=>b.assessment.matchCount-a.assessment.matchCount||b.assessment.sourceCount-a.assessment.sourceCount||Number(b.assessment.contextual)-Number(a.assessment.contextual)||(Number.isFinite(a.distanceKm)?a.distanceKm:Infinity)-(Number.isFinite(b.distanceKm)?b.distanceKm:Infinity)||a.title.localeCompare(b.title,"fr"));
}
function mergePlaceCandidates(...lists){
 const out=[];for(const list of lists){for(const p of Array.isArray(list)?list:[]){if(!p||!geoPoint(p)||typeof p.title!=="string"||!p.title.trim())continue;const q=out.find(q=>q.id===p.id||searchText(q.title)===searchText(p.title)&&geoDistance(q,p)<=0.25);if(!q){out.push({...p,evidence:placeEvidence(p)});continue}q.evidence=placeEvidence({evidence:[...q.evidence,...placeEvidence(p)]});if(p.source==="OpenStreetMap"){q.osmDetails={...osmExperienceDetails(p.osmDetails),...osmExperienceDetails(q.osmDetails)};if(!q.experienceType)q.experienceType=p.experienceType;}q.tags=[...new Set([...(q.tags||[]),...(p.tags||[])])];q.matched=[...new Set([...(q.matched||[]),...(p.matched||[])])];if(p.source==="Wikipedia"&&q.source!=="Wikipedia"&&p.description)q.description=p.description;}}
 return rankExperienceCandidates(out);
}
function nearbyGroups(places,maxKm=1.5){
 if(!Array.isArray(places)||!Number.isFinite(maxKm)||maxKm<=0||maxKm>5)return [];
 const remaining=places.filter(geoPoint).slice(0,24),groups=[];
 while(remaining.length){const members=[remaining.shift()];while(members.length<4){let best=-1,bestCost=Infinity;for(let i=0;i<remaining.length;i++){const distances=members.map(x=>geoDistance(x,remaining[i]));if(distances.every(d=>d!==null&&d<=maxKm)){const cost=distances.reduce((a,b)=>a+b,0);if(cost<bestCost){bestCost=cost;best=i}}}if(best<0)break;members.push(remaining.splice(best,1)[0])}let max=0;for(let i=0;i<members.length;i++)for(let j=i+1;j<members.length;j++)max=Math.max(max,geoDistance(members[i],members[j]));groups.push({places:members,spanKm:Math.round(max*100)/100,metric:"straight-line"})}return groups;
}
// Research links are not product results; only public destination and chosen theme are transmitted.
const excursionThemes={private:{label:"Visites et excursions privatives",query:"private guided tour"},unusual:{label:"Expériences insolites",query:"unique local experiences"},food:{label:"Gastronomie et ateliers culinaires",query:"local food cooking class"},premium:{label:"Expériences haut de gamme",query:"luxury private experiences"},nature:{label:"Nature et excursions guidées",query:"nature guided day trip"},culture:{label:"Culture et artisanat",query:"culture crafts workshop"},romance:{label:"Expériences romantiques",query:"romantic private experiences"},adventure:{label:"Aventure et plein air",query:"outdoor adventure guided tour"},wellness:{label:"Bien-être et détente",query:"spa wellness experiences"},family:{label:"Activités en famille",query:"family friendly activities"}};
function excursionThemeOrder(profile={}){
 const interests=Array.isArray(profile.interests)?profile.interests:[];
 return Object.keys(excursionThemes).sort((a,b)=>{const weight=k=>Number(interests.includes(k))*3+Number(k==="premium"&&["premium","luxury"].includes(profile.comfort))*2+Number(k==="private"&&profile.comfort==="luxury");return weight(b)-weight(a)});
}
function excursionResearch(location,theme){
 if(!geoPoint(location)||!Object.hasOwn(excursionThemes,theme))return null;
 const clean=s=>typeof s==="string"&&s.trim().length>0&&s.length<=120&&!/[\x00-\x1f<>]/.test(s)?s.trim():null;
 const name=clean(location.name),country=clean(location.country),region=clean(location.region);if(!name||!country)return null;
 const destination=[...new Set([name,region,country].filter(Boolean))].join(", "),query=destination+" "+excursionThemes[theme].query;
 if(query.length>400)return null;
 const q=encodeURIComponent(query);
 return {theme,destination,query,status:"external-search",offers:[],providers:[{name:"GetYourGuide",url:"https://www.getyourguide.com/s/?q="+q},{name:"Viator",url:"https://www.viator.com/searchResults/all?text="+q}]};
}
// Manual comparison, scoped to a single day and travel party; never a live supplier quote.
function normalizeExcursionComparison(raw,context){
 if(!raw||!context||!validDate(context.day)||!Number.isInteger(context.travelers)||context.travelers<1||context.travelers>100||typeof context.destinationId!=="string"||!context.destinationId)throw Error("Contexte de comparaison incomplet.");
 const str=(v,max)=>typeof v==="string"?v.trim().slice(0,max):"";
 if(raw.destinationId!==undefined&&raw.destinationId!==context.destinationId)throw Error("Offre rattachée à une autre destination.");
 const title=str(raw.title,160),provider=str(raw.provider,100);
 if(!title||!provider)throw Error("Renseigne le nom de l’expérience et du prestataire.");
 const numeric=(v,min,max,integer=false)=>{if(v===null||v===undefined||String(v).trim()==="")return null;const n=Number(v);if(!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isInteger(n)))throw Error("Valeur numérique invalide.");return n};
 const amount=numeric(raw.amount,0,1e9),currency=str(raw.currency,3).toUpperCase(),rating=numeric(raw.rating,0,5),reviews=numeric(raw.reviews,0,1e8,true),duration=numeric(raw.duration,1,10080,true);
 if(amount!==null&&(!/^[A-Z]{3}$/.test(currency)||Math.abs(amount*100-Math.round(amount*100))>1e-4))throw Error("Prix ou devise invalide.");
 let url="";if(str(raw.url,2048)){try{const v=new URL(str(raw.url,2048));if(v.protocol!=="https:"||v.username||v.password||v.port||!v.hostname.includes("."))throw Error();url=v.href}catch{throw Error("Lien HTTPS public invalide.")}}
 const choice=(v,allowed)=>allowed.includes(v)?v:"unknown";
 const priceBasis=choice(raw.priceBasis,["party-total","per-person"]),fees=choice(raw.fees,["included","excluded"]);
 const availability=choice(raw.availability,["reported-available","reported-unavailable"]),cancellation=choice(raw.cancellation,["free","paid","none"]),privacy=choice(raw.privacy,["private","shared"]);
 const day=validDate(raw.day)?raw.day:null,travelers=numeric(raw.travelers,1,100,true);
 const comparable=amount!==null&&priceBasis==="party-total"&&fees==="included"&&day===context.day&&travelers===context.travelers;
 return {title,provider,url,amount,currency:amount===null?null:currency,rating,reviews,duration,priceBasis,fees,availability,cancellation,privacy,includes:str(raw.includes,500),cancellationDetails:str(raw.cancellationDetails,250),day,travelers,destinationId:context.destinationId,comparable,source:"manual",verified:false};
}
function compareExcursions(offers,context){
 const rows=(Array.isArray(offers)?offers:[]).slice(0,6).map(o=>normalizeExcursionComparison(o,context));
 const groups={};for(const o of rows)if(o.comparable&&o.availability!=="reported-unavailable")(groups[o.currency]??=[]).push(o);
 const priceGroups=Object.entries(groups).filter(([,v])=>v.length>=2).map(([currency,v])=>({currency,lowest:Math.min(...v.map(o=>o.amount)),count:v.length}));
 return {rows,priceGroups,verified:false,qualityWinner:null};
}
// Prepare a draft only; saving and budget decisions remain in the existing reservation form.
function excursionReservationDraft(raw,context){
 const o=normalizeExcursionComparison(raw,context);
 if(o.day!==context.day||o.travelers!==context.travelers||o.availability==="reported-unavailable")return null;
 const notes=["Excursion à organiser · données saisies manuellement, non vérifiées.","Prestataire : "+o.provider,"Prix affiché : "+(o.amount===null?"inconnu":o.amount+" "+o.currency+" ("+({ "party-total":"total groupe","per-person":"par personne",unknown:"base inconnue"})[o.priceBasis]+", "+({included:"frais déclarés inclus",excluded:"frais supplémentaires",unknown:"frais inconnus"})[o.fees]+")"),"Disponibilité et prix à reconfirmer auprès du prestataire."];
 if(o.duration!==null)notes.push("Durée indiquée : "+o.duration+" min.");
 if(o.privacy!=="unknown")notes.push("Prestation : "+(o.privacy==="private"?"privative":"partagée")+".");
 if(o.cancellation!=="unknown")notes.push("Annulation : "+({free:"gratuite sous conditions",paid:"avec frais",none:"non remboursable"})[o.cancellation]+".");
 if(o.cancellationDetails)notes.push(o.cancellationDetails);if(o.includes)notes.push("Inclus : "+o.includes);
 return {kind:"excursion-draft",title:o.title,destinationId:context.destinationId,day:context.day,sourceUrl:o.url,notes:notes.join(" ").slice(0,2000),confirmed:false,verified:false};
}
// An explicit planning simulation, not a road route or a booking timetable.
function optimizeDaySector(programme,places,settings={}){
 if(!programme||programme.type!=="stay"||programme.stages?.length!==1||programme.nonHotelBookingCount!==0||!programme.ideas?.some(x=>x.kind==="idea")||programme.ideas.some(x=>x.kind==="logistics"||x.kind==="wish"))return {status:"blocked"};
 if(!Array.isArray(places)||places.length<1||places.length>4||!places.every(p=>geoPoint(p)&&typeof p.id==="string"&&p.id&&placeEvidence(p).length)||new Set(places.map(p=>p.id)).size!==places.length)return {status:"invalid-places"};
 if(places.some((p,i)=>places.slice(i+1).some(q=>geoDistance(p,q)>1.5)))return {status:"outside-sector"};
 const minute=v=>typeof v==="string"&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v)?Number(v.slice(0,2))*60+Number(v.slice(3)):null;
 const start=minute(settings.start),end=minute(settings.end),buffer=settings.bufferMinutes,rest=settings.restMinutes,durations=settings.durations;
 if(start===null||end===null||end<=start||!Number.isInteger(buffer)||buffer<5||buffer>180||!Number.isInteger(rest)||rest<0||rest>240||!Array.isArray(durations)||durations.length!==places.length||durations.some(n=>!Number.isInteger(n)||n<15||n>480))return {status:"invalid-settings"};
 const windows=settings.openingWindows;
 const validWindow=slot=>Array.isArray(slot)&&slot.length===2&&slot.every(Number.isInteger)&&0<=slot[0]&&slot[0]<slot[1]&&slot[1]<=1440;
 if(windows!==undefined&&(!Array.isArray(windows)||windows.length!==places.length||
  windows.some(w=>w!==null&&(!Array.isArray(w)||!w.every(validWindow)))))return {status:"invalid-settings"};
 const items=places.map((place,i)=>({place,minutes:durations[i],windows:windows?.[i]??null}));
 const visits=durations.reduce((a,b)=>a+b,0),transfer=(places.length+1)*buffer;
 const minimum=visits+transfer+rest,available=end-start;
 const clock=n=>String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
 function schedule(path){
  const pauseBetween=windows!==undefined&&path.length>1;
  const stops=[];
  let cursor=start+buffer;
  for(const [i,item] of path.entries()){
   const slot=item.windows?.find(([opens,closes])=>Math.max(cursor,opens)+item.minutes<=closes);
   if(item.windows&&!slot)return null;
   const from=slot?Math.max(cursor,slot[0]):cursor,to=from+item.minutes;
   stops.push({place:item.place,minutes:item.minutes,start:clock(from),end:clock(to)});
   cursor=to+buffer+(pauseBetween&&i===0?rest:0);
  }
  if(!pauseBetween)cursor+=rest;
  return cursor<=end?{stops,minutes:cursor-start}:null;
 }
 let best=items,distance=Infinity,selected=null;
 function permute(path,left){
  if(left.length){
   for(const [i,item] of left.entries())permute([...path,item],left.filter((_,j)=>j!==i));
   return;
  }
  const cost=path.slice(1).reduce((sum,item,i)=>sum+geoDistance(path[i].place,item.place),0);
  if(cost>=distance-1e-8)return;
  const plan=minimum<=available?schedule(path):null;
  if(windows!==undefined&&minimum<=available&&!plan)return;
  best=path;distance=cost;selected=plan;
 }
 permute([],items);
 const stops=selected?.stops??best.map(({place,minutes})=>({place,minutes,start:null,end:null}));
 const total=selected?.minutes??minimum;
 const status=selected?"fits":minimum>available?"overloaded":"unavailable";
 return {status,stops,distanceKm:Number.isFinite(distance)?Math.round(distance*100)/100:null,metric:"straight-line",
  visitMinutes:visits,transferMinutes:transfer,restMinutes:rest,totalMinutes:total,availableMinutes:available,
  remainingMinutes:available-total,verified:false};
}
// Adapt only uncommitted ideas to user-reported conditions; no inferred weather or live availability.
function adaptiveDayIdeas(programme,places,bookings,profile,settings={}){
 const weather=settings.weather??"normal",energy=settings.energy??"normal",budget=settings.budget??"normal",excluded=settings.excluded??[];
 if(!["normal","rain","heat"].includes(weather)||!["normal","low"].includes(energy)||!["normal","limited"].includes(budget)||!Array.isArray(excluded)||excluded.length>60||excluded.some(x=>typeof x!=="string"))return {status:"invalid-settings",places:[],reasons:[]};
 if(!programme||programme.type!=="stay"||programme.stages?.length!==1||programme.nonHotelBookingCount!==0||!programme.ideas?.some(x=>x.kind==="idea")||programme.ideas.some(x=>x.kind==="wish"||x.kind==="logistics"))return {status:"blocked",places:[],reasons:[]};
 const active=weather!=="normal"||energy!=="normal"||budget!=="normal"||excluded.length>0, reasons=[];
 const indoorTypes=new Set(["museum","gallery","spa","sauna","restaurant","cafe","ice_cream","food_court","aquarium"]),outdoorTags=new Set(["nature","beach","adventure"]);
 if(weather!=="normal")reasons.push("Types généralement abrités privilégiés ; protection réelle et conditions météo à vérifier.");
 if(energy==="low")reasons.push("Deux idées maximum, à 1,5 km du centre identifié à vol d’oiseau ; distance depuis l’hôtel et accessibilité inconnues.");
 if(budget==="limited")reasons.push("Seuls les lieux dont la carte indique un accès gratuit sont retenus ; aucun coût total ni économie garantie.");
 if(excluded.length)reasons.push("Les lieux écartés manuellement sont exclus de ces suggestions, sans modification de réservation.");
 const candidates=rankExperienceCandidates((Array.isArray(places)?places:[]).filter(p=>geoPoint(p)&&typeof p.id==="string"&&typeof p.title==="string"&&placeEvidence(p).length&&!excluded.includes(p.id)));
 const filtered=candidates.filter(p=>{
  if(weather!=="normal"&&(!indoorTypes.has(p.experienceType)||p.tags?.some(t=>outdoorTags.has(t))))return false;
  if(energy==="low"&&(!Number.isFinite(p.distanceKm)||p.distanceKm<0||p.distanceKm>1.5||p.tags?.includes("adventure")))return false;
  if(budget==="limited"&&(!placeEvidence(p).some(e=>e.source==="OpenStreetMap")||osmExperienceDetails(p.osmDetails).fee!=="no"))return false;
  return true;
 });
 const rows=dayPlaceCandidates(programme,filtered,bookings,energy==="low"?{...profile,pace:"relaxed"}:profile);
 return {status:rows.length?"ok":"no-match",places:rows,reasons,active,verified:false};
}
// Read-only audit of recorded data. Missing facts are not proof of missing services.
function auditTrip(trip,stages,bookings,expenses,profile=null){
 if(!Array.isArray(stages)||!Array.isArray(bookings)||!Array.isArray(expenses))return {status:"unavailable",issues:[],checks:null};
 const issues=[],add=(code,severity,title,detail,section,day=null,count=1)=>issues.push({code,severity,title,detail,section,day,count});
 const bounds=tripDateBounds(trip,profile),range=bounds?.mode==="exact"?{start:bounds.preferredStart,end:bounds.preferredEnd}:plannedDayRange(trip,stages);
 const validStage=s=>validDate(s.arrival_date)&&validDate(s.departure_date)&&s.arrival_date<s.departure_date;
 const dated=stages.filter(validStage),undated=stages.filter(s=>!validStage(s)),ids=new Set(stages.map(s=>s.id));
 if(undated.length)add("stage-dates","review","Étapes à dater",undated.map(s=>s.name).join(" · "),"stages",null,undated.length);
 const outside=dated.filter(s=>!bounds||s.arrival_date<bounds.min||s.departure_date>bounds.max);if(bounds&&outside.length)add("stage-outside","conflict","Étapes hors période",outside.map(s=>s.name).join(" · "),"stages",null,outside.length);
 if(bounds?.mode!=="exact")add("flexible-dates","review","Période flexible","Le contrôle des nuits porte uniquement sur les dates d’étapes disponibles, pas sur toute la fenêtre de recherche.","stages");
 const nights={total:0,unassigned:0,overlap:0,noHotel:0,hotelPending:0,multipleHotels:0};
 const hotels=bookings.filter(e=>e.kind==="hotel"),validHotel=e=>validDate(e.day)&&validDate(e.end_day)&&e.day<e.end_day;
 const hotelUnknown=hotels.filter(e=>!validHotel(e));if(hotelUnknown.length)add("hotel-dates","review","Dates d’hébergement incomplètes",hotelUnknown.map(e=>e.title).join(" · "),"planning",null,hotelUnknown.length);
 function reportDays(code,severity,title,dates,detail,section){if(dates.length)add(code,severity,title,detail+" · "+dates.slice(0,8).join(", ")+(dates.length>8?"…":""),section,dates[0],dates.length)}
 const gaps=[],overlap=[],noHotel=[],pending=[],multiple=[],wrongHotel=[];
 if(range&&validDate(range.start)&&validDate(range.end)&&days(range.start,range.end)>0&&days(range.start,range.end)<=365){
  nights.total=days(range.start,range.end);
  for(let i=0;i<nights.total;i++){const day=shift(range.start,i),active=dated.filter(s=>s.arrival_date<=day&&day<s.departure_date),cover=hotels.filter(h=>validHotel(h)&&h.day<=day&&day<h.end_day);if(!active.length)gaps.push(day);if(active.length>1)overlap.push(day);if(!cover.length)noHotel.push(day);else if(!cover.some(h=>h.confidence==="confirmed"))pending.push(day);if(cover.length>1)multiple.push(day);if(active.length===1&&cover.length&&cover.every(h=>h.destination_id&&h.destination_id!==active[0].id))wrongHotel.push(day)}
  Object.assign(nights,{unassigned:gaps.length,overlap:overlap.length,noHotel:noHotel.length,hotelPending:pending.length,multipleHotels:multiple.length});
  reportDays("stage-gap","review","Nuits sans étape datée",gaps,"Étape à préciser (nuit en transit possible)","stages");reportDays("stage-overlap","conflict","Étapes qui se chevauchent",overlap,"Plusieurs étapes couvrent la même nuit","stages");reportDays("hotel-gap","review","Nuits sans hébergement daté",noHotel,"Aucune réservation d’hôtel datée ne couvre ces nuits ; transport de nuit ou hébergement non saisi possible","planning");reportDays("hotel-pending","review","Hébergements à confirmer",pending,"Aucun hébergement confirmé enregistré pour ces nuits","planning");reportDays("hotel-overlap","review","Hébergements simultanés",multiple,"Vérifier si les réservations multiples sont intentionnelles","planning");reportDays("hotel-location","review","Hébergement dans une autre étape",wrongHotel,"Destination de l’hôtel différente de l’étape enregistrée","planning");
 }else add("period-unknown","review","Période à compléter","Impossible de contrôler les nuits (dates absentes, durée nulle ou supérieure à 365 jours).","stages");
 const missingDates=bookings.filter(e=>!validDate(e.day)||e.end_day&&!validDate(e.end_day)||validDate(e.day)&&validDate(e.end_day)&&e.end_day<e.day);if(missingDates.length)add("booking-dates","review","Réservations sans dates exploitables",missingDates.map(e=>e.title).join(" · "),"planning",null,missingDates.length);
 const outsideBookings=bookings.filter(e=>reservationDateStatus(trip,e.day,e.end_day,profile)==="outside");if(outsideBookings.length)add("booking-outside","conflict","Réservations hors période",outsideBookings.map(e=>e.title).join(" · "),"planning",null,outsideBookings.length);
 const orphan=bookings.filter(e=>e.destination_id&&!ids.has(e.destination_id));if(orphan.length)add("booking-stage","review","Réservations sans étape correspondante",orphan.map(e=>e.title).join(" · "),"planning",null,orphan.length);
 const changes=dated.filter(s=>dated.some(p=>p.id!==s.id&&p.departure_date===s.arrival_date));const noTransport=changes.filter(s=>!bookings.some(e=>e.kind==="transport"&&validDate(e.day)&&e.day<=s.arrival_date&&(e.end_day||e.day)>=s.arrival_date));if(noTransport.length)add("transfer-missing","review","Changements d’étape sans transport daté",noTransport.map(s=>s.arrival_date+" · "+s.name).join(" ; ")+". Aucun trajet correspondant garanti même lorsqu’un transport est saisi.","planning",noTransport[0].arrival_date,noTransport.length);
 const times=new Map();for(const e of bookings){if(e.kind==="hotel"||!validDate(e.day)||!e.destination_id||typeof e.local_time!=="string"||!/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(e.local_time))continue;const key=JSON.stringify([e.day,e.destination_id,e.local_time.slice(0,5)]);if(!times.has(key))times.set(key,[]);times.get(key).push(e)}const collisions=[...times.values()].filter(g=>g.length>1);if(collisions.length)add("same-start","review","Réservations au même horaire",collisions.map(g=>g[0].day+" "+g[0].local_time.slice(0,5)+" : "+g.map(e=>e.title).join(" / ")).join(" ; ")+". Durées et correspondances non vérifiables.","planning",collisions[0][0].day,collisions.length);
 const missing=expenses.filter(e=>e.amount===null||e.amount===undefined),unknown=expenses.filter(e=>expensePaymentState(e)==="unknown");if(missing.length)add("budget-missing","review","Montants à renseigner",missing.length+" dépenses sans montant, hors totaux.","budget",null,missing.length);if(unknown.length)add("budget-payment","review","Paiements à vérifier",unknown.length+" dépenses avec statut de paiement inconnu.","budget",null,unknown.length);
 const links=new Map();for(const e of expenses){if(!e.event_id)continue;links.set(e.event_id,(links.get(e.event_id)||0)+1)}const unlinked=bookings.filter(e=>!links.has(e.id)),duplicate=bookings.filter(e=>(links.get(e.id)||0)>1);if(unlinked.length)add("budget-link","review","Réservations sans dépense liée",unlinked.map(e=>e.title).join(" · "),"budget",null,unlinked.length);if(duplicate.length)add("budget-duplicate","review","Plusieurs dépenses liées à une réservation",duplicate.map(e=>e.title).join(" · ")+". Vérifier si intentionnel.","budget",null,duplicate.length);
 const gateway=profile?.itinerary_draft?.flight_gateway;if(gateway?.returnTransfer)add("return-transfer","review","Retour vers l’aéroport de départ","Le projet prévoit un retour de "+gateway.returnTransfer.from+" vers "+gateway.returnTransfer.to+". Confirmer le trajet, les horaires et les marges de correspondance.","planning");
 const ordered=dated.slice().sort((a,b)=>a.arrival_date.localeCompare(b.arrival_date));const repeated=ordered.filter((s,i)=>i>0&&i<ordered.length-1&&ordered.slice(0,i).some(p=>searchText(p.name)===searchText(s.name)));if(repeated.length)add("repeated-stage","review","Retour intermédiaire vers une destination",repeated.map(s=>s.name).join(" · ")+". Peut être volontaire ; vérifier la pertinence des déplacements.","stages",null,repeated.length);
 return {status:"ok",issues:issues.sort((a,b)=>Number(b.severity==="conflict")-Number(a.severity==="conflict")),checks:{nights,bookings:bookings.length,expenses:expenses.length,profileAvailable:!!profile},verified:false};
}
// Resolution proposals are simulations: never mutate the supplied trip or authorize a reservation.
function tripResolutionOptions(trip,stages,bookings,expenses,profile=null){
 const report=auditTrip(trip,stages,bookings,expenses,profile);if(report.status!=="ok")return {status:"unavailable",options:[]};
 const guidance={"stage-dates":"Compléter les dates à partir des billets et hébergements.","stage-outside":"Comparer les dates des étapes avec les vols aller-retour ; ne pas déplacer une réservation confirmée.","flexible-dates":"Fixer les dates après comparaison des disponibilités.","hotel-dates":"Renseigner les dates d’arrivée et de départ de l’hôtel.","stage-gap":"Vérifier s’il s’agit d’une nuit en transit ou prolonger une étape après contrôle des réservations.","stage-overlap":"Comparer les dates de départ et d’arrivée ; conserver les réservations confirmées et vérifier les nuits communes.","hotel-gap":"Vérifier les nuits en transit et les hébergements déjà réservés hors application avant de rechercher un hôtel.","hotel-pending":"Confirmer auprès de l’hébergement, puis mettre à jour son statut et son tarif.","hotel-overlap":"Vérifier les conditions d’annulation avant toute suppression ou modification.","hotel-location":"Vérifier l’adresse réelle et le rattachement à la bonne étape.","period-unknown":"Compléter les dates du séjour avant de simuler une correction.","booking-dates":"Reprendre les confirmations de réservation pour saisir les dates.","booking-outside":"Vérifier le billet et les dates du voyage ; un départ nocturne peut être intentionnel.","booking-stage":"Identifier la destination correcte sans modifier les réservations confirmées.","transfer-missing":"Comparer les modes de transport, les horaires, le temps porte-à-porte et le prix total.","same-start":"Contrôler la durée, le fuseau horaire et le trajet entre les réservations avant de changer une heure.","budget-missing":"Saisir les tarifs toutes taxes comprises dans leur devise d’origine.","budget-payment":"Vérifier les reçus et acomptes ; ne pas supposer que le montant est payé.","budget-link":"Contrôler les dépenses existantes avant d’en créer une autre.","budget-duplicate":"Comparer les montants et les justificatifs avant de fusionner ou supprimer une ligne.","return-transfer":"Comparer les trajets vers l’aéroport de retour et prévoir une marge ; envisager une nuit proche si nécessaire.","repeated-stage":"Comparer un ordre alternatif, sans modifier les billets et hébergements confirmés."};
 const options=report.issues.map(i=>({code:i.code,action:guidance[i.code]||"Vérifier les informations enregistrées.",drafts:[]}));const byCode=code=>options.find(x=>x.code===code);
 const validStage=s=>validDate(s.arrival_date)&&validDate(s.departure_date)&&s.arrival_date<s.departure_date;
 const dated=stages.filter(validStage),bounds=tripDateBounds(trip,profile),range=bounds?.mode==="exact"?{start:bounds.preferredStart,end:bounds.preferredEnd}:plannedDayRange(trip,stages);
 const addDraft=(code,draft)=>{const option=byCode(code);if(!option||option.drafts.length>=12)return;const id="audit-preview:"+code+":"+draft.destinationId+":"+draft.day;const fake={id,kind:draft.category,title:draft.title,day:draft.day,end_day:draft.endDay||null,destination_id:draft.destinationId,confidence:"pending"};const next=auditTrip(trip,stages,[...bookings,fake],[...expenses,{event_id:id,amount:null,paid_amount:null,currency:draft.currency}],profile);const before=report.issues.find(i=>i.code===code)?.count||0,after=next.issues.find(i=>i.code===code)?.count||0;if(after>=before)return;option.drafts.push({...draft,kind:"audit-draft",issueCode:code,preview:{before,after,addedBookings:1,amount:null,currency:draft.currency,confirmed:false},verified:false})};
 if(byCode("hotel-gap")&&range&&report.checks.nights.total>0){const hotels=bookings.filter(e=>e.kind==="hotel");let run=null;const flush=()=>{if(run){addDraft("hotel-gap",{category:"hotel",destinationId:run.stage.id,day:run.start,endDay:run.end,title:("Hébergement à rechercher — "+run.stage.name).slice(0,160),currency:run.stage.currency||trip.currency||null,notes:"Brouillon issu du diagnostic. Vérifier les nuits en transit, disponibilités, taxes et conditions avant réservation."});run=null}};
  for(let n=0;n<report.checks.nights.total;n++){const day=shift(range.start,n),active=dated.filter(s=>s.arrival_date<=day&&day<s.departure_date),covered=hotels.some(h=>validDate(h.day)&&validDate(h.end_day)&&h.day<=day&&day<h.end_day);if(active.length!==1||covered){flush();continue}const stage=active[0];if(run&&run.stage.id!==stage.id)flush();if(!run)run={stage,start:day,end:shift(day,1)};else run.end=shift(day,1)}flush();}
 if(byCode("transfer-missing")){for(const to of dated){const from=dated.filter(s=>s.id!==to.id&&s.departure_date===to.arrival_date);if(from.length!==1||dated.filter(s=>s.arrival_date===to.arrival_date).length!==1||bookings.some(e=>e.kind==="transport"&&validDate(e.day)&&e.day<=to.arrival_date&&(e.end_day||e.day)>=to.arrival_date))continue;if(!bounds||to.arrival_date<bounds.min||to.arrival_date>bounds.max)continue;addDraft("transfer-missing",{category:"transport",destinationId:to.id,day:to.arrival_date,endDay:null,title:("Transfert à rechercher — "+from[0].name+" → "+to.name).slice(0,160),currency:to.currency||trip.currency||null,notes:"Brouillon issu du diagnostic. Comparer les modes, horaires, correspondances et prix avant réservation."})}}
 return {status:"ok",options,verified:false};
}
// Compare hypothetical allocations for the same trip window; never materialize or persist a scenario.
function scenarioContext(trip,stages){
 if(!Array.isArray(stages)||!stages.length||stages.length>12||stages.some(s=>!s.id||!validDate(s.arrival_date)||!validDate(s.departure_date)||s.arrival_date>=s.departure_date)||new Set(stages.map(s=>s.id)).size!==stages.length)return null;
 const bounds=tripDateBounds(trip),ordered=stages.slice().sort((a,b)=>a.arrival_date.localeCompare(b.arrival_date));if(!bounds||ordered.some((s,i)=>i>0&&ordered[i-1].departure_date!==s.arrival_date))return null;
 const start=ordered[0].arrival_date,end=ordered.at(-1).departure_date,nights=days(start,end);if(start<bounds.min||end>bounds.max||nights<1||nights>365||bounds.mode==="exact"&&(start!==bounds.preferredStart||end!==bounds.preferredEnd))return null;
 return {start,end,nights,stages:ordered};
}
function compareTripScenario(trip,stages,bookings,expenses,profile,raw){
 const c=scenarioContext(trip,stages);if(!c||!Array.isArray(bookings)||!Array.isArray(expenses))return {status:"unavailable"};
 if(!raw||!Array.isArray(raw.allocations)||raw.allocations.length!==stages.length||raw.allocations.some(a=>!a||typeof a!=="object")||new Set(raw.allocations.map(a=>a.id)).size!==stages.length||raw.allocations.some(a=>!c.stages.some(s=>s.id===a.id)||!Number.isInteger(a.nights)||a.nights<0||a.nights>c.nights)||raw.allocations.reduce((n,a)=>n+a.nights,0)!==c.nights)return {status:"invalid-allocation"};
 const estimate=(v,max)=>v===null||v===undefined||v===""?null:typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=max?v:NaN;
 const amount=estimate(raw.amount,1e9),travelMinutes=estimate(raw.travelMinutes,525600),currency=profile?.budget_currency||trip.currency||null,comfort=raw.comfort||"unknown";
 if(Number.isNaN(amount)||Number.isNaN(travelMinutes)||travelMinutes!==null&&!Number.isInteger(travelMinutes)||amount!==null&&(!/^[A-Z]{3}$/.test(currency||"")||Math.abs(amount*100-Math.round(amount*100))>1e-4)||!["unknown","budget","standard","premium","luxury"].includes(comfort))return {status:"invalid-estimate"};
 let cursor=c.start;const proposed=[];for(const a of raw.allocations){if(!a.nights)continue;const s=c.stages.find(s=>s.id===a.id);proposed.push({...s,arrival_date:cursor,departure_date:shift(cursor,a.nights),position:proposed.length,nights:a.nights});cursor=shift(cursor,a.nights)}
 const routeChanged=proposed.map(s=>s.id).join("|")!==c.stages.map(s=>s.id).join("|"),dateChanged=routeChanged||proposed.some(s=>{const old=c.stages.find(x=>x.id===s.id);return old.arrival_date!==s.arrival_date||old.departure_date!==s.departure_date});
 const affected=[];for(const e of bookings){const s=proposed.find(s=>s.id===e.destination_id);let reason=null;if(dateChanged){if(!validDate(e.day)||!e.destination_id||e.end_day&&!validDate(e.end_day))reason="Date ou étape insuffisante pour vérifier la compatibilité";else if(e.kind==="transport")reason="Trajet à revérifier après changement d’itinéraire";else if(!s||e.day<s.arrival_date||(e.kind==="hotel"?e.day>=s.departure_date:e.day>s.departure_date)||(e.end_day||e.day)>s.departure_date)reason="Réservation hors de la période proposée pour cette étape";else if(e.kind!=="hotel"&&(e.day===s.arrival_date||e.day===s.departure_date))reason="Horaire et transfert à vérifier sur la journée de transition"}if(reason)affected.push({id:e.id,title:e.title,confirmed:e.confidence==="confirmed",reason})}
 const target=({relaxed:4,balanced:3,intense:2,any:3})[profile?.pace]||3,short=proposed.length===1?0:proposed.filter(s=>s.nights<target).length;
 const desired=Array.isArray(profile?.interests)?profile.interests:[],catalog=c.stages.map(s=>({id:s.id,entry:destinationCatalog.find(x=>searchText(x.name)===searchText(s.name))}));
 const matched=desired.filter(t=>proposed.some(s=>catalog.find(x=>x.id===s.id)?.entry?.tags?.includes(t)));
 const linkedIds=new Set(affected.map(e=>e.id)),recordedAtRisk=expenseTotals(expenses.filter(e=>linkedIds.has(e.event_id)));
 const budgetTarget=Number.isFinite(profile?.budget)&&profile.budget>=0&&profile.budget_currency===currency?profile.budget:null;
 const gateway=profile?.itinerary_draft?.flight_gateway;
 return {status:"ok",start:c.start,end:c.end,nights:c.nights,stages:proposed,stageCount:proposed.length,transfers:Math.max(0,proposed.length-1),shortStages:short,paceTarget:target,matchedInterests:matched,interestCoverageKnown:proposed.every(s=>!!catalog.find(x=>x.id===s.id)?.entry),affected,confirmedAffected:affected.filter(x=>x.confirmed).length,recordedAtRisk,estimate:{amount,currency,travelMinutes,comfort,source:"manual",budgetDelta:amount!==null&&budgetTarget!==null?amount-budgetTarget:null},gatewayReview:dateChanged&&!!gateway,dateChanged,verified:false};
}
// Bounded structural alternatives; prices, comfort and real transport durations remain unknown.
function recommendTripScenarios(trip,stages,bookings,expenses,profile,priority=profile?.priority||"balanced"){
 const ctx=scenarioContext(trip,stages);if(!ctx||!Array.isArray(bookings)||!Array.isArray(expenses))return {status:"unavailable",alternatives:[]};
 if(!["balanced","price","experiences","comfort","relaxed"].includes(priority))return {status:"invalid-priority",alternatives:[]};
 const base=ctx.stages.map(s=>({id:s.id,nights:days(s.arrival_date,s.departure_date)})),key=a=>JSON.stringify(a.map(x=>[x.id,x.nights])),seen=new Set([key(base)]),candidates=[];
 const original=compareTripScenario(trip,stages,bookings,expenses,profile,{allocations:base});
 const event=profile?.selected_event||profile?.event_wish, eventDate=event?.date, eventCity=event?.city;
 const eventKnown=validDate(eventDate)&&typeof eventCity==="string"&&eventCity.trim()&&original.stages.some(s=>searchText(s.name)===searchText(eventCity)&&s.arrival_date<eventDate&&eventDate<s.departure_date);
 const preserveEvent=s=>!event||!eventDate||eventKnown&&s.stages.some(x=>searchText(x.name)===searchText(eventCity)&&x.arrival_date<eventDate&&eventDate<x.departure_date);
 const desired=Array.isArray(profile?.interests)?[...new Set(profile.interests)]:[];
 const interestLoss=s=>original.matchedInterests.filter(t=>!s.matchedInterests.includes(t)).length;
 const rank=s=>{const loss=interestLoss(s),weights={balanced:[3,4,4],price:[5,2,2],experiences:[1,3,9],comfort:[4,6,3],relaxed:[5,7,3]}[priority];return s.transfers*weights[0]+s.shortStages*weights[1]+loss*weights[2]};
 function add(a,reason){const k=key(a);if(seen.has(k)||candidates.length>=300)return;seen.add(k);const s=compareTripScenario(trip,stages,bookings,expenses,profile,{allocations:a});if(s.status!=="ok"||!s.dateChanged||!preserveEvent(s))return;const reasons=[reason];if(s.transfers<original.transfers)reasons.push("Moins de changements d’étape");if(s.shortStages<original.shortStages)reasons.push("Moins d’étapes sous la durée souhaitée");if(interestLoss(s))reasons.push("Certaines envies connues ne sont plus couvertes");if(!s.interestCoverageKnown)reasons.push("Catalogue de destinations incomplet");if(s.confirmedAffected)reasons.push("Des réservations confirmées doivent être revérifiées");if(s.gatewayReview)reasons.push("Compatibilité des aéroports à vérifier");candidates.push({allocations:a,scenario:s,reasons,score:rank(s),interestLoss:interestLoss(s)});}
 // Move one or two nights without changing the order or removing endpoint stages.
 for(let i=0;i<base.length;i++)for(let j=0;j<base.length;j++){if(i===j)continue;for(const n of [1,2]){if(base[i].nights<=n)continue;const a=base.map(x=>({...x}));a[i].nights-=n;a[j].nights+=n;add(a,"Redistribution de "+n+" nuit(s)")}}
 // Consolidate one interior stop into an adjacent stop; never remove departure or arrival stages.
 for(let i=1;i<base.length-1;i++)for(const j of [i-1,i+1]){const a=base.map(x=>({...x}));a[j].nights+=a[i].nights;a[i].nights=0;add(a,"Regroupement d’une étape intermédiaire")}
 candidates.sort((a,b)=>a.scenario.confirmedAffected-b.scenario.confirmedAffected||a.scenario.affected.length-b.scenario.affected.length||a.score-b.score||key(a.allocations).localeCompare(key(b.allocations)));
 const useful=candidates.filter(x=>x.scenario.affected.length===0&&x.score<rank(original));const alternatives=[...useful,...candidates.filter(x=>!useful.includes(x))].slice(0,3);
 const recommended=useful.length&&!["price","comfort"].includes(priority)&&useful[0].scenario.interestCoverageKnown&&original.interestCoverageKnown&&!useful[0].scenario.gatewayReview?"alternative":"keep-reference";
 return {status:"ok",priority,alternatives,recommended,referenceScore:rank(original),priceVerified:false,comfortVerified:false,verified:false,limitations:["Comparaison structurelle uniquement : ni tarifs, ni confort réel, ni temps de trajet vérifiés.","Les réservations affectées passent avant le score de préférence.",...(event&&eventDate&&!eventKnown?["Événement daté non localisé avec certitude : alternatives suspendues."]:[])]};
}
// Scope external evidence to the exact selected stage and scenario dates.
function scenarioLocation(stage,location,now=Date.now()){
 if(!stage||!location||location.source!=="GeoNames via Open-Meteo"||!geoPoint(location)||searchText(stage.name)!==searchText(location.name)||stage.timezone!==location.timezone||location.currency&&stage.currency!==location.currency)return null;
 const seen=Date.parse(location.observedAt);if(!Number.isFinite(seen)||seen>now+60000||now-seen>86400000)return null;
 return {...location};
}
function scenarioEvidence(scenario,records={},routes=[],now=Date.now()){
 if(scenario?.status!=="ok"||!Array.isArray(scenario.stages)||scenario.stages.length<1||scenario.stages.length>12||!Array.isArray(routes))return {status:"unavailable"};
 const stages=scenario.stages.map(s=>{const r=records[s.id]||{},location=scenarioLocation(s,r.location,now),country=location?advisoryCountry(location):null,season=location?normalizeSeasonalContext(r.season,location):null,advice=assessTravelAdvice(r.advice,country,now),months=new Set();if(validDate(s.arrival_date)&&validDate(s.departure_date)&&days(s.arrival_date,s.departure_date)<=365){for(let i=0;i<days(s.arrival_date,s.departure_date);i++)months.add(Number(shift(s.arrival_date,i).slice(5,7)))}return {id:s.id,name:s.name,location,season:season?{source:season.source,from:season.from,to:season.to,months:season.months.filter(m=>months.has(m.month))}:null,advice};});
 const legs=stages.slice(1).map((s,i)=>{const a=stages[i],from=a.location,to=s.location,raw=routes.find(r=>r.fromId===a.id&&r.toId===s.id),route=from&&to&&raw?normalizeRoadRoute(raw.payload,from,to,now):null;return {from:a.name,to:s.name,route}});
 const roadComplete=legs.length>0&&legs.every(l=>l.route),severe=stages.some(s=>["avoid-country","essential-country"].includes(s.advice.level)),review=stages.some(s=>s.advice.requiresReview);
 return {status:"ok",stages,legs,roadComplete,roadMinutes:roadComplete?legs.reduce((n,l)=>n+l.route.minutes,0):null,severe,review,coverage:{locations:stages.filter(s=>s.location).length,climate:stages.filter(s=>s.season&&s.season.months.length).length,advice:stages.filter(s=>s.advice.level!=="unknown").length,roads:legs.filter(l=>l.route).length,stageCount:stages.length,legCount:legs.length},priceStatus:"not-configured",availabilityStatus:"unverified",verified:false};
}
// Manual cost research must distinguish a known subtotal from a full-trip estimate.
function scenarioCostBreakdown(raw,currency){
 if(!raw||typeof raw!=="object"||Array.isArray(raw)||!/^[A-Z]{3}$/.test(currency||"")||Object.keys(raw).some(k=>!costSlots.some(([id])=>id===k)))return {status:"invalid"};
 const slots=[];let cents=0;for(const [id,label] of costSlots){const amount=raw[id];if(amount===undefined||amount===null||amount===""){slots.push({id,label,amount:null});continue}if(typeof amount!=="number"||!Number.isFinite(amount)||amount<0||amount>1e9||Math.abs(amount*100-Math.round(amount*100))>1e-4)return {status:"invalid"};cents+=Math.round(amount*100);slots.push({id,label,amount})}
 if(cents>1e11)return {status:"invalid"};const missing=slots.filter(s=>s.amount===null).map(s=>s.id);return {status:"ok",slots,currency,missing,subtotal:cents/100,total:missing.length?null:cents/100,complete:!missing.length,source:"manual",verified:false};
}
// Local snapshots contain only scenario inputs, not bookings, source records or credentials.
function scenarioSnapshotContext(trip,stages,profile){const c=scenarioContext(trip,stages);if(!c||typeof trip.id!=="string"||!trip.id)return null;return JSON.stringify([trip.id,c.start,c.end,profile?.adults??null,profile?.children??null,profile?.budget_currency||trip.currency||null,c.stages.map(s=>[s.id,s.arrival_date,s.departure_date,s.timezone||null,s.currency||null])])}
function makeScenarioSnapshot(trip,stages,bookings,expenses,profile,scenarios){const context=scenarioSnapshotContext(trip,stages,profile);if(!context||!Array.isArray(scenarios)||scenarios.length>3)return null;const rows=[];for(const s of scenarios){if(s?.status!=="ok"||!Array.isArray(s.stages)||!s.estimate)return null;const allocations=[...s.stages.map(x=>({id:x.id,nights:x.nights})),...stages.filter(x=>!s.stages.some(y=>y.id===x.id)).map(x=>({id:x.id,nights:0}))],raw={allocations,amount:s.estimate.amount,travelMinutes:s.estimate.travelMinutes,comfort:s.estimate.comfort};if(compareTripScenario(trip,stages,bookings,expenses,profile,raw).status!=="ok")return null;rows.push(raw)}return {version:1,context,rows}}
function restoreScenarioSnapshot(snapshot,trip,stages,bookings,expenses,profile){const context=scenarioSnapshotContext(trip,stages,profile);if(!snapshot||snapshot.version!==1||!Array.isArray(snapshot.rows)||snapshot.rows.length>3||!context)return {status:"invalid",scenarios:[]};if(snapshot.context!==context)return {status:"stale",scenarios:[]};const scenarios=snapshot.rows.map(raw=>compareTripScenario(trip,stages,bookings,expenses,profile,raw));if(scenarios.some(s=>s.status!=="ok"))return {status:"invalid",scenarios:[]};return {status:"ok",scenarios}}
// Shared chronological scale, keyed by destination identity, not scenario order.
function scenarioVisualComparison(reference,alternatives=[]){
 if(reference?.status!=="ok"||!Array.isArray(alternatives)||alternatives.length>3||!validDate(reference.start)||!validDate(reference.end)||!Number.isInteger(reference.nights)||reference.nights<1||reference.nights>365||days(reference.start,reference.end)!==reference.nights||!Array.isArray(reference.stages)||reference.stages.length<1||reference.stages.length>12||new Set(reference.stages.map(s=>s.id)).size!==reference.stages.length)return {status:"invalid"};
 const legend=reference.stages.map((s,i)=>({id:s.id,name:s.name,color:i})),rows=[];for(const [i,s] of [reference,...alternatives].entries()){
  if(s?.status!=="ok"||s.start!==reference.start||s.end!==reference.end||s.nights!==reference.nights||!Array.isArray(s.stages)||!s.stages.length||new Set(s.stages.map(x=>x.id)).size!==s.stages.length)return {status:"invalid"};
  let cursor=0;const segments=[];for(const x of s.stages){const l=legend.find(y=>y.id===x.id);if(!l||!Number.isInteger(x.nights)||x.nights<1||x.arrival_date!==shift(s.start,cursor)||x.departure_date!==shift(s.start,cursor+x.nights))return {status:"invalid"};segments.push({...l,offset:cursor,nights:x.nights,start:x.arrival_date,end:x.departure_date});cursor+=x.nights}if(cursor!==reference.nights)return {status:"invalid"};
  rows.push({index:i,segments,transfers:s.transfers,transferDelta:s.transfers-reference.transfers,shortStages:s.shortStages,affected:s.affected.length,confirmedAffected:s.confirmedAffected,amount:i===0?null:s.estimate.amount,currency:s.estimate.currency,travelMinutes:i===0?null:s.estimate.travelMinutes,comfort:i===0?"unknown":s.estimate.comfort});
 }
 return {status:"ok",start:reference.start,end:reference.end,nights:reference.nights,legend,rows,verified:false};
}
// V20.53 — Forecast only on the provider's 16-day horizon, in the destination timezone.
function forecastLocation(stage,location,now=Date.now()){if(scenarioLocation(stage,location,now))return true;if(!stage||!geoPoint(location)||cityIdentity(stage.name)!==cityIdentity(location.name)||stage.timezone!==location.timezone)return false;const known=exactCity({name:stage.name,timezone:stage.timezone,currency:stage.currency});return !!known&&known.countryCode===location.countryCode&&geoDistance(known,location)<2}
function forecastWindow(stage,location,now=Date.now()){
 if(!forecastLocation(stage,location,now)||!validDate(stage.arrival_date)||!validDate(stage.departure_date)||stage.arrival_date>=stage.departure_date)return null;
 let today;try{const p=new Intl.DateTimeFormat("en-CA",{timeZone:location.timezone,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(now)),get=k=>p.find(x=>x.type===k)?.value;today=get("year")+"-"+get("month")+"-"+get("day")}catch{return null}
 if(!validDate(today))return null;const start=stage.arrival_date>today?stage.arrival_date:today,end=stage.departure_date<shift(today,16)?stage.departure_date:shift(today,16);return {today,start,end,available:start<end};
}
function forecastRequest(stage,location,now=Date.now()){
 const window=forecastWindow(stage,location,now);if(!window?.available)return null;
 const q=new URLSearchParams({latitude:String(location.latitude),longitude:String(location.longitude),timezone:location.timezone,forecast_days:"16",daily:"temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code"});
 return {url:"https://api.open-meteo.com/v1/forecast?"+q.toString(),window,latitude:location.latitude,longitude:location.longitude,timezone:location.timezone};
}
function normalizeScenarioForecast(raw,stage,location,observedAt,now=Date.now()){
 const w=forecastWindow(stage,location,now),d=raw?.daily,u=raw?.daily_units,stamp=Date.parse(observedAt);if(!w?.available||!Number.isFinite(stamp)||stamp>now+60000||now-stamp>3600000||!geoPoint(raw)||geoDistance(raw,location)>100||raw.timezone!==location.timezone||!d||!u||u.temperature_2m_max!=="°C"||u.temperature_2m_min!=="°C"||u.precipitation_probability_max!=="%"||!Array.isArray(d.time)||d.time.length<1||d.time.length>16)return null;
 const keys=["temperature_2m_max","temperature_2m_min","precipitation_probability_max","weather_code"];if(keys.some(k=>!Array.isArray(d[k])||d[k].length!==d.time.length)||new Set(d.time).size!==d.time.length)return null;
 const daysOut=[];for(let i=0;i<d.time.length;i++){const day=d.time[i],hi=d.temperature_2m_max[i],lo=d.temperature_2m_min[i],rain=d.precipitation_probability_max[i],code=d.weather_code[i];if(!validDate(day)||day<w.today||day>=shift(w.today,16)||i&&day!==shift(d.time[i-1],1))return null;if(day<w.start||day>=w.end)continue;if(![hi,lo,rain,code].every(Number.isFinite)||hi<lo||lo< -100||hi>70||rain<0||rain>100||!Number.isInteger(code)||code<0||code>99)continue;daysOut.push({day,high:hi,low:lo,rain,code})}
 return {source:"Open-Meteo",observedAt,days:daysOut,complete:daysOut.length===days(w.start,w.end),verified:false};
}
// V20.54 — public, user-initiated research only, not a supplier quote.
function scenarioResearchLinks(scenario,profile,records={}){
 if(scenario?.status!=="ok"||!Array.isArray(scenario.stages)||scenario.stages.length<1||scenario.stages.length>12)return [];
 const adults=profile?.adults,children=profile?.children,party=Number.isInteger(adults)&&adults>=1&&adults<=20&&children===0;
 const name=s=>{const loc=scenarioLocation(s,records[s.id]?.location);return loc?[loc.name,loc.region,loc.country].filter(Boolean).join(", "):null},clean=x=>typeof x==="string"&&x.trim().length>0&&x.length<=160&&!/[\x00-\x1f<>]/.test(x)?x.trim():null;
 const rows=[];for(const s of scenario.stages){const n=name(s);if(!n||!validDate(s.arrival_date)||!validDate(s.departure_date)||s.arrival_date>=s.departure_date)continue;if(party){const q=new URLSearchParams({ss:n,checkin:s.arrival_date,checkout:s.departure_date,group_adults:String(adults),group_children:"0",no_rooms:"1"});rows.push({kind:"hotel",title:"Hébergements — "+s.name,url:"https://www.booking.com/searchresults.html?"+q.toString(),note:"Une chambre par défaut ; vérifie l’occupation et les conditions."})}else{const q=new URLSearchParams({q:n+" hébergements "+s.arrival_date+" "+s.departure_date});rows.push({kind:"hotel",title:"Hébergements — "+s.name,url:"https://www.google.com/search?"+q.toString(),note:"Voyageurs/chambres/âges à préciser sur le site."})}}
 for(let i=1;i<scenario.stages.length;i++){const a=scenario.stages[i-1],b=scenario.stages[i],from=name(a),to=name(b);if(!from||!to||!validDate(b.arrival_date))continue;const q=new URLSearchParams({q:from+" vers "+to+" transport "+b.arrival_date});rows.push({kind:"transport",title:a.name+" → "+b.name,url:"https://www.google.com/search?"+q.toString(),note:"Recherche de modes et horaires ; aucun résultat confirmé."})}
 const origin=clean(profile?.origin),first=name(scenario.stages[0]),last=name(scenario.stages.at(-1));if(origin&&first&&last&&validDate(scenario.start)&&validDate(scenario.end)){const q=new URLSearchParams({q:"vols "+origin+" "+first+" "+scenario.start+" retour "+last+" "+origin+" "+scenario.end+" comparer aller-retour même aéroport"});rows.push({kind:"flight",title:"Vols internationaux",url:"https://www.google.com/search?"+q.toString(),note:"Comparer aller-retour et multi-destinations, sans présumer du meilleur prix."})}return rows.filter(r=>r.url.length<=2000);
}
// V20.55 — curated public photographs retained from the approved V19.19 reference.
const scenarioPhotos={"abou dabi":{"name":"Abou Dabi · Corniche et skyline","url":"https://upload.wikimedia.org/wikipedia/commons/8/87/Skyline_Abu_Dhabi.jpg","file":"https://commons.wikimedia.org/wiki/File:Skyline_Abu_Dhabi.jpg","author":"Kimmyuandooo","license":"CC BY-SA 3.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/3.0/","local":"photos/abou-dabi.jpg","alternatives":["https://upload.wikimedia.org/wikipedia/commons/8/87/Skyline_Abu_Dhabi.jpg"]},"ajman":{"name":"Ajman · plage","url":"https://upload.wikimedia.org/wikipedia/commons/2/2b/Ajman_beach_view.jpg","file":"https://commons.wikimedia.org/wiki/File:Ajman_beach_view.jpg","author":"Abdul Shafeek Alayan","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","local":"photos/ajman.jpg","alternatives":["https://upload.wikimedia.org/wikipedia/commons/2/2b/Ajman_beach_view.jpg"]},"las vegas":{"name":"Bellagio, Las Vegas","url":"https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Bellagio_Las_Vegas.jpg/1280px-Bellagio_Las_Vegas.jpg","file":"https://commons.wikimedia.org/wiki/File:Bellagio_Las_Vegas.jpg","author":"Clément Bardot","license":"CC BY-SA 3.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/3.0/","local":"photos/las-vegas.jpg","alternatives":["https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Bellagio_Las_Vegas.jpg/1280px-Bellagio_Las_Vegas.jpg","https://upload.wikimedia.org/wikipedia/commons/2/2a/Bellagio_Las_Vegas.jpg"]},"khao yai":{"name":"Haew Suwat Waterfall","url":"https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dc/Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg/960px-Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg","file":"https://commons.wikimedia.org/wiki/File:Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg","author":"Vyacheslav Argenberg","license":"CC BY 4.0","licenseUrl":"https://creativecommons.org/licenses/by/4.0/","local":"photos/khao-yai.jpg","alternatives":["https://upload.wikimedia.org/wikipedia/commons/thumb/d/dc/Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg/960px-Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg","https://upload.wikimedia.org/wikipedia/commons/thumb/d/dc/Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg/800px-Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg","https://upload.wikimedia.org/wikipedia/commons/thumb/d/dc/Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg/330px-Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg","https://upload.wikimedia.org/wikipedia/commons/d/dc/Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg","https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dc/Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg/960px-Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg"]},"mae kampong":{"name":"Mae Kampong","url":"https://thumb.wikimedia.org/wikipedia/commons/thumb/0/09/%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg/960px-%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg","file":"https://commons.wikimedia.org/wiki/File:%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg","author":"Zeuzcloud8","license":"CC BY 4.0","licenseUrl":"https://creativecommons.org/licenses/by/4.0/","local":"photos/mae-kampong.jpg","alternatives":["https://upload.wikimedia.org/wikipedia/commons/thumb/0/09/%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg/960px-%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg","https://upload.wikimedia.org/wikipedia/commons/thumb/0/09/%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg/800px-%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg","https://upload.wikimedia.org/wikipedia/commons/thumb/0/09/%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg/330px-%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg","https://upload.wikimedia.org/wikipedia/commons/0/09/%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg","https://thumb.wikimedia.org/wikipedia/commons/thumb/0/09/%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg/960px-%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg"]},"chiang mai":{"name":"Wat Lok Moli","url":"https://thumb.wikimedia.org/wikipedia/commons/thumb/d/de/Wat_Lok_Moli.jpg/960px-Wat_Lok_Moli.jpg","file":"https://commons.wikimedia.org/wiki/File:Wat_Lok_Moli.jpg","author":"Christophe95","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","local":"photos/chiang-mai.jpg","alternatives":["https://upload.wikimedia.org/wikipedia/commons/thumb/d/de/Wat_Lok_Moli.jpg/960px-Wat_Lok_Moli.jpg","https://upload.wikimedia.org/wikipedia/commons/thumb/d/de/Wat_Lok_Moli.jpg/800px-Wat_Lok_Moli.jpg","https://upload.wikimedia.org/wikipedia/commons/thumb/d/de/Wat_Lok_Moli.jpg/330px-Wat_Lok_Moli.jpg","https://upload.wikimedia.org/wikipedia/commons/d/de/Wat_Lok_Moli.jpg","https://thumb.wikimedia.org/wikipedia/commons/thumb/d/de/Wat_Lok_Moli.jpg/960px-Wat_Lok_Moli.jpg"]},"koh lanta":{"name":"Mu Ko Lanta Lighthouse","url":"https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0b/Mu_Ko_Lanta_National_Park.jpg/960px-Mu_Ko_Lanta_National_Park.jpg","file":"https://commons.wikimedia.org/wiki/File:Mu_Ko_Lanta_National_Park.jpg","author":"Kritchayathorn","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","local":"photos/koh-lanta.jpg","alternatives":["https://upload.wikimedia.org/wikipedia/commons/thumb/0/0b/Mu_Ko_Lanta_National_Park.jpg/960px-Mu_Ko_Lanta_National_Park.jpg","https://upload.wikimedia.org/wikipedia/commons/thumb/0/0b/Mu_Ko_Lanta_National_Park.jpg/800px-Mu_Ko_Lanta_National_Park.jpg","https://upload.wikimedia.org/wikipedia/commons/thumb/0/0b/Mu_Ko_Lanta_National_Park.jpg/330px-Mu_Ko_Lanta_National_Park.jpg","https://upload.wikimedia.org/wikipedia/commons/0/0b/Mu_Ko_Lanta_National_Park.jpg","https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0b/Mu_Ko_Lanta_National_Park.jpg/960px-Mu_Ko_Lanta_National_Park.jpg"]},"bangkok":{"name":"Wat Yan Nawa","url":"https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d3/Wat_Yan_Nawa.jpg/960px-Wat_Yan_Nawa.jpg","file":"https://commons.wikimedia.org/wiki/File:Wat_Yan_Nawa.jpg","author":"Uthen Smantai","license":"CC BY-SA 3.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/3.0/","local":"photos/bangkok.jpg","alternatives":["https://upload.wikimedia.org/wikipedia/commons/thumb/d/d3/Wat_Yan_Nawa.jpg/960px-Wat_Yan_Nawa.jpg","https://upload.wikimedia.org/wikipedia/commons/thumb/d/d3/Wat_Yan_Nawa.jpg/800px-Wat_Yan_Nawa.jpg","https://upload.wikimedia.org/wikipedia/commons/thumb/d/d3/Wat_Yan_Nawa.jpg/330px-Wat_Yan_Nawa.jpg","https://upload.wikimedia.org/wikipedia/commons/d/d3/Wat_Yan_Nawa.jpg","https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d3/Wat_Yan_Nawa.jpg/960px-Wat_Yan_Nawa.jpg"]},"thailande":{"name":"Baie de Phang Nga · Thaïlande","url":"https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/Pang_Nga_bay.jpg/1280px-Pang_Nga_bay.jpg","file":"https://commons.wikimedia.org/wiki/File:Pang_Nga_bay.jpg","author":"Stéphane Bidouze","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","hero":true,"local":"photos/thailande.jpg","alternatives":["https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/Pang_Nga_bay.jpg/1280px-Pang_Nga_bay.jpg","https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/Pang_Nga_bay.jpg/960px-Pang_Nga_bay.jpg","https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/Pang_Nga_bay.jpg/800px-Pang_Nga_bay.jpg","https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/Pang_Nga_bay.jpg/330px-Pang_Nga_bay.jpg","https://upload.wikimedia.org/wikipedia/commons/1/1d/Pang_Nga_bay.jpg"]},"marrakech":{"name":"Mosquée de la Koutoubia, Marrakech","author":"JihaneJoypaul","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","file":"https://commons.wikimedia.org/wiki/File:Marrakech,_La_Koutoubia.jpg","local":"photos/marrakech.jpg","alternatives":[]},"lisbonne":{"name":"Praça do Comércio, Lisbonne","author":"Koshelyev","license":"CC BY-SA 3.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/3.0/","file":"https://commons.wikimedia.org/wiki/File:Lisboa,_Pra%C3%A7a_do_Com%C3%A9rcio.jpg","local":"photos/lisbonne.jpg","alternatives":[]},"egypte":{"name":"Pyramides de Gizeh, Égypte","author":"BudapestPhotographer","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","file":"https://commons.wikimedia.org/wiki/File:GizaPyramids.jpg","local":"photos/egypte.jpg","alternatives":[]},"espagne":{"name":"Plaza de España à Séville, Espagne","author":"Kerberosmansour","license":"CC0 1.0","licenseUrl":"https://creativecommons.org/publicdomain/zero/1.0/","file":"https://commons.wikimedia.org/wiki/File:Plaza_de_Espa%C3%B1a_(Seville).jpg","local":"photos/espagne.jpg","alternatives":[]},"san sebastian":{"name":"Baie de La Concha · San Sebastián","url":"https://upload.wikimedia.org/wikipedia/commons/thumb/2/2d/Vista_-_Playa_de_la_Concha_-_San_Sebastian_01.jpg/1280px-Vista_-_Playa_de_la_Concha_-_San_Sebastian_01.jpg","file":"https://commons.wikimedia.org/wiki/File:Vista_-_Playa_de_la_Concha_-_San_Sebastian_01.jpg","author":"Javier Pérez Montes","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","local":"photos/san-sebastian.jpg","alternatives":["https://upload.wikimedia.org/wikipedia/commons/thumb/2/2d/Vista_-_Playa_de_la_Concha_-_San_Sebastian_01.jpg/1280px-Vista_-_Playa_de_la_Concha_-_San_Sebastian_01.jpg","https://upload.wikimedia.org/wikipedia/commons/thumb/2/2d/Vista_-_Playa_de_la_Concha_-_San_Sebastian_01.jpg/960px-Vista_-_Playa_de_la_Concha_-_San_Sebastian_01.jpg","https://upload.wikimedia.org/wikipedia/commons/2/2d/Vista_-_Playa_de_la_Concha_-_San_Sebastian_01.jpg"]},"florence":{"name":"Florence · Duomo au coucher du soleil","url":"https://upload.wikimedia.org/wikipedia/commons/thumb/8/84/Florence_Duomo_from_Piazzale_Michelangelo_04_2024_6980.jpg/1280px-Florence_Duomo_from_Piazzale_Michelangelo_04_2024_6980.jpg","file":"https://commons.wikimedia.org/wiki/File:Florence_Duomo_from_Piazzale_Michelangelo_04_2024_6980.jpg","author":"Mario Roberto Duran Ortiz (Mariordo)","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","local":"photos/florence.jpg","alternatives":["https://upload.wikimedia.org/wikipedia/commons/thumb/8/84/Florence_Duomo_from_Piazzale_Michelangelo_04_2024_6980.jpg/1280px-Florence_Duomo_from_Piazzale_Michelangelo_04_2024_6980.jpg","https://upload.wikimedia.org/wikipedia/commons/thumb/8/84/Florence_Duomo_from_Piazzale_Michelangelo_04_2024_6980.jpg/960px-Florence_Duomo_from_Piazzale_Michelangelo_04_2024_6980.jpg","https://upload.wikimedia.org/wikipedia/commons/8/84/Florence_Duomo_from_Piazzale_Michelangelo_04_2024_6980.jpg"]},"dubai":{"name":"Dubaï · Skyline au coucher du soleil","url":"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d6/Dubai_skyline_at_sunset.jpg/1280px-Dubai_skyline_at_sunset.jpg","file":"https://commons.wikimedia.org/wiki/File:Dubai_skyline_at_sunset.jpg","author":"Murtblackberry","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","local":"photos/dubai.jpg","alternatives":["https://upload.wikimedia.org/wikipedia/commons/thumb/d/d6/Dubai_skyline_at_sunset.jpg/1280px-Dubai_skyline_at_sunset.jpg","https://upload.wikimedia.org/wikipedia/commons/thumb/d/d6/Dubai_skyline_at_sunset.jpg/960px-Dubai_skyline_at_sunset.jpg","https://upload.wikimedia.org/wikipedia/commons/d/d6/Dubai_skyline_at_sunset.jpg"]}};
function destinationPhoto(name){const normalized=searchText(cityBase(name));const aliases={"abu dhabi":"abou dabi","abou dhabi":"abou dabi",donostia:"san sebastian","san sebastian, espagne":"san sebastian",firenze:"florence","florence, italie":"florence","dubai, emirats arabes unis":"dubai","las vegas, nevada":"las vegas","las vegas, usa":"las vegas","las vegas, etats unis":"las vegas","las vegas, etats-unis":"las vegas",marrakesh:"marrakech","marrakech, maroc":"marrakech",lisbon:"lisbonne",lisboa:"lisbonne","lisbonne, portugal":"lisbonne",egypt:"egypte",spain:"espagne",thailand:"thailande","thailande 2027":"thailande","ko lanta":"koh lanta","koh lanta, thailande":"koh lanta","chiang mai, thailande":"chiang mai","bangkok, thailande":"bangkok","khao yai, thailande":"khao yai","mae kampong, thailande":"mae kampong"};const key=Object.hasOwn(aliases,normalized)?aliases[normalized]:normalized;return Object.hasOwn(scenarioPhotos,key)?{...scenarioPhotos[key],alternatives:scenarioPhotos[key].alternatives.slice()}:null}
function photoCandidates(photo){if(!photo||typeof photo.local!=="string"||!/^photos\/[a-z-]+\.jpg$/.test(photo.local)||!Array.isArray(photo.alternatives))return [];return [...new Set([photo.local,...photo.alternatives.filter(u=>typeof u==="string"&&/^https:\/\/(upload|thumb)\.wikimedia\.org\/wikipedia\/commons\//.test(u))])].slice(0,8)}
// Geographic Web Mercator projection for a real raster basemap, not a fabricated background.
function explorerProject(p,z){if(!geoPoint(p)||!Number.isInteger(z)||z<2||z>17||Math.abs(p.latitude)>85.05112878)return null;const size=256*2**z,rad=p.latitude*Math.PI/180;return {x:(p.longitude+180)/360*size,y:(1-Math.asinh(Math.tan(rad))/Math.PI)/2*size}}
function explorerUnproject(x,y,z){if(![x,y].every(Number.isFinite)||!Number.isInteger(z)||z<2||z>17)return null;const size=256*2**z;return {longitude:((x%size+size)%size)/size*360-180,latitude:Math.atan(Math.sinh(Math.PI*(1-2*Math.max(0,Math.min(size,y))/size)))*180/Math.PI}}
function explorerVisibleTiles(center,z,width,height){const p=explorerProject(center,z);if(!p||![width,height].every(x=>Number.isFinite(x)&&x>0&&x<=1600))return [];const n=2**z,rows=[];for(let y=Math.floor((p.y-height/2)/256);y<=Math.floor((p.y+height/2-0.01)/256);y++)for(let x=Math.floor((p.x-width/2)/256);x<=Math.floor((p.x+width/2-0.01)/256);x++){if(y<0||y>=n)continue;const wrapped=(x%n+n)%n;rows.push({key:z+"/"+wrapped+"/"+y,x:x*256-p.x+width/2,y:y*256-p.y+height/2,url:"https://tile.openstreetmap.org/"+z+"/"+wrapped+"/"+y+".png"})}return rows}
function explorerCandidates(location,lists){if(!geoPoint(location)||!Array.isArray(lists))return [];return mergePlaceCandidates(...lists).filter(p=>geoPoint(p)&&Math.abs(p.latitude)<=85.05112878&&placeEvidence(p).length&&typeof p.id==="string"&&geoDistance(location,p)<=10.1).slice(0,60)}
// Reference FX rate only; cached values never masquerade as fresh quotes.
function fxCurrency(value){const s=typeof value==="string"?value.trim().toUpperCase():"";return /^[A-Z]{3}$/.test(s)?s:null}
function normalizeReferenceRate(raw,currency,observedAt,now=Date.now()){const quote=fxCurrency(currency),stamp=Date.parse(observedAt),today=new Date(now).toISOString().slice(0,10);if(!quote||!Number.isFinite(stamp)||stamp>now+60000||!raw||raw.base!=="EUR"||raw.quote!==quote||!validDate(raw.date)||raw.date>today||raw.date>new Date(stamp).toISOString().slice(0,10)||!Number.isFinite(raw.rate)||raw.rate<=0||raw.rate>1e12)return null;return {base:"EUR",quote,rate:raw.rate,date:raw.date,observedAt,source:"Frankfurter",stale:now-stamp>86400000||days(raw.date,today)>4}}
function referenceConversion(amount,rate,direction){if(typeof amount!=="number"||!Number.isFinite(amount)||amount<0||amount>1e12||!Number.isFinite(rate)||rate<=0||!["eur","foreign"].includes(direction))return null;const v=direction==="eur"?amount*rate:amount/rate;return Number.isFinite(v)&&v<=1e15?v:null}
// Home is a read-only projection of actual trip dates and bookings.
function homeLocalDay(zone,now=Date.now()){if(typeof zone!=="string"||!zone||!Number.isFinite(now))return null;try{const p=new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(now)),get=k=>p.find(x=>x.type===k)?.value,d=get("year")+"-"+get("month")+"-"+get("day");return validDate(d)?d:null}catch{return null}}
function tripHomeSummary(trip,stages,bookings,now=Date.now(),profile=null){
 const today=homeLocalDay(trip?.timezone,now),bounds=tripDateBounds(trip||{}),known=Array.isArray(bookings),rows=known?bookings:[],ordered=(Array.isArray(stages)?stages:[]).slice().sort((a,b)=>(a.arrival_date||"9999").localeCompare(b.arrival_date||"9999")||(a.position||0)-(b.position||0));const dated=ordered.filter(s=>validDate(s.arrival_date)&&validDate(s.departure_date)&&s.arrival_date<s.departure_date),range=bounds?.mode==="exact"?{start:bounds.preferredStart,end:bounds.preferredEnd}:null;const phase=!today||!range?"undetermined":today<range.start?"prepare":today>range.end?"complete":"stay",active=today?dated.filter(s=>{const local=homeLocalDay(s.timezone,now);return local&&s.arrival_date<=local&&local<s.departure_date}):[],next=dated.find(s=>today&&s.arrival_date>today)||null;
 const hotels=rows.filter(e=>e.kind==="hotel"&&validDate(e.day)&&reservationDateStatus(trip,e.day,e.end_day,profile)!=="outside").sort((a,b)=>a.day.localeCompare(b.day)||String(a.id).localeCompare(String(b.id)));const nextHotel=today?hotels.find(e=>{const s=ordered.find(x=>x.id===e.destination_id),local=homeLocalDay(s?.timezone||trip.timezone,now);return local&&e.day>=local})||null:null;
 const todayEvents=phase==="stay"?rows.filter(e=>{const s=ordered.find(x=>x.id===e.destination_id),local=homeLocalDay(s?.timezone||trip.timezone,now);return local&&validDate(e.day)&&e.day<=local&&(!validDate(e.end_day)?e.day===local:e.kind==="hotel"?local<e.end_day:local<=e.end_day)}).sort((a,b)=>(a.local_time||"99").localeCompare(b.local_time||"99")):[];
 return {today,phase,daysUntil:phase==="prepare"?days(today,range.start):null,dayNumber:phase==="stay"?days(range.start,today)+1:null,active,next,nextHotel,todayEvents,stages:ordered,bookingCount:known?rows.length:null,pending:known?rows.filter(e=>e.confidence!=="confirmed").length:null,range,verified:false};
}
// V20.60: preserve checkout and multi-day events without inventing time or duration.
function planningDayView(stages,bookings,date){
 if(!validDate(date)||!Array.isArray(stages)||!Array.isArray(bookings))return null;
 const active=stages.filter(s=>validDate(s.arrival_date)&&validDate(s.departure_date)&&s.arrival_date<=date&&date<s.departure_date);
 const leaving=stages.filter(s=>validDate(s.arrival_date)&&s.arrival_date<date&&s.departure_date===date);
 const entries=bookings.filter(e=>validDate(e.day)&&e.day<=date&&(!validDate(e.end_day)?e.day===date:e.end_day>=date)).map(event=>{
  const start=event.day===date;
  const phase=start?"start":event.end_day===date&&event.kind==="hotel"?"checkout":"continuing";
  const time=start&&/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?$/.test(event.local_time||"")?event.local_time.slice(0,5):null;
  const route=start&&!time&&event.kind==="activity"
   ? String(event.notes??"").match(/^Parcours proposé le (\d{4}-\d{2}-\d{2}) \(([1-4])\/([2-4])\)\. Suggestion à confirmer · /)
   : null;
  const routePosition=route&&route[1]===date&&Number(route[2])<=Number(route[3])?Number(route[2]):0;
  return {event,phase,time,routePosition};
 });
 entries.sort((a,b)=>{
  const byTime=(a.time||"99:99").localeCompare(b.time||"99:99");
  if(byTime)return byTime;
  const byTransfer=transportOrder(a.event)-transportOrder(b.event);
  if(byTransfer)return byTransfer;
  const byTitle=a.event.title.localeCompare(b.event.title,"fr");
  if(a.routePosition&&b.routePosition)return String(a.event.destination_id??"").localeCompare(String(b.event.destination_id??""))||a.routePosition-b.routePosition||byTitle;
  return Number(Boolean(a.routePosition))-Number(Boolean(b.routePosition))||byTitle;
 });
 return {active,leaving,entries,overnight:entries.filter(x=>x.event.kind==="hotel"&&x.phase!=="checkout"),
  departure:entries.filter(x=>x.phase==="checkout")};
}
// V20.61: real recorded data only; no guessed hotel address or check-in hours.
function hotelCardData(trip,stages,event,expenses,sources){if(event?.kind!=="hotel"||!Array.isArray(stages)||!Array.isArray(expenses)||!Array.isArray(sources))return null;const stage=stages.find(x=>x.id===event.destination_id),valid=validDate(event.day)&&validDate(event.end_day)&&event.end_day>event.day;return {event,stage:stage||null,nights:valid?days(event.day,event.end_day):null,status:reservationDateStatus(trip,event.day,event.end_day),source:sources.find(x=>x.id===event.source_id)||null,expense:expenses.find(x=>x.event_id===event.id)||null,confirmed:event.confidence==="confirmed"}}
// Convert an explicitly recorded local time only if it resolves unambiguously in its IANA timezone.
function reminderInstant(day,time,zone){if(!validDate(day)||typeof time!=="string"||!/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(time)||typeof zone!=="string"||!zone)return null;try{const f=new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}),target=day+"T"+time.slice(0,5),base=Date.parse(target+":00Z"),matches=[];for(let offset=-14*60;offset<=14*60;offset+=15){const at=base+offset*60000,p=f.formatToParts(new Date(at)),g=k=>p.find(x=>x.type===k)?.value;if(g("year")+"-"+g("month")+"-"+g("day")+"T"+g("hour")+":"+g("minute")===target)matches.push(at)}return matches.length===1?matches[0]:null}catch{return null}}
function reminderOptions(event,stages,now=Date.now()){if(!event||event.confidence!=="confirmed"||!Array.isArray(stages))return [];const stage=stages.find(s=>s.id===event.destination_id),at=reminderInstant(event.day,event.local_time,stage?.timezone);if(at===null)return [];return [1440,60].map(minutes=>({minutes,at:at-minutes*60000})).filter(x=>x.at>now+60000&&x.at<=now+366*86400000)}
const legacyHotelPhotos=[{"name":"Chill Hotel Khaoyai","aliases":["Chill Hotel Khaoyai"],"source":"https://www.chillhotelkhaoyai.com/about","urls":["https://static.wixstatic.com/media/e46130_bbf1e65b8c6d43719ab3f09154963fed~mv2.jpg","https://pix8.agoda.net/hotelImages/79097217/0/f15313225bebbf315ecdc2328479a37c.jpg?ce=3&s=1024x768","https://pix10.agoda.net/hotelImages/79097217/0/ed7fb87bb8443be57a8e6ff9c8fd12d0.jpg?ce=3&s=1024x768"]},{"name":"The Private Pool Villas at Civilai Hill","aliases":["The Private Pool Villas at Civilai Hill","Civilai Hill","The Private Pool Villas at Civilai Hill Khao Yai"],"source":"https://www.civilaihillkhaoyai.com/civ/?module=gallery","urls":["https://ak-d.tripcdn.com/images/1mi12224x8xeohsxx60A4_W_640_0_R5_Q80.jpg?proc=source%2Ftrip","https://www.civilaihillkhaoyai.com/civ/gallery/ani-bird01s.jpg"]},{"name":"Lazula Forest Retreat","aliases":["Lazula Forest Retreat"],"source":"https://www.hotels.com/ho3888057952/","urls":["https://cf.bstatic.com/xdata/images/hotel/max1024x768/836432237.jpg?k=e0f45b3f20a550d3224b7e60d7877893fa84ce4073af65e2b6602b4fbfbb614d&o=","https://cf.bstatic.com/xdata/images/hotel/max1024x768/760164496.jpg?k=ea1ac6891351eb4cf38392c6a8cb7e6bebfccbe13449774bb058ae0ac9dc26a9&o=","https://s-light.tiket.photos/t/01E25EBZS3W0FY9GTG6C42E1SE/t_htl-dskt/tix-hotel/images-web/2025/09/04/c71230fb-7b0b-4e10-8efe-2eea0585e4ea-1756960502706-77197fd17df89f8a332c1d9ca8008a37.jpg"]},{"name":"99 The Heritage","aliases":["99 The Heritage"],"source":"https://www.expedia.com/Chiang-Mai-Hotels-99-The-Heritage-Hotel.h15985491.Hotel-Information","urls":["https://images.trvl-media.com/lodging/16000000/15990000/15985500/15985491/ba631c6b.jpg?impolicy=resizecrop&ra=fit&rw=297","https://www.99theheritagehotels.com/thailand/99-The-Heritage-Hotel-Pool-2-1.jpg"]},{"name":"Anda Lanta Resort","aliases":["Anda Lanta Resort"],"source":"https://andalanta.com/resort/rooms/","urls":["https://images.trvl-media.com/lodging/8000000/7070000/7062500/7062407/2b6aa2c8.jpg?h=800&impolicy=fcrop&quality=medium&w=1200","https://pix10.agoda.net/hotelImages/216/216200/216200_20032411220089667558.jpg?ca=10&ce=1&s=1024x"]},{"name":"Lanta Casa Blanca","aliases":["Lanta Casa Blanca"],"source":"https://www.lantacasablanca.com/accommodations/two-bedrooms-pool-villa","urls":["https://www.lantacasablanca.com/images/2076x1600x1000.jpg","https://www.lantacasablanca.com/images/2075x1600x1000.jpg","https://www.lantacasablanca.com/images/2253.jpg"]},{"name":"Ten Six Hundred Bangkok","aliases":["Ten Six Hundred Bangkok","Ten Six Hundred Chao Phraya Bangkok"],"source":"https://www.discoverasr.com/en/preference/thailand/ten-six-hundred-chao-phraya-bangkok-by-preference/klong-san-duplex-pool-suite","urls":["https://www.discoverasr.com/content/dam/tal/media/images/properties/thailand/bangkok/ten-six-hundred-chao-phraya-bangkok-by-preference/gallery/amenities/PRCPB-floating-breakfast-bird-eye-view-01.jpg"]},{"name":"Hyatt Regency Bangkok Suvarnabhumi Airport","aliases":["Hyatt Regency Bangkok Suvarnabhumi Airport","Hyatt Regency BKK Suvarnabhumi","Hyatt Regency Bangkok Suvarnabhumi"],"source":"https://www.hyatt.com/hyatt-regency/en-US/bkkrb-hyatt-regency-bangkok-suvarnabhumi-airport/gallery","urls":["https://assets.hyatt.com/content/dam/hyatt/hyattdam/images/2025/03/31/0423/BKKRB-P0035-King-Bed.jpg/BKKRB-P0035-King-Bed.16x9.jpg?imwidth=2560","https://assets.hyatt.com/content/dam/hyatt/hyattdam/images/2025/01/22/0632/BKKRB-P0010-Outdoor-Swimming-Pool.jpg/BKKRB-P0010-Outdoor-Swimming-Pool.16x9.jpg?imwidth=1920"]}];
function hotelPhotoReference(title){const k=searchText(title);const row=legacyHotelPhotos.find(p=>p.aliases.some(a=>searchText(a)===k));return row?{name:row.name,source:row.source,urls:row.urls.slice()}:null}
function compactHotelDates(start,end){const f=d=>validDate(d)?new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"short",timeZone:"UTC"}).format(new Date(d+"T12:00:00Z")):null;const a=f(start),b=f(end);if(!a)return "Dates à préciser";if(!b)return a+" · départ à préciser";return start.slice(0,7)===end.slice(0,7)?start.slice(8).replace(/^0/,"")+"–"+b:a+" – "+b}
function dayRail(start,end,selected){if(!validDate(start)||!validDate(end)||start>end||days(start,end)>365)return [];return Array.from({length:days(start,end)+1},(_,i)=>{const date=shift(start,i);return {date,active:date===selected}})}
function reminderPreferences(raw){return {enabled:raw?.enabled===true,kinds:Array.isArray(raw?.kinds)?[...new Set(raw.kinds.filter(x=>["hotel","transport","activity","other"].includes(x)))]:["hotel","transport","activity","other"],offsets:Array.isArray(raw?.offsets)?[...new Set(raw.offsets.filter(x=>x===60||x===1440))]:[1440,60]}}
function reminderSchedule(events,stages,raw,now=Date.now()){const p=reminderPreferences(raw);if(!p.enabled||!Array.isArray(events))return [];const seen=new Set(),out=[];for(const e of events){if(!p.kinds.includes(e.kind)||typeof e.id!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(e.id))continue;for(const o of reminderOptions(e,stages,now)){const k=e.id+":"+o.minutes;if(!p.offsets.includes(o.minutes)||seen.has(k))continue;seen.add(k);out.push({event:e.id,offset:o.minutes,at:o.at})}}return out.sort((a,b)=>a.at-b.at)}
// Return only themes from the existing day engine; never claim availability or a verified free slot.
function homeDiscovery(trip,stages,bookings,profile,now=Date.now()){if(!Array.isArray(bookings)||!Array.isArray(stages))return null;const summary=tripHomeSummary(trip,stages,bookings,now);if(!["prepare","stay"].includes(summary.phase))return null;const range=plannedDayRange(trip,stages);if(!range)return null;const start=summary.phase==="prepare"?range.start:summary.today;if(!validDate(start)||start<range.start||start>range.end)return null;for(let i=0;i<Math.min(7,days(start,range.end)+1);i++){const date=shift(start,i),p=dailyProgramme(trip,stages,profile,bookings,date);if(!p||p.type!=="stay"||p.stages.length!==1||p.nonHotelBookingCount!==0||p.ideas.some(x=>x.kind==="logistics"||x.kind==="wish"))continue;const ideas=p.ideas.filter(x=>x.kind==="idea"&&x.title!=="Temps libre").slice(0,3);if(ideas.length)return {date,stage:p.stages[0],ideas,verified:false}}return null}
function activeCurrencyTrip(trips,now=Date.now()){if(!Array.isArray(trips))return null;const rows=trips.filter(r=>!r.archived&&r.date_mode==="exact"&&validDate(r.start_date)&&validDate(r.end_date)&&(()=>{const d=homeLocalDay(r.timezone,now);return d&&r.start_date<=d&&d<=r.end_date})());return rows.length===1?rows[0]:null}
function tripCurrency(row,stages=[],now=Date.now()){if(!row)return null;const current=stages.filter(s=>{const d=homeLocalDay(s.timezone,now);return validDate(s.arrival_date)&&validDate(s.departure_date)&&d&&s.arrival_date<=d&&d<s.departure_date});const unique=[...new Set(current.map(s=>fxCurrency(s.currency)).filter(Boolean))];if(unique.length===1)return unique[0];if(unique.length>1)return null;return fxCurrency(row.currency)}
function normalizePairRate(raw,base,quote,observedAt,now=Date.now()){if(!fxCurrency(base)||!fxCurrency(quote)||raw?.base!==base||raw?.quote!==quote)return null;const r=normalizeReferenceRate({...raw,base:"EUR"},quote,observedAt,now);return r?{...r,base}:null}
const planningBudgetCurrency="EUR";
// Transparent planning assumptions, not sampled market prices or confirmed quotes.
// Indicative whole-party envelope only. No live quotes; identical-city stays do not imply another intercity ticket.
function planningBudget(trip,p,route=null){
 const nights=trip?.period?.nights,adults=Number(p?.adults),children=Number(p?.children);
 if(!Number.isInteger(nights)||nights<1||nights>365||!Number.isInteger(adults)||adults<1||adults>20||!Number.isInteger(children)||children<0||children>20||p.budget_currency!==planningBudgetCurrency)return null;
 const loc=trip.knownLocation||countryChoice(trip.destination)||exactCity({name:trip.destination}),origin=originLocation(p),originCode=origin?.countryCode||null,level=p.comfort==="any"?"standard":p.comfort;
 const room=({budget:[35,75],standard:[65,120],premium:[120,230],luxury:[230,500]})[level],local=({budget:[20,40],standard:[30,60],premium:[50,100],luxury:[85,180]})[level];
 if(!originCode||!room||!local)return null;
 const stops=route?.stops||[{...loc,nights}];
 if(!Array.isArray(stops)||!stops.length||stops.length>6||stops.some(x=>!x?.countryCode||!/^[A-Z]{2}$/.test(x.countryCode)||!Number.isInteger(x.nights)||x.nights<1)||stops.reduce((s,x)=>s+x.nights,0)!==nights)return null;
 const party=adults+children,rooms=Math.ceil(party/2),factor=adults+children*.75;
 const tier=country=>["EG","MA","TH","VN","ID","MX"].includes(country)?[.65,.9]:["US","CH","IS","AU","SG"].includes(country)?[1.15,1.45]:[.85,1.15];
 const europe=["FR","ES","PT","IT","GR","DE","BE","NL","GB","CH","AT","IE","PL","IS","SE","NO","DK","FI"];
 const same=(a,b)=>a.countryCode===b.countryCode&&cityIdentity(a.name)===cityIdentity(b.name);
 const returnRange=(a,b)=>{const km=geoDistance(a,b),regional=europe.includes(a.countryCode)&&(europe.includes(b.countryCode)||["MA","EG","TR"].includes(b.countryCode))||europe.includes(b.countryCode)&&["MA","EG","TR"].includes(a.countryCode);return km!==null&&km<25?[5,25]:km!==null&&km<=300?[25,90]:km!==null&&km<=650?[45,150]:a.countryCode===b.countryCode?[60,200]:regional?[80,300]:[450,1200]};
 const first=stops[0],last=stops.at(-1),returnFirst=route?.returnToFirst!==false,returnCity=returnFirst?first:last;
 // One-way fares in EUR per traveller. Keep regional and single-stay bands.
 const fare=(a,b)=>{
  const km=geoDistance(a,b),base=returnRange(a,b).map(n=>n/2);
  if(stops.length===1||km===null||km<=1800)return base;
  return [Math.max(base[0],Math.round(45+km*.047)),Math.max(base[1],Math.round(120+km*.105))];
 };
 const outbound=fare(origin,first),inbound=fare(origin,returnCity);
 const transport=[(outbound[0]+inbound[0])*party,(outbound[1]+inbound[1])*party],hotel=[0,0],daily=[0,0],transfers=[0,0];
 for(const s of stops){const t=tier(s.countryCode);for(let i=0;i<2;i++){hotel[i]+=room[i]*t[i]*s.nights*rooms;daily[i]+=local[i]*t[i]*s.nights*(1+.5/nights)*factor}}
 const transferLegs=[];let transferCount=0;const pairs=stops.slice(1).map((s,i)=>[stops[i],s]);if(returnFirst&&!same(last,first))pairs.push([last,first]);
 for(const [a,b] of pairs){if(same(a,b))continue;const km=geoDistance(a,b);if(km===null)return null;const r=fare(a,b);transferLegs.push({from:a.name,to:b.name,low:Math.round(r[0]*party),high:Math.round(r[1]*party)});transfers[0]+=r[0]*party;transfers[1]+=r[1]*party;transferCount++}
 const money=n=>Math.round(n),costs=[{id:"transport",low:money(transport[0]),high:money(transport[1])},{id:"hotel",low:money(hotel[0]),high:money(hotel[1])},{id:"daily",low:money(daily[0]),high:money(daily[1])}];
 const outboundLow=money(outbound[0]*party),outboundHigh=money(outbound[1]*party);
 const gatewayTransport=[
  {from:origin.name,to:first.name,mode:suggestLegTransport(origin,first,p),low:outboundLow,high:outboundHigh},
  {from:returnCity.name,to:origin.name,mode:suggestLegTransport(returnCity,origin,p),
   low:costs[0].low-outboundLow,high:costs[0].high-outboundHigh}
 ];
 if(transferCount)costs.push({id:"transfers",low:money(transfers[0]),high:money(transfers[1])});
 const baseLow=costs.reduce((n,x)=>n+x.low,0),baseHigh=costs.reduce((n,x)=>n+x.high,0);
 costs.push({id:"reserve",low:money(baseLow*.05),high:money(baseHigh*.1)});
 const low=costs.reduce((n,x)=>n+x.low,0),high=costs.reduce((n,x)=>n+x.high,0),suggested=Math.max(low,Math.min(high,Math.ceil((low+(high-low)*.35)/25)*25));
 return {low,high,suggested,currency:planningBudgetCurrency,level,assumption:true,country:first.countryCode,originCode,costs,gatewayTransport,transferLegs,travelers:party,rooms,nights,transferCount,fit:p.budget==null?"not-set":p.budget<low?"below":p.budget<suggested?"tight":"within"};
}
function destinationBriefRequest(name,context=null){const country=countryChoice(name);if(country)return {name:country.name,countryCode:country.countryCode,kind:"country"};const loc=context&&geoPoint(context)&&cityIdentity(context.name)===cityIdentity(name)?context:exactCity({...(context||{}),name});if(!loc||!geoPoint(loc)||!advisoryCountry({...loc,countryCode:loc.countryCode||loc.country_code}))return null;return {name:cityBase(loc.name),countryCode:advisoryCountry({...loc,countryCode:loc.countryCode||loc.country_code}),kind:"city",latitude:loc.latitude,longitude:loc.longitude}}
function normalizeDestinationBrief(raw){if(!["ok","photo_only"].includes(raw?.status)||typeof raw.title!=="string"||!raw.title.trim()||raw.title.length>160)return null;const hasIntro=raw.status==="ok";if(hasIntro&&(typeof raw.intro!=="string"||!raw.intro.trim()||raw.intro.length>700||!/^https:\/\/fr\.wikipedia\.org\/wiki\/[^\s]+$/.test(raw.source||"")||raw.sourceLicense!=="CC BY-SA"))return null;let photo=null;const p=raw.photo;const common=p&&typeof p.name==="string"&&p.name.length>0&&p.name.length<=250&&typeof p.author==="string"&&p.author.length>0&&p.author.length<=220&&/^(CC (BY|BY-SA) [234]\.0|CC0|Public domain)$/.test(p.license||"")&&/^https?:\/\/creativecommons\.org\/(?:licenses\/(?:by|by-sa)\/[234]\.0\/?|publicdomain\/(?:zero|mark)\/1\.0\/?)$/.test(p.licenseUrl||"")&&typeof p.data==="string"&&p.data.length<=1250000&&/^data:image\/jpeg;base64,\/[89]j\/[A-Za-z0-9+/=]+$/.test(p.data);if(common){const wiki=!p.provider&&/^https:\/\/commons\.wikimedia\.org\/wiki\/[^\s]+$/.test(p.file||"");const flickr=p.provider==="openverse"&&p.verification==="city-country-metadata"&&/^https:\/\/(?:www\.)?flickr\.com\/photos\/[a-zA-Z0-9_@.-]+\/[0-9]+\/?$/.test(p.file||"");if(wiki||flickr)photo={name:p.name,author:p.author,license:p.license,licenseUrl:p.licenseUrl,file:p.file,data:p.data,provider:flickr?"openverse":"wikimedia",verification:flickr?p.verification:p.verification==="geographic-nearby"?"geographic-nearby":"article-linked"}}if(!hasIntro&&!photo)return null;return {title:raw.title,intro:hasIntro?raw.intro:null,source:hasIntro?raw.source:null,sourceLicense:hasIntro?raw.sourceLicense:null,photo}}
function photoIdentity(p){if(!p||typeof p.name!=="string"||!/^[A-Z]{2}$/.test(p.countryCode||""))return null;if(p.kind==="country")return "country:"+p.countryCode;if(p.kind!=="city"||!geoPoint(p))return null;return ["city",p.countryCode,cityIdentity(p.name),p.latitude.toFixed(2),p.longitude.toFixed(2)].join(":")}
function validDocumentBytes(bytes,mime){if(!(bytes instanceof Uint8Array)||bytes.length<12||bytes.length>5000000)return false;const match=(at,vals)=>vals.every((v,i)=>bytes[at+i]===v);return mime==="application/pdf"?match(0,[37,80,68,70,45]):mime==="image/jpeg"?match(0,[255,216,255]):mime==="image/png"?match(0,[137,80,78,71,13,10,26,10]):mime==="image/webp"?match(0,[82,73,70,70])&&match(8,[87,69,66,80]):false}
// Geolocated candidates, not live hotel inventory, reviews or confirmed prices.
function hotelDateOffsets(period,draft,event){
 if((draft.flight_gateway?.calendar&&!draft.flight_gateway.calendar.estimated)||period.mode!=="flex"||!validDate(draft.start)||!validDate(draft.end))return [0];
 const eventStage=event?.date&&draft.stops.find(s=>s.arrival<event.date&&event.date<s.departure&&
  (!event.city||cityIdentity(s.name)===cityIdentity(event.city)));
 return [0,-1,1,-2,2,-3,3].filter(offset=>{
  if(offset===0)return true;
  const calendar=draft.flight_gateway?.calendar;
  const start=shift(calendar?.outbound.departure.day||draft.start,offset),end=shift(calendar?.inbound.arrival.day||draft.end,offset);
  if(start<period.earliestDeparture||start>period.latestDeparture||end<period.earliestReturn||end>period.latestReturn)return false;
  return !event?.date||Boolean(eventStage&&shift(eventStage.arrival,offset)<event.date&&event.date<shift(eventStage.departure,offset));
 });
}
function hotelOccupancies(adults,ages){
 if(!Number.isInteger(adults)||adults<1||adults>20||!Array.isArray(ages)||ages.length>20||
    ages.some(age=>!Number.isInteger(age)||age<0||age>17))return null;
 const count=Math.min(adults,Math.max(Math.ceil(adults/2),Math.ceil(ages.length/2)));
 const rooms=Array.from({length:count},(_,i)=>({adults:i<adults-count?2:1,children:[]}));
 for(const [i,age] of ages.entries())rooms[i%count].children.push(age);
 return rooms;
}
function hotelDisplayName(name){
 if(typeof name!=="string")return "";
 const cleaned=name.normalize("NFC").replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g," ").replace(/\s+/g," ").trim().slice(0,160);
 return cleaned.replace(/^(?:(?:Super )?OYO\s+)?(?:(?:Collection O|Capital O|Townhouse(?: Oak)?|Spot On)\s*|(?:Super )?OYO\s+)\d{3,}\s*[-–·:]?\s+(?=\S)/i,"").trim()||cleaned;
}
function hotelProviderPhoto(url){
 if(typeof url!=="string"||url.length>350)return null;
 const match=url.match(/^https:\/\/(static\.cupid\.travel|snaphotelapi\.com|liteapi-travel-static-data\.s3\.amazonaws\.com)((?:\/[A-Za-z0-9_.~-]+)+\.(?:jpg|jpeg|png|webp))$/);
 if(!match||match[2].split("/").some(part=>part==="."||part===".."))return null;
 if(match[1]==="snaphotelapi.com"&&!match[2].startsWith("/hotels/"))return null;
 if(match[1]==="liteapi-travel-static-data.s3.amazonaws.com"&&!match[2].startsWith("/images/hotels/"))return null;
 return url;
}
function liveHotelPlan(raw,request,now=Date.now(),mode="live"){
 if(!["live","sandbox"].includes(mode)||raw?.status!=="ok"||raw.mode!==mode||raw.provider!=="LiteAPI"||raw.currency!==request.currency||
    !request.offsets.includes(raw.offset)||!Array.isArray(raw.legs)||raw.legs.length!==request.stages.length)return null;
 const verifiedAt=Date.parse(raw.observedAt);
 if(!Number.isFinite(verifiedAt)||verifiedAt>now+60000||now-verifiedAt>900000)return null;
 const legs=[];
 for(const [i,stage] of request.stages.entries()){
  const leg=raw.legs[i];
  if(leg?.checkin!==shift(stage.checkin,raw.offset)||leg.checkout!==shift(stage.checkout,raw.offset)||
     (leg.offers!==null&&!Array.isArray(leg.offers)))return null;
  const seen=new Set(),offers=[];
  for(const offer of (leg.offers||[]).slice(0,15)){
   const name=hotelDisplayName(offer?.name);
   if(!name||!/^[A-Za-z0-9_-]{1,80}$/.test(offer.id)||seen.has(offer.id)||
      !Number.isFinite(offer.amount)||offer.amount<=0||offer.amount>1000000)continue;
   seen.add(offer.id);
   const distance=geoDistance(stage,offer);
   offers.push({id:offer.id,name,amount:offer.amount,photo:hotelProviderPhoto(offer.photo),distance,
    rating:Number.isFinite(offer.rating)&&offer.rating>0&&offer.rating<=10?offer.rating:null,
    reviews:Number.isInteger(offer.reviews)&&offer.reviews>0?offer.reviews:0,
    stars:Number.isInteger(offer.stars)&&offer.stars>0&&offer.stars<=5?offer.stars:null,
    address:typeof offer.address==="string"?offer.address.trim().slice(0,240):"",
    refundable:offer.refundable===true,extraFees:offer.extraFees===true});
  }
  const result={checkin:leg.checkin,checkout:leg.checkout,offers,checked:leg.offers!==null};
  if(mode==="sandbox"&&!offers.length){
   const codes=["provider-access","provider-limited","provider-request","provider-unavailable","provider-response","provider-timeout"];
   result.failure=leg.offers===null?(codes.includes(leg.failure)?leg.failure:"provider-unknown")
    :leg.offers.length?"provider-response":"no-offers";
  }
  legs.push(result);
 }
 if(raw.offset!==0&&legs.some(leg=>!leg.offers.length))return null;
 return {offset:raw.offset,verifiedAt,currency:request.currency,legs,mode};
}
function hotelSearchAnchor(stage,activities=[]){
 const places=activities.filter(geoPoint);
 if(!places.length)return geoPoint(stage)?{latitude:stage.latitude,longitude:stage.longitude}:null;
 const ranked=places.map((place,index)=>({place,index,total:places.reduce((sum,other)=>sum+geoDistance(place,other),0)}))
  .sort((a,b)=>a.total-b.total||a.index-b.index);
 const {latitude,longitude}=ranked[0].place;
 return {latitude,longitude};
}
function rankLiveHotels(offers,profile,target=null){
 const cheap=profile.priority==="price"||profile.comfort==="budget";
 const comfortable=profile.priority==="comfort"||["premium","luxury"].includes(profile.comfort);
 const score=offer=>{
  const within=Number.isFinite(target)&&offer.amount<=target&&!offer.extraFees;
  const reviews=offer.reviews>0&&offer.rating!==null?offer.rating*Math.min(offer.reviews,80)/80:0;
  return (within?6:0)+(offer.extraFees?-4:0)+reviews*(comfortable?2:1)
   +(comfortable?(offer.stars||0)*2:0)-(offer.distance??3)*0.8;
 };
 return offers.slice().sort((a,b)=>cheap
  ?Number(a.extraFees)-Number(b.extraFees)||a.amount-b.amount||score(b)-score(a)
  :score(b)-score(a)||a.amount-b.amount||a.name.localeCompare(b.name,"fr"));
}

// Public research links only; no claimed live price or room availability.
function designerArticleRequest(p){if(!p||!geoPoint(p)||typeof p.title!=="string"||p.title.length>100)return null;const e=placeEvidence(p).find(x=>x.source==="Wikipedia");if(!e)return null;const match=e.sourceUrl.match(/^https:\/\/(fr|en)\.wikipedia\.org\/\?curid=(\d{1,12})$/);if(!match)return null;return {kind:"place",name:p.articleTitle||p.title,latitude:p.latitude,longitude:p.longitude,language:match[1],pageId:match[2]}}
function hotelDatesCurrent(stage,now=Date.now()){
 if(!validDate(stage?.arrival)||!validDate(stage.departure)||stage.departure<=stage.arrival)return false;
 const zone=stage.timezone||exactCity(stage)?.timezone;
 const today=homeLocalDay(zone,now)||homeLocalDay("UTC",now);
 return !!today&&stage.arrival>=today;
}
function designerResearchLinks(place,stage,profile={},now=Date.now()){
 const label=[place?.title,cityBase(stage?.name)].filter(Boolean).join(" ").slice(0,320),links=[];
 if(!place?.title||!placeEvidence(place).length||!label)return links;
 const google=q=>"https://www.google.com/search?"+new URLSearchParams({q}).toString();
 links.push({label:"Voir le lieu et son site",url:google(label+" site officiel")},{label:"Voir les photos et avis",url:google(label+" photos avis")});
 if(place.kind==="hotel"){
 const adults=Number(profile.adults),children=Number(profile.children||0),rooms=Math.ceil(adults/2);
 if(hotelDatesCurrent(stage,now)&&Number.isInteger(adults)&&adults>=1&&adults<=20&&children===0&&rooms<=10)links.unshift({label:"Comparer les tarifs aux dates du séjour",url:"https://www.booking.com/searchresults.html?"+new URLSearchParams({ss:label,checkin:stage.arrival,checkout:stage.departure,group_adults:String(adults),group_children:"0",no_rooms:String(rooms)}).toString()});
 else links.unshift({label:"Rechercher cet hébergement",url:google(label+" réservation hôtel")});
 }else if(place.kind==="activity"&&!place.tags?.some(x=>["food","shopping"].includes(x)))links.push({label:"Rechercher des visites et billets",url:"https://www.getyourguide.com/s/?"+new URLSearchParams({q:label}).toString()});
 return links;
}
function designerReasons(p,profile={}){
 const interests=Array.isArray(profile.interests)?profile.interests:[],reasons=[],target={budget:2,standard:3,premium:4,luxury:5}[profile.comfort];
 if(p.kind==="hotel"){
 if(target&&p.stars===target)reasons.push("Catégorie renseignée proche du confort recherché");
 if(p.spa&&interests.some(x=>["romance","wellness"].includes(x)))reasons.push("Spa indiqué, adapté à une escapade détente");
 if(p.pool&&interests.some(x=>["romance","family","beach","wellness"].includes(x)))reasons.push("Piscine indiquée");
 }else if(p.matched?.length)reasons.push("Correspond à tes envies : "+p.matched.map(x=>interestLabels[x]).filter(Boolean).join(", "));
 if(p.kind==="hotel"&&Array.isArray(profile.nearbyActivities)){const distances=profile.nearbyActivities.map(x=>({x,km:geoDistance(p,x)})).filter(x=>x.km!==null).sort((a,b)=>a.km-b.km);if(distances.length)reasons.push("À "+Math.round(distances[0].km*10)/10+" km à vol d’oiseau de "+distances[0].x.title)}
 return reasons.length?reasons:["Lieu répertorié dans une source géographique ; adéquation à vérifier"];
}
// Conservative independent hotel fallback: only articles explicitly describing an operating accommodation.
function designerWikiHotels(raw,loc,profile={},now=Date.now()){
 if(!raw||raw.status!=="ok"||raw.source!=="Wikipedia"||!["fr","en"].includes(raw.language)||!geoPoint(loc)||!Number.isFinite(raw.latitude)||!Number.isFinite(raw.longitude)||Math.abs(raw.latitude-loc.latitude)>.00001||Math.abs(raw.longitude-loc.longitude)>.00001||raw.radiusMeters!==10000||!Array.isArray(raw.places))return [];
 const observed=Date.parse(raw.observedAt);if(!Number.isFinite(observed)||observed>now+60000||now-observed>86400000)return [];
 const out=[],seen=new Set();for(const p of raw.places.slice(0,40)){if(!p||typeof p.id!=="string"||!/^\d+$/.test(p.id)||typeof p.title!=="string"||!p.title.trim()||p.title.length>160||typeof p.description!=="string"||!geoPoint(p)||p.sourceUrl!=="https://"+raw.language+".wikipedia.org/?curid="+p.id)continue;
 const desc=searchText(p.description),km=geoDistance(loc,p),key=searchText(p.title);
 if(km===null||km>5.1||seen.has(key)||!/\b(hotel|resort|maison d.hotes|guest house|hostel|auberge de jeunesse)\b/.test(desc)||/\b(ancien|ancienne|former|historic site|monument historique|demoli|demolished|closed|ferme|abandoned|defunct|proposed|projet|hotel de ville|town hall|city hall|hotel particulier|hotel dieu|hospital|hospitalier|chain|chaine|entreprise|company|brand|film|roman|liste|list|museum|musee|converted|reconverti)\b/.test(desc+" "+key))continue;
 seen.add(key);const type=/\b(hostel|auberge de jeunesse)\b/.test(desc)?"Auberge":/\bresort\b/.test(desc)?"Resort":"Hôtel";if(type==="Auberge"&&["premium","luxury"].includes(profile.comfort))continue;
 out.push({id:raw.language+":"+p.id,title:p.title,articleTitle:p.title,latitude:p.latitude,longitude:p.longitude,distanceKm:Math.round(km*10)/10,source:"Wikipedia",sourceUrl:p.sourceUrl,observedAt:raw.observedAt,confirmed:false,kind:"hotel",type,stars:null,pool:false,spa:false,score:0,description:p.description,price:null,needsCurrentCheck:true});
 }return out.sort((a,b)=>b.score-a.score||a.title.localeCompare(b.title,"fr")).slice(0,8);
}
function normalizeWikidataHotels(raw,loc,now=Date.now()){
 if(!raw||raw.status!=="ok"||raw.source!=="Wikidata"||raw.radiusMeters!==5000||!geoPoint(loc)||raw.latitude!==loc.latitude||raw.longitude!==loc.longitude||!Array.isArray(raw.places))return [];
 const observed=Date.parse(raw.observedAt);if(!Number.isFinite(observed)||observed>now+60000||now-observed>86400000)return [];
 const seen=new Set(),hotels=[];
 for(const p of raw.places.slice(0,40)){
  if(!p||typeof p.id!=="string"||!/^Q[1-9][0-9]*$/.test(p.id)||p.sourceUrl!=="https://www.wikidata.org/wiki/"+p.id||typeof p.title!=="string"||!p.title.trim()||p.title.length>160||!geoPoint(p)||seen.has(p.id))continue;
  const km=geoDistance(loc,p);if(km===null||km>5.1)continue;seen.add(p.id);
  hotels.push({id:"wikidata:"+p.id,title:p.title.trim(),latitude:p.latitude,longitude:p.longitude,distanceKm:Math.round(km*10)/10,source:"Wikidata",sourceUrl:p.sourceUrl,observedAt:raw.observedAt,confirmed:false,kind:"hotel",type:"Hôtel",stars:null,pool:false,spa:false,score:0,description:"Hébergement documenté",price:null,needsCurrentCheck:true});
 }
 return hotels;
}
function mergeDesignerSources(osm,wiki,loc,profile={},now=Date.now(),wikidata=null,highlights=null){
 const base=normalizeDesigner(osm,loc,profile,now),extra=normalizeDiscoveredPlaces(wiki,loc,profile,now),wikiHotels=designerWikiHotels(wiki,loc,profile,now);
 const list=extra.map(p=>({...p,kind:"activity",type:"Site documenté",price:null,articleTitle:p.title,articleId:p.id,score:p.matched.length*10+2-p.distanceKm/5}));
 const primary=mergePlaceCandidates(base.activities,list);
 const fallback=!primary.length&&highlights?.kind==="highlights"
  ? normalizeDestinationHighlights(highlights,loc,profile,now).activities.filter(p=>geoDistance(loc,p)<=5.1)
  : [];
 const activities=(primary.length?primary:mergePlaceCandidates(fallback)).map(p=>({...p,kind:"activity",type:p.type||"Site documenté",price:null}));
 const sourceStates=[
  base.status==="ok"&&base.partial?"unavailable":base.status,
  currentWikiPlaces(wiki,loc,now)?"ok":wiki?.status==="limited"?"limited":"unavailable",
  currentHighlights(highlights,loc,now)?"ok":highlights?.status==="limited"?"limited":"unavailable"
 ];
 const activityStatus=activities.length?"found":sourceStates.every(state=>state==="ok")?"empty"
  :sourceStates.includes("ok")?"partial":sourceStates.includes("limited")?"limited":"unavailable";
 const hotels=base.hotels.slice();
 for(const place of [...wikiHotels,...normalizeWikidataHotels(wikidata,loc,now)]){
  const match=hotels.find(x=>searchText(x.title)===searchText(place.title)&&geoDistance(x,place)<=.25);
  if(match){match.articleTitle=place.title;match.evidence=placeEvidence({evidence:[...placeEvidence(match),...placeEvidence(place)]})}
  else hotels.push(place);
 }
 return {...base,status:base.status==="ok"||activities.length||hotels.length?"ok":base.status,
  partial:base.status!=="ok"||base.partial===true||fallback.length>0,activityStatus,hotels:hotels.slice(0,30),activities:activities.slice(0,18)};
}

const designerHotelTypes={hotel:"Hôtel",resort:"Resort",guest_house:"Maison d’hôtes",hostel:"Auberge",apartment:"Appartement",motel:"Motel"};
function normalizeDesigner(raw,loc,profile={},now=Date.now()){
 const empty={hotels:[],activities:[],status:"unavailable"};
 if(!raw||raw.status!=="ok"||raw.source!=="OpenStreetMap"||raw.kind!=="designer"||raw.radiusMeters!==5000||!geoPoint(loc)||raw.latitude!==loc.latitude||raw.longitude!==loc.longitude||!Array.isArray(raw.places))return {...empty,status:raw?.status==="limited"?"limited":"unavailable"};
 const seenAt=Date.parse(raw.observedAt);if(!Number.isFinite(seenAt)||seenAt>now+60000||now-seenAt>86400000)return empty;
 const interests=Array.isArray(profile.interests)?profile.interests:[],comfort=profile.comfort||"standard",target={budget:2,standard:3,premium:4,luxury:5,any:3}[comfort]||3;
 const seen=new Set(),hotels=[],activities=[],historic={castle:"Château",monument:"Monument",archaeological_site:"Site archéologique",fort:"Fort",memorial:"Mémorial"};
 for(const p of raw.places.slice(0,265)){if(!p||typeof p.id!=="string"||!/^(node|way|relation)\/\d+$/.test(p.id)||typeof p.title!=="string"||!p.title.trim()||p.title.length>160||!geoPoint(p)||p.sourceUrl!=="https://www.openstreetmap.org/"+p.id)continue;const km=geoDistance(loc,p);if(km===null||km>5.1||seen.has(p.id))continue;seen.add(p.id);
 const base={id:"osm:"+p.id,title:p.title.trim(),latitude:p.latitude,longitude:p.longitude,distanceKm:Math.round(km*10)/10,source:"OpenStreetMap",sourceUrl:p.sourceUrl,observedAt:raw.observedAt,confirmed:false};
 if(p.kind==="hotel"){if(!Object.hasOwn(designerHotelTypes,p.tag))continue;const stars=Number.isInteger(p.stars)&&p.stars>=1&&p.stars<=5?p.stars:null;const score=(stars===null?0:8-3*Math.abs(stars-target))+(p.tag==="resort"&&interests.includes("romance")?3:0)+(p.spa&&interests.some(x=>["romance","wellness"].includes(x))?3:0)+(p.pool&&interests.some(x=>["romance","family","beach","wellness"].includes(x))?2:0)-(p.tag==="hostel"&&["premium","luxury"].includes(comfort)?8:0);hotels.push({...base,kind:"hotel",type:designerHotelTypes[p.tag],stars,pool:p.pool===true,spa:p.spa===true,accessibility:["yes","no","limited"].includes(p.details?.wheelchair)?p.details.wheelchair:null,score,description:designerHotelTypes[p.tag],price:null});continue}
 const category=Object.hasOwn(experienceTags,p.kind)&&Object.hasOwn(experienceTags[p.kind],p.tag)?experienceTags[p.kind][p.tag]:p.kind==="culture"&&Object.hasOwn(historic,p.tag)?historic[p.tag]:null;if(!category)continue;
 const tags=[p.kind];if(p.tag==="viewpoint"||p.tag==="garden"||p.tag==="spa"||p.kind==="beach")tags.push("romance");if(p.tag==="zoo"||p.tag==="aquarium")tags.push("wildlife");const matched=tags.filter(x=>interests.includes(x));activities.push({...base,kind:"activity",type:category,description:category,tags,matched,osmDetails:osmExperienceDetails(p.details),score:matched.length*10-km/5,price:null});
 }
 const distinct=arr=>arr.sort((a,b)=>b.score-a.score||(a.kind==="hotel"?0:a.distanceKm-b.distanceKm)||a.title.localeCompare(b.title,"fr")).filter((a,i,r)=>r.findIndex(b=>searchText(a.title)===searchText(b.title)&&geoDistance(a,b)<.25)===i);
 return {status:"ok",partial:raw.partial===true,hotels:distinct(hotels).slice(0,30),activities:distinct(activities).slice(0,18)};
}
// Destination discovery accepts structured, geographically bounded POIs only; never article prose.
function currentHighlights(raw,loc,now){
 return raw?.kind==="highlights"&&["Wikidata","OpenStreetMap"].includes(raw.source)&&currentPlaceCatalogue(raw,loc,10000,now);
}
function normalizeDestinationHighlights(raw,loc,profile={},now=Date.now()){
 const empty={status:raw?.status==="limited"?"limited":raw?.status==="unavailable"?"unavailable":"empty",activities:[]};
 if(raw?.kind==="designer")return normalizeDesigner(raw,loc,profile,now);
 if(!currentHighlights(raw,loc,now))return empty;
 const types={museum:["culture","Musée"],gallery:["culture","Galerie"],monument:["culture","Monument"],castle:["culture","Château ou fort"],archaeological_site:["culture","Site archéologique"],attraction:["culture","Site touristique"],mosque:["culture","Mosquée"],church:["culture","Édifice religieux"],viewpoint:["culture","Point de vue"],park:["nature","Parc"],garden:["nature","Jardin"],nature_reserve:["nature","Réserve naturelle"],beach:["beach","Plage"],zoo:["family","Parc animalier"],aquarium:["family","Aquarium"],theme_park:["family","Parc de loisirs"],marketplace:["shopping","Marché"]};
 const interests=Array.isArray(profile.interests)?profile.interests:[],seen=new Set(),activities=[];
 for(const x of raw.places.slice(0,80)){
  const type=Object.hasOwn(types,x?.tag)?types[x.tag]:null;
  if(!type||typeof x.title!=="string"||!x.title.trim()||x.title.length>160||!geoPoint(x)||typeof x.id!=="string"||seen.has(x.id))continue;
  const valid=raw.source==="Wikidata"?/^Q[1-9][0-9]*$/.test(x.id)&&x.sourceUrl==="https://www.wikidata.org/wiki/"+x.id:/^(node|way|relation)\/\d+$/.test(x.id)&&x.sourceUrl==="https://www.openstreetmap.org/"+x.id;
  const km=geoDistance(loc,x);if(!valid||km===null||km>10.1)continue;seen.add(x.id);
  const tags=[type[0]];if(["viewpoint","garden","beach"].includes(x.tag))tags.push("romance");if(["zoo","aquarium","nature_reserve"].includes(x.tag))tags.push("wildlife");if(x.tag==="marketplace")tags.push("food");
  const id=(raw.source==="Wikidata"?"wikidata:":"osm:")+x.id;
  activities.push({id,title:x.title.trim(),type:type[1],tags,matched:tags.filter(t=>interests.includes(t)),
   source:raw.source,sourceUrl:x.sourceUrl,observedAt:raw.observedAt,confirmed:false,
   latitude:x.latitude,longitude:x.longitude,distanceKm:Math.round(km*10)/10});
 }
 return {status:activities.length?"ok":"empty",activities:activities.sort((a,b)=>b.matched.length-a.matched.length||a.distanceKm-b.distanceKm||a.title.localeCompare(b.title,"fr"))};
}
function designerActivityLimit(nights,pace){return Math.min(12,Math.max(1,nights)*({relaxed:1,balanced:2,intense:3,any:2}[pace]||2))}
// A proposal is not a reservation. Keep arrival and departure free; don't invent opening hours or travel times.
// Planning envelopes, not market prices. All amounts are whole-party EUR, never copied to actual expenses.
function designerBudget(stages,profile={},returnToFirst=true){
 if(!Array.isArray(stages)||!stages.length||stages.some(s=>!Number.isInteger(s.nights)||s.nights<1))return null;
 const stops=stages.map(s=>({...s,countryCode:s.countryCode||advisoryCountry(s)})),nights=stops.reduce((n,s)=>n+s.nights,0);
 const estimate=planningBudget({period:{nights},destination:stops[0].name,knownLocation:stops[0]},profile,{stops,returnToFirst});
 if(!estimate)return null;
 const specified=typeof profile.budget==="number"&&Number.isFinite(profile.budget)&&profile.budget>0;
 const total=Math.round(specified?profile.budget:estimate.suggested);
 const costs=Object.fromEntries(estimate.costs.map(c=>[c.id,c]));
 const travel=["transport","transfers","reserve"].reduce((n,id)=>n+(costs[id]?.low||0),0);
 const suggestedCost=id=>{const c=costs[id];return c?c.low+(c.high-c.low)*.35:0};
 const expectedTravel=["transport","transfers","reserve"].reduce((n,id)=>n+suggestedCost(id),0);
 const fixed=Math.min(total,Math.round(expectedTravel));
 const available=Math.max(0,total-fixed);
 const hotelWeight=suggestedCost("hotel"),dailyWeight=suggestedCost("daily");
 const hotelTotal=Math.round(available*hotelWeight/(hotelWeight+dailyWeight)),dailyTotal=available-hotelTotal;
 const allocation=(sum,weights)=>{const weight=weights.reduce((a,b)=>a+b,0);if(!weight)return weights.map(()=>0);const amounts=weights.map(w=>sum*w/weight),out=amounts.map(Math.floor);let remain=sum-out.reduce((a,b)=>a+b,0);const ranked=amounts.map((a,i)=>({i,f:a-out[i]})).sort((a,b)=>b.f-a.f||a.i-b.i);for(let n=0;n<remain;n++)out[ranked[n%ranked.length].i]++;return out};
 const factor=code=>["EG","MA","TH","VN","ID","MX"].includes(code)?.75:["US","CH","IS","AU","SG"].includes(code)?1.3:1;
 const weights=stops.map(s=>s.nights*factor(s.countryCode)),hotelParts=allocation(hotelTotal,weights),dailyParts=allocation(dailyTotal,weights);
 const rows=stops.map((s,i)=>{const activity=Math.round(dailyParts[i]*.35);return {index:i,name:s.name,nights:s.nights,hotel:hotelParts[i],hotelPerNight:Math.floor(hotelParts[i]/s.nights),activities:activity,mealsAndLocal:dailyParts[i]-activity,total:hotelParts[i]+dailyParts[i]}});
 return {total,specified,fixed,travelMinimum:travel,available,estimateLow:estimate.low,estimateHigh:estimate.high,fit:total<estimate.low?"below":total<estimate.suggested?"tight":"within",rows,currency:estimate.currency};
}
function designerQuoteAssessment(raw,stageBudget){
 if(raw==null||raw==="")return {status:"unknown",amount:null};
 if(typeof raw!=="number"&&(typeof raw!=="string"||!/^\d+(?:[.,]\d{1,2})?$/.test(raw.trim())))return {status:"unknown",amount:null};const amount=typeof raw==="number"?raw:Number(raw.trim().replace(",","."));
 if(!Number.isFinite(amount)||amount<0||amount>1000000||!stageBudget||!Number.isFinite(stageBudget.hotel))return {status:"unknown",amount:null};
 return {status:amount>stageBudget.hotel?"over":"within",amount,delta:Math.round((stageBudget.hotel-amount)*100)/100};
}
// Accommodation wishes are separate from source evidence and never imply a room-level amenity.
const designerHotelCriteria={pool:"Piscine",privatePool:"Piscine privée dans la chambre ou villa",spa:"Spa",villa:"Villa indépendante",beachfront:"Bord de plage",breakfast:"Petit-déjeuner inclus",central:"À 1 km maximum du centre de l’étape",familyRoom:"Chambre familiale",accessible:"Accès fauteuil roulant indiqué"};
function designerCriteriaKeys(raw){return Array.isArray(raw)?[...new Set(raw.filter(k=>typeof k==="string"&&Object.hasOwn(designerHotelCriteria,k)))].slice(0,9):[]}
function designerHotelFit(hotel,raw){
 const keys=designerCriteriaKeys(raw),matched=[],unknown=[],unmet=[];
 for(const k of keys){let value=null;
 if(k==="pool"&&hotel?.pool===true)value=true;
 if(k==="spa"&&hotel?.spa===true)value=true;
 if(k==="central"&&Number.isFinite(hotel?.distanceKm))value=hotel.distanceKm<=1;
 if(k==="accessible"&&hotel?.accessibility==="yes")value=true;
 if(k==="accessible"&&hotel?.accessibility==="no")value=false;
 // A shared swimming pool does not establish a private pool. No inference from stars or resort name.
 (value===true?matched:value===false?unmet:unknown).push(k);
 }return {keys,matched,unknown,unmet,allKnown:keys.length===matched.length};
}
function rankDesignerHotels(hotels,raw,activities=[]){
 const keys=designerCriteriaKeys(raw),places=(Array.isArray(activities)?activities:[]).filter(geoPoint);
 return (Array.isArray(hotels)?hotels:[]).map((hotel,i)=>{
  const distances=places.map(place=>geoDistance(hotel,place)).filter(Number.isFinite);
  return {hotel,i,fit:designerHotelFit(hotel,keys),distance:distances.length?distances.reduce((x,y)=>x+y,0)/distances.length:null};
 }).sort((a,b)=>a.fit.unmet.length-b.fit.unmet.length||b.fit.matched.length-a.fit.matched.length||(a.distance!==null&&b.distance!==null?a.distance-b.distance:0)||a.i-b.i).map(x=>x.hotel);
}
function designerCriteriaLink(stage,hotel,raw){const keys=designerCriteriaKeys(raw);if(!keys.length||!stage?.name)return null;const q=[hotel?.title||"hébergements",cityBase(stage.name),...keys.map(k=>designerHotelCriteria[k])].join(" ").slice(0,300);return "https://www.google.com/search?"+new URLSearchParams({q}).toString()}
function designerAutoChoice(stage,found,profile={},excluded=[]){
 const valid=p=>p&&geoPoint(p)&&typeof p.title==="string"&&p.title.length<=160&&placeEvidence(p).length;
 const criteria=designerCriteriaKeys(profile.hotelCriteria),pace=({relaxed:1,balanced:2,intense:3,any:2})[profile.pace]||2;
 const dated=validDate(stage.arrival)&&validDate(stage.departure)&&stage.departure>stage.arrival,full=dated?Math.max(0,days(stage.arrival,stage.departure)-1):Math.max(0,(stage.nights||1)-1);
 const max=Math.min(designerActivityLimit(stage.nights||1,profile.pace),Math.max(1,full*pace));
 const used=p=>excluded.some(x=>x.id===p.id||searchText(x.title)===searchText(p.title)&&geoDistance(x,p)!==null&&geoDistance(x,p)<=.25);
 const candidates=(found?.activities||[]).filter(valid).filter(p=>p.kind==="activity"&&!used(p)&&!(stage.existingActivities||[]).some(x=>searchText(x)===searchText(p.title)));
 const interests=Array.isArray(profile.interests)?profile.interests:[],picked=[],covered=new Set();
 while(picked.length<max&&candidates.length){
  const pos=picked.length%pace,group=pos?picked.slice(-pos):[],score=p=>{
   const match=(p.matched||[]).length,novel=(p.tags||[]).filter(x=>interests.includes(x)&&!covered.has(x)).length;
   const near=group.length?group.reduce((sum,x)=>sum+geoDistance(x,p),0)/group.length:0;
   const documented=placeEvidence(p).length>1?2:0,meal=p.tags?.some(x=>["food","shopping"].includes(x));
   return match*8+novel*5+documented-Math.min(near,20)*1.5-(meal&&!interests.some(x=>["food","shopping"].includes(x))?6:0);
  };
  candidates.sort((a,b)=>score(b)-score(a)||a.title.localeCompare(b.title,"fr"));const p=candidates.shift();
  if(picked.some(x=>x.id===p.id||searchText(x.title)===searchText(p.title)&&geoDistance(x,p)<=.25))continue;
  picked.push(p);for(const tag of p.tags||[])covered.add(tag);
 }
 const hotels=rankDesignerHotels((found?.hotels||[]).filter(valid).filter(p=>p.kind==="hotel"&&(!["premium","luxury"].includes(profile.comfort)||p.type!=="Auberge")),criteria,picked);
 const hotel=stage.existingHotel?null:hotels.find(p=>p.needsCurrentCheck!==true&&(!criteria.length||profile.requireHotelCriteria===false||designerHotelFit(p,criteria).allKnown))||null;
 return {hotel,activities:picked,initialized:true};
}
// Interpret simple weekly hours only. Complex rules and holidays require confirmation.
function designerOpeningWindows(place,date){
 const raw=osmExperienceDetails(place.osmDetails).opening_hours;
 if(!raw)return null;
 if(raw==="24/7")return [[0,1440]];
 const weekdays=["Mo","Tu","We","Th","Fr","Sa","Su"];
 const day=(new Date(date+"T00:00:00Z").getUTCDay()+6)%7;
 const minute=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
 let windows=[];
 for(const part of raw.split(";")){
  const match=part.trim().match(/^(?:([A-Za-z,-]+)\s+)?(.+)$/);
  if(!match)return null;
  const active=match[1]?new Set():new Set(weekdays);
  for(const range of match[1]?.split(",")??[]){
   const endpoints=range.split("-");
   if(endpoints.length>2)return null;
   const first=weekdays.indexOf(endpoints[0]),last=weekdays.indexOf(endpoints.at(-1));
   if(first<0||last<0)return null;
   for(let step=0;step<=(last-first+7)%7;step++)active.add(weekdays[(first+step)%7]);
  }
  const hours=[];
  if(!["off","closed"].includes(match[2])){
   for(const interval of match[2].split(",")){
    const span=interval.trim().match(/^((?:[01]\d|2[0-3]):[0-5]\d)-((?:[01]\d|2[0-3]):[0-5]\d|24:00)$/);
    if(!span||minute(span[1])>=minute(span[2]))return null;
    hours.push([minute(span[1]),minute(span[2])]);
   }
  }
  if(active.has(weekdays[day]))windows=hours.sort((a,b)=>a[0]-b[0]);
 }
 return windows;
}
function designerDayRestriction(stages,index,profile,date){
 if(stages.some((s,i)=>i!==index&&validDate(s.arrival)&&validDate(s.departure)&&s.arrival<=date&&date<=s.departure))return "transfer";
 if(index===stages.length-1&&profile.itinerary_draft?.flight_gateway?.returnTransfer&&date===shift(stages[index].departure,-1))return "transfer";
 if(profile.selected_event?.date===date||profile.event_wish?.date===date)return "occupied";
 const reservations=Array.isArray(profile.reservations)?profile.reservations:[];
 if(reservations.some(e=>e.kind!=="hotel"&&validDate(e.day)&&e.day<=date&&date<=(validDate(e.end_day)?e.end_day:e.day)))return "occupied";
 return null;
}
function designerDayRoutes(stages,index,places,profile){
 const stage=stages[index],remaining=new Set(places),routes=[];
 if(profile.assignDesignerDates!==true||!validDate(stage.arrival)||!validDate(stage.departure)||stage.arrival>=stage.departure)return {routes,remaining};
 const sectors=nearbyGroups(places),pace=profile.pace;
 const limit=({relaxed:1,balanced:2,intense:3,any:2})[pace]??2;
 const end=pace==="relaxed"?"15:30":pace==="intense"?"18:00":"16:30";
 const restMinutes=pace==="relaxed"?60:45,bufferMinutes=20;
 const stayDay={type:"stay",stages:[stage],nonHotelBookingCount:0,ideas:[{kind:"idea"}]};
 for(let n=1;n<Math.min(366,days(stage.arrival,stage.departure))&&remaining.size;n++){
  const date=shift(stage.arrival,n);
  if(designerDayRestriction(stages,index,profile,date))continue;
  let best=null;
  for(const sector of sectors){
   const windows=new Map(sector.places.filter(p=>remaining.has(p)).map(p=>[p,designerOpeningWindows(p,date)]));
   // A sector has at most four places. Try its biggest feasible subset first.
   const subsets=[[]];
   for(const [place,hours] of windows){
    if(hours?.length===0)continue;
    subsets.push(...subsets.map(group=>[...group,place]));
   }
   subsets.sort((a,b)=>b.length-a.length);
   for(const group of subsets){
    if(group.length>limit||group.length<=(best?.stops.length??0))continue;
    const durations=group.map(p=>p.tags?.includes("adventure")?180:p.tags?.includes("culture")?90:60);
    const plan=optimizeDaySector(stayDay,group,{start:"09:30",end,bufferMinutes,restMinutes,durations,
     openingWindows:group.map(p=>windows.get(p))});
    if(plan.status==="fits"){best=plan;break}
   }
   if(best?.stops.length===limit)break;
  }
  if(best){
   routes.push({...best,date});
   for(const {place} of best.stops)remaining.delete(place);
  }
 }
 return {routes,remaining};
}
function designerProgramme(stages,choices,profile={}){
 const drafts=designerDrafts(stages,choices,profile,()=>null);
 return stages.map((stage,index)=>{
  const items=drafts.filter(x=>x.stageIndex===index),dated=validDate(stage.arrival)&&validDate(stage.departure)&&stage.departure>stage.arrival;
  const daysOut=dated?Array.from({length:Math.min(366,days(stage.arrival,stage.departure)+1)},(_,n)=>{
   const date=shift(stage.arrival,n);
   const type=n===0?"arrival":date===stage.departure?"departure":designerDayRestriction(stages,index,profile,date)||"stay";
   return {date,type,activities:items.filter(x=>x.kind==="activity"&&x.day===date)};
  }):[];
  // The next stage owns a shared checkout/check-in date.
  if(dated&&stages[index+1]?.arrival===stage.departure&&daysOut.at(-1)?.date===stage.departure)daysOut.pop();
  return {stageIndex:index,name:stage.name,hotel:items.find(x=>x.kind==="hotel")||null,existingHotel:!!stage.existingHotel,
   days:daysOut,unscheduled:items.filter(x=>x.kind==="activity"&&!x.day)};
 });
}
function designerDrafts(stages,choices,profile={},makeId=()=>crypto.randomUUID()){
 if(!Array.isArray(stages)||!Array.isArray(choices)||stages.length!==choices.length)throw Error("Étapes du séjour incohérentes.");
 const out=[];
 for(const [i,stage] of stages.entries()){
  const choice=choices[i]||{},unique=new Set();
  const reservedTitles=new Set((Array.isArray(stage.existingActivities)?stage.existingActivities:[]).map(searchText));
  const valid=p=>{
   if(!p||!["hotel","activity"].includes(p.kind)||typeof p.title!=="string"||!p.title.trim()||p.title.length>160||!geoPoint(p)||!placeEvidence(p).length||unique.has(p.id))return false;
   unique.add(p.id);
   return true;
  };
  const add=(p,day,endDay=null,route=null,position=0)=>{
   const credit=p.source==="Wikipedia"?"Wikipédia (CC BY-SA).":p.source==="Wikidata"?"Wikidata (CC0).":"© contributeurs OpenStreetMap (ODbL : https://www.openstreetmap.org/copyright/fr).";
   const criteria=p.kind==="hotel"?designerCriteriaKeys(choice.hotelCriteria):[];
   const routeNote=route&&route.stops.length>1?"Parcours proposé le "+day+" ("+(position+1)+"/"+route.stops.length+"). ":"";
   const estimates=route?{
    visitMinutes:route.visitMinutes,transferMinutes:route.transferMinutes,restMinutes:route.restMinutes
   }:null;
   const estimateNote=route?" Durées indicatives pour cette journée · "+estimates.visitMinutes+" min de visite, "+estimates.transferMinutes+" min de déplacements avec marges et "+estimates.restMinutes+" min de pause.":"";
   out.push({id:makeId(),stageIndex:i,kind:p.kind,title:p.title,day,endDay,sourceUrl:p.sourceUrl,estimates,
    notes:routeNote+"Suggestion à confirmer · "+credit+" GPS : "+p.latitude+", "+p.longitude+". Tarif, disponibilité et horaires non vérifiés."+estimateNote+
     (criteria.length?" Critères souhaités (à confirmer auprès de l’établissement) : "+criteria.map(k=>designerHotelCriteria[k]).join(", ")+".":"")});
  };
  if(choice.hotel?.kind==="hotel"&&valid(choice.hotel)){
   const arrival=validDate(stage.arrival)?stage.arrival:null;
   const departure=arrival&&validDate(stage.departure)&&stage.departure>arrival?stage.departure:null;
   add(choice.hotel,arrival,departure);
  }
  const activities=(Array.isArray(choice.activities)?choice.activities:[]).filter(p=>p?.kind==="activity"&&!reservedTitles.has(searchText(p.title))&&valid(p))
   .slice(0,designerActivityLimit(stage.nights||1,profile.pace));
  const {routes,remaining}=designerDayRoutes(stages,i,activities,profile);
  for(const route of routes)route.stops.forEach(({place},position)=>add(place,route.date,null,route,position));
  for(const place of remaining)add(place,null);
 }
 return out;
}

// A stay mode is a constraint on unique cities/countries, not just a UI filter.
function stayModeCheck(mode,stops){
 const labels={stay:"Une seule ville","same-country":"Plusieurs villes, même pays",countries:"Plusieurs pays"};
 const rows=Array.isArray(stops)?stops:[];
 const codes=rows.map(advisoryCountry),countries=new Set(codes.filter(Boolean));
 const cities=new Set(rows.filter(x=>x?.name).map(x=>cityIdentity(x.name)+"|"+(advisoryCountry(x)||"")));
 const result={mode,label:labels[mode]||"",cities:cities.size,countries:countries.size,ok:false,message:""};
 if(!Object.hasOwn(labels,mode))result.message="Choisis le type de séjour dans les préférences.";
 else if(!rows.length)result.message="Choisis au moins une ville.";
 else if(rows.some(x=>!x?.name)||codes.some(x=>!x))result.message="Identifie le pays de chaque ville pour respecter le type de séjour.";
 else if(mode==="stay"&&(cities.size!==1||rows.length!==1))result.message="Pour un séjour dans une seule ville, conserve une seule étape.";
 else if(mode==="same-country"&&countries.size!==1)result.message="Toutes les villes doivent appartenir au même pays.";
 else if(mode==="same-country"&&cities.size<2)result.message="Choisis au moins deux villes différentes dans le même pays.";
 else if(mode==="countries"&&countries.size<2)result.message="Choisis au moins deux pays différents pour ce type de séjour.";
 else result.ok=true;
 return result;
}
function journeyTitle(stops){
 const names=[...new Set(stops.map(x=>x.name.trim()))];
 const prefix=names.length>1?"Escales · ":"Séjour à ";
 const limit=Math.floor((160-prefix.length-3*(names.length-1))/names.length);
 return prefix+names.map(name=>name.length>limit?name.slice(0,limit-1)+"…":name).join(" → ");
}
function hotelSegments(stage,hotels){
 if(hotels.length<2||hotels.some(h=>!Number.isInteger(h.nights)||h.nights<1)||hotels.reduce((n,h)=>n+h.nights,0)!==stage.nights)
  throw Error("Répartis les "+stage.nights+" nuits de "+stage.name+" entre les hôtels sélectionnés.");
 let day=stage.arrival||null;
 return hotels.map(h=>{
  const arrival=day;
  if(day)day=shift(day,h.nights);
  return {...h,arrival,departure:day};
 });
}
const api={journeyTitle,hotelSegments,travelDuration,flightStayWindow,estimateTripCalendar,shiftTripCalendar,normalizeDestinationHighlights,stayCountryIdeas,stayModeCheck,hotelDateOffsets,hotelOccupancies,hotelDisplayName,hotelProviderPhoto,liveHotelPlan,hotelSearchAnchor,rankLiveHotels,normalizeWikidataHotels,rankOpenDestinations,bestStayCity,designerHotelCriteria,designerCriteriaKeys,designerHotelFit,rankDesignerHotels,designerCriteriaLink,designerBudget,designerQuoteAssessment,designerWikiHotels,designerAutoChoice,designerProgramme,designerArticleRequest,hotelDatesCurrent,designerResearchLinks,designerReasons,mergeDesignerSources,normalizeDesigner,designerActivityLimit,designerDrafts,forecastLocation,cityBase,cityIdentity,sameCityStage,originLocation,travelFit,rankReachable,validDocumentBytes,destinationBriefRequest,normalizeDestinationBrief,photoIdentity,planningBudget,planningBudgetCurrency,countryChoice,locationChoices,locationCandidates,exactCity,recommendedCities,activeCurrencyTrip,tripCurrency,normalizePairRate,homeDiscovery,reminderPreferences,reminderSchedule,searchText,hotelPhotoReference,compactHotelDates,dayRail,photoCandidates,reminderInstant,reminderOptions,planningDayView,hotelCardData,homeLocalDay,tripHomeSummary,fxCurrency,normalizeReferenceRate,referenceConversion,explorerProject,explorerUnproject,explorerVisibleTiles,explorerCandidates,forecastWindow,forecastRequest,normalizeScenarioForecast,scenarioResearchLinks,destinationPhoto,scenarioVisualComparison,scenarioSnapshotContext,makeScenarioSnapshot,restoreScenarioSnapshot,scenarioCostBreakdown,scenarioLocation,scenarioEvidence,recommendTripScenarios,scenarioContext,compareTripScenario,tripResolutionOptions,auditTrip,adaptiveDayIdeas,optimizeDaySector,excursionReservationDraft,normalizeExcursionComparison,compareExcursions,excursionThemes,excursionThemeOrder,excursionResearch,osmExperienceDetails,experiencePractical,placeEvidence,experienceAssessment,rankExperienceCandidates,experienceTags,normalizeExperiences,mergePlaceCandidates,nearbyGroups,classifyPlace,normalizeDiscoveredPlaces,dayPlaceCandidates,advisoryCountry,assessTravelAdvice,plannedDayRange,dailyProgramme,flightRoutingPreference,transportDrafts,transportOrder,transportSchedule,flightGatewayPlan,flightGatewayCandidates,comparableGatewayCost,chooseGatewayQuote,geoPoint,geoDistance,optimizeGeoOrder,normalizeRoadRoute,suggestLegTransport,materializeDraft,itinerarySuggestions,itineraryDraft,eventWish,eventDateOptions,normalizeEvents,budgetAdvice,fareProviders,costSlots,fareResearchPlan,normalizeFareOffer,priceScenario,marketFromScenarios,dateSearchCandidates,seasonalMonths,normalizeSeasonalContext,normalizeLocationResults,destinationCatalog,destinationMatches,destinationIdeas,budgetDiagnostic,budgetContext,tripPreferences,interestLabels,paceLabels,comfortLabels,priorityLabels,expensePaymentState,expenseTotals,filterExpenses,expenseCandidates,filterReservations,tripDateBounds,reservationDateStatus,makeTrip,generate,addDestination,setExpense,categories,period,days,shift,validDate,events,availableExpense,addReservation,editReservation,eventsOn,unscheduled};if(typeof module!=="undefined")module.exports=api;else root.LabModel=api
})(globalThis);
