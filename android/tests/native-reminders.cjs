const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const s=fs.readFileSync('private-carnet/app.js','utf8');
const start=s.indexOf('function nativeEventZone('),end=s.indexOf('async function syncNativeReminders(',start);
assert(start>=0&&end>start);
const helpers={
 items:[],
 validISODate:d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d)),
 scheduleMeta:x=>({start:(String(x.notes||'').match(/^Heure\s*:\s*(\d{2}:\d{2})$/m)||[])[1]||''}),
 isAtlasFav:x=>String(x.notes||'').startsWith('atlas-favori:'),
 validAmount:v=>v!=null&&Number.isFinite(Number(v)),
 paymentState:x=>x.paid?'Payé':'À régler',
 hotelEnd:x=>x.end||null
};
vm.createContext(helpers);vm.runInContext(s.slice(start,end),helpers);
const now=Date.parse('2026-12-05T00:00:00Z');
const p={enabled:true,native:true,categories:{transports:true,hotels:true,activites:true,budget:true,checklist:true,reservations:true},offsets:[1440,60]};
const event={section:'transports',day:'2027-01-19',notes:'Heure : 19:35',status:'Confirmé'};
function calc(rows,prefs=p){helpers.items=rows;return Array.from(helpers.nativeReminderTimes(prefs,now)).map(t=>new Date(t).toISOString())}
assert.deepEqual(calc([event]),['2027-01-18T12:35:00.000Z','2027-01-19T11:35:00.000Z']);
assert.deepEqual(calc([{...event,notes:'Heure : 19:35\nFuseau : Europe/Paris'}]),['2027-01-18T18:35:00.000Z','2027-01-19T17:35:00.000Z']);
assert.deepEqual(calc([{section:'hotels',day:'2027-01-19',end:'2027-01-22',status:'Confirmé',notes:''}]),['2027-01-18T11:00:00.000Z','2027-01-21T11:00:00.000Z']);
assert.deepEqual(calc([event,event]),calc([event]));
assert.deepEqual(calc([{...event,status:'Terminé'},{...event,day:null}]),[]);
assert.deepEqual(calc([event],{...p,native:false}),[]);
assert.deepEqual(calc([event],{...p,offsets:[60]}),['2027-01-19T11:35:00.000Z']);
assert.deepEqual(calc([{...event,notes:'Départ à 19h35'}]),calc([event]));
assert.deepEqual(calc([{section:'budget',day:'2027-01-19',amount:120,currency:'EUR',paid:true}]),[]);
assert.deepEqual(calc([{section:'activites',day:'2027-01-19',notes:''}],{...p,categories:{activites:true},offsets:[60]}),[]);
console.log('10 tests rappels natifs réussis');
