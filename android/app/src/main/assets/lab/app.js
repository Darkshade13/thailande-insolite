"use strict";
const M=LabModel, key="evasion-lab-v20-local";
function el(tag,txt,cls){const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n}
function btn(txt,fn,cls){const b=el("button",txt,cls);b.type="button";b.onclick=fn;return b}
function input(parent,label,type,value,opts={}){const l=el("label",label),i=el("input");i.type=type;i.value=value||"";Object.assign(i,opts);l.append(i);parent.append(l);return i}
function buildTripFields(f,lookup,onKnownCity){const t=input(f,"Nom du voyage (facultatif)","text","",{maxLength:160}),choice=el("section",undefined,"date-section");choice.append(el("h3","Où partir ?"));const options=el("div",undefined,"date-modes"),choices={},area=el("div");choice.append(options,area);f.append(choice);let destinationMode="known",known="",compare="",knownLocation=null;
 let refreshKnownAdvice=()=>{};
 const resolvedLocation=()=>knownLocation||M.countryChoice(known)||M.exactCity({name:known});
 for(const [id,label] of [["known","Je sais où partir"],["compare","J’hésite"],["open","Inspirez-moi"]]){const b=btn(label,()=>{destinationMode=id;drawChoice()});choices[id]=b;options.append(b)}
 function drawChoice(){area.replaceChildren();refreshKnownAdvice=()=>{};for(const [id,b] of Object.entries(choices)){b.classList.toggle("selected",id===destinationMode);b.setAttribute("aria-pressed",String(id===destinationMode))}if(destinationMode==="open"){area.append(el("p","Décris tes envies à l’étape suivante. Évasion proposera des idées de destinations.","muted"));return}
 if(destinationMode==="compare"){const l=el("label","Destinations à comparer (2 à 8, une par ligne)"),a=el("textarea");a.rows=4;a.maxLength=1290;a.value=compare;a.placeholder="Japon\nThaïlande\nPortugal";a.oninput=()=>compare=a.value;l.append(a);area.append(l);return}
 const d=input(area,"Où rêves-tu de partir ?","text",known,{maxLength:160,placeholder:"Ex. Tokyo, Japon"}),suggestions=el("div",undefined,"location-suggestions"),remote=el("div",undefined,"location-suggestions"),msg=el("p");msg.setAttribute("role","status");let request=0,debounce=null;
 function chooseLocation(x){clearTimeout(debounce);request++;known=x.name;knownLocation=x;d.value=x.name;suggestions.replaceChildren();remote.replaceChildren();msg.textContent=x.name+(x.type==="country"?" · pays":x.region?" · "+x.region:x.country?" · "+x.country:"")+" sélectionné.";refreshKnownAdvice()}
 function hint(){suggestions.replaceChildren();for(const x of M.locationChoices(d.value).slice(0,6))suggestions.append(btn(x.name+" · "+(x.type==="country"?"Pays":x.country),()=>chooseLocation(x)))}
 d.oninput=()=>{known=d.value;knownLocation=null;request++;clearTimeout(debounce);remote.replaceChildren();msg.textContent="";hint();refreshKnownAdvice();if(lookup&&d.value.trim().length>=2&&!M.countryChoice(d.value))debounce=setTimeout(()=>{if(area.contains(d))search.click()},1600)};
 const search=btn("Rechercher en ligne",async()=>{const q=d.value.trim(),turn=++request;if(q.length<2||q.length>100){msg.textContent="Saisis entre 2 et 100 caractères.";return}search.disabled=true;msg.textContent="Recherche de villes…";remote.replaceChildren();try{const rows=await lookup(q);if(turn!==request||!area.contains(d))return;const candidates=M.locationCandidates(q,rows);msg.textContent=candidates.length?"Choisis le lieu correspondant.":"Aucun lieu trouvé. Précise le pays.";for(const x of candidates.filter(x=>!M.locationChoices(q).some(y=>y.name===x.name&&y.countryCode===x.countryCode)))remote.append(btn([x.name,x.region,x.country].filter(Boolean).join(" · "),()=>chooseLocation(x)))}catch(e){if(turn===request&&area.contains(d))msg.textContent="Recherche indisponible. Tu peux conserver la saisie manuelle."}finally{search.disabled=false}});
 area.append(suggestions);if(lookup)area.append(msg,remote);hint();
 if(onKnownCity){
  const notice=el("div",undefined,"known-destination-advice");
  area.append(notice);
  refreshKnownAdvice=()=>onKnownCity(resolvedLocation(),notice);
  refreshKnownAdvice();
 }

 }
 drawChoice();
 const section=el("section",undefined,"date-section");section.append(el("h3","Quand partir ?"));
 let mode="exact",start="",end="",selecting="start",cursor=new Date();cursor=new Date(cursor.getFullYear(),cursor.getMonth(),1);
 const modes=el("div",undefined,"date-modes"),body=el("div"),modeButtons={};
 for(const [key,label] of [["exact","Dates précises"],["flex","± 3 jours"],["month","Par mois"]]){modeButtons[key]=btn(label,()=>{mode=key;drawDates()});modes.append(modeButtons[key])}
 section.append(modes,body);f.append(section);
 let monthFrom="",monthTo="",nights=7;
 const fmt=v=>v?new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(v+"T00:00:00Z")):"À sélectionner";
 function localToday(){
  const now=new Date();
  return new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
 }
 function drawDates(){const today=localToday(),currentMonth=today.slice(0,7);body.replaceChildren();for(const k of Object.keys(modeButtons)){modeButtons[k].classList.toggle("selected",mode===k);modeButtons[k].setAttribute("aria-pressed",String(mode===k))}
 if(mode==="month"){const a=input(body,"Premier mois possible","month",monthFrom),b=input(body,"Dernier mois possible","month",monthTo),n=input(body,"Durée souhaitée (nuits)","number",String(nights),{min:"1",max:"365",step:"1"});a.min=currentMonth;a.oninput=()=>{monthFrom=a.value;if(!monthTo||monthTo<monthFrom){monthTo=monthFrom;b.value=monthTo}b.min=monthFrom};b.oninput=()=>monthTo=b.value;n.oninput=()=>nights=n.value===""?NaN:Number(n.value);b.min=monthFrom>currentMonth?monthFrom:currentMonth;body.append(el("p","Évasion pourra chercher la meilleure période dans ces mois selon le budget et les événements. Aucune date n'est réservée.","muted"));return}
 const pair=el("div",undefined,"date-pair");for(const [k,l,v] of [["start","Départ",start],["end","Retour",end]]){const b=btn(l+" · "+fmt(v),()=>{selecting=k;drawDates()},selecting===k?"date-field selected":"date-field");b.setAttribute("aria-pressed",String(selecting===k));pair.append(b)}body.append(pair);
 const head=el("div",undefined,"calendar-head"),prev=btn("‹",()=>{cursor=new Date(cursor.getFullYear(),cursor.getMonth()-1,1);drawDates()}),next=btn("›",()=>{cursor=new Date(cursor.getFullYear(),cursor.getMonth()+1,1);drawDates()});prev.disabled=cursor.getFullYear()*12+cursor.getMonth()<=Number(today.slice(0,4))*12+Number(today.slice(5,7))-1;prev.setAttribute("aria-label","Mois précédent");next.setAttribute("aria-label","Mois suivant");head.append(prev,el("strong",new Intl.DateTimeFormat("fr-FR",{month:"long",year:"numeric"}).format(cursor)),next);body.append(head);
 const cal=el("div",undefined,"calendar");for(const w of ["L","M","M","J","V","S","D"])cal.append(el("span",w,"weekday"));const offset=(cursor.getDay()+6)%7;for(let i=0;i<offset;i++)cal.append(el("span"));const y=cursor.getFullYear(),m=cursor.getMonth(),max=new Date(y,m+1,0).getDate();
 for(let i=1;i<=max;i++){const v=y+"-"+String(m+1).padStart(2,"0")+"-"+String(i).padStart(2,"0");const b=btn(String(i),()=>{if(selecting==="start"||!start||v<=start){start=v;if(end&&end<=start)end="";selecting="end"}else{end=v;selecting="start"}drawDates()},"cal-day");b.disabled=v<today;if(v===start||v===end)b.classList.add("edge");else if(start&&end&&v>start&&v<end)b.classList.add("between");b.setAttribute("aria-label",fmt(v));b.setAttribute("aria-pressed",String(v===start||v===end));cal.append(b)}body.append(cal);
 if(start&&end)body.append(el("p",M.days(start,end)+" nuits"+(mode==="flex"?" · décalage possible de 3 jours, à durée constante":""),"date-summary"));else body.append(el("p",selecting==="start"?"Sélectionne le départ.":"Sélectionne le retour.","muted"));
 if(mode==="flex")body.append(el("p","Si les hôtels sont complets aux dates préférées, Évasion peut proposer un décalage. Tu valides les nouvelles dates.","muted"));
 }drawDates();
 const read=()=>{
  const today=localToday();
  if(mode==="month"?monthFrom&&monthFrom<today.slice(0,7):start&&start<today)
   throw Error("Choisis un départ à partir d’aujourd’hui.");
  const p=M.period(mode,start,end,monthFrom,monthTo,nights),title=t.value.trim(),requestedDestinations=destinationMode==="known"?[known.trim()].filter(Boolean):destinationMode==="compare"?[...new Set(compare.split(/[\n;]+/).map(x=>x.trim()).filter(Boolean))]:[];if(destinationMode==="known"&&(!known.trim()||requestedDestinations.length>6)||destinationMode==="compare"&&(requestedDestinations.length<2||requestedDestinations.length>8)||requestedDestinations.some(q=>q.length>160))throw Error("Renseigne les destinations à étudier.");return {title,destination:destinationMode==="known"?known.trim():requestedDestinations.length===1?requestedDestinations[0]:"",destinationMode,requestedDestinations,knownLocation:destinationMode==="known"?resolvedLocation():null,period:p}};
 read.refreshKnownAdvice=()=>refreshKnownAdvice();
 read.extendStay=extra=>{
  const current=read().period,total=current.nights+extra;
  if(!Number.isInteger(extra)||extra<1||total>365)throw Error("Vérifie la durée du séjour.");
  if(mode==="month"){
   M.period(mode,start,end,monthFrom,monthTo,total);
   nights=total;
  }else{
   end=M.shift(start,total);
   selecting="end";
   cursor=new Date(end+"T12:00:00");
   cursor.setDate(1);
  }
  drawDates();
 };
 read.durationControl=()=>body.querySelector(mode==="month"?'input[type="number"]':".date-pair .date-field:last-child");
 return read;
}
const pinnedOriginLimit=5;
function travelHabits(){
 const defaults={origins:[],pinnedOrigins:[],adults:2,children:0,currency:"EUR"};
 const id=globalThis.LabAuth?.localAccountId?.();
 if(!id)return defaults;
 try{
  const raw=JSON.parse(localStorage.getItem("evasion-travel-habits-v1:"+id)||"{}");
  const pinnedOrigins=[];
  for(const name of Array.isArray(raw.pinnedOrigins)?raw.pinnedOrigins:[]){
   if(pinnedOrigins.length===pinnedOriginLimit)break;
   if(typeof name==="string"&&name.length<=160&&M.searchText(name)&&!pinnedOrigins.some(x=>M.searchText(x)===M.searchText(name)))pinnedOrigins.push(name.trim());
  }
  return {
   origins:Array.isArray(raw.origins)?raw.origins.filter(x=>typeof x?.name==="string"&&x.name.length<=160&&Number.isInteger(x.count)&&x.count>0).sort((a,b)=>b.count-a.count).slice(0,5):[],
   pinnedOrigins,
   adults:Number.isInteger(raw.adults)&&raw.adults>=1&&raw.adults<=20?raw.adults:defaults.adults,
   children:Number.isInteger(raw.children)&&raw.children>=0&&raw.children<=20?raw.children:defaults.children,
   currency:M.fxCurrency(raw.currency)||defaults.currency
  };
 }catch{return defaults}
}
function saveTravelHabits(habits){
 const id=globalThis.LabAuth?.localAccountId?.();
 if(!id)return false;
 try{
  localStorage.setItem("evasion-travel-habits-v1:"+id,JSON.stringify(habits));
  return true;
 }catch{return false}
}
function rememberTravelHabits(p){
 if(!p||!globalThis.LabAuth?.localAccountId?.())return;
 const habits=travelHabits(),origins=habits.origins.slice();
 if(p.origin){
  const match=origins.find(x=>M.searchText(x.name)===M.searchText(p.origin));
  if(match)match.count++;
  else origins.push({name:p.origin.slice(0,160),count:1});
 }
 saveTravelHabits({...habits,origins:origins.sort((a,b)=>b.count-a.count).slice(0,5),adults:p.adults,children:p.children,currency:p.budget_currency});
}
function preferenceIcon(id){const paths={any:"M12 3v18M3 12h18",relaxed:"M4 13c4 0 4 5 8 5s4-5 8-5M4 7h16",balanced:"M12 3v18M5 8h14M5 8l-3 6h6zM19 8l-3 6h6z",intense:"M4 19 10 5l4 9 2-5 4 10z",budget:"M3 7h18v13H3zM3 7l13-4v4M16 12h5",standard:"M4 18V7m0 8h16v5m-13-9h4v4m0-4h5a4 4 0 0 1 4 4",premium:"M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z",luxury:"M3 8l4-5h10l4 5-9 13zM3 8h18M7 3l5 18 5-18",price:"M4 7h16M4 12h10M4 17h7",experiences:"M12 3l3 5 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z",comfort:"M4 19V9a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v10M4 14h16",nature:"M12 3l-6 9h4l-6 7h16l-6-7h4zM12 19v3",beach:"M3 9c5-5 13-5 18 0H3zM12 9v12M3 20c4-3 7 3 11 0s5-2 7 0",culture:"M3 8 12 3l9 5M3 10h18M6 10v9m6-9v9m6-9v9M3 20h18",food:"M4 3v7m4-7v7M2 3v4a4 4 0 0 0 8 0V3M6 11v10M18 3c-3 3-4 6-4 10h4v8",adventure:"M3 20 9 5l4 8 3-5 5 12z",wellness:"M12 20c-5 0-9-6-8-10 4 0 7 3 8 6 1-3 4-6 8-6 1 4-3 10-8 10M12 16c-4-4-4-8 0-13 4 5 4 9 0 13",shopping:"M4 8h16l1 13H3zM8 8V5a4 4 0 0 1 8 0v3",nightlife:"M19 15A9 9 0 0 1 9 3a9 9 0 1 0 10 12",events:"M3 5h18v15H3zM7 3v4m10-4v4M3 10h18",romance:"M12 20 4 12a5 5 0 0 1 8-6 5 5 0 0 1 8 6z",family:"M5 21v-4a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v4M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8",wildlife:"M6 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4M18 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4M9 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4M15 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4M7 19c-4-4 2-9 5-9s9 5 5 9c-2 2-4 0-5 0s-3 2-5 0"};const ns="http://www.w3.org/2000/svg",s=document.createElementNS(ns,"svg"),p=document.createElementNS(ns,"path");s.setAttribute("viewBox","0 0 24 24");s.setAttribute("class","preference-icon");s.setAttribute("aria-hidden","true");p.setAttribute("d",paths[id]||paths.any);p.setAttribute("fill","none");p.setAttribute("stroke","currentColor");p.setAttribute("stroke-width","1.6");p.setAttribute("stroke-linecap","round");p.setAttribute("stroke-linejoin","round");s.append(p);return s}
function buildPreferenceFields(f,readTrip,lookup){
 let habits=travelHabits();
 const title=el("h3","Un séjour qui te ressemble");f.append(title,el("p","Évasion préparera un séjour selon tes choix. Tu peux laisser les envies facultatives vides.","muted"));
 const origin=input(f,"D’où pars-tu ?","search",habits.pinnedOrigins[0]||habits.origins[0]?.name||"",{maxLength:160,placeholder:"Ville ou aéroport de départ"}),adults=input(f,"Adultes","number",String(habits.adults),{min:"1",max:"20",step:"1",required:true}),children=input(f,"Enfants","number",String(habits.children),{min:"0",max:"20",step:"1",required:true}),budget=input(f,"Budget total pour tous les voyageurs (facultatif)","number","",{min:"0",max:"1000000000",step:"0.01",placeholder:"Montant global, transport compris"}),currency=input(f,"Devise du budget","text",habits.currency,{maxLength:3,required:true});
 const originOptions=el("div",undefined,"location-suggestions");
 const pinAction=btn("",toggleOriginPin),pinStatus=el("p",undefined,"muted");
 pinStatus.setAttribute("role","status");
 pinStatus.hidden=true;
 origin.parentElement.after(originOptions,pinAction,pinStatus);
 let originTimer=null,originSeq=0,originLocation=null;

 function renderPinAction(){
  const term=M.searchText(origin.value);
  const pinned=habits.pinnedOrigins.some(name=>M.searchText(name)===term);
  pinAction.hidden=!term;
  pinAction.textContent=pinned?"Retirer ce départ des favoris":"Épingler ce départ";
 }
 function reportPin(message=""){
  pinStatus.textContent=message;
  pinStatus.hidden=!message;
 }
 function toggleOriginPin(){
  const name=origin.value.trim(),term=M.searchText(name);
  if(!term||name.length>160)return;
  const current=travelHabits(),pinned=current.pinnedOrigins.some(x=>M.searchText(x)===term);
  if(!pinned&&current.pinnedOrigins.length>=pinnedOriginLimit){
   reportPin("Cinq départs sont déjà épinglés. Retire un favori avant d’en ajouter un.");
   return;
  }
  const pinnedOrigins=pinned?current.pinnedOrigins.filter(x=>M.searchText(x)!==term):[name,...current.pinnedOrigins];
  const updated={...current,pinnedOrigins};
  if(!saveTravelHabits(updated)){
   reportPin("Impossible d’enregistrer les favoris sur cet appareil.");
   return;
  }
  habits=updated;
  originSuggestions([],true);
  reportPin(pinned?name+" retiré des départs favoris.":name+" épinglé dans les départs favoris.");
 }
 function originSuggestions(rows=[],showAll=false){
  originOptions.replaceChildren();
  const term=M.searchText(origin.value);
  const matches=name=>showAll||!term||M.searchText(name).includes(term);
  const results=[
   ...habits.pinnedOrigins.filter(matches).map(name=>({name,favorite:true})),
   ...habits.origins.filter(x=>matches(x.name)),
   ...rows.filter(x=>x.type!=="country")
  ];
  const shown=new Set();
  for(const x of results){
   const name=M.searchText(x.name);
   if(!name||shown.has(name))continue;
   shown.add(name);
   const b=btn((x.favorite?"★ ":"")+x.name+(x.country?" · "+x.country:""),()=>{
    clearTimeout(originTimer);
    originSeq++;
    origin.value=x.name;
    originLocation=M.geoPoint(x)?x:M.exactCity({name:x.name});
    originOptions.replaceChildren();
    reportPin();
    renderPinAction();
    assess();
   });
   originOptions.append(b);
   if(shown.size===6)break;
  }
  renderPinAction();
 }
 origin.oninput=()=>{
  originLocation=null;
  clearTimeout(originTimer);
  reportPin();
  const term=origin.value.trim(),seq=++originSeq;
  originSuggestions(M.locationChoices(term));
  if(lookup&&term.length>=2)originTimer=setTimeout(async()=>{
   try{
    const rows=await lookup(term);
    if(seq===originSeq&&f.isConnected)originSuggestions(M.locationCandidates(term,rows));
   }catch{}
  },1600);
 };
 origin.onfocus=()=>originSuggestions([],true);
 originSuggestions([],true);
 function choose(label,entries,value){const box=el("fieldset",undefined,"choice-field");box.append(el("legend",label));const l=el("label",label,"visually-hidden"),s=el("select");for(const [v,t] of Object.entries(entries)){const o=el("option",t);o.value=v;s.append(o)}s.value=value;l.append(s);box.append(l);const chips=el("div",undefined,"choice-chips"),buttons=[];function paint(){for(const [v,b] of buttons){b.classList.toggle("selected",v===s.value);b.setAttribute("aria-pressed",String(v===s.value))}}for(const [v,t] of Object.entries(entries)){const b=btn("",()=>{s.value=v;paint();s.dispatchEvent(new Event("change",{bubbles:true}))});b.append(preferenceIcon(v),el("span",t));buttons.push([v,b]);chips.append(b)}box.append(chips);s.addEventListener("change",paint);paint();f.append(box);return s}
 const people=el("div",undefined,"field-pair");adults.parentElement.before(people);people.append(adults.parentElement,children.parentElement);const moneyFields=el("div",undefined,"money-fields");budget.parentElement.before(moneyFields);moneyFields.append(budget.parentElement,currency.parentElement);
 const pace=choose("Quel rythme te convient ?",M.paceLabels,"any"),comfort=choose("Quel confort souhaites-tu ?",M.comfortLabels,"any"),priority=choose("Qu’est-ce qui compte le plus ?",M.priorityLabels,"balanced");
 comfort.closest("fieldset").after(moneyFields);const interests=el("fieldset",undefined,"interest-field");interests.append(el("legend","Qu'est-ce qui te donne envie ? (facultatif)"));const checked=[];for(const [id,label] of Object.entries(M.interestLabels)){const l=el("label",undefined,"interest-chip"),c=el("input");c.type="checkbox";c.value=id;l.append(c,preferenceIcon(id),el("span",label));interests.append(l);checked.push(c)}f.append(interests);
 const l=el("label","Envies, événements incontournables ou contraintes (facultatif)"),notes=el("textarea");notes.maxLength=2000;notes.rows=3;notes.placeholder="Ex. un concert, une piscine privée, éviter les longs trajets";l.append(notes);f.append(l);
 const eventBox=el("details",undefined,"panel");eventBox.append(el("summary","Un événement incontournable ?"));const eventName=input(eventBox,"Nom de l’événement ou de l’artiste","text","",{maxLength:120}),eventDate=input(eventBox,"Date connue (facultative)","date","");const requiredLabel=el("label"),requiredEvent=el("input");requiredEvent.type="checkbox";requiredLabel.append(requiredEvent,document.createTextNode(" Cet événement doit faire partie du voyage"));eventBox.append(requiredLabel,el("p","Si tu connais la date, Évasion peut chercher une période compatible. La date saisie n’est pas une confirmation officielle.","muted"));const eventNote=el("p");eventNote.setAttribute("role","status");eventBox.append(eventNote);eventBox.classList.add("event-wish");f.append(eventBox);
 const read=()=>{const p=M.tripPreferences({adults:adults.value,children:children.value,budget:budget.value,budget_currency:currency.value,origin:origin.value,pace:pace.value,comfort:comfort.value,priority:priority.value,interests:checked.filter(c=>c.checked).map(c=>c.value),notes:notes.value});const wish=eventBox.hidden?null:M.eventWish(eventName.value,eventDate.value,requiredEvent.checked);const loc=originLocation&&M.geoPoint(originLocation)&&M.searchText(originLocation.name)===M.searchText(p.origin)?originLocation:M.exactCity({name:p.origin});const result=loc?{...p,origin_location:{name:loc.name,countryCode:loc.countryCode,latitude:loc.latitude,longitude:loc.longitude,timezone:loc.timezone}}:p;return wish?{...result,event_wish:wish}:result};
 function assessEvent(){eventNote.textContent="";try{const wish=M.eventWish(eventName.value,eventDate.value,requiredEvent.checked);if(!wish?.date)return;const e=M.eventDateOptions(readTrip().period,wish);eventNote.textContent=e.status==="outside"?"Cette date est hors de la période possible. Tu peux modifier tes dates ou conserver ton choix.":e.status==="travel-day"?"L’événement tombe sur un jour de départ ou de retour. Vérifie les horaires.":"Une période compatible est possible. Aucune date ne sera modifiée sans ton accord."}catch(e){if(eventName.value||eventDate.value||requiredEvent.checked)eventNote.textContent=e.message}}
 for(const c of [eventName,eventDate,requiredEvent]){c.addEventListener("input",assessEvent);c.addEventListener("change",assessEvent)}
 // The internal market engine can supply evidence later. Never display synthetic estimates.
 const diagnostic=el("section",undefined,"panel budget-advice");diagnostic.hidden=true;diagnostic.setAttribute("role","status");moneyFields.after(diagnostic);
 let market=null,kept=null,selectedDestination=null;
 function assess(){diagnostic.replaceChildren();diagnostic.hidden=true;let advice;try{advice=M.budgetAdvice(readTrip(),read(),market)}catch{return}
 if(!advice.visible){const p=read(),values=readTrip(),trip=selectedDestination?{...values,knownLocation:selectedDestination,destination:selectedDestination.name}:values,estimate=M.planningBudget(trip,p);if(!estimate){diagnostic.hidden=false;const hint=values.destinationMode==="open"&&!selectedDestination?"Le budget sera estimé après le choix des villes.":"L’enveloppe indicative nécessite un départ et une destination identifiés, ainsi qu’un budget en EUR.";diagnostic.append(el("small",hint));return}diagnostic.hidden=false;const money=n=>new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR",maximumFractionDigits:0}).format(n);diagnostic.append(el("small","ENVELOPPE INDICATIVE · HYPOTHÈSES DE PLANIFICATION"),el("strong",money(estimate.suggested)),el("p",money(estimate.low)+" à "+money(estimate.high)+" pour tous les voyageurs, transport et séjour compris."));diagnostic.append(el("small",estimate.travelers+" voyageurs · "+estimate.rooms+" chambre(s) estimée(s) · "+estimate.nights+" nuits"));for(const c of estimate.costs)diagnostic.append(el("small",({transport:"Aller-retour",hotel:"Hébergement",daily:"Repas, déplacements et activités",transfers:"Transferts entre étapes",reserve:"Marge pour imprévus"})[c.id]+" : "+money(c.low)+" – "+money(c.high)));if(estimate.fit==="below")diagnostic.append(el("p","Ton budget paraît insuffisant pour le niveau de confort choisi. Tu peux augmenter ton enveloppe, ajuster le confort ou comparer des dates plus avantageuses.","budget-alert"));if(estimate.fit==="below"&&["luxury","premium"].includes(p.comfort)){const alternative=M.planningBudget(trip,{...p,comfort:p.comfort==="luxury"?"premium":"standard"});if(alternative)diagnostic.append(el("small","À titre indicatif, un séjour "+M.comfortLabels[alternative.level].toLowerCase()+" représenterait "+money(alternative.low)+" à "+money(alternative.high)+"."));}else if(estimate.fit==="tight")diagnostic.append(el("p","Prévois une marge pour le niveau de confort choisi."));else if(estimate.fit==="within")diagnostic.append(el("p","Ton budget se situe dans l’enveloppe indicative ou au-dessus."));diagnostic.append(el("small","Estimation de travail, non fondée sur des offres en temps réel ; à affiner selon la destination, la saison et les réservations."),btn("Utiliser "+money(estimate.suggested),()=>{budget.value=String(estimate.suggested);assess()}));return}
 const key=JSON.stringify(advice);if(kept===key)return;
 const money=n=>new Intl.NumberFormat("fr-FR",{style:"currency",currency:advice.currency,maximumFractionDigits:2}).format(n);
 const current=M.comfortLabels[advice.requestedComfort],alternative=advice.alternative?M.comfortLabels[advice.alternative]:null;
 diagnostic.hidden=false;diagnostic.append(el("strong","Conseil budget et confort"),el("p",advice.status==="below"?(alternative?"Ton budget de "+money(advice.requestedBudget)+" correspond davantage à un séjour "+alternative+".":"Ton budget de "+money(advice.requestedBudget)+" est inférieur aux offres "+current+" observées.")+" Pour un séjour "+current+", prévois plutôt environ "+money(advice.suggestedBudget)+".":"Ton budget est proche du minimum observé pour un séjour "+current+". Pour plus de marge, prévois environ "+money(advice.suggestedBudget)+"."));
 diagnostic.append(el("p","Estimation issue d’offres comparables observées, sans garantie de disponibilité.","muted"));
 diagnostic.append(btn("Adapter mes choix",()=>{budget.focus();budget.scrollIntoView({block:"center"})}),btn("Conserver mes choix",()=>{kept=key;diagnostic.hidden=true}));
 }
 for(const c of [origin,adults,children,budget,currency,pace,comfort,priority]){c.addEventListener("input",()=>{kept=null;assess()});c.addEventListener("change",()=>{kept=null;assess()})}
 read.setBudget=(amount,unit)=>{
  const updated=M.tripPreferences({...read(),budget:amount,budget_currency:unit});
  budget.value=updated.budget===null?"":String(updated.budget);
  currency.value=updated.budget_currency;
  kept=null;assess();
  return {budget:updated.budget,budget_currency:updated.budget_currency};
 };
 read.paceControl=()=>pace.closest("fieldset").querySelector('button[aria-pressed="true"]');
 read.originControl=()=>origin;
 read.setOrigin=value=>{originLocation=value||null;assess()};read.refresh=()=>{assess();assessEvent()};read.setDestination=value=>{selectedDestination=value||null;kept=null;assess()};read.setMarketEvidence=value=>{market=value;kept=null;assess()};assess();return read;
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
const systemColors=matchMedia("(prefers-color-scheme:dark)");
let phoneTheme, appearanceMode="auto";
function syncTheme(){
 const root=document.documentElement;
 const forced=appearanceMode==="auto"?phoneTheme:appearanceMode;
 if(forced)root.dataset.theme=forced;
 else delete root.dataset.theme;
 globalThis.LabTheme?.postMessage?.(forced||(systemColors.matches?"dark":"light"));
}
function setAppearance(value){
 if(!["auto","light","dark"].includes(value))return;
 appearanceMode=value;
 try{
  if(value==="auto")localStorage.removeItem(key+"-theme-v2");
  else localStorage.setItem(key+"-theme-v2",value);
 }catch{}
 syncTheme();
}
try{
 const saved=localStorage.getItem(key+"-theme-v2");
 if(saved==="light"||saved==="dark")appearanceMode=saved;
}catch{}
window.addEventListener("evasion-phone-theme",({detail})=>{
 if(detail!=="light"&&detail!=="dark")return;
 phoneTheme=detail;
 syncTheme();
});
systemColors.addEventListener("change",syncTheme);
syncTheme();
