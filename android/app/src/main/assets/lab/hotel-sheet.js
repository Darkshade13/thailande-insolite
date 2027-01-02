"use strict";
window.hotelSheet=function({card,row,e,h,profile,offer,account,make,button,externalLink,edit,media}){
 const key="evasion-hotel-sheet-v1:"+account+":"+row.id+":"+e.id;
 let saved={};
 try{const data=JSON.parse(localStorage.getItem(key));if(data&&typeof data==="object")saved=data}catch{}
 const note=make("small","Compléments enregistrés sur cet appareil uniquement, sans modifier le budget.");
 note.setAttribute("role","status");
 const fields=new Map();
 function field(parent,id,title,initial="",type="text"){
  const label=make("label",title),input=make(type==="long"?"textarea":type==="choice"?"select":"input");
  if(type==="choice"){
   for(const option of ["À préciser","Gratuite","Payante","Non remboursable"]){
    const item=make("option",option);item.value=option==="À préciser"?"":option;input.append(item);
   }
  }else if(type!=="long")input.type=type;
  if(type!=="choice")input.maxLength=type==="long"?500:240;
  if(type==="long"||id==="total"||id==="Adresse"||id==="Adresse en langue locale")label.className="stay-wide";
  input.placeholder="À compléter";
  input.setAttribute("aria-label",title);
  input.value=saved[id]??initial;
  input.oninput=()=>{
   saved[id]=input.value;
   try{localStorage.setItem(key,JSON.stringify(saved));note.textContent="Enregistré sur cet appareil · budget inchangé."}
   catch{note.textContent="Stockage indisponible. Modifications non enregistrées.";label.append(note)}
  };
  fields.set(id,input);label.append(input);parent.append(label);
  return input;
 }
 function section(title){
  const block=make("details");block.className="stay-block";
  block.append(make("summary",title));card.append(block);return block;
 }
 const intro=make("div");intro.className="stay-intro";
 intro.append(make("small",h.confirmed?"✓ Confirmé":"À confirmer"),make("h2",e.title));
 const travelers=Number(profile?.adults)+Number(profile?.children??0);
 const dates=[e.day,e.end_day].map(x=>x?x.split("-").reverse().join("/"):"À préciser").join(" → ");
 const location=make("p"),about=make("p"),stay=make("p"),total=make("strong"),terms=make("p");
 about.className="stay-about";
 intro.append(location,about,stay,total,terms);
 card.append(intro);
 const editor=section("Compléter la fiche");
 const top=make("div");top.className="stay-fields";editor.append(note,top,button("Modifier le nom, les dates ou le prix",edit));
 field(top,"city","Ville",h.stage?.name);
 field(top,"area","Quartier");
 const stars=field(top,"stars","Étoiles",offer?.stars||"","number");stars.min=0;stars.max=5;
 const count=field(top,"people","Voyageurs",travelers>0?travelers:"","number");count.min=1;
 field(top,"about","Présentation","","long");
 const expense=h.expense;
 if(expense?.amount!=null)top.append(make("small","Budget lié · "+expense.amount+" "+expense.currency+" · taxes à vérifier"));
 else if(/^Offre LiteAPI\./.test(e.notes||""))top.append(make("small",e.notes));
 else if(/^TEST SANDBOX/.test(e.notes||""))top.append(make("small","Tarif de test · non réservable"));
 field(top,"total","Total avec taxes et frais (devise comprise)");
 field(top,"cancel","Annulation","","choice");
 field(top,"deadline","Date limite","","date");
 if(offer?.extraFees)top.append(make("small","L’offre indique des frais supplémentaires."));
 if(offer?.refundable)top.append(make("small","Offre remboursable sous conditions. Vérifie les frais et la date limite."));
 function refresh(){
  const value=id=>fields.get(id).value.trim();
  location.textContent=[value("city"),value("area"),stars.value&&stars.validity.valid?stars.value+" ★":""].filter(Boolean).join(" · ");
  about.textContent=value("about");
  stay.textContent=[dates,h.nights===null?"":h.nights+" nuit"+(h.nights>1?"s":""),count.value&&count.validity.valid?count.value+" voyageur"+(count.value>1?"s":""):""].filter(Boolean).join(" · ");
  total.textContent=value("total")?"Total avec frais · "+value("total"):expense?.amount!=null?"Budget · "+expense.amount+" "+expense.currency+" · frais à vérifier":"Total avec frais à préciser";
  terms.textContent="Annulation · "+(value("cancel")||"à préciser")+(value("deadline")?" · limite le "+value("deadline").split("-").reverse().join("/"):"");
 }
 top.addEventListener("input",refresh);refresh();
 card.append(media,make("h3","Infos pratiques"));
 const groups=[
  ["Chambre",["Lit","Capacité","Salle de bain","Climatisation ou chauffage"]],
  ["Inclus et suppléments",["Petit-déjeuner","Wi-Fi","Serviettes","Parking"]],
  ["Horaires",["Arrivée","Départ","Réception","Arrivée tardive","Bagages"]],
  ["Paiement",["Date de paiement","Moyens acceptés","Caution","À régler sur place"]],
  ["Accès",["Adresse","Adresse en langue locale","Trajet","Durée","Coût"]],
  ["Contact",["Téléphone","E-mail","Langues parlées"]],
  ["Règles et accessibilité",["Âge minimum","Enfants","Animaux","Tabac","Ascenseur","Accès en fauteuil roulant"]]
 ];
 for(const [title,labels] of groups){
  const block=section(title),box=make("div");box.className="stay-fields";block.append(box);
  for(const name of labels)field(box,name,name,name==="Adresse"?offer?.address:"",({"Date de paiement":"date","Téléphone":"tel","E-mail":"email"})[name]||"text");
  if(title==="Accès"){
   const map=externalLink(block,"Chercher sur la carte","#");
   function update(){map.href="https://www.openstreetmap.org/search?"+new URLSearchParams({query:[fields.get("Adresse").value||e.title,fields.get("city").value].filter(Boolean).join(", ")})}
   for(const id of ["Adresse","city"])fields.get(id).addEventListener("input",update);
   update();
  }
 }
 card.append(make("h3","Aide au débutant"));
 section("À présenter").append(make("p","Prépare une pièce d’identité valide, la confirmation et la carte bancaire demandée par l’hôtel. Vérifie si le titulaire doit être présent."));
 const glossary=section("Mots expliqués");
 for(const [name,text] of [
  ["Check-in","Enregistrement à l’arrivée, avant de recevoir les clés."],
  ["Caution","Somme bloquée ou encaissée en garantie. Demande le délai de restitution."],
  ["Demi-pension","Petit-déjeuner et un autre repas. Vérifie si les boissons sont incluses."],
  ["Non remboursable","En cas d’annulation, le tarif peut rester dû en totalité."]]){
  glossary.append(make("strong",name),make("p",text));
 }
 const guide=h.stage?LabPractical.guides(LabModel,row,[h.stage],profile)[0]:null;
 const before=section("Avant de partir");
 before.append(make("p","Vérifie ton passeport, le visa selon ta nationalité, les prises et la monnaie."));
 if(guide){
  for(const i of [0,3,2])before.append(make("strong",guide.blocks[i].title),make("p",guide.blocks[i].lines.join(" ")));
  externalLink(before,"Conseils officiels · "+guide.name,guide.url);
 }
 const help=section("En cas de problème");
 help.append(make("p","Pour une réservation, appelle la réception puis la plateforme de réservation. En cas de danger, appelle d’abord les secours locaux."));
 const emergency=guide?.blocks[1].lines.join(" ");
 if(emergency)help.append(make("strong",emergency));
 field(help,"emergency","Numéros d’urgence vérifiés");
 field(help,"assistance","Assurance ou assistance");
};
