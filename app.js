window.CAST_DATA_READY.then(() => {
'use strict';
const $=id=>document.getElementById(id), $$=q=>[...document.querySelectorAll(q)];
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const validUrl=x=>/^https?:\/\/[^\s]+$/i.test(x||'')?x:'';
const api=window.CAST_DATA;
const tr=s=>window.CAST_LANGUAGE?.tr(s)||s;
let originalDoc=null;
const MOBILE_MOTION_KEY='cast-signal-mobile-motion';
function readMobileMotion(){try{const v=localStorage.getItem(MOBILE_MOTION_KEY);return v==='on'||v==='off'?v:null}catch{return null}}
const storedMobileMotion=matchMedia('(max-width:800px)').matches?readMobileMotion():null;
const state={people:[],doc:null,index:0,panel:null,tab:'profile',filter:'all',world:'',mode:'published',animations:storedMobileMotion?storedMobileMotion==='on':!matchMedia('(prefers-reduced-motion: reduce)').matches,timer:null,enterTimer:null,enterNonce:0,directoryView:'gallery',directorySort:'registered',directoryNewOnly:false,returnWorldId:'',returnWorldScroll:0};
const stage=$('hero'), cur=()=>state.people[state.index];
// Keep speculative transfers bounded. Never preload a full cast.
const artWarm=new Map(),artVisited=new Set();let artIdleTimer=0,artHoverTimer=0,artEpoch=0,idleBudget=2,hoverBudget=3;
function canWarm(idle=false){
 if(state.mode!=='published'||document.hidden||document.body.classList.contains('admin-open'))return false;
 const net=navigator.connection;
 if(net?.saveData||/^(slow-2g|2g|3g)$/.test(net?.effectiveType||''))return false;
 if(idle&&matchMedia('(max-width:800px)').matches&&net?.effectiveType!=='4g')return false;
 return true;
}
function warmArt(c,idle=false){
 const src=c?.artwork;if(!src||!canWarm(idle)||artVisited.has(src)||artWarm.has(src)||!(idle?idleBudget:hoverBudget))return;
 if(idle)idleBudget--;else hoverBudget--;
 const im=new Image();im.fetchPriority='low';im.decoding='async';artWarm.set(src,im);
 im.onerror=()=>artWarm.delete(src);im.src=src;
}
function scheduleNeighbor(c){
 clearTimeout(artIdleTimer);if(!canWarm(true)||!idleBudget||state.people.length<2)return;
 artIdleTimer=setTimeout(()=>{if(cur()?.id!==c.id||state.panel||!canWarm(true))return;warmArt(state.people[(state.index+1)%state.people.length],true)},1100);
}
const mobileFrame=()=>matchMedia('(max-width:800px)').matches;
let mobileIntroPlayed=false,mobileLastId=null,mobileMotionExplicit=storedMobileMotion!==null,mobileMotionQueue=new Map(),mobileArtRun=0;
const mobileMotionAllowed=()=>mobileFrame()&&state.animations&&(mobileMotionExplicit||!matchMedia('(prefers-reduced-motion:reduce)').matches);
function cancelMobileMotion(el){
 if(!el)return;const running=mobileMotionQueue.get(el);if(running){running.cancel();mobileMotionQueue.delete(el)}
 el.classList.remove('mb-motion-fallback-art','mb-motion-fallback-slab','mb-motion-fallback-type','mb-motion-fallback-detail','mb-motion-fallback-switch-slab','mb-motion-fallback-switch-type','mb-motion-fallback-boot-slab','mb-motion-fallback-boot-type','mb-motion-fallback-boot-detail');
}
function stopMobileScene(){for(const el of [...mobileMotionQueue.keys()])cancelMobileMotion(el);for(const el of stage.querySelectorAll('[class*="mb-motion-fallback-"]'))cancelMobileMotion(el)}
function stopMobileMotion(){resetMobileArt();stopMobileScene();resetMobilePanelMotion()}
function playMobileMotion(el,kind,frames,duration,delay=0,easing='cubic-bezier(.16,.82,.22,1)'){
 if(!el)return;cancelMobileMotion(el);if(!mobileMotionAllowed())return;
 const timing={duration,delay,easing,fill:'backwards'};
 if(typeof el.animate==='function'){try{const a=el.animate(frames,timing);mobileMotionQueue.set(el,a);a.onfinish=()=>{if(mobileMotionQueue.get(el)===a)mobileMotionQueue.delete(el)};return}catch{}}
 void el.offsetWidth;el.classList.add('mb-motion-fallback-'+kind);
}
// The decoded image is already in its own layer. Paint the start state before
// starting a CSS transition; no animation clock runs while the image is loading.
function resetMobileArt(){
 mobileArtRun++;
 const layer=$('mobileArtMotionLayer');if(layer)layer.classList.remove('mb-art-primed','mb-art-playing','mb-art-switch');
}
function primeMobileArt(kind='full'){
 resetMobileArt();
 if(kind==='none'||!mobileMotionAllowed())return;
 const layer=$('mobileArtMotionLayer');if(!layer)return;
 layer.classList.toggle('mb-art-switch',kind==='switch');
 layer.classList.add('mb-art-primed');
}
function mobileArtMotion(kind='full'){
 const layer=$('mobileArtMotionLayer');if(!layer)return;
 if(kind==='none'||!mobileMotionAllowed()){resetMobileArt();return}
 primeMobileArt(kind);
 const run=mobileArtRun;
 // Flush the initial style, then allow a rendered frame before switching.
 void getComputedStyle(layer).opacity;
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(run!==mobileArtRun||!mobileMotionAllowed())return;
  layer.classList.add('mb-art-playing');
  layer.classList.remove('mb-art-primed');
 }));
}
function mobileSceneMotion(kind='full',{fixedIntro=false,bootEntrance=false}={}){
 stopMobileScene();
 if(kind==='none'||!mobileMotionAllowed())return;
 if(kind==='switch'){
  playMobileMotion($('mobileSlabMotionLayer'),'switch-slab',[{transform:'translate3d(48px,0,0)',opacity:.65},{transform:'translate3d(0,0,0)',opacity:1}],350);
  for(const el of stage.querySelectorAll('.title-stack'))playMobileMotion(el,'switch-type',[{opacity:.25},{opacity:1}],180);
  return;
 }
 // Let the stationary character read first. Only the public boot uses this slower rhythm.
 const prefix=bootEntrance?'boot-':'',ease=bootEntrance?'cubic-bezier(.25,.55,.35,1)':undefined;
 playMobileMotion($('mobileSlabMotionLayer'),prefix+'slab',[{transform:'translate3d(95px,0,0)',opacity:.45},{transform:'translate3d(0,0,0)',opacity:1}],bootEntrance?850:620,0,ease);
 for(const el of stage.querySelectorAll('.title-stack,.intro-kicker'))playMobileMotion(el,prefix+'type',[{transform:'translate3d(-38px,0,0)',opacity:0},{transform:'translate3d(0,0,0)',opacity:1}],bootEntrance?800:510,bootEntrance?200:35,ease);
 for(const el of stage.querySelectorAll('.mobile-brand-layer,.mobile-quote,.mobile-profile,.mobile-intro')){if(fixedIntro&&el.id==='mobileIntroduction')continue;playMobileMotion(el,prefix+'detail',[{opacity:0},{opacity:1}],bootEntrance?650:430,bootEntrance?350:100,ease)}
}
let discoveryFrame=0;
function queueDiscovery(){
 if(!window.CAST_DISCOVERY||discoveryFrame)return;
 discoveryFrame=requestAnimationFrame(()=>{
  discoveryFrame=0;const d=window.CAST_DISCOVERY,c=cur();d.sync();
  if(!c||state.panel||state.mode!=='published'||document.hidden)return;
  const img=$('heroArt');
  if(!c.artwork||(img.getAttribute('src')===c.artwork&&img.complete&&img.naturalWidth&&img.style.visibility!=='hidden'))d.record(c.id);
 });
}
function setHeroImage(c,kind='none'){
 const img=$('heroArt'),src=c.artwork||'',previous=img.getAttribute('src')||'';
 img.fetchPriority='high';img.alt=c.name+'の立ち絵';
 if(src===previous){if(src&&img.complete&&img.naturalWidth){scheduleNeighbor(c)}return}
 clearTimeout(artIdleTimer);const epoch=++artEpoch;primeMobileArt(kind);
 if(!src){resetMobileArt();img.removeAttribute('src');img.style.visibility='hidden';return}
 img.style.visibility='hidden';artVisited.add(src);
 let revealed=false;
 const reveal=()=>{if(epoch!==artEpoch||revealed)return;revealed=true;
  if(img.naturalWidth){mobileArtMotion(kind);img.style.visibility='';scheduleNeighbor(cur()||c);queueDiscovery()}
  else{resetMobileArt();img.style.visibility=''}
 };
 // A load event is a second readiness path for browsers with delayed decode().
 img.addEventListener('load',reveal,{once:true});img.addEventListener('error',reveal,{once:true});
 img.src=src;
 // Decode the selected image before revealing it, preventing an old character
 // from remaining visible under the new name while the network request runs.
 if(typeof img.decode==='function')img.decode().then(reveal,()=>{if(img.complete)reveal()});
 else if(img.complete)reveal();
}
function intentArt(e){
 const b=e.target.closest?.('[data-v5-target],[data-mobile-person],[data-pick],[data-related-id],[data-world-character]');
 if(!b||!canWarm()||e.pointerType==='touch')return;
 const id=b.dataset.v5Target||b.dataset.mobilePerson||b.dataset.pick||b.dataset.relatedId||b.dataset.worldCharacter;
 const c=state.people.find(x=>x.id===id);if(!c||c.id===cur()?.id)return;
 clearTimeout(artHoverTimer);artHoverTimer=setTimeout(()=>{if(b.isConnected&&b.matches(':hover'))warmArt(c)},140);
}
document.addEventListener('pointerover',intentArt,{passive:true});
// Snapshot of the approved ORPHE desktop badge location (2026-11-22).
// The personal fileBadgePosition always takes precedence over this default.
const BADGE_DESKTOP_DEFAULT=Object.freeze({right:9.051756007393713,top:14.186685998241362});
const cropOf=(c,view='choose')=>{const legacy={x:50,y:30,zoom:c?.icon?1:2.05,...(c?.iconCrop||{y:Number.isFinite(Number(c?.iconPosition))?Number(c.iconPosition):30})};return view==='all'?{...legacy,...(c?.allCastCrop||{})}:view==='mobile'?{...legacy,...(c?.mobileIconCrop||{})}:legacy};
const cropStyle=(c,view='choose')=>{const p=cropOf(c,view);return `--crop-x:${Number(p.x)||0}%;--crop-y:${Number(p.y)||0}%;--crop-zoom:${Number(p.zoom)||1}`};
const galleryState={items:[],index:0,returnFocus:null,view:'mosaic',focus:0};
const website=()=>({...api.initial.site,...(state.doc?.site||{})});
const isNew=c=>{const p=Date.parse(c.firstPublishedAt||'');const days=Number(website().newDays);return Number.isFinite(p)&&Number.isFinite(days)&&days>0&&(Date.now()-p)>=0&&(Date.now()-p)<days*86400000};
const newBadge=c=>isNew(c)?'<b class="cast-new">NEW</b>':'';
// Unicode width + katakana/hiragana normalization. Kanji reading is sourced from the creator's explicit reading field.
const searchNormalize=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/\s+/g,' ').trim();
const worldHasZeta=w=>[w?.link,...(w?.stories||[]).map(s=>s.url)].some(u=>/^https?:\/\/(?:www\.)?zeta-ai\.io\//i.test(u||'')) || state.people.some(c=>c.playable&&c.worldIds?.includes(w?.id));
const isNewWorld=w=>{const p=Date.parse(w?.firstPublishedAt||'');const days=Number(website().newDays);return Number.isFinite(p)&&Number.isFinite(days)&&days>0&&Date.now()>=p&&Date.now()-p<days*86400000};
const worldBadges=w=>`<span class="world-badges">${worldHasZeta(w)?'<b class="zeta-badge">zeta</b>':''}${isNewWorld(w)?'<b class="cast-new">NEW</b>':''}</span>`;
if(!state.animations)document.body.classList.add('no-motion');
if(mobileMotionExplicit&&state.animations)document.body.classList.add('mb-motion-opt-in');
function hydrate(doc,mode){
 originalDoc=doc;
 window.CAST_NEWS?.setEntries(doc.site?.news,{draft:mode==='draft'});
 doc=window.CAST_LANGUAGE?.project(doc)||doc;
 state.doc=doc;
 state.people=doc.characters.filter(c=>mode==='draft'||c.published!==false).map((c,i)=>({
 ...c, no:String(i+1).padStart(3,'0'),role:c.type||'',world:(doc.worlds.find(w=>w.id===c.worldIds?.[0])?.title)||'UNASSIGNED',
 works:(c.works||[]).map(w=>typeof w==='string'?w:w.title),workRecords:(c.works||[]).map(w=>typeof w==='string'?{title:w,url:''}:w),tags:(c.tagIds||[]).map(id=>doc.tags.find(t=>t.id===id)?.label).filter(Boolean),
 link:c.works?.find(w=>validUrl(w.url)&&w.url.includes('zeta-ai.io'))?.url || c.links?.find(l=>validUrl(l.url)&&l.url.includes('zeta-ai.io'))?.url || '',
 artScale:['orphe','rov','unnamed'].includes(c.id)?c.id:'generic',deco:c.playable?'PLAYABLE SIGNAL':'ORIGINAL SIGNAL',
 colors:c.colors||{accent:'#e5fb4a',soft:'#e5fb4a',deep:'#131517',bright:'#e5fb4a'}
 }));
}
function setTheme(c){
 stage.className='hero theme-'+c.artScale;
 const colors={accent:'#e5fb4a',deep:'#191b1d',soft:'#e9dfea',bright:'#ffffff',...(c.colors||{})};
 // All four editable swatches drive distinct visible interface elements.
 for(const [k,v] of Object.entries(colors)){
   if(!/^#[0-9a-fA-F]{6}$/.test(v)) continue;
   stage.style.setProperty('--'+k,v);
   document.documentElement.style.setProperty('--'+k,v);
   $('dossier').style.setProperty('--'+k,v);
 }
 $('dossier').style.setProperty('--panel-accent',colors.accent);
 $('dossier').style.setProperty('--deep',colors.deep);
}
function setText(id,value){$(id).textContent=String(value??'')}
// Persistent visual scroll progress for the fixed-size INTRODUCTION window.
// Touch and keyboard scroll natively; wheel deltas are limited for easier reading.
function updateIntroScrollIndicator(){
 const text=$('heroBio'),track=$('introScrollRail');if(!text||!track)return;
 const overflow=text.scrollHeight-text.clientHeight;
 track.hidden=overflow<3||$('heroBioBlock').hidden;
 if(track.hidden)return;
 const height=track.clientHeight;
 const thumb=Math.max(14,Math.min(height,height*text.clientHeight/text.scrollHeight));
 const top=overflow?text.scrollTop/overflow*(height-thumb):0;
 const knob=track.firstElementChild;
 knob.style.height=thumb+'px';knob.style.transform='translateY('+top+'px)';
}
function updateMobileIntroProgress(){
 const reading=$('mobileIntroText'), track=$('mobileIntroTrack'), thumb=$('mobileIntroThumb');
 if(!reading||!track||!thumb)return;
 const diff=reading.scrollHeight-reading.clientHeight,trackHeight=track.clientHeight;
 track.hidden=diff<2;
 if(track.hidden)return;
 const th=Math.max(15,Math.min(trackHeight,reading.clientHeight/reading.scrollHeight*trackHeight));
 thumb.style.height=th+'px';thumb.style.transform='translateY('+reading.scrollTop/diff*(trackHeight-th)+'px)';
}
function renderMobileSelection(){
 const c=cur(),track=$('mobilePortraitTrack'), viewport=$('mobilePortraitViewport');
 if(!c||!track)return;
 track.innerHTML=state.people.map(p=>`<button type="button" class="mobile-portrait" role="tab" data-mobile-person="${esc(p.id)}" aria-selected="${p.id===c.id}" style="--portrait-accent:${esc(p.colors.accent)}" aria-label="${esc(p.name)}を選ぶ" title="${esc(p.name)}"><span><img src="${esc(icon(p))}" alt="" loading="lazy" decoding="async" style="${cropStyle(p,'mobile')}" class="cast-icon ${p.icon?'has-face':''}" data-crop-render></span></button>`).join('');
 setText('mobilePickerCount',String(state.index+1).padStart(2,'0')+' / '+String(state.people.length).padStart(2,'0'));
 requestAnimationFrame(positionMobileSelection);
}
function positionMobileSelection(){
 const track=$('mobilePortraitTrack'),viewport=$('mobilePortraitViewport'),chosen=track?.querySelector('[aria-selected="true"]');if(!chosen||!viewport?.clientWidth)return;
 const a=chosen.getBoundingClientRect(),v=viewport.getBoundingClientRect(),destination=viewport.scrollLeft+a.left-v.left+a.width/2-v.width/2;
 viewport.scrollTo({left:Math.max(0,destination),behavior:'instant'});
}
// Only the portraits actually visible on first SELECT join boot readiness.
// Keep offscreen portraits lazy, including future larger casts.
function prepareBootMobilePortraits(){
 if(!mobileFrame()||state.panel)return Promise.resolve();
 const track=$('mobilePortraitTrack'),viewport=$('mobilePortraitViewport');
 if(!track||!viewport?.clientWidth)return Promise.resolve();
 positionMobileSelection();
 const v=viewport.getBoundingClientRect();
 const images=[...track.querySelectorAll('.mobile-portrait')].filter(button=>{
  const rect=button.getBoundingClientRect();return rect.width>0&&rect.right>v.left&&rect.left<v.right;
 }).map(button=>button.querySelector('img')).filter(img=>img?.getAttribute('src'));
 return Promise.all(images.map(img=>new Promise(resolve=>{
  let settled=false;
  function done(){if(settled)return;settled=true;img.removeEventListener('load',loaded);img.removeEventListener('error',done);resolve()}
  function loaded(){if(typeof img.decode==='function')img.decode().then(done,done);else done()}
  img.addEventListener('load',loaded,{once:true});img.addEventListener('error',done,{once:true});
  img.loading='eager';
  if(img.complete){if(img.naturalWidth)loaded();else done()}
 })));
}
function showEmpty(){stage.style.display='none';$('pickerStrip').innerHTML='<p class="empty">公開中のキャラクターはまだいません。</p>'}
function fitMobileTitle(){
 if(!mobileFrame())return;
 for(const id of ['heroRoman','heroRoman2']){
  const el=$(id);el.style.removeProperty('--mobile-fit-size');
  if(el.hidden||!el.textContent.trim())continue;
  const available=Math.max(1,stage.clientWidth-27),width=el.scrollWidth,base=parseFloat(getComputedStyle(el).fontSize);
  if(width>available+1&&base>0)el.style.setProperty('--mobile-fit-size',Math.max(12,base*available/width-.5)+'px');
 }
}
window.addEventListener('resize',()=>requestAnimationFrame(fitMobileTitle),{passive:true});
document.fonts?.ready.then(fitMobileTitle);
function load({animate=true}={}){
 document.body.classList.remove('cs-boot-enter');
 if(!state.people.length){showEmpty();return} stage.style.display='';const c=cur();
 const isMobile=mobileFrame();
 const firstMobile=isMobile&&!mobileIntroPlayed&&!state.panel&&!/^#(?:index|worlds?|about)(?:\/|$)/.test(location.hash);
 const mobileKind=isMobile?(firstMobile||(!mobileIntroPlayed&&animate)?'full':animate&&mobileLastId!==c.id?'switch':'none'):'none';
 if(isMobile){if(mobileKind!=='none')mobileIntroPlayed=true;mobileLastId=c.id}
 setHeroImage(c,window.CAST_BOOT?.pending?'none':mobileKind);setTheme(c);
 setText('heroRoman',c.roman||c.name||'UNKNOWN');setText('heroRoman2',c.surname||'');$('heroRoman2').hidden=!String(c.surname||'').trim();$('heroCopy').classList.toggle('no-surname',!String(c.surname||'').trim());setText('heroJapanese',c.name||tr('名前未定'));
 setText('heroKicker',`CHARACTER FILE ${c.no} / ${String(state.people.length).padStart(3,'0')}`);setText('heroRole',c.roleJa||c.type||'ORIGINAL CHARACTER');
 const species=String(c.species||'').trim(),gender=String(c.gender||'').trim();$('heroCoreData').hidden=!(species||gender);$('heroSpeciesWrap').hidden=!species;$('heroGenderWrap').hidden=!gender;setText('heroSpecies',species);setText('heroGender',gender);
 setText('heroHook',c.hook||'');const voice=String(c.quote||'').trim(),bio=String(c.intro||'').trim();
 $('heroVoiceBlock').hidden=!voice;$('heroBioBlock').hidden=!bio;$('heroIntel').hidden=!(voice||bio);setText('heroVoice',voice);setText('heroBio',bio);cancelIntroWheelAnimation($('heroBio'));$('heroBio').scrollTop=0;requestAnimationFrame(updateIntroScrollIndicator);$('heroCopy').classList.toggle('has-voice',!!voice);$('heroCopy').classList.toggle('has-bio',!!bio);$('heroNew').hidden=!isNew(c);setText('heroNumber',String(state.index+1).padStart(2,'0'));setText('ghostName',c.roman||'SIGNAL');
 setText('mobileQuoteName',c.name||tr('名前未定'));setText('mobileQuoteText',voice);
 $('mobileQuote').classList.toggle('no-quote',!voice);
 setText('mobileIntroText',bio||tr('紹介文は準備中です。'));setText('mobileIntroNumber',c.no+' / CHARACTER FILE');
 cancelIntroWheelAnimation($('mobileIntroText'));$('mobileIntroText').scrollTop=0;requestAnimationFrame(updateMobileIntroProgress);
 setText('heroMeta',`${c.playable?'PLAYABLE / zeta':'SHOWCASE'} / ${c.world}  ●  ${c.no}`);setText('sideDash',c.deco+' / SYSTEM READY');
 const mobilePos={x:0,y:0,zoom:1,...(c.mobileArtPosition||{})};for(const [k,v] of Object.entries({x:(Number(mobilePos.x)||0)+'%',y:(Number(mobilePos.y)||0)+'%',zoom:Number(mobilePos.zoom)||1}))$('heroArt').style.setProperty('--mobile-art-'+k,v);setText('mobileFileStamp',c.no);setText('mobileCastTotal',String(state.people.length).padStart(2,'0'));fitMobileTitle();
 const pos={x:0,y:0,zoom:1,...(c.artPosition||{})};$('heroArt').style.setProperty('--art-x',`${Number(pos.x)||0}%`);$('heroArt').style.setProperty('--art-y',`${Number(pos.y)||0}%`);$('heroArt').style.setProperty('--art-zoom',Number(pos.zoom)||1);$('heroArt').alt=c.name+'の立ち絵';const badge={...BADGE_DESKTOP_DEFAULT,...(c.fileBadgePosition||{})},mobileBadge={right:8,top:66,...(c.fileBadgePositionMobile||{})};$('artStamp').style.setProperty('--badge-right',Number(badge.right)+'%');$('artStamp').style.setProperty('--badge-top',Number(badge.top)+'%');$('artStamp').style.setProperty('--badge-mobile-right',Number(mobileBadge.right)+'%');$('artStamp').style.setProperty('--badge-mobile-top',Number(mobileBadge.top)+'%');$('artStamp').innerHTML=`<span class="v7-stamp-original">FILE<br><b>${esc(c.no)}</b></span><span class="v7-stamp-detail" aria-hidden="true"><span class="v7-stamp-corner tl"></span><span class="v7-stamp-corner tr"></span><span class="v7-stamp-corner bl"></span><span class="v7-stamp-corner br"></span><svg class="v10-stamp-arc" viewBox="0 0 160 160" aria-hidden="true" focusable="false"><defs><path id="v10-stamp-arc-path" d="M 32 56 A 59 59 0 0 1 128 56"/></defs><text><textPath href="#v10-stamp-arc-path" startOffset="50%" text-anchor="middle">CAST SIGNAL</textPath></text></svg><span class="v7-stamp-inner"><small>FILE</small><strong>${esc(c.no)}</strong><i></i></span></span>`;
 renderPicker();renderMobileSelection();if(state.panel==='dossier')renderDossier();queueDiscovery();
 clearTimeout(state.enterTimer);const nonce=++state.enterNonce;stage.classList.remove('is-entering');
 if(isMobile){if(mobileKind!=='none'&&!window.CAST_BOOT?.pending)mobileSceneMotion(mobileKind)}else if(animate&&state.animations){stage.style.setProperty('--par-x','0px');stage.style.setProperty('--par-y','0px');void stage.offsetWidth;stage.classList.add('is-entering');state.enterTimer=setTimeout(()=>{if(state.enterNonce===nonce)stage.classList.remove('is-entering')},1220)}
}
function icon(c){return c.icon||c.artwork||''}
function label(c){return c.playable?'<b class="zeta-badge">zeta</b>':''}
function renderPicker(){
 const c=cur();$('pickerCount').textContent=`${String(state.people.length).padStart(2,'0')} SIGNALS DETECTED`;
 $('pickerStrip').innerHTML=state.people.map(p=>`<button type="button" class="person" role="tab" data-person="${esc(p.id)}" aria-selected="${p.id===c.id}" style="--character-accent:${esc(p.colors.accent)}" title="${esc(p.name)}を選ぶ">
 <span class="person-thumb"><img data-crop-render class="cast-icon ${p.icon?'has-face':''}" style="${cropStyle(p,'choose')}" src="${esc(icon(p))}" alt="" loading="lazy" decoding="async"></span>
 <span class="person-data"><span class="person-no">NO.${p.no} ${label(p)} ${newBadge(p)}</span><strong>${esc(p.name)}</strong><small>${esc(p.roman)}</small><span class="person-selected">${p.id===c.id?'◀ SELECTED':'SELECT ↗'}</span></span></button>`).join('');
 requestAnimationFrame(()=>{followSelected(true);updatePickerEdges()});
}
function followSelected(animate=true){
 const strip=$('pickerStrip'),selected=strip.querySelector('[aria-selected="true"]');
 if(!selected)return;
 const target=selected.offsetLeft+selected.offsetWidth/2-strip.clientWidth/2;
 const bounded=Math.max(0,Math.min(strip.scrollWidth-strip.clientWidth,target));
 strip.scrollTo({left:bounded,behavior:animate&&state.animations?'smooth':'instant'});
 // ScrollIntoView would also scroll the whole page; keep movement inside this rail only.
}
function updatePickerEdges(){
 // The selector loops from the last character to the first, and vice versa.
 // Keep both rail arrows visible even when the thumbnail strip is at either end.
 const canCycle=state.people.length>1;
 $('pickerEdgePrev').hidden=!canCycle;
 $('pickerEdgeNext').hidden=!canCycle;
}
function route(path){const h='#'+path;const context=path.startsWith('char/')&&worldById(state.returnWorldId)?{castWorldReturn:{id:state.returnWorldId,scroll:state.returnWorldScroll,characterId:cur()?.id}}:null;if(location.hash!==h)history.pushState(context,'',h);else history.replaceState(context,'',h);window.CAST_ANALYTICS?.page()}
function choose(id,{routing=true,detail=false,fromWorldId=''}={}){const i=state.people.findIndex(p=>p.id===id);if(i<0)return;
 if(routing)window.CAST_ANALYTICS?.emit('select',id);
 // A return-to-WORLD control belongs to journeys that actually began in a WORLD.
 state.returnWorldId=fromWorldId&&worldById(fromWorldId)?fromWorldId:'';if(!state.returnWorldId)state.returnWorldScroll=0;
 state.index=i;close(false);load();if(detail){state.tab='profile';open('dossier',false)}if(routing)route('char/'+id+(detail?'/profile':''));
}
function shift(n){if(state.people.length)choose(state.people[(state.index+n+state.people.length)%state.people.length].id)}
function relationPanel(c){
 // Connections are explicitly registered in the editor. Being in the same WORLD alone
 // does not imply a relationship (the WORLD link below covers other inhabitants).
 const visible=new Set(), relationships=(c.relationships||[]).map(rel=>({
   rel,char:state.people.find(p=>p.id===rel.targetId&&p.id!==c.id)
 })).filter(({char})=>char&&!visible.has(char.id)&&visible.add(char.id));
 const worlds=(c.worldIds||[]).map(id=>state.doc.worlds.find(w=>w.id===id)).filter(Boolean);
 if(!relationships.length&&!worlds.length)return '';
 const faces=relationships.map(({rel,char})=>{
   const relation=String(rel.type||tr('関連キャラ')).trim();
   const more=String(rel.detail||'').trim();
   const explanation=[relation,more].filter(Boolean).join(' / ');
   return `<button class="connection-avatar" type="button" data-related-id="${esc(char.id)}" data-connection-name="${esc(char.name)}" data-connection-type="${esc(relation)}" data-connection-detail="${esc(more)}" style="--avatar-accent:${esc(char.colors?.accent||'#d5dfd9')}" aria-label="${esc(char.name)} — ${esc(explanation)}。関係性を見る / プロフィールへ移動" aria-expanded="false">
     <span class="connection-avatar-frame"><img data-crop-render src="${esc(icon(char))}" style="${cropStyle(char,'all')}" alt="" loading="lazy"></span>
     <span class="connection-avatar-indicator" aria-hidden="true"><i class="connection-pc-arrow">↗</i><i class="connection-tap-plus">+</i></span>
   </button>`;
 }).join('');
 const worldLinks=worlds.map(w=>`<button type="button" class="connection-world-link" data-related-world="${esc(w.id)}"><span class="connection-world-label">WORLD</span><b class="connection-world-name">${esc(w.title)}</b><span aria-hidden="true">↗</span></button>`).join('');
 return `<section class="file-profile-section file-connections" aria-label="関連キャラと所属WORLD">
   <div class="file-section-label mono"><b>03</b><span>CONNECTIONS <small>関連キャラ</small></span></div>
   ${relationships.length?`<p class="connection-tap-hint">TAP TO VIEW CONNECTION / アイコンをタップして関係性を見る</p><div class="connection-avatars" role="group" aria-label="関連キャラのプロフィール">${faces}</div><div class="connection-detail-panel" id="connectionDetailPanel" hidden></div>`:''}
   ${worldLinks?`<div class="connection-worlds-compact">${worldLinks}</div>`:''}
 </section>`;
}
function renderDossier(){const c=cur();if(!c)return;
 setText('dossierNo','#'+c.no);$('dossierMobileArt').src=c.artwork||'';
 setText('dossierEyebrow',`PERSONNEL RECORD / ${c.playable?'PLAYABLE':'SHOWCASE'} / ${c.world}${isNew(c)?' / NEW':''}`);setText('dossierSuper',c.roman||c.name||'');setText('dossierName',c.name);setText('dossierLead',[c.roleJa||c.role,c.species].filter(Boolean).join('  /  '));setText('dossierFooter',`ARCHIVE / ${c.no} / ${c.deco}`);
 $$('.dossier-tabs [data-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===state.tab)));
 const box=$('dossierContent');box.style.animation='none';void box.offsetWidth;box.style.animation='';
 if(state.tab==='profile'){
 const basic=[['TYPE',c.roleJa||c.role],[tr('種族'),c.species],[tr('性別'),c.gender]].filter(f=>String(f[1]||'').trim());
 const secondary=[[tr('年齢'),c.age],[tr('身長'),c.height]].filter(f=>String(f[1]||'').trim());
 const extraFields=(c.fields||[]).filter(f=>f.label&&f.value),tags=(c.tags||[]);
 box.innerHTML=`<div class="file-profile-v59 file-profile-v592 file-profile-v593">
   <div class="file-profile-top mono"><span>PERSONAL FILE / ${esc(c.no)}</span><span>IDENTITY VERIFIED</span></div>
   <section class="file-profile-section file-identity">
     <div class="file-section-label mono"><b>01</b><span>PROFILE DATA <small>基本データ</small></span></div>
     <div class="file-data-layout">
       ${basic.filter(([k])=>k==='TYPE').map(([k,v])=>`<div class="file-data-role"><small>${esc(k)}</small><strong>${esc(v)}</strong></div>`).join('')}
       <div class="file-data-facts">
         ${[...basic.filter(([k])=>k!=='TYPE'),...secondary,...extraFields.map(f=>[f.label,f.value])].map(([k,v])=>`<div class="file-data-fact"><small>${esc(k)}</small><strong>${esc(v)}</strong></div>`).join('')||'<span class="file-empty">基本データは未登録です</span>'}
       </div>
     </div>
   </section>
   <section class="file-profile-section file-personality">
     <div class="file-section-label mono"><b>02</b><span>PERSONALITY <small>人物像</small></span></div>
     <p class="file-reading">${esc(c.personality||tr('設定準備中'))}</p>
   </section>
   ${relationPanel(c)}
   ${tags.length?`<section class="file-profile-section file-keywords"><div class="file-section-label mono"><b>04</b><span>KEYWORDS <small>タグ</small></span></div><div class="file-tags">${tags.map(t=>`<span># ${esc(t)}</span>`).join('')}</div></section>`:''}
 </div>`;
 } else if(state.tab==='story'||state.tab==='links'){
 const works=(c.workRecords||[]).filter(t=>String(t?.title||'').trim());
 const seen=new Set();
 const isZeta=u=>{try{const host=new URL(u).hostname.toLowerCase();return host==='zeta-ai.io'||host.endsWith('.zeta-ai.io')}catch{return false}};
 const key=u=>{const id=isZeta(u)?storyPlotId(u):'';if(id)return 'zeta:'+id;try{return new URL(u).href}catch{return u}};
 const ext=u=>`href="${esc(u)}" target="_blank" rel="noopener noreferrer"`;
 const fmt=n=>String(n).padStart(2,'0');
 const cards=works.map((t,i)=>{const u=validUrl(t.url);if(u)seen.add(key(u));const tag=u?'a':'div';return `<${tag} class="sf-story-card${u?'':' pending'}" ${u?ext(u):''}><span class="sf-file-no">${fmt(i+1)}</span><span class="sf-copy"><small>${u?(isZeta(u)?'ZETA / PLAYABLE STORY':'STORY / EXTERNAL'):'STORY / ARCHIVE'}</small><strong>${esc(t.title)}</strong></span><span class="sf-action">${u?(isZeta(u)?tr('zetaで遊ぶ'):tr('作品を見る')):tr('リンクなし')}<b>${u?'↗':'—'}</b></span></${tag}>`}).join('');
 const links=(c.links||[]).filter(l=>{const u=validUrl(l?.url);if(!u||seen.has(key(u)))return false;seen.add(key(u));return true});
 const worlds=(c.worldIds||[]).map(worldById).filter(Boolean);
 const head=(title,sub,meta='')=>`<div class="sf-section-head"><h2>${title} <i>${sub}.</i></h2>${meta?'<small>'+meta+'</small>':''}</div>`;
 box.innerHTML=`<div class="sf-story-view"><div class="tab-kicker">02 / APPEARANCE HISTORY &amp; ACCESS</div>${head('STORY','FILES',fmt(works.length)+' REGISTERED<br>APPEARING WORKS')}<div class="sf-story-list">${cards||'<p class="sf-empty">登録された作品はありません。</p>'}</div>${links.length?head('OTHER','LINKS')+'<div class="sf-external">'+links.map(l=>`<a ${ext(l.url)}><span>EXTERNAL</span><strong>${esc(l.label||l.url)}</strong><b>↗</b></a>`).join('')+'</div>':''}${worlds.length?head('WORLD','FILE')+'<div class="sf-external">'+worlds.map(w=>`<button type="button" data-related-world="${esc(w.id)}"><span>WORLD</span><strong>${esc(w.title)}</strong><b>↗</b></button>`).join('')+'</div>':''}<div class="sf-share-row"><button type="button" class="sf-share" id="copyLink">⧉ COPY CHARACTER URL</button></div></div>`;
 $('copyLink').onclick=async()=>{const base=new URL('https://mazimuri.github.io/'),url=window.CAST_LANGUAGE?.share(base.href)||base;url.hash='char/'+c.id+'/profile';try{await navigator.clipboard.writeText(url.href);toast(tr('URLをコピーしました'))}catch{window.prompt(tr('このURLをコピー'),url.href)}};
 } else if(state.tab==='gallery'){
 const art=[{image:c.artwork,caption:'MAIN VISUAL'},...(c.gallery||[])].filter(x=>x.image);
 galleryState.items=art;galleryState.focus=Math.max(0,Math.min(galleryState.focus,art.length-1));
 box.innerHTML=`<div class="tab-kicker">03 / VISUAL ARCHIVE</div><div class="gallery-heading"><div><strong>VISUAL <i>FILES.</i></strong><span class="mono">KEEP THE PROPORTIONS. EXPLORE THE DETAILS.</span></div><span class="gallery-total mono">${String(art.length).padStart(2,'0')} FILES / CLICK TO EXPAND ↗</span></div><div class="gallery-mode-row"><span class="mono">DISPLAY MODE /</span><button type="button" class="gallery-mode ${galleryState.view==='mosaic'?'active':''}" data-gallery-mode="mosaic" aria-pressed="${galleryState.view==='mosaic'}">▦ ALBUM</button><button type="button" class="gallery-mode ${galleryState.view==='select'?'active':''}" data-gallery-mode="select" aria-pressed="${galleryState.view==='select'}">◈ SELECT</button></div>
 ${galleryState.view==='mosaic'?`<div class="gallery-mosaic${art.length===1?' gallery-single':''}" aria-label="ギャラリー画像一覧">${art.map((a,i)=>`<button type="button" class="gallery-tile" data-gallery-open="${i}" aria-label="画像 ${i+1}: ${esc(a.caption||c.name)}を全体表示"><span class="gallery-picture"><img src="${esc(a.image)}" alt="${esc(a.caption||c.name)}" loading="lazy"><span class="gallery-zoom" aria-hidden="true">↗</span></span><span class="gallery-tile-label"><b>${String(i+1).padStart(2,'0')}</b><span>${esc(a.caption||'ARTWORK')}</span><em>VIEW FULL ↗</em></span></button>`).join('')}</div>`:`<div class="gallery-select-display"><button type="button" data-gallery-open="${Math.min(galleryState.focus,art.length-1)}" class="gallery-select-focus" aria-label="選択中の画像を拡大表示"><img src="${esc(art[Math.min(galleryState.focus,art.length-1)]?.image||'')}" alt="${esc(art[Math.min(galleryState.focus,art.length-1)]?.caption||'')}" loading="lazy"><span>VIEW FULL ↗</span></button><div class="gallery-select-rail" aria-label="ギャラリー画像を選択">${art.map((a,i)=>`<button type="button" data-gallery-select="${i}" aria-label="${i+1}枚目の画像を選択" aria-pressed="${i===galleryState.focus}"><span><img src="${esc(a.image)}" alt="" loading="lazy"></span><b>${String(i+1).padStart(2,'0')}</b></button>`).join('')}</div><span class="gallery-select-caption mono">${esc(art[Math.min(galleryState.focus,art.length-1)]?.caption||'ARTWORK')} / ${String(galleryState.focus+1).padStart(2,'0')}-${String(art.length).padStart(2,'0')}</span></div>`}${art.length?'':'<p class="tab-paragraph">画像はまだ登録されていません。</p>'}`;

 }
}
/* ALL CAST / responsive cartridge roster.
   Uses the EXISTING gallery cards and click actions, only reports scroll
   progress when the current layout actually overflows. */
function showSelectedAllCast(){
 if(state.directorySort==='newest'||state.directoryNewOnly)return;
 const list=$('directoryItems');
 const selected=list.querySelector('[data-pick][aria-current="true"]');
 if(!selected||!list.clientHeight)return;
 const card=selected.getBoundingClientRect(),area=list.getBoundingClientRect();
 const desired=list.scrollTop+card.top-area.top-(area.height-card.height)/2;
 list.scrollTop=Math.max(0,Math.min(list.scrollHeight-list.clientHeight,desired));
 updateAllCastRosterFooter();
}
function updateAllCastRosterFooter(){
 const list=$('directoryItems'),footer=$('allcastRosterFooter');
 if(!list||!footer)return;
 const active=state.directoryView==='gallery'&&window.innerWidth>800&&$('directory').classList.contains('open');
 const max=active?Math.max(0,list.scrollHeight-list.clientHeight):0;
 footer.hidden=!(active&&max>2);
 if(!footer.hidden){
   const percent=Math.round(Math.max(0,Math.min(1,list.scrollTop/max))*100);
   $('allcastScrollProgress').style.width=(20+percent*.8)+'%';
   $('allcastScrollReadout').textContent='SCROLL '+String(percent).padStart(2,'0')+'%';
 }
}
// A soundtrack badge is informational, not a second nested button.
function directorySoundBadge(c){
 const src=c.soundtrack?.src;
 const ready=typeof src==='string'&&(/^(https:\/\/[^\s]+|assets\/[A-Za-z0-9_./-]+\.(?:mp3|m4a|ogg|wav))$/i.test(src)||(state.mode==='draft'&&/^data:audio\/mpeg;base64,[A-Za-z0-9+/=]+$/.test(src)));
 return ready?'<span class="cast-ost-badge" title="キャラクターテーマ曲あり"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17V5l11-2v12M9 8l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2.3"/><ellipse cx="17" cy="16" rx="3" ry="2.3"/></svg><span class="cast-ost-sr">テーマ曲あり</span></span>':'';
}
function orderDirectory(items,sortMode,newOnly,isNew){
 const result=newOnly?items.filter(isNew):items.slice();
 if(sortMode!=='newest')return result;
 const timestamp=c=>{const p=Date.parse(c.firstPublishedAt||'');return Number.isFinite(p)?p:-Infinity};
 return result.sort((a,b)=>{const x=timestamp(a),y=timestamp(b);return x===y?0:x>y?-1:1});
}
function renderDirectory({resetScroll=false}={}){
 const query=searchNormalize($('search').value),terms=query.split(' ').filter(Boolean);
 let items=state.people.filter(c=>(state.filter==='all'||(state.filter==='playable'?c.playable:!c.playable))&&(!state.world||c.worldIds?.includes(state.world)));
 if(terms.length)items=items.filter(c=>{const hay=searchNormalize([c.name,c.reading,c.aliases,c.roman,c.surname,c.world,c.roleJa,c.type,c._castSearch,...(c.works||[]),...(c.tags||[])].join(' '));return terms.every(term=>hay.includes(term))});
 items=orderDirectory(items,state.directorySort,state.directoryNewOnly,isNew);
 $('directoryNewOnly')?.setAttribute('aria-pressed',String(state.directoryNewOnly));
 if($('directorySort'))$('directorySort').value=state.directorySort;
 const summary=$('directoryFilterSummary');if(summary)summary.textContent=[state.directoryNewOnly?'NEW ONLY':'',state.filter==='playable'?'zeta':state.filter==='showcase'?tr('紹介のみ'):'',query?'SEARCH':''].filter(Boolean).join(' / ');
 setText('directoryCount',`${String(items.length).padStart(2,'0')} FILES MATCH`);
 setText('allcastDeckTotal',`${String(items.length).padStart(2,'0')} / CHARACTER FILES`);
 const el=$('directoryItems');el.classList.toggle('directory-gallery',state.directoryView==='gallery');el.classList.toggle('directory-detail',state.directoryView==='detail');
 $('allcastRosterShell').classList.toggle('is-gallery',state.directoryView==='gallery');
 if(state.directoryView==='gallery')el.innerHTML=items.map((c,i)=>`<button type="button" data-pick="${esc(c.id)}" class="cast-gallery-card ${c.id===cur()?.id?'is-current-cast':''}" aria-current="${c.id===cur()?.id}" style="--item-color:${esc(c.colors.accent)}" aria-label="${esc(c.name)}のプロフィールを開く${c.id===cur()?.id?'（現在選択中）':''}${directorySoundBadge(c)?'（テーマ曲あり）':''}"><span class="cast-gallery-visual"><img data-crop-render src="${esc(icon(c))}" alt="" style="${cropStyle(c,'all')}" loading="${i<12?'eager':'lazy'}"><span class="cast-gallery-number mono">FILE / ${esc(c.no)}</span>${directorySoundBadge(c)}${c.id===cur()?.id?'<span class="cast-gallery-current mono">◈ SELECTED</span>':''}</span><span class="cast-gallery-caption"><span class="cast-gallery-nameplate"><span class="cast-gallery-name">${esc(c.name)}</span><small class="cast-gallery-role">${esc(c.roleJa||c.role||'CHARACTER')}</small></span><span class="cast-gallery-badges">${label(c)} ${newBadge(c)}</span><span class="cast-gallery-world mono">${esc(c.world)}</span><span class="cast-gallery-arrow" aria-hidden="true">↗</span></span></button>`).join('')||'<p class="empty">該当するキャラが見つかりません。</p>';
 else el.innerHTML=items.map(c=>`<button type="button" data-pick="${esc(c.id)}" class="directory-item ${c.id===cur()?.id?'is-current-cast':''}" aria-current="${c.id===cur()?.id}" style="--item-color:${esc(c.colors.accent)}"><span class="d-thumb"><img data-crop-render class="index-face ${c.icon?'has-face':''}" style="${cropStyle(c,'all')}" src="${esc(icon(c))}" alt=""><span class="d-no">${c.no}</span>${directorySoundBadge(c)}${c.id===cur()?.id?'<span class="d-current">◈ SELECTED</span>':''}</span><span class="d-main"><span class="d-top"><small class="mono">CHARACTER / ${c.no}</small><span class="d-badges">${label(c)} ${newBadge(c)}</span></span><strong>${esc(c.name)}</strong><span class="d-roman">${esc(c.roman||c.name)}${c.surname?' / '+esc(c.surname):''}</span><span class="d-role">${esc(c.roleJa||c.role||'CHARACTER')}</span><span class="d-group">WORLD <i>/</i> ${esc(c.world)}</span></span><span class="d-arrow">↗</span></button>`).join('')||'<p class="empty">該当するキャラが見つかりません。</p>';
 $$('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===state.filter)));
 $$('[data-directory-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.directoryView===state.directoryView)));
 if(resetScroll)el.scrollTop=0;
 requestAnimationFrame(updateAllCastRosterFooter);
}
/* Image adjustments are non-destructive; old WORLD files default to their original framing. */
function worldImageStyle(w,view){
 const raw=w?.worldImageCrop?.[view]||{};
 const range=(v,f,min,max)=>{const n=Number(v);return Number.isFinite(n)?Math.min(max,Math.max(min,n)):f};
 const x=range(raw.x,0,-100,100),y=range(raw.y,0,-100,100),zoom=range(raw.zoom,1,.65,2.5);
 return `--wi-x:${x}%;--wi-y:${y}%;--wi-z:${zoom}`;
}
function renderWorlds(){
 const worlds=state.doc.worlds||[];
 $('worldCards').innerHTML=worlds.map((w,i)=>{
   const group=state.people.filter(c=>c.worldIds?.includes(w.id));
   const num=String(i+1).padStart(2,'0');
   const count=Array.isArray(w.stories)?w.stories.filter(s=>s.title?.trim()).length:0;
   const cardCopy=String(w.cardTeaser||'').trim()||w.summary||w.subtitle||tr('世界観の紹介は準備中です。');
   const motif=w.image?'art':(/零号|研究|施設|RESEARCH|LAB|DARK FANTASY/i.test(String(w.title||'')+' '+String(w.category||''))?'research':'unassigned');
   const art=w.image?`<img class="ws5-backdrop" src="${esc(w.image)}" alt="" loading="${i<3?'eager':'lazy'}"><img class="ws5-art" src="${esc(w.image)}" alt="" loading="${i<3?'eager':'lazy'}" style="${esc(worldImageStyle(w,'select'))}">`:'';
   const placeholder=motif==='research'?'<span class="ws5-motif" aria-hidden="true">R0</span><span class="ws5-warning" aria-hidden="true"></span>':motif==='unassigned'?'<span class="ws5-motif" aria-hidden="true"><b>+</b><small>UNASSIGNED</small></span>':'';
   return `<button type="button" class="world-card ws5-card ${w.image?'has-cover':'no-cover'}" data-world="${esc(w.id)}" aria-label="${esc(w.title||'WORLD')}の詳細を見る">
     <span class="ws5-visual" data-motif="${motif}" aria-hidden="true">${art}<span class="ws5-file-mark"><b>◆</b> FILE / ${num} &nbsp; ${esc(w.category||'WORLD ARCHIVE')}</span><span class="ws5-huge">${num}</span>${placeholder}</span>
     <span class="ws5-info"><span class="ws5-meta"><span>WORLD ID / ${num}</span><b>${count?'STORIES '+String(count).padStart(2,'0'):'WORLD FILE'}</b></span><strong class="ws5-name">${esc(w.title||'UNNAMED WORLD')}</strong><span class="ws5-summary">${esc(cardCopy)}</span><span class="ws5-action">OPEN WORLD FILE <span class="ws5-arrow" aria-hidden="true">↗</span></span></span>
   </button>`;
 }).join('');
}

function worldById(id){return state.doc?.worlds.find(w=>w.id===id)}
/* Study 14: Story cast is derived from the published character work records.
   Never infer participation just because two characters share a world. */
function storyPlotId(url){
 const m=String(url||'').match(/\/plots\/([a-z0-9-]+)/i);return m?m[1].toLowerCase():'';
}
function storyTitleKey(title){
 return String(title||'').trim().replace(/[\s\u3000。、．.!！?？♡♥]+$/g,'').replace(/[\s\u3000]+/g,'').toLocaleLowerCase();
}
function storyParticipants(t, group){
 const storyId=storyPlotId(t.url),key=storyTitleKey(t._castSourceTitle??t.title);
 return group.filter(c=>(c.workRecords||[]).some(work=>{
   const workId=storyPlotId(work.url);
   if(storyId&&workId)return storyId===workId;
   return (!storyId||!workId)&&Boolean(key)&&storyTitleKey(work._castSourceTitle??work.title)===key;
 }));
}
function storyCastMarkup(t,group){
 const participants=storyParticipants(t,group);
 if(!participants.length)return '<span class="world-story-cast-unlinked mono">CAST / 登場キャラ未登録</span>';
 return `<span class="world-story-cast-caption mono">登場キャラ <b>/ ${String(participants.length).padStart(2,'0')}</b><small>APPEARING CAST</small></span><span class="world-story-cast-faces">${participants.map(c=>`<button class="world-story-avatar" type="button" data-world-character="${esc(c.id)}" aria-label="${esc(c.name)}のSELECT画面へ移動" title="${esc(c.name)}" style="--avatar-accent:${esc(c.colors?.accent||'#eaff58')}"><span class="world-story-avatar-portrait"><img src="${esc(icon(c))}" style="${cropStyle(c,'all')}" alt="" loading="lazy" data-crop-render></span><span class="world-story-avatar-name">${esc(c.name)}</span></button>`).join('')}</span>`;
}
function renderWorldDetail(){
 const w=worldById(state.world);
 if(!w){$('worldDetailContent').innerHTML='<p class="empty">WORLDが見つかりません</p>';return}
 const idx=state.doc.worlds.indexOf(w)+1;
 const group=state.people.filter(c=>c.worldIds?.includes(w.id));
 const rawStories=Array.isArray(w.stories)?w.stories:[];
 const stories=rawStories.filter(t=>t.title?.trim());
 const art=(Array.isArray(w.gallery)?w.gallery:[]).filter(g=>typeof g?.image==='string'&&g.image.trim());
 const mainLink=validUrl(w.link);
 const mainAlready=stories.some(t=>Boolean(mainLink)&&((storyPlotId(mainLink)&&storyPlotId(t.url)===storyPlotId(mainLink))||validUrl(t.url)===mainLink));
 const linkBlock=mainLink&&!mainAlready?`<a class="world-primary-link" href="${esc(mainLink)}" target="_blank" rel="noopener noreferrer"><span>↗ MAIN / WORLD LINK</span><b>登録した作品URLへ進む</b></a>`:'';
 const heroImage=w.image?`<img src="${esc(w.image)}" alt="" class="world-detail-art" style="${esc(worldImageStyle(w,'detail'))}">`:'';
 const safeAccent=/^#[0-9a-f]{6}$/i.test(w.accent)?w.accent:'#eafa42';
 const realMain=stories.some(t=>/\bMAIN\b/i.test(t._castSourceLabel??t.label??''));
 const storyCards=stories.map((t,i)=>{
   const href=validUrl(t.url);
   const external=href?`href="${esc(href)}" target="_blank" rel="noopener noreferrer"`:'';
   const isMain=/\bMAIN\b/i.test(t._castSourceLabel??t.label??'')||(!realMain&&i===0);
   const action=href?(/zeta-ai\.io/i.test(href)?tr('zetaで遊ぶ'):tr('作品を見る')):tr('準備中');
   const name=`<span class="world-story-num mono">${String(i+1).padStart(2,'0')}</span><span class="world-story-info"><small class="mono">${esc(t.label||'STORY')}</small><b>${esc(t.title)}</b>${t.description?`<p>${esc(t.description)}</p>`:''}</span>`;
   if(isMain){
     return `<article class="world-story-entry wd4-main-story"><${href?'a':'div'} class="world-story-item ${href?'clickable':'pending'}" ${external}>${name}<span class="world-story-arrow"><span class="world-story-arrow-label">${action}</span><span aria-hidden="true">${href?'↗':'—'}</span></span></${href?'a':'div'}><div class="world-story-cast">${storyCastMarkup(t,group)}</div></article>`;
   }
   return `<article class="world-story-entry wd4-side-story"><div class="world-story-item">${name}</div><div class="world-story-cast">${storyCastMarkup(t,group)}</div><div class="wd4-side-footer"><${href?'a':'span'} class="wd4-side-play ${href?'clickable':'pending'}" ${external}>${action}<span aria-hidden="true">${href?'↗':'—'}</span></${href?'a':'span'}></div></article>`;
 }).join('');
 $('worldDetailContent').innerHTML=`<div class="wd4-center">
   <section class="wd4-dossier">
    <div class="world-detail-hero wd4-hero" style="--wd-accent:${esc(safeAccent)}">
     <div class="world-detail-backdrop">${heroImage}</div>
     <div class="world-detail-hero-content">
      <div class="world-detail-kicker mono">WORLD DOSSIER / ${String(idx).padStart(2,'0')} &nbsp; · &nbsp; ${esc(w.category||'ARCHIVE')}</div>
      <h2>${esc(w.title||'UNNAMED WORLD')}</h2>
      <span class="world-detail-subtitle">${esc(w.subtitle||w.category||'ORIGINAL WORLD')}</span>
     </div>
    </div>
    <div class="wd4-brief">
      <div class="wd4-brief-kicker mono">WORLD INTELLIGENCE / 世界観の説明</div>
      <div class="wd4-description" data-short="${String((w.summary||'').length<110)}">${esc(w.summary||tr('世界観の詳細は準備中です。'))}</div>
      <div class="wd4-stats mono">${stories.length?`<span><b>${String(stories.length).padStart(2,'0')}</b> STORY FILES</span>`:''}<span><b>${String(group.length).padStart(2,'0')}</b> CONNECTED CAST</span></div>
    </div>
   </section>
   ${stories.length?'<button type="button" class="wd4-story-jump" data-world-story-jump>VIEW STORY FILES ▼</button>':''}
   <div class="world-detail-main wd4-main">
    ${stories.length?`<div id="wd4Stories" class="world-detail-section-title">
      <div><span class="mono">01 / PLAYABLE STORIES</span><h3>STORY <i>FILES.</i></h3></div>
      <p>${String(stories.length).padStart(2,'0')} AVAILABLE FILES<br>PLAY A STORY / EXPLORE THE CAST</p>
    </div>
    <div class="world-story-list">${storyCards}</div>`:''}
    ${linkBlock}
    <div class="world-detail-section-title cast-section">
      <div><span class="mono">${stories.length?'02':'01'} / CHARACTER NETWORK</span><h3>CONNECTED <i>CAST.</i></h3></div>
      <p>${String(group.length).padStart(2,'0')} REGISTERED CAST<br>DISCOVER CHARACTER PROFILES</p>
    </div>
    <div class="world-cast-grid">${group.length?group.map(c=>`<button type="button" class="world-cast-card" data-world-character="${esc(c.id)}" style="--cast-accent:${esc(c.colors.accent)}"><span class="world-cast-visual"><img data-crop-render src="${esc(icon(c))}" alt="" style="${cropStyle(c,'all')}"></span><span class="world-cast-info"><small class="mono">FILE #${esc(c.no)} ${c.playable?' / zeta':''}</small><strong>${esc(c.name)}</strong><em>SELECT CHARACTER ↗</em></span></button>`).join(''):'<p class="world-detail-empty">キャラクターはまだ登録されていません。</p>'}</div>
    ${worldGalleryMarkup(art,stories.length?3:2)}
    <div class="world-detail-foot mono">© CAST / SIGNAL — WORLD DATA / CONNECTED STORY NETWORK</div>
   </div>
  </div>`;
 mountWorldGallery(art);
}

let worldGalleryCleanup=()=>{},worldGalleryReturn=null;
function worldGalleryMarkup(art,n){
 if(!art.length)return '';
 const multi=art.length>1,ids=art.map((_,i)=>i),seq=multi?[...ids,...ids,...ids]:[0],fmt=i=>String(i).padStart(2,'0');
 const rail=next=>`<button type="button" class="wg-arrow ${next?'next':'prev'}" aria-label="${next?'次':'前'}の画像"><span class="rail-id">${next?'R / 02':'L / 01'}</span><span class="rail-blade"><svg viewBox="0 0 24 32" aria-hidden="true">${next?'<path d="M7 4l12 12L7 28"/><path d="M2 9l7 7-7 7" opacity=".45"/>':'<path d="M17 4L5 16l12 12"/><path d="M22 9l-7 7 7 7" opacity=".45"/>'}</svg></span><span class="rail-label">${next?'NEXT':'PREV'}</span><span class="rail-key">${next?'▸▸':'◂◂'}</span></button>`;
 return `<section class="wd4-world-gallery"><div class="world-detail-section-title"><div><span class="mono">${fmt(n)} / WORLD VISUAL ARCHIVE</span><h3>WORLD <i>GALLERY.</i></h3></div><p>${fmt(art.length)} VISUAL FILES<br>ARTWORK / SCENES / MEMORIES</p></div><div class="wg-carousel ${multi?'':'single'}" tabindex="0" role="region" aria-label="WORLD GALLERY 画像を切り替え">${rail(false)}<div class="wg-window"><div class="wg-track no-transition">${seq.map((i,j)=>`<button type="button" class="wg-slide ${j===(multi?art.length:0)?'is-active':''}" data-photo="${i}" data-slot="${j}" aria-label="画像 ${i+1} ${esc(art[i].caption||'')}" ${multi&&(j<art.length||j>=2*art.length)?'data-clone aria-hidden="true" tabindex="-1"':''}><span class="wg-visual"><img src="${esc(art[i].image)}" alt="${esc(art[i].caption||'画像 '+(i+1))}" draggable="false" decoding="async"></span><span class="wg-foot"><small><span class="num">FILE / ${fmt(i+1)}</span>${esc(art[i].caption||'')}</small><b>↗</b></span></button>`).join('')}</div></div>${rail(true)}<div class="wg-meta"><span class="wg-counter" aria-live="polite">01 / ${fmt(art.length)}</span><div class="wg-dots">${art.map((_,i)=>`<button type="button" class="wg-dot" data-index="${i}" aria-label="画像${i+1}へ" aria-current="${i===0}"></button>`).join('')}</div><span class="wg-key-hint">← → KEY / CLICK TO EXPAND</span><span class="wg-mobile-hint">SWIPE / TAP TO EXPAND</span></div></div></section>`;
}
function mountWorldGallery(art){
 worldGalleryCleanup();worldGalleryCleanup=()=>{};
 const carousel=$('worldDetailContent').querySelector('.wg-carousel');if(!carousel||!art.length)return;
 const track=carousel.querySelector('.wg-track'),win=carousel.querySelector('.wg-window'),slides=[...track.children],count=art.length,fmt=n=>String(n).padStart(2,'0'),wrap=i=>((i%count)+count)%count;
 let baseSlot=count>1?count:0,current=0,slot=baseSlot,busy=false,timer=0,frame=0,swipe=null,ignoreClick=0,lastWidth=-1,disposed=false;
 const ratios=new Map();
 const allowed=()=>!document.body.classList.contains('no-motion')&&(!matchMedia('(prefers-reduced-motion:reduce)').matches||(matchMedia('(max-width:800px)').matches&&document.body.classList.contains('mb-motion-opt-in')));
 // All repeated cards must have identical dimensions before the track is recentered.
 function sizeFrames(){
  if(!win.clientWidth)return;
  const mobile=matchMedia('(max-width:800px)').matches,base=win.clientWidth,maxW=Math.max(1,base*(count===1?(mobile?1:.78):mobile?.85:.37)-2),maxH=mobile?Math.min(360,base*1.03):Math.min(480,Math.max(215,maxW*.86));
  let tallest=0,widest=0;
  for(const slide of slides){const im=slide.querySelector('img');if(im.naturalWidth&&im.naturalHeight)ratios.set(+slide.dataset.photo,im.naturalWidth/im.naturalHeight)}
  const sizes=art.map((_,i)=>{const ratio=ratios.get(i)||1.6,w=Math.min(maxW,maxH*ratio),h=w/ratio;tallest=Math.max(tallest,h+(mobile?32:38));widest=Math.max(widest,w+2);return {w:w+2,h}});
  function apply(slide){const d=sizes[+slide.dataset.photo];slide.style.setProperty('--image-width',d.w+'px');slide.style.setProperty('--image-height',d.h+'px')}
  slides.forEach(apply);
  if(count>1){
   const cycle=slides[baseSlot+count].offsetLeft-slides[baseSlot].offsetLeft;
   const gap=parseFloat(getComputedStyle(track).columnGap)||0;
   // The outer repeat also has to cover the viewport while the selected
   // card is one step outside the central cycle. Add full cycles only if needed.
   const needed=Math.max(1,Math.ceil((base/2+widest+gap)/Math.max(1,cycle)));
   const have=baseSlot/count;
   if(cycle>0&&needed>have){
    const extra=needed-have,originals=slides.slice(baseSlot,baseSlot+count),left=[],right=[];
    function cloneCard(original){const node=original.cloneNode(true);node.classList.remove('is-active');node.setAttribute('data-clone','');node.setAttribute('aria-hidden','true');node.tabIndex=-1;apply(node);return node}
    for(let i=0;i<extra;i++){for(const original of originals){left.push(cloneCard(original));right.push(cloneCard(original))}}
    track.prepend(...left);track.append(...right);slides.splice(0,0,...left);slides.push(...right);baseSlot+=left.length;slot+=left.length;
    slides.forEach((node,i)=>node.dataset.slot=String(i));
   }
  }
  track.style.setProperty('--stage-height',tallest+'px');carousel.style.setProperty('--rail-height',win.offsetHeight+'px');
 }
 function position(animate=true){
  track.classList.toggle('no-transition',!animate||!allowed());const card=slides[slot],x=(win.clientWidth-card.offsetWidth)/2-card.offsetLeft;track.style.transform='translate3d('+x+'px,0,0)';
  slides.forEach((s,i)=>{s.classList.toggle('is-active',i===slot);s.tabIndex=i===slot&&!s.hasAttribute('data-clone')?0:-1});
  carousel.querySelector('.wg-counter').textContent=fmt(current+1)+' / '+fmt(count);carousel.querySelectorAll('.wg-dot').forEach((b,i)=>b.setAttribute('aria-current',String(i===current)));
 }
 function settle(){if(!busy)return;clearTimeout(timer);busy=false;if(slot<baseSlot||slot>=baseSlot+count){slot=baseSlot+current;position(false);void track.offsetWidth;track.classList.remove('no-transition')}}
 function move(step){if(count<2||disposed)return;if(busy)settle();current=wrap(current+step);slot+=step;busy=true;position(true);timer=setTimeout(settle,420);if(!allowed())settle()}
 function jump(i,targetSlot){if(count<2)return;if(busy)settle();if(i===current)return;current=i;slot=Number.isInteger(targetSlot)?targetSlot:baseSlot+i;busy=true;position(true);timer=setTimeout(settle,420);if(!allowed())settle()}
 function relayout(){if(disposed||!carousel.isConnected||!win.clientWidth)return;if(busy)settle();sizeFrames();position(false);lastWidth=win.clientWidth}
 relayout();frame=requestAnimationFrame(relayout);
 track.addEventListener('load',e=>{const im=e.target,slide=im.closest?.('.wg-slide');if(!slide||!im.naturalWidth||!im.naturalHeight)return;const i=+slide.dataset.photo,ratio=im.naturalWidth/im.naturalHeight;if(ratios.get(i)!==ratio)relayout()},true);
 track.addEventListener('click',e=>{const card=e.target.closest('.wg-slide');if(!card||performance.now()<ignoreClick)return;const i=+card.dataset.slot,photo=+card.dataset.photo;if(i===slot){if(busy)settle();galleryState.items=art;worldGalleryReturn=index=>{current=index;slot=baseSlot+index;position(false);return slides[slot]};lightboxOpen(current,slides[slot])}else if(Math.abs(i-slot)===1)move(i>slot?1:-1);else jump(photo,i)});
 carousel.querySelector('.wg-arrow.prev').onclick=()=>move(-1);carousel.querySelector('.wg-arrow.next').onclick=()=>move(1);carousel.querySelectorAll('.wg-dot').forEach(b=>b.onclick=()=>jump(+b.dataset.index));
 track.addEventListener('transitionend',e=>{if(e.target===track&&e.propertyName==='transform')settle()});
 win.addEventListener('touchstart',e=>{const t=e.touches[0];swipe={x:t.clientX,y:t.clientY}},{passive:true});
 win.addEventListener('touchend',e=>{if(!swipe)return;const t=e.changedTouches[0],dx=t.clientX-swipe.x,dy=t.clientY-swipe.y;swipe=null;if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy)*1.25){ignoreClick=performance.now()+350;move(dx<0?1:-1)}},{passive:true});
 win.addEventListener('touchcancel',()=>swipe=null,{passive:true});
 const key=e=>{if(state.panel!=='worldDetailPanel'||document.body.classList.contains('admin-open')||!$('galleryLightbox').hidden||count<2||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key)||e.target.closest?.('input,textarea,select,[contenteditable=true]'))return;const b=carousel.getBoundingClientRect(),p=$('worldDetailContent').getBoundingClientRect();if(!carousel.contains(document.activeElement)&&(b.bottom<p.top+24||b.top>p.bottom-24))return;e.preventDefault();e.stopImmediatePropagation();move(e.key==='ArrowRight'?1:-1)};
 document.addEventListener('keydown',key,true);
 const ro=new ResizeObserver(()=>{if(win.clientWidth&&win.clientWidth!==lastWidth)relayout()});ro.observe(win);
 worldGalleryCleanup=()=>{worldGalleryReturn=null;disposed=true;clearTimeout(timer);cancelAnimationFrame(frame);ro.disconnect();document.removeEventListener('keydown',key,true)};
}

const communityTag=()=>String(website().faTag||'').trim()||'#まじむり受信中';
function renderAbout(){
 const t=website();
 for(const [id,val] of [['aboutTitle',t.title],['aboutIntro',t.intro],['aboutImages',t.imagePolicy],['aboutScreens',t.screenshotPolicy]])setText(id,val||'');
 // Legacy FA-only tag guidance is superseded by the shared community channel above.
 const legacyFaHint='投稿するときは専用FAタグ（設定している場合）を使ってもらえると嬉しいです。';
 setText('aboutFans',String(t.fanPolicy||'').replace(legacyFaHint,'').trim());
 window.CAST_ABOUT_STUDY?.setSite(t);
 const tag=communityTag();
 setText('aboutSignalTag',tag);
 $('aboutSignalSearch').href='https://x.com/search?q='+encodeURIComponent(tag)+'&f=live';
 const links=[{label:'X / TWITTER',url:t.xUrl,icon:'X'},{label:'ZETA / CREATOR',url:t.zetaUrl,icon:'zeta'}].filter(l=>validUrl(l.url));
 $('aboutLinks').innerHTML=links.length?links.map(l=>`<a href="${esc(l.url)}" rel="noopener noreferrer" target="_blank"><b>${esc(l.icon)}</b><span>${esc(l.label)}</span><em>↗</em></a>`).join(''):'<span class="about-link-pending">CREATOR LINKS / 準備中</span>';
 $('footerSocial').innerHTML=links.map(l=>`<a href="${esc(l.url)}" rel="noopener noreferrer" target="_blank" aria-label="${esc(l.label)}を開く">${esc(l.icon)} ↗</a>`).join('');
 $('mobileSocialLinks').innerHTML=links.length?links.map(l=>`<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(l.label)}を開く"><b>${esc(l.icon)}</b></a>`).join(''):'<small>LINKS / 準備中</small>';
}
function setNav(){syncSelectWorldReturn();queueDiscovery();$$('[data-nav]').forEach(b=>b.classList.toggle('active',state.panel==='directory'?b.dataset.nav==='index':(state.panel==='worldsPanel'||state.panel==='worldDetailPanel')?b.dataset.nav==='worlds':state.panel==='aboutPanel'?b.dataset.nav==='about':b.dataset.nav==='select'))}
const mobilePanelIds=['dossier','directory','worldsPanel','worldDetailPanel','aboutPanel','newsPanel'];
let mobilePanelRun=0;
function resetMobilePanelMotion(){
 mobilePanelRun++;
 for(const id of mobilePanelIds)$(id)?.classList.remove('mb-dossier-primed','mb-directory-primed');
}
function mobilePanelPrimeClass(el){return el.id==='dossier'?'mb-dossier-primed':'mb-directory-primed'}
function startMobilePanelMotion(el){
 const run=++mobilePanelRun,which=el.id,prime=mobilePanelPrimeClass(el);
 // Paint the translated panel before releasing the transition, as on SELECT.
 void getComputedStyle(el).transform;
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(run!==mobilePanelRun||state.panel!==which)return;
  el.classList.remove(prime);
  if(!mobileMotionAllowed())return;
  // Focusing an offscreen panel can scroll it into view on mobile WebKit.
  setTimeout(()=>{if(run===mobilePanelRun&&state.panel===which)el.querySelector('[data-close]')?.focus({preventScroll:true})},560);
 }));
}
function open(which,routing=true){const slideIn=mobilePanelIds.includes(which)&&state.panel!==which&&mobileMotionAllowed();if(which!=='dossier'){state.returnWorldId='';state.returnWorldScroll=0}close(false);state.panel=which;const el=$(which);if(slideIn)el.classList.add(mobilePanelPrimeClass(el));el.setAttribute('aria-hidden','false');el.classList.add('open');$('scrim').hidden=false;requestAnimationFrame(()=>$('scrim').classList.add('visible'));document.body.style.overflow='hidden';document.body.classList.toggle('detail-open',which==='dossier');if(which==='dossier'){renderDossier();$('dossierContent').scrollTop=0;syncWorldReturn()}if(which==='directory'){const sorted=state.directorySort==='newest'||state.directoryNewOnly;renderDirectory({resetScroll:sorted});if(!sorted)requestAnimationFrame(showSelectedAllCast)}if(which==='worldsPanel')renderWorlds();if(which==='worldDetailPanel')renderWorldDetail();if(which==='aboutPanel')renderAbout();if(which==='newsPanel')window.CAST_NEWS?.openArchive();setNav();if(routing)route(which==='dossier'?'char/'+cur().id+'/'+state.tab:which==='directory'?'index':which==='aboutPanel'?'about':which==='newsPanel'?'news':which==='worldDetailPanel'?'world/'+state.world:'worlds');if(slideIn)startMobilePanelMotion(el);else el.querySelector('[data-close]')?.focus({preventScroll:true})}
function close(routing=true){worldGalleryCleanup();resetMobilePanelMotion();hideConnectionTooltip();$$('.dossier,.directory').forEach(el=>{el.classList.remove('open');el.setAttribute('aria-hidden','true')});$('scrim').classList.remove('visible');$('scrim').hidden=true;document.body.style.overflow='';document.body.classList.remove('detail-open');const before=state.panel;state.panel=null;setNav();if(before&&routing&&cur())route('char/'+cur().id)}
function placeSelectWorldReturn(){
 const b=$('worldSelectReturn'),mini=$('cs-mini'),hero=$('hero');if(!b||!mini||!hero)return;
 // The same contextual action survives the entire SELECT / dossier journey.
 if(matchMedia('(min-width:801px)').matches){if(b.parentElement!==mini.parentElement)mini.before(b)}
 else if(state.panel==='dossier'){
  const head=$('dossier')?.querySelector('.dossier-head'),closeButton=head?.querySelector('[data-close]');
  if(head&&closeButton&&b.parentElement!==head)closeButton.before(b);
 }else if(b.parentElement!==hero)hero.insertBefore(b,hero.querySelector('.mobile-brand-layer'));
}
function syncSelectWorldReturn(){
 const b=$('worldSelectReturn');if(!b)return;
 placeSelectWorldReturn();
 const w=worldById(state.returnWorldId);
 b.hidden=!w||!!(state.panel&&state.panel!=='dossier')||!cur();
 if(w){b.querySelector('strong').textContent=w.title;b.setAttribute('aria-label',w.title+'の世界観詳細に戻る');b.title=w.title+'へ戻る'}
}
function syncWorldReturn(){
 const button=$('dossier')?.querySelector('.dossier-head [data-close]');if(!button)return;
 button.textContent='BACK TO SELECT ×';
 button.setAttribute('aria-label',tr('キャラ選択に戻る'));
 button.classList.remove('context-world-return');
}
function returnToOriginWorld(){
 const id=state.returnWorldId;
 if(!worldById(id))return false;
 const scroll=state.returnWorldScroll;
 state.returnWorldId='';state.returnWorldScroll=0;
 openWorld(id);
 requestAnimationFrame(()=>$('worldDetailContent').scrollTop=scroll);
 return true;
}
function openWorld(id){if(!worldById(id))return;state.world=id;state.filter='all';$('search').value='';open('worldDetailPanel')}
function tab(k){hideConnectionTooltip();if(k==='links')k='story';state.tab=k;renderDossier();$('dossierContent').scrollTop=0;route('char/'+cur().id+'/'+k)}
function onRoute(alreadyLoaded=false){if(document.body.classList.contains('admin-open'))return;const path=decodeURIComponent(location.hash.replace(/^#/,'')),parts=path.split('/');if(parts[0]==='char'){
 const i=state.people.findIndex(c=>c.id===parts[1]);if(i>=0){const origin=history.state?.castWorldReturn;state.returnWorldId=origin?.characterId===parts[1]&&worldById(origin.id)?origin.id:'';state.returnWorldScroll=state.returnWorldId?Math.max(0,Number(origin.scroll)||0):0;if(alreadyLoaded!==true||state.index!==i){const changed=state.index!==i;state.index=i;if(!mobileFrame()||changed)load({animate:mobileFrame()&&changed})}if(['profile','story','gallery','links'].includes(parts[2])){state.tab=parts[2]==='links'?'story':parts[2];open('dossier',false)}else close(false);return}
 }state.returnWorldId='';state.returnWorldScroll=0;if(parts[0]==='world'&&worldById(parts[1])){state.world=parts[1];open('worldDetailPanel',false);return}if(path==='index'){state.world='';state.filter='all';open('directory',false);return}if(path==='worlds'){open('worldsPanel',false);return}if(path==='about'){open('aboutPanel',false);return}if(path==='news'){open('newsPanel',false);return}close(false)}
function toast(t){const el=$('toast');el.textContent=t;el.classList.add('show');clearTimeout(state.timer);state.timer=setTimeout(()=>el.classList.remove('show'),3600)}
function refresh(mode='published',previewDoc=null,initial=false){const id=cur()?.id;state.mode=mode;hydrate(mode==='draft'?(previewDoc||api.getDraft()):api.getPublished(),mode);state.index=Math.max(0,state.people.findIndex(c=>c.id===id));if(initial&&mode==='published'&&!location.hash&&window.CAST_DISCOVERY){const first=window.CAST_DISCOVERY.initial(state.people,state.doc?.site||{});if(first)state.index=Math.max(0,state.people.findIndex(c=>c.id===first.id))}const routeId=location.hash.slice(1).split('/');if(routeId[0]==='char'){try{const i=state.people.findIndex(c=>c.id===decodeURIComponent(routeId[1]||''));if(i>=0)state.index=i}catch{}}if(!state.people.length)state.index=0;close(false);load({animate:false});renderAbout();onRoute(true);$('draftIndicator').hidden=mode!=='draft';window.dispatchEvent(new Event('cast-sound-refresh'));}
function changeLanguage(){
 if(!originalDoc||state.mode!=='published')return;
 const currentId=cur()?.id,panel=state.panel;
 const scrollIds=['heroBio','mobileIntroText','dossierContent','directoryItems','worldDetailContent','worldCards','aboutPanel','worldsPanel'];
 const positions=scrollIds.map(id=>[id,$(id)?.scrollTop||0]);
 hydrate(originalDoc,state.mode);
 state.index=Math.max(0,state.people.findIndex(c=>c.id===currentId));
 hideConnectionTooltip();
 load({animate:false});
 if(panel==='directory')renderDirectory();
 if(panel==='worldsPanel')renderWorlds();
 if(panel==='worldDetailPanel')renderWorldDetail();
 renderAbout();setNav();
 for(const [id,top] of positions){const el=$(id);if(el)el.scrollTop=top}
 window.dispatchEvent(new Event('cast-sound-refresh'));
}
window.CAST_PUBLIC={refresh,changeLanguage,openSection:name=>{if(['about','news'].includes(name))open(name==='about'?'aboutPanel':'newsPanel')},openCharacter:id=>choose(id,{detail:true}),selectCharacter:id=>choose(id),toast,getSoundContext:()=>({doc:state.doc,mode:state.mode,id:cur()?.id})};
document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!a)return;try{const u=new URL(a.href);if(!/(^|\.)zeta-ai\.io$/i.test(u.hostname))return;if(state.panel==='dossier'&&a.closest('#dossier')&&cur())window.CAST_ANALYTICS?.emit('zeta_char',cur().id);else if(state.panel==='worldDetailPanel'&&a.closest('#worldDetailPanel')&&state.world)window.CAST_ANALYTICS?.emit('zeta_world',state.world);else if(a.closest('#aboutLinks,#footerSocial,#mobileSocialLinks'))window.CAST_ANALYTICS?.emit('zeta_site','site');}catch{}},true);
const connectionTooltip=$('connectionTooltip');
let activeConnection=null;
function hideConnectionTooltip(){activeConnection=null;connectionTooltip.hidden=true;connectionTooltip.setAttribute('aria-hidden','true')}
function showConnectionTooltip(el){
 if(mobileFrame()||!el?.classList.contains('connection-avatar'))return;
 activeConnection=el;
 $('connectionTooltipName').textContent=el.dataset.connectionName||'';
 $('connectionTooltipRelation').textContent=el.dataset.connectionType||tr('関連キャラ');
 const note=$('connectionTooltipDetail');note.textContent=el.dataset.connectionDetail||'';
 note.hidden=!note.textContent;
 connectionTooltip.hidden=false;connectionTooltip.setAttribute('aria-hidden','false');
 // Measure the *actual* tooltip, then keep it entirely inside the viewport.
 const r=el.getBoundingClientRect(), tip=connectionTooltip.getBoundingClientRect();
 const left=Math.max(10,Math.min(window.innerWidth-tip.width-10,r.left+r.width/2-tip.width/2));
 const preferredTop=r.top-tip.height-12;
 const top=preferredTop>=10?preferredTop:Math.min(window.innerHeight-tip.height-10,r.bottom+12);
 connectionTooltip.style.left=left+'px';connectionTooltip.style.top=Math.max(10,top)+'px';
}
$('dossierContent').addEventListener('pointerover',e=>{const button=e.target.closest('.connection-avatar');if(button&&button!==activeConnection&&e.pointerType!=='touch')showConnectionTooltip(button)});
$('dossierContent').addEventListener('pointerout',e=>{const button=e.target.closest('.connection-avatar');if(button&&!button.contains(e.relatedTarget)&&button===activeConnection)hideConnectionTooltip()});
$('dossierContent').addEventListener('focusin',e=>{const button=e.target.closest('.connection-avatar');if(button)showConnectionTooltip(button)});
$('dossierContent').addEventListener('focusout',e=>{const button=e.target.closest('.connection-avatar');if(button===activeConnection)hideConnectionTooltip()});
$('dossierContent').addEventListener('scroll',hideConnectionTooltip,{passive:true});
window.addEventListener('resize',hideConnectionTooltip);

function closeConnectionDetail(){
 const panel=$('connectionDetailPanel');if(!panel)return;
 panel.hidden=true;panel.innerHTML='';
 $$('.connection-avatar[aria-expanded=true]').forEach(b=>b.setAttribute('aria-expanded','false'));
}
function toggleConnectionDetail(rel){
 const panel=$('connectionDetailPanel');if(!panel)return;
 const wasOpen=rel.getAttribute('aria-expanded')==='true';closeConnectionDetail();if(wasOpen)return;
 rel.setAttribute('aria-expanded','true');panel.hidden=false;
 const note=rel.dataset.connectionDetail;
 panel.innerHTML=`<div class="connection-detail-head"><div><small>CONNECTION FILE / 関係性</small><strong>${esc(rel.dataset.connectionName)}</strong></div><button type="button" class="connection-detail-close" data-close-connection aria-label="関係性を閉じる">×</button></div><span class="connection-detail-type">${esc(rel.dataset.connectionType||tr('関連キャラ'))}</span>${note?`<p class="connection-detail-note">${esc(note)}</p>`:''}<button type="button" class="connection-detail-go" data-connection-go="${esc(rel.dataset.relatedId)}">プロフィールを見る <b>↗</b></button>`;
}
window.addEventListener('resize',()=>{if(!mobileFrame())closeConnectionDetail()});
$('dossierContent').addEventListener('click',e=>{
 const rel=e.target.closest('[data-related-id]');if(rel){hideConnectionTooltip();if(mobileFrame()){toggleConnectionDetail(rel);return}choose(rel.dataset.relatedId,{detail:true,fromWorldId:state.returnWorldId});return}
 if(e.target.closest('[data-close-connection]')){const active=$('dossierContent').querySelector('.connection-avatar[aria-expanded=true]');closeConnectionDetail();active?.focus({preventScroll:true});return}
 const go=e.target.closest('[data-connection-go]');if(go){closeConnectionDetail();choose(go.dataset.connectionGo,{detail:true,fromWorldId:state.returnWorldId});return}
 const w=e.target.closest('[data-related-world]');if(w){hideConnectionTooltip();openWorld(w.dataset.relatedWorld)}
});
$('pickerStrip').addEventListener('click',e=>{
 const b=e.target.closest('[data-person]');if(!b)return;
 // Keep the active card in place so a second click can produce a native dblclick.
 if(b.dataset.person!==cur()?.id)choose(b.dataset.person);
});
$('pickerStrip').addEventListener('dblclick',e=>{
 const b=e.target.closest('[data-person]');
 if(b&&b.dataset.person===cur()?.id)$('openDetail').click();
});
$('prev').onclick=()=>shift(-1);$('next').onclick=()=>shift(1);
$('pickerStrip').addEventListener('scroll',updatePickerEdges,{passive:true});
$('heroBio').addEventListener('scroll',updateIntroScrollIndicator,{passive:true});
// INTRODUCTION wheel control: small steps with a smooth, interruptible glide.
// Native touch/keyboard scrolling, trackpad-sized deltas, and fixed layout remain intact.
const introWheelAnimations=new WeakMap();
function cancelIntroWheelAnimation(el){
 const motion=introWheelAnimations.get(el);
 if(!motion)return;
 cancelAnimationFrame(motion.raf);
 introWheelAnimations.delete(el);
}
function stepIntroWheel(e){
 if(e.ctrlKey||e.metaKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
 const el=e.currentTarget,overflow=el.scrollHeight-el.clientHeight;
 if(overflow<=2||!e.deltaY)return;
 const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?el.clientHeight:1);
 const limit=Math.min(36,el.clientHeight*.45);
 const step=Math.sign(pixels)*Math.min(Math.abs(pixels),limit);
 e.preventDefault();
 const existing=introWheelAnimations.get(el);
 const target=Math.max(0,Math.min(overflow,(existing?.target??el.scrollTop)+step));
 if(!state.animations||matchMedia('(prefers-reduced-motion:reduce)').matches){
  cancelIntroWheelAnimation(el);el.scrollTop=target;return;
 }
 if(existing){existing.target=target;return;}
 const motion={target,lastTime:0,raf:0};
 introWheelAnimations.set(el,motion);
 function glide(now){
  if(introWheelAnimations.get(el)!==motion)return;
  const dt=motion.lastTime?Math.max(1,Math.min(48,now-motion.lastTime)):16;
  motion.lastTime=now;
  const end=Math.max(0,Math.min(el.scrollHeight-el.clientHeight,motion.target));
  const remaining=end-el.scrollTop;
  if(Math.abs(remaining)<0.6){
   el.scrollTop=end;introWheelAnimations.delete(el);return;
  }
  // Frame-rate-independent ease-out: about 90% of the distance in 180 ms.
  el.scrollTop+=remaining*(1-Math.exp(-dt/78));
  motion.raf=requestAnimationFrame(glide);
 }
 motion.raf=requestAnimationFrame(glide);
}
for(const id of ['heroBio','mobileIntroText']){
 const el=$(id);
 el.addEventListener('wheel',stepIntroWheel,{passive:false});
 // A manual drag/touch interaction must immediately take over from the glide.
 el.addEventListener('pointerdown',()=>cancelIntroWheelAnimation(el),{passive:true});
 el.addEventListener('touchstart',()=>cancelIntroWheelAnimation(el),{passive:true});
 el.addEventListener('keydown',()=>cancelIntroWheelAnimation(el));
}
window.addEventListener('resize',()=>{followSelected(false);updatePickerEdges();updateIntroScrollIndicator()});
$('pickerEdgePrev').onclick=()=>shift(-1);$('pickerEdgeNext').onclick=()=>shift(1);
$('openDetail').onclick=()=>{state.tab='profile';open('dossier')};
$('worldSelectReturn').onclick=()=>returnToOriginWorld();
matchMedia('(min-width:801px)').addEventListener('change',placeSelectWorldReturn);
$('openIndex').onclick=()=>{state.world='';state.filter='all';state.directoryNewOnly=false;$('search').value='';open('directory')};
$$('[data-nav]').forEach(b=>b.onclick=()=>{if(b.dataset.nav==='select'){close();window.CAST_NEWS?.scrollTop()}else if(b.dataset.nav==='index'){state.world='';state.filter='all';state.directoryNewOnly=false;$('search').value='';open('directory')}else if(b.dataset.nav==='worlds')open('worldsPanel');else open('aboutPanel')});
$('brandHome').onclick=e=>{e.preventDefault();if(state.people.length)choose(state.people[0].id);window.CAST_NEWS?.scrollTop()};
$('castOpenNews')?.addEventListener('click',()=>open('newsPanel'));
$$('[data-close]').forEach(b=>b.onclick=()=>close());$('scrim').onclick=()=>close();
$$('.dossier-tabs [data-tab]').forEach(b=>b.onclick=()=>tab(b.dataset.tab));$('search').addEventListener('input',()=>renderDirectory({resetScroll:true}));
$$('[data-filter]').forEach(b=>b.onclick=()=>{state.filter=b.dataset.filter;state.world='';renderDirectory({resetScroll:true})});
 $('directoryNewOnly')?.addEventListener('click',()=>{state.directoryNewOnly=!state.directoryNewOnly;renderDirectory({resetScroll:true})});
 $('directorySort')?.addEventListener('change',e=>{state.directorySort=e.target.value==='newest'?'newest':'registered';renderDirectory({resetScroll:true})});
$('directoryItems').addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(b)choose(b.dataset.pick)});
$('directoryItems').addEventListener('scroll',updateAllCastRosterFooter,{passive:true});
window.addEventListener('resize',updateAllCastRosterFooter,{passive:true});
$$('[data-directory-view]').forEach(b=>b.addEventListener('click',()=>{state.directoryView=b.dataset.directoryView;renderDirectory({resetScroll:true})}));
$('copySignalTag').addEventListener('click',()=>{const tag=communityTag();if(navigator.clipboard?.writeText)navigator.clipboard.writeText(tag).then(()=>toast(tr('投稿用タグをコピーしたよ'))).catch(()=>window.prompt(tr('投稿用タグをコピー'),tag));else window.prompt(tr('投稿用タグをコピー'),tag)});
$('worldCards').addEventListener('click',e=>{const b=e.target.closest('[data-world]');if(b)openWorld(b.dataset.world)});
$('worldDetailBack').onclick=()=>open('worldsPanel');
$('worldDetailContent').addEventListener('click',e=>{
 const jump=e.target.closest('[data-world-story-jump]');
 if(jump){$('wd4Stories')?.scrollIntoView({behavior:state.animations?'smooth':'auto',block:'start'});return}
 const b=e.target.closest('[data-world-character]');
 if(b){state.returnWorldScroll=$('worldDetailContent').scrollTop;choose(b.dataset.worldCharacter,{fromWorldId:state.world})}
});
$('dossierContent').addEventListener('click',e=>{const mode=e.target.closest('[data-gallery-mode]'),pick=e.target.closest('[data-gallery-select]');if(mode){galleryState.view=mode.dataset.galleryMode;renderDossier()}else if(pick){galleryState.focus=Number(pick.dataset.gallerySelect);renderDossier()}});
$('motionToggle').onclick=()=>{state.animations=!state.animations;if(mobileFrame()){mobileMotionExplicit=true;try{localStorage.setItem(MOBILE_MOTION_KEY,state.animations?'on':'off')}catch{}}document.body.classList.toggle('no-motion',!state.animations);document.body.classList.toggle('mb-motion-opt-in',mobileMotionExplicit&&state.animations);$('motionToggle').innerHTML=`MOTION <b>${state.animations?'ON':'OFF'}</b>`;
$('motionToggle').setAttribute('aria-pressed',String(state.animations));if(!state.animations)stopMobileMotion();else if(mobileFrame()&&mobileMotionAllowed()&&!state.panel){if(document.body.classList.contains('mobile-menu-open'))setMobileMenu(false);mobileSceneMotion();if($('heroArt').complete&&$('heroArt').naturalWidth)mobileArtMotion()}};
$('motionToggle').innerHTML=`MOTION <b>${state.animations?'ON':'OFF'}</b>`;
// V5.9.8: compact mobile navigation, no impact on desktop navigation.
$('mobileIntroText').addEventListener('scroll',updateMobileIntroProgress,{passive:true});
window.addEventListener('resize',updateMobileIntroProgress);
$('mobileOpenDetail').addEventListener('click',()=>$('openDetail').click());
$('mobilePrev').addEventListener('click',()=>shift(-1));
$('mobileNext').addEventListener('click',()=>shift(1));
$('mobileAllCast').addEventListener('click',()=>$('openIndex').click());
$('mobilePortraitTrack').addEventListener('click',e=>{const b=e.target.closest('[data-mobile-person]');if(b)choose(b.dataset.mobilePerson)});
const mobileMenuToggle=$('mobileMenuToggle'), mobileNav=$('mobileNav');
const mobileBackdrop=$('mobileNavBackdrop'), mobileMenuClose=$('mobileMenuClose');
const mobileMotionToggle=$('mobileMotionToggle');
function setMobileMenu(opened){
 const openNow=Boolean(opened&&mobileFrame());
 mobileMenuToggle.setAttribute('aria-expanded',String(openNow));
 mobileMenuToggle.setAttribute('aria-label',openNow?'メニューを閉じる':'メニューを開く');
 mobileNav.setAttribute('aria-hidden',String(!openNow));
 mobileNav.inert=!openNow;
 mobileNav.classList.toggle('open',openNow);
 mobileBackdrop.hidden=!openNow;
 document.body.classList.toggle('mobile-menu-open',openNow);
 if(openNow)mobileMenuClose.focus({preventScroll:true});
}
mobileMenuToggle.addEventListener('click',()=>setMobileMenu(mobileMenuToggle.getAttribute('aria-expanded')!=='true'));
mobileMenuClose.addEventListener('click',()=>{setMobileMenu(false);mobileMenuToggle.focus({preventScroll:true})});
mobileBackdrop.addEventListener('click',()=>setMobileMenu(false));
$$('#mobileNav [data-nav]').forEach(b=>b.addEventListener('click',()=>setMobileMenu(false)));
$('mobileOpenNews')?.addEventListener('click',()=>{setMobileMenu(false);open('newsPanel')});
function syncMobileMotionButton(){mobileMotionToggle.innerHTML=$('motionToggle').innerHTML;mobileMotionToggle.setAttribute('aria-pressed',String(state.animations));mobileMotionToggle.title=!state.animations&&matchMedia('(prefers-reduced-motion:reduce)').matches?'端末の動きを減らす設定に従っています。ONにするとSELECT演出を再生します。':'アニメーションのON/OFF'}
syncMobileMotionButton();
mobileMotionToggle.addEventListener('click',()=>{$('motionToggle').click();syncMobileMotionButton();if(state.animations)setMobileMenu(false)});
window.addEventListener('resize',()=>{if(!mobileFrame())setMobileMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('mobile-menu-open')){e.stopImmediatePropagation();setMobileMenu(false);mobileMenuToggle.focus({preventScroll:true})}},true);

// Mobile ALL CAST: keep search/filter available without stealing screen height.
const filterToggle=$('mobileFilterToggle'),filterPanel=$('mobileFilters');
filterToggle.addEventListener('click',()=>{
 const open=filterToggle.getAttribute('aria-expanded')!=='true';
 filterToggle.setAttribute('aria-expanded',String(open));
 filterToggle.querySelector('.directory-filter-plus, span:last-child').textContent=open?'−':'＋';
 filterPanel.classList.toggle('mobile-filters-open',open);
 if(open)$('search').focus({preventScroll:true});
});

// Swipe horizontally over the character stage to switch cast members.
// Vertical movement is left to native page/intro scrolling; taps and controls are untouched.
let mobileSwipe=null;
function skipSwipeTarget(e){return Boolean(e.target.closest('button,a,input,textarea,select,.hero-bio,.hero-voice,.hero-cta,.mobile-intro,.mobile-quote,.mobile-profile'))}
stage.addEventListener('touchstart',e=>{
 if(!mobileFrame()||state.panel||document.body.classList.contains('mobile-menu-open')||e.touches.length!==1||skipSwipeTarget(e)){mobileSwipe=null;return}
 mobileSwipe={x:e.touches[0].clientX,y:e.touches[0].clientY,time:Date.now()};
},{passive:true});
stage.addEventListener('touchend',e=>{
 if(!mobileSwipe||e.changedTouches.length!==1||state.panel||document.body.classList.contains('mobile-menu-open')){mobileSwipe=null;return}
 const dx=e.changedTouches[0].clientX-mobileSwipe.x,dy=e.changedTouches[0].clientY-mobileSwipe.y;
 if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.45&&Date.now()-mobileSwipe.time<950)shift(dx<0?1:-1);
 mobileSwipe=null;
},{passive:true});
stage.addEventListener('touchcancel',()=>{mobileSwipe=null},{passive:true});
document.addEventListener('keydown',e=>{
 if(document.body.classList.contains('admin-open'))return;
 if(e.key==='Escape'&&state.panel){close();return}
 if(!['ArrowUp','ArrowDown'].includes(e.key)||state.panel||!$('galleryLightbox').hidden)return;
 const active=document.activeElement;
 if(active?.isContentEditable||active?.closest('input,textarea,select,[role="textbox"],[contenteditable="true"]'))return;
 e.preventDefault();
 const direction=e.key==='ArrowDown'?1:-1;
 if(window.CAST_SIDE_RAIL?.step)window.CAST_SIDE_RAIL.step(direction,{jump:e.shiftKey});
 else shift(direction*(e.shiftKey&&state.people.length>4?4:1));
});
let frame=0;stage.addEventListener('pointermove',e=>{if(!state.animations||state.panel||e.pointerType==='touch')return;if(frame)return;const r=stage.getBoundingClientRect(),x=((e.clientX-r.left)/r.width-.5)*14,y=((e.clientY-r.top)/r.height-.5)*10;frame=requestAnimationFrame(()=>{stage.style.setProperty('--par-x',x.toFixed(1)+'px');stage.style.setProperty('--par-y',y.toFixed(1)+'px');frame=0})});stage.addEventListener('pointerleave',()=>{stage.style.setProperty('--par-x','0px');stage.style.setProperty('--par-y','0px')});
window.addEventListener('hashchange',onRoute);window.addEventListener('popstate',onRoute);
window.CAST_DISCOVERY?.init({get:()=>({people:state.people,current:cur(),panel:state.panel,mode:state.mode}),select:id=>choose(id)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)queueDiscovery()});
refresh('published',null,true);
if(!window.CAST_BOOT){window.CAST_DISCOVERY?.activate();queueDiscovery()}
// BOOT SEQUENCE: only public initial entry. Normal navigation and admin refreshes are unchanged.
if(window.CAST_BOOT?.pending){
 const selected=cur(),select=!state.panel&&Boolean(selected),needsArt=select||state.panel==='dossier';
 const motion=state.animations;
 window.CAST_BOOT.ready({
  image:needsArt?$('heroArt'):null,src:needsArt?(selected?.artwork||''):'',motion,
  prepare:select&&mobileFrame()?prepareBootMobilePortraits:null,
  prime(){
   if(!select||state.panel||!state.animations)return;
   document.body.classList.add('cs-boot-primed');
   // Boot already awaits the decoded artwork; keep it at its final position.
   if(mobileFrame())resetMobileArt();
  },
  enter(){
   window.CAST_DISCOVERY?.activate();queueDiscovery();
   document.body.classList.remove('cs-boot-primed');
   if(state.panel){resetMobileArt();$(state.panel)?.querySelector('[data-close]')?.focus({preventScroll:true});return}
   if(!select||!state.animations){resetMobileArt();return}
   if(mobileFrame()){
    resetMobileArt();
    if(mobileMotionAllowed()){mobileSceneMotion('full',{fixedIntro:true,bootEntrance:true});mobileIntroPlayed=true;mobileLastId=cur()?.id}
   }else{
    resetMobileArt();document.body.classList.add('cs-boot-enter');
    setTimeout(()=>document.body.classList.remove('cs-boot-enter'),640);
   }
  }
 });
}

// Image viewer: full image, no crop, next/prev navigation, escape to close.
function lightboxShow(){
 const item=galleryState.items[galleryState.index];if(!item)return;
 $('lightboxImage').src=item.image;$('lightboxImage').alt=item.caption||cur()?.name||tr('ギャラリー画像');
 setText('lightboxCaption',item.caption||'ARTWORK');
 setText('lightboxCount',`${String(galleryState.index+1).padStart(2,'0')} / ${String(galleryState.items.length).padStart(2,'0')}`);
 $('lightboxPrev').disabled=galleryState.items.length<2;
 $('lightboxNext').disabled=galleryState.items.length<2;
}
function lightboxOpen(index,trigger){
 if(!galleryState.items.length)return;
 galleryState.index=Math.min(Math.max(index,0),galleryState.items.length-1);
 galleryState.returnFocus=trigger||document.activeElement;
 const el=$('galleryLightbox');el.hidden=false;el.setAttribute('aria-hidden','false');
 document.body.classList.add('lightbox-open');lightboxShow();$('lightboxClose').focus();
}
function lightboxClose(){
 const el=$('galleryLightbox');if(el.hidden)return;
 el.hidden=true;el.setAttribute('aria-hidden','true');document.body.classList.remove('lightbox-open');
 $('lightboxImage').removeAttribute('src');const focus=worldGalleryReturn?.(galleryState.index)||galleryState.returnFocus;worldGalleryReturn=null;focus?.focus?.({preventScroll:true});
}
function lightboxMove(step){
 if(galleryState.items.length<2)return;
 galleryState.index=(galleryState.index+step+galleryState.items.length)%galleryState.items.length;
 lightboxShow();
}
$('dossierContent').addEventListener('click',e=>{
 const b=e.target.closest('[data-gallery-open]');if(!b)return;
 lightboxOpen(Number(b.dataset.galleryOpen),b);
});
$('lightboxClose').addEventListener('click',lightboxClose);
$('lightboxPrev').addEventListener('click',()=>lightboxMove(-1));
$('lightboxNext').addEventListener('click',()=>lightboxMove(1));
$('galleryLightbox').addEventListener('click',e=>{if(e.target===$('galleryLightbox'))lightboxClose()});
document.addEventListener('keydown',e=>{
 if($('galleryLightbox').hidden)return;
 if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();lightboxClose()}
 if(e.key==='ArrowLeft'){e.preventDefault();e.stopImmediatePropagation();lightboxMove(-1)}
 if(e.key==='ArrowRight'){e.preventDefault();e.stopImmediatePropagation();lightboxMove(1)}
},true);

});


