
/* CAST // SIGNAL — local discovery log. No network or server storage. */
(()=>{
'use strict';
const KEY='cast-signal-discovery-v1';
function read(){try{const v=JSON.parse(localStorage.getItem(KEY)||'null');return {visited:v?.visited===true,noticed:v?.noticed===true,seen:new Set(Array.isArray(v?.seen)?v.seen.filter(x=>typeof x==='string'):[]),last:typeof v?.last==='string'?v.last:''}}catch{return {visited:false,noticed:false,seen:new Set(),last:''}}}
let log=read(),context=null,opened=false,active=false,observer=null,scheduled=0;
const $=id=>document.getElementById(id),root=$('rsDesktop'),slot=$('rsMobileSlot'),toggle=$('rsMobileToggle');
if(!root||!slot||!toggle)return;
const valid=()=>context?.get()?.mode==='published';
const ctx=()=>context?.get()||{people:[],current:null,panel:null,mode:'published'};
function merge(){const v=read();log.visited||=v.visited;log.noticed||=v.noticed;for(const id of v.seen)log.seen.add(id);if(!log.last)log.last=v.last}
function save(){merge();try{localStorage.setItem(KEY,JSON.stringify({visited:log.visited,noticed:log.noticed,seen:[...log.seen],last:log.last}))}catch{}}
function pick(people,exclude=''){const all=people.filter(c=>c.id!==exclude),unknown=all.filter(c=>!log.seen.has(c.id)),pool=unknown.length?unknown:all;return pool.length?pool[Math.floor(Math.random()*pool.length)]:null}
function selectInitialCast(people,site,visited,last,seen,random=Math.random){
 const one=pool=>pool.length?pool[Math.min(pool.length-1,Math.floor(random()*pool.length))]:null;
 if(!visited)return people.find(c=>c.id===(site?.mainCastId||'orphe'))||people.find(c=>c.id==='orphe')||people[0]||null;
 const eligible=people.filter(c=>c.id!==last);
 const raw=site?.featuredCastRate;
 const rate=raw==null||raw===''||!Number.isFinite(Number(raw))?35:Math.max(0,Math.min(100,Number(raw)));
 const main=people.find(c=>c.id===(site?.mainCastId||'orphe'))||people.find(c=>c.id==='orphe')||people[0];
 const featured=eligible.filter(c=>c.featuredCast===true&&c.id!==main?.id);
 if(featured.length&&rate>0&&random()<rate/100)return one(featured);
 const unseen=eligible.filter(c=>!seen.has(c.id));
 return one(unseen.length?unseen:eligible)||people[0]||null;
}
function initial(people,site={}){merge();return selectInitialCast(people,site,log.visited,log.last,log.seen)}
function visit(){if(!valid()||!ctx().people.length)return;if(!log.visited){log.visited=true;save()}}
function record(id){
 const c=ctx();if(!active||!valid()||c.panel||c.current?.id!==id||!id)return;
 merge();const fresh=!log.seen.has(id),changed=fresh||log.last!==id||!log.visited;
 log.seen.add(id);log.last=id;log.visited=true;if(changed)save();draw();
 if(fresh&&c.people.length&&c.people.every(p=>log.seen.has(p.id)))celebrate(c.people.length)
}
let fxTimer=0,fxNode=null;
function celebrate(total){
 try{
  if(window.CAST_COMPLETION){window.CAST_COMPLETION.play(window.CAST_PUBLIC?.getSoundContext?.()?.doc?.site,total).catch(e=>console.warn('Completion effect unavailable',e));return}
  if(fxNode){clearTimeout(fxTimer);fxNode.remove()}
  const fx=document.createElement('div');fx.className='rs-completion-fx';
  fx.setAttribute('role','status');fx.setAttribute('aria-live','polite');
  fx.innerHTML='<div class="rs-completion-scan" aria-hidden="true"></div><div class="rs-completion-banner"><div class="rs-completion-kicker"><span>//// ARCHIVE COMPLETION</span><b>100%</b></div><h2>ALL SIGNALS<br>DISCOVERED.</h2><div class="rs-completion-foot"><span>すべてのシグナルを発見しました。</span><b>'+String(total).padStart(2,'0')+' / '+String(total).padStart(2,'0')+'</b></div></div>';
  document.body.append(fx);fxNode=fx;fxTimer=setTimeout(()=>{fx.remove();if(fxNode===fx)fxNode=null},2800);
  window.dispatchEvent(new CustomEvent('cast-discovery-complete',{detail:{total}}))
 }catch(e){console.warn('Discovery completion effect unavailable',e)}
}
function draw(){
 const c=ctx(),total=c.people.length,seen=c.people.filter(p=>log.seen.has(p.id)).length,remaining=total-seen,percent=total?Math.floor(seen/total*100):0;
 const complete=total>0&&remaining===0;
 for(const panel of document.querySelectorAll('[data-rs-panel]')){
  const was=panel.classList.contains('rs-complete');panel.classList.toggle('rs-complete',complete);
  if(was!==complete){const head=panel.querySelector('.rs-head span:last-child'),title=panel.querySelector('.rs-heading');if(head)head.textContent=complete?'◆ COMPLETE':'● ACTIVE';if(title)title.innerHTML=complete?'ARCHIVE <i>COMPLETE.</i>':'SIGNAL <i>DETECTED.</i>'}
  panel.querySelector('[data-rs-count]').textContent=String(seen).padStart(2,'0');panel.querySelector('[data-rs-total]').textContent='/ '+String(total).padStart(2,'0');panel.querySelector('[data-rs-percent]').textContent=percent+'%';panel.querySelector('[data-rs-remain]').textContent=remaining?'未発見のキャラ：'+remaining+'人':total?'全キャラクター発見済み！':'公開キャラなし';
  const bar=panel.querySelector('[data-rs-bar]');bar.style.setProperty('--rs-progress',percent+'%');
  panel.querySelector('[data-rs-random]').disabled=total<2;
  const hint=panel.querySelector('[data-rs-result]');hint.textContent=remaining?'未発見のキャラを優先します':total?'全キャラからランダムに表示':'';
 }
}
function layout(){
 if(!active||matchMedia('(max-width:800px)').matches||root.hidden)return;
 const hero=$('hero'),copy=$('heroCopy');if(!hero||!copy)return;
 const hr=hero.getBoundingClientRect(),cr=copy.getBoundingClientRect(),cta=$('openDetail')?.getBoundingClientRect();
 const used=Math.max(cr.bottom,cta?.bottom||0)-hr.top,available=hr.height-used-16;
 const panel=$('rsDesktopPanel');
 root.classList.remove('rs-compact');
 const fullHeight=panel.offsetHeight;
 if(available<fullHeight+8)root.classList.add('rs-compact');
 const bottom=Math.max(8,Math.min(hr.height*.05,available-panel.offsetHeight));
 root.style.setProperty('--rs-bottom',Math.round(bottom)+'px');
}
function schedule(){if(scheduled)return;scheduled=requestAnimationFrame(()=>{scheduled=0;layout()})}
function sync(){
 const c=ctx(),show=active&&valid()&&c.people.length>0&&!c.panel;
 root.hidden=!show;toggle.hidden=!show;
 root.classList.toggle('rs-open',opened);slot.classList.toggle('rs-open',opened);
 const desktopPanel=$('rsDesktopPanel'),mobilePanel=$('rsMobilePanel'),intro=$('rsIntroPage');
 desktopPanel.inert=!opened||!show;desktopPanel.setAttribute('aria-hidden',String(!opened||!show));
 mobilePanel.inert=!opened||!show;mobilePanel.setAttribute('aria-hidden',String(!opened||!show));
 intro.inert=opened&&show;intro.setAttribute('aria-hidden',String(opened&&show));
 // Retain the user's open state during character changes, not a hidden active tab.
 slot.classList.toggle('rs-open',opened&&show);
 for(const b of [$('rsDesktopToggle'),toggle]){b.setAttribute('aria-expanded',String(opened&&show));b.classList.toggle('rs-attention',!log.noticed);b.setAttribute('aria-label',opened?'探索モジュールを閉じる':'ランダムキャラクター探索を開く')}
 $('rsMobileLabel').textContent=opened?'BACK / INTRO':'RANDOM SIGNAL';$('rsHint').hidden=log.noticed||opened||!show;
 draw();schedule();
}
function setOpen(value){if(!active||!valid()||ctx().panel)return;opened=Boolean(value);if(opened&&!log.noticed){log.noticed=true;save()}sync()}
function random(){const c=ctx();if(!active||!valid()||c.panel||!opened)return;const chosen=pick(c.people,c.current?.id);if(chosen)context.select(chosen.id)}
function init(config){context=config;for(const b of [$('rsDesktopToggle'),toggle,$('rsHint')])b.addEventListener('click',()=>{setOpen(!opened);if(b.id==='rsHint')$('rsDesktopToggle').focus({preventScroll:true})});for(const b of document.querySelectorAll('[data-rs-random]'))b.addEventListener('click',random);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&opened&&!ctx().panel&&active&&!root.hidden){setOpen(false);(matchMedia('(max-width:800px)').matches?toggle:$('rsDesktopToggle')).focus({preventScroll:true});e.preventDefault();e.stopImmediatePropagation()}},true);
 window.addEventListener('resize',schedule);window.addEventListener('storage',e=>{if(e.key===KEY){merge();sync()}});
 if(typeof ResizeObserver==='function'){observer=new ResizeObserver(schedule);observer.observe($('hero'));observer.observe($('heroCopy'))}
}
function activate(){active=true;visit();sync()}
window.CAST_DISCOVERY={init,initial,activate,record,sync,layout};
})();
