// CARNET_RELEASE:19.12
(()=>{'use strict';
const KEY='carnet-offline-encrypted-v1', ITER=600000;
const enc=new TextEncoder(),dec=new TextDecoder();
const node=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
const link=(label,url)=>{const a=node('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
const btn=(label,fn)=>{const b=node('button',label);b.type='button';b.onclick=fn;return b};
const b64=bytes=>{const data=new Uint8Array(bytes);let result='';for(let i=0;i<data.length;i+=24576)result+=btoa(String.fromCharCode(...data.subarray(i,i+24576)));return result};
const un64=str=>Uint8Array.from(atob(str),ch=>ch.charCodeAt(0));
async function keyFor(pass,salt){const base=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:ITER},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function seal(data,pass){if(pass.length<12)throw Error('Choisissez une phrase secrète de 12 caractères minimum.');const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));const key=await keyFor(pass,salt);const raw=enc.encode(JSON.stringify(data));if(raw.length>1500000)throw Error('Copie trop volumineuse.');const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode('carnet-offline-v1')},key,raw);return JSON.stringify({v:1,salt:b64(salt),iv:b64(iv),cipher:b64(cipher)})}
async function unseal(blob,pass){const p=JSON.parse(blob);if(p.v!==1||typeof p.cipher!=='string'||p.cipher.length>2100000)throw Error('Format non reconnu.');const salt=un64(p.salt),iv=un64(p.iv);if(salt.length!==16||iv.length!==12)throw Error('Copie invalide.');const key=await keyFor(pass,salt);const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:enc.encode('carnet-offline-v1')},key,un64(p.cipher));return JSON.parse(dec.decode(raw))}
const facts=[
['Formalités','Passeport français ordinaire : exemption de visa touristique de 30 jours depuis le 15 septembre 2026. Vérifier la validité du passeport (au moins six mois à l’entrée) et les conditions actualisées avant le départ.','France Diplomatie — entrée et séjour','https://www.diplomatie.gouv.fr/fr/information-par-pays/thailande/conseils-aux-voyageurs-entree-sejour'],
['Carte d’arrivée TDAC','Formulaire gratuit, à compléter dans les trois jours précédant l’arrivée (jour d’arrivée inclus). Utiliser exclusivement le site officiel.','Remplir le TDAC','https://tdac.immigration.go.th/arrival-card/'],
['Assurance & santé','Préparer le contrat d’assistance, son numéro joignable depuis l’étranger et une couverture des soins, hospitalisations et rapatriement. Vérifier les règles d’importation des médicaments.','Conseils sanitaires officiels','https://www.diplomatie.gouv.fr/fr/information-par-pays/thailande/conseils-aux-voyageurs-sante'],
['Contacts français','Retrouver les coordonnées consulaires actualisées et les contacts utiles.','France Diplomatie — contacts','https://www.diplomatie.gouv.fr/fr/information-par-pays/thailande/conseils-aux-voyageurs-contacts-utiles'],
['Internet & eSIM','Vérifier la compatibilité eSIM et le déverrouillage du téléphone. Comparer couverture, volume de données, durée et partage de connexion. Conserver les instructions d’activation avant le vol.'],
['Monnaie & paiements','Baht thaïlandais (THB). Vérifier frais bancaires, plafonds et frais de retrait. Au terminal, comparer le coût d’une conversion proposée avec le paiement en THB.'],
['Déplacements','Télécharger les cartes hors ligne dans votre application de navigation. Les itinéraires et réservations en ligne nécessitent généralement une connexion.'],
['Sécurité & règles locales','Consulter les conseils officiels avant le départ, notamment les alertes, conditions météo et règles locales.','Conseils aux voyageurs','https://www.diplomatie.gouv.fr/fr/information-par-pays/thailande/conseils-aux-voyageurs-securite']
];
const FX_KEY='carnet-fx-v1', FX_FALLBACK={EUR:1,THB:36.97,USD:1.0856,date:'2026-12-02',fetchedAt:null,source:'Taux de secours indicatif'};let fxPending=null,fxAbort=null,fxMemory=null;
function validFX(v){return v&&v.EUR===1&&Number.isFinite(v.THB)&&v.THB>0&&v.THB<1000&&Number.isFinite(v.USD)&&v.USD>0&&v.USD<10&&/^\d{4}-\d{2}-\d{2}$/.test(v.date)&&Number.isFinite(Date.parse(v.date))}
function getRates(){if(validFX(fxMemory))return {...fxMemory};try{const v=JSON.parse(localStorage.getItem(FX_KEY));if(validFX(v))return v}catch{}return {...FX_FALLBACK}}
function rateLabel(v=getRates()){return '1 € = '+v.THB.toLocaleString('fr-FR')+' THB · '+v.USD.toLocaleString('fr-FR')+' USD · référence du '+v.date+(v.fetchedAt?' · actualisé le '+new Date(v.fetchedAt).toLocaleString('fr-FR'):' · taux de secours')+' · indicatif hors frais.'}
function offlinePage(){return !!document.getElementById('offline-view')}
async function refreshRates(){if(offlinePage()||window.CarnetNet?.enabled===false||!navigator.onLine)return getRates();if(fxPending)return fxPending;fxPending=(async()=>{const abort=new AbortController();fxAbort=abort;const timeout=setTimeout(()=>abort.abort(),8000);try{const res=await fetch('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=THB,USD',{signal:abort.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});if(!res.ok)throw Error('HTTP '+res.status);const d=await res.json();const v={EUR:1,THB:d.rates?.THB,USD:d.rates?.USD,date:d.date,fetchedAt:new Date().toISOString(),source:'Frankfurter'};if(abort.signal.aborted||window.CarnetNet?.enabled===false||!navigator.onLine)return getRates();if(d.base!=='EUR'||!validFX(v))throw Error('Taux invalides');const old=getRates();if(v.date<old.date&&old.fetchedAt)return old;fxMemory=v;try{localStorage.setItem(FX_KEY,JSON.stringify(v))}catch{}window.dispatchEvent(new CustomEvent('carnet-rates',{detail:v}));return v}catch{return getRates()}finally{clearTimeout(timeout);fxAbort=null}})();try{return await fxPending}finally{fxPending=null}}
function parseConverterAmount(raw){
 const value=String(raw).trim().replace(/[\s\u00a0\u202f]/g,'').replace(',','.');
 if(!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(value))return null;
 const n=Number(value);return Number.isFinite(n)&&n>=0&&n<=1e12?n:null;
}
function convertAmount(value,source,rate){return source==='EUR'?value*rate:value/rate}
function renderConverter(out,fixedRates=null){
 const card=node('article');card.className='currency-converter dual-converter';
 const title=node('h3','Bahts ↔ Euros');card.append(title);
 const fields=node('div');fields.className='dual-currency-fields';
 const inputs={};let source='THB';
 for(const [code,symbol,label] of [['THB','฿','Baht thaïlandais'],['EUR','€','Euro']]){
 const row=node('label');row.className='dual-currency-row';row.dataset.currency=code;
 const caption=node('span');caption.className='dual-currency-caption';caption.append(node('strong',symbol+' '+code),node('small',label));
 const input=node('input');input.type='text';input.inputMode='decimal';input.autocomplete='off';input.spellcheck=false;input.placeholder='0,00';input.maxLength=24;input.setAttribute('aria-label','Montant en '+label);inputs[code]=input;
 input.addEventListener('input',()=>{source=code;update()});
 row.append(caption,input);fields.append(row)}
 const status=node('small');status.className='dual-converter-status';status.setAttribute('role','status');
 const rateNote=node('small');rateNote.className='dual-converter-rate';
 const format=n=>new Intl.NumberFormat('fr-FR',{useGrouping:false,maximumFractionDigits:2}).format(n);
 function update(){const rates=fixedRates||getRates(),rate=rates.THB;
 rateNote.textContent='1 € ≈ '+rate.toLocaleString('fr-FR')+' ฿ · '+rates.date+(rates.fetchedAt?'':' · taux de secours')+' · hors frais';
 const target=source==='THB'?'EUR':'THB',raw=inputs[source].value,n=parseConverterAmount(raw);
 inputs[source].removeAttribute('aria-invalid');inputs[target].removeAttribute('aria-invalid');
 if(n===null){inputs[target].value='';status.textContent=raw.trim()?'Montant non valide.':'Saisis un montant dans l’un des deux champs.';if(raw.trim())inputs[source].setAttribute('aria-invalid','true');return}
 const result=convertAmount(n,source,rate);inputs[target].value=format(result);status.textContent='≈ '+format(result)+' '+(target==='THB'?'฿':'€');
 }
 const quick=node('div');quick.className='dual-converter-quick';quick.setAttribute('role','group');quick.setAttribute('aria-label','Montants rapides en bahts');
 for(const n of [100,500,1000,2000]){const b=btn(n.toLocaleString('fr-FR')+' ฿',()=>{source='THB';inputs.THB.value=String(n);update()});b.className='secondary';quick.append(b)}
 const clear=btn('Effacer',()=>{inputs.THB.value=inputs.EUR.value='';source='THB';update();inputs.THB.focus()});clear.className='secondary';quick.append(clear);
 card.append(fields,quick,status,rateNote);out.append(card);update();
 if(!fixedRates){const changed=()=>{if(card.isConnected)update();else window.removeEventListener('carnet-rates',changed)};window.addEventListener('carnet-rates',changed)}
 return {card,update};
}
function mountFloatingConverter(){
 if(offlinePage()||document.getElementById('evasion-converter-bubble'))return;
 const bubble=btn('',()=>{if(dialog.open)return;converter.update();dialog.showModal()});const symbols=node('span');symbols.className='floating-converter-symbols';symbols.setAttribute('aria-hidden','true');const arrow=node('span','⇄');arrow.className='floating-converter-arrow';symbols.append(node('span','€'),arrow,node('span','฿'));bubble.append(symbols,node('span','Convertir'));bubble.id='evasion-converter-bubble';bubble.className='floating-converter-bubble';bubble.setAttribute('aria-label','Ouvrir le convertisseur euros et bahts');bubble.setAttribute('aria-haspopup','dialog');bubble.setAttribute('aria-controls','evasion-converter-dialog');bubble.setAttribute('aria-expanded','false');
 const dialog=node('dialog');dialog.id='evasion-converter-dialog';dialog.className='floating-converter-dialog';dialog.setAttribute('aria-label','Convertisseur de devises');
 const top=node('div');top.className='floating-converter-top';top.append(node('strong','Conversion rapide'));
 const close=btn('×',()=>dialog.close());close.className='floating-converter-close';close.setAttribute('aria-label','Fermer le convertisseur');close.autofocus=true;top.append(close);dialog.append(top);
 const content=node('div');dialog.append(content);const converter=renderConverter(content);
 dialog.addEventListener('close',()=>{bubble.setAttribute('aria-expanded','false');bubble.focus({preventScroll:true})});
 bubble.addEventListener('click',()=>bubble.setAttribute('aria-expanded',String(dialog.open)));
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
 document.body.append(bubble,dialog);
}
function renderGuide(out){const wrap=node('section');wrap.className='practical-guide';wrap.append(node('h2','Le guide pratique'),node('small','Sources officielles consultées le 2 décembre 2026 · à revérifier avant le départ.'));const emergency=node('article');emergency.append(node('h3','Urgences en Thaïlande'));for(const [label,num] of [['Police touristique','1155'],['Urgence médicale','1669'],['Police','191']]){const p=node('p');const a=node('a',num);a.href='tel:'+num;p.append(node('strong',label+' : '),a);emergency.append(p)}emergency.append(node('small','Numéros locaux ; disponibilité depuis un téléphone étranger à vérifier.'),link('Source : Tourism Authority of Thailand','https://www.tourismthailand.org/Plan-Your-Trip/Useful-Call'));wrap.append(emergency);for(const [title,body,label,url] of facts){const a=node('article');a.append(node('h3',title),node('p',body));if(url)a.append(link(label,url));wrap.append(a)}out.append(wrap)}
function localExists(){try{return !!(localStorage.getItem('carnet-offline-auto-v1')||localStorage.getItem(KEY))}catch{return false}}
function validSnapshotDay(d){if(typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;const t=new Date(d+'T12:00:00Z');return Number.isFinite(t.getTime())&&t.toISOString().slice(0,10)===d}
function validSnapshot(data){const sections=new Set(['planning','hotels','transports','activites','budget','checklist','infos']);const statuses=new Set(['À organiser','En attente','Confirmé','Terminé']);const ids=new Set();return !!data&&typeof data.date==='string'&&Number.isFinite(Date.parse(data.date))&&Array.isArray(data.rows)&&data.rows.length<=10000&&data.rows.every(x=>{if(!x||typeof x.id!=='string'||!x.id||ids.has(x.id)||!sections.has(x.section)||typeof x.title!=='string'||!x.title.trim()||x.title.length>250||typeof x.notes!=='string'||!statuses.has(x.status)||!(x.day==null||validSnapshotDay(x.day))||!(x.amount==null||typeof x.amount==='number'&&Number.isFinite(x.amount)&&x.amount>=0||typeof x.amount==='string'&&/^\d+(?:\.\d{1,2})?$/.test(x.amount))||!(x.currency==null||['EUR','THB','USD'].includes(x.currency)))return false;ids.add(x.id);return true})}

/* Automatic encrypted copy: separate from old manual backups. No password is persisted. */
const AUTO_KEY='carnet-offline-auto-v1';
const AUTO_RECOVERY_PREFIX='carnet-offline-budget-recovery-v1:';
let autoSession=null,autoGeneration=0,autoStatus='';
function autoExists(){try{return !!localStorage.getItem(AUTO_KEY)}catch{return false}}
function setAutoStatus(text){autoStatus=text;const el=document.getElementById('private-offline-status');if(el)el.textContent=text;window.dispatchEvent(new Event('carnet-offline-status'))}
function clearAutoSession(){autoGeneration++;autoSession=null;setAutoStatus(autoExists()?'Copie chiffrée enregistrée sur cet appareil.':localExists()?'Ancienne copie chiffrée disponible.':'Copie privée non préparée.')}
function makeSnapshot(rows,owner){const data={date:new Date().toISOString(),owner,rows:rows.filter(x=>['planning','hotels','transports','activites','budget','checklist','infos'].includes(x.section)).map(({id,section,title,day,status,notes,amount,currency})=>({id,section,title,day,status,notes:String(notes||''),amount,currency}))};if(!validSnapshot(data))throw Error('Données locales invalides.');return data}
async function autoEncrypt(data,session){const raw=enc.encode(JSON.stringify(data));if(raw.length>1500000)throw Error('Copie trop volumineuse.');const iv=crypto.getRandomValues(new Uint8Array(12));const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode('carnet-offline-v1')},session.key,raw);return JSON.stringify({v:1,salt:b64(session.salt),iv:b64(iv),cipher:b64(cipher)})}
async function autoDecrypt(raw,key){const p=JSON.parse(raw);if(p.v!==1||typeof p.cipher!=='string'||p.cipher.length>2100000)throw Error('Format non reconnu.');const iv=un64(p.iv);if(iv.length!==12)throw Error('Copie invalide.');const data=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:enc.encode('carnet-offline-v1')},key,un64(p.cipher))));if(!validSnapshot(data))throw Error('Copie invalide.');return data}
async function prepareAutoCopy(pass,owner,isCurrent){
 const generation=++autoGeneration;autoSession=null;
 const current=()=>generation===autoGeneration&&isCurrent();
 if(!owner||!current())return false;
 try{
  const original=localStorage.getItem(AUTO_KEY);
  if(pass.length<10){setAutoStatus('Copie automatique non activée : mot de passe de 10 caractères minimum requis.');return false}
  let salt,key,previous=null;
  if(original){try{const p=JSON.parse(original);salt=un64(p.salt);if(salt.length!==16)throw Error('Sel invalide');key=await keyFor(pass,salt);previous=await autoDecrypt(original,key);if(previous.owner!==owner)throw Error('Compte différent')}catch{salt=null;key=null;previous=null}}
  if(!current())return false;
  if(!previous){
   const message=original?'La copie automatique existante ne correspond pas à cette identification. La remplacer sur cet appareil après le prochain chargement réussi ?':'Préparer automatiquement le carnet pour une consultation hors connexion sur cet appareil ? Une copie chiffrée sera protégée par votre mot de passe habituel. Aucun mot de passe ne sera conservé. Les justificatifs restent en ligne.';
   if(!confirm(message)){setAutoStatus('Copie automatique non activée pour cette session.');return false}
   if(!current())return false;
   salt=crypto.getRandomValues(new Uint8Array(16));key=await keyFor(pass,salt);
  }
  if(!current()||localStorage.getItem(AUTO_KEY)!==original)return false;
  autoSession={owner,key,salt,expected:original,lastRows:previous?JSON.stringify(previous.rows):null};
  setAutoStatus(previous?'Copie chiffrée prête · actualisation automatique.':'Préparation de la copie chiffrée…');
  return true;
 }catch{if(current())setAutoStatus('Impossible de préparer la copie locale. Les données en ligne restent disponibles.');return false}
}
function budgetLossDetected(before,after){const valid=x=>x&&['hotels','transports','activites','budget'].includes(x.section)&&x.amount!=null&&Number.isFinite(Number(x.amount))&&Number(x.amount)>=0&&['EUR','THB','USD'].includes(x.currency);const next=new Set(after.filter(valid).map(x=>x.id));return before.some(x=>valid(x)&&!next.has(x.id))}
async function syncAutoCopy(rows,isCurrent){
 const session=autoSession,generation=autoGeneration;
 const current=()=>session===autoSession&&generation===autoGeneration&&isCurrent();
 if(!session||!current())return false;
 try{
  const data=makeSnapshot(rows,session.owner),signature=JSON.stringify(data.rows);
  if(signature===session.lastRows&&localStorage.getItem(AUTO_KEY)===session.expected){setAutoStatus('Copie hors connexion à jour.');return true}
  const sealed=await autoEncrypt(data,session);const verified=await autoDecrypt(sealed,session.key);
  if(!current())return false;
  if(verified.owner!==session.owner||JSON.stringify(verified.rows)!==signature)throw Error('Vérification échouée.');
  if(localStorage.getItem(AUTO_KEY)!==session.expected)throw Error('Copie modifiée dans un autre onglet.');
  const recoveryKey=AUTO_RECOVERY_PREFIX+session.owner;
  if(session.expected&&session.lastRows&&budgetLossDetected(JSON.parse(session.lastRows),data.rows)&&!localStorage.getItem(recoveryKey)){const previous=await autoDecrypt(session.expected,session.key);if(!current())return false;if(previous.owner!==session.owner||localStorage.getItem(AUTO_KEY)!==session.expected)throw Error('Copie modifiée.');localStorage.setItem(recoveryKey,session.expected)}
  localStorage.setItem(AUTO_KEY,sealed);session.expected=sealed;session.lastRows=signature;
  setAutoStatus('Copie hors connexion à jour · '+new Date(data.date).toLocaleString('fr-FR'));return true;
 }catch{if(current())setAutoStatus('Copie locale non actualisée. La sauvegarde précédente est conservée.');return false}
}
function renderAutoInfo(out){
 const card=node('details');card.className='backup-panel';card.append(node('summary','Sauvegarde locale et confidentialité'));
 const status=node('p',autoStatus|| (autoExists()?'Copie chiffrée présente sur cet appareil.':localExists()?'Ancienne copie chiffrée présente.':'Aucune copie chiffrée sur cet appareil.'));
 const changed=()=>{if(card.isConnected)status.textContent=autoStatus;else window.removeEventListener('carnet-offline-status',changed)};window.addEventListener('carnet-offline-status',changed);
 card.append(node('p','La copie automatique est mise à jour après les synchronisations en ligne. Elle reste chiffrée et permet une consultation en lecture seule. Les justificatifs ne sont pas inclus.'),status);
 const exportBtn=btn('Exporter la sauvegarde chiffrée',()=>{try{const raw=localStorage.getItem(AUTO_KEY)||localStorage.getItem(KEY);if(!raw)throw Error('Aucune copie à exporter.');const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));const a=node('a');a.href=url;a.download='carnet-copie-chiffree.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}catch(e){status.textContent=e.message}});exportBtn.className='secondary';
 const recoveryKey=autoSession?AUTO_RECOVERY_PREFIX+autoSession.owner:null;
 if(recoveryKey&&localStorage.getItem(recoveryKey)){const recover=btn('Exporter la sauvegarde de secours du budget',()=>{try{if(!autoSession||recoveryKey!==AUTO_RECOVERY_PREFIX+autoSession.owner)throw Error('Reconnectez-vous.');const raw=localStorage.getItem(recoveryKey);if(!raw)throw Error('Sauvegarde indisponible.');const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));const a=node('a');a.href=url;a.download='evasion-budget-secours-chiffre.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}catch(e){status.textContent=e.message}});recover.className='secondary';card.append(node('p','Une copie chiffrée antérieure a été conservée après la disparition d’un montant. Elle ne modifie pas les données en ligne.'),recover)}
 const remove=btn('Effacer les copies de cet appareil',()=>{if(!confirm('Effacer uniquement les copies chiffrées de cet appareil ? Les données en ligne ne changent pas.'))return;try{clearAutoSession();localStorage.removeItem(AUTO_KEY);localStorage.removeItem(KEY);for(let i=localStorage.length-1;i>=0;i--){const key=localStorage.key(i);if(key?.startsWith(AUTO_RECOVERY_PREFIX))localStorage.removeItem(key)}setAutoStatus('Copies locales effacées. Reconnectez-vous pour réactiver la préparation automatique.')}catch{status.textContent='Impossible d’effacer les copies locales.'}});remove.className='secondary';
 card.append(exportBtn,remove);out.append(card);
}

function renderSetup(out,rows){const card=node('article');card.append(node('h3','Copie privée hors connexion'),node('p','Facultatif : enregistre sur ce téléphone une copie chiffrée des rubriques du carnet (y compris budget, checklist et favoris). Aucun mot de passe de compte, document joint ni donnée bancaire n’est ajouté automatiquement. La copie ne se synchronise pas automatiquement. Elle permet de retrouver les données après fermeture du carnet, sans Internet.'));const pw=node('input');pw.type='password';pw.autocomplete='new-password';pw.placeholder='Phrase secrète indépendante (12 caractères min.)';pw.setAttribute('aria-label','Phrase secrète hors ligne');const again=node('input');again.type='password';again.autocomplete='new-password';again.placeholder='Confirmer la phrase secrète';again.setAttribute('aria-label','Confirmer la phrase secrète');const status=node('p',localExists()?'Une copie chiffrée existe sur ce téléphone.':'Aucune copie chiffrée sur ce téléphone.');status.setAttribute('role','status');const save=btn('Créer / actualiser la copie chiffrée',async()=>{if(pw.value!==again.value){status.textContent='Les phrases secrètes diffèrent.';return}if(pw.value.length<12){status.textContent='12 caractères minimum.';return}if(localExists()&&!confirm('Remplacer la copie chiffrée de ce téléphone ?'))return;const pass=pw.value;pw.value=again.value='';save.disabled=true;try{const data={date:new Date().toISOString(),rows:rows.filter(x=>['planning','hotels','transports','activites','budget','checklist','infos'].includes(x.section)).map(({id,section,title,day,status,notes,amount,currency})=>({id,section,title,day,status,notes:String(notes||''),amount,currency}))};if(!validSnapshot(data))throw Error('Les données contiennent une valeur invalide. La copie précédente est conservée.');const sealed=await seal(data,pass);const verified=await unseal(sealed,pass);if(!validSnapshot(verified))throw Error('Vérification de la copie échouée.');if(window.CarnetNet?.enabled===false||!card.isConnected||document.getElementById('app')?.hidden)throw Error('Session fermée. Copie non enregistrée.');localStorage.setItem(KEY,sealed);status.textContent='Copie chiffrée enregistrée. Testez le mode avion avant le départ.'}catch(e){status.textContent=e.message}finally{save.disabled=false}});const remove=btn('Effacer la copie de ce téléphone',()=>{if(!confirm('Effacer uniquement la copie hors connexion de ce téléphone ?'))return;try{localStorage.removeItem(KEY);status.textContent='Copie locale effacée.'}catch(e){status.textContent=e.message}});card.append(pw,again,save,remove,status);
 const backup=node('details');backup.className='backup-panel';backup.append(node('summary','Sauvegarde chiffrée sur un autre appareil'),node('p','Exportez la dernière copie locale chiffrée. Elle contient les rubriques du carnet à la date de sa création, mais pas les justificatifs joints. La restauration remplace uniquement la copie locale : elle ne modifie jamais les données en ligne.'));
 const live=()=>window.CarnetNet?.enabled!==false&&card.isConnected&&!document.getElementById('app')?.hidden;
 const exportBtn=btn('Télécharger la copie chiffrée',()=>{try{if(!live())return;const raw=localStorage.getItem(KEY);if(!raw)throw Error('Créez d’abord une copie chiffrée.');const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));const a=node('a');a.href=url;a.download='carnet-copie-chiffree.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);status.textContent='Téléchargement de la copie chiffrée demandé. Conservez-la avec précaution.'}catch(e){status.textContent=e.message}});
 const pick=node('input');pick.type='file';pick.accept='.json,application/json';pick.setAttribute('aria-label','Sélectionner une sauvegarde chiffrée');
 const secret=node('input');secret.type='password';secret.autocomplete='off';secret.placeholder='Phrase secrète de la sauvegarde';secret.setAttribute('aria-label','Phrase secrète de la sauvegarde');
 const restore=btn('Vérifier et restaurer la copie locale',async()=>{if(!live()||restore.disabled)return;const file=pick.files?.[0],pass=secret.value;secret.value='';if(!file||file.size<1||file.size>2200000){status.textContent='Sélectionnez un fichier de sauvegarde valide.';return}restore.disabled=true;const original=localStorage.getItem(KEY);try{const raw=await file.text();const data=await unseal(raw,pass);if(!validSnapshot(data))throw Error('Contenu de sauvegarde invalide.');if(!live())throw Error('Session fermée. Copie non restaurée.');if(localStorage.getItem(KEY)!==original)throw Error('La copie locale a changé. Réessayez.');const date=new Date(data.date).toLocaleString('fr-FR');if(!confirm('Restaurer la copie locale du '+date+' ('+data.rows.length+' éléments) ? Les données en ligne restent inchangées.'))return;if(!live()||localStorage.getItem(KEY)!==original)throw Error('Session ou copie modifiée. Réessayez.');localStorage.setItem(KEY,raw);pick.value='';status.textContent='Copie locale restaurée et vérifiée : '+date+'.'}catch(e){status.textContent='Restauration impossible : fichier ou phrase secrète invalide, ou session interrompue. La copie précédente est conservée.'}finally{restore.disabled=false}});
 backup.append(exportBtn,node('small','Pour restaurer : choisissez le fichier JSON chiffré et saisissez sa phrase secrète.'),pick,secret,restore);card.append(backup);
card.append(node('small','Conservez votre phrase secrète : elle ne peut pas être récupérée. Utilisez un verrouillage d’écran. Le chiffrement ne protège pas contre un appareil ou un navigateur compromis.'));out.append(card)}
function mountOffline(){const root=document.getElementById('offline-view');if(!root)return;const dataView=node('div');const pw=node('input');pw.type='password';pw.placeholder='Votre phrase secrète hors connexion';pw.autocomplete='off';pw.setAttribute('aria-label','Phrase secrète');const status=node('p',localExists()?'Copie chiffrée disponible.':'Aucune copie disponible. Connectez-vous en ligne pour en créer une.');status.setAttribute('role','status');let generation=0,timer;function lock(){generation++;clearTimeout(timer);dataView.replaceChildren();pw.value='';status.textContent='Copie verrouillée.'}const unlock=btn('Déverrouiller',async()=>{const blob=localStorage.getItem(KEY);if(!blob){status.textContent='Aucune copie enregistrée.';return}const pass=pw.value;pw.value='';const g=++generation;unlock.disabled=true;try{const data=await unseal(blob,pass);if(g!==generation)return;if(!Array.isArray(data.rows))throw Error('Format invalide');dataView.replaceChildren(node('h3','Copie du '+new Date(data.date).toLocaleString('fr-FR')));const names={planning:'Planning',hotels:'Hôtels',transports:'Transports',activites:'Activités'};for(const [key,name] of Object.entries(names)){const group=node('details');group.append(node('summary',name));for(const row of data.rows.filter(x=>x.section===key)){const a=node('article');a.append(node('h3',row.title),node('small',[row.day,row.status].filter(Boolean).join(' · ')));if(row.notes)a.append(node('p',row.notes));group.append(a)}dataView.append(group)}status.textContent='Copie ouverte · lecture seule · non synchronisée.';clearTimeout(timer);timer=setTimeout(lock,300000)}catch{if(g===generation)status.textContent='Phrase secrète incorrecte ou copie endommagée.'}finally{unlock.disabled=false}});root.append(pw,unlock,btn('Verrouiller',lock),btn('Effacer la copie',()=>{if(confirm('Effacer la copie chiffrée de cet appareil ?')){localStorage.removeItem(KEY);lock();status.textContent='Copie effacée.'}}),status,dataView);document.addEventListener('visibilitychange',()=>{if(document.hidden)lock()});window.addEventListener('pagehide',lock);renderConverter(document.getElementById('offline-guide'));renderGuide(document.getElementById('offline-guide'))}
async function readSnapshot(pass){const raw=localStorage.getItem(AUTO_KEY)||localStorage.getItem(KEY);if(!raw)throw Error('Aucune copie chiffrée enregistrée.');const data=await unseal(raw,pass);if(!validSnapshot(data))throw Error('Copie invalide');return data}
window.CarnetOffline={renderGuide,renderSetup,renderAutoInfo,renderConverter,seal,unseal,getRates,rateLabel,refreshRates,localExists,autoExists,readSnapshot,prepareAutoCopy,syncAutoCopy,clearAutoSession,cancelRates:()=>fxAbort?.abort()};if(!offlinePage()){window.addEventListener('online',refreshRates);refreshRates();setInterval(()=>{if(!document.hidden)refreshRates()},3600000)};
function mountUtilities(){mountOffline();mountFloatingConverter()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountUtilities);else mountUtilities();
})();