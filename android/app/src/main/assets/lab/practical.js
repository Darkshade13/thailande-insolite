"use strict";
(function(root){
 const directory="https://www.diplomatie.gouv.fr/fr/conseils-aux-voyageurs/conseils-par-pays-destination/";
 const schengen="Carte d’identité ou passeport. Vérifier visa et formalités.";
 const euro="EUR · Carte courante, garder des espèces.";
 const right="Conduite à droite. Eau du robinet généralement potable.";
 const sealed="Conduite à droite. Préférer l’eau en bouteille scellée.";
 const left="Conduite à gauche. Eau du robinet généralement potable.";
 const europe="112 · Urgences";
 const plug="C / F · 230 V";
 // Slug France Diplomatie, entrée, urgences, argent, prises, conduite et eau, interdits, particularités.
 const facts={
 US:["etats-unis","Passeport. ESTA avant le départ si éligible, sinon visa à vérifier.","911 · Toutes urgences","USD · Carte de crédit souvent exigée en location.","A / B · 120 V",right,"Déclarer les aliments à la douane, même les fruits.","Les prix affichés excluent souvent la taxe locale.","Vérifier si le service est inclus avant de laisser un pourboire.","Les soins peuvent coûter très cher. Vérifier sa couverture."],
 CA:["canada","Passeport. Vérifier visa ou AVE pour une arrivée en avion.","911 · Toutes urgences","CAD · Prévoir une carte pour les cautions.","A / B · 120 V",right,"Ne pas franchir la frontière avec du cannabis.","Taxes souvent ajoutées à la caisse.","En hiver, vérifier les obligations de pneus par province."],
 PT:["portugal",schengen,europe,"EUR · Certaines cartes étrangères sont refusées.",plug,right,"Ne pas franchir les barrières sur les falaises.","Vérifier le paiement des péages électroniques.","Au restaurant, les amuse-bouches consommés sont souvent facturés."],
 ES:["espagne",schengen,europe,euro,plug,right,"Alcool dans la rue souvent interdit et passible d’amende.","Certaines zones à faibles émissions exigent une inscription préalable.","Sur les plages, un drapeau rouge interdit la baignade."],
 IT:["italie",schengen,europe,euro,"C / F / L · 230 V",right,"Ne pas entrer en zone ZTL sans autorisation.","Valider les billets papier régionaux avant de monter si requis.","Le couvert peut être facturé par personne."],
 GR:["grece",schengen,europe,euro,plug,"Conduite à droite. Vérifier la potabilité sur les îles.","Ne rien prélever sur les sites antiques.","Vérifier le port de départ des ferries et les annulations pour vent fort.","Risque d’incendie en été. Suivre les alertes locales."],
 FR:["",schengen,"112 · Urgences · 15 SAMU · 17 Police · 18 Pompiers",euro,"C / E · 230 V",right,"Respecter les fermetures de massifs en période de feu.","Vérifier les restrictions Crit’Air avant d’entrer en ville.","Certains péages en flux libre sont à régler après le trajet."],
 FI:["finlande",schengen,europe,"EUR · Carte privilégiée, parfois indispensable.",plug,right,"Ne pas allumer de feu pendant une alerte incendie.","En Laponie, anticiper les traversées de rennes.","En hiver, contrôler les pneus et la durée du jour avant la route."],
 IS:["islande",schengen,europe,"ISK · Carte avec code PIN aux pompes automatiques.",plug,right,"Conduite hors piste interdite, même sur terrain nu.","Vérifier les routes fermées sur road.is.","Sur les plages de sable noir, rester loin du ressac."],
 JP:["japon","Passeport. Vérifier visa et déclarations d’arrivée sur Visit Japan Web.","110 · Police · 119 · Ambulance et incendie","JPY · Garder du liquide pour les petits commerces.","A / B · 100 V",left,"Ne pas importer de médicaments réglementés sans autorisation.","Pour conduire, certains permis exigent une traduction agréée.","Réserver les places pour bagages hors format sur les lignes concernées."],
 TH:["thailande","Passeport. Vérifier visa et carte d’arrivée numérique TDAC.","191 · Police · 1669 · Ambulance · 1155 · Police touristique","THB · Espèces utiles, frais fréquents au distributeur.","A / B / C / O · 230 V","Conduite à gauche. Boire de l’eau scellée.","Ne pas importer de cigarette électronique.","Pour le scooter, vérifier permis moto et assurance.","Vérifier la déclaration et les autorisations avant tout vol de drone."],
 VN:["vietnam","Passeport. Vérifier exemption ou e-visa et poste d’entrée autorisé.","113 · Police · 114 · Incendie · 115 · Ambulance","VND · Garder des espèces pour les transports locaux.","A / C · 220 V",sealed,"Ne pas photographier les installations militaires.","Vérifier que l’hébergement déclare le séjour.","Avant une location de scooter, vérifier permis et assurance."],
 ID:["indonesie","Passeport. Vérifier visa et déclaration All Indonesia.","110 · Police · 119 · Urgence médicale","IDR · Prévoir des espèces hors des grandes villes.",plug,"Conduite à gauche. Boire de l’eau scellée.","Ne pas entrer dans un temple en tenue de plage.","À Bali, vérifier la taxe touristique et les fermetures de Nyepi.","En cas de morsure animale, consulter immédiatement pour la rage."],
 SG:["singapour","Passeport. Vérifier visa et SG Arrival Card.","999 · Police · 995 · Ambulance et incendie","SGD · Carte courante, espèces utiles aux stands.","G · 230 V",left,"Importation et usage des vapoteuses interdits.","Dans le métro, manger ou boire expose à une amende.","Vérifier les autorisations pour les médicaments contrôlés."],
 MA:["maroc","Passeport. Vérifier visa et durée de validité exigée.","19 · Police en ville · 177 · Gendarmerie","MAD · Espèces utiles dans les souks.","C / E · 220 V",sealed,"Ne pas importer de drone sans autorisation.","Conserver les reçus de change pour reconvertir les dirhams.","Convenir du tarif du taxi si le compteur n’est pas utilisé."],
 EG:["egypte","Vérifier passeport, visa et conditions d’entrée selon le trajet.","122 · Police · 123 · Ambulance · 180 · Incendie","EGP · Prévoir carte et petites coupures.","C / F · 220 V",sealed,"Ne pas photographier les sites militaires ni importer de drone sans autorisation.","Certains sites antiques exigent un paiement par carte.","Vérifier les zones déconseillées avant de partir dans le désert."],
 TR:["turquie","Vérifier document d’identité, visa et validité résiduelle.","112 · Toutes urgences","TRY · Carte courante, espèces utiles dans les marchés.",plug,sealed,"Ne pas rapporter de pierres ou de fragments de sites antiques.","Vérifier les péages HGS avec le loueur.","En cas de séisme, rejoindre les points de rassemblement balisés."],
 AE:["emirats-arabes-unis","Passeport. Vérifier validité, visa et autorisation d’entrée.","999 · Police · 998 · Ambulance · 997 · Incendie","AED · Carte courante, prévoir une caution à l’hôtel.","G · 230 V","Conduite à droite. Vérifier les avis sur l’eau du bâtiment.","Ne pas photographier les personnes sans leur accord.","Vérifier les autorisations pour les médicaments contrôlés.","À Dubaï, les péages Salik peuvent être refacturés par le loueur."],
 MX:["mexique","Passeport. Vérifier visa, formalités et durée accordée à l’entrée.","911 · Toutes urgences","MXN · Retirer dans une agence bancaire.","A / B · 127 V",sealed,"Éviter de circuler de nuit sur les routes isolées.","Au Quintana Roo, vérifier la taxe touristique Visitax.","Vérifier les zones déconseillées avant les trajets interurbains."],
 ZA:["afrique-du-sud","Passeport. Vérifier visa et nombre de pages vierges requis.","112 · Mobile · 10111 · Police · 10177 · Ambulance","ZAR · Carte courante, éviter les retraits isolés.","M / N · 230 V","Conduite à gauche. Vérifier les avis locaux sur l’eau.","Ne pas quitter le véhicule en safari hors des zones autorisées.","Vérifier l’itinéraire depuis l’aéroport avec l’hébergement.","Aux feux en panne, appliquer la règle du stop à chaque voie."],
 AU:["australie","Passeport et visa ou autorisation préalable. Déclaration d’arrivée.","000 · Police, ambulance et incendie","AUD · Carte courante, suppléments possibles.","I · 230 V",left,"Déclarer aliments, plantes et produits animaux à la frontière.","Se baigner entre les drapeaux rouge et jaune.","Dans l’Outback, prévoir eau et carburant avant les longues distances."],
 GB:["royaume-uni","Passeport. Vérifier visa ou autorisation ETA avant le départ.","999 ou 112 · Urgences","GBP · Carte parfois indispensable.","G · 230 V",left,"Ne pas entrer dans une zone payante sans vérifier les formalités.","À Londres, utiliser la même carte à l’entrée et à la sortie du métro."]
 };
 const airports={
  JP:{tokyo:"Haneda (HND) ou Narita (NRT) · Vérifier l’aéroport avant de réserver le train.",kyoto:"Kansai (KIX) · Train Haruka jusqu’à Kyoto.",osaka:"Kansai (KIX) · Nankai vers Namba ou JR vers Osaka."},
  TH:{bangkok:"Suvarnabhumi (BKK) · Airport Rail Link. Don Mueang (DMK) · Ligne rouge.","chiang mai":"CNX · Taxi officiel au guichet des arrivées.",krabi:"KBV · Vérifier si la navette dessert Krabi Town ou Ao Nang."},
  PT:{lisbonne:"LIS · Métro rouge, correspondance à Alameda pour la Baixa.",porto:"OPO · Métro E vers Trindade."},
  IT:{rome:"Fiumicino (FCO) · Leonardo Express pour Termini. Ciampino (CIA) · Bus.",florence:"FLR · Tram T2 vers Santa Maria Novella."},
  ES:{barcelone:"BCN · Train au T2 ou Aerobús aux deux terminaux.",seville:"SVQ · Bus EA jusqu’à Plaza de Armas.",alicante:"ALC · Bus C6 pour le centre.",valence:"VLC · Métro 3 ou 5 vers le centre.","san sebastian":"EAS · Bus Lurraldebus vers Donostia. Bilbao (BIO) est plus éloigné."},
  GR:{athenes:"ATH · Métro 3 ou bus X95 vers Syntagma.",heraklion:"HER · Bus urbain pour le centre, vérifier l’arrêt du terminal."},
  MA:{marrakech:"RAK · Bus 19 ou taxi officiel. Vérifier l’accès à pied au riad.",essaouira:"ESU · Réserver un transfert si l’arrivée est tardive.",agadir:"AGA · Navette aéroport vers la zone touristique.",fes:"FEZ · Bus 16 vers la gare ou taxi officiel.",casablanca:"CMN · Train vers Casa Voyageurs."},
  TR:{istanbul:"IST · Métro M11. Sabiha Gökçen (SAW) · M4 côté asiatique."},
  IS:{reykjavik:"Keflavík (KEF) · Navette pour Reykjavík. Ne pas confondre avec RKV."},
  US:{"new york":"JFK · AirTrain puis métro à Jamaica. Newark · Train NJ Transit. LaGuardia · Q70.","los angeles":"LAX · Vérifier la navette de correspondance vers le métro.","las vegas":"LAS · Rejoindre la zone de prise en charge du bon terminal."},
  CA:{montreal:"YUL · Bus 747 vers le centre, tarif aéroport.",vancouver:"YVR · Canada Line vers Waterfront, supplément possible."},
  SG:{singapour:"Changi · MRT avec changement à Tanah Merah pour le centre."},
  VN:{hanoi:"HAN · Bus 86 vers la gare de Hanoï.","da nang":"DAD · Taxi officiel ou zone VTC du terminal d’arrivée."},
  ID:{ubud:"DPS · Réserver la liaison vers Ubud et prévoir les embouteillages.",denpasar:"DPS · Taxi officiel ou prise en charge VTC dédiée."},
  ZA:{"cape town":"CPT · Réserver un transfert auprès de l’hébergement avant l’arrivée."},
  AU:{sydney:"SYD · Train T8 vers Central, supplément de gare aéroport."},
  AE:{dubai:"DXB · Métro rouge aux terminaux 1 et 3. DWC est un autre aéroport."},
  MX:{mexico:"MEX · Métro Terminal Aérea côté T1. Vérifier si le vol arrive à NLU.",cancun:"CUN · Bus ADO pour le centre, puis liaison vers la zone hôtelière."},
  FR:{paris:"CDG · RER B. Orly · Métro 14. Vérifier le billet aéroport.",toulouse:"TLS · Navette vers la gare Matabiau.",nice:"NCE · Tram 2 vers Jean Médecin.",bordeaux:"BOD · Tram A vers le centre.",carcassonne:"CCF · Vérifier la navette calée sur les arrivées de vols.",biarritz:"BIQ · Réseau Txik Txak vers Biarritz ou Bayonne."},
  EG:{"le caire":"CAI · Utiliser le guichet taxi officiel ou un transfert réservé.",louxor:"LXR · Confirmer le tarif et la rive de l’hôtel avant le départ.",assouan:"ASW · Prévoir le bateau si l’hébergement est sur une île.",hurghada:"HRG · Vérifier si le transfert jusqu’au complexe est inclus."},
  FI:{helsinki:"HEL · Trains I ou P vers Helsinki, billet ABC.",turku:"TKU · Bus Föli 1 vers le centre.",rovaniemi:"RVN · Vérifier les navettes saisonnières avant l’arrivée."},
  GB:{londres:"Heathrow · Elizabeth line. Gatwick · Train vers Londres."}
 };
 const titles=["Entrée","Urgences","Argent","Prise","Sur place","À ne pas faire"];
 function guides(M,row,stages=[],profile={}){
  const groups=new Map(),destination=M.cityBase(row.destination),country=M.countryChoice(destination);
  const saved=Array.isArray(profile?.geographic_stops)?profile.geographic_stops:[];
  const requested=profile?.destination_mode==="known"?profile.requested_destinations?.[0]:null;
  const requestedCountry=requested&&M.countryChoice(requested);
  const countryTrip=requestedCountry&&M.cityIdentity(requested)!==M.cityIdentity(destination);
  const itinerary=stages.length?stages:saved.length?saved:[{name:destination}];
  for(const stop of itinerary){
   const name=M.cityBase(stop.name),meta=saved.find(x=>x.id&&x.id===stop.id)||{};
   const cityRecord=stop.type==="city"||meta.type==="city"||M.geoPoint(stop)||M.geoPoint(meta);
   const explicit=cityRecord&&stop.type!=="country"?null:M.countryChoice(name);
   const code=explicit?.countryCode||stop.country_code||stop.countryCode||meta.countryCode||meta.country_code||M.countryChoice(stop.country||meta.country)?.countryCode||M.exactCity(stop)?.countryCode||country?.countryCode;
   const key=code||name;
   if(!groups.has(key))groups.set(key,{code,name:code&&/^[A-Z]{2}$/.test(code)?new Intl.DisplayNames("fr",{type:"region"}).of(code):name,cities:[],currency:stop.currency||meta.currency});
   const group=groups.get(key);
   if(!explicit&&!group.cities.some(x=>M.cityIdentity(x)===M.cityIdentity(name)))group.cities.push(name);
  }
  return [...groups.values()].map(({code,name,cities,currency})=>{
   const info=facts[code],city=!countryTrip&&(!country||cities.includes(destination))&&groups.size===1&&cities.length===1?cities[0]:null;
   const url=code==="FR"?"https://france-visas.gouv.fr/":directory+(info?.[0]?info[0]+"/":"");
   const values=info?.slice(1,7)||["Vérifier passeport, visa et formulaire d’arrivée.","Confirmer les numéros locaux avant le départ.",[currency,"Vérifier carte et espèces acceptées."].filter(Boolean).join(" · "),"Vérifier type de prise et tension.","Vérifier le sens de conduite et la potabilité de l’eau.","Consulter les interdits locaux sur la fiche officielle."];
   const blocks=titles.map((title,i)=>({title,lines:[values[i]]}));
   blocks.push({title:"Spécial "+name,lines:info?info.slice(7,10):["Fiche locale à compléter."]});
   if(city)blocks.push({title:"Depuis l’aéroport",lines:[airports[code]?.[M.cityIdentity(city)]||"Vérifier le terminal, le dernier départ et le tarif officiel du transfert."]});
   return {name,city,code,url,blocks};
  });
 }
 root.LabPractical={guides};
})(globalThis);
