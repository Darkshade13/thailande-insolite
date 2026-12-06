"use strict";
const M=LabModel, key="evasion-lab-v20-local";
function el(tag,txt,cls){const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n}
function btn(txt,fn,cls){const b=el("button",txt,cls);b.type="button";b.onclick=fn;return b}
function input(parent,label,type,value,opts={}){const l=el("label",label),i=el("input");i.type=type;i.value=value||"";Object.assign(i,opts);l.append(i);parent.append(l);return i}
function buildTripFields(f,lookup){const t=input(f,"Nom du voyage (facultatif)","text","",{maxLength:160}),choice=el("section",undefined,"date-section");choice.append(el("h3","Où partir ?"));const options=el("div",undefined,"date-modes"),choices={},area=el("div");choice.append(options,area);f.append(choice);let destinationMode="known",known="",compare="",knownLocation=null;
 for(const [id,label] of [["known","Je sais où partir"],["compare","J’hésite"],["open","Inspirez-moi"]]){const b=btn(label,()=>{destinationMode=id;drawChoice()});choices[id]=b;options.append(b)}
 function drawChoice(){area.replaceChildren();for(const [id,b] of Object.entries(choices)){b.classList.toggle("selected",id===destinationMode);b.setAttribute("aria-pressed",String(id===destinationMode))}if(destinationMode==="open"){area.append(el("p","Décris tes envies à l’étape suivante. Évasion proposera des idées de destinations.","muted"));return}
 if(destinationMode==="compare"){const l=el("label","Destinations à comparer (2 à 8, une par ligne)"),a=el("textarea");a.rows=4;a.maxLength=1290;a.value=compare;a.placeholder="Japon\nThaïlande\nPortugal";a.oninput=()=>compare=a.value;l.append(a);area.append(l);return}
 const d=input(area,"Ville ou pays","text",known,{maxLength:160,placeholder:"Ex. Tokyo, Japon"}),suggestions=el("div"),remote=el("div"),msg=el("p");msg.setAttribute("role","status");let request=0;
 function chooseLocation(x){known=x.name;knownLocation=x;d.value=x.name;hint();remote.replaceChildren();msg.textContent=x.name+(x.region?" · "+x.region:"")+(x.country?" · "+x.country:"")+" sélectionné."}
 function hint(){suggestions.replaceChildren();for(const x of M.destinationMatches(d.value).slice(0,6))suggestions.append(btn(x.name+" · "+x.country,()=>chooseLocation(x)))}
 d.oninput=()=>{known=d.value;knownLocation=null;request++;remote.replaceChildren();msg.textContent="";hint()};
 const search=btn("Rechercher en ligne",async()=>{const q=d.value.trim(),turn=++request;if(q.length<2||q.length>100){msg.textContent="Saisis entre 2 et 100 caractères.";return}search.disabled=true;msg.textContent="Recherche de villes…";remote.replaceChildren();try{const rows=await lookup(q);if(turn!==request||!area.contains(d))return;msg.textContent=rows.length?"Résultats géographiques · GeoNames via Open-Meteo":"Aucun lieu trouvé. Essaie le nom d’une ville voisine.";for(const x of rows)remote.append(btn([x.name,x.region,x.country].filter(Boolean).join(" · "),()=>chooseLocation(x)))}catch(e){if(turn===request&&area.contains(d))msg.textContent="Recherche indisponible. Tu peux conserver la saisie manuelle."}finally{search.disabled=false}});
 area.append(suggestions);if(lookup)area.append(search,msg,remote);hint()}
 drawChoice();
 const section=el("section",undefined,"date-section");section.append(el("h3","Quand partir ?"));
 let mode="exact",start="",end="",selecting="start",cursor=new Date();cursor=new Date(cursor.getFullYear(),cursor.getMonth(),1);
 const modes=el("div",undefined,"date-modes"),body=el("div"),modeButtons={};
 for(const [key,label] of [["exact","Dates précises"],["flex","± 3 jours"],["month","Par mois"]]){modeButtons[key]=btn(label,()=>{mode=key;drawDates()});modes.append(modeButtons[key])}
 section.append(modes,body);f.append(section);
 let monthFrom="",monthTo="",nights=7;
 const fmt=v=>v?new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(v+"T00:00:00Z")):"À sélectionner";
 function drawDates(){body.replaceChildren();for(const k of Object.keys(modeButtons)){modeButtons[k].classList.toggle("selected",mode===k);modeButtons[k].setAttribute("aria-pressed",String(mode===k))}
 if(mode==="month"){const a=input(body,"Premier mois possible","month",monthFrom),b=input(body,"Dernier mois possible","month",monthTo),n=input(body,"Durée souhaitée (nuits)","number",String(nights),{min:"1",max:"365",step:"1"});a.oninput=()=>{monthFrom=a.value;if(!monthTo||monthTo<monthFrom){monthTo=monthFrom;b.value=monthTo}b.min=monthFrom};b.oninput=()=>monthTo=b.value;n.oninput=()=>nights=n.value===""?NaN:Number(n.value);b.min=monthFrom;body.append(el("p","Évasion pourra chercher la meilleure période dans ces mois selon le budget et les événements. Aucune date n'est réservée.","muted"));return}
 const pair=el("div",undefined,"date-pair");for(const [k,l,v] of [["start","Départ",start],["end","Retour",end]]){const b=btn(l+" · "+fmt(v),()=>{selecting=k;drawDates()},selecting===k?"date-field selected":"date-field");b.setAttribute("aria-pressed",String(selecting===k));pair.append(b)}body.append(pair);
 const head=el("div",undefined,"calendar-head"),prev=btn("‹",()=>{cursor=new Date(cursor.getFullYear(),cursor.getMonth()-1,1);drawDates()}),next=btn("›",()=>{cursor=new Date(cursor.getFullYear(),cursor.getMonth()+1,1);drawDates()});prev.setAttribute("aria-label","Mois précédent");next.setAttribute("aria-label","Mois suivant");head.append(prev,el("strong",new Intl.DateTimeFormat("fr-FR",{month:"long",year:"numeric"}).format(cursor)),next);body.append(head);
 const cal=el("div",undefined,"calendar");for(const w of ["L","M","M","J","V","S","D"])cal.append(el("span",w,"weekday"));const offset=(cursor.getDay()+6)%7;for(let i=0;i<offset;i++)cal.append(el("span"));const y=cursor.getFullYear(),m=cursor.getMonth(),max=new Date(y,m+1,0).getDate();
 for(let i=1;i<=max;i++){const v=y+"-"+String(m+1).padStart(2,"0")+"-"+String(i).padStart(2,"0");const b=btn(String(i),()=>{if(selecting==="start"||!start||v<=start){start=v;if(end&&end<=start)end="";selecting="end"}else{end=v;selecting="start"}drawDates()},"cal-day");if(v===start||v===end)b.classList.add("edge");else if(start&&end&&v>start&&v<end)b.classList.add("between");b.setAttribute("aria-label",fmt(v));b.setAttribute("aria-pressed",String(v===start||v===end));cal.append(b)}body.append(cal);
 if(start&&end)body.append(el("p",M.days(start,end)+" nuits"+(mode==="flex"?" · dates ajustables de 3 jours à chaque extrémité":""),"date-summary"));else body.append(el("p",selecting==="start"?"Sélectionne le départ.":"Sélectionne le retour.","muted"));
 if(mode==="flex")body.append(el("p","Les dates indiquées sont préférées, pas définitives. Les disponibilités et prix seront comparés ultérieurement.","muted"));
 }drawDates();
 return ()=>{const p=M.period(mode,start,end,monthFrom,monthTo,nights),title=t.value.trim(),requestedDestinations=destinationMode==="known"?[known.trim()].filter(Boolean):destinationMode==="compare"?[...new Set(compare.split(/[\n;]+/).map(x=>x.trim()).filter(Boolean))]:[];if(destinationMode==="known"&&requestedDestinations.length!==1||destinationMode==="compare"&&(requestedDestinations.length<2||requestedDestinations.length>8)||requestedDestinations.some(q=>q.length>160))throw Error("Renseigne les destinations à étudier.");return {title,destination:requestedDestinations.length===1?requestedDestinations[0]:"",destinationMode,requestedDestinations,knownLocation:destinationMode==="known"?knownLocation:null,period:p}}}
function buildPreferenceFields(f,readTrip){
 const title=el("h3","Personnaliser le voyage");f.append(title,el("p","Évasion préparera un séjour selon tes choix. Tu peux laisser les envies facultatives vides.","muted"));
 const origin=input(f,"Ville ou aéroport de départ (facultatif)","text","",{maxLength:160,placeholder:"Ex. Toulouse, Barcelone"}),adults=input(f,"Adultes","number","2",{min:"1",max:"20",step:"1",required:true}),children=input(f,"Enfants","number","0",{min:"0",max:"20",step:"1",required:true}),budget=input(f,"Budget total pour tous les voyageurs (facultatif)","number","",{min:"0",max:"1000000000",step:"0.01",placeholder:"Montant global, transport compris"}),currency=input(f,"Devise du budget","text","EUR",{maxLength:3,required:true});
 function choose(label,entries,value){const l=el("label",label),s=el("select");for(const [v,t] of Object.entries(entries)){const o=el("option",t);o.value=v;s.append(o)}s.value=value;l.append(s);f.append(l);return s}
 const pace=choose("Rythme",M.paceLabels,"any"),comfort=choose("Niveau de confort",M.comfortLabels,"any"),priority=choose("Priorité",M.priorityLabels,"balanced");
 const interests=el("fieldset");interests.append(el("legend","Qu'est-ce qui te donne envie ? (facultatif)"));const checked=[];for(const [id,label] of Object.entries(M.interestLabels)){const l=el("label"),c=el("input");c.type="checkbox";c.value=id;l.append(c,document.createTextNode(" "+label));interests.append(l);checked.push(c)}f.append(interests);
 const l=el("label","Envies, événements incontournables ou contraintes (facultatif)"),notes=el("textarea");notes.maxLength=2000;notes.rows=3;notes.placeholder="Ex. un concert, une piscine privée, éviter les longs trajets";l.append(notes);f.append(l);
 const read=()=>M.tripPreferences({adults:adults.value,children:children.value,budget:budget.value,budget_currency:currency.value,origin:origin.value,pace:pace.value,comfort:comfort.value,priority:priority.value,interests:checked.filter(c=>c.checked).map(c=>c.value),notes:notes.value});
 // The internal market engine can supply evidence later. Never display synthetic estimates.
 const diagnostic=el("section",undefined,"panel");diagnostic.hidden=true;diagnostic.setAttribute("role","status");comfort.parentElement.after(diagnostic);
 let market=null,kept=null;
 function assess(){diagnostic.replaceChildren();diagnostic.hidden=true;let advice;try{advice=M.budgetAdvice(readTrip(),read(),market)}catch{return}
 if(!advice.visible)return;
 const key=JSON.stringify(advice);if(kept===key)return;
 const money=n=>new Intl.NumberFormat("fr-FR",{style:"currency",currency:advice.currency,maximumFractionDigits:2}).format(n);
 const current=M.comfortLabels[advice.requestedComfort],alternative=advice.alternative?M.comfortLabels[advice.alternative]:null;
 diagnostic.hidden=false;diagnostic.append(el("strong","Conseil budget et confort"),el("p",advice.status==="below"?(alternative?"Ton budget de "+money(advice.requestedBudget)+" correspond davantage à un séjour "+alternative+".":"Ton budget de "+money(advice.requestedBudget)+" est inférieur aux offres "+current+" observées.")+" Pour un séjour "+current+", prévois plutôt environ "+money(advice.suggestedBudget)+".":"Ton budget est proche du minimum observé pour un séjour "+current+". Pour plus de marge, prévois environ "+money(advice.suggestedBudget)+"."));
 diagnostic.append(el("p","Estimation issue d’offres comparables observées, sans garantie de disponibilité.","muted"));
 diagnostic.append(btn("Adapter mes choix",()=>{budget.focus();budget.scrollIntoView({block:"center"})}),btn("Conserver mes choix",()=>{kept=key;diagnostic.hidden=true}));
 }
 for(const c of [origin,adults,children,budget,currency,pace,comfort,priority]){c.addEventListener("input",()=>{kept=null;assess()});c.addEventListener("change",()=>{kept=null;assess()})}
 read.refresh=assess;read.setMarketEvidence=value=>{market=value;kept=null;assess()};assess();return read;
}
function reservationDateControls(parent,trip,start,end,time,initial,editing){
 const b=M.tripDateBounds(trip);if(!b)return ()=>{};
 const wrap=el("section",undefined,"date-section"),hint=el("p","Période du voyage : "+b.min+" → "+b.max+(b.mode==="flex"?" (flexibilité incluse)":""));
 const open=el("label"),toggle=el("input");toggle.type="checkbox";open.append(toggle,document.createTextNode(" Autoriser les dates hors période"));
 const warning=el("p"),ackLabel=el("label"),ack=el("input");ack.type="checkbox";ackLabel.append(ack,document.createTextNode(" Je confirme cette réservation hors période."));warning.setAttribute("role","status");
 const clear=btn("Date et heure à confirmer",()=>{start.value="";end.value="";time.value="";ack.checked=false;draw()});
 parent.append(wrap);wrap.append(hint,open,warning,ackLabel,clear);
 if(!editing){start.value=M.validDate(initial)&&initial>=b.preferredStart&&initial<=b.preferredEnd?initial:b.preferredStart;}
 toggle.checked=M.reservationDateStatus(trip,start.value,end.value)==="outside";
 function draw(){
  for(const field of [start,end]){if(toggle.checked){field.removeAttribute("min");field.removeAttribute("max")}else{field.min=b.min;field.max=b.max}}
  const status=M.reservationDateStatus(trip,start.value,end.value);const outside=status==="outside";warning.hidden=status==="inside"||status==="unknown";warning.textContent=outside?"Attention : cette réservation est hors de la période du voyage. "+(toggle.checked?"Confirme pour continuer.":"Active l’autorisation pour choisir ces dates."):"Cette date est en dehors des dates préférées, mais reste dans la flexibilité prévue.";ackLabel.hidden=!outside||!toggle.checked;ack.disabled=ackLabel.hidden;if(ack.disabled)ack.checked=false;
 }
 for(const field of [start,end]){field.addEventListener("input",()=>{ack.checked=false;draw()});field.addEventListener("change",()=>{ack.checked=false;draw()})}
 toggle.onchange=()=>{ack.checked=false;draw()};draw();
 return ()=>{if(M.reservationDateStatus(trip,start.value,end.value)==="outside"&&(!toggle.checked||!ack.checked))throw Error("Confirme la réservation hors de la période du voyage.");};
}
try{const th=localStorage.getItem(key+"-theme");if(th==="light"||th==="dark")document.documentElement.dataset.theme=th}catch{}
function syncTheme(){const r=document.documentElement;const th=r.dataset.theme||(matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light");const button=document.getElementById("theme");button.textContent=r.dataset.theme==="light"?"☀":r.dataset.theme==="dark"?"☾":"◐";button.setAttribute("aria-label","Thème : "+(r.dataset.theme||"automatique"));if(globalThis.LabTheme?.postMessage)globalThis.LabTheme.postMessage(th)}
document.getElementById("theme").onclick=()=>{const r=document.documentElement;const next=({auto:"light",light:"dark",dark:"auto"})[r.dataset.theme||"auto"];if(next==="auto"){delete r.dataset.theme;localStorage.removeItem(key+"-theme")}else{r.dataset.theme=next;localStorage.setItem(key+"-theme",next)}syncTheme()};matchMedia("(prefers-color-scheme:dark)").addEventListener("change",syncTheme);syncTheme();