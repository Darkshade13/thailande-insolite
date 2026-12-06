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
 function showOnline(){
  screen("online");onlinePanel.replaceChildren();onlinePanel.append(make("h1","Mes voyages en ligne"));status(onlinePanel,"Connecté à Development · consultation uniquement.");
  const list=make("div"),refresh=button("Actualiser",load),out=button("Se déconnecter",()=>logout());onlinePanel.append(list,refresh,out);
  let loading=false;
  async function load(){if(loading)return;loading=true;refresh.disabled=true;const turn=version;list.textContent="Chargement…";try{const rows=await auth.trips();if(turn!==version||!auth.connected())return;list.replaceChildren();if(!rows.length)list.append(make("p","Aucun voyage en ligne."));for(const row of rows)list.append(make("p",String(row.title)+" · "+String(row.destination)))}catch(e){if(turn===version)list.textContent=e.message||"Connexion indisponible."}finally{loading=false;refresh.disabled=false}}
  stopTimer();expiryTimer=setInterval(()=>{if(!auth.connected()&&!busy)logout("Session expirée. Reconnecte-toi.")},1000);load();
 }
 demo.onclick=()=>{if(busy||auth.connected())return;screen("local")};
 document.getElementById("leaveDemo").onclick=()=>login();
 login();
})();
