"use strict";
(function(root){
 const M=root.LabModel,$=id=>document.getElementById(id),bubble=$("fxBubble"),dialog=$("fxDialog"),currency=$("fxCurrency"),eur=$("fxEUR"),foreign=$("fxForeign"),label=$("fxForeignLabel"),baseLabel=$("fxBaseLabel"),symbol=$("fxSymbol"),baseSymbol=$("fxBaseSymbol"),info=$("fxRate"),refresh=$("fxRefresh");let base=null,quote=null,rate=null,direction="eur",epoch=0,offline=false,restorePair=null,opener=null;
 const mark=q=>{try{return new Intl.NumberFormat("fr-FR",{style:"currency",currency:q,currencyDisplay:"narrowSymbol"}).formatToParts(0).find(x=>x.type==="currency")?.value||q}catch{return q||""}};
 const key=(a,b)=>"evasion-lab-fx-v2:"+a+":"+b,fmt=n=>new Intl.NumberFormat("fr-FR",{maximumFractionDigits:2,useGrouping:false}).format(n);
 const parse=v=>{const s=String(v).trim().replace(/[\u00a0\u202f ]/g,"").replace(",",".");return /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(s)?Number(s):NaN};
 function render(){if(!base||!quote)return;const unit=mark(quote),origin=mark(base);baseSymbol.textContent=origin;symbol.textContent=unit;currency.value=quote;label.firstChild.textContent=quote+" ("+unit+")";baseLabel.firstChild.textContent=base+" ("+origin+")";for(const b of dialog.querySelectorAll("[data-fx-quick]"))b.textContent=b.dataset.fxQuick+" "+origin;const from=direction==="eur"?eur:foreign,to=direction==="eur"?foreign:eur,amount=parse(from.value),v=rate?M.referenceConversion(amount,rate.rate,direction):null;to.value=v===null?"":fmt(v);info.textContent=rate?"1 "+base+" = "+new Intl.NumberFormat("fr-FR",{maximumFractionDigits:6}).format(rate.rate)+" "+quote+" · "+rate.date+(rate.stale?" · ancien taux":""):"Aucun taux enregistré. Actualise avec Internet."}
 function load(){rate=null;try{const raw=localStorage.getItem(key(base,quote));if(raw&&raw.length<2000){const data=JSON.parse(raw);rate=M.normalizePairRate(data,base,quote,data.observedAt)}}catch{}}
 function reset(){epoch++;restorePair=null;opener=null;if(dialog.open)dialog.close();bubble.hidden=true;base=quote=rate=null;eur.value=foreign.value="";direction="eur";refresh.disabled=false}
 function setCurrency(v,a="EUR"){const next=M.fxCurrency(v),home=M.fxCurrency(a);if(!next||!home||next===home){reset();return}if(base!==home||quote!==next){reset();base=home;quote=next;load()}bubble.hidden=false;render()}
 async function update(force=false){if(!base||!quote)return;if(offline||!navigator.onLine){render();info.textContent+=" · Hors connexion";return}if(!force&&rate&&!rate.stale)return;const a=base,q=quote,turn=++epoch;refresh.disabled=true;const c=new AbortController(),timer=setTimeout(()=>c.abort(),12000);try{const r=await fetch("https://api.frankfurter.dev/v2/rate/"+a+"/"+q,{credentials:"omit",cache:"no-cache",redirect:"error",referrerPolicy:"no-referrer",signal:c.signal});if(!r.ok)throw Error();const raw=await r.json(),observedAt=new Date().toISOString(),data=M.normalizePairRate(raw,a,q,observedAt);if(turn!==epoch||base!==a||quote!==q)return;if(!data)throw Error();rate=data;try{localStorage.setItem(key(a,q),JSON.stringify(data))}catch{}render()}catch{if(turn===epoch){render();info.textContent+=" · Actualisation impossible"}}finally{clearTimeout(timer);if(turn===epoch)refresh.disabled=false}}
 function open(target,home){
  if(dialog.open)return;
  const trigger=document.activeElement;
  let previous=null;
  if(target){
   const next=M.fxCurrency(target),nextBase=M.fxCurrency(home);
   if(!next||!nextBase||next===nextBase)return;
   if(next!==quote||nextBase!==base){
    previous={base,quote,direction,amount:(direction==="eur"?eur:foreign).value};
    setCurrency(next,nextBase);
   }
  }
  if(bubble.hidden)return;
  restorePair=previous;opener=trigger;
  load();render();dialog.showModal();update();
 }
 bubble.onclick=()=>open();
 $("fxClose").onclick=()=>dialog.close();
 dialog.addEventListener("close",()=>{
  const previous=restorePair,trigger=opener;
  restorePair=opener=null;
  if(previous){
   setCurrency(previous.quote,previous.base);
   if(!bubble.hidden){
    direction=previous.direction;
    const from=direction==="eur"?eur:foreign;
    from.value=previous.amount;
    render();
   }
  }
  if(trigger?.isConnected&&trigger!==document.body&&!trigger.hidden)trigger.focus();
  else if(!bubble.hidden)bubble.focus();
 });eur.addEventListener("input",()=>{direction="eur";render()});foreign.addEventListener("input",()=>{direction="foreign";render()});for(const b of dialog.querySelectorAll("[data-fx-quick]"))b.onclick=()=>{direction="eur";eur.value=b.dataset.fxQuick;render()};refresh.onclick=()=>update(true);
 root.LabConverter={setCurrency,reset,open,setOffline(v){offline=!!v;epoch++;refresh.disabled=false;render()}};reset();
})(globalThis);
