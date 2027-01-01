"use strict";
(()=>{
 const reduced=matchMedia("(prefers-reduced-motion: reduce)");
 const overlay=document.createElement("div");
 overlay.id="wait-overlay";overlay.hidden=true;
 overlay.setAttribute("aria-hidden","true");document.body.append(overlay);
 let timer,transitioning=false;
 function syncOverlay(){
  const target=[...document.querySelectorAll(".wait-primary")].find(el=>el.getClientRects().length);
  const hide=reduced.matches||(!target&&!transitioning)||!!document.querySelector(".trip-saving");
  if(overlay.hidden!==hide)overlay.hidden=hide;
  overlay.dataset.motion=target?.dataset.wait||"10";
 }
 function transition(){
  clearTimeout(timer);
  transitioning=true;
  timer=setTimeout(()=>{transitioning=false;syncOverlay()},900);
 }
 reduced.addEventListener("change",syncOverlay);
 // One complete Cœur or loop, independent of the navigation logo.
 if(!reduced.matches){
  const splash=document.createElement("button");
  splash.type="button";
  splash.id="launch-screen";
  splash.dataset.motion="14";
  splash.setAttribute("aria-label","Passer l’animation de démarrage");
  document.body.prepend(splash);
  const timeout=setTimeout(close,4000);
  function close(){
   clearTimeout(timeout);
   reduced.removeEventListener("change",close);
   splash.remove();
  }
  splash.addEventListener("click",close);
  reduced.addEventListener("change",close);
 }
 const rules=[
  [/photograph|photo/i,"09"],[/itinéraire|trajet|départ|calcul du/i,"08"],
  [/carnet protégé|^Ouverture hors connexion/i,"11"],[/lecture des données|synchronisation/i,"12"],
  [/déconnexion|réseau/i,"13"],[/^Connexion/i,"01"],
  [/avis officiel|vérification du compte/i,"02"],[/ville|destination|escale/i,"03"],
  [/hébergement|chambre|disponibilit|marge de 3 jours/i,"04"],
  [/enregistrement|intégration de tes choix|ajout au planning/i,"05"],
  [/activit|lieux|préparation en cours/i,"06"]
 ];
 function refresh(el){
  if(!el||!el.matches("p,small,span,div,section,output,[role=status]"))return;
  const label=el.firstChild?.nodeType===3?el.firstChild.textContent.trim():"";
  const waiting=el.classList.contains("ev-loading")||(/…$/.test(label)&&/^(Chargement|Recherche|Calcul|Lecture|Ouverture|Vérification|Identification|Consultation|Enregistrement|Préparation|Connexion|Déconnexion|Synchronisation|Ajout|Évasion prépare|Voyage créé)/i.test(label));
  if(el.classList.contains("trip-saving"))el.dataset.wait="05";
  else if(waiting)el.dataset.wait=rules.find(([re])=>re.test(label))?.[1]||"07";
  else delete el.dataset.wait;
  if(waiting||el.classList.contains("wait-primary"))el.classList.toggle("wait-primary",waiting&&!/arrière-plan/i.test(label)&&!el.closest("figure,.trip-saving")&&el.dataset.wait!=="09"&&el.tagName!=="SPAN"&&el.tagName!=="SMALL");
 }
 const watch="p,small,span,output,[role=status],.ev-loading,.trip-library,.wizard-label";
 let step="";
 new MutationObserver(records=>{
  for(const record of records){
   refresh(record.target.nodeType===3?record.target.parentElement:record.target);
   for(const node of record.addedNodes){
    if(node.nodeType!==1)continue;
    refresh(node);
    node.querySelectorAll(watch).forEach(refresh);
    const label=node.matches(".wizard-label")?node:node.querySelector(".wizard-label");
    if(label&&label.textContent!==step){
     step=label.textContent;transition();
    }
   }
  }
  syncOverlay();
 }).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["class","hidden","open"]});
})();
