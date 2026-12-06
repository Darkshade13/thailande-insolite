"use strict";
const M=LabModel, key="evasion-lab-v20-local",view=document.getElementById("view");let data={trips:[],active:null},page="trips";
try{const saved=localStorage.getItem(key);if(saved){const v=JSON.parse(saved);if(Array.isArray(v.trips))data=v}}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(data))}catch{alert("Enregistrement local impossible.")}}
function el(tag,txt,cls){const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n}
function btn(txt,fn,cls){const b=el("button",txt,cls);b.type="button";b.onclick=fn;return b}
function active(){return data.trips.find(t=>t.id===data.active)}
function open(t,p="trips"){if(data.active!==t.id)planningDay="";data.active=t.id;page=p;save();render()}
function panel(title){const p=el("section",undefined,"panel");if(title)p.append(el("h2",title));view.append(p);return p}
function input(parent,label,type,value,opts={}){const l=el("label",label),i=el("input");i.type=type;i.value=value||"";Object.assign(i,opts);l.append(i);parent.append(l);return i}
function formTitle(title){view.replaceChildren();const p=panel(title);const f=el("form");p.append(f);return f}
function submit(f,fn){const b=el("button","Enregistrer","primary");b.type="submit";const a=el("div",undefined,"actions");a.append(b,btn("Annuler",render));f.append(a);f.onsubmit=e=>{e.preventDefault();try{fn();save();render()}catch(err){alert(err.message)}}}
function periodLabel(tr){const p=tr.period;if(p?.mode==="month")return p.monthFrom+(p.monthTo===p.monthFrom?"":" → "+p.monthTo)+" · "+p.nights+" nuits · dates à optimiser";return (tr.start||"")+" → "+(tr.end||"")+(p?.mode==="flex"?" · ±3 jours":"")}
function buildTripFields(f){const t=input(f,"Nom du voyage","text","",{required:true,maxLength:160}),d=input(f,"Première destination","text","",{required:true,maxLength:160});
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
 const c=input(f,"Devise principale","text","EUR",{required:true,maxLength:3});return ()=>{const p=M.period(mode,start,end,monthFrom,monthTo,nights);const title=t.value.trim(),destination=d.value.trim(),currency=c.value.trim().toUpperCase();if(!title||!destination||!(/^[A-Z]{3}$/).test(currency))throw Error("Vérifie le nom, la destination et la devise.");return {title,destination,currency,period:p}}}
function buildPreferenceFields(f,readTrip){
 const title=el("h3","Personnaliser le voyage");f.append(title,el("p","Ces choix serviront à comparer les propositions. Tu peux laisser les envies facultatives vides.","muted"));
 const origin=input(f,"Ville ou aéroport de départ (facultatif)","text","",{maxLength:160,placeholder:"Ex. Toulouse, Barcelone"}),adults=input(f,"Adultes","number","2",{min:"1",max:"20",step:"1",required:true}),children=input(f,"Enfants","number","0",{min:"0",max:"20",step:"1",required:true}),budget=input(f,"Budget total pour tous les voyageurs (facultatif)","number","",{min:"0",max:"1000000000",step:"0.01",placeholder:"Montant global, transport compris"}),currency=input(f,"Devise du budget","text","EUR",{maxLength:3,required:true});
 function choose(label,entries,value){const l=el("label",label),s=el("select");for(const [v,t] of Object.entries(entries)){const o=el("option",t);o.value=v;s.append(o)}s.value=value;l.append(s);f.append(l);return s}
 const pace=choose("Rythme",M.paceLabels,"any"),comfort=choose("Niveau de confort",M.comfortLabels,"any"),priority=choose("Priorité",M.priorityLabels,"balanced");
 const interests=el("fieldset");interests.append(el("legend","Qu'est-ce qui te donne envie ? (facultatif)"));const checked=[];for(const [id,label] of Object.entries(M.interestLabels)){const l=el("label"),c=el("input");c.type="checkbox";c.value=id;l.append(c,document.createTextNode(" "+label));interests.append(l);checked.push(c)}f.append(interests);
 const l=el("label","Envies, événements incontournables ou contraintes (facultatif)"),notes=el("textarea");notes.maxLength=2000;notes.rows=3;notes.placeholder="Ex. un concert, une piscine privée, éviter les longs trajets";l.append(notes);f.append(l);
 const read=()=>M.tripPreferences({adults:adults.value,children:children.value,budget:budget.value,budget_currency:currency.value,origin:origin.value,pace:pace.value,comfort:comfort.value,priority:priority.value,interests:checked.filter(c=>c.checked).map(c=>c.value),notes:notes.value});
 const diagnostic=el("section",undefined,"panel");diagnostic.setAttribute("role","status");f.append(diagnostic);
 function assess(){diagnostic.replaceChildren(el("h3","Budget et confort"));let result,p;try{p=read();result=M.budgetDiagnostic(readTrip(),p)}catch{diagnostic.append(el("p","Complète les dates et le nombre de voyageurs pour évaluer ton budget.","muted"));return}
 if(result.status==="no-budget"){diagnostic.append(el("p","Budget libre : aucune limite financière fixée."));return}
 const money=n=>new Intl.NumberFormat("fr-FR",{maximumFractionDigits:2}).format(n)+" "+p.budget_currency;
 diagnostic.append(el("p",money(result.perTraveler)+" par voyageur"+(result.nights?" · "+money(result.perTravelerNight)+" par voyageur et par nuit, tous frais compris":"")));
 if(result.status==="no-comfort")diagnostic.append(el("p","Choisis un niveau de confort si tu souhaites comparer les prix."));
 else diagnostic.append(el("p","Compatibilité "+M.comfortLabels[p.comfort]+" à vérifier : aucun relevé de prix comparable n’est disponible pour ces dates, cette destination et ces voyageurs."),el("p","Évasion ne modifiera pas ton budget automatiquement. Tu pourras privilégier le confort, ajuster les dates ou conserver ton budget.","muted"));
 }
 for(const c of [origin,adults,children,budget,currency,pace,comfort,priority]){c.addEventListener("input",assess);c.addEventListener("change",assess)}
 read.refresh=assess;assess();return read;
}
function newTrip(){const f=formTitle("Nouveau voyage"),read=buildTripFields(f),readPreferences=buildPreferenceFields(f,read);submit(f,()=>{const v=read(),p=v.period,trip=M.makeTrip(v.title,p.start,p.end,v.currency,p);trip.preferences=readPreferences();M.addDestination(trip,v.destination);data.trips.push(trip);data.active=trip.id})}
function addDest(t){const f=formTitle("Nouvelle destination"),n=input(f,"Ville ou étape","text","",{required:true,maxLength:160});submit(f,()=>M.addDestination(t,n.value))}
function demo(){const t=M.makeTrip("Japon – voyage fictif","2027-04-10","2027-04-24","JPY");M.addDestination(t,"Tokyo");M.addDestination(t,"Kyoto");data.trips.push(t);open(t)}
function edit(t,e){const f=formTitle(e.title);f.append(el("p",t.destinations.find(d=>d.id===e.destination)?.name||"","muted"));const a=input(f,"Montant total (vide = à renseigner)","number",e.amount===null?"":String(e.amount),{min:"0",step:"0.01"}),c=input(f,"Devise","text",e.currency||t.currency,{maxLength:3}),p=input(f,"Déjà payé","number",e.paid===null?"":String(e.paid),{min:"0",step:"0.01"});submit(f,()=>M.setExpense(e,a.value,c.value.trim().toUpperCase(),p.value))}

let planningDay="";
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
function reservationForm(t,event){const f=formTitle(event?"Modifier la réservation":"Ajouter une réservation"),title=input(f,"Nom de la réservation","text",event?.title||"",{required:true,maxLength:160});
 function choice(label,opts,value){const l=el("label",label),s=el("select");for(const [v,n] of opts){const o=el("option",n);o.value=v;s.append(o)}if(value)s.value=value;l.append(s);f.append(l);return s}
 const dest=choice("Destination",t.destinations.map(d=>[d.id,d.name]),event?.destination),cat=choice("Type",M.categories,event?.category);
 if(event){dest.disabled=true;cat.disabled=true}
 const start=input(f,"Date de début (facultative)","date",event?.start||""),end=input(f,"Date de fin (facultative)","date",event?.end||""),time=input(f,"Heure de début (facultative)","time",event?.time||"");
 const checkDates=reservationDateControls(f,t,start,end,time,planningDay,Boolean(event));
 const status=choice("Statut",[["planned","À organiser"],["confirmed","Réservé / confirmé"]],event?.status||"planned"),url=input(f,"Lien de la réservation (facultatif)","url",event?.url||"",{maxLength:2048}),notes=input(f,"Notes","text",event?.notes||"",{maxLength:2000});
 const linkBox=el("div",undefined,"reservation-link");let linkChoice=null;
 function refreshLink(){linkBox.replaceChildren();linkChoice=null;if(event)return;const e=M.availableExpense(t,dest.value,cat.value);if(!e){linkBox.append(el("p","Une nouvelle ligne sera créée dans le budget.","muted"));return}
 if(!e.manual&&e.amount===null&&e.paid===null){linkBox.append(el("p","La ligne à renseigner sera automatiquement associée à cette réservation.","muted"));return}
 const l=el("label","Cette catégorie contient une dépense déjà saisie. "),s=el("select");for(const [v,n] of [["","Choisir une option"],["reuse","Associer la dépense existante"],["separate","Créer une dépense distincte"]]){const o=el("option",n);o.value=v;s.append(o)}s.required=true;l.append(s);linkBox.append(l);linkChoice=s}
 f.append(linkBox);dest.onchange=refreshLink;cat.onchange=refreshLink;refreshLink();
 f.append(el("p","Le lien est conservé localement. Les prix et disponibilités ne sont pas encore récupérés automatiquement. Les montants restent modifiables dans Budget.","muted"));
 submit(f,()=>{checkDates();const v={title:title.value,destination:dest.value,category:cat.value,start:start.value,end:end.value,time:time.value,status:status.value,url:url.value,notes:notes.value,linkExisting:linkChoice?linkChoice.value==="reuse":undefined};const e=event?M.editReservation(t,event.id,v):M.addReservation(t,v);if(e.start)planningDay=e.start;page="planning"});
}
function showPlanning(t){const p=panel(t.title);p.append(el("p","Réservations et programme du jour","muted"),btn("+ Ajouter une réservation",()=>reservationForm(t),"primary"));
 if(!planningDay||!M.validDate(planningDay))planningDay=M.tripDateBounds(t)?.preferredStart||M.events(t).find(e=>e.start)?.start||new Date().toISOString().slice(0,10);
 const nav=el("div",undefined,"planning-days"),day=el("input");day.type="date";day.value=planningDay;day.setAttribute("aria-label","Journée du planning");
 day.onchange=()=>{if(M.validDate(day.value)){planningDay=day.value;render()}};
 nav.append(btn("‹",()=>{planningDay=M.shift(planningDay,-1);render()}),day,btn("›",()=>{planningDay=M.shift(planningDay,1);render()}));p.append(nav);
 function row(s,e){const details=el("details",undefined,"booking"),sum=el("summary"),dest=t.destinations.find(d=>d.id===e.destination)?.name||"",label=M.categories.find(c=>c[0]===e.category)?.[1]||e.category;
 sum.append(el("strong",e.title),el("small",(e.start===planningDay&&e.time?e.time+" · ":"")+dest+" · "+label+" · "+(e.status==="confirmed"?"Confirmé":"À organiser")));details.append(sum);
 details.append(el("p",e.start?(e.start+(e.end&&e.end!==e.start?" → "+e.end:"")):"Date à confirmer","muted"));
 if(e.url){let host="Lien enregistré";try{host=new URL(e.url).hostname}catch{}details.append(el("p","Source : "+host,"muted"))}
 if(e.notes)details.append(el("p",e.notes));
 const a=el("div",undefined,"actions");a.append(btn("Modifier",()=>reservationForm(t,e)),btn("Voir le budget",()=>open(t,"budget")));details.append(a);s.append(details)}
 const dayPanel=panel("Programme du jour"),today=M.eventsOn(t,planningDay);if(!today.length)dayPanel.append(el("p","Aucun événement prévu cette journée.","empty"));for(const e of today)row(dayPanel,e);
 const missing=M.unscheduled(t);if(missing.length){const s=panel("Dates à confirmer");for(const e of missing)row(s,e)}
}

function render(){view.replaceChildren();document.getElementById("tripsNav").classList.toggle("selected",page==="trips");document.getElementById("budgetNav").classList.toggle("selected",page==="budget");document.getElementById("planningNav").classList.toggle("selected",page==="planning");const t=active();
if(page==="trips"){const p=panel("Mes voyages");const a=el("div",undefined,"actions");a.append(btn("+ Créer un voyage",newTrip,"primary"),btn("Voyage démo Japon",demo));p.append(a);if(!data.trips.length)p.append(el("p","Aucun voyage pour le moment.","empty"));for(const tr of data.trips){const b=btn(tr.title,()=>open(tr),"trip");b.append(el("div",periodLabel(tr),"muted"));p.append(b)}
if(t){const d=panel();d.append(el("h2",t.title,"trip-title"),el("p",t.destinations.length+" destination(s) · "+t.expenses.length+" dépenses","muted"));for(const dest of t.destinations)d.append(el("p",dest.name));const actions=el("div",undefined,"actions");actions.append(btn("+ Destination",()=>addDest(t),"primary"),btn("Voir le budget",()=>open(t,"budget")),btn("Voir le planning",()=>open(t,"planning")),btn("Supprimer ce voyage",()=>{if(confirm("Supprimer uniquement ce voyage fictif ?")){data.trips=data.trips.filter(x=>x.id!==t.id);data.active=null;save();render()}},"danger"));d.append(actions)}return}
if(page==="planning"){if(!t){const p=panel("Planning");p.append(el("p","Crée ou sélectionne un voyage.","empty"),btn("Mes voyages",()=>{page="trips";render()}))}else showPlanning(t);return}
if(!t){const p=panel("Budget");p.append(el("p","Crée ou sélectionne un voyage pour voir son budget.","empty"),btn("Mes voyages",()=>{page="trips";render()}));return}
const p=panel(t.title);p.append(el("p","Dépenses générées par destination","muted"));const totals={};let missing=0;for(const e of t.expenses){if(e.amount===null)missing++;else{const v=totals[e.currency]||[0,0];v[0]+=e.amount;v[1]+=e.paid||0;totals[e.currency]=v}}for(const [c,v] of Object.entries(totals))p.append(el("p",new Intl.NumberFormat("fr-FR").format(v[0])+" "+c+" · payé "+new Intl.NumberFormat("fr-FR").format(v[1])+" "+c,"amount"));p.append(el("p",missing+" dépense(s) à renseigner","muted"),btn("Régénérer sans doublon",()=>{const n=M.generate(t);save();render();alert(n+" nouvelle(s) ligne(s).")}));
for(const d of t.destinations){const s=panel(d.name);for(const e of t.expenses.filter(x=>x.destination===d.id)){const r=el("div",undefined,"expense"),l=el("div");l.append(el("strong",e.title),el("div",e.amount===null?"À renseigner":new Intl.NumberFormat("fr-FR").format(e.amount)+" "+e.currency,"amount"));if(e.paid!==null)l.append(el("small","Payé : "+e.paid+" "+e.currency));r.append(l,btn("Modifier",()=>edit(t,e)));s.append(r)}}}
document.getElementById("planningNav").onclick=()=>{page="planning";render()};document.getElementById("tripsNav").onclick=()=>{page="trips";render()};document.getElementById("budgetNav").onclick=()=>{page="budget";render()};
try{const th=localStorage.getItem(key+"-theme");if(th==="light"||th==="dark")document.documentElement.dataset.theme=th}catch{}
function syncTheme(){const r=document.documentElement;const th=r.dataset.theme||(matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light");const button=document.getElementById("theme");button.textContent=r.dataset.theme==="light"?"☀":r.dataset.theme==="dark"?"☾":"◐";button.setAttribute("aria-label","Thème : "+(r.dataset.theme||"automatique"));if(globalThis.LabTheme?.postMessage)globalThis.LabTheme.postMessage(th)}
document.getElementById("theme").onclick=()=>{const r=document.documentElement;const next=({auto:"light",light:"dark",dark:"auto"})[r.dataset.theme||"auto"];if(next==="auto"){delete r.dataset.theme;localStorage.removeItem(key+"-theme")}else{r.dataset.theme=next;localStorage.setItem(key+"-theme",next)}syncTheme()};matchMedia("(prefers-color-scheme:dark)").addEventListener("change",syncTheme);syncTheme();render();