/* Approved ABOUT Study 01: presentation only. Live published policy remains authoritative. */
(()=>{
"use strict";
const labels={
 ja:{intro:'このサイトについて',images:'画像について',fans:'二次創作・ファンアート',screens:'zetaのトークスクショ',creator:'作者について',subtitle:'サイト案内 / WELCOME TO THE SIGNAL.',toc:'目次',mobileToc:'サイト案内の目次',hashtag:'ファンアート、zetaのトークスクショ、感想など、mazimuriの作品にまつわる投稿を受信中！',creatorNote:'作品の感想やファンアートも大歓迎。気軽に見せてね！',terms:'zetaの利用規約を確認する',community:'作品の投稿共有用ハッシュタグ',copy:'共通投稿タグをコピー',search:'Xで共通投稿タグを検索'},
 en:{intro:'About this site',images:'Image policy',fans:'Fan works & fan art',screens:'zeta chat screenshots',creator:'About the creator',subtitle:'Site guide / WELCOME TO THE SIGNAL.',toc:'Contents',mobileToc:'Site guide contents',hashtag:"Receiving fan art, zeta chat screenshots, thoughts, and other posts about mazimuri's work!",creatorNote:'Thoughts and fan art are always welcome. Feel free to share!',terms:"Read zeta’s terms",community:'Community hashtag',copy:'Copy community hashtag',search:'Search the community hashtag on X'},
 ko:{intro:'사이트 소개',images:'이미지 이용 안내',fans:'2차 창작 · 팬아트',screens:'zeta 대화 스크린샷',creator:'제작자 소개',subtitle:'사이트 안내 / WELCOME TO THE SIGNAL.',toc:'목차',mobileToc:'사이트 안내 목차',hashtag:'팬아트, zeta 대화 스크린샷, 감상 등 mazimuri의 작품에 관한 게시물을 수신 중!',creatorNote:'감상과 팬아트도 대환영! 부담 없이 보여 주세요!',terms:'zeta 이용약관 확인',community:'작품 공유용 해시태그',copy:'공통 게시물 태그 복사',search:'X에서 공통 게시물 태그 검색'}
};
const lang=()=>window.CAST_LANGUAGE?.language||document.documentElement.lang||'ja';
const $=id=>document.getElementById(id);
const panel=$('aboutPanel'),sc=$('castAboutScroll');
if(!panel||!sc||!sc.querySelector('.as-page'))return;
const content=window.CAST_SITE_CONTENT;
let currentSite=null;
function makeList(list,values){
 list.replaceChildren(...values.map(value=>{const li=document.createElement('li');li.textContent=value;return li}));
}
function title(el,mark,caption){
 const icon=document.createElement('span');icon.setAttribute('aria-hidden','true');icon.textContent=mark;
 el.replaceChildren(icon,document.createTextNode(caption));
}
function formatPolicy(kind,sourceId,cardId){
 const source=$(sourceId),card=$(cardId);
 const data=content.displayPolicy(currentSite,kind,lang())||content.match(kind,source.textContent);
 if(!data){source.hidden=false;card.hidden=true;return}
 const lead=card.querySelector('p'),note=card.querySelector('.as-policy-note');
 lead.textContent=data.lead;lead.hidden=!data.lead.trim();
 note.textContent=data.note;note.hidden=!data.note.trim();
 const allowed=card.querySelector('.as-allowed'),prohibited=card.querySelector('.as-prohibited');
 title(allowed.querySelector('.as-policy-title'),'✓',data.allowedTitle);
 title(prohibited.querySelector('.as-policy-title'),'×',data.prohibitedTitle);
 makeList(allowed.querySelector('ul'),data.allowed);
 makeList(prohibited.querySelector('ul'),data.prohibited);
 allowed.hidden=!data.allowed.length;prohibited.hidden=!data.prohibited.length;
 const grid=card.querySelector('.as-policy-grid');grid.hidden=allowed.hidden&&prohibited.hidden;
 grid.style.display=grid.hidden?'none':'';
 grid.style.gridTemplateColumns=allowed.hidden!==prohibited.hidden?'1fr':'';
 card.hidden=false;source.hidden=true;
}
function localize(){
 const copy=labels[lang()]||labels.ja;
 for(const el of sc.querySelectorAll('[data-as-copy]')){
  const label=copy[el.dataset.asCopy];
  if(typeof label==='string'&&el.textContent!==label)el.textContent=label;
 }
 for(const el of sc.querySelectorAll('[data-as-aria]')){
  const label=copy[el.dataset.asAria];
  if(typeof label==='string'&&el.getAttribute('aria-label')!==label)el.setAttribute('aria-label',label);
 }
 formatPolicy('imagePolicy','aboutImages','asImageCard');
 formatPolicy('fanPolicy','aboutFans','asFanCard');
}
const buttons=[...sc.querySelectorAll('[data-as-target]')];
const sections=[...sc.querySelectorAll('.as-article section[id]')];
let queued=false;
function updateCurrent(){
 queued=false;if(!panel.classList.contains('open'))return;
 const rect=sc.getBoundingClientRect();
 let current=sections[0].id;
 for(const section of sections){if(section.getBoundingClientRect().top<=rect.top+sc.clientHeight*.28)current=section.id}
 if(sc.scrollTop+sc.clientHeight>=sc.scrollHeight-3)current=sections.at(-1).id;
 for(const b of buttons){
  const yes=b.dataset.asTarget===current;b.classList.toggle('as-is-current',yes);
  if(yes)b.setAttribute('aria-current','location');else b.removeAttribute('aria-current');
 }
}
function queueCurrent(){if(!queued){queued=true;requestAnimationFrame(updateCurrent)}}
function noMotion(){return document.body.classList.contains('no-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches}
for(const b of buttons)b.addEventListener('click',()=>{
 const section=$(b.dataset.asTarget);if(!section)return;
 // The existing directory is the scroll container. Keep the public URL at #about.
 const top=sc.scrollTop+section.getBoundingClientRect().top-sc.getBoundingClientRect().top-24;
 sc.scrollTo({top:Math.max(0,top),behavior:noMotion()?'instant':'smooth'});
});
sc.addEventListener('scroll',queueCurrent,{passive:true});
window.addEventListener('resize',queueCurrent,{passive:true});
const observer=new MutationObserver(()=>{localize();queueCurrent()});
for(const id of ['aboutImages','aboutFans'])observer.observe($(id),{childList:true,characterData:true,subtree:true});
observer.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
new MutationObserver(queueCurrent).observe(panel,{attributes:true,attributeFilter:['class']});
window.CAST_ABOUT_STUDY={setSite(site){currentSite=site;localize();queueCurrent()}};
 currentSite=window.CAST_PUBLIC?.getSoundContext()?.doc?.site||null;
 localize();queueCurrent();
})();

