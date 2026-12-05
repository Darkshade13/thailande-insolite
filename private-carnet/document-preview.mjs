// Private document preview: no remote viewer, no document cache, no PDF scripts/links.
export function createDocumentPreview({name,current,onClose,fetchFile}){
 const el=(tag,text)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;return x};
 const button=(label,action)=>{const b=el('button',label);b.type='button';b.onclick=action;return b};
 const d=el('dialog');d.className='ev185-document-preview';d.setAttribute('aria-label','Aperçu du document');
 const head=el('header'),title=el('h3',name),close=button('×',onClose);close.setAttribute('aria-label','Fermer l’aperçu');head.append(title,close);
 const toolbar=el('div');toolbar.className='ev185-preview-toolbar';const content=el('div');content.className='ev185-preview-content';const status=el('p','Chargement du document…');status.setAttribute('role','status');content.append(status);
 d.append(head,toolbar,content);document.body.append(d);
 let disposed=false,blobURL=null,loading=null,pdf=null,renderTask=null,renderSeq=0,pageNumber=1,zoom=1,renderedCanvas=null;
 const valid=()=>!disposed&&d.isConnected&&d.open&&current();
 const dispose=()=>{if(disposed)return;disposed=true;renderSeq++;try{renderTask?.cancel()}catch{}try{const stop=loading?.destroy();stop?.catch(()=>{})}catch{}if(renderedCanvas){renderedCanvas.width=renderedCanvas.height=0}if(blobURL)URL.revokeObjectURL(blobURL);blobURL=null;content.replaceChildren();toolbar.replaceChildren();if(d.open)d.close();d.remove()};
 d.addEventListener('cancel',e=>{e.preventDefault();onClose()});d.addEventListener('close',()=>{if(!disposed)onClose()});d.showModal();
 const previous=button('‹',()=>go(-1)),next=button('›',()=>go(1)),less=button('−',()=>resize(-.25)),more=button('+',()=>resize(.25)),label=el('span');label.setAttribute('aria-live','polite');previous.setAttribute('aria-label','Page précédente');next.setAttribute('aria-label','Page suivante');less.setAttribute('aria-label','Réduire');more.setAttribute('aria-label','Agrandir');
 function go(delta){if(!valid()||!pdf)return;pageNumber=Math.max(1,Math.min(pdf.numPages,pageNumber+delta));void draw()}
 function resize(delta){if(!valid())return;zoom=Math.max(.75,Math.min(3,zoom+delta));if(pdf)void draw();else{const img=content.querySelector('img');if(img)img.style.width=(zoom*100)+'%'}}
 async function draw(){
  const seq=++renderSeq;try{renderTask?.cancel()}catch{};previous.disabled=pageNumber===1;next.disabled=pageNumber===pdf.numPages;label.textContent='Page '+pageNumber+' / '+pdf.numPages;
  try{const p=await pdf.getPage(pageNumber);if(!valid()||seq!==renderSeq)return;const original=p.getViewport({scale:1});const scale=Math.min(Math.max(0.1,(content.clientWidth-18)/original.width)*zoom*Math.min(devicePixelRatio||1,2),4096/original.width,4096/original.height,Math.sqrt(8000000/(original.width*original.height)));const viewport=p.getViewport({scale});const canvas=el('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);canvas.style.width=Math.round((content.clientWidth-18)*zoom)+'px';canvas.setAttribute('aria-label','Page '+pageNumber);const task=p.render({canvas,canvasContext:canvas.getContext('2d',{alpha:false}),viewport,annotationMode:0});renderTask=task;await task.promise;if(!valid()||seq!==renderSeq){canvas.width=canvas.height=0;return}if(renderedCanvas){renderedCanvas.width=renderedCanvas.height=0}renderedCanvas=canvas;content.replaceChildren(canvas);content.scrollTo({top:0,left:0})}
  catch(e){if(valid()&&seq===renderSeq&&e?.name!=='RenderingCancelledException')content.replaceChildren(el('p','Impossible d’afficher cette page. Le téléchargement reste disponible.'))}
 }
 (async()=>{try{const blob=await fetchFile();if(!valid())return;blobURL=URL.createObjectURL(blob);const download=el('a','Télécharger');download.className='hotel-link ev185-preview-download';download.href=blobURL;download.download=name;toolbar.append(download);
 if(blob.type.startsWith('image/')){const img=el('img');img.alt=name;img.src=blobURL;img.onerror=()=>{if(valid())content.replaceChildren(el('p','Aperçu image indisponible.'))};toolbar.prepend(less,more);content.replaceChildren(img);return}
 const lib=await import('./vendor/pdfjs/pdf.mjs');if(!valid())return;lib.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdfjs/pdf.worker.mjs',import.meta.url).href;const data=new Uint8Array(await blob.arrayBuffer());if(!valid())return;loading=lib.getDocument({data,isEvalSupported:false,useWasm:false,isOffscreenCanvasSupported:false,isImageDecoderSupported:false,enableXfa:false,cMapUrl:new URL('./vendor/pdfjs/cmaps/',import.meta.url).href,cMapPacked:true,standardFontDataUrl:new URL('./vendor/pdfjs/standard_fonts/',import.meta.url).href});pdf=await loading.promise;if(!valid())return;toolbar.prepend(previous,label,next,less,more);await draw()
 }catch{if(valid())content.replaceChildren(el('p','Aperçu indisponible. Le téléchargement reste possible si le document a été chargé.'))}})();
 return {dispose}
}
