/* CAST // SIGNAL — shared policy fields and initial update history. */
(()=>{
'use strict';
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
const seedNews=[
  {
    "id": "2026-12-21-about-news",
    "date": "2026-12-21",
    "category": "site",
    "title": {
      "ja": "サイト案内をリニューアルし、更新情報を追加しました。",
      "en": "The site guide has been redesigned and a news section added.",
      "ko": "사이트 안내를 개편하고 업데이트 소식을 추가했습니다."
    }
  },
  {
    "id": "2026-12-18-theme-tips",
    "date": "2026-12-18",
    "category": "music",
    "title": {
      "ja": "テーマ曲ボタンの操作説明が言語切替に対応しました。",
      "en": "Theme song button tooltips now follow the selected language.",
      "ko": "테마곡 버튼의 조작 안내가 언어 전환을 지원합니다."
    }
  },
  {
    "id": "2026-12-18-localization",
    "date": "2026-12-18",
    "category": "site",
    "title": {
      "ja": "サイトが日本語・英語・韓国語の表示に対応しました。",
      "en": "The site now supports Japanese, English, and Korean.",
      "ko": "사이트가 일본어, 영어, 한국어 표시를 지원합니다."
    }
  }
];
const kinds=['imagePolicy','fanPolicy'];
const parts=[['Lead','説明文','lead'],['Allowed','OK / 許可していること','allowed'],['Prohibited','NG / 禁止事項','prohibited'],['Note','補足・注意事項','note']];
const norm=x=>String(x??'').normalize('NFC').replace(/\s+/g,' ').trim();
const legacyFaHint='投稿するときは専用FAタグ（設定している場合）を使ってもらえると嬉しいです。';
function source(site,kind){return String(site?.[kind]??'').replace(kind==='fanPolicy'?legacyFaHint:'\0','').trim()}
function match(kind,value,lang){const records=policies[kind];if(!records)return null;return lang?(norm(records[lang]?.source)===norm(value)?records[lang]:null):Object.values(records).find(r=>norm(r.source)===norm(value))||null}
const active=(site,kind)=>site?.[kind+'Mode']==='cards';
const split=value=>String(value??'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
function values(record){return Object.fromEntries(parts.map(([suffix,label,key])=>[suffix,Array.isArray(record?.[key])?record[key].join('\n'):String(record?.[key]??'')]))}
function policyFields(site,kind){return active(site,kind)?Object.fromEntries(parts.map(([suffix])=>[suffix,String(site[kind+suffix]??'')])):values(match(kind,source(site,kind),'ja'))}
function enablePolicy(site,kind){
 if(!kinds.includes(kind)||active(site,kind))return;
 const old=source(site,kind),record=match(kind,old,'ja'),L=window.CAST_LOCALIZATION;
 const v=record?values(record):{Lead:old,Allowed:'',Prohibited:'',Note:''};
 for(const [suffix] of parts)site[kind+suffix]=v[suffix];
 // Seed only verified translations; unknown legacy wording is never reclassified.
 for(const lang of ['en','ko']){
  const translated=L?.localized(site,kind,lang);
  if(!translated||norm(translated)===norm(site[kind]))continue;
  const matching=match(kind,translated,lang);
  const tv=record?(matching?values(matching):null):{Lead:translated};
  if(tv)for(const [suffix] of parts){const field=kind+suffix;if(site[field]&&tv[suffix])L.write({record:site,field,source:site[field]},lang,tv[suffix])}
 }
 site[kind+'Mode']='cards';
}
function displayPolicy(site,kind,lang){
 if(!active(site,kind))return null;
 const fixed=policies[kind][lang]||policies[kind].ja,v=policyFields(site,kind);
 return {lead:v.Lead,allowed:split(v.Allowed),prohibited:split(v.Prohibited),note:v.Note,allowedTitle:fixed.allowedTitle,prohibitedTitle:fixed.prohibitedTitle};
}
const fallbackNews=()=>JSON.parse(JSON.stringify(seedNews));
function editableNews(site){
 const list=Array.isArray(site.news)?site.news:fallbackNews();
 return list.map(item=>{
  if(typeof item.title==='string')return item;
  const original=item.title||{},entry={...item,title:String(original.ja||original.en||original.ko||'')};
  for(const lang of ['en','ko'])if(original[lang])window.CAST_LOCALIZATION.write({record:entry,field:'title',source:entry.title},lang,original[lang]);
  return entry;
 });
}
function ensureNews(site){if(!Array.isArray(site.news)||site.news.some(item=>typeof item.title!=='string'))site.news=editableNews(site);return site.news}
function validNews(item){return !!item&&typeof item.id==='string'&&!!item.id&&/^\d{4}-\d{2}-\d{2}$/.test(item.date)&&!!String(typeof item.title==='string'?item.title:item.title?.ja||item.title?.en||'').trim()}
window.CAST_SITE_CONTENT={kinds,parts,source,match,active,split,policyFields,enablePolicy,displayPolicy,fallbackNews,editableNews,ensureNews,validNews};
})();
