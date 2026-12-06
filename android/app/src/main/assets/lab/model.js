(function(root){
"use strict";
const categories=[["hotel","Hébergement"],["transport","Transports"],["activity","Activités"],["other","Autres dépenses"]];
function id(){return globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2)}
function makeTrip(title,start,end,currency){if(!title.trim()||!start||!end||end<start||!/^[A-Z]{3}$/.test(currency))throw Error("Vérifie le titre, les dates et la devise.");return {id:id(),title:title.trim(),start,end,currency,destinations:[],expenses:[]}}
function generate(trip){let n=0;for(const d of trip.destinations){for(const [category,title] of categories){const key=d.id+":"+category;if(!trip.expenses.some(x=>x.key===key||x.destination===d.id&&x.category===category)){trip.expenses.push({id:id(),key,destination:d.id,category,title,amount:null,currency:null,paid:null,manual:false});n++}}}return n}
function addDestination(trip,name){if(!name.trim())throw Error("Indique la destination.");trip.destinations.push({id:id(),name:name.trim()});return generate(trip)}
function setExpense(e,amount,currency,paid){const a=amount===""?null:Number(amount),p=paid===""?null:Number(paid);if(a!==null&&(!Number.isFinite(a)||a<0||!/^[A-Z]{3}$/.test(currency))||p!==null&&(!Number.isFinite(p)||p<0||a===null||p>a))throw Error("Vérifie le montant et l'acompte.");Object.assign(e,{amount:a,currency:a===null?null:currency,paid:p,manual:true})}
const api={makeTrip,generate,addDestination,setExpense,categories};if(typeof module!=="undefined")module.exports=api;else root.LabModel=api
})(globalThis);