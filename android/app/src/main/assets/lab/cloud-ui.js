"use strict";
(function(){
 const access=document.getElementById("accessScreen"),local=document.getElementById("localScreen"),online=document.getElementById("onlineScreen"),section=document.getElementById("cloudPanel"),onlinePanel=document.getElementById("onlinePanel"),demo=document.getElementById("demoAccess"),auth=LabAuth;
 let busy=false,version=0,expiryTimer=null;
 function make(tag,txt){const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;return el}
 function button(txt,fn){const b=make("button",txt);b.type="button";b.onclick=fn;return b}
 function status(parent,txt){const p=make("p",txt);p.setAttribute("role","status");parent.append(p);return p}
 function screen(name){access.hidden=name!=="access";local.hidden=name!=="local";online.hidden=name!=="online";window.scrollTo(0,0)}
 function stopTimer(){if(expiryTimer!==null){clearInterval(expiryTimer);expiryTimer=null}}
 function login(message){
  ++version;stopTimer();onlinePanel.replaceChildren();screen("access");section.replaceChildren();
  const f=make("form"),email=make("input"),password=make("input"),le=make("label","Adresse e-mail"),lp=make("label","Mot de passe"),submit=make("button","Se connecter");
  email.type="email";email.required=true;email.autocomplete="username";password.type="password";password.required=true;password.autocomplete="current-password";
  le.append(email);lp.append(password);submit.type="submit";submit.className="primary";f.append(le,lp,submit);section.append(f);
  const msg=status(f,message||"Compte de test autorisé dans Development.");
  f.onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;demo.disabled=true;submit.disabled=true;const turn=++version;msg.textContent="Connexion…";const pw=password.value;password.value="";try{await auth.signIn(email.value,pw);if(turn===version)showOnline()}catch(e){if(turn===version)msg.textContent=e.name==="AbortError"?"Délai de connexion dépassé.":e.message||"Connexion impossible."}finally{busy=false;demo.disabled=false;submit.disabled=false}};
 }
 async function logout(message){if(busy)return;busy=true;stopTimer();++version;onlinePanel.replaceChildren();screen("access");section.replaceChildren();status(section,"Déconnexion…");demo.disabled=true;try{const ok=await auth.signOut();login(message||(ok?"Déconnecté.":"Déconnecté localement ; révocation serveur non confirmée."))}finally{busy=false;demo.disabled=false}}
 function periodText(row){if(row.date_mode==="month")return (row.window_start||"").slice(0,7)+" → "+(row.window_end||"").slice(0,7)+" · "+row.preferred_nights+" nuits";return (row.start_date||"")+" → "+(row.end_date||"")+(row.date_mode==="flex"?" · ±3 jours":"")}
 function showOnline(message){
  ++version;screen("online");onlinePanel.replaceChildren();onlinePanel.append(make("h1","Mes voyages en ligne"));status(onlinePanel,message||"Connecté à Development · voyages de test.");
  const list=make("div"),refresh=button("Actualiser",load),create=button("+ Créer un voyage",()=>showCreate()),out=button("Se déconnecter",()=>logout());create.className="primary";onlinePanel.append(create,list,refresh,out);
  let loading=false;
  async function load(){if(loading)return;loading=true;refresh.disabled=true;const turn=version;list.textContent="Chargement…";try{const rows=await auth.trips();if(turn!==version||!auth.connected())return;list.replaceChildren();if(!rows.length)list.append(make("p","Aucun voyage en ligne."));for(const row of rows){const item=make("section");item.className="panel";item.append(make("h3",String(row.title)),make("p",String(row.destination)+" · "+periodText(row)),button("Voir le budget",()=>showBudget(row)));list.append(item)}}catch(e){if(turn===version)list.textContent=e.message||"Connexion indisponible."}finally{loading=false;refresh.disabled=false}}
  stopTimer();expiryTimer=setInterval(()=>{if(!auth.connected()&&!busy)logout("Session expirée. Reconnecte-toi.")},1000);load();
 }
 function showCreate(){
  if(!auth.connected())return;
  ++version;onlinePanel.replaceChildren();onlinePanel.append(make("h1","Nouveau voyage en ligne"));
  const f=make("form"),fields=make("fieldset");fields.className="cloud-fields";f.append(fields);onlinePanel.append(f);
  const read=buildTripFields(fields),l=make("label","Fuseau horaire de la première destination"),tz=make("input");tz.type="text";tz.required=true;tz.placeholder="Ex. Asia/Tokyo, Europe/Paris";tz.maxLength=100;l.append(tz);fields.append(l);
  const submit=make("button","Créer le voyage"),cancel=button("Retour aux voyages",()=>showOnline());submit.className="primary";submit.type="submit";f.append(submit,cancel);const msg=status(f,"Les dépenses initiales sont créées automatiquement. Aucun transfert du mode démonstration.");
  let attempt=null,submitting=false;
  f.onsubmit=async e=>{e.preventDefault();if(submitting||!auth.connected())return;let payload;try{
    if(attempt)payload=attempt;else{const v=read(),p=v.period,zone=tz.value.trim();try{new Intl.DateTimeFormat("fr-FR",{timeZone:zone}).format()}catch{throw Error("Indique un fuseau horaire valide, par exemple Asia/Tokyo.")}
    payload={p_id:crypto.randomUUID(),p_destination_id:crypto.randomUUID(),p_title:v.title,p_destination:v.destination,p_timezone:zone,p_currency:v.currency,p_mode:p.mode,p_start:p.mode==="month"?null:p.start,p_end:p.mode==="month"?null:p.end,p_month_from:p.mode==="month"?p.monthFrom+"-01":null,p_month_to:p.mode==="month"?p.monthTo+"-01":null,p_nights:p.mode==="month"?p.nights:null};attempt=payload}
   }catch(err){msg.textContent=err.message;return}
   submitting=true;busy=true;fields.disabled=true;submit.disabled=true;cancel.disabled=true;msg.textContent="Enregistrement…";
   try{await auth.createTrip(payload);showOnline("Voyage créé. Budget initial disponible.")}catch(err){msg.textContent=(err.message||"Échec de connexion.")+" Réessaie avec les mêmes données ou reviens à la liste pour vérifier si le voyage existe.";submit.textContent="Réessayer";if(err.status===400||err.status===403){attempt=null;fields.disabled=false;submit.textContent="Créer le voyage"}}finally{submitting=false;busy=false;submit.disabled=false;cancel.disabled=false}
  };
 }
 async function showBudget(row){const turn=++version;onlinePanel.replaceChildren();onlinePanel.append(make("h1","Budget · "+String(row.title)),button("Retour aux voyages",()=>showOnline()));const list=make("div");onlinePanel.append(list);list.textContent="Chargement…";
  try{const rows=await auth.tripBudget(row.id);if(turn!==version||!auth.connected())return;list.replaceChildren();if(!rows.length)list.append(make("p","Aucune dépense."));for(const e of rows){const item=make("div");item.className="expense";item.append(make("strong",String(e.title)),make("span",e.amount===null?"À renseigner":String(e.amount)+" "+String(e.currency)));list.append(item)}}catch(e){if(turn===version)list.textContent=e.message||"Budget indisponible."}
 }
 demo.onclick=()=>{if(busy||auth.connected())return;screen("local")};
 document.getElementById("leaveDemo").onclick=()=>login();
 login();
})();
