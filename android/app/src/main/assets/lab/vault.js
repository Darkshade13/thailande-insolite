"use strict";
(function(root){
 const prefix="evasion-lab-vault-v1:",limit=2400000,checkedLimit=100,preparationLimit=checkedLimit,uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,encoder=new TextEncoder(),decoder=new TextDecoder();
 function scope(account,trip){return uuid.test(account||"")&&uuid.test(trip||"")?prefix+account.toLowerCase()+":"+trip.toLowerCase():null}
 function validScope(s){return typeof s==="string"&&s.startsWith(prefix)&&s.slice(prefix.length).split(":").length===2&&s.slice(prefix.length).split(":").every(x=>uuid.test(x))}
 function b64(bytes){let s="";for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)}
 function bytes(s,max=limit*2){if(typeof s!=="string"||s.length>max||!/^[A-Za-z0-9+/]*={0,2}$/.test(s))throw Error("Format invalide");return Uint8Array.from(atob(s),x=>x.charCodeAt(0))}
 function checkPass(p){if(typeof p!=="string"||p.length<12||p.length>128)throw Error("Choisis une phrase secrète de 12 à 128 caractères.")}
 async function derive(p,salt){checkPass(p);const base=await root.crypto.subtle.importKey("raw",encoder.encode(p),"PBKDF2",false,["deriveKey"]);return root.crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt,iterations:600000},base,{name:"AES-GCM",length:256},false,["encrypt","decrypt"])}
 function aad(s){return encoder.encode(s+"|AES-GCM|PBKDF2-SHA256|600000")}
 async function seal(s,p,value){if(!validScope(s))throw Error("Carnet invalide");const clear=encoder.encode(JSON.stringify(value));if(clear.length>limit)throw Error("Carnet trop volumineux. Supprime un document.");const salt=root.crypto.getRandomValues(new Uint8Array(16)),iv=root.crypto.getRandomValues(new Uint8Array(12)),key=await derive(p,salt);const cipher=await root.crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:aad(s)},key,clear);return JSON.stringify({v:1,salt:b64(salt),iv:b64(iv),cipher:b64(new Uint8Array(cipher))})}
 async function open(s,p,raw){if(!validScope(s)||typeof raw!=="string"||raw.length>limit*1.5+500)throw Error("Carnet invalide");checkPass(p);try{const e=JSON.parse(raw);if(e.v!==1)throw Error();const salt=bytes(e.salt,32),iv=bytes(e.iv,24),cipher=bytes(e.cipher,limit*1.5+100);if(salt.length!==16||iv.length!==12||cipher.length>limit+16)throw Error();const key=await derive(p,salt),clear=await root.crypto.subtle.decrypt({name:"AES-GCM",iv,additionalData:aad(s)},key,cipher),v=JSON.parse(decoder.decode(clear));if(v?.v!==1||!Array.isArray(v.docs)||v.docs.length>3||!Array.isArray(v.checked)||v.checked.length>checkedLimit)throw Error();if(v.preparations!==undefined)validatePreparations(v.preparations);return v}catch{throw Error("Phrase secrète incorrecte ou carnet endommagé.")}}
 function list(storage){const keys=[];for(let i=0;i<storage.length;i++){const k=storage.key(i);if(validScope(k))keys.push(k)}return keys.sort().slice(0,20)}
 function documentType(a){if(a[0]===37&&a[1]===80&&a[2]===68&&a[3]===70&&a[4]===45)return "application/pdf";if(a[0]===255&&a[1]===216&&a[2]===255)return "image/jpeg";if([137,80,78,71,13,10,26,10].every((x,i)=>a[i]===x))return "image/png";return null}
 async function importDocument(file){if(!file||!Number.isInteger(file.size)||file.size<=0||file.size>700000)throw Error("Document limité à 700 Ko.");const a=new Uint8Array(await file.arrayBuffer()),type=documentType(a);if(!type)throw Error("Formats acceptés : PDF, JPEG et PNG.");return {id:root.crypto.randomUUID(),name:String(file.name||"Document").slice(0,120),type,size:a.length,data:b64(a)}}
 function preparation({id,title,due="",description=""}){
  if(typeof id!=="string"||!id.startsWith("custom:")||!uuid.test(id.slice(7)))throw Error("Identifiant du préparatif invalide.");
  title=typeof title==="string"?title.trim():"";
  if(!title||title.length>160)throw Error("Renseigne un titre de 1 à 160 caractères.");
  if(typeof description!=="string"||description.length>2000)throw Error("La description est limitée à 2 000 caractères.");
  if(due!==""){
   const date=new Date(due+"T12:00:00Z");
   if(typeof due!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(due)||!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==due)
    throw Error("Vérifie la date d’échéance.");
  }
  return {id,title,due,description};
 }
 function validatePreparations(preparations){
  if(!Array.isArray(preparations)||preparations.length>preparationLimit)throw Error("Maximum "+preparationLimit+" préparatifs personnalisés.");
  const ids=new Set();
  for(const entry of preparations){
   const {id}=preparation(entry);
   if(ids.has(id))throw Error("Préparatif en double.");
   ids.add(id);
  }
 }
 function checklist(snapshot,preparations=[]){
  const out=[{id:"passport",label:"Vérifier les passeports et formalités d’entrée"},
   {id:"insurance",label:"Vérifier l’assurance voyage"},
   {id:"documents",label:"Préparer les justificatifs et confirmations"},
   {id:"connectivity",label:"Préparer la connexion et les moyens de paiement"}];
  if(snapshot&&Array.isArray(snapshot.events)){
   for(const event of snapshot.events.filter(e=>e.confidence!=="confirmed").slice(0,40))out.push({id:"booking:"+event.id,label:"Confirmer : "+event.title});
   if(snapshot.expenses?.some(e=>e.amount==null))out.push({id:"budget",label:"Compléter les dépenses sans montant"});
   if(snapshot.stages?.some(s=>!s.arrival_date||!s.departure_date))out.push({id:"dates",label:"Préciser les dates des étapes"});
  }
  return out.concat(preparations.map(entry=>({id:entry.id,label:entry.title,due:entry.due,description:entry.description,personal:true})));
 }
 const api={scope,seal,open,list,importDocument,documentType,checklist,preparation,preparationLimit,checkedLimit};if(typeof module!=="undefined")module.exports=api;else root.LabVault=api;
})(globalThis);
