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
const api={makeTrip,generate,addDestination,setExpense,categories,period,days,shift,validDate};if(typeof module!=="undefined")module.exports=api;else root.LabModel=api
})(globalThis);