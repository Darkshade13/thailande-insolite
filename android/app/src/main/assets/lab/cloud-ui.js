"use strict";
(function(){
 const section=document.getElementById("cloudPanel"),toggle=document.getElementById("cloudToggle"),auth=LabAuth;
 let busy=false;
 function make(tag,txt){const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;return el}
 function status(txt){const p=make("p",txt);p.setAttribute("role","status");section.append(p)}
 function draw(){
  section.replaceChildren();
  section.append(make("h2","Connexion Évasion Lab"));
  if(auth.connected()){
   status("Connecté à Development. Les voyages du serveur sont en lecture seule.");
   const refresh=make("button","Afficher mes voyages en ligne"),out=make("button","Déconnexion");
   refresh.type=out.type="button";section.append(refresh,out);
   const list=make("div");section.append(list);
   refresh.onclick=async()=>{if(busy)return;busy=true;refresh.disabled=true;list.textContent="Chargement…";try{const rows=await auth.trips();list.replaceChildren();if(!rows.length)list.append(make("p","Aucun voyage en ligne."));for(const row of rows){const p=make("p",String(row.title)+" · "+String(row.destination));list.append(p)}}catch(e){list.textContent=e.message||"Connexion indisponible."}finally{busy=false;refresh.disabled=false}};
   out.onclick=async()=>{out.disabled=true;const ok=await auth.signOut();draw();status(ok?"Déconnecté.":"Déconnecté localement ; révocation serveur non confirmée.")};
   return
  }
  status("Utilise un compte de test autorisé dans Development. Aucun transfert des voyages locaux.");
  const f=make("form"),email=make("input"),password=make("input"),le=make("label","Adresse e-mail"),lp=make("label","Mot de passe"),submit=make("button","Se connecter");
  email.type="email";email.required=true;email.autocomplete="username";password.type="password";password.required=true;password.autocomplete="current-password";
  le.append(email);lp.append(password);submit.type="submit";submit.className="primary";f.append(le,lp,submit);section.append(f);
  const msg=make("p");msg.setAttribute("role","status");f.append(msg);
  f.onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;submit.disabled=true;msg.textContent="Connexion…";const pw=password.value;password.value="";try{await auth.signIn(email.value,pw);draw()}catch(e){msg.textContent=e.name==="AbortError"?"Délai de connexion dépassé.":e.message||"Connexion impossible."}finally{busy=false;submit.disabled=false}};
 }
 toggle.onclick=()=>{section.hidden=!section.hidden;toggle.setAttribute("aria-expanded",String(!section.hidden));if(!section.hidden)draw()};
 // The session is deliberately memory-only; no persistent login or local import.
})();
