const gallery=document.querySelector('#gallery');
const dialog=document.querySelector('#player-dialog');
const stage=document.querySelector('#player-stage');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const isLocal=['localhost','127.0.0.1'].includes(location.hostname);
let projects=[],activeCard=null;
const signature=document.querySelector('.signature video');
const signatureCanvas=document.querySelector('.signature canvas');
const signatureContext=signatureCanvas.getContext('2d',{willReadFrequently:true});
let lastSignatureFrame=-1;
function drawSignature(){
 if(signature.readyState>=2&&signature.currentTime!==lastSignatureFrame){
  lastSignatureFrame=signature.currentTime;
  signatureContext.drawImage(signature,signature.videoWidth*.28,signature.videoHeight*.16,signature.videoWidth*.44,signature.videoHeight*(.44*4/3),0,0,960,720);
  const frame=signatureContext.getImageData(0,0,960,720);const px=frame.data;
  for(let i=0;i<px.length;i+=4){const strength=px[i]-Math.max(px[i+1],px[i+2]*.65);px[i+3]=Math.round(Math.max(0,Math.min(1,(strength-12)/28))*255);}
  signatureContext.putImageData(frame,0,0);
 }
 requestAnimationFrame(drawSignature);
}
requestAnimationFrame(drawSignature);
function youtubeId(url){try{const u=new URL(url);if(u.hostname==='youtu.be')return u.pathname.slice(1).split('/')[0];if(['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com','youtube-nocookie.com'].includes(u.hostname))return u.searchParams.get('v')||u.pathname.split('/').filter(Boolean)[1];}catch{}return null;}
function embedUrl(url){const id=youtubeId(url);if(id&&/^[a-zA-Z0-9_-]{11}$/.test(id))return 'https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0&playsinline=1';try{const u=new URL(url);if(u.hostname==='vimeo.com'||u.hostname==='www.vimeo.com'||u.hostname==='player.vimeo.com'){const parts=u.pathname.split('/').filter(Boolean);const vid=parts.find(p=>/^\d+$/.test(p));const hash=u.searchParams.get('h')||parts[parts.indexOf(vid)+1];if(vid)return 'https://player.vimeo.com/video/'+vid+'?autoplay=1'+(hash?'&h='+encodeURIComponent(hash):'');}}catch{}return null;}
function time(n){return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');}
const observer=new IntersectionObserver(entries=>{for(const e of entries){const v=e.target;if(e.isIntersecting&&!v.src){v.src=v.dataset.src;v.load();}if(!e.isIntersecting)v.pause();}},{rootMargin:'250px'});
function fitVideoFrame(frame,project){
 const ratio=project.width/project.height;
 const sourceRatio=project.sourceAspectRatio||ratio;
 if(sourceRatio>ratio){frame.style.position='absolute';frame.style.width=(sourceRatio/ratio*100)+'%';frame.style.height='100%';frame.style.maxWidth='none';frame.style.left='50%';frame.style.top='0';frame.style.right='auto';frame.style.transform='translateX(-50%)';}
}
let hoverTimer=null,hoverFrame=null,hoverCard=null;
function stopHoverPreview(){clearTimeout(hoverTimer);hoverTimer=null;hoverFrame?.remove();hoverFrame=null;hoverCard=null;}
function startHoverPreview(project,card){
 if(reducedMotion.matches||dialog.open)return;
 const id=youtubeId(project.url);if(!id||!/^[a-zA-Z0-9_-]{11}$/.test(id))return;
 stopHoverPreview();hoverCard=card;
 hoverTimer=setTimeout(()=>{
  if(hoverCard!==card||dialog.open)return;
  const frame=document.createElement('iframe');
  frame.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&mute=1&controls=0&loop=1&playlist='+id+'&playsinline=1&rel=0&disablekb=1';
  frame.title=project.title+' muted preview';frame.tabIndex=-1;frame.setAttribute('aria-hidden','true');
  frame.allow='autoplay; encrypted-media';frame.referrerPolicy='strict-origin-when-cross-origin';
  frame.style.cssText='position:absolute;inset:0;width:100%;height:100%;border:0;pointer-events:none;z-index:0;';
  fitVideoFrame(frame,project);hoverFrame=frame;card.append(frame);
 },350);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopHoverPreview();});
reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches)stopHoverPreview();});
function layoutGallery(){
 const gap=16;
 for(const card of gallery.children){
  const p=projects.find(p=>p.id===card.dataset.id);
  if(p)card.style.gridRowEnd='span '+Math.ceil(card.getBoundingClientRect().width*p.height/p.width+gap);
 }
}
new ResizeObserver(layoutGallery).observe(gallery);
function render(){gallery.replaceChildren();for(const p of projects){const card=document.createElement('button');card.type='button';card.className='card';card.dataset.category=p.category;card.dataset.format=p.width>p.height?'landscape':'portrait';card.style.aspectRatio=p.width+'/'+p.height;card.setAttribute('aria-label','Play '+p.title);card.dataset.id=p.id;
const fallback=document.createElement('span');fallback.className='media-fallback';fallback.textContent=p.title;card.append(fallback);
const yt=youtubeId(p.url);const poster=p.poster||(yt?'https://i.ytimg.com/vi/'+yt+'/hqdefault.jpg':'');
if(isLocal&&p.localSrc){const v=document.createElement('video');v.dataset.src=p.localSrc;v.muted=true;v.playsInline=true;v.preload='none';v.setAttribute('aria-hidden','true');v.tabIndex=-1;if(poster)v.poster=poster;v.addEventListener('loadedmetadata',()=>{v.currentTime=Math.min(v.duration*.25,Math.max(0,v.duration-.15));},{once:true});v.addEventListener('seeked',()=>card.classList.add('has-media'),{once:true});v.addEventListener('error',()=>{if(poster){const img=new Image();img.src=poster;img.alt='';card.prepend(img);card.classList.add('has-media');}});card.prepend(v);observer.observe(v);card.addEventListener('pointerenter',()=>{if(!reducedMotion.matches&&matchMedia('(hover:hover)').matches){v.loop=true;v.play().catch(()=>{});}});card.addEventListener('pointerleave',()=>v.pause());
}else if(poster){const img=new Image();img.src=poster;img.alt='';img.loading='lazy';img.addEventListener('load',()=>card.classList.add('has-media'));card.prepend(img);}

const info=document.createElement('span');info.className='card-info';const text=document.createElement('span');const title=document.createElement('span');title.className='card-title';title.textContent=p.title;const meta=document.createElement('span');meta.className='card-meta';meta.textContent=p.category;const play=document.createElement('span');play.className='play';play.setAttribute('aria-hidden','true');text.append(title,meta);info.append(text,play);card.append(info);if(yt){card.addEventListener('pointerenter',()=>{if(matchMedia('(hover:hover) and (pointer:fine)').matches)startHoverPreview(p,card);});card.addEventListener('pointerleave',()=>{if(hoverCard===card)stopHoverPreview();});card.addEventListener('focus',()=>startHoverPreview(p,card));card.addEventListener('blur',()=>{if(hoverCard===card)stopHoverPreview();});}card.addEventListener('click',()=>openPlayer(p,card));gallery.append(card);}layoutGallery();}
function openPlayer(p,card){stopHoverPreview();activeCard=card;dialog.style.setProperty('--video-ratio',p.width/p.height);dialog.style.setProperty('--video-width',(88*p.width/p.height)+'dvh');document.querySelectorAll('.card video').forEach(v=>v.pause());stage.replaceChildren();const url=embedUrl(p.url);if(url){const iframe=document.createElement('iframe');iframe.src=url;iframe.title=p.title;iframe.allow='autoplay; fullscreen; picture-in-picture; encrypted-media';iframe.allowFullscreen=true;iframe.referrerPolicy='strict-origin-when-cross-origin';fitVideoFrame(iframe,p);stage.append(iframe);}else if(isLocal&&p.localSrc){const v=document.createElement('video');v.src=p.localSrc;v.controls=true;v.autoplay=true;v.playsInline=true;v.setAttribute('aria-label',p.title);v.addEventListener('error',()=>showPlayerError('This preview video could not be loaded.'));stage.append(v);}else{showPlayerError(p.url?'This video link is not supported yet. Please use a YouTube or Vimeo link.':'This film will be available soon.');}dialog.showModal();document.body.classList.add('modal-open');}
function showPlayerError(message){const p=document.createElement('p');p.className='player-error';p.textContent=message;stage.replaceChildren(p);}
function closePlayer(){dialog.close();}
document.querySelector('.close').addEventListener('click',closePlayer);
dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closePlayer();}});
dialog.addEventListener('close',()=>{const v=stage.querySelector('video');if(v){v.pause();v.removeAttribute('src');v.load();}stage.replaceChildren();document.body.classList.remove('modal-open');activeCard?.focus();stopHoverPreview();});
fetch('videos.json?updated='+Date.now(),{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('Could not load projects');return r.json();}).then(data=>{projects=data;render();}).catch(()=>{const status=document.querySelector('#gallery-status');status.hidden=false;status.textContent='The gallery could not load. Please refresh the page.';});
