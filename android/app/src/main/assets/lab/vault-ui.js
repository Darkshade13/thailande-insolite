"use strict";
(function(root){
 let activeLock=null;const V=root.LabVault,make=(tag,txt)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;return e},button=(txt,fn)=>{const b=make("button",txt);b.type="button";b.onclick=fn;return b};
 function password(parent){const l=make("label","Ancienne phrase secrète (migration uniquement)"),p=make("input");p.type="password";p.autocomplete="off";p.minLength=12;p.maxLength=128;l.append(p);parent.append(l);return p}
 function preview(parent,d,guard){parent.replaceChildren();if(d.type==="image/jpeg"||d.type==="image/png"){const img=make("img");img.className="vault-preview";img.alt=d.name;img.src="data:"+d.type+";base64,"+d.data;parent.append(img)}else if(d.type==="application/pdf"){parent.append(make("p","PDF enregistré · "+Math.ceil(d.size/1024)+" Ko"));if(root.LabPdf?.postMessage){const req=crypto.randomUUID(),msg=make("p","Lecture de la première page…");parent.append(msg);root.LabPdf.onmessage=e=>{if(!guard()||!parent.isConnected)return;try{const r=JSON.parse(e.data);if(r.id!==req)return;if(r.ok&&typeof r.png==="string"&&r.png.length<4000000){const img=make("img");img.className="vault-preview";img.alt="Première page du PDF";img.src="data:image/png;base64,"+r.png;parent.replaceChildren(img,make("small","Aperçu de la première page uniquement."))}else msg.textContent="Aperçu PDF indisponible."}catch{msg.textContent="Aperçu PDF indisponible."}};root.LabPdf.postMessage(JSON.stringify({id:req,data:d.data}))}else parent.append(make("small","Prévisualisation PDF disponible uniquement dans l’APK compatible."))}}
 function show(parent,scope,opts){if(activeLock)activeLock();let raw=null,value=null,secret="",locked=false;const guard=()=>!locked&&opts.current()&&parent.isConnected,frame=make("section");frame.className="panel vault-panel";parent.append(frame);const msg=make("p");msg.setAttribute("role","status");let lockTimer=null,visibility=null;function lock(){if(locked)return;locked=true;if(activeLock===lock)activeLock=null;clearTimeout(lockTimer);if(visibility)document.removeEventListener("visibilitychange",visibility);secret="";value=null;frame.replaceChildren(make("p","Carnet verrouillé."),button("Revenir",opts.back))}activeLock=lock;function arm(){clearTimeout(lockTimer);lockTimer=setTimeout(lock,300000)}visibility=()=>{if(document.hidden&&!opts.online)lock()};document.addEventListener("visibilitychange",visibility);
  function alive(){if(!guard()){lock();return false}arm();return true}
  async function save(next){if(!alive()||!opts.online)throw Error("Carnet en lecture seule");const expected=raw,encoded=await V.seal(scope,secret,next);if(!alive())throw Error("Carnet verrouillé");if(raw!==expected||localStorage.getItem(scope)!==expected)throw Error("Le carnet a changé ; rouvre-le.");localStorage.setItem(scope,encoded);raw=encoded;value=next}
  const checklistView={query:"",status:"",showDone:false};
  let checklistSaving=false;
  function changeCheck(id,checked){
   const updated=new Set(value.checked);
   if(checked)updated.add(id);else updated.delete(id);
   if(updated.size>V.checkedLimit)throw Error("Le carnet a atteint la limite des préparatifs terminés.");
   return {...value,checked:[...updated]};
  }
  function drawPreparationCards(){
   const tasks=make("div"),filters=make("div"),list=make("div");
   tasks.className="checklist-tasks";filters.className="checklist-filters";
   const search=make("input"),filter=make("select");
   search.type="search";search.placeholder="Rechercher…";search.value=checklistView.query;
   search.setAttribute("aria-label","Rechercher un préparatif");filter.setAttribute("aria-label","Statut des préparatifs");
   for(const [key,title] of [["","Tous"],["pending","À faire"],["done","Terminés"]]){
    const option=make("option",title);option.value=key;filter.append(option);
   }
   filter.value=checklistView.status;
   const searchLabel=make("label","Rechercher un préparatif"),statusLabel=make("label","Statut des préparatifs");
   searchLabel.append(search);statusLabel.append(filter);filters.append(searchLabel,statusLabel);
   const overview=make("div"),count=make("p"),progress=make("progress");
   overview.className="checklist-overview";count.className="checklist-progress";
   progress.setAttribute("aria-label","Progression des préparatifs");overview.append(count,progress);
   tasks.append(filters,overview);
   msg.className="checklist-feedback";tasks.append(msg);
   const dateFormat=new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",timeZone:"UTC"});
   async function write(control,update,finished,feedback){
    if(checklistSaving||!alive())return;
    checklistSaving=true;control.disabled=true;msg.textContent="";
    try{await save(update());finished();renderRows();msg.textContent=feedback}
    catch(e){if(guard())msg.textContent=e.message||"Préparatif impossible à enregistrer."}
    finally{checklistSaving=false;control.disabled=false}
   }
   function editor(task,close){
    const form=make("form"),title=make("input"),due=make("input"),description=make("textarea");
    form.className="checklist-editor";
    title.type="text";title.required=true;title.maxLength=160;title.value=task?.label||"";
    due.type="date";due.value=task?.due||"";
    description.rows=3;description.maxLength=2000;description.value=task?.description||"";
    for(const [label,field] of [["Titre",title],["Échéance (facultative)",due],["Description (facultative)",description]]){
     const wrap=make("label",label);wrap.append(field);form.append(wrap);
    }
    const submit=make("button","Enregistrer");submit.type="submit";submit.className="primary";
    const actions=make("div");actions.className="checklist-actions";
    actions.append(submit,button("Annuler",close));form.append(actions);
    form.onsubmit=event=>{
     event.preventDefault();
     void write(submit,()=>{
      const entries=value.preparations||[];
      if(!task&&entries.length>=V.preparationLimit)throw Error("Maximum "+V.preparationLimit+" préparatifs personnalisés.");
      const entry=V.preparation({id:task?.id||"custom:"+crypto.randomUUID(),title:title.value,due:due.value,description:description.value});
      const preparations=task?entries.map(x=>x.id===task.id?entry:x):[...entries,entry];
      return {...value,preparations};
     },close,"Préparatif enregistré.");
    };
    return form;
   }
   if(opts.online){
    const add=make("details");add.className="checklist-add";
    const close=()=>{add.open=false;form.reset()};
    const form=editor(null,close);
    add.append(make("summary","+ Ajouter un préparatif"),form);tasks.append(add);
   }
   tasks.append(list);
   function card(task,completed){
    const item=make("article"),header=make("div"),badge=make("span",completed?"Terminé":"À faire");
    item.className="checklist-task";header.className="checklist-task-header";badge.className="checklist-task-status";
    if(completed)item.dataset.completed="true";
    header.append(make("h4",task.label),badge);item.append(header);
    if(task.due)item.append(make("small","Échéance · "+dateFormat.format(new Date(task.due+"T12:00:00Z"))));
    if(task.description){const text=make("p",task.description);text.className="checklist-description";item.append(text)}
    if(!opts.online)return item;
    const toggle=(label,checked)=>{const action=button(label,()=>write(action,()=>changeCheck(task.id,checked),()=>{},
     checked?"Préparatif terminé.":"Préparatif remis à faire."));return action};
    if(!completed)item.append(toggle("Terminer",true));
    const manage=make("details");manage.className="checklist-manage";manage.append(make("summary","Gérer cet élément"));
    if(completed)manage.append(toggle("Remettre à faire",false));
    if(task.personal){
     const edit=button("Modifier",()=>{
      edit.hidden=true;const form=editor(task,()=>{form.remove();edit.hidden=false});manage.append(form);form.querySelector("input").focus();
     });
     const remove=button("Supprimer",()=>{
      if(!alive()||checklistSaving||!confirm("Supprimer ce préparatif de la copie locale ?"))return;
      void write(remove,()=>({...changeCheck(task.id,false),preparations:value.preparations.filter(x=>x.id!==task.id)}),()=>{},"Préparatif supprimé.");
     });
     const actions=make("div");actions.className="checklist-actions";actions.append(edit,remove);manage.append(actions);
    }else if(!completed)manage.append(make("p","Préparatif proposé automatiquement pour ce voyage."));
    item.append(manage);return item;
   }
   function renderRows(){
    const all=V.checklist(value.snapshot,value.preparations),checked=new Set(value.checked),completed=all.filter(x=>checked.has(x.id)).length;
    count.textContent=completed+" / "+all.length+" préparatifs terminés";progress.max=all.length;progress.value=completed;
    const normalize=root.LabModel.searchText,query=normalize(checklistView.query),status=checklistView.status;
    const matching=all.filter(task=>(!query||normalize([task.label,task.description].join(" ")).includes(query))&&
     (!status||checked.has(task.id)===(status==="done")));
    list.replaceChildren();
    if(!matching.length){list.append(make("p","Aucun préparatif correspondant."));return}
    const pending=matching.filter(task=>!checked.has(task.id)),done=matching.filter(task=>checked.has(task.id));
    if(pending.length){
     const group=make("div");group.className="checklist-pending";group.append(make("h3","À faire"));
     for(const task of pending)group.append(card(task,false));list.append(group);
    }else if(completed===all.length&&!query&&!status)list.append(make("p","Tout est prêt."));
    if(done.length){
     const group=make("details");group.className="checklist-completed";
     group.open=checklistView.showDone||!!query||status==="done";
     group.ontoggle=()=>{if(group.isConnected&&!query&&!status)checklistView.showDone=group.open};
     group.append(make("summary","Terminées · "+done.length));
     for(const task of done)group.append(card(task,true));list.append(group);
    }
   }
   search.oninput=()=>{checklistView.query=search.value;renderRows()};
   filter.onchange=()=>{checklistView.status=filter.value;renderRows()};
   renderRows();return tasks;
  }
  function draw(){if(!alive())return;const checklistOnly=opts.view==="checklist";frame.replaceChildren(make("h3",value.snapshot?.trip?.title||"Carnet local"),make("small","Copie locale chiffrée · "+(value.snapshot?.savedAt||"aucun instantané")));const tools=checklistOnly?make("details"):frame;if(checklistOnly)tools.append(make("summary","Gérer la copie locale"));tools.append(button("Verrouiller",lock));if(!opts.online)frame.append(make("p","Lecture seule hors connexion. Les données peuvent être anciennes ; aucune session serveur n’est ouverte."));
   if(opts.online){tools.append(button("Effacer ce carnet local",()=>{if(!alive()||!confirm("Effacer définitivement la copie locale, ses documents et sa checklist ? Le voyage en ligne reste intact."))return;try{if(localStorage.getItem(scope)!==raw)throw Error("Carnet modifié ; rouvre-le.");localStorage.removeItem(scope);lock()}catch(e){msg.textContent=e.message||"Suppression impossible."}}));const sync=button("Actualiser la copie du voyage",async()=>{if(!alive())return;sync.disabled=true;msg.textContent="Lecture des données…";try{const snapshot=await opts.snapshot();if(!alive())return;await save({...value,snapshot});draw();msg.textContent="Copie locale actualisée."}catch(e){if(guard())msg.textContent=e.message||"Actualisation impossible."}finally{sync.disabled=false}});tools.append(sync)}
   if(value.snapshot&&(!opts.view||opts.view==="all")){const s=value.snapshot;const recap=make("details");recap.open=!opts.online;recap.append(make("summary","Planning et budget sauvegardés"));for(const st of s.stages)recap.append(make("p",st.name+" · "+(st.arrival_date||"Date à préciser")+" → "+(st.departure_date||"Date à préciser")));for(const e of s.events){const item=make("details");item.append(make("summary",(e.day||"Sans date")+" · "+e.title),make("p",(e.local_time||"Heure à préciser")+" · "+(e.confidence==="confirmed"?"Confirmé":"À confirmer")));if(e.end_day)item.append(make("p","Fin : "+e.end_day));if(e.notes)item.append(make("p",e.notes));recap.append(item)}for(const e of s.expenses)recap.append(make("p",e.title+" · "+(e.amount==null?"Montant à renseigner":e.amount+" "+e.currency)));frame.append(recap)}
   const docs=make("section");docs.append(make("h3","Documents privés"),make("small","Stockés uniquement dans ce carnet chiffré. 3 fichiers maximum, 700 Ko chacun."));for(const d of value.docs){const item=make("details"),out=make("div");item.append(make("summary",d.name),button("Prévisualiser",()=>{if(alive())preview(out,d,guard)}),out);if(opts.online)item.append(button("Supprimer",async()=>{if(!alive()||!confirm("Supprimer ce document du carnet local ?"))return;try{await save({...value,docs:value.docs.filter(x=>x.id!==d.id)});draw()}catch(e){msg.textContent=e.message}}));docs.append(item)}
   if(opts.online){const file=make("input");file.type="file";file.accept="application/pdf,image/jpeg,image/png";const add=button("Ajouter le document sélectionné",async()=>{if(!alive())return;add.disabled=true;try{if(value.docs.length>=3)throw Error("Maximum trois documents.");const d=await V.importDocument(file.files?.[0]);if(!alive())return;await save({...value,docs:[...value.docs,d]});draw();msg.textContent="Document chiffré enregistré."}catch(e){if(guard())msg.textContent=e.message||"Import impossible."}finally{add.disabled=false}});docs.append(file,add)}if(!opts.view||opts.view==="all"||opts.view==="documents")frame.append(docs);
   if(checklistOnly)frame.append(drawPreparationCards(),tools);
   else{
    if(!opts.view||opts.view==="all"){
     const tasks=make("section"),list=V.checklist(value.snapshot,value.preparations),count=list.filter(t=>value.checked.includes(t.id)).length;
     tasks.append(make("h3","Checklist"),make("p",count+" / "+list.length+" tâches cochées"));
     for(const task of list){
      const label=make("label"),check=make("input");check.type="checkbox";check.checked=value.checked.includes(task.id);check.disabled=!opts.online;
      label.append(check,document.createTextNode(" "+task.label));
      check.onchange=async()=>{
       if(!alive())return;
       check.disabled=true;
       try{await save(changeCheck(task.id,check.checked));draw()}
       catch(e){msg.textContent=e.message;check.checked=!!value?.checked.includes(task.id)}
       finally{check.disabled=!opts.online}
      };
      tasks.append(label);
     }
     frame.append(tasks);
    }
    frame.append(msg);
   }
  }
  try{raw=localStorage.getItem(scope)}catch{frame.append(make("p","Stockage local indisponible."));return}arm();
  async function begin(){const candidate=opts.secureSecret;if(typeof candidate!=="string"||candidate.length!==44){frame.append(make("p","Déverrouille ton accès protégé dans Mon compte."));return}if(!alive())return;
   if(!raw){if(!opts.online){frame.append(make("p","Aucune copie locale."));return}const create=button("Préparer la copie hors connexion",async()=>{if(!alive())return;create.disabled=true;msg.textContent="Synchronisation hors connexion…";try{secret=candidate;const snapshot=await opts.snapshot();if(!alive())return;await save({v:1,snapshot,docs:[],checked:[]});draw();msg.textContent="Copie locale protégée."}catch(e){if(guard())msg.textContent=e.message||"Préparation impossible."}finally{create.disabled=false}});frame.append(make("p","La copie sera chiffrée et déverrouillable avec le téléphone."),create,msg);return}
   frame.append(make("p","Ouverture du carnet protégé…"));try{value=await V.open(scope,candidate,raw);if(!alive())return;secret=candidate;draw()}catch{if(!alive())return;frame.replaceChildren(make("h3","Ancien carnet"),make("p",opts.online?"Une migration unique protège tes anciennes données avec le verrouillage du téléphone.":"Ce carnet historique doit être migré en ligne dans ton compte."));if(!opts.online){frame.append(button("Revenir",opts.back));return}const p=password(frame),migrate=button("Migrer le carnet",async()=>{if(!alive())return;migrate.disabled=true;const previous=p.value;p.value="";try{const expected=raw,existing=await V.open(scope,previous,raw);if(!alive())return;const encoded=await V.seal(scope,candidate,existing);if(!alive()||localStorage.getItem(scope)!==expected)throw Error("Le carnet a changé ; rouvre-le.");localStorage.setItem(scope,encoded);raw=encoded;value=existing;secret=candidate;draw();msg.textContent="Ancien carnet migré sans perte de documents."}catch(e){if(guard())msg.textContent=e.message||"Migration impossible."}finally{migrate.disabled=false}});frame.append(migrate,msg)}}
  begin();

 }
 root.LabVaultUI={show,lockActive(){if(activeLock)activeLock()}};
})(globalThis);
