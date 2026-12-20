/* Approved ABOUT Study 01: presentation only. Live published policy remains authoritative. */
(()=>{
"use strict";
const policies={
  "imagePolicy": {
    "ja": {
      "lead": "当サイトの掲載画像は、非商用の個人的な鑑賞・保存の範囲であれば保存していただいて構いません。",
      "allowedTitle": "OK / 許可していること",
      "allowed": [
        "個人的な鑑賞",
        "非商用での個人保存"
      ],
      "prohibitedTitle": "NG / 禁止事項",
      "prohibited": [
        "画像の転載・再配布",
        "自作発言",
        "商用利用"
      ],
      "note": "分からないことがあったり、迷ったときはXにDMしてください。",
      "source": "当サイトの掲載画像は、非商用の個人的な鑑賞・保存の範囲であれば保存していただいて構いません。画像の転載・再配布、自作発言、商用利用は全面禁止です。分からないことがあったり、迷ったときはXにDMしてください。"
    },
    "en": {
      "lead": "You may save images posted on this site for noncommercial, personal viewing and storage.",
      "allowedTitle": "OK / Permitted",
      "allowed": [
        "Personal viewing",
        "Noncommercial personal storage"
      ],
      "prohibitedTitle": "NG / Prohibited",
      "prohibited": [
        "Reposting or redistribution",
        "Claiming the images as your own work",
        "Commercial use"
      ],
      "note": "If you have any questions or are unsure about something, please send me a DM on X.",
      "source": "You may save images posted on this site for noncommercial, personal viewing and storage. Reposting, redistribution, claiming the images as your own work, and commercial use are strictly prohibited. If you have any questions or are unsure about something, please send me a DM on X."
    },
    "ko": {
      "lead": "본 사이트에 게시된 이미지는 비상업적인 개인 감상 및 저장의 범위 내에서 저장하셔도 됩니다.",
      "allowedTitle": "OK / 허용 사항",
      "allowed": [
        "개인적인 감상",
        "비상업적인 개인 저장"
      ],
      "prohibitedTitle": "NG / 금지 사항",
      "prohibited": [
        "이미지의 무단 전재 및 재배포",
        "자작 발언",
        "상업적 이용"
      ],
      "note": "궁금한 점이 있거나 판단하기 어려운 경우 X로 DM을 보내 주세요.",
      "source": "본 사이트에 게시된 이미지는 비상업적인 개인 감상 및 저장의 범위 내에서 저장하셔도 됩니다. 이미지의 무단 전재, 재배포, 자작 발언 및 상업적 이용은 전면 금지합니다. 궁금한 점이 있거나 판단하기 어려운 경우 X로 DM을 보내 주세요."
    }
  },
  "fanPolicy": {
    "ja": {
      "lead": "キャラクターのFA・二次創作・感想など大歓迎！",
      "allowedTitle": "OK / 個人・非営利利用",
      "allowed": [
        "夢絵・夢小説・動画",
        "個人の範囲でのグッズ制作"
      ],
      "prohibitedTitle": "NG / 禁止事項",
      "prohibited": [
        "商用利用"
      ],
      "note": "公開する際は、適切なタグ・注意書きをしてください。また、作者名や原作リンクなどで出典の明記をお願いします。",
      "source": "キャラクターのFA・二次創作・感想など大歓迎！夢絵・夢小説・動画・個人の範囲でのグッズ制作も許可していますが、商用利用は全面禁止です。個人利用・非営利の範囲のみOK。\n公開する際は、適切なタグ・注意書きをしてください。また、作者名や原作リンクなどで出展の明記をお願いします。"
    },
    "en": {
      "lead": "Fan art, fan works and impressions of the characters are very welcome!",
      "allowedTitle": "OK / Personal, noncommercial use",
      "allowed": [
        "Self-insert illustrations, fiction and videos",
        "Merchandise made for personal use"
      ],
      "prohibitedTitle": "NG / Prohibited",
      "prohibited": [
        "Commercial use"
      ],
      "note": "When posting publicly, please use appropriate tags and content notices. Please also clearly credit the source, such as the creator's name or a link to the original work.",
      "source": "Fan art, fan works and impressions of the characters are very welcome! Self-insert illustrations and fiction, videos, and merchandise made for personal use are also permitted, but all commercial use is strictly prohibited. Personal, noncommercial use only.\nWhen posting publicly, please use appropriate tags and content notices. Please also clearly credit the source, such as the creator's name or a link to the original work."
    },
    "ko": {
      "lead": "캐릭터의 팬아트, 2차 창작, 감상 등은 대환영입니다!",
      "allowedTitle": "OK / 개인·비영리 이용",
      "allowed": [
        "드림 그림·드림 소설·영상",
        "개인적인 범위의 굿즈 제작"
      ],
      "prohibitedTitle": "NG / 금지 사항",
      "prohibited": [
        "상업적 이용"
      ],
      "note": "공개할 때에는 적절한 태그와 주의 문구를 붙여 주세요. 또한 작가명이나 원작 링크 등을 통해 출처를 명시해 주세요.",
      "source": "캐릭터의 팬아트, 2차 창작, 감상 등은 대환영입니다! 드림 그림, 드림 소설, 영상, 개인적인 범위의 굿즈 제작도 허용하지만 상업적 이용은 전면 금지합니다. 개인 이용 및 비영리 범위에서만 허용됩니다.\n공개할 때에는 적절한 태그와 주의 문구를 붙여 주세요. 또한 작가명이나 원작 링크 등을 통해 출처를 명시해 주세요."
    }
  }
};
const labels={
 ja:{intro:'このサイトについて',images:'画像について',fans:'二次創作・ファンアート',screens:'zetaのトークスクショ',creator:'作者について',subtitle:'サイト案内 / WELCOME TO THE SIGNAL.',toc:'目次',mobileToc:'サイト案内の目次',hashtag:'ファンアート、zetaのトークスクショ、感想など、mazimuriの作品にまつわる投稿を受信中！',creatorNote:'作品の感想やファンアートも大歓迎。気軽に見せてね！',terms:'zetaの利用規約を確認する',community:'作品の投稿共有用ハッシュタグ',copy:'共通投稿タグをコピー',search:'Xで共通投稿タグを検索'},
 en:{intro:'About this site',images:'Image policy',fans:'Fan works & fan art',screens:'zeta chat screenshots',creator:'About the creator',subtitle:'Site guide / WELCOME TO THE SIGNAL.',toc:'Contents',mobileToc:'Site guide contents',hashtag:"Receiving fan art, zeta chat screenshots, thoughts, and other posts about mazimuri's work!",creatorNote:'Thoughts and fan art are always welcome. Feel free to share!',terms:"Read zeta’s terms",community:'Community hashtag',copy:'Copy community hashtag',search:'Search the community hashtag on X'},
 ko:{intro:'사이트 소개',images:'이미지 이용 안내',fans:'2차 창작 · 팬아트',screens:'zeta 대화 스크린샷',creator:'제작자 소개',subtitle:'사이트 안내 / WELCOME TO THE SIGNAL.',toc:'목차',mobileToc:'사이트 안내 목차',hashtag:'팬아트, zeta 대화 스크린샷, 감상 등 mazimuri의 작품에 관한 게시물을 수신 중!',creatorNote:'감상과 팬아트도 대환영! 부담 없이 보여 주세요!',terms:'zeta 이용약관 확인',community:'작품 공유용 해시태그',copy:'공통 게시물 태그 복사',search:'X에서 공통 게시물 태그 검색'}
};
const lang=()=>window.CAST_LANGUAGE?.language||document.documentElement.lang||'ja';
const $=id=>document.getElementById(id);
const panel=$('aboutPanel'),sc=$('castAboutScroll');
if(!panel||!sc||!sc.querySelector('.as-page'))return;
const norm=text=>String(text??'').normalize('NFC').replace(/\s+/g,' ').trim();
function matchPolicy(kind,source){
 // Only restructure the precise, already verified published policy. Any edit in
 // the control room that changes the policy immediately falls back to its live
 // text (never silently apply an obsolete permission or prohibition).
 const records=policies[kind];
 if(!records)return null;
 return Object.values(records).find(r=>norm(r.source)===norm(source))||null;
}
function makeList(list,values){
 list.replaceChildren(...values.map(value=>{const li=document.createElement('li');li.textContent=value;return li}));
}
function title(el,mark,caption){
 const icon=document.createElement('span');icon.setAttribute('aria-hidden','true');icon.textContent=mark;
 el.replaceChildren(icon,document.createTextNode(caption));
}
function formatPolicy(kind,sourceId,cardId){
 const source=$(sourceId),card=$(cardId);
 const data=matchPolicy(kind,source.textContent);
 if(!data){source.hidden=false;card.hidden=true;return}
 card.querySelector('p').textContent=data.lead;
 card.querySelector('.as-policy-note').textContent=data.note;
 const allowed=card.querySelector('.as-allowed'),prohibited=card.querySelector('.as-prohibited');
 title(allowed.querySelector('.as-policy-title'),'✓',data.allowedTitle);
 title(prohibited.querySelector('.as-policy-title'),'×',data.prohibitedTitle);
 makeList(allowed.querySelector('ul'),data.allowed);
 makeList(prohibited.querySelector('ul'),data.prohibited);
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
localize();queueCurrent();
})();
