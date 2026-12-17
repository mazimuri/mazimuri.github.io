/* CAST // SIGNAL / DIRECT ACCESS — isolated optional enhancement */
(()=>{
'use strict';
const ids=['heroJapanese','mobileQuoteName','dossierName'];
const icon=external=>external?'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13 13 3M4 3h9v9"/></svg>':'<svg class="cz-chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg>';
function plot(value){try{const u=new URL(String(value||'').trim());if(!['https:','http:'].includes(u.protocol)||!/(^|\.)zeta-ai\.io$/i.test(u.hostname)||u.username||u.password)return null;const m=u.pathname.match(/\/plots\/([a-z0-9-]+)(?:\/|$)/i);return m?{id:m[1].toLowerCase(),url:u.href}:null}catch{return null}}
const titleKey=v=>String(v||'').trim().replace(/[\s\u3000。、．.!！?？♡♥]+$/g,'').replace(/[\s\u3000]+/g,'').toLocaleLowerCase();
const isMain=v=>/^MAIN[\s_-]*STORY$/i.test(String(v||'').trim())||/^(本編|メインストーリー)$/.test(String(v||'').trim());
function resolve(doc,c){
 if(!doc||!c)return [];
 const stories=(doc.worlds||[]).filter(w=>(c.worldIds||[]).includes(w.id)).flatMap(w=>w.stories||[]).map(s=>({...s,plot:plot(s.url)})).filter(s=>s.plot);
 const found=new Map();
 function add(p,s){if(!p)return;const label=String(s?.label||'').trim(),main=isMain(s?._castSourceLabel??label);const prev=found.get(p.id);if(!prev)found.set(p.id,{id:p.id,url:p.url,label,main});else if(!prev.label&&label){prev.label=label;prev.main=main}}
 for(const raw of c.works||[]){const w=typeof raw==='string'?{title:raw}:raw||{},p=plot(w.url);if(p){add(p,stories.find(s=>s.plot.id===p.id));continue}if(String(w.url||'').trim())continue;const k=titleKey(w._castSourceTitle??w.title),matches=k?stories.filter(s=>titleKey(s._castSourceTitle??s.title)===k):[];if(matches.length&&new Set(matches.map(s=>s.plot.id)).size===1)add(matches[0].plot,matches[0])}
 for(const l of c.links||[]){const p=plot(l?.url);if(p)add(p,stories.find(s=>s.plot.id===p.id))}
 const items=[...found.values()].sort((a,b)=>Number(b.main)-Number(a.main));
 const counts=new Map(),used=new Map();for(const i of items)if(i.label)counts.set(i.label.toUpperCase(),(counts.get(i.label.toUpperCase())||0)+1);
 return items.map((i,n)=>{let label=i.label||'STORY / '+String(n+1).padStart(2,'0');if((counts.get(label.toUpperCase())||0)>1){const k=label.toUpperCase(),ix=(used.get(k)||0)+1;used.set(k,ix);label+=' / '+String(ix).padStart(2,'0')}return {...i,label}})
}
let active=null,queued=false,serial=0;
const make=(tag,cls)=>{const e=document.createElement(tag);e.className=cls;return e};
function anchor(item,id,profileDirect=false){const a=make('a','cz-link');a.href=item.url;a.target='_blank';a.rel='noopener noreferrer';if(!profileDirect)a.addEventListener('click',()=>window.CAST_ANALYTICS?.emit('zeta_char',id));return a}
function place(a){const r=a.trigger.getBoundingClientRect(),vw=document.documentElement.clientWidth,vh=innerHeight;if(!a.trigger.isConnected||!r.width||!r.height||r.bottom<0||r.top>vh){close(true);return false}const width=Math.min(190,vw-16),left=Math.max(8,Math.min(vw-width-8,r.right-width)),top=r.bottom-1;Object.assign(a.menu.style,{left:left+'px',top:top+'px',width:width+'px',maxHeight:Math.max(40,vh-top-8)+'px'});return true}
function close(immediate=false,focus=false){const a=active;if(!a)return;active=null;cancelAnimationFrame(a.frame);a.trigger.setAttribute('aria-expanded','false');a.trigger.removeAttribute('aria-controls');a.menu.inert=true;a.menu.classList.remove('cz-open');const finish=()=>{a.menu.remove();if(a.wrap.dataset.session===a.token){a.wrap.classList.remove('cz-expanded');delete a.wrap.dataset.session}};if(immediate)finish();else setTimeout(finish,190);if(focus&&a.trigger.isConnected)a.trigger.focus({preventScroll:true})}
function open(wrap,trigger,items,id){
 if(active?.trigger===trigger){close();return}close(true);
 const menu=make('div','cz-menu');menu.id='cz-menu-'+(++serial);menu.setAttribute('aria-label','zeta作品を選択');menu.inert=true;
 items.forEach((item,n)=>{const a=anchor(item,id);a.classList.add('cz-choice');if(item.main)a.classList.add('cz-main');a.style.setProperty('--cz-i',Math.min(n,5));const t=make('span','cz-label');t.textContent=item.label;a.append(t);a.insertAdjacentHTML('beforeend',icon(true));a.addEventListener('click',()=>close());menu.append(a)});
 document.body.append(menu);const token=String(serial),a={wrap,trigger,menu,token,frame:0};active=a;wrap.dataset.session=token;wrap.classList.add('cz-expanded');trigger.setAttribute('aria-expanded','true');trigger.setAttribute('aria-controls',menu.id);
 if(!place(a))return;menu.inert=false;void menu.offsetHeight;menu.classList.add('cz-open');const tick=()=>{if(active===a&&place(a))a.frame=requestAnimationFrame(tick)};a.frame=requestAnimationFrame(tick)
}
function render(n,items,id){
 let w=n.querySelector('.cz-wrap');const key=JSON.stringify([id,items]);
 if(w&&w.dataset.key!==key){if(active?.wrap===w)close(true);w.remove();w=null}
 if(!items.length){n.classList.remove('cz-has-link');return}
 n.classList.add('cz-has-link');
 if(!w){w=make('span','cz-wrap');w.dataset.key=key;const b=items.length===1?anchor(items[0],id,n.id==='dossierName'):make('button','cz-link');b.classList.add('cz-trigger');b.setAttribute('aria-label',items.length===1?'zetaで遊ぶ（新しいタブ）':'zeta作品を選ぶ');if(items.length>1){b.type='button';b.setAttribute('aria-expanded','false');b.addEventListener('click',()=>open(w,b,items,id))}const word=make('span','cz-word');word.textContent='zeta';b.append(word);b.insertAdjacentHTML('beforeend',icon(items.length===1));w.append(b);n.append(w)}
 const sound=n.querySelector('.cs-char-sound');if(sound&&sound.nextSibling!==w)sound.after(w)
}
function sync(){queued=false;try{const info=window.CAST_PUBLIC?.getSoundContext?.();if(!info?.doc)return;const c=(info.doc.characters||[]).find(x=>x.id===info.id&&(info.mode==='draft'||x.published!==false)),items=resolve(info.doc,c);if(active&&(!active.wrap.isConnected||active.wrap.dataset.key!==JSON.stringify([c?.id||'',items])))close(true);for(const id of ids){const n=document.getElementById(id);if(n)render(n,items,c?.id||'')}}catch(e){console.warn('DIRECT ACCESS unavailable',e)}}
function schedule(){if(!queued){queued=true;queueMicrotask(sync)}}
function setup(){
 for(const id of ids){const n=document.getElementById(id);if(n)new MutationObserver(schedule).observe(n,{childList:true})}
 window.addEventListener('cast-sound-refresh',schedule);window.addEventListener('hashchange',()=>{close(true);schedule()});
 document.addEventListener('pointerdown',e=>{if(active&&!active.wrap.contains(e.target)&&!active.menu.contains(e.target))close()},true);
 document.addEventListener('keydown',e=>{if(!active)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close(false,true)}else if(e.key==='Tab'&&e.target===active.trigger&&!e.shiftKey){const first=active.menu.querySelector('a');if(first){e.preventDefault();first.focus()}}else if(e.key==='Tab'&&e.shiftKey&&e.target===active.menu.querySelector('a')){e.preventDefault();active.trigger.focus()}},true);
 Promise.resolve(window.CAST_DATA_READY).then(schedule).catch(()=>{});schedule()
}
setup();
})();
