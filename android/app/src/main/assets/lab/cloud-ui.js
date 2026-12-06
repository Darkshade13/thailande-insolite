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
  async function load(){if(loading)return;loading=true;refresh.disabled=true;const turn=version;list.textContent="Chargement…";try{const rows=await auth.trips();if(turn!==version||!auth.connected())return;list.replaceChildren();if(!rows.length)list.append(make("p","Aucun voyage en ligne."));for(const row of rows){const item=make("section");item.className="panel";item.append(make("h3",String(row.title)),make("p",String(row.destination)+" · "+periodText(row)),button("Voir le budget",()=>showBudget(row)),button("Planning",()=>showPlanning(row)),button("+ Destination",()=>showAddDestination(row)),button("+ Réservation",()=>showReservation(row)));list.append(item)}}catch(e){if(turn===version)list.textContent=e.message||"Connexion indisponible."}finally{loading=false;refresh.disabled=false}}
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
 function writeForm(title,back){
  ++version;onlinePanel.replaceChildren();onlinePanel.append(make("h1",title));const f=make("form"),fields=make("fieldset");fields.className="cloud-fields";f.append(fields);onlinePanel.append(f);const submit=make("button","Enregistrer"),cancel=button("Annuler",back);submit.type="submit";submit.className="primary";f.append(submit,cancel);const msg=status(f,"");
  function run(fn){f.onsubmit=async e=>{e.preventDefault();if(busy||!auth.connected())return;busy=true;fields.disabled=true;submit.disabled=true;cancel.disabled=true;msg.textContent="Enregistrement…";try{await fn()}catch(err){msg.textContent=err.message||"Enregistrement impossible.";if(err.conflict)submit.hidden=true}finally{busy=false;fields.disabled=false;submit.disabled=false;cancel.disabled=false}}}
  return {fields,msg,run}
 }
 function showAddDestination(row){
  const f=writeForm("Ajouter une destination",()=>showOnline()),name=input(f.fields,"Ville ou étape","text","",{required:true,maxLength:160}),tz=input(f.fields,"Fuseau horaire","text",row.timezone,{required:true,maxLength:100}),currency=input(f.fields,"Devise","text",row.currency,{required:true,maxLength:3});
  const id=crypto.randomUUID();let pending=null;
  f.run(async()=>{const v={p_id:id,p_trip:row.id,p_name:name.value.trim(),p_timezone:tz.value.trim(),p_currency:currency.value.trim().toUpperCase()};
   if(!v.p_name||!/^[A-Z]{3}$/.test(v.p_currency))throw Error("Vérifie la destination et la devise.");try{new Intl.DateTimeFormat("fr-FR",{timeZone:v.p_timezone}).format()}catch{throw Error("Fuseau horaire invalide.")}
   if(pending&&JSON.stringify(pending)!==JSON.stringify(v))throw Error("Une tentative a déjà été envoyée. Reviens au budget pour vérifier avant de changer les données.");pending=v;
   await auth.addDestination(v);showBudget(row,"Destination ajoutée. Budget généré.")});
 }
 async function showBudget(row,message){const turn=++version;onlinePanel.replaceChildren();onlinePanel.append(make("h1","Budget · "+String(row.title)),button("Retour aux voyages",()=>showOnline()),button("+ Destination",()=>showAddDestination(row)),button("+ Dépense",()=>showAddExpense(row)));if(message)status(onlinePanel,message);const list=make("div");onlinePanel.append(list);list.textContent="Chargement…";
  try{const [rows,dests]=await Promise.all([auth.tripBudget(row.id),auth.destinations(row.id)]);if(turn!==version||!auth.connected())return;list.replaceChildren();if(!rows.length)list.append(make("p","Aucune dépense."));
   const totals={};let missing=0;for(const e of rows){if(e.amount===null)missing++;else{const v=totals[e.currency]||[0,0];v[0]+=Number(e.amount);v[1]+=Number(e.paid_amount||0);totals[e.currency]=v}}
   for(const [c,v] of Object.entries(totals))list.append(make("p",new Intl.NumberFormat("fr-FR").format(v[0])+" "+c+" · payé "+new Intl.NumberFormat("fr-FR").format(v[1])+" "+c));list.append(make("p",missing+" dépense(s) à renseigner"));
   for(const d of [...dests,{id:null,name:"Dépenses générales"}]){const expenses=rows.filter(e=>e.destination_id===d.id);const group=make("section");group.className="panel";group.append(make("h3",d.name));for(const [category,label] of Object.entries(reservationKinds)){const sub=make("section"),heading=make("h4",label);sub.append(heading);for(const e of expenses.filter(x=>x.category===category)){const item=make("div");item.className="expense";const txt=make("div");txt.append(make("strong",String(e.title)),make("p",e.amount===null?"À renseigner":String(e.amount)+" "+String(e.currency)+(e.paid_amount===null?"":" · payé "+e.paid_amount)));item.append(txt,button("Modifier",()=>showEdit(row,e)));if(e.event_id)item.append(button("Réservation associée",()=>showExpenseReservation(row,e)));else if(e.destination_id!==null&&e.source_id===null)item.append(button("Relier à une réservation",()=>showExpenseReservation(row,e)));sub.append(item)}sub.append(button("+ Ajouter une dépense",()=>showAddExpense(row,d.id,category,dests)));group.append(sub)}list.append(group)}
  }catch(e){if(turn===version)list.textContent=e.message||"Budget indisponible."}
 }
 async function showAddExpense(row,preferredDestination,preferredCategory,knownDestinations){
  const turn=++version;onlinePanel.replaceChildren();onlinePanel.append(make("h1","Ajouter une dépense"),button("Retour au budget",()=>showBudget(row)));const msg=status(onlinePanel,"Chargement…");
  try{const dests=knownDestinations||await auth.destinations(row.id);if(turn!==version||!auth.connected())return;const f=writeForm("Ajouter une dépense",()=>showBudget(row)),title=input(f.fields,"Nom de la dépense","text","",{required:true,maxLength:160}),d=selectField(f.fields,"Destination",[["","Dépense générale du voyage"],...dests.map(x=>[x.id,x.name])]),kind=selectField(f.fields,"Catégorie",Object.entries(reservationKinds)),a=input(f.fields,"Montant total (vide = à renseigner)","number","",{min:"0",step:"0.01"}),c=input(f.fields,"Devise","text",row.currency,{maxLength:3}),p=input(f.fields,"Déjà payé / acompte","number","",{min:"0",step:"0.01"});d.value=preferredDestination||"";kind.value=preferredCategory||"other";const id=crypto.randomUUID();let pending=null;
   f.fields.append(make("p","Cette dépense est indépendante du planning. Elle pourra être associée à une réservation si nécessaire."));
   f.run(async()=>{if(!title.value.trim())throw Error("Renseigne le nom de la dépense.");const v={};M.setExpense(v,a.value,c.value.trim().toUpperCase(),p.value);const payload={p_id:id,p_trip:row.id,p_destination:d.value||null,p_category:kind.value,p_title:title.value.trim(),p_amount:v.amount,p_currency:v.currency,p_paid:v.paid};if(pending&&JSON.stringify(pending)!==JSON.stringify(payload))throw Error("Une tentative a déjà été envoyée. Vérifie le budget avant de modifier les données.");pending=payload;await auth.addExpense(payload);showBudget(row,"Dépense ajoutée.")});
  }catch(e){if(turn===version)msg.textContent=e.message||"Chargement impossible."}
 }
 function showEdit(row,e){
  const f=writeForm(e.title,()=>showBudget(row)),a=input(f.fields,"Montant total (vide = à renseigner)","number",e.amount===null?"":String(e.amount),{min:"0",step:"0.01"}),c=input(f.fields,"Devise","text",e.currency||row.currency,{maxLength:3}),p=input(f.fields,"Déjà payé","number",e.paid_amount===null?"":String(e.paid_amount),{min:"0",step:"0.01"});
  f.run(async()=>{const v={};M.setExpense(v,a.value,c.value.trim().toUpperCase(),p.value);await auth.editExpense({p_trip:row.id,p_id:e.id,p_old_amount:e.amount,p_old_currency:e.currency,p_old_paid:e.paid_amount,p_amount:v.amount,p_currency:v.currency,p_paid:v.paid});showBudget(row,"Dépense enregistrée.")});
 }

 const reservationKinds={hotel:"Hébergement",transport:"Transport",activity:"Activité",other:"Autre"};
 function selectField(parent,label,options){const l=make("label",label),s=make("select");for(const [v,t] of options){const o=make("option",t);o.value=v;s.append(o)}l.append(s);parent.append(l);return s}
 function priceFields(parent,currency){
  const box=make("fieldset");box.className="cloud-fields";box.append(make("h3","Prix de la réservation"));parent.append(box);
  const a=input(box,"Montant total (vide = à renseigner)","number","",{min:"0",step:"0.01"}),c=input(box,"Devise","text",currency,{maxLength:3}),p=input(box,"Déjà payé / acompte","number","",{min:"0",step:"0.01"});let old=null;
  function load(e){old=e||null;a.value=e?.amount??"";c.value=e?.currency||currency;p.value=e?.paid_amount??""}
  function read(){const v={};M.setExpense(v,a.value,c.value.trim().toUpperCase(),p.value);return {old_amount:old?.amount??null,old_currency:old?.currency??null,old_paid:old?.paid_amount??null,amount:v.amount,currency:v.currency,paid:v.paid}}
  load(null);return {load,read}
 }
 async function showReservation(row,selected){
  const turn=++version;onlinePanel.replaceChildren();onlinePanel.append(make("h1","Ajouter une réservation"),button("Retour au planning",()=>showPlanning(row)));const msg=status(onlinePanel,"Chargement…");
  try{
   const [dest,expenses]=await Promise.all([auth.destinations(row.id),auth.tripBudget(row.id)]);if(turn!==version||!auth.connected())return;if(!dest.length){msg.textContent="Ajoute une destination avant de créer une réservation.";return}
   const f=writeForm("Ajouter une réservation",()=>showPlanning(row)),title=input(f.fields,"Nom","text","",{required:true,maxLength:160}),d=selectField(f.fields,"Destination",dest.map(x=>[x.id,x.name])),kind=selectField(f.fields,"Type",Object.entries(reservationKinds)),day=input(f.fields,"Date de début (facultative)","date",""),end=input(f.fields,"Date de fin (facultative)","date",""),time=input(f.fields,"Heure locale (facultative)","time",""),confirmed=selectField(f.fields,"Statut",[["no","À confirmer"],["yes","Confirmée"]]),url=input(f.fields,"Lien public HTTPS (facultatif)","url","",{maxLength:2048}),notes=input(f.fields,"Notes (facultatives)","text","",{maxLength:2000}),expense=selectField(f.fields,"Dépense associée",[]);
   const checkDates=reservationDateControls(f.fields,row,day,end,time,selected,false);
   function choices(){expense.replaceChildren();const candidates=expenses.filter(e=>e.destination_id===d.value&&e.category===kind.value&&e.event_id===null&&e.source_id===null);const placeholder=make("option","Choisir une dépense ou en créer une");placeholder.value="";expense.append(placeholder);for(const e of candidates){const o=make("option",e.title+" · "+(e.amount===null?"à renseigner":e.amount+" "+e.currency));o.value=e.id;expense.append(o)}const fresh=make("option","Nouvelle dépense distincte");fresh.value="new";expense.append(fresh);const empty=candidates.find(e=>e.amount===null&&e.paid_amount===null&&!e.manual_override);expense.value=empty?empty.id:candidates.length?"":"new"}
   const price=priceFields(f.fields,row.currency);function loadPrice(){price.load(expenses.find(e=>e.id===expense.value))}d.onchange=kind.onchange=()=>{choices();loadPrice()};expense.onchange=loadPrice;choices();loadPrice();
   f.fields.append(make("p","Le prix est prérempli si tu sélectionnes une dépense existante. Tu peux le modifier ici. Il n’est enregistré qu’une fois dans le budget. Le lien est conservé sans extraction automatique."));
   const id=crypto.randomUUID();let pending=null;
   f.run(async()=>{checkDates();if(!title.value.trim())throw Error("Renseigne le nom.");if((end.value&&(!day.value||end.value<day.value))||(time.value&&!day.value))throw Error("Vérifie les dates et l'heure.");if(!expense.value)throw Error("Choisis comment rattacher la réservation au budget.");let link=url.value.trim();if(link){let parsed;try{parsed=new URL(link)}catch{throw Error("Lien HTTPS invalide.")}if(parsed.protocol!=="https:"||parsed.username||parsed.password)throw Error("Utilise un lien HTTPS public, sans identifiants.")}
    const v={p_id:id,p_trip:row.id,p_destination:d.value,p_kind:kind.value,p_title:title.value.trim(),p_day:day.value||null,p_end_day:end.value||null,p_time:time.value||null,p_confirmed:confirmed.value==="yes",p_url:link||null,p_notes:notes.value,p_expense:expense.value==="new"?null:expense.value};const pr=price.read(),submission={v,pr};if(pending&&JSON.stringify(pending)!==JSON.stringify(submission))throw Error("Une tentative a déjà été envoyée. Vérifie le planning avant de modifier les données.");pending=submission;await auth.saveReservationPrice(v,pr,false);showPlanning(row,day.value||null,"Réservation enregistrée et budget lié.")});
  }catch(e){if(turn===version)msg.textContent=e.message||"Chargement impossible."}
 }
 function expenseCompatible(a,b){return !(a.amount!==null&&b.amount!==null&&(Number(a.amount)!==Number(b.amount)||a.currency!==b.currency))&&!(a.paid_amount!==null&&b.paid_amount!==null&&Number(a.paid_amount)!==Number(b.paid_amount))}
 function expenseMatch(a,b){return a.amount!==null&&b.amount!==null&&Number(a.amount)===Number(b.amount)&&a.currency===b.currency}
 function expenseSummary(x){return x.amount===null?"Montant à renseigner":x.amount+" "+x.currency+(x.paid_amount===null?"":" · payé "+x.paid_amount)}
 function eligibleExpense(x,e){return x.event_id===null&&x.source_id===null&&x.destination_id===e.destination_id&&x.category===e.kind}
 async function showRelinkReservation(row,e,selected,preferredTarget,fromBudget=false){
  const back=()=>fromBudget?showBudget(row):showPlanning(row,selected);
  const turn=++version;onlinePanel.replaceChildren();onlinePanel.append(make("h1","Relier à une dépense existante"),button("Retour",back));const msg=status(onlinePanel,"Chargement…");
  try{const expenses=await auth.tripBudget(row.id);if(turn!==version||!auth.connected())return;const linked=expenses.filter(x=>x.event_id===e.id);if(linked.length!==1){msg.textContent="Le rattachement actuel est ambigu. Vérifie le budget.";return}const current=linked[0],compatible=x=>expenseCompatible(current,x),same=x=>expenseMatch(current,x);
   const candidates=expenses.filter(x=>eligibleExpense(x,e)).sort((a,b)=>Number(same(b))-Number(same(a)));
   if(!candidates.length){msg.textContent="Aucune dépense libre de la même catégorie et destination. Tu peux en créer une dans Budget.";return}
   const f=writeForm("Relier à une dépense existante",back);f.fields.append(make("p","Réservation : "+e.title+" · "+expenseSummary(current)));
   const target=selectField(f.fields,"Dépense existante",[["","Sélectionner"],...candidates.map(x=>[x.id,(same(x)?"Montant identique · ":"")+x.title+" · "+expenseSummary(x)+(compatible(x)?"":" · Montants incompatibles")])]);
   if(candidates.some(x=>x.id===preferredTarget))target.value=preferredTarget;
   const summary=make("p");f.fields.append(summary);const label=make("label"),confirm=make("input");confirm.type="checkbox";confirm.required=true;label.append(confirm,document.createTextNode(" Je confirme que ces deux lignes correspondent à la même dépense."));f.fields.append(label);
   function draw(){confirm.checked=false;const x=candidates.find(v=>v.id===target.value);summary.textContent=!x?"Choisis une ligne.":!compatible(x)?"Les montants ou acomptes diffèrent. Corrige-les dans Budget avant de fusionner.":"Après confirmation : une seule ligne au nom de la réservation, "+expenseSummary({amount:x.amount??current.amount,currency:x.currency??current.currency,paid_amount:x.paid_amount??current.paid_amount})+". L’ancienne ligne en double sera retirée.";confirm.disabled=!x||!compatible(x)}
   target.onchange=draw;draw();
   f.run(async()=>{const x=candidates.find(v=>v.id===target.value);if(!x||!compatible(x)||!confirm.checked)throw Error("Confirme une dépense compatible.");const snapshot=v=>({id:v.id,title:v.title,amount:v.amount,currency:v.currency,paid_amount:v.paid_amount});await auth.relinkReservation({p_trip:row.id,p_event:e.id,p_revision:e.revision,p_current:snapshot(current),p_target:snapshot(x)});if(fromBudget)showBudget(row,"Dépense rattachée. Doublon retiré.");else showPlanning(row,selected,"Dépense rattachée. Doublon retiré.")});
  }catch(err){if(turn===version)msg.textContent=err.message||"Chargement impossible."}
 }
 async function showExpenseReservation(row,expense){
  const turn=++version;onlinePanel.replaceChildren();onlinePanel.append(make("h1",expense.event_id?"Réservation associée":"Relier à une réservation"),button("Retour au budget",()=>showBudget(row)));const msg=status(onlinePanel,"Chargement…");
  try{const [data,expenses]=await Promise.all([auth.reservationData(row.id),auth.tripBudget(row.id)]);if(turn!==version||!auth.connected())return;const fresh=expenses.find(x=>x.id===expense.id);if(!fresh){msg.textContent="Cette dépense a changé. Actualise le budget.";return}
   if(fresh.event_id){const e=data.events.find(x=>x.id===fresh.event_id);if(!e){msg.textContent="Réservation introuvable.";return}showEditReservation(row,e,data.sources.find(s=>s.id===e.source_id),e.day||undefined,fresh,true);return}
   const candidates=data.events.filter(e=>eligibleExpense(fresh,e)&&expenses.filter(x=>x.event_id===e.id).length===1).map(e=>({e,linked:expenses.find(x=>x.event_id===e.id)})).sort((a,b)=>Number(expenseMatch(fresh,b.linked))-Number(expenseMatch(fresh,a.linked)));
   msg.textContent=candidates.length?"Sélectionne la réservation correspondant à cette dépense : "+fresh.title+".":"Aucune réservation de la même destination et catégorie à relier.";
   for(const {e,linked} of candidates){const item=make("section");item.className="panel";item.append(make("strong",e.title),make("p",expenseSummary(linked)+(expenseMatch(fresh,linked)?" · Montant identique":"")));if(expenseCompatible(fresh,linked))item.append(button("Sélectionner",()=>showRelinkReservation(row,e,e.day,fresh.id,true)));else item.append(make("p","Montants ou acomptes incompatibles."));onlinePanel.append(item)}
  }catch(err){if(turn===version)msg.textContent=err.message||"Chargement impossible."}
 }
 function showEditReservation(row,e,src,selected,linked,fromBudget=false){
  const f=writeForm("Modifier la réservation",()=>fromBudget?showBudget(row):showPlanning(row,selected)),title=input(f.fields,"Nom","text",e.title,{required:true,maxLength:160}),day=input(f.fields,"Date de début (facultative)","date",e.day||""),end=input(f.fields,"Date de fin (facultative)","date",e.end_day||""),time=input(f.fields,"Heure locale (facultative)","time",e.local_time?.slice(0,5)||""),confirmed=selectField(f.fields,"Statut",[["no","À confirmer"],["yes","Confirmée"]]),url=input(f.fields,"Lien public HTTPS (facultatif)","url",src?.url||"",{maxLength:2048}),notes=input(f.fields,"Notes","text",e.notes||"",{maxLength:2000});
  const checkDates=reservationDateControls(f.fields,row,day,end,time,selected,true);confirmed.value=e.confidence==="confirmed"?"yes":"no";const price=priceFields(f.fields,row.currency);price.load(linked);if(linked)f.fields.append(button("Relier à une dépense existante",()=>showRelinkReservation(row,e,selected,undefined,fromBudget)));
  f.fields.append(make("p","Le prix et l’acompte peuvent être modifiés ici. Pour changer le rattachement, utilise le bouton dédié."));
  f.run(async()=>{checkDates();if(!title.value.trim())throw Error("Renseigne le nom.");if((end.value&&(!day.value||end.value<day.value))||(time.value&&!day.value))throw Error("Vérifie les dates et l'heure.");const link=url.value.trim();if(link){let parsed;try{parsed=new URL(link)}catch{throw Error("Lien HTTPS invalide.")}if(parsed.protocol!=="https:"||parsed.username||parsed.password)throw Error("Utilise un lien HTTPS public, sans identifiants.")}
   await auth.saveReservationPrice({p_trip:row.id,p_id:e.id,p_revision:e.revision,p_title:title.value.trim(),p_day:day.value||null,p_end_day:end.value||null,p_time:time.value||null,p_confirmed:confirmed.value==="yes",p_url:link||null,p_notes:notes.value},price.read(),true);if(fromBudget)showBudget(row,"Réservation modifiée. Budget conservé.");else showPlanning(row,day.value||selected,"Réservation modifiée. Budget conservé.")
  });
 }
 async function showPlanning(row,chosen,message){
  const turn=++version;onlinePanel.replaceChildren();onlinePanel.append(make("h1","Planning · "+String(row.title)),button("Retour aux voyages",()=>showOnline()),button("+ Réservation",()=>showReservation(row,day.value)),button("Budget",()=>showBudget(row)));if(message)status(onlinePanel,message);
  const localToday=()=>{const t=new Date();return new Date(t.getTime()-t.getTimezoneOffset()*60000).toISOString().slice(0,10)};
  const bounds=M.tripDateBounds(row),initial=M.validDate(chosen)?chosen:bounds?.preferredStart||localToday();
  const tabs=make("div"),allButton=button("Toutes les réservations",()=>setMode("all")),dayButton=button("Par journée",()=>setMode("day"));tabs.append(allButton,dayButton);onlinePanel.append(tabs);
  const filters=make("section");filters.className="panel";const query=input(filters,"Rechercher une réservation","search","",{placeholder:"Nom, destination, activité…"}),dest=selectField(filters,"Destination",[["","Toutes"]]),kind=selectField(filters,"Catégorie",[["","Toutes"]]),state=selectField(filters,"Statut",[["","Tous"]]);filters.append(button("Réinitialiser les filtres",()=>{query.value="";dest.value="";kind.value="";state.value="";draw()}));onlinePanel.append(filters);
  const nav=make("section");nav.className="panel";const day=input(nav,"Journée","date",initial),prev=button("‹ Jour précédent",()=>move(-1)),next=button("Jour suivant ›",()=>move(1)),jump=selectField(nav,"Dates de début des réservations",[["","Choisir une date"]]);nav.append(prev,next,button("Premier jour du voyage",()=>{day.value=bounds?.preferredStart||initial;draw()}));onlinePanel.append(nav);
  const list=make("div");onlinePanel.append(list);list.textContent="Chargement…";let mode="all",data=null,dests=[],expenses=[];
  function setMode(v){mode=v;draw()}
  function move(n){if(M.validDate(day.value)){day.value=M.shift(day.value,n);draw()}}
  function options(s,opts){const old=s.value;s.replaceChildren();for(const [v,t] of opts){const o=make("option",t);o.value=v;s.append(o)}if(opts.some(x=>x[0]===old))s.value=old;else s.value=""}
  function draw(){
   nav.hidden=mode!=="day";allButton.className=mode==="all"?"primary":"";dayButton.className=mode==="day"?"primary":"";if(!data)return;
   const q={query:query.value},byQuery=M.filterReservations(row,data.events,dests,q);
   options(dest,[["","Toutes les destinations ("+byQuery.length+")"],...dests.map(d=>[d.id,d.name+" ("+byQuery.filter(e=>e.destination_id===d.id).length+")"]).filter((_,i)=>byQuery.some(e=>e.destination_id===dests[i].id))]);
   q.destination=dest.value;const byDest=M.filterReservations(row,data.events,dests,q);
   options(kind,[["","Toutes les catégories ("+byDest.length+")"],...Object.entries(reservationKinds).map(([v,t])=>[v,t+" ("+byDest.filter(e=>e.kind===v).length+")"]).filter(([v])=>byDest.some(e=>e.kind===v))]);
   q.category=kind.value;const byKind=M.filterReservations(row,data.events,dests,q);
   options(state,[["","Tous les statuts ("+byKind.length+")"],...Object.entries({confirmed:"Confirmées",pending:"À confirmer",undated:"Sans date",outside:"Hors période"}).map(([v,t])=>[v,t+" ("+M.filterReservations(row,byKind,dests,{status:v}).length+")"])]);
   q.status=state.value;const result=M.filterReservations(row,data.events,dests,q);
   options(jump,[["","Choisir une date"],...Array.from(new Set(result.filter(e=>e.day).map(e=>e.day))).sort().map(v=>[v,v])]);jump.value=result.some(e=>e.day===day.value)?day.value:"";
   list.replaceChildren();const selected=day.value;
   function group(name,rows){const g=make("section");g.className="panel";g.append(make("h3",name+" ("+rows.length+")"));if(!rows.length)g.append(make("p","Aucune réservation."));for(const e of rows){const detail=make("details"),sum=make("summary",String(e.title));const date=e.day?(e.day+(e.end_day&&e.end_day!==e.day?" → "+e.end_day:"")+(e.local_time?" · "+e.local_time.slice(0,5):"")):"Date à confirmer";detail.append(sum,make("p",date),make("p",(reservationKinds[e.kind]||e.kind)+" · "+(dests.find(d=>d.id===e.destination_id)?.name||"")+" · "+(e.confidence==="confirmed"?"Confirmée":"À confirmer")));if(M.reservationDateStatus(row,e.day,e.end_day)==="outside")detail.append(make("p","Attention : hors période du voyage."));if(e.notes)detail.append(make("p",e.notes));const src=data.sources.find(s=>s.id===e.source_id);if(src?.url)detail.append(make("p","Lien enregistré : "+src.url));const linked=expenses.find(x=>x.event_id===e.id);if(reservationKinds[e.kind])detail.append(button("Modifier",()=>showEditReservation(row,e,src,e.day||selected,linked)));if(e.day&&mode==="all")detail.append(button("Voir cette journée",()=>{day.value=e.day;setMode("day")}));g.append(detail)}list.append(g)}
   if(mode==="all"){list.append(make("p",result.length+" réservation(s) sur "+data.events.length+" · toutes dates"));group("Réservations datées",result.filter(e=>e.day));group("Dates à confirmer",result.filter(e=>!e.day))}
   else if(!M.validDate(selected))list.append(make("p","Choisis une date."));else{const scheduled=result.filter(e=>e.day&&e.day<=selected&&(e.end_day||e.day)>=selected).sort((a,b)=>(a.day===selected?(a.local_time||"99:99"):"00:00").localeCompare(b.day===selected?(b.local_time||"99:99"):"00:00")||a.title.localeCompare(b.title,"fr"));group("Programme du jour",scheduled);if(!scheduled.length)list.append(button("Retrouver toutes les réservations",()=>setMode("all")));group("Dates à confirmer",result.filter(e=>!e.day))}
  }
  query.oninput=draw;dest.onchange=()=>{kind.value="";state.value="";draw()};kind.onchange=()=>{state.value="";draw()};state.onchange=draw;day.onchange=draw;jump.onchange=()=>{if(jump.value){day.value=jump.value;draw()}};
  draw();
  try{const values=await Promise.all([auth.reservationData(row.id),auth.destinations(row.id),auth.tripBudget(row.id)]);if(turn!==version||!auth.connected())return;[data,dests,expenses]=values;draw()}catch(e){if(turn===version)list.textContent=e.message||"Planning indisponible."}
 }
 demo.onclick=()=>{if(busy||auth.connected())return;screen("local")};
 document.getElementById("leaveDemo").onclick=()=>login();
 login();
})();
