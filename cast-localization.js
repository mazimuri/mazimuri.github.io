/* GLOBAL SIGNAL / Localization workspace, phase 1.
   Text only; never modifies original content, IDs, URLs, media or routing.
   Store translations on the original record so moving list items is safe. */
(()=>{
'use strict';
const langs=['ko','en'], names={ko:'한국어 / KO',en:'English / EN'};
const schema={
 characters:{fields:[['name','名前'],['reading','検索用読み'],['aliases','別名・検索用'],['roleJa','TYPE'],['hook','キャッチコピー'],['quote','台詞'],['intro','人物紹介'],['species','種族'],['gender','性別'],['age','年齢'],['height','身長'],['personality','人物像']],lists:{fields:[['label','項目名'],['value','内容']],works:[['title','作品名']],links:[['label','リンク表示名']],gallery:[['caption','画像説明']],relationships:[['type','関係性'],['detail','関係性の説明']]}},
 worlds:{fields:[['title','WORLD名'],['subtitle','副題'],['category','ジャンル'],['cardTeaser','短い紹介'],['summary','世界観紹介']],lists:{stories:[['label','区分'],['title','作品名'],['description','作品紹介']],gallery:[['caption','画像説明']]}},
 tags:{fields:[['label','タグ名']],lists:{}},
 news:{fields:[['title','更新内容']],lists:{}},
 site:{fields:[['title','ABOUT見出し'],['intro','サイト紹介'],['imagePolicy','画像利用案内'],['fanPolicy','二次創作案内'],['screenshotPolicy','スクショ案内']],lists:{}}
};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const text=v=>typeof v==='string'||typeof v==='number'?String(v):'';
const plain=o=>o&&typeof o==='object'&&!Array.isArray(o);
const hash=s=>{let h=2166136261,g=0x9e3779b9;for(let i=0;i<s.length;i++){const n=s.charCodeAt(i);h=Math.imul(h^n,16777619);g=Math.imul(g^n,2246822519)}return s.length+':'+(h>>>0).toString(16)+':'+(g>>>0).toString(16)};
const key=p=>JSON.stringify(p);
function enumerate(doc){
 const out=[];
 for(const [group,sc] of Object.entries(schema)){
  const records=group==='site'?[doc.site]:group==='news'?(Array.isArray(doc.site?.news)?doc.site.news:[]):(Array.isArray(doc[group])?doc[group]:[]);
  for(const record of records){
   if(!plain(record)||group!=='site'&&typeof record.id!=='string')continue;
   const id=group==='site'?'site':record.id,label=text(record.name||record.title||record.label)||id;
   const add=(obj,path,defs,section='')=>{
    if(!plain(obj))return;
    for(const [field,title] of defs){
     const source=text(obj[field]);if(!source.trim())continue;
     const address=[group,id,...path,field];
     out.push({group,id,label,record:obj,field,source,path:address,title:section?section+' / '+title:title,context:section,entryKey:key(address)});
    }
   };
   let defs=sc.fields;
   if(group==='site'){
    const C=window.CAST_SITE_CONTENT;
    if(C)for(const kind of C.kinds)if(C.active(record,kind)){
     const label=kind==='imagePolicy'?'画像利用':'二次創作';
     defs=defs.filter(([field])=>field!==kind).concat(C.parts.map(([suffix,title])=>[kind+suffix,label+' / '+title]));
    }
   }
   add(record,[],defs);
   for(const [list,defs] of Object.entries(sc.lists)){
    if(!Array.isArray(record[list]))continue;
    record[list].forEach((obj,i)=>add(obj,[list,i],defs,list.toUpperCase()+' '+String(i+1).padStart(2,'0')));
   }
  }
 }
 return out;
}
function saved(e,lang){
 const v=e.record.i18n?.[lang]?.[e.field];
 return plain(v)&&typeof v.text==='string'&&v.text.trim()?{value:v.text,status:v.source===hash(e.source)?'done':'stale'}:{value:'',status:'empty'};
}
function write(e,lang,value){
 if(!langs.includes(lang)||typeof value!=='string'||value.length>20000)throw Error('翻訳データの形式・長さが不正です');
 const r=e.record;
 if(!value.trim()){
  if(plain(r.i18n?.[lang])){delete r.i18n[lang][e.field];if(!Object.keys(r.i18n[lang]).length)delete r.i18n[lang];if(!Object.keys(r.i18n).length)delete r.i18n}
  return;
 }
 if(!plain(r.i18n))r.i18n={};
 if(!plain(r.i18n[lang]))r.i18n[lang]={};
 r.i18n[lang][e.field]={text:value,source:hash(e.source)};
}
function localized(record,field,lang){
 const source=text(record?.[field]);if(!langs.includes(lang)||!plain(record))return source;
 const v=saved({record,field,source},lang);return v.status==='done'?v.value:source;
}
function resolveLanguage(explicit,stored,browser=[]){
 const pick=v=>{const l=String(v||'').toLowerCase().split(/[-_]/)[0];return ['ja',...langs].includes(l)?l:null};
 return pick(explicit)||pick(stored)||Array.from(browser||[]).map(pick).find(Boolean)||'en';
}
function bundle(doc,lang,onlyPending=false){
 if(!langs.includes(lang))throw Error('言語が不正です');
 return {format:'cast-localization-v1',language:lang,entries:enumerate(doc).filter(e=>!onlyPending||saved(e,lang).status!=='done').map(e=>({path:e.path,context:e.label+' / '+e.title,source:e.source,translation:saved(e,lang).status==='done'?saved(e,lang).value:''}))};
}
function importBundle(doc,raw,lang){
 const data=typeof raw==='string'?JSON.parse(raw):raw;
 if(!plain(data)||data.format!=='cast-localization-v1'||data.language!==lang||!langs.includes(lang)||!Array.isArray(data.entries))throw Error('形式または言語が一致しません');
 const map=new Map(enumerate(doc).map(e=>[e.entryKey,e])),seen=new Set(),writes=[];
 for(const item of data.entries){
  if(!plain(item)||!Array.isArray(item.path)||typeof item.source!=='string'||typeof item.translation!=='string'||item.translation.length>20000)throw Error('翻訳項目の形式が不正です');
  const k=key(item.path),e=map.get(k);
  if(seen.has(k))throw Error('重複した翻訳項目があります');seen.add(k);
  if(!item.translation.trim())continue;
  if(!e||e.source!==item.source)throw Error('原文または項目順が変更されています。最新のJSONを書き出してください。 '+String(item.context||''));
  writes.push([e,item.translation]);
 }
 for(const [e,v] of writes)write(e,lang,v);
 return writes.length;
}
let language='ko',group='characters',entity='',show='all',notice='';
const groups={characters:'CHARACTERS',worlds:'WORLDS',tags:'TAGS',site:'ABOUT',news:'NEWS / 更新情報'};
function render(doc){
 const all=enumerate(doc), list=all.filter(e=>e.group===group);
 const entities=[...new Map(list.map(e=>[e.id,e.label])).entries()];
 if(!entities.some(([id])=>id===entity))entity=entities[0]?.[0]||'';
 const current=list.filter(e=>e.id===entity),visible=current.filter(e=>show==='all'||saved(e,language).status!=='done');
 const stats=lang=>{const counts={done:0,stale:0,empty:0};for(const e of all)counts[saved(e,lang).status]++;return counts};
 const status={done:'翻訳済み',stale:'原文更新・要確認',empty:'未翻訳'};
 return '<div id="cl-root"><div class="cl-head"><div><div class="admin-kicker">09 / GLOBAL SIGNAL</div><h2>LOCALIZATION.</h2><p>日本語を原文として、韓国語・英語を別々に保存します。保存した翻訳はサイト公開後に各言語へ反映されます。未翻訳・原文変更時は日本語を表示します。</p></div></div>'+
 '<div class="cl-overview">'+langs.map(l=>{const s=stats(l),pct=all.length?Math.round(s.done/all.length*100):0;return '<button type="button" data-cl-lang="'+l+'" class="cl-language'+(l===language?' active':'')+'" aria-pressed="'+(l===language)+'"><small>'+names[l]+'</small><strong>'+pct+'%</strong><span data-cl-stat="'+l+'">'+s.done+' / '+all.length+' 項目　|　要確認 '+s.stale+'</span><i><b style="width:'+pct+'%"></b></i></button>'}).join('')+'</div>'+
 '<section class="form-section"><div class="cl-filter">'+Object.entries(groups).map(([g,label])=>'<button type="button" data-cl-group="'+g+'" class="'+(g===group?'active':'')+'">'+label+'</button>').join('')+'</div><div class="cl-toolbar"><label>対象<select data-cl-entity aria-label="翻訳対象">'+entities.map(([id,label])=>'<option value="'+esc(id)+'"'+(id===entity?' selected':'')+'>'+esc(label)+'</option>').join('')+'</select></label><label>表示<select data-cl-show><option value="all"'+(show==='all'?' selected':'')+'>すべて</option><option value="pending"'+(show==='pending'?' selected':'')+'>未翻訳・要確認</option></select></label></div>'+
 '<div class="cl-columns"><small>JA / 日本語原文</small><small>'+names[language]+'</small></div>'+
 (visible.length?visible.map(e=>{const v=saved(e,language);return '<div class="cl-row"><div class="cl-row-head"><strong>'+esc(e.title)+'</strong><span data-cl-status="'+esc(e.entryKey)+'" class="cl-status '+v.status+'">'+status[v.status]+'</span></div><div class="cl-columns"><div class="cl-source" lang="ja">'+esc(e.source)+'</div><textarea data-cl-edit="'+esc(e.entryKey)+'" lang="'+language+'" maxlength="20000" rows="'+Math.max(2,Math.min(8,Math.ceil(e.source.length/36)))+'" aria-label="'+esc(e.label+' '+e.title+' '+names[language])+'" placeholder="翻訳を入力">'+esc(v.value)+'</textarea></div></div>'}).join(''):'<p class="hint">表示対象の項目がありません。</p>')+'</section>'+
 '<section class="form-section"><h3>BATCH TRANSLATION / 一括翻訳</h3><p class="hint">選択中の言語で全キャラ・WORLD・タグ・ABOUT・NEWSの翻訳用JSONを書き出します。翻訳後のJSONを貼り付けると、翻訳項目だけを反映します。空欄は上書きせず、原文が変わった項目があれば全体を中止します。</p><div class="cl-filter"><button type="button" data-cl-export="pending">未翻訳・要確認を書き出す</button><button type="button" data-cl-export="all">全項目を書き出す</button></div><textarea id="cl-import" aria-label="翻訳JSON" rows="6" placeholder="翻訳済みJSONを貼り付け"></textarea><button type="button" data-cl-import>翻訳を下書きへ反映</button><p id="cl-notice" role="status">'+esc(notice)+'</p></section></div>';
}
function bind({getDoc,save,rerender}){
 const root=document.getElementById('cl-root');if(!root)return;
 const currentMap=()=>new Map(enumerate(getDoc()).map(e=>[e.entryKey,e]));
 const refreshStats=()=>{
  const entries=enumerate(getDoc());for(const l of langs){const done=entries.filter(e=>saved(e,l).status==='done').length,stale=entries.filter(e=>saved(e,l).status==='stale').length,pct=entries.length?Math.round(done/entries.length*100):0;const el=root.querySelector('[data-cl-stat="'+l+'"]');if(el){el.textContent=done+' / '+entries.length+' 項目　|　要確認 '+stale;el.parentElement.querySelector('strong').textContent=pct+'%';el.parentElement.querySelector('i b').style.width=pct+'%'}}
 };
 root.addEventListener('input',e=>{
  const id=e.target.dataset.clEdit;if(id===undefined)return;const entry=currentMap().get(id);if(!entry)return;
  write(entry,language,e.target.value);const v=saved(entry,language),label=e.target.closest('.cl-row').querySelector('.cl-status');label.className='cl-status '+v.status;label.textContent=v.status==='done'?'翻訳済み':v.status==='stale'?'原文更新・要確認':'未翻訳';refreshStats();save('翻訳を下書きに保存しました');
 });
 root.addEventListener('change',e=>{if(e.target.hasAttribute('data-cl-entity')){entity=e.target.value;rerender()}else if(e.target.hasAttribute('data-cl-show')){show=e.target.value;rerender()}});
 root.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.clLang){language=b.dataset.clLang;notice='';rerender();return}
  if(b.dataset.clGroup){group=b.dataset.clGroup;entity='';rerender();return}
  if(b.dataset.clExport){const data=bundle(getDoc(),language,b.dataset.clExport==='pending'),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='cast-signal-'+language+'-translations.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);return}
  if(b.hasAttribute('data-cl-import')){
   try{const raw=root.querySelector('#cl-import').value;if(!raw.trim())throw Error('翻訳済みJSONを入力してください');if(!confirm('翻訳項目だけを下書きに反映します。日本語原文・画像・URLは変更しません。よろしいですか？'))return;const n=importBundle(getDoc(),raw,language);notice=n+'件の翻訳を下書きに反映しました。';if(n)save('翻訳を下書きに保存しました');rerender()}catch(err){notice='反映できません：'+(err.message||String(err));root.querySelector('#cl-notice').textContent=notice}
  }
 });
}
window.CAST_LOCALIZATION={render,bind,enumerate,saved,write,localized,resolveLanguage,bundle,importBundle,selectGroup(g){if(groups[g]){group=g;entity='';show='all'}}};
})();
