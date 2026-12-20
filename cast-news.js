/* CAST // SIGNAL — versioned updates, shared between the select page and archive. */
(()=>{
'use strict';
const KEY='cast-signal-news-dismissed-v1';
const cats=['all','cast','world','music','site'];
const copy={
 ja:{latest:'最新情報',recent:'最新の更新情報',view:'更新履歴をすべて見る',history:'更新履歴',filter:'カテゴリー',all:'すべて',cast:'キャラクター',world:'世界観',music:'音楽',site:'サイト',dismiss:'最新情報を閉じる',jump:'最新の更新情報へ移動',empty:'更新情報はありません。',toc:'サイト案内・目次',intro:'サイトについて',images:'画像について',fans:'二次創作・ファンアート',screens:'zetaのトークスクショ',creator:'作者について'},
 en:{latest:'Latest news',recent:'Latest updates',view:'View all updates',history:'Update history',filter:'Category',all:'All',cast:'Characters',world:'Worlds',music:'Music',site:'Site',dismiss:'Dismiss latest news',jump:'Go to latest updates',empty:'No updates yet.',toc:'Contents',intro:'About this site',images:'Image policy',fans:'Fan works',screens:'zeta screenshots',creator:'About the creator'},
 ko:{latest:'최신 소식',recent:'최신 업데이트',view:'전체 업데이트 보기',history:'업데이트 기록',filter:'카테고리',all:'전체',cast:'캐릭터',world:'세계관',music:'음악',site:'사이트',dismiss:'최신 소식 닫기',jump:'최신 업데이트로 이동',empty:'업데이트 소식이 없습니다.',toc:'사이트 안내 목차',intro:'사이트 소개',images:'이미지 이용 안내',fans:'2차 창작·팬아트',screens:'zeta 대화 스크린샷',creator:'제작자 소개'}
};
const lang=()=>window.CAST_LANGUAGE?.language||document.documentElement.lang||'ja';
const word=k=>(copy[lang()]||copy.ja)[k]||k;
const title=(entry,l=lang())=>typeof entry.title==='string'?(window.CAST_LOCALIZATION?.localized(entry,'title',l)??entry.title):String(entry.title?.[l]||entry.title?.ja||entry.title?.en||'');
const normalize=items=>Array.isArray(items)?items.filter(e=>e&&e.published!==false&&typeof e.id==='string'&&e.id&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&title(e,'ja').trim()).map(e=>({...e,category:cats.includes(e.category)&&e.category!=='all'?e.category:'site'})).sort((a,b)=>b.date.localeCompare(a.date)):[];
const keyOf=e=>e?JSON.stringify([e.id,e.version??null]):'';
const normalizeKey=value=>{try{const k=JSON.parse(value);return Array.isArray(k)&&k.length===3?JSON.stringify([k[0],k[2]]):value}catch{return value}};
const shouldShow=(latest,dismissed)=>!!latest&&keyOf(latest)!==normalizeKey(dismissed);
const $=id=>document.getElementById(id);
let fallback=window.CAST_SITE_CONTENT?.fallbackNews()||[],supplied=null,entries=[],filter='all',dismissed='',preview=false,previewDismissed='';
try{dismissed=localStorage.getItem(KEY)||''}catch{}
const noMotion=()=>document.body.classList.contains('no-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches;
function dismiss(){
 if(!entries[0])return;
 if(preview)previewDismissed=keyOf(entries[0]);else{dismissed=keyOf(entries[0]);try{localStorage.setItem(KEY,dismissed)}catch{}}
 renderNotice();
}
function renderNotice(){
 const n=$('castNewsNotice'),latest=entries[0];
 if(!n)return;
 const boot=$('castBoot');
 n.hidden=!!(boot&&!boot.hidden)||!shouldShow(latest,preview?previewDismissed:dismissed);
 if(latest){$('castNewsNoticeText').textContent=title(latest);$('castNewsJump').title=title(latest)}
}
function row(entry){
 const item=document.createElement('div');item.className='cs-news-row';
 const date=document.createElement('time');date.dateTime=entry.date;date.textContent=entry.date.replace(/-/g,'.');
 const cat=document.createElement('span');cat.className='cs-news-category';cat.textContent=word(entry.category);
 const msg=document.createElement('p');msg.textContent=title(entry);
 item.append(date,cat,msg);return item;
}
function list(id,items){
 const el=$(id);if(!el)return;
 if(items.length){el.replaceChildren(...items.map(row));return}
 const empty=document.createElement('p');empty.className='cs-news-empty';empty.textContent=word('empty');el.replaceChildren(empty);
}
function render(){
 entries=normalize(supplied===null?fallback:supplied);
 for(const el of document.querySelectorAll('[data-cs-news-copy]')) el.textContent=word(el.dataset.csNewsCopy);
 for(const el of document.querySelectorAll('[data-cs-news-label]'))el.setAttribute('aria-label',word(el.dataset.csNewsLabel));
 for(const el of document.querySelectorAll('[data-cs-news-filter]'))el.setAttribute('aria-pressed',String(el.dataset.csNewsFilter===filter));
 const section=$('castLatestNews');if(section)section.hidden=!entries.length;
 list('castNewsRecent',entries.slice(0,3));
 list('castNewsArchive',filter==='all'?entries:entries.filter(e=>e.category===filter));
 renderNotice();
}
function setEntries(items,{draft=false}={}){if(draft&&!preview)previewDismissed='';preview=draft;supplied=Array.isArray(items)?items:null;render()}
function openArchive(){filter='all';render();const sc=$('castNewsScroll');if(sc)sc.scrollTop=0}
function scrollTop(){window.scrollTo({top:0,behavior:noMotion()?'instant':'smooth'})}
function init(){
 $('castNewsDismiss')?.addEventListener('click',dismiss);
 $('castNewsJump')?.addEventListener('click',()=>$('castLatestNews')?.scrollIntoView({block:'start',behavior:noMotion()?'instant':'smooth'}));
 $('castNewsFilters')?.addEventListener('click',e=>{const btn=e.target.closest('[data-cs-news-filter]');if(btn&&cats.includes(btn.dataset.csNewsFilter)){filter=btn.dataset.csNewsFilter;render()}});
 const boot=$('castBoot');if(boot)new MutationObserver(renderNotice).observe(boot,{attributes:true,attributeFilter:['hidden']});
 new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 window.addEventListener('storage',e=>{if(e.key===KEY){dismissed=e.newValue||'';renderNotice()}});
 const toc=$('castAboutToc'),small=matchMedia('(max-width:800px)');
 if(toc){const resize=()=>{toc.open=!small.matches};resize();small.addEventListener('change',resize);
 toc.addEventListener('click',e=>{const b=e.target.closest('[data-cs-about-target]');if(!b)return;
 const dest=$(b.dataset.csAboutTarget),sc=$('castAboutScroll');if(!dest||!sc)return;
 if(small.matches)toc.open=false;
 requestAnimationFrame(()=>sc.scrollTo({top:sc.scrollTop+dest.getBoundingClientRect().top-sc.getBoundingClientRect().top-20,behavior:noMotion()?'instant':'smooth'}));
 for(const item of toc.querySelectorAll('button'))item.classList.toggle('current',item===b);
 });}
 render();
 if(!fallback.length)fetch('content/news.json?v=1.0.0',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('news unavailable');return r.json()}).then(items=>{fallback=normalize(items);render()}).catch(()=>{});
}
window.CAST_NEWS={setEntries,openArchive,scrollTop,render,shouldShow,keyOf,normalize};
init();
})();

