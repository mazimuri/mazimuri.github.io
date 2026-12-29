window.CAST_DATA_READY.then(() => {
'use strict';
const api=window.CAST_DATA, pub=window.CAST_PUBLIC;
const $=id=>document.getElementById(id), $$=q=>[...document.querySelectorAll(q)];
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cleanColor=(x,fallback='#eafa42')=>/^#[0-9a-f]{6}$/i.test(x)?x:fallback;
const state={section:'dashboard',charId:null,worldId:null,tab:'basic',dragId:null,dragKind:null,saveTimer:null,cropMode:'choose',worldImageView:'select',worldImageSaveTimer:null,worldImageDrag:null};
// Same ORPHE approved FILE badge baseline as app.js. Saved personal values win.
const BADGE_DESKTOP_DEFAULT=Object.freeze({right:9.051756007393713,top:14.186685998241362});
const doc=()=>api.getDraft();
const selected=()=>doc().characters.find(c=>c.id===state.charId);
const world=()=>doc().worlds.find(w=>w.id===state.worldId);

function mainCastOf(d=doc()){return d.characters.find(c=>c.id===(d.site?.mainCastId||'orphe'))||d.characters.find(c=>c.id==='orphe')||d.characters.find(c=>c.published!==false)||d.characters[0]}
function appearanceRole(c,d=doc()){return mainCastOf(d)?.id===c.id?'main':c.featuredCast===true?'featured':'standard'}
function appearanceBadge(c,d){const role=appearanceRole(c,d);return role==='standard'?'':`<b class="admin-appearance-badge is-${role}">${role==='main'?'MAIN CAST':'FEATURED'}</b>`}
function featuredRate(site){const v=site?.featuredCastRate;return v==null||v===''||!Number.isFinite(Number(v))?35:Math.max(0,Math.min(100,Number(v)))}
function appearanceEditor(c){
 const role=appearanceRole(c),main=mainCastOf();
 const choices=[['main','MAIN CAST','初回訪問時に表示する看板キャラ（1人）'],['featured','FEATURED','再訪問時のピックアップ抽選対象'],['standard','STANDARD','通常のランダム探索対象']];
 return `<section class="form-section admin-appearance"><div class="admin-kicker">DISCOVERY CONTROL / EDITOR ONLY</div><h3>APPEARANCE PRIORITY / 登場優先度</h3><p class="hint">公開サイトにラベルは表示しません。公開操作で起動時の抽選に反映されます。</p><div class="appearance-options" role="group" aria-label="登場優先度">${choices.map(([id,title,desc])=>`<button type="button" class="appearance-option${role===id?' active':''}" data-action="appearance-role" data-role="${id}" aria-pressed="${role===id}" ${role==='main'&&id!=='main'?'disabled title="別のキャラをMAIN CASTに設定してください"':''}><span class="appearance-dot" aria-hidden="true"></span><span><strong>${title}</strong><small>${desc}</small></span></button>`).join('')}</div><p class="hint">${role==='main'?'看板を変更する場合は別のキャラでMAIN CASTを選択してください。':'現在のMAIN CAST：'+esc(main?.name||'未設定')}${c.published===false?' / 下書きキャラは公開するまで抽選されません。':''}</p></section>`;
}
function updateAppearance(c,role){
 if(!c||!['main','featured','standard'].includes(role))return;
 const d=doc(),old=mainCastOf(d);
 if(role!=='main'&&old?.id===c.id){notify('別のキャラをMAIN CASTに設定してください');return}
 if(role==='main'){
  d.site=d.site||{};
  d.site.mainCastId=c.id;
  if(old&&old.id!==c.id)old.featuredCast=false;
  c.featuredCast=false;
 }else c.featuredCast=role==='featured';
 persist('登場優先度を保存したよ');render();
}
function featuredSettings(t){
 const rate=featuredRate(t),d=doc(),main=mainCastOf(d);
 const count=d.characters.filter(c=>c.published!==false&&c.id!==main?.id&&c.featuredCast===true).length;
 return `<section class="form-section admin-appearance"><div class="admin-kicker">GLOBAL SETTINGS / EDITOR ONLY</div><h3>FEATURED CAST / ピックアップ抽選</h3><p class="hint">再訪問時のみ。発見済みでもFEATURED枠から抽選されます。残りは未発見優先の通常抽選。RANDOM SIGNALボタンには影響しません。</p><div class="featured-rate-head"><label for="featuredRate">FEATURED専用枠</label><strong id="featuredRateValue">${rate}%</strong>${btn('featured-reset','RESET','small')}</div><input id="featuredRate" class="featured-rate-input" type="range" min="0" max="100" step="1" data-featured-rate value="${rate}"><div class="featured-rate-track" aria-hidden="true"><i id="featuredRateFill" style="width:${rate}%"></i></div><div class="featured-rate-labels"><span>FEATURED / <b id="featuredRateLabel">${rate}%</b></span><span>DISCOVERY / <b id="discoveryRateLabel">${100-rate}%</b></span></div><p class="hint">公開対象のFEATURED指定：${count}人。対象がいないときは通常抽選。0%で優遇オフ。</p></section>`;
}
function setFeaturedRate(value){
 const d=doc();d.site=d.site||{};const rate=featuredRate({featuredCastRate:value});d.site.featuredCastRate=rate;
 if($('featuredRate'))$('featuredRate').value=String(rate);
 if($('featuredRateValue'))$('featuredRateValue').textContent=rate+'%';
 if($('featuredRateFill'))$('featuredRateFill').style.width=rate+'%';
 if($('featuredRateLabel'))$('featuredRateLabel').textContent=rate+'%';
 if($('discoveryRateLabel'))$('discoveryRateLabel').textContent=(100-rate)+'%';
 persist('ピックアップ抽選率を保存したよ');
}

const sortId=(arr,id,delta)=>{const idx=arr.findIndex(x=>x.id===id);const target=idx+delta;if(idx<0||target<0||target>=arr.length)return;[arr[idx],arr[target]]=[arr[target],arr[idx]]};
function persist(note='クラウドに保存済み'){$('adminStatus').textContent='● CLOUD DRAFT';const el=$('saveStatus');el.textContent='クラウド保存中…';api.saveDraft().then(ok=>{el.textContent=ok?note:'⚠ クラウド保存失敗。ネット接続・権限を確認してね';el.style.color=ok?'#b8cc98':'#ff9b82'});return true}
function notify(m){pub.toast(m)}
// Private references are durable; signed URLs live only on rendered image nodes.
function privateImageMarkup(html){
 return html.replace(/src="(private-image:published\/\d+-[0-9a-f-]{36}\.(?:webp|png|jpg|jpeg|gif))"/gi,'data-private-image="$1"')
 .replace(/src=&quot;(private-image:published\/\d+-[0-9a-f-]{36}\.(?:webp|png|jpg|jpeg|gif))&quot;/gi,'data-private-image=&quot;$1&quot;');
}
function resolvePrivateImages(root){
 for(const img of root.querySelectorAll('img[data-private-image]')){
  const ref=img.dataset.privateImage;
  if(img.dataset.privateLoading===ref)continue;
  img.dataset.privateLoading=ref;
  api.imagePreviewURL(ref).then(url=>{if(img.isConnected&&img.dataset.privateImage===ref){img.src=url;img.dataset.loadedPrivateRef=ref;img.removeAttribute('data-private-image');delete img.dataset.privateLoading}}).catch(e=>{if(img.isConnected&&img.dataset.privateImage===ref){img.alt='非公開画像を取得できません：'+(e.message||String(e));delete img.dataset.privateLoading}});
 }
}
function setEditorImage(img,value){
 if(api.isPrivateImage(value)){if(img.dataset.privateImage!==value){img.removeAttribute('src');img.dataset.privateImage=value;delete img.dataset.privateLoading}resolvePrivateImages(img.parentNode)}
 else{delete img.dataset.privateImage;delete img.dataset.privateLoading;delete img.dataset.loadedPrivateRef;img.src=value||''}
}
async function storeCompressedImage(file,maxSide){
 const data=await compress(file,maxSide);
 return api.storePrivateImage(await (await fetch(data)).blob());
}
function visible(on){$('admin').hidden=!on;document.body.classList.toggle('admin-open',on);document.body.style.overflow=on?'hidden':''}
function enter(){visible(true);render()}
function exit(){if(soundBusy||previewBusy)return;visible(false);pub.refresh('published')}
let previewBusy=false;
async function preview(id=state.section==='characters'?selected()?.id:null,panel=null){if(previewBusy||soundBusy)return;previewBusy=true;try{const snapshot=await api.previewDraft();visible(false);pub.refresh('draft',snapshot);if(panel){pub.openSection?.(panel)}else if(id&&snapshot.characters.some(c=>c.id===id))pub.openCharacter(id);notify('下書きプレビューです。ネットには公開されません')}catch(e){notify('下書きプレビューの準備に失敗：'+(e.message||String(e)))}finally{previewBusy=false}}
async function publish(){
 if(soundBusy||previewBusy){notify('素材の登録・プレビュー処理が完了してから公開してください');return}
 if(Array.isArray(doc().site?.news)&&doc().site.news.some(e=>e.published!==false&&!C.validNews(e))){setSection('news');notify('公開対象の更新情報に日付または内容の未入力があります。入力するか非公開にしてください。');return}
 const yes=confirm('公開するキャラクター・WORLD・サイト案内・更新情報を確認しましたか？\n\n公開用データをSupabaseに保存し、公開サイトから実際に読み取れることまで確認します。HTML/CSSの変更やGitHubへの自動アップロードは行いません。');
 if(!yes)return;
 const button=$('adminPublish');button.disabled=true;
 const panel=$('adminContent');panel.inert=true;
 let verified=false;
 $('adminStatus').textContent='● PUBLISHING…';
 try{
  if(!(await api.publish()))throw Error(api.getLastError?.()||'公開できませんでした');
  verified=true;visible(false);pub.refresh('published');
  const live=api.getPublished();const characterCount=live.characters?.length??0;const worldCount=live.worlds?.length??0;
  notify(`公開サイトからの読み取り確認済み：キャラ${characterCount}人／WORLD${worldCount}件。公開中のタブも自動更新を試みます`);
 }catch(e){
  const message=e.message||String(e);
  $('saveStatus').textContent='⚠ 公開の確認が必要：'+message;
  $('saveStatus').style.color='#ff9b82';
  notify('公開の確認が必要：'+message);
 }
 finally{button.disabled=false;panel.inert=false;$('adminStatus').textContent=verified?'● PUBLIC VERIFIED':'● PUBLISH CHECK FAILED'}
}
function setSection(s){if(soundBusy||previewBusy)return;state.section=s;state.charId=null;state.worldId=null;render();if(s==='analytics')window.CAST_SIGNAL_REPORT.load()}
function headline(kicker,title,desc,right=''){return `<div class="admin-headline"><div><div class="admin-kicker">${esc(kicker)}</div><h2>${esc(title)}</h2><p>${esc(desc)}</p></div>${right}</div>`}
function btn(action,text,cls='',attrs=''){return `<button type="button" class="admin-btn ${cls}" data-action="${action}" ${attrs}>${text}</button>`}
function f(label,key,value,opt={}){
 const attr=`data-bind="${esc(key)}"`;const wide=opt.wide?' wide':'';
 return `<div class="form-field${wide}"><label>${esc(label)}</label>${opt.area?`<textarea ${attr} rows="${opt.rows||4}" placeholder="${esc(opt.placeholder||'')}">${esc(value)}</textarea>`:`<input ${attr} type="text" value="${esc(value)}" placeholder="${esc(opt.placeholder||'')}">`}</div>`;
}
function renderDashboard(){const d=doc(),active=d.characters.filter(c=>c.published!==false).length;
 return `${headline('ADMIN / CONTROL ROOM','OVERVIEW','キャラクターを登録して、クラウド保存 → 下書きプレビュー → サイトに公開。')}
 <div class="admin-metrics"><div class="admin-metric"><small>CHARACTERS</small><strong>${String(d.characters.length).padStart(2,'0')}</strong><span>登録キャラクター</span></div><div class="admin-metric"><small>WORLDS</small><strong>${String(d.worlds.length).padStart(2,'0')}</strong><span>世界観・作品</span></div><div class="admin-metric"><small>PUBLIC STATUS</small><strong>${String(active).padStart(2,'0')}</strong><span>公開対象</span></div></div>
 <div class="admin-two"><div class="admin-card"><div class="admin-kicker">START EDITING / 01</div><h3>YOUR CAST, YOUR RULES.</h3><p>立ち絵・顔アイコン・ローマ字名・TYPE・性格・タグ・作品・カラーなどを全部この画面から編集。キャラ順はドラッグか矢印で変更できます。</p><div class="form-actions">${btn('new-char','＋ 新しいキャラを登録','accent')}${btn('show-chars','キャラ一覧を編集')}</div></div>
 <div class="admin-card"><div class="admin-kicker">PUBLISH WORKSPACE / 02</div><h3>クラウド保存 → プレビュー → サイト公開</h3><p>下書きはSupabaseに管理者だけがアクセス可能な状態で保存されます。上部の公開ボタンで公開用データを更新できます。</p>${btn('show-publish','↗ GitHub公開用に書き出す','accent')}${btn('show-backup','バックアップを確認','small')}</div></div>
 <div class="admin-card" style="margin-top:18px"><h3>登録済みキャラクター</h3>${renderRows(false)}</div>`;
}
function renderRows(reorder=true){const d=doc();return d.characters.map((c,i)=>`<div class="admin-row" draggable="${reorder}" data-drag-id="${esc(c.id)}" data-drag-kind="characters"><span class="drag-handle" title="ドラッグして移動">⠿</span><span class="row-number">${String(i+1).padStart(3,'0')}</span><img class="row-art" src="${esc(c.icon||c.artwork||'')}" alt=""><div class="row-desc"><strong>${esc(c.name||'名前未定')}${c.playable?'<b class="tiny-zeta">zeta</b>':''}</strong><small>${esc(c.roman||'UNNAMED')} / ${c.published===false?'DRAFT ONLY':'公開対象'}</small>${appearanceBadge(c,d)}</div><div class="row-actions">${btn('move-up','↑','small',`data-id="${esc(c.id)}" title="上へ"`)}${btn('move-down','↓','small',`data-id="${esc(c.id)}" title="下へ"`)}${btn('edit-char','EDIT ↗','small',`data-id="${esc(c.id)}"`)}</div></div>`).join('')||'<div class="empty-visual">まだキャラは登録されていません。</div>'}
function renderCharacters(){return `${headline('01 / SORT & EDIT','CHARACTERS','番号は表示順で自動生成。途中に挿入しても個別ページのIDは変わりません。',btn('new-char','＋ NEW CHARACTER','accent'))}
 <div class="admin-card"><div class="admin-kicker">DISPLAY ORDER / DRAG OR ARROWS</div><p>ドラッグして並び替え。スマホでは ↑↓ ボタンを使ってね。新規登録時には挿入位置を選べます。</p>${renderRows(true)}</div>`}
const cropVals=(c,mode='choose')=>{const p={x:50,y:30,zoom:c.icon?1:2.05,...(c.iconCrop||{y:Number.isFinite(Number(c.iconPosition))?Number(c.iconPosition):30})};return mode==='all'?{...p,...(c.allCastCrop||{})}:mode==='mobile'?{...p,...(c.mobileIconCrop||{})}:p};
const cropAttrs=(c,mode='choose')=>{const p=cropVals(c,mode);return `--crop-x:${Number(p.x)}%;--crop-y:${Number(p.y)}%;--crop-zoom:${Number(p.zoom)}`};
const cropMode=()=>state.cropMode;
const setCrop=(c,p)=>{if(cropMode()==='all')c.allCastCrop=p;else if(cropMode()==='mobile')c.mobileIconCrop=p;else c.iconCrop=p};
const artVals=c=>({x:0,y:0,zoom:1,...(c.artPosition||{})});
const artAttrs=c=>{const p=artVals(c);return `--art-x:${Number(p.x)}%;--art-y:${Number(p.y)}%;--art-zoom:${Number(p.zoom)}`};
const tagLabels=c=>(c.tagIds||[]).map(id=>doc().tags.find(t=>t.id===id)?.label).filter(Boolean);
function commitTags(c,raw){
 const names=[...new Set(String(raw||'').split(/[,，、]/).map(x=>x.trim()).filter(Boolean))];
 const ids=[];
 for(const name of names){let tag=doc().tags.find(t=>t.label.toLocaleLowerCase('ja')===name.toLocaleLowerCase('ja'));if(!tag){tag={id:api.createId('tag'),label:name};doc().tags.push(tag)}ids.push(tag.id)}
 c.tagIds=ids;persist();return true
}
function tagView(c){return `<div class="tag-chip-editor">${tagLabels(c).map((name,i)=>`<div class="tag-sort-chip"><b>${String(i+1).padStart(2,'0')}</b><span>${esc(name)}</span>${btn('tag-left','←','small',`data-index="${i}" aria-label="${esc(name)}を左へ"`)}${btn('tag-right','→','small',`data-index="${i}" aria-label="${esc(name)}を右へ"`)}${btn('tag-remove','×','small',`data-index="${i}" aria-label="${esc(name)}を削除"`)}</div>`).join('')||'<p class="hint">タグはまだありません。</p>'}</div>`}
function relatedRows(c){const all=doc().characters.filter(ch=>ch.id!==c.id);return `<div class="relation-editor">${(c.relationships||[]).map((r,i)=>`<div class="relation-editor-row"><div class="form-field"><label>つながるキャラ</label><select data-relation-index="${i}" data-relation-field="targetId">${all.map(x=>`<option value="${esc(x.id)}" ${x.id===r.targetId?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div><div class="form-field"><label>関係性（例：同僚・旧知）</label><input type="text" data-relation-index="${i}" data-relation-field="type" value="${esc(r.type||'')}" placeholder="例：旧知の仲"></div><div class="form-field"><label>補足（任意）</label><input type="text" data-relation-index="${i}" data-relation-field="detail" value="${esc(r.detail||'')}" placeholder="短い関係性の説明"></div>${btn('relation-up','↑','small',`data-index="${i}"`)}${btn('relation-down','↓','small',`data-index="${i}"`)}${btn('relation-del','削除','small danger',`data-index="${i}"`)}</div>`).join('')}</div>${btn('relation-add','＋ 関連キャラを登録','small')}`}

const limit=(n,a,b)=>Math.max(a,Math.min(b,n));

function cropStudio(c){
 const mode=cropMode(),p=cropVals(c,mode),src=esc(c.icon||c.artwork||'');
 const option=(value,title,desc)=>`<button type="button" data-action="crop-mode" data-view="${value}" class="crop-mode-btn ${mode===value?'active':''}" aria-pressed="${mode===value}"><b>${title}</b><small>${desc}</small></button>`;
 const sliders=['x','y'].map(k=>`<div class="crop-control-row"><label>${k==='x'?'HORIZONTAL / X':'VERTICAL / Y'} <b id="crop${k.toUpperCase()}Label">${Math.round(p[k])}%</b></label><input type="range" min="0" max="100" step="1" value="${p[k]}" data-crop-axis="${k}"></div>`).join('');
 return `<div class="form-field wide icon-studio v15-icon-studio"><div class="crop-edit-head"><b>ICON CROP STUDIO / アイコン表示範囲</b><span class="mono">INDEPENDENT CROPS</span></div>
 <p class="crop-hint">PCの横長選択カード・スマホの顔アイコン・ALL CAST一覧は別々に編集・保存できます。黄色い枠をドラッグして表示位置を調整してください。</p>
 <div class="crop-mode-tabs" role="group" aria-label="アイコン表示の編集先">${option('choose','PC SELECT','斜めの横長アイコン')}${option('mobile','MOBILE SELECT','スマホの顔アイコン')}${option('all','ALL CAST','キャラ一覧・関連キャラ')}</div>
 <div class="crop-editor"><div class="crop-main"><span class="crop-mark mono">DRAG TO ADJUST / ${mode==='all'?'ALL CAST':mode==='mobile'?'MOBILE CHARACTER SELECTOR':'RIGHT CHARACTER SELECTOR'}</span>
 <div class="crop-canvas ${mode==='all'?'crop-gallery-mode':mode==='mobile'?'crop-mobile-mode':'crop-picker-mode'}" id="cropCanvas" role="img" aria-label="ドラッグして画像の表示範囲を調整">${mode==='choose'?`<span class="v15-rail-shell"><span class="v15-rail-inner"><img data-crop-render id="cropMainImg" src="${src}" style="${cropAttrs(c,mode)}" alt=""></span></span>`:`<img data-crop-render id="cropMainImg" src="${src}" style="${cropAttrs(c,mode)}" alt="">`}<span class="v15-crop-label">${esc(c.name)}</span>${mode==='choose'?'<i class="crop-guide-corner tl" aria-hidden="true"></i><i class="crop-guide-corner tr" aria-hidden="true"></i><i class="crop-guide-corner bl" aria-hidden="true"></i><i class="crop-guide-corner br" aria-hidden="true"></i>':''}</div>
 <div class="crop-control-row"><label>ZOOM / <b id="cropZoomLabel">${Number(p.zoom).toFixed(2)}×</b></label><input id="cropZoom" type="range" min="1" max="4" step="0.05" value="${p.zoom}" data-crop-zoom></div>${sliders}
 <div class="crop-small-actions">${btn('crop-enable-y','↕ 上下の移動幅を増やす','small')}${btn('crop-reset','↺ この枠の位置をリセット','small')}<small>キャラクターを変更しても設定は個別に保持。公開にはPUBLISH操作が必要です。</small></div></div>
 <div class="crop-live-col"><span class="mono">RIGHT SELECTOR / LIVE</span><div class="crop-rail-visual v15-crop-rail-visual"><span class="crop-rail-frame"><span class="v15-rail-shell"><span class="v15-rail-inner"><img data-crop-render class="crop-shared" src="${src}" style="${cropAttrs(c,'choose')}" alt=""></span></span><span class="v15-mini-name">${esc(c.name)}</span></span><div><small>SELECTED / NO.${String(doc().characters.indexOf(c)+1).padStart(3,'0')}</small><b>RIGHT CAST RAIL</b></div></div>
 <span class="mono">MOBILE SELECT / LIVE</span><div class="crop-phone-preview"><span class="crop-phone-frame"><img data-crop-render class="crop-shared" src="${src}" style="${cropAttrs(c,'mobile')}" alt=""></span><strong>${esc(c.name)}</strong></div><span class="mono">ALL CAST / LIVE</span><div class="crop-gallery-preview"><span class="crop-gallery-frame"><img data-crop-render class="crop-shared" src="${src}" style="${cropAttrs(c,'all')}" alt=""></span><strong>${esc(c.name)}</strong></div></div></div></div>`;
}
const badgeIsMobile=()=>matchMedia('(max-width:800px)').matches;
const badgeField=()=>badgeIsMobile()?'fileBadgePositionMobile':'fileBadgePosition';
const badgeVals=c=>({... (badgeIsMobile()?{right:8,top:66}:{...BADGE_DESKTOP_DEFAULT}),...(c[badgeField()]||{})});
function artStudio(c){const p=artVals(c),b=badgeVals(c),number=String(doc().characters.indexOf(c)+1).padStart(3,'0');return `<section class="form-section"><h3>MAIN VISUAL STUDIO / 立ち絵とFILE番号の表示調整</h3>
 <p class="crop-hint">公開側のSELECT画面から立ち絵・FILE番号の配置を取得して縮小表示します。立ち絵や番号をドラッグして調整できます。位置はキャラ別に保存されます。</p>
 <p class="vstudio-mobile-note">このスタジオはPC SELECT用。スマホ用の立ち絵は下のMOBILE VISUAL STUDIOで独立して調整できます。</p>
 <div class="art-editor v594-art-editor"><div class="art-stage" id="artStage" role="group" aria-label="立ち絵のライブプレビュー。画像ドラッグで立ち絵、丸い番号ドラッグでバッジを動かせます">
 <div class="art-preview-scene hero theme-${['orphe','rov','unnamed'].includes(c.id)?c.id:'generic'}" id="artPreviewScene" style="--accent:${cleanColor(c.colors?.accent)};--deep:${cleanColor(c.colors?.deep)};--soft:${cleanColor(c.colors?.soft)};--bright:${cleanColor(c.colors?.bright)}">
 <div class="hero-surface"></div><div class="hero-dark-panel"></div><div class="hero-accent-slab"></div><div class="hero-pattern"></div><div class="hero-art-wrap" id="artPreviewWrap"><img class="hero-art" id="artStageImg" src="${esc(c.artwork||'')}" style="${artAttrs(c)}" alt=""></div>
 <div class="hero-art-stamp" id="artPreviewBadge" style="--badge-right:${(c.fileBadgePosition||{}).right??BADGE_DESKTOP_DEFAULT.right}%;--badge-top:${(c.fileBadgePosition||{}).top??BADGE_DESKTOP_DEFAULT.top}%;--badge-mobile-right:${(c.fileBadgePositionMobile||{}).right??8}%;--badge-mobile-top:${(c.fileBadgePositionMobile||{}).top??66}%"><span class="v7-stamp-original">FILE<br><b>${number}</b></span><span class="v7-stamp-detail" aria-hidden="true"><span class="v7-stamp-corner tl"></span><span class="v7-stamp-corner tr"></span><span class="v7-stamp-corner bl"></span><span class="v7-stamp-corner br"></span><span class="v7-stamp-inner"><small>FILE</small><strong>${number}</strong><i></i></span></span></div></div>
 <span class="art-stage-top mono">LIVE SELECT / DRAG ART OR FILE BADGE</span></div>
 <div class="art-controls"><div class="form-field"><label>SIZE / 倍率 <b id="artZoomLabel">${Number(p.zoom).toFixed(2)}×</b></label><input type="range" data-art-control="zoom" min="0.5" max="2.5" step="0.05" value="${p.zoom}"></div>
 <div class="form-field"><label>HORIZONTAL / 左右 <b id="artXLabel">${Math.round(p.x)}%</b></label><input type="range" data-art-control="x" min="-65" max="65" step="1" value="${p.x}"></div>
 <div class="form-field"><label>VERTICAL / 上下 <b id="artYLabel">${Math.round(p.y)}%</b></label><input type="range" data-art-control="y" min="-65" max="65" step="1" value="${p.y}"></div>
 <div class="form-field art-badge-control"><label>FILE BADGE / 左右 <b id="badgeRightLabel">${Math.round(b.right)}%</b></label><input type="range" data-badge-control="right" min="0" max="75" step="1" value="${b.right}"></div>
 <div class="form-field art-badge-control"><label>FILE BADGE / 上下 <b id="badgeTopLabel">${Math.round(b.top)}%</b></label><input type="range" data-badge-control="top" min="0" max="75" step="1" value="${b.top}"></div>
 ${btn('art-reset','↺ 立ち絵位置をリセット','small')} ${btn('badge-reset','↺ FILE番号の位置をリセット','small')}
 <p class="crop-hint">ヒント：立ち絵は背景側をドラッグ、FILE番号は丸いバッジをドラッグ。画面比率を変えた場合も縮小プレビューが追従します。</p></div></div></section>`}

const mobileArtVals=c=>({x:0,y:0,zoom:1,...(c.mobileArtPosition||{})});
function mobileArtStudio(c){
 const p=mobileArtVals(c),n=String(doc().characters.indexOf(c)+1).padStart(3,'0');
 return '<section class="form-section"><h3>MOBILE VISUAL STUDIO / スマホ立ち絵調整</h3><p class="hint">スマホのSELECTだけに反映。PCの位置には影響しません。390×844相当の構図プレビューです（実機の高さで多少変わります）。</p><div class="mb-editor"><div class="mb-editor-scene" style="--accent:'+cleanColor(c.colors?.accent)+';--deep:'+cleanColor(c.colors?.deep)+';--soft:'+cleanColor(c.colors?.soft)+';--bright:'+cleanColor(c.colors?.bright)+'"><div class="mb-editor-dark"></div><div class="mb-editor-accent"></div><div class="mb-editor-name">'+esc(c.roman||c.name)+'</div><div class="mb-editor-stamp">FILE '+n+'</div><img id="mobileArtEditorImg" src="'+esc(c.artwork||'')+'" style="--mx:'+Number(p.x)+'%;--my:'+Number(p.y)+'%;--mz:'+Number(p.zoom)+'" alt="スマホ立ち絵"><div class="mb-editor-quote">'+esc(c.name)+'</div><div class="mb-editor-intro">INTRODUCTION</div></div><div class="mb-editor-controls">'+[['zoom','SIZE / 倍率',.5,2.5,.05],['x','HORIZONTAL / 左右',-65,65,1],['y','VERTICAL / 上下',-65,65,1]].map(([k,label,min,max,step])=>'<div class="form-field"><label>'+label+' <b data-mobile-art-label="'+k+'">'+(k==='zoom'?Number(p[k]).toFixed(2)+'×':Math.round(p[k])+'%')+'</b></label><input type="range" data-mobile-art-control="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+Number(p[k])+'"></div>').join('')+btn('mobile-art-reset','↺ スマホ立ち絵をリセット','small')+'</div></div></section>';
}
const charTabs=[['basic','IDENTITY'],['visual','VISUAL'],['profile','PROFILE'],['story','STORY'],['gallery','GALLERY'],['links','LINKS'],['sound','SOUNDTRACK']];
function colorCell(key,label,c){const hex=cleanColor(c.colors?.[key],key==='accent'?'#e8fb46':'#ffffff');return `<div class="color-cell"><label>${esc(label)}</label><div class="color-input"><input type="color" data-color="${esc(key)}" value="${hex}" aria-label="${esc(label)}カラーを選択"><input type="text" data-hex="${esc(key)}" value="${hex}" maxlength="7" aria-label="HEXカラーコード"></div></div>`}
function imageSlot(c,key,title,hint){const src=c[key]||'',input=`<input data-image="${key}" type="file" accept="image/png,image/jpeg,image/webp,image/gif" aria-label="${esc(title)}をアップロード">`;
 return `<div class="image-slot">${src?`<img src="${esc(src)}" alt="">`:'<div class="empty-visual">NO IMAGE</div>'}<div class="slot-info"><strong>${esc(title)}</strong><p>${esc(hint)}</p>${input}${src?`<div>${btn('clear-image','画像を外す','small',`data-field="${esc(key)}"`)}</div>`:''}</div></div>`}
function repeatRows(type,items,cols){return items.map((item,i)=>`<div class="multi-row"><div class="multi-heading"><strong>${type.toUpperCase()} / ${String(i+1).padStart(2,'0')}</strong><div class="admin-toolbar">${btn('repeat-up','↑','small',`data-repeat="${type}" data-index="${i}"`)}${btn('repeat-down','↓','small',`data-repeat="${type}" data-index="${i}"`)}${btn('repeat-del','削除','small danger',`data-repeat="${type}" data-index="${i}"`)}</div></div><div class="form-grid">${cols.map(([key,label,wide])=>`<div class="form-field ${wide?'wide':''}"><label>${esc(label)}</label><input type="text" data-repeat="${type}" data-index="${i}" data-field="${esc(key)}" value="${esc(item[key]||'')}"></div>`).join('')}</div></div>`).join('')}

function srtEditor(m,scope){
 return '<div class="form-field wide"><label>LYRICS SYNC / SRT（任意）</label><div class="cs-editor-audio">'+[['lyricsSrt','ORIGINAL SRT / 原文'],['translationSrt','JAPANESE SRT / 和訳']].map(([key,label])=>'<div class="cs-editor-audio"><span class="cs-editor-status">'+label+'</span><span class="cs-editor-file">'+(m[key]?esc(m[key+'Name']||'登録済み')+' / REGISTERED':'NOT SET')+'</span><input type="file" accept=".srt,text/plain" data-sound-srt="'+key+'" data-sound-scope="'+scope+'" aria-label="'+label+'">'+(m[key]?btn('clear-sound-srt','SRTを外す','small','data-sound-srt-key="'+key+'" data-sound-scope="'+scope+'"'):'')+'</div>').join('')+'<p class="hint">UTF-8のSRT（各64KB以下）。原文SRTで同期、和訳SRTは時間の重なりで対応付けます。通常の歌詞は保持され、SRT未登録時に表示されます。音源を変更した場合は同期時刻も確認してください。</p></div></div>';
}
function soundEditor(target,scope){
 const m=target?.soundtrack||{},has=!!m.src,main=scope==='site';
 return '<section class="form-section"><h3>'+(main?'MAIN THEME / サイト共通BGM':'CHARACTER SOUNDTRACK / 専用楽曲')+'</h3><div class="form-grid">'+
 '<div class="form-field"><label>TRACK TITLE / 曲名</label><input type="text" data-sound-meta="title" data-sound-scope="'+scope+'" value="'+esc(m.title||'')+'" placeholder="'+(main?'CAST // SIGNAL':'曲名を入力')+'"></div>'+
 '<div class="form-field"><label>GENRE / ジャンル（任意）</label><input type="text" data-sound-meta="genre" data-sound-scope="'+scope+'" value="'+esc(m.genre||'')+'" placeholder="Electro Swing"></div>'+
 '<div class="form-field wide"><div class="cs-editor-audio"><span class="cs-editor-status" data-empty="'+String(!has)+'">'+(has?'◆ SOUND FILE / REGISTERED':'◇ SOUND FILE / NOT SET')+'</span>'+
 (has?'<span class="cs-editor-file">'+esc(m.filename||'登録済み音源')+'</span>'+(api.isPrivateAudio(m.src)?btn('preview-private-audio','▶ 非公開音源を試聴','small','data-sound-scope="'+scope+'"')+'<audio id="cs-private-preview" controls preload="none" hidden></audio>':'<audio controls preload="none" src="'+esc(m.src)+'"></audio>'):'')+
 '<input type="file" accept=".mp3,audio/mpeg" data-sound-upload="'+scope+'" aria-label="MP3音源をアップロード">'+(has?btn('clear-sound','楽曲を外す','small danger','data-sound-scope="'+scope+'"'):'')+
 '<p class="hint">MP3（15MB以下）。新規音源は非公開ストレージに保存され、上部の「サイトに公開する」で公開されます。曲を外しても元ファイルは削除されません。公開済み音源のURLは引き続きアクセス可能な場合があります。</p></div></div>'+
 '<div class="form-field wide"><label>JACKET IMAGE / 専用ジャケット（任意）</label><div class="cs-editor-audio">'+(m.jacket?'<img class="cs-editor-jacket" src="'+esc(m.jacket)+'" alt="ジャケット">'+btn('clear-sound-jacket','ジャケットを外す','small','data-sound-scope="'+scope+'"'):'<span class="cs-editor-status" data-empty="true">◇ JACKET / NOT SET</span>')+'<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-sound-jacket="'+scope+'" aria-label="ジャケットをアップロード"><p class="hint">正方形推奨。未登録時はキャラアイコン（共通BGMはディスク）を表示します。</p></div></div>'+
 srtEditor(m,scope)+
 '<div class="form-field wide"><label>LYRICS / 原文歌詞（任意）</label><textarea rows="10" data-sound-meta="lyrics" data-sound-scope="'+scope+'" placeholder="歌詞を入力。空行で段落を分ける">'+esc(m.lyrics||'')+'</textarea></div>'+
 '<div class="form-field wide"><label>JAPANESE TRANSLATION / 和訳（任意）</label><textarea rows="10" data-sound-meta="translation" data-sound-scope="'+scope+'" placeholder="原文と同じ段落区切りで入力">'+esc(m.translation||'')+'</textarea><p class="hint">両方表示では空行で区切った段落ごとに原文と和訳を並べます。SRT未登録時の通常歌詞として使用します。</p></div></div></section>';
}
const soundTarget=scope=>scope==='site'?doc().site:selected();
let soundBusy=false;
async function uploadSoundSrt(el){
 const file=el.files?.[0],key=el.dataset.soundSrt,target=soundTarget(el.dataset.soundScope);if(!file||!target||soundBusy||previewBusy)return;
 if(!['lyricsSrt','translationSrt'].includes(key)||! /\.srt$/i.test(file.name)||!file.size||file.size>65536){notify('UTF-8のSRTファイル（64KB以下）を選んでね');el.value='';return}
 const old=target.soundtrack,panel=$('adminContent'),button=$('adminPublish');soundBusy=true;el.disabled=true;panel.inert=true;if(button)button.disabled=true;
 try{const raw=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()).replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim();const cues=window.CAST_LYRICS.parseSrt(raw);if(!cues.length)throw Error('字幕がありません');target.soundtrack={...(old||{}),[key]:raw,[key+'Name']:file.name};if(!(await api.saveDraft())){target.soundtrack=old;throw Error(api.getLastError?.()||'下書き保存に失敗しました')}render();notify('SRT '+cues.length+'字幕を下書きに保存しました')}
 catch(e){notify('SRT登録失敗：'+(e.message||'UTF-8のSRTを確認してください'))}
 finally{soundBusy=false;el.disabled=false;el.value='';panel.inert=false;if(button)button.disabled=false}
}

async function previewPrivateAudio(el){const src=soundTarget(el.dataset.soundScope)?.soundtrack?.src,node=$('cs-private-preview');if(!node||!api.isPrivateAudio(src)||el.disabled)return;el.disabled=true;try{const url=await api.audioPreviewURL(src);if(node.isConnected){node.src=url;node.hidden=false;el.textContent='↻ 試聴URLを更新';notify('試聴の準備ができました。プレイヤーの再生ボタンを押してください')}}catch(e){notify(e.message||String(e))}finally{el.disabled=false}}
async function uploadSoundJacket(el){const file=el.files?.[0],target=soundTarget(el.dataset.soundJacket);if(!file||!target||soundBusy||previewBusy)return;if(file.size>20*1024*1024){notify('20MB以下の画像を選んでね');return}const button=$('adminPublish'),panel=$('adminContent');soundBusy=true;el.disabled=true;panel.inert=true;if(button)button.disabled=true;try{const data=await storeCompressedImage(file,1000),old=target.soundtrack;target.soundtrack={...(old||{}),jacket:data};if(!(await api.saveDraft())){target.soundtrack=old;throw Error(api.getLastError?.()||'下書き保存に失敗しました')}render();notify('ジャケットを下書きに保存しました')}catch(e){notify('ジャケットの登録に失敗：'+(e.message||'画像を確認してください'))}finally{soundBusy=false;el.disabled=false;panel.inert=false;if(button)button.disabled=false}}
async function uploadSound(el){
 const file=el.files?.[0],scope=el.dataset.soundUpload,target=soundTarget(scope);if(!file||!target||soundBusy)return;
 if(!/\.mp3$/i.test(file.name)||file.size===0||file.size>15*1024*1024){notify('MP3形式・15MB以下の音源を選んでね');el.value='';return}
 const old=target.soundtrack,button=$('adminPublish');soundBusy=true;el.disabled=true;if(button)button.disabled=true;
 try{
  const bytes=new Uint8Array(await file.slice(0,4096).arrayBuffer()),valid=bytes[0]===73&&bytes[1]===68&&bytes[2]===51||bytes[0]===255&&(bytes[1]&224)===224;
  if(!valid)throw Error('MP3ファイルとして認識できません');
  const data=await api.storePrivateAudio(file);
  target.soundtrack={...(target.soundtrack||{}),title:target.soundtrack?.title||file.name.replace(/\.mp3$/i,''),filename:file.name,src:data};
  if(!(await api.saveDraft())){target.soundtrack=old;throw Error(api.getLastError?.()||'下書き保存に失敗しました')}
  render();notify('音源を非公開ストレージに保存しました。公開ボタンで反映できます。');
 }catch(e){notify('音源の登録に失敗：'+(e.message||'ファイルを確認してください'))}finally{soundBusy=false;el.disabled=false;if(button)button.disabled=false}
}

function galleryBatchPicker(scope){
 return `<div class="gallery-batch"><label class="admin-btn accent gallery-batch-picker">＋ 画像をまとめて追加<input type="file" data-gallery-batch="${scope}" accept="image/png,image/jpeg,image/webp,image/gif" multiple aria-label="ギャラリー画像をまとめて追加"></label><span class="hint">複数選択OK / 1枚20MB以下 / 末尾に追加</span><p class="gallery-batch-status" role="status" aria-live="polite" hidden></p></div>`;
}
function charForm(c){const cast=doc().characters,ix=cast.findIndex(v=>v.id===c.id),prev=cast[ix-1],next=cast[ix+1];
 const nav=`<nav class="edit-cast-navigation" aria-label="編集キャラクターの切り替え"><div class="edit-cast-current"><span class="edit-cast-count mono">EDITING CAST <b>${String(ix+1).padStart(3,'0')} / ${String(cast.length).padStart(3,'0')}</b></span><strong class="edit-cast-name" id="editCastName" title="${esc(c.name||'名前未定')}">${esc(c.name||'名前未定')}</strong></div><div class="edit-cast-actions">${btn('edit-prev','← PREV','small',prev?`data-id="${esc(prev.id)}" title="${esc(prev.name)}に移動"`:'disabled')}${btn('edit-next','NEXT →','small',next?`data-id="${esc(next.id)}" title="${esc(next.name)}に移動"`:'disabled')}</div></nav>`;
 const tabs=`<div class="edit-tabs">${charTabs.map(([id,name],i)=>`<button type="button" data-char-tab="${id}" class="${state.tab===id?'active':''}">${String(i+1).padStart(2,'0')} ${name}</button>`).join('')}</div>`;
 let part='';
 if(state.tab==='basic')part=`<section class="form-section"><h3>IDENTITY / 基本情報</h3><div class="form-grid">${f('キャラクター名（日本語）','name',c.name)}${f('読み仮名（ひらがな／検索用）','reading',c.reading||'',{placeholder:'例：おるふぇ・ろじえ、すずり'})}${f('別名・検索用キーワード','aliases',c.aliases||'',{wide:true,placeholder:'別名や略称をスペースで区切って登録（任意）'})}${f('ローマ字メイン表記','roman',c.roman)}${f('ローマ字サブ表記','surname',c.surname)}${f('TYPE（英語）','type',c.type)}${f('TYPE（日本語）','roleJa',c.roleJa)}${f('一文紹介・キャッチコピー','hook',c.hook,{wide:true,area:true,rows:2})}${f('キャラクターの台詞（任意）','quote',c.quote||'',{wide:true,area:true,rows:2,placeholder:'例：キャラの印象的な台詞を入力'})}${f('メイン画面の人物紹介（長文は枠内スクロール）','intro',c.intro||'',{wide:true,area:true,rows:4})}</div><div class="admin-tip">SELECT画面には名前・台詞・人物紹介が表示されます。TYPE・種族・性別・一文コピー・年齢・身長は詳細ページに残ります。番号はCAST ORDERで自動生成されます。</div><label class="admin-check"><input type="checkbox" data-boolean="playable" ${c.playable?'checked':''}> zetaで遊べるキャラ（ALL CASTにzetaラベルを表示）</label><br><label class="admin-check"><input type="checkbox" data-boolean="published" ${c.published!==false?'checked':''}> 公開対象に含める（オフなら下書きプレビューのみ）</label></section>${appearanceEditor(c)}`;
 if(state.tab==='visual')part=`<section class="form-section"><h3>VISUAL / イラスト登録</h3><div class="form-grid"><div class="form-field wide">${imageSlot(c,'artwork','メイン立ち絵','背景透過PNG推奨。大きなキャラ選択画面に使用。')}</div><div class="form-field wide">${imageSlot(c,'icon','CHOOSE YOUR CAST 用の顔アイコン','正方形推奨。未登録なら立ち絵をアップで仮表示。')}</div>${cropStudio(c)}</div></section>${artStudio(c)}${mobileArtStudio(c)}<section class="form-section"><h3>CHARACTER PALETTE / テーマカラー</h3><p class="hint">4色すべてサイトに反映されます。01 主役色／02 暗い面／03 柔らかな装飾色／04 強調ライン。四角から色を選ぶかHEXコードを直接入力できます。</p><div class="color-row">${colorCell('accent','01 / ACCENT',c)}${colorCell('deep','02 / DEEP',c)}${colorCell('soft','03 / SOFT',c)}${colorCell('bright','04 / BRIGHT',c)}</div><div class="color-preview">${['deep','accent','soft','bright'].map(k=>`<i style="background:${cleanColor(c.colors?.[k])}" data-preview-color="${k}"></i>`).join('')}</div></section>`;
 if(state.tab==='profile')part=`<section class="form-section"><h3>PERSONAL DATA / 詳細プロフィール</h3><div class="form-grid">${f('年齢','age',c.age)}${f('身長','height',c.height)}${f('種族','species',c.species)}${f('性別（自由入力・任意）','gender',c.gender||'',{placeholder:'男性／女性／無性／非公開 など'})}${f('PERSONALITY（性格）','personality',c.personality,{wide:true,area:true,rows:5})}</div></section>
 <section class="form-section"><h3>CUSTOM FIELDS / 自由追加項目</h3><p class="hint">「職業」「危険度」「収容番号」「所属」など、キャラに合わせて自由に増やせます。</p>${repeatRows('fields',c.fields||[],[['label','項目名'],['value','内容']])}${btn('repeat-add','＋ 項目を追加','small',`data-repeat="fields"`)}</section>
 <section class="form-section"><h3>CHARACTER TAGS / 登録数自由</h3><p class="hint">タグ数の上限はありません。タグ名を「,」で区切って入力。登録済みなら再利用、なければタグデータベースに自動追加。入力の順番が公開画面に反映されます。</p><div class="tag-quick"><input id="tagQuickInput" type="text" placeholder="例：幼馴染, 溺愛, 二面性" value="${esc(tagLabels(c).join(', '))}">${btn('tag-apply','タグを反映','accent')}</div><p class="hint">Enterキーや「タグを反映」で確定。上下の矢印で並べ替えできます。</p>${tagView(c)}</section>`;
 if(state.tab==='story')part=`<section class="form-section"><h3>WORLD ASSIGNMENT / 所属する世界</h3><p class="hint">1キャラを複数のWORLDに所属させることもできます。</p><div class="chip-line">${doc().worlds.map(w=>`<label class="chip-check"><input type="checkbox" data-world-id="${esc(w.id)}" ${c.worldIds?.includes(w.id)?'checked':''}> ${esc(w.title)}</label>`).join('')}</div><div class="form-actions">${btn('show-worlds','WORLD管理へ ↗','small')}</div></section>
 <section class="form-section"><h3>STORY / 出演作品</h3><p class="hint">出演作品を複数登録可能。URLを登録すると個別ページからリンクを開けます。</p>${repeatRows('works',c.works||[],[['title','作品タイトル',true],['url','zeta等の作品URL（任意）',true]])}${btn('repeat-add','＋ 作品を追加','small',`data-repeat="works"`)}</section><section class="form-section"><h3>CONNECTED CAST / 関連キャラクター</h3><p class="hint">同じWORLDにいることと、直接の関係性は別。ここで明示した組み合わせだけがプロフィールに表示されます。相手側には自動追加しません。</p>${relatedRows(c)}</section>`;
 if(state.tab==='gallery')part=`<section class="form-section"><h3>GALLERY / 画像ギャラリー</h3><p class="hint">ここに追加した画像はプロフィール内のGALLERYに表示。上下で順番を変更できます。</p>${galleryBatchPicker('character')}${(c.gallery||[]).map((g,i)=>`<div class="multi-row"><div class="multi-heading"><strong>ARTWORK / ${String(i+1).padStart(2,'0')}</strong><div class="admin-toolbar">${btn('repeat-up','↑','small',`data-repeat="gallery" data-index="${i}"`)}${btn('repeat-down','↓','small',`data-repeat="gallery" data-index="${i}"`)}${btn('repeat-del','削除','small danger',`data-repeat="gallery" data-index="${i}"`)}</div></div><div class="image-slot"><img src="${esc(g.image||'')}" alt=""><div class="slot-info"><input type="file" data-gallery-image="${i}" accept="image/*"><div class="form-field"><label>画像の説明</label><input data-repeat="gallery" data-index="${i}" data-field="caption" value="${esc(g.caption||'')}"></div></div></div></div>`).join('')}${btn('repeat-add','＋ 空の画像枠を追加','small',`data-repeat="gallery"`)}</section>`;
 if(state.tab==='sound')part=soundEditor(c,'character');
 if(state.tab==='links')part=`<section class="form-section"><h3>EXTERNAL LINKS / 外部リンク</h3><p class="hint">X、個人サイトなどを登録。zetaの作品リンクはSTORYにも登録できます。</p>${repeatRows('links',c.links||[],[['label','表示名'],['url','URL',true]])}${btn('repeat-add','＋ 外部リンクを追加','small',`data-repeat="links"`)}</section>`;
 return `${headline('01 / CHARACTER EDIT','EDIT CHARACTER',`${c.name||'名前未定'} · 個別プロフィール編集`,btn('delete-char','キャラを削除','danger',`data-id="${esc(c.id)}"`))}
 ${nav}<div class="edit-layout"><div class="edit-main">${tabs}${part}<div class="form-actions">${btn('show-chars','← キャラ一覧に戻る')}${btn('preview-char','このキャラをプレビュー ↗','accent')}</div></div><div class="edit-sidebar"><div class="mini-preview" style="--preview-accent:${cleanColor(c.colors?.accent)};--preview-deep:${cleanColor(c.colors?.deep)};--preview-soft:${cleanColor(c.colors?.soft)};--preview-bright:${cleanColor(c.colors?.bright)}"><div class="mini-preview-head">LIVE CAST PREVIEW / <span id="liveNo">${String(doc().characters.indexOf(c)+1).padStart(3,'0')}</span></div><div class="mini-preview-art"><img id="liveImg" src="${esc(c.artwork||'')}" style="${artAttrs(c)}" alt=""></div><div class="mini-preview-info"><strong id="liveRoman">${esc(c.roman)}</strong><span id="liveName">${esc(c.name)}</span><p id="liveHook">${esc(c.hook)}</p>${c.playable?'<b class="tiny-zeta">zeta</b>':''}</div></div><p class="admin-footnote">入力は自動保存。画面右上の「下書きを見る」から実際のキャラ画面を確認できます。</p></div></div>`;
}
function renderWorlds(){
 const d=doc();
 return `${headline('02 / STORY NETWORK','WORLDS','世界観を登録し、キャラと関連づけられます。ドラッグまたは↑↓でWORLD SELECTの表示順を変更できます。',btn('new-world','＋ NEW WORLD','accent'))}
 <div class="admin-card">${d.worlds.map((w,i)=>{
  const n=d.characters.filter(c=>c.worldIds?.includes(w.id)).length;
  return `<div class="admin-row world-editor-row" draggable="true" data-drag-id="${esc(w.id)}" data-drag-kind="worlds">
   <span class="drag-handle" title="ドラッグして移動" aria-hidden="true">⠿</span>
   <span class="row-number">${String(i+1).padStart(2,'0')}</span>
   ${w.image?`<img class="world-art-thumb" src="${esc(w.image)}" alt="">`:''}
   <div class="row-desc"><strong>${esc(w.title)}</strong><small>${n} CHARACTER${n===1?'':'S'} / ${esc(w.category||'')}</small></div>
   <div class="admin-toolbar world-order-actions">
    ${btn('world-up','↑','small',`data-id="${esc(w.id)}" title="ひとつ上へ" aria-label="${esc(w.title)}をひとつ上へ移動" ${i===0?'disabled':''}`)}
    ${btn('world-down','↓','small',`data-id="${esc(w.id)}" title="ひとつ下へ" aria-label="${esc(w.title)}をひとつ下へ移動" ${i===d.worlds.length-1?'disabled':''}`)}
    ${btn('edit-world','EDIT ↗','small',`data-id="${esc(w.id)}"`)}
   </div>
  </div>`;
 }).join('')}</div>`;
}
function worldImageValues(w,mode){
 const p=w?.worldImageCrop?.[mode]||{};
 const clamp=(v,def,min,max)=>{const n=Number(v);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):def};
 return {x:clamp(p.x,0,-100,100),y:clamp(p.y,0,-100,100),zoom:clamp(p.zoom,1,.65,2.5)};
}
function worldImageCss(v){return `--wi-x:${v.x}%;--wi-y:${v.y}%;--wi-z:${v.zoom}`;}
function worldImageActiveMode(){return state.worldImageView==='select'?'select':'detail';}
function worldImageFrameDoc(w,view,idx){
 const num=String(idx).padStart(2,'0'),count=(w.stories||[]).filter(t=>t.title?.trim()).length;
 const cat=esc(w.category||'WORLD ARCHIVE'),title=esc(w.title||'UNNAMED WORLD');
 const image=esc(w.image||''),copy=esc(String(w.cardTeaser||'').trim()||w.summary||w.subtitle||'世界観の紹介は準備中です。');
 const mode=view==='select'?'select':'detail',st=esc(worldImageCss(worldImageValues(w,mode)));
 const cssLinks=`<link rel="stylesheet" href="style.css?v=5.9.13"><link rel="stylesheet" href="mobile.css?v=15.4.0"><link rel="stylesheet" href="cast-worlds-current.css?v=1.0.15"><link rel="stylesheet" href="cast-layout-current.css?v=1.0.0">`;
 let panel='';
 if(view==='select'){
  const motif=w.image?'art':(/零号|研究|施設|RESEARCH|LAB|DARK FANTASY/i.test(String(w.title||'')+' '+String(w.category||''))?'research':'unassigned');
  const art=w.image?`<img class="ws5-backdrop" src="${image}" alt="" draggable="false"><img data-world-preview-img class="ws5-art" src="${image}" alt="" draggable="false" style="${st}">`:'';
  const placeholder=motif==='research'?'<span class="ws5-motif" aria-hidden="true">R0</span><span class="ws5-warning" aria-hidden="true"></span>':motif==='unassigned'?'<span class="ws5-motif" aria-hidden="true"><b>+</b><small>UNASSIGNED</small></span>':'';
  panel=`<aside class="directory worlds-panel" id="worldsPanel"><div class="directory-head"></div><div class="directory-content"><span class="directory-kicker mono">INTERCONNECTED STORIES</span><h2>WORLD <i>SELECT</i><span>.</span></h2><p class="worlds-intro">同じ世界に暮らすキャラクターを、作品から探す。</p><div class="world-cards">
   <button type="button" class="world-card ws5-card ${w.image?'has-cover':'no-cover'}" data-world-preview-anchor>
    <span class="ws5-visual" data-motif="${motif}" aria-hidden="true">${art}<span class="ws5-file-mark"><b>◆</b> FILE / ${num} &nbsp; ${cat}</span><span class="ws5-huge">${num}</span>${placeholder}</span>
    <span class="ws5-info"><span class="ws5-meta"><span>WORLD ID / ${num}</span><b>${count?'STORIES '+String(count).padStart(2,'0'):'WORLD FILE'}</b></span><strong class="ws5-name">${title}</strong><span class="ws5-summary">${copy}</span><span class="ws5-action">OPEN WORLD FILE <span class="ws5-arrow" aria-hidden="true">↗</span></span></span>
   </button></div></div></aside>`;
 }else{
  const accent=/^#[0-9a-f]{6}$/i.test(w.accent)?w.accent:'#eafa42';
  const imageHtml=w.image?`<img src="${image}" alt="" draggable="false" class="world-detail-art" data-world-preview-img style="${st}">`:'';
  panel=`<aside class="directory world-detail-panel" id="worldDetailPanel"><div class="directory-head"></div><div class="world-detail-content"><div class="wd4-center"><section class="wd4-dossier">
   <div class="world-detail-hero wd4-hero" data-world-preview-anchor style="--wd-accent:${esc(accent)}"><div class="world-detail-backdrop">${imageHtml}</div><div class="world-detail-hero-content">
    <div class="world-detail-kicker mono">WORLD DOSSIER / ${num} &nbsp; · &nbsp; ${cat}</div><h2>${title}</h2><span class="world-detail-subtitle">${esc(w.subtitle||w.category||'ORIGINAL WORLD')}</span>
   </div></div></section></div></div></aside>`;
 }
 const iframeFix=`html,body{margin:0!important;padding:0!important;width:100%!important;min-height:100%;background:#151b1e;overflow:visible!important}#worldsPanel,#worldDetailPanel{position:relative!important;display:block!important;visibility:visible!important;opacity:1!important;pointer-events:none!important;transform:none!important;inset:auto!important;top:auto!important;left:auto!important;right:auto!important;bottom:auto!important;width:100%!important;max-width:none!important;height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important}#worldsPanel .directory-head,#worldDetailPanel .directory-head{display:none!important}#worldsPanel .directory-content,#worldDetailPanel .world-detail-content{height:auto!important;max-height:none!important;overflow:visible!important}#worldsPanel .world-card.ws5-card:hover{transform:none!important;border-color:#101719!important;outline-color:#526164!important;box-shadow:8px 9px 0 #05080a,0 0 0 1px #a7b5b644!important}#worldsPanel .world-card.ws5-card:hover .ws5-art{transform:translate(var(--wi-x,0%),var(--wi-y,0%)) scale(var(--wi-z,1))!important}`;
 return `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${cssLinks}<style>${iframeFix}</style></head><body>${panel}</body></html>`;
}
function worldImageStudio(w){
 const view=['select','detail','mobile'].includes(state.worldImageView)?state.worldImageView:'select';
 const mode=view==='select'?'select':'detail',v=worldImageValues(w,mode);
 const idx=doc().worlds.findIndex(item=>item.id===w.id)+1;
 const viewport=view==='mobile'?390:view==='detail'?Math.max(1024,window.innerWidth):Math.max(320,window.innerWidth);
 const iframeSrcdoc=esc(privateImageMarkup(worldImageFrameDoc(w,view,idx)));
 const hasImage=!!w.image,disabled=hasImage?'':'disabled';
 const tab=(label,key)=>`<button type="button" data-action="world-image-view" data-view="${key}" aria-pressed="${String(view===key)}">${label}</button>`;
 const axis=(label,key,min,max,step)=>`<div class="world-image-range"><label for="world-image-range-${key}">${label}<output data-world-image-value="${key}">${key==='zoom'?v[key].toFixed(2)+'×':Math.round(v[key])+'%'}</output></label><input id="world-image-range-${key}" type="range" data-world-image-axis="${key}" min="${min}" max="${max}" step="${step}" value="${v[key]}" ${disabled}></div>`;
 return `<div class="world-image-studio" id="worldImageStudio">
  <div class="world-image-studio-head"><strong class="world-image-studio-kicker">WORLD IMAGE STUDIO / REAL VIEW PREVIEW</strong><small>公開画面と同じレイアウト・CSSで画像位置を確認できます</small></div>
  <div class="world-image-tabs" role="group" aria-label="WORLD画像のプレビュー切り替え">
   ${tab('SELECT CARD','select')}${tab('DETAIL / PC','detail')}${tab('DETAIL / MOBILE','mobile')}
  </div>
  <div class="world-image-canvas"><div class="world-image-frame-shell" data-world-image-drag aria-label="ドラッグして画像の表示位置を変更">
    <iframe title="${view==='select'?'WORLD SELECT':view==='mobile'?'WORLD DETAIL MOBILE':'WORLD DETAIL PC'} の実際の画面プレビュー" data-world-image-frame
     data-world-preview-viewport="${viewport}" loading="eager" sandbox="allow-same-origin" tabindex="-1"
     style="width:${viewport}px;height:1400px" srcdoc="${iframeSrcdoc}"></iframe>
    <div class="world-image-drag-cover" aria-hidden="true"></div>
   </div></div>
  <div class="world-image-control-grid">
   ${axis('横位置 / X','x',-100,100,1)}${axis('縦位置 / Y','y',-100,100,1)}${axis('拡大率 / ZOOM','zoom',.65,2.5,.05)}
  </div>
  <div class="world-image-studio-foot"><small>画像をドラッグして移動。SELECTとDETAILは別々に保存（PCとMOBILEは共通）。</small><div class="world-image-studio-actions"><button type="button" data-action="world-image-expand">↗ PREVIEWを拡大</button><button type="button" data-action="world-image-reset" ${disabled}>↺ RESET POSITION</button></div></div>
 </div>`;
}
function worldImageFit(frame=document.querySelector('#worldImageStudio [data-world-image-frame]')){
 if(!frame||!frame.isConnected)return;
 const target=frame.contentDocument?.querySelector('[data-world-preview-anchor]');
 const canvas=frame.closest('.world-image-canvas');
 const shell=frame.closest('.world-image-frame-shell');
 if(!target||!canvas||!shell)return;
 // Match the public WORLD SELECT title fitting before measuring the crop anchor.
 const frameWin=frame.contentWindow;
 const title=target.querySelector('.ws5-name');
 if(title){
  title.style.removeProperty('--cast-title-size');
  title.removeAttribute('data-cast-wrap');
  if(frameWin?.matchMedia('(min-width:1500px)').matches&&title.clientWidth){
   let size=parseFloat(frameWin.getComputedStyle(title).fontSize);
   while(title.scrollWidth>title.clientWidth+1&&size>18){
    size=Math.max(18,size-1);
    title.style.setProperty('--cast-title-size',size+'px');
   }
   if(title.scrollWidth>title.clientWidth+1)title.setAttribute('data-cast-wrap','');
  }
 }
 const rect=target.getBoundingClientRect();
 if(!(rect.width>0&&rect.height>0))return;
 const css=getComputedStyle(canvas);
 const available=Math.max(120,canvas.clientWidth-(parseFloat(css.paddingLeft)||0)-(parseFloat(css.paddingRight)||0)-4);
 const scale=Math.min(1,available/rect.width);
 shell.style.width=Math.ceil(rect.width*scale)+'px';
 shell.style.height=Math.ceil(rect.height*scale)+'px';
 shell.dataset.worldPreviewScale=String(scale);
 frame.style.transform=`translate(${-rect.left*scale}px,${-rect.top*scale}px) scale(${scale})`;
 frame.style.visibility='visible';
}
function worldImageFrameReady(frame){
 if(!frame?.isConnected||!frame.contentDocument)return;
 resolvePrivateImages(frame.contentDocument);
 worldImageFit(frame);
 const doc=frame.contentDocument;
 if(doc.fonts?.ready)doc.fonts.ready.then(()=>{if(frame.isConnected)worldImageFit(frame)}).catch(()=>{});
 const img=doc.querySelector('[data-world-preview-img]');
 if(img&&(!img.complete||img.hasAttribute('data-private-image')))img.addEventListener('load',()=>{if(frame.isConnected)worldImageFit(frame)},{once:true});
}
function worldImageToggleExpand(){
 const studio=document.getElementById('worldImageStudio');
 if(!studio)return;
 const expanded=studio.classList.toggle('is-expanded');
 const b=studio.querySelector('[data-action="world-image-expand"]');
 if(b)b.textContent=expanded?'↙ プレビューを戻す':'↗ PREVIEWを拡大';
 requestAnimationFrame(()=>worldImageFit());
}
function worldImageSync(){
 const w=world(),panel=document.getElementById('worldImageStudio');
 if(!w||!panel)return;
 const v=worldImageValues(w,worldImageActiveMode());
 const frame=panel.querySelector('[data-world-image-frame]');
 const img=frame?.contentDocument?.querySelector('[data-world-preview-img]');
 if(img)img.setAttribute('style',worldImageCss(v));
 for(const key of ['x','y','zoom']){
  const inp=panel.querySelector(`[data-world-image-axis="${key}"]`);
  const output=panel.querySelector(`[data-world-image-value="${key}"]`);
  if(inp)inp.value=v[key];
  if(output)output.textContent=key==='zoom'?v[key].toFixed(2)+'×':Math.round(v[key])+'%';
 }
}
function worldImageUpdateCopy(w){
 const frame=document.querySelector('#worldImageStudio [data-world-image-frame]');
 const inner=frame?.contentDocument;
 if(inner){
  const titles=inner.querySelectorAll('.ws5-name,.world-detail-hero-content h2');
  titles.forEach(t=>t.textContent=w.title||'UNNAMED WORLD');
  const copy=inner.querySelector('.ws5-summary');
  if(copy)copy.textContent=String(w.cardTeaser||'').trim()||w.summary||w.subtitle||'世界観の紹介は準備中です。';
  const subtitle=inner.querySelector('.world-detail-subtitle');
  if(subtitle)subtitle.textContent=w.subtitle||w.category||'ORIGINAL WORLD';
  const cat=inner.querySelector('.ws5-file-mark');
  if(cat)cat.innerHTML='<b>◆</b> FILE / '+String(doc().worlds.indexOf(w)+1).padStart(2,'0')+' &nbsp; '+esc(w.category||'WORLD ARCHIVE');
  const kicker=inner.querySelector('.world-detail-kicker');
  if(kicker)kicker.textContent='WORLD DOSSIER / '+String(doc().worlds.indexOf(w)+1).padStart(2,'0')+' · '+(w.category||'ARCHIVE');
  worldImageFit(frame);
 }
 const mini=document.querySelector('.edit-sidebar .mini-preview-info');
 if(mini){
  const t=mini.querySelector('strong'),p=mini.querySelector('p');
  if(t)t.textContent=w.title||'';
  if(p)p.textContent=String(w.cardTeaser||'').trim()||w.summary||'';
 }
}
function worldImageScheduleSave(){
 clearTimeout(state.worldImageSaveTimer);
 state.worldImageSaveTimer=setTimeout(()=>{state.worldImageSaveTimer=null;persist('WORLD画像の表示位置を保存したよ')},300);
}
function worldImageSetAxis(axis,value){
 const w=world();if(!w||!w.image||!['x','y','zoom'].includes(axis))return;
 const mode=worldImageActiveMode(),v=worldImageValues(w,mode);
 const num=Number(value);if(!Number.isFinite(num))return;
 v[axis]=axis==='zoom'?Math.max(.65,Math.min(2.5,num)):Math.max(-100,Math.min(100,num));
 w.worldImageCrop={...(w.worldImageCrop||{}),[mode]:v};
 worldImageSync();
 worldImageScheduleSave();
}
function worldImageDragStart(e){
 const stage=e.target.closest?.('[data-world-image-drag]');
 if(!stage||e.button!==0||!world()?.image||state.section!=='worlds')return;
 const frame=stage.querySelector('[data-world-image-frame]');
 const img=frame?.contentDocument?.querySelector('[data-world-preview-img]');
 if(!img)return;
 const vals=worldImageValues(world(),worldImageActiveMode());
 const scale=Number(stage.dataset.worldPreviewScale)||1;
 state.worldImageDrag={pointerId:e.pointerId,stage,img,scale,startX:e.clientX,startY:e.clientY,origin:vals,moved:false};
 stage.classList.add('is-dragging');
 stage.setPointerCapture?.(e.pointerId);
 e.preventDefault();
}
function worldImageDragMove(e){
 const drag=state.worldImageDrag;
 if(!drag||e.pointerId!==drag.pointerId)return;
 const stepX=(e.clientX-drag.startX)*100/Math.max(1,drag.img.offsetWidth*drag.scale*drag.origin.zoom);
 const stepY=(e.clientY-drag.startY)*100/Math.max(1,drag.img.offsetHeight*drag.scale*drag.origin.zoom);
 const x=Math.round(Math.max(-100,Math.min(100,drag.origin.x+stepX)));
 const y=Math.round(Math.max(-100,Math.min(100,drag.origin.y+stepY)));
 if(x===drag.origin.x&&y===drag.origin.y&&!drag.moved)return;
 drag.moved=true;
 const w=world(),mode=worldImageActiveMode();
 w.worldImageCrop={...(w.worldImageCrop||{}),[mode]:{...worldImageValues(w,mode),x,y}};
 worldImageSync();
}
function worldImageDragEnd(e){
 const drag=state.worldImageDrag;
 if(!drag||e.pointerId!==drag.pointerId)return;
 drag.stage.classList.remove('is-dragging');
 if(drag.stage.hasPointerCapture?.(e.pointerId))drag.stage.releasePointerCapture(e.pointerId);
 state.worldImageDrag=null;
 if(drag.moved)worldImageScheduleSave();
}
function worldGalleryEditor(w){return `<section class="form-section"><h3>WORLD GALLERY / 共有ギャラリー</h3><p class="hint">このWORLDのCONNECTED CASTの下に表示します。画像の縦横比は維持し、説明は任意です。上下で表示順を変更できます。画像が未登録なら公開画面には表示されません。</p>${galleryBatchPicker('world')}${(w.gallery||[]).map((g,i)=>`<div class="multi-row"><div class="multi-heading"><strong>ARTWORK / ${String(i+1).padStart(2,'0')}</strong><div class="admin-toolbar">${btn('repeat-up','↑','small',`data-repeat="worldGallery" data-index="${i}"`)}${btn('repeat-down','↓','small',`data-repeat="worldGallery" data-index="${i}"`)}${btn('repeat-del','削除','small danger',`data-repeat="worldGallery" data-index="${i}"`)}</div></div><div class="image-slot"><img src="${esc(g.image||'')}" alt=""><div class="slot-info"><input type="file" data-world-gallery-image="${i}" accept="image/*"><div class="form-field"><label>画像の説明</label><input data-repeat="worldGallery" data-index="${i}" data-field="caption" value="${esc(g.caption||'')}"></div></div></div></div>`).join('')}${btn('repeat-add','＋ 空の画像枠を追加','small',`data-repeat="worldGallery"`)}</section>`}
function worldForm(w){return `${headline('02 / WORLD EDIT','EDIT WORLD',`世界観：${w.title}`,btn('delete-world','WORLDを削除','danger',`data-id="${esc(w.id)}"`))}<div class="edit-layout"><div class="edit-main"><div class="form-section"><h3>WORLD DATA / 作品・世界観</h3><div class="form-grid">${f('WORLD名','title',w.title)}${f('副題・ストーリータイトル','subtitle',w.subtitle)}${f('ジャンル / TYPE','category',w.category)}${f('WORLD代表URL（任意・詳細画面に表示）','link',w.link)}${f('WORLD SELECT用の短い紹介文（1〜2行）','cardTeaser',w.cardTeaser||'',{wide:true,placeholder:'例：希少種への国家保護の知らせが、ロジエ邸の平穏を揺るがす。'})}${f('WORLD DETAIL用の紹介文（本文）','summary',w.summary,{wide:true,area:true,rows:5})}<div class="form-field wide"><label>メイン画像</label>${imageSlot(w,'image','WORLD キービジュアル','この世界を紹介する画像')}</div>${worldImageStudio(w)}<div class="form-field wide"><label>WORLDテーマカラー</label><div class="color-input"><input type="color" data-world-color="accent" value="${cleanColor(w.accent)}"><input type="text" data-world-hex="accent" value="${cleanColor(w.accent)}"></div></div></div></div><div class="form-section"><h3>STORY FILES / このWORLDの複数作品</h3><p class="hint">本編・派生作品を何本でも登録できます。URLがある作品には外部リンクが表示されます。作品名だけの登録もOK。↑↓で順序を変更できます。</p>${repeatRows('worldStories',w.stories||[],[['label','区分（例：MAIN STORY）'],['title','作品タイトル',true],['description','短い紹介文',true],['url','zeta等の作品URL',true]])}${btn('repeat-add','＋ WORLDに作品を追加','small',`data-repeat="worldStories"`)}</div><div class="form-section"><h3>CAST CONNECTION / 登場キャラ</h3><div class="chip-line">${doc().characters.map(c=>`<label class="chip-check"><input type="checkbox" data-assignment-char="${esc(c.id)}" ${c.worldIds?.includes(w.id)?'checked':''}> ${esc(c.name)}</label>`).join('')}</div></div>${worldGalleryEditor(w)}${btn('show-worlds','← WORLD一覧へ')}</div><aside class="edit-sidebar"><div class="mini-preview" style="--preview-accent:${cleanColor(w.accent)}"><div class="mini-preview-head">WORLD ARCHIVE</div><div class="mini-preview-art"><img src="${esc(w.image||'')}" alt=""></div><div class="mini-preview-info"><strong>${esc(w.title)}</strong><p>${esc(String(w.cardTeaser||'').trim()||w.summary)}</p></div></div></aside></div>`}
function renderTags(){const d=doc();return `${headline('03 / TAXONOMY','TAG DATABASE','キャラ編集画面から自動登録された共通タグの一覧です。名前の一括変更・使用数の確認ができます。',btn('new-tag','＋ NEW TAG','accent'))}<div class="admin-card"><div class="admin-kicker">SHARED TAG LIBRARY</div><p>登録済みのタグを一覧・整理できます。新しいタグは各キャラのPROFILEから直接追加できます。</p>${d.tags.map(t=>{const n=d.characters.filter(c=>c.tagIds?.includes(t.id)).length;return `<div class="tag-manager-row"><span>⌗</span><input type="text" value="${esc(t.label)}" data-tag-name="${esc(t.id)}" aria-label="タグ名"><small>${n} CAST</small>${btn('delete-tag','削除','small danger',`data-id="${esc(t.id)}"`)}</div>`}).join('')}</div>`}
function completionEditor(t){
 const s=window.CAST_COMPLETION?.settings(t)||{mode:'default',image:'',duration:2.8,size:100,sound:true};
 const n=doc().characters.filter(c=>c.published!==false).length;
 return '<section class="form-section cv-editor"><div class="admin-kicker">DISCOVERY CONTROL / ACHIEVEMENT</div><h3>COMPLETION BANNER / 達成バナー</h3><p class="hint">全公開キャラクターの発見を完了した時に表示。標準はSIGNAL VERIFIED。試再生は発見ログ・公開データに影響しません。</p><div class="cv-controls"><div class="form-field"><label for="cvMode">BANNER MODE</label><select id="cvMode" data-completion="mode"><option value="default"'+(s.mode==='default'?' selected':'')+'>DEFAULT / SIGNAL VERIFIED</option><option value="custom"'+(s.mode==='custom'?' selected':'')+'>CUSTOM / オリジナル画像</option></select></div><div class="form-field"><label for="cvDuration">表示時間 <b id="cvDurationValue">'+s.duration.toFixed(1)+'秒</b></label><input id="cvDuration" type="range" min="1.5" max="5" step=".1" value="'+s.duration+'" data-completion="duration"></div><div class="form-field"><label for="cvSize">表示サイズ <b id="cvSizeValue">'+s.size+'%</b></label><input id="cvSize" type="range" min="60" max="140" step="5" value="'+s.size+'" data-completion="size"></div><div class="form-field"><label><input type="checkbox" data-completion="sound" '+(s.sound?'checked':'')+'> 達成効果音 ON</label><p class="hint">プレイヤーの音量・ミュートに従います。</p></div></div><div class="cv-editor-preview">'+(s.mode==='custom'&&s.image?'<img src="'+esc(s.image)+'" alt="カスタムバナー">':(window.CAST_COMPLETION?.artwork(n)||'SIGNAL VERIFIED'))+'</div><div class="cv-file"><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-completion-upload aria-label="達成バナー画像を登録">'+(s.image?btn('completion-clear','画像を外す','small danger'):'')+'</div><p class="hint">'+(s.image?'◆ CUSTOM IMAGE / 登録済み':'◇ CUSTOM IMAGE / 未登録')+' — 1600×600px推奨。5MB以下のPNG / WebP / JPEG / GIF。透過・元の縦横比を維持。画像なし・読み込み失敗時は標準バナーを表示します。</p><div class="form-actions">'+btn('completion-test','▷ TEST COMPLETION EFFECT','accent')+btn('completion-reset','RESET SETTINGS','small')+'</div></section>';
}
function completionModel(){const d=doc();d.site=d.site||{};return d.site.completion={...(window.CAST_COMPLETION?.settings(d.site)||{mode:'default',image:'',duration:2.8,size:100,sound:true})}}
function updateCompletion(el){
 const k=el.dataset.completion,s=completionModel();
 if(k==='mode'){s.mode=el.value==='custom'?'custom':'default';persist();render();return}
 if(k==='sound')s.sound=el.checked;
 if(k==='duration'){s.duration=Math.max(1.5,Math.min(5,Number(el.value)||2.8));if($('cvDurationValue'))$('cvDurationValue').textContent=s.duration.toFixed(1)+'秒'}
 if(k==='size'){s.size=Math.max(60,Math.min(140,Number(el.value)||100));if($('cvSizeValue'))$('cvSizeValue').textContent=s.size+'%'}
 persist('達成演出の設定を保存したよ')
}
async function uploadCompletion(el){
 const file=el.files?.[0];if(!file||soundBusy||previewBusy)return;
 if(!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)||file.size>5*1024*1024||!file.size){notify('5MB以下のPNG / WebP / JPEG / GIF画像を選んでね');return}
 const panel=$('adminContent'),button=$('adminPublish');soundBusy=true;el.disabled=true;panel.inert=true;if(button)button.disabled=true;
 try{
  const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();if(!img.naturalWidth)throw Error('画像を開けません')}finally{URL.revokeObjectURL(url)}
  const ref=await api.storePrivateImage(file),site=doc().site,old=site.completion;
  site.completion={...completionModel(),image:ref,mode:'custom'};
  if(!(await api.saveDraft())){site.completion=old;throw Error(api.getLastError?.()||'下書き保存に失敗しました')}
  render();notify('達成バナーを下書きに登録したよ')
 }catch(e){notify('バナー登録に失敗：'+(e.message||String(e)))}finally{soundBusy=false;el.disabled=false;panel.inert=false;if(button)button.disabled=false}
}
async function testCompletion(el){
 if(!window.CAST_COMPLETION)return;
 const s=window.CAST_COMPLETION.settings(doc().site),n=doc().characters.filter(c=>c.published!==false).length;
 // Unlock the sound graph in the original click, before awaiting a signed URL.
 if(s.sound)window.dispatchEvent(new Event('cast-completion-preview-audio'));
 el.disabled=true;
 try{if(s.mode==='custom'&&api.isPrivateImage(s.image)){try{s.image=await api.imagePreviewURL(s.image)}catch{s.image='';notify('画像を取得できないため標準バナーで試再生します')}}await window.CAST_COMPLETION.play({completion:s},n,{preview:true})}
 catch(e){notify('達成演出の試再生に失敗：'+(e.message||String(e)))}finally{el.disabled=false}
}

// Update history is part of the existing cloud draft and publish workflow.
const C=window.CAST_SITE_CONTENT;
const newsCategories={cast:'キャラクター',world:'世界観',music:'音楽',site:'サイト'};
const siteDraft=()=>doc().site||(doc().site={...api.initial.site});
function newsRows(){return C.ensureNews(siteDraft())}
function newsDate(){
 const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
 const part=type=>p.find(x=>x.type===type).value;
 return part('year')+'-'+part('month')+'-'+part('day');
}
function renderNewsEditor(){
 const rows=[...newsRows()].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
 const latest=rows.find(e=>e.published!==false&&C.validNews(e));
 const row=e=>`<section class="form-section admin-news-entry" data-news-row="${esc(e.id)}">
 <div class="admin-news-rowhead"><h3><span class="admin-news-date">${esc(e.date||'日付未設定')}</span> <span class="admin-news-status">${e.published===false?'非公開':e===latest?'最新情報':C.validNews(e)?'公開対象':'未入力'}</span></h3>${btn('news-delete','削除','danger',`data-id="${esc(e.id)}"`)}</div>
 <div class="form-grid"><div class="form-field"><label for="news-date-${esc(e.id)}">日付</label><input id="news-date-${esc(e.id)}" type="date" data-news-field="date" value="${esc(e.date)}" required></div>
 <div class="form-field"><label for="news-category-${esc(e.id)}">カテゴリー</label><select id="news-category-${esc(e.id)}" data-news-field="category">${Object.entries(newsCategories).map(([k,label])=>`<option value="${k}"${(e.category||'site')===k?' selected':''}>${label}</option>`).join('')}</select></div>
 <div class="form-field wide"><label for="news-title-${esc(e.id)}">更新内容（日本語・一文）</label><input id="news-title-${esc(e.id)}" type="text" data-news-field="title" value="${esc(e.title)}" placeholder="例：新しいキャラクターを追加しました。" required></div></div>
 <label class="admin-news-publish"><input type="checkbox" data-news-field="published"${e.published!==false?' checked':''}> サイト公開時に表示する</label>
 </section>`;
 return headline('10 / NEWS ARCHIVE','NEWS / 更新情報','日付・カテゴリー・一文の更新内容を管理します。',btn('news-add','＋ 更新情報を追加','accent'))+
 `<section class="form-section"><p class="hint">新しい順に3件がセレクト画面の下に表示され、最新1件が上部の通知になります。既存の更新情報を修正しても通知は再表示されません。日付は表示用で、予約公開ではありません。</p><div class="form-actions">${btn('news-preview','更新履歴をプレビュー ↗','accent')}${btn('news-localize','英語・韓国語の翻訳管理 ↗')}</div></section>`+
 (rows.length?rows.map(row).join(''):'<section class="form-section"><p class="hint">更新情報はまだありません。「＋ 更新情報を追加」から登録できます。</p></section>');
}
function updateNewsField(el){
 const key=el.dataset.newsField,entry=newsRows().find(e=>e.id===el.closest('[data-news-row]')?.dataset.newsRow);
 if(!entry||!['date','category','title','published'].includes(key))return;
 entry[key]=key==='published'?el.checked:el.value;
 persist('更新情報を下書きに保存しました');
 if(key==='published'){render();return}
 const rows=[...newsRows()].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
 const latest=rows.find(e=>e.published!==false&&C.validNews(e));
 for(const card of document.querySelectorAll('[data-news-row]')){
  const row=rows.find(e=>e.id===card.dataset.newsRow);if(!row)continue;
  card.querySelector('.admin-news-date').textContent=row.date||'日付未設定';
  card.querySelector('.admin-news-status').textContent=row.published===false?'非公開':row===latest?'最新情報':C.validNews(row)?'公開対象':'未入力';
 }
}
function policyEditor(t,kind,title){
 const ready=C.active(t,kind)||!!C.match(kind,C.source(t,kind),'ja');
 if(!ready)return `<section class="form-section"><h3>${esc(title)}</h3><p class="hint">現在は従来の文章形式です。文章の内容を維持したままカード編集に切り替えられます。</p><div class="form-field"><label>現在の案内文</label><textarea data-site-field="${kind}" rows="5">${esc(t[kind]||'')}</textarea></div><div class="form-actions">${btn('policy-enable','OK / NG カード編集に切り替える','accent',`data-kind="${kind}"`)}</div></section>`;
 const values=C.policyFields(t,kind);
 const field=([suffix,label])=>`<div class="form-field${['Lead','Note'].includes(suffix)?' wide':''}"><label for="policy-${kind}-${suffix}">${esc(label)}</label><textarea id="policy-${kind}-${suffix}" data-policy-kind="${kind}" data-policy-part="${suffix}" rows="${suffix==='Allowed'||suffix==='Prohibited'?4:3}">${esc(values[suffix])}</textarea></div>`;
 return `<section class="form-section"><h3>${esc(title)}</h3><p class="hint">OK・NGは1行につき1項目。改行で項目を追加できます。空欄のカードや補足文は表示されません。</p><div class="form-grid">${C.parts.map(field).join('')}</div></section>`;
}
function renderAboutEditor(){
 const t={...api.initial.site,...(doc().site||{})};
 if(!String(t.faTag||'').trim())t.faTag='#まじむり受信中';
 const aboutField=(title,key,area=false,rows=4)=>`<div class="form-field wide"><label>${esc(title)}</label>${area?`<textarea data-site-field="${key}" rows="${rows}">${esc(t[key]||'')}</textarea>`:`<input type="text" data-site-field="${key}" value="${esc(t[key]||'')}">`}</div>`;
 return `${headline('04 / SITE INFORMATION','ABOUT & POLICY','ABOUTページ・画像利用案内・作者SNSリンクをここで編集。公開前に内容を確認してね。')}
 <section class="form-section"><h3>ABOUT / サイト紹介</h3><div class="form-grid">${aboutField('ABOUT 見出し','title')}${aboutField('このサイトについて','intro',true,5)}</div></section>
 ${policyEditor(t,'imagePolicy','IMAGE POLICY / 画像について')}
 ${policyEditor(t,'fanPolicy','FAN WORKS / 二次創作・ファンアート')}
 <section class="form-section"><h3>COMMUNITY / スクリーンショット・投稿タグ</h3><div class="form-grid">${aboutField('zetaトークスクショについて','screenshotPolicy',true,5)}${aboutField('共通投稿タグ（FA・zetaスクショ・感想）','faTag')}</div></section>
 <section class="form-section"><h3>CREATOR LINKS / 作者リンク</h3><p class="hint">URLを登録するとABOUTとサイト下部にボタンが表示されます。未入力なら表示しません。</p><div class="form-grid">${aboutField('XプロフィールURL','xUrl')}${aboutField('zetaクリエイターページURL','zetaUrl')}</div></section>
 <section class="form-section"><h3>NEW SIGNAL / 新着ラベル</h3><p class="hint">新規キャラが初めて公開された日から指定日数「NEW」を表示。既存キャラの編集ではカウントがリセットされません。0ならオフ。</p><div class="form-grid"><div class="form-field"><label>NEWの表示日数（0〜90日）</label><input type="number" data-site-days min="0" max="90" value="${Math.max(0,Math.min(90,Number(t.newDays)||0))}"></div></div></section>
 ${featuredSettings(t)}
 ${completionEditor(t)}
 ${soundEditor(doc().site,'site')}
 <div class="form-actions">${btn('preview-about','ABOUTをプレビュー ↗','accent')}</div>`;
}
function renderPublish(){const d=doc();return `${headline('06 / DEPLOYMENT','CLOUD PUBLISH / BACKUP EXPORT','キャラクターやWORLDを公開するときは上部の「サイトに公開する」を使ってね。データをSupabaseへ公開し、訪問者側から読み取れるか確認します。ZIPは手動バックアップ用です。')}<div class="admin-two"><div class="admin-card"><div class="admin-kicker">01 / READY TO DEPLOY</div><h3>公開用ZIPを書き出す ↗</h3><p>「公開対象」にしたキャラだけ出力し、WORLDはチェックで選択できます。<strong>元画像を改変せず</strong>、登録データの画像を書き出すよ。</p><div class="publish-select" id="publishSelections"><p>CHARACTERS</p>${d.characters.map((c,i)=>`<label><input type="checkbox" data-pub-char="${esc(c.id)}" ${c.published!==false?'checked':''}><span>${String(i+1).padStart(3,'0')} / ${esc(c.name)}</span></label>`).join('')}<p>WORLDS</p>${d.worlds.map((w,i)=>`<label><input type="checkbox" data-pub-world="${esc(w.id)}" ${w.published!==false?'checked':''}><span>${String(i+1).padStart(2,'0')} / ${esc(w.title)}</span></label>`).join('')}</div>${btn('export-publish','↓ 公開用ZIPを作成','accent')}<p class="admin-publish-status" id="publishStatus">まだ書き出していません。</p></div><div class="admin-card"><div class="admin-kicker">02 / PUBLICATION RULES</div><h3>公開データとデザインの違い</h3><p>キャラ・WORLD・ABOUTの文章や画像は、上部の公開ボタンからSupabaseへ反映します。公開後は訪問者と同じ読み取り権限で照合します。</p><p>サイトのレイアウト・HTML・CSS・JavaScriptはGitHub Pagesで管理し、この公開ボタンでは変更しません。</p><div class="backup-box"><strong>公開リポジトリの注意</strong><p>非公開キャラを除外しても、既にGitHubに存在する古いファイルは自動削除されません。機密データはGitHubへ載せないでね。</p></div>${btn('show-backup','← JSONバックアップを確認','small')}</div></div>`}
function renderBackup(){return `${headline('04 / CLOUD WORKSPACE','BACKUP','下書きはクラウドに保存されます。定期的なJSONバックアップもおすすめ！')}<div class="backup-box"><strong>IMPORTANT / 試作品の保存範囲</strong><p>下書きはログイン中の管理者だけが読み書きできるSupabaseのデータベースに保存されます。新しく登録した画像は下書きでは非公開、公開時に公開用画像としてアップロードされます。定期的にJSONバックアップも保存してください。</p></div><div class="admin-two"><div class="admin-card"><h3>EXPORT DATA ↗</h3><p>登録したキャラ、WORLD、タグ、アップロード画像をひとつのJSONとして保存します。定期的な書き出し推奨。</p>${btn('export','↓ JSONバックアップを書き出す','accent')}</div><div class="admin-card"><h3>IMPORT DATA ↙</h3><p>以前書き出したCAST / SIGNAL v5のJSONバックアップを読み込み、下書き全体を置き換えます。</p><input type="file" id="backupInput" accept="application/json,.json" style="font-size:12px;max-width:100%;margin-top:14px"></div></div><div class="admin-card" style="margin-top:18px"><h3>RESTORE PUBLISHED DATA</h3><p>現在の公開用データで下書きを置き換えます。未公開の変更は失われます。</p>${btn('reset','公開中のデータに下書きを戻す','danger')}</div>`}

/* Mirror the live selected rail card's inner image aspect ratio. The rail
   resizes with both viewport dimensions; a fixed 2.78 editor ratio did not. */
function syncRailCropAspect(){
 const live=document.querySelector('#v5Stack .v5-item[data-slot="3"] .v5-card-inner');
 const w=live?.offsetWidth||0,h=live?.offsetHeight||0;
 const ratio=w>0&&h>0?Math.max(1.25,Math.min(3.7,w/h)):2.25;
 const editor=document.querySelector('#admin .v15-icon-studio');
 if(editor)editor.style.setProperty('--v15-live-card-ratio',String(ratio));
}
window.addEventListener('resize',()=>{
 if(document.querySelector('#admin .v15-icon-studio'))syncRailCropAspect();
},{passive:true});

let resourceReport=null,resourceBusy=false,resourceError='',resourceBucket='cast-signal-media',resourceStatus='all',resourceType='all',resourceMode='grid',resourceSort='recent',resourceQuery='',resourcePage=0,resourceSelection=new Set(),resourceURLs=new Map(),resourceObserver=null;
const resourceMB=n=>n==null?'容量不明':(n/1000000).toFixed(2)+' MB';
const resourceSum=files=>files.reduce((sum,f)=>sum+(f.size||0),0);
const resourceKind=f=>f.type.startsWith('image/')?'image':f.type.startsWith('audio/')?'audio':'other';
const resourceSafe=f=>!f.referenced&&f.manageable&&resourceReport&&!resourceReport.missing.length&&!resourceReport.warnings.length;
const resourceFiles=()=>resourceReport?.files||[];
const resourceSelected=()=>resourceFiles().filter(f=>resourceSelection.has(f.id)&&resourceSafe(f)&&f.bucket===resourceBucket);
const resourceFiltered=()=>resourceFiles().filter(f=>f.bucket===resourceBucket&&(resourceStatus==='all'||f.referenced===(resourceStatus==='used'))&&(resourceType==='all'||resourceKind(f)===resourceType)&&(!resourceQuery||[f.path,...f.refs].join(' ').toLowerCase().includes(resourceQuery.toLowerCase()))).sort((a,b)=>resourceSort==='size'?(b.size||0)-(a.size||0):resourceSort==='old'?a.created.localeCompare(b.created):b.created.localeCompare(a.created));
const resourcePageFiles=()=>resourceFiltered().slice(resourcePage*18,(resourcePage+1)*18);
const rButton=(action,label,active=false,disabled=false)=>'<button type="button" data-r-action="'+esc(action)+'" class="'+(active?'active':'')+'" '+(disabled?'disabled':'')+'>'+esc(label)+'</button>';
const resourceDisc=()=>'<div class="rm-audioart"><div class="rm-disc"></div><span>MP3 / AUDIO</span></div>';
function renderResources(){
 const all=resourceFiles(),r=resourceReport,unknown=all.filter(f=>f.size===null).length;
  const buckets=[['cast-signal-media','◈ PUBLIC MEDIA','CLOUDFLARE R2'],['cast-private-media','◇ PRIVATE MEDIA','SUPABASE / DRAFT'],['cast-public-media','◇ LEGACY MEDIA','SUPABASE / OLD PUBLIC']];
  const capacity=(title,files,limit)=>{const used=resourceSum(files.filter(f=>f.referenced)),unused=resourceSum(files.filter(f=>!f.referenced)),total=used+unused;return '<div class="rm-capacity-panel"><div class="rm-overline"><div><div class="rm-micro">'+title+'</div><div class="rm-num">'+(r?resourceMB(total):'—')+' <small>/ '+(limit/1000000).toLocaleString('en-US')+' MB（参考）</small></div></div><strong>'+(r?(total/limit*100).toFixed(2)+'%':'—')+'</strong></div><div class="rm-capacity"><i style="width:'+Math.min(100,used/limit*100)+'%"></i><i class="unref" style="width:'+Math.min(100,unused/limit*100)+'%"></i></div><div class="rm-legend"><span><i></i>参照中 '+resourceMB(used)+'</span><span><i class="unref"></i>未参照候補 '+resourceMB(unused)+'</span></div></div>'};
 const filtered=resourceFiltered();resourcePage=Math.min(resourcePage,Math.max(0,Math.ceil(filtered.length/18)-1));const page=resourcePageFiles(),selected=resourceSelected();
 const count=filtered.length;
 const card=f=>{
 const selected=resourceSelection.has(f.id),used=f.referenced,kind=resourceKind(f);
 return '<article class="rm-file '+(selected?'checked':'')+'"><label class="rm-pick" title="'+(used?'参照中・選択不可':!f.manageable?'作成直後・管理対象外':'削除候補に選択')+'"><input type="checkbox" data-r-pick="'+esc(f.id)+'" '+(selected?'checked ':'')+(!resourceSafe(f)?'disabled':'')+' aria-label="ファイルを選択"></label><button type="button" class="rm-visual" data-r-preview="'+esc(f.id)+'" aria-label="ファイルをプレビュー">'+(kind==='audio'?resourceDisc():kind==='image'?'<img loading="lazy" decoding="async" data-r-thumb="'+esc(f.id)+'" alt="ファイル画像">':'<span>FILE</span>')+'</button><div class="rm-body"><div class="rm-status '+(used?'used':'')+'">'+(used?'◆ REFERENCED':'◇ UNREFERENCED')+'</div><div class="rm-filename" title="'+esc(f.path)+'">'+esc(f.refs[0]||f.path.split('/').pop())+'</div><div class="rm-meta"><span>'+esc(f.created?f.created.slice(0,10):'—')+' / '+kind.toUpperCase()+'</span><strong>'+resourceMB(f.size)+'</strong></div>'+(used?'<div class="rm-reftext">'+esc(f.refs.join(' · ')||'文書内に参照あり')+'</div>':'')+'</div></article>';
 };
 return '<section id="rm-root" aria-label="RESOURCE MONITOR"><div class="rm-head"><div><div class="rm-kicker">07 / RESOURCE MANAGEMENT</div><h2>RESOURCE MONITOR.</h2><p>画像・音源の容量管理と未参照ファイルの確認。</p></div>'+rButton('scan',resourceBusy?'SCANNING…':'↻ SCAN STORAGE',false,resourceBusy)+'</div>'+
 (resourceError?'<div class="rm-warning" role="alert">'+esc(resourceError)+'</div>':'')+
 '<div class="rm-overview"><div class="rm-capacity-layout">'+capacity('CLOUDFLARE R2 / PUBLIC',all.filter(f=>f.bucket==='cast-signal-media'),10000000000)+capacity('SUPABASE / PRIVATE + LEGACY',all.filter(f=>f.bucket!=='cast-signal-media'),1000000000)+'</div><p>published/ 内の現在の管理対象容量。R2無料枠は月10 GB-month、Supabaseは1 GBの参考値。請求上の使用量ではありません。'+(unknown?' サイズ不明 '+unknown+'件。':'')+'</p></div>'+
 '<div class="rm-buckets">'+buckets.map(([b,label,sub])=>{const f=all.filter(x=>x.bucket===b);return '<button type="button" class="rm-bucket '+(resourceBucket===b?'active':'')+'" data-r-bucket="'+b+'"><div><div class="rm-label">'+label+'</div><div class="rm-micro">'+sub+'</div><div class="rm-micro">'+(r?f.length+' FILES / 未参照候補 '+f.filter(x=>!x.referenced).length+'件':'未スキャン')+'</div></div><strong>'+(r?resourceMB(resourceSum(f)):'—')+'</strong></button>'}).join('')+'</div>'+
 (r?'<p class="rm-docsize">DOCUMENT SIZE / 下書き '+resourceMB(r.draftBytes)+' · 公開 '+resourceMB(r.publishedBytes)+'　｜　SCAN '+esc(new Date(r.scannedAt).toLocaleString('ja-JP'))+'</p>':'')+
 (r&&(r.missing.length||r.warnings.length)?'<div class="rm-warning">一覧に不整合があります。参照先未確認 '+r.missing.length+'件 / 対象外フォルダ '+r.warnings.length+'件。安全のため削除を無効化しています。</div>':'')+
 '<div class="rm-section"><div class="rm-section-head"><div><h3>FILE DATABASE.</h3><div class="rm-micro">'+esc(resourceBucket)+' / published</div></div><span class="rm-count">'+count+' FILES</span></div><div class="rm-filters"><div class="rm-group">'+[['unused','未参照'],['used','参照中'],['all','ALL']].map(([v,l])=>rButton('status:'+v,l,resourceStatus===v)).join('')+'</div><div class="rm-group">'+[['all','ALL'],['image','IMAGE'],['audio','AUDIO']].map(([v,l])=>rButton('type:'+v,l,resourceType===v)).join('')+'</div><input class="rm-search" id="rm-search" placeholder="ファイル名・参照先を検索" value="'+esc(resourceQuery)+'"><select id="rm-sort" aria-label="並べ替え">'+[['recent','新着順'],['old','古い順'],['size','容量順']].map(([v,l])=>'<option value="'+v+'" '+(resourceSort===v?'selected':'')+'>'+l+'</option>').join('')+'</select><div class="rm-group">'+rButton('mode:grid','▦ GRID',resourceMode==='grid')+rButton('mode:list','☰ LIST',resourceMode==='list')+'</div></div>'+
 '<div class="rm-selectline"><label><input type="checkbox" id="rm-selectpage" '+(!page.some(resourceSafe)?'disabled ':'')+(page.some(resourceSafe)&&page.filter(resourceSafe).every(f=>resourceSelection.has(f.id))?'checked':'')+'> このページ</label>'+rButton('selectall','絞り込み全件',false,!filtered.some(resourceSafe))+rButton('clear','選択解除',false,!selected.length)+'</div>'+
 '<div class="rm-grid '+(resourceMode==='list'?'list':'')+'">'+(page.map(card).join('')||'<div class="rm-empty">'+(r?'条件に一致するファイルはありません。':'SCAN STORAGE を押して実データを取得してください。')+'</div>')+'</div>'+
 '<div class="rm-pagination">'+rButton('prev','← PREV',false,!resourcePage)+'<span>'+(count?(resourcePage*18+1)+'–'+Math.min(count,(resourcePage+1)*18)+' / '+count:'0 FILES')+'</span>'+rButton('next','NEXT →',false,(resourcePage+1)*18>=count)+'</div><div class="rm-bar"><div><strong>'+selected.length+'件選択 / '+resourceMB(resourceSum(selected))+'</strong><p>削除は確認後のみ。参照中・作成後10分未満・対象外は選択不可。</p></div>'+rButton('review','REVIEW & DELETE ↗',false,!selected.length||resourceBusy)+'</div></div><p class="rm-footnote">未参照候補は削除可能と断定できません。外部直リンク・古いバックアップは照合できない場合があります。LEGACYは移行前の旧公開ファイルです。</p><dialog id="rm-dialog"></dialog></section>';
}
function refreshResourceView(){const root=$('rm-root');if(!root)return;const focus=document.activeElement?.id==='rm-search',pos=focus?document.activeElement.selectionStart:null;const scroll=root.parentElement?.scrollTop;root.outerHTML=renderResources();if(scroll!=null)$('rm-root').parentElement.scrollTop=scroll;bindResources();if(focus){const q=$('rm-search');q.focus();q.setSelectionRange(pos,pos)}}
async function resourceURL(f){let cached=resourceURLs.get(f.id);if(!cached||Date.now()-cached.time>45*60*1000){cached={time:Date.now(),promise:api.resourcePreview(f.bucket,f.path).catch(e=>{resourceURLs.delete(f.id);throw e})};resourceURLs.set(f.id,cached)}return cached.promise}
function bindResources(){
 const root=$('rm-root');if(!root)return;
 resourceObserver?.disconnect();resourceObserver=null;
 const check=$('rm-selectpage'),page=resourcePageFiles().filter(resourceSafe);if(check)check.indeterminate=page.some(f=>resourceSelection.has(f.id))&&!page.every(f=>resourceSelection.has(f.id));
 const load=async img=>{const f=resourceFiles().find(x=>x.id===img.dataset.rThumb);if(!f)return;try{const url=await resourceURL(f);if(img.isConnected)img.src=url}catch{if(img.isConnected)img.alt='画像取得失敗'}};
 const observer='IntersectionObserver' in window?new IntersectionObserver(entries=>{for(const x of entries)if(x.isIntersecting){observer.unobserve(x.target);load(x.target)}},{rootMargin:'120px'}):null;
 resourceObserver=observer;root.querySelectorAll('[data-r-thumb]').forEach(img=>observer?observer.observe(img):load(img));
 root.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.rPreview){openResourcePreview(b.dataset.rPreview);return}if(b.dataset.rBucket){resourceBucket=b.dataset.rBucket;resourceStatus='all';resourceSelection.clear();resourcePage=0;refreshResourceView();return}const action=b.dataset.rAction;if(!action)return;if(action==='scan'){scanResourcesUI();return}if(action==='review'){reviewResources();return}if(action==='clear')resourceSelection.clear();else if(action==='selectall')resourceFiltered().filter(resourceSafe).forEach(f=>resourceSelection.add(f.id));else if(action==='prev')resourcePage--;else if(action==='next')resourcePage++;else if(action.startsWith('status:')){resourceStatus=action.split(':')[1];resourcePage=0}else if(action.startsWith('type:')){resourceType=action.split(':')[1];resourcePage=0}else if(action.startsWith('mode:'))resourceMode=action.split(':')[1];refreshResourceView()};
 root.onchange=e=>{const v=e.target;if(v.id==='rm-sort'){resourceSort=v.value;resourcePage=0}else if(v.id==='rm-selectpage'){page.forEach(f=>v.checked?resourceSelection.add(f.id):resourceSelection.delete(f.id))}else if(v.dataset.rPick){const f=resourceFiles().find(x=>x.id===v.dataset.rPick);if(f&&resourceSafe(f)){v.checked?resourceSelection.add(f.id):resourceSelection.delete(f.id)}}else return;refreshResourceView()};
 const search=$('rm-search');const applySearch=()=>{resourceQuery=search.value;resourcePage=0;refreshResourceView()};search.oninput=e=>{if(!e.isComposing)applySearch()};search.oncompositionend=applySearch;
}
async function scanResourcesUI(){
 if(resourceBusy)return;resourceBusy=true;resourceError='';resourceReport=null;resourceSelection.clear();resourceURLs.clear();refreshResourceView();
 try{resourceReport=await api.scanResources()}catch(e){resourceError='スキャン失敗：'+(e.message||String(e))}finally{resourceBusy=false;if(state.section==='resources')refreshResourceView()}
}
function resourceDialog(title,body,actions){
 const d=$('rm-dialog');d.innerHTML='<div class="rm-dialoghead"><div><div class="rm-kicker">FILE / SECURITY</div><h3>'+esc(title)+'</h3></div><button type="button" data-r-close>CLOSE ×</button></div><div class="rm-dialogbody">'+body+'</div><div class="rm-dialogactions">'+actions+'</div>';d.querySelector('[data-r-close]').onclick=()=>d.close();d.onclose=()=>{d.replaceChildren();d.oncancel=null};d.showModal();return d;
}
async function openResourcePreview(id){
 const f=resourceFiles().find(x=>x.id===id);if(!f)return;const kind=resourceKind(f);
 const d=resourceDialog('FILE / INSPECT','<div id="rm-preview-media"><p>プレビューを準備しています。</p></div><div class="rm-detailgrid"><div><span>BUCKET</span>'+esc(f.bucket)+'</div><div><span>SIZE / TYPE</span>'+resourceMB(f.size)+' / '+esc(f.type)+'</div><div><span>CREATED</span>'+esc(f.created?new Date(f.created).toLocaleString('ja-JP'):'不明')+'</div><div><span>REFERENCE</span>'+esc(f.referenced?'参照中（保護）':'未参照候補')+'</div></div><p class="rm-path">'+esc(f.path)+'</p><p>'+esc(f.refs.join(' / '))+'</p>','<button type="button" id="rm-download">↓ DOWNLOAD</button><button type="button" id="rm-inspect-pick" '+(!resourceSafe(f)?'disabled':'')+'>'+(resourceSelection.has(id)?'選択を解除':'削除候補に選択')+'</button>');
 d.querySelector('#rm-inspect-pick').onclick=()=>{if(!resourceSafe(f))return;resourceSelection.has(id)?resourceSelection.delete(id):resourceSelection.add(id);d.close();refreshResourceView()};
 const download=d.querySelector('#rm-download');download.onclick=async()=>{if(download.disabled)return;download.disabled=true;download.textContent='DOWNLOADING…';try{const blob=await api.downloadResource(f.bucket,f.path);const url=URL.createObjectURL(blob);try{const a=document.createElement('a');a.href=url;a.download=f.path.split('/').pop()||'resource';document.body.append(a);try{a.click()}finally{a.remove()}}finally{setTimeout(()=>URL.revokeObjectURL(url),60000)}notify('ダウンロードを開始しました')}catch(e){notify('ダウンロード失敗：'+(e.message||String(e)))}finally{if(download.isConnected){download.disabled=false;download.textContent='↓ DOWNLOAD'}}};
 const node=d.querySelector('#rm-preview-media');try{const url=await resourceURL(f);if(!d.open||!node.isConnected)return;node.replaceChildren();if(kind==='image'||kind==='audio'){const media=document.createElement(kind==='image'?'img':'audio');if(kind==='image'){media.className='rm-largeimg';media.alt='拡大画像'}else{media.controls=true;media.preload='none'}media.src=url;node.append(media)}else node.textContent='この形式のプレビューは未対応です'}catch(e){if(node.isConnected)node.textContent='プレビュー失敗：'+(e.message||String(e))}
}
function reviewResources(){
 const sel=resourceSelected();if(!sel.length||resourceBusy)return;
 const d=resourceDialog('削除前の最終確認','<div class="rm-warning">削除すると復元できません。現在の公開・下書きを再取得して照合します。必要なファイルは先にDOWNLOADで保存してください。LEGACYの削除は旧URLと移行前のバックアップに影響する場合があります。別タブ・別端末での編集・公開は停止してください。</div><p>'+sel.length+'件 / '+resourceMB(resourceSum(sel))+'</p><div class="rm-review-list">'+sel.map(f=>'<div>'+esc(f.path)+' / '+resourceMB(f.size)+'</div>').join('')+'</div><label><input type="checkbox" id="rm-ack"> 外部リンク・バックアップへの影響を確認しました</label><p class="rm-micro">削除対象： '+esc(resourceBucket)+' / 管理者権限と再照合が必要です。</p>','<button type="button" id="rm-cancel">CANCEL</button><button type="button" class="danger" id="rm-delete" disabled>削除を実行</button>');
 const ack=d.querySelector('#rm-ack'),del=d.querySelector('#rm-delete');ack.onchange=()=>del.disabled=!ack.checked;d.querySelector('#rm-cancel').onclick=()=>d.close();
 del.onclick=async()=>{if(!ack.checked||resourceBusy)return;resourceBusy=true;del.disabled=true;ack.disabled=true;d.querySelectorAll('button').forEach(b=>b.disabled=true);d.oncancel=e=>e.preventDefault();const publishButton=$('adminPublish');publishButton.disabled=true;
 try{const result=await api.deleteResources(sel.map(f=>f.id));resourceReport=result.report;resourceError=result.removed===result.requested?'':'削除結果：'+result.removed+'/'+result.requested+'件。'+(result.failure||'削除権限または参照状態を確認してください。');resourceSelection.clear();resourceURLs.clear();notify('削除確認：'+result.removed+'/'+result.requested+'件')}catch(e){resourceError='削除処理を中止：'+(e.message||String(e));resourceReport=null;resourceSelection.clear();resourceURLs.clear()}finally{resourceBusy=false;publishButton.disabled=false;d.close();if(state.section==='resources')refreshResourceView()}};
}
function render(){const panel=$('adminContent');const section=state.section;
 $$('[data-admin-section]').forEach(b=>b.classList.toggle('active',b.dataset.adminSection===section));$('adminPath').textContent=`/ CONTROL / ${section.toUpperCase()}${state.charId?' / CHARACTER FILE':''}${state.worldId?' / WORLD FILE':''}`;
 let html='';if(section==='dashboard')html=renderDashboard();if(section==='characters')html=state.charId&&selected()?charForm(selected()):renderCharacters();if(section==='worlds')html=state.worldId&&world()?worldForm(world()):renderWorlds();if(section==='tags')html=renderTags();if(section==='about')html=renderAboutEditor();if(section==='news')html=renderNewsEditor();if(section==='backup')html=renderBackup();if(section==='publish')html=renderPublish();if(section==='resources')html=renderResources();if(section==='analytics')html=window.CAST_SIGNAL_REPORT.render();if(section==='localization'){newsRows();html=window.CAST_LOCALIZATION.render(doc())}panel.innerHTML=privateImageMarkup(html);
 resolvePrivateImages(panel);
 if(section==='analytics')window.CAST_SIGNAL_REPORT.bind(()=>{if(state.section==='analytics')render()});
 if(section==='localization')window.CAST_LOCALIZATION.bind({getDoc:doc,save:persist,rerender:render});
 if(section==='resources')bindResources();else{resourceObserver?.disconnect();resourceObserver=null;}
 if(panel.querySelector('.v15-icon-studio'))requestAnimationFrame(syncRailCropAspect);
}
function openChar(id){state.section='characters';state.charId=id;state.tab='basic';render();$('adminContent').scrollIntoView({block:'start'})}
function newChar(){const data=doc(),id=api.createId('char');const position=prompt(`何番目に挿入する？ 1〜${data.characters.length+1}（空欄なら最後）`,String(data.characters.length+1));if(position===null)return;const idx=position.trim()?Number(position)-1:data.characters.length;if(!Number.isInteger(idx)||idx<0||idx>data.characters.length){notify('1以上の正しい順番を入力してね');return}const newC={id,name:'新しいキャラクター',reading:'',aliases:'',roman:'NEW CAST',surname:'',type:'ORIGINAL CHARACTER',roleJa:'オリジナルキャラクター',hook:'ここに一文紹介を入力します。',quote:'',intro:'',age:'',height:'',species:'',gender:'',personality:'',artwork:'',icon:'',iconPosition:25,iconCrop:{x:50,y:50,zoom:1},allCastCrop:null,artPosition:{x:0,y:0,zoom:1},fileBadgePosition:{...BADGE_DESKTOP_DEFAULT},fileBadgePositionMobile:null,relationships:[],colors:{accent:'#e8fa42',deep:'#181920',soft:'#f1efef',bright:'#e8fa42'},worldIds:[],tagIds:[],playable:false,works:[],links:[],gallery:[],fields:[],published:false,createdAt:new Date().toISOString(),firstPublishedAt:null};data.characters.splice(idx,0,newC);persist();openChar(id);notify(`${String(idx+1).padStart(3,'0')} に追加したよ！`)}
function newWorld(){state.worldImageView='select';const id=api.createId('world');doc().worlds.push({id,title:'新しいWORLD',subtitle:'',cardTeaser:'',summary:'',category:'',accent:'#e8fa42',image:'',link:'',stories:[],gallery:[],createdAt:new Date().toISOString(),firstPublishedAt:null});persist();state.section='worlds';state.worldId=id;render()}
function newTag(){const name=prompt('新しい共通タグ名を入力してね（例：人外）');if(!name?.trim())return;if(doc().tags.some(t=>t.label===name.trim())){notify('同じ名前のタグが登録済みだよ');return}doc().tags.push({id:api.createId('tag'),label:name.trim()});persist();render()}
function repeat(type,action,index){const c=selected(),w=world();const obj=['worldStories','worldGallery'].includes(type)?w:c;if(!obj)return;const name=type==='worldStories'?'stories':type==='worldGallery'?'gallery':type;const list=obj[name]||(obj[name]=[]);if(action==='repeat-add'){const defaults={fields:{label:'',value:''},works:{title:'',url:''},links:{label:'',url:''},gallery:{image:'',caption:''},worldGallery:{image:'',caption:''},worldStories:{label:'SIDE STORY',title:'',description:'',url:''}};list.push({...defaults[type]})}else if(action==='repeat-del')list.splice(index,1);else sortIndex(list,index,action==='repeat-up'?-1:1);persist();render()}
function sortIndex(items,idx,delta){const to=idx+delta;if(to<0||to>=items.length)return;[items[idx],items[to]]=[items[to],items[idx]]}
function moveChar(id,delta){sortId(doc().characters,id,delta);persist();render()}
function moveWorld(id,delta){const worlds=doc().worlds;const at=worlds.findIndex(w=>w.id===id);if(at<0||at+delta<0||at+delta>=worlds.length)return;sortId(worlds,id,delta);persist('WORLDの表示順を保存したよ');render()}
function deleteChar(id){const c=doc().characters.find(x=>x.id===id);if(!c||!confirm(`「${c.name}」を下書きから削除する？（まだ公開ビューは変わりません）`))return;doc().characters=doc().characters.filter(x=>x.id!==id);state.charId=null;persist();render()}
function deleteWorld(id){const w=doc().worlds.find(x=>x.id===id);if(!w||!confirm(`「${w.title}」を削除する？関連キャラからも所属が外れます。`))return;doc().worlds=doc().worlds.filter(x=>x.id!==id);doc().characters.forEach(c=>c.worldIds=c.worldIds.filter(x=>x!==id));state.worldId=null;persist();render()}
function deleteTag(id){const t=doc().tags.find(x=>x.id===id);if(!t||!confirm(`共通タグ「${t.label}」をすべてのキャラから削除する？`))return;doc().tags=doc().tags.filter(x=>x.id!==id);doc().characters.forEach(c=>c.tagIds=c.tagIds.filter(x=>x!==id));persist();render()}
function updatePreview(){const c=selected();if(!c)return;const preview=document.querySelector('.mini-preview');if(!preview)return;for(const k of ['accent','deep','soft','bright'])preview.style.setProperty('--preview-'+k,cleanColor(c.colors?.[k]));const img=$('liveImg');if(img){const value=c.artwork||'';if(api.isPrivateImage(value)){if(img.dataset.loadedPrivateRef!==value)setEditorImage(img,value)}else setEditorImage(img,value)};if($('liveName'))$('liveName').textContent=c.name||'';if($('editCastName')){$('editCastName').textContent=c.name||'名前未定';$('editCastName').title=c.name||'名前未定'};if($('liveRoman'))$('liveRoman').textContent=c.roman||'';if($('liveHook'))$('liveHook').textContent=c.hook||''}
function showCrop(){const c=selected();if(!c)return;const p=cropVals(c,cropMode());const main=$('cropMainImg');if(main){for(const [k,v] of Object.entries({x:p.x+'%',y:p.y+'%',zoom:p.zoom}))main.style.setProperty('--crop-'+k,v)}
 const choose=cropVals(c,'choose'),mobile=cropVals(c,'mobile'),all=cropVals(c,'all');const ims=document.querySelectorAll('.crop-rail-frame .crop-shared,.crop-phone-frame .crop-shared,.crop-gallery-frame .crop-shared');for(const im of ims){const settings=im.closest('.crop-phone-frame')?mobile:im.closest('.crop-gallery-frame')?all:choose;for(const[k,v]of Object.entries({x:settings.x+'%',y:settings.y+'%',zoom:settings.zoom}))im.style.setProperty('--crop-'+k,v)}
 for(const axis of ['x','y']){const val=document.querySelector('[data-crop-axis="'+axis+'"]');if(val)val.value=p[axis];if($('crop'+axis.toUpperCase()+'Label'))$('crop'+axis.toUpperCase()+'Label').textContent=Math.round(p[axis])+'%'}
 if($('cropZoom'))$('cropZoom').value=p.zoom;if($('cropZoomLabel'))$('cropZoomLabel').textContent=Number(p.zoom).toFixed(2)+'×';window.CAST_CROP?.renderAll();}
function resetCrop(){const c=selected();if(!c)return;setCrop(c,{x:50,y:50,zoom:1});showCrop();persist('現在のアイコン枠をリセットしたよ')}
let cropDrag=null;
/* The same focal origin is used by production and editor. At 1x a
   square icon has no pan room, so dragging unlocks a small zoom. */
function cropMetrics(mode,zoom){
 const frame=$('cropCanvas'),photo=mode==='choose'?frame?.querySelector('.v15-rail-inner'):frame;
 const img=$('cropMainImg'),fw=Math.max(1,photo?.clientWidth||frame?.clientWidth||1),fh=Math.max(1,photo?.clientHeight||frame?.clientHeight||1);
 const r=img?.naturalWidth&&img.naturalHeight?img.naturalWidth/img.naturalHeight:1;
 const w=Math.max(fw,fh*r),h=Math.max(fh,fw/r),s=Math.max(1,Number(zoom)||1)*(mode==='choose'?1.15:1);
 return {fh,overflowX:Math.max(0,s*w-fw),overflowY:Math.max(0,s*h-fh)};
}
function startCrop(e){
 const frame=e.target.closest('#cropCanvas');if(!frame||!selected())return;e.preventDefault();
 const c=selected(),mode=cropMode(),p=cropVals(c,mode);setCrop(c,{...p});
 cropDrag={id:e.pointerId,mode,x:e.clientX,y:e.clientY,cx:p.x,cy:p.y,...cropMetrics(mode,p.zoom)};
 frame.setPointerCapture(e.pointerId);frame.classList.add('dragging');
}
function dragCrop(e){
 if(!cropDrag||e.pointerId!==cropDrag.id||!selected())return;
 const c=selected(),d=cropDrag,dx=e.clientX-d.x,dy=e.clientY-d.y;let p=cropVals(c,cropMode());
 if(d.mode==='mobile'&&((Math.abs(dx)>5&&d.overflowX<=1)||(Math.abs(dy)>5&&d.overflowY<=1))){
   const zoom=Math.max(1.3,Number(p.zoom)||1);
   if(zoom>Number(p.zoom)){p={...p,zoom};setCrop(c,p);Object.assign(d,cropMetrics(d.mode,zoom))}
 }
 const y=d.overflowY>1?limit(d.cy-dy*100/d.overflowY,0,100):p.y;
 const shear=d.mode==='choose'?Math.tan(11*Math.PI/180)*d.fh*(y-d.cy)/100:0;
 const x=d.overflowX>1?limit(d.cx-(dx+shear)*100/d.overflowX,0,100):p.x;
 setCrop(c,{...p,x,y});showCrop();
}
function endCrop(e){if(!cropDrag||e.pointerId!==cropDrag.id)return;cropDrag=null;$('cropCanvas')?.classList.remove('dragging');persist('アイコン位置を保存したよ')}
function refreshArtEditor(){const c=selected();if(!c)return;const p=artVals(c),b=badgeVals(c);for(const id of ['artStageImg','liveImg']){const img=$(id);if(img){for(const [k,v] of Object.entries({x:p.x+'%',y:p.y+'%',zoom:p.zoom}))img.style.setProperty('--art-'+k,v)}}for(const k of ['zoom','x','y']){const el=$('art'+k.toUpperCase()+'Label');if(el)el.textContent=k==='zoom'?Number(p[k]).toFixed(2)+'×':Math.round(p[k])+'%'}
 const badge=$('artPreviewBadge');if(badge){badge.style.setProperty('--badge-right',(c.fileBadgePosition?.right??BADGE_DESKTOP_DEFAULT.right)+'%');badge.style.setProperty('--badge-top',(c.fileBadgePosition?.top??BADGE_DESKTOP_DEFAULT.top)+'%');badge.style.setProperty('--badge-mobile-right',(c.fileBadgePositionMobile?.right??8)+'%');badge.style.setProperty('--badge-mobile-top',(c.fileBadgePositionMobile?.top??66)+'%')};for(const k of ['right','top']){const lbl=$('badge'+k[0].toUpperCase()+k.slice(1)+'Label');if(lbl)lbl.textContent=Math.round(b[k])+'%'}window.CAST_VISUAL?.layout()}
let artDrag=null,badgeDrag=null;
function startArt(e){const frame=e.target.closest('#artStage');if(!frame||!selected()||e.target.closest('#artPreviewBadge'))return;e.preventDefault();const p=artVals(selected()),wrap=$('artPreviewWrap'),rect=wrap?.getBoundingClientRect()||frame.getBoundingClientRect();artDrag={id:e.pointerId,x:e.clientX,y:e.clientY,cx:p.x,cy:p.y,w:Math.max(rect.width,1),h:Math.max(rect.height,1)};frame.setPointerCapture(e.pointerId)}
function moveArt(e){if(!artDrag||artDrag.id!==e.pointerId||!selected())return;const c=selected();c.artPosition={...artVals(c),x:limit(artDrag.cx+(e.clientX-artDrag.x)*100/artDrag.w,-65,65),y:limit(artDrag.cy+(e.clientY-artDrag.y)*100/artDrag.h,-65,65)};refreshArtEditor();for(const k of ['x','y']){const el=document.querySelector('[data-art-control="'+k+'"]');if(el)el.value=c.artPosition[k]}}
function endArt(e){if(!artDrag||artDrag.id!==e.pointerId)return;artDrag=null;persist('立ち絵の位置を保存したよ')}
function startBadge(e){const el=e.target.closest('#artPreviewBadge');if(!el||!selected())return;e.preventDefault();e.stopPropagation();const scene=$('artPreviewScene'),rect=scene.getBoundingClientRect(),p=badgeVals(selected());badgeDrag={id:e.pointerId,x:e.clientX,y:e.clientY,right:p.right,top:p.top,w:rect.width,h:rect.height};el.setPointerCapture(e.pointerId)}
function moveBadge(e){if(!badgeDrag||badgeDrag.id!==e.pointerId||!selected())return;const c=selected();c[badgeField()]={...badgeVals(c),right:limit(badgeDrag.right-(e.clientX-badgeDrag.x)*100/badgeDrag.w,0,75),top:limit(badgeDrag.top+(e.clientY-badgeDrag.y)*100/badgeDrag.h,0,75)};refreshArtEditor();for(const k of ['right','top']){const el=document.querySelector('[data-badge-control="'+k+'"]');if(el)el.value=c[badgeField()][k]}}
function endBadge(e){if(!badgeDrag||badgeDrag.id!==e.pointerId)return;badgeDrag=null;persist('FILE番号の位置を保存したよ')}
function updateRelation(action,index){const c=selected();if(!c)return;const list=c.relationships||(c.relationships=[]);if(action==='relation-add'){const available=doc().characters.find(x=>x.id!==c.id&&!list.some(r=>r.targetId===x.id));if(!available){notify('追加できる別キャラがいません');return}list.push({targetId:available.id,type:'',detail:''})}else if(action==='relation-del')list.splice(index,1);else if(action==='relation-up'&&index>0){[list[index-1],list[index]]=[list[index],list[index-1]]}else if(action==='relation-down'&&index<list.length-1){[list[index+1],list[index]]=[list[index],list[index+1]]}persist();render()}
async function exportPublish(){if(!window.CAST_PUBLISH){notify('書き出しツールが読み込めませんでした');return}const chars=[...document.querySelectorAll('[data-pub-char]:checked')].map(x=>x.dataset.pubChar),worlds=[...document.querySelectorAll('[data-pub-world]:checked')].map(x=>x.dataset.pubWorld);const status=$('publishStatus');const button=document.querySelector('[data-action="export-publish"]');if(button)button.disabled=true;if(status)status.textContent='ZIPを作成中…';try{await new Promise(r=>setTimeout(r,35));const result=window.CAST_PUBLISH.pack(await api.exportDraft({charIds:chars,worldIds:worlds}),{charIds:chars,worldIds:worlds});const url=URL.createObjectURL(result.blob),a=document.createElement('a');a.href=url;a.download='cast-signal-github-publish.zip';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000);if(status)status.textContent=`完成！ キャラ${result.characters}人 / WORLD${result.worlds}件 / 画像${result.images}枚（${Math.round(result.size/1024)}KB）`;notify('公開用ZIPを書き出したよ！')}catch(e){if(status)status.textContent='書き出し失敗：'+e.message;notify('ZIPの作成に失敗しました')}finally{if(button)button.disabled=false}}
let backupBusy=false;
async function exportData(){if(backupBusy)return;backupBusy=true;try{notify('バックアップ用データを準備しています');const payload=JSON.stringify(await api.exportDraft(),null,2),file=new Blob([payload],{type:'application/json'}),url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download='cast-signal-v57-backup.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);notify('JSONバックアップを書き出したよ')}catch(e){notify('バックアップに失敗：'+(e.message||String(e)))}finally{backupBusy=false}}
async function importData(file){if(!file||soundBusy||previewBusy)return;try{const data=JSON.parse(await file.text());if(!data||data.version!==5||!Array.isArray(data.characters)||!Array.isArray(data.worlds)||!Array.isArray(data.tags))throw Error('format');if(!confirm('このバックアップで現在の下書きを上書きする？'))return;if(!(await api.replaceDraft(data)))throw Error('storage');state.charId=null;state.worldId=null;state.section='dashboard';render();notify('バックアップを読み込んだよ')}catch(e){notify('読み込みに失敗。CAST / SIGNAL v5のJSONか容量を確認してね')}}
function handleAction(el){if(soundBusy||previewBusy)return;const a=el.dataset.action,id=el.dataset.id,index=Number(el.dataset.index);
 if(a==='news-add'){const entry={id:api.createId('news'),date:newsDate(),category:'site',title:'',published:true};newsRows().unshift(entry);persist('更新情報を追加しました');render();document.getElementById('news-title-'+entry.id)?.focus();return}
 if(a==='news-delete'){const rows=newsRows(),i=rows.findIndex(e=>e.id===id);if(i>=0&&confirm('この更新情報を下書きから削除しますか？ 公開中のサイトには次回の公開まで反映されません。')){rows.splice(i,1);persist('更新情報を削除しました');render()}return}
 if(a==='news-preview'){preview(null,'news');return}
 if(a==='news-localize'){window.CAST_LOCALIZATION.selectGroup('news');setSection('localization');return}
 if(a==='policy-enable'){const kind=el.dataset.kind;if(C.kinds.includes(kind)&&confirm('現在の案内文を説明文に引き継ぎます。OK・NGは必要に応じて個別に入力してください。')){C.enablePolicy(siteDraft(),kind);persist('カード編集を有効にしました');render()}return}
if(a==='completion-test'){testCompletion(el);return}if(a==='completion-clear'){const s=completionModel();s.image='';s.mode='default';persist();render();return}if(a==='completion-reset'){const s=completionModel();s.duration=2.8;s.size=100;s.sound=true;persist();render();return}if(a==='scan-resources'){scanResourcesUI();return}if(a==='preview-private-audio'){previewPrivateAudio(el);return}if(a==='clear-sound-srt'){const target=soundTarget(el.dataset.soundScope),key=el.dataset.soundSrtKey;if(target?.soundtrack&&['lyricsSrt','translationSrt'].includes(key)&&confirm('このSRTを外しますか？ 通常の歌詞は残ります。')){target.soundtrack={...target.soundtrack,[key]:'',[key+'Name']:''};persist();render()}return}if(a==='clear-sound-jacket'){const target=soundTarget(el.dataset.soundScope);if(target?.soundtrack&&confirm('専用ジャケットを外しますか？')){target.soundtrack={...target.soundtrack,jacket:''};persist();render()}return}if(a==='clear-sound'){const target=soundTarget(el.dataset.soundScope);if(target&&confirm('この楽曲の登録を外しますか？')){target.soundtrack={...(target.soundtrack||{}),src:'',filename:''};persist();render()}return}if(a==='preview-about'){preview(null,'about');return}if(a==='show-chars'){state.section='characters';state.charId=null;render()}
 else if(a==='crop-mode'){state.cropMode=['choose','mobile','all'].includes(el.dataset.view)?el.dataset.view:'choose';render();}else if(a==='crop-enable-y'){const c=selected();setCrop(c,{...cropVals(c,cropMode()),zoom:Math.max(1.3,cropVals(c,cropMode()).zoom)});showCrop();persist('上下方向の調整幅を増やしたよ')}else if(a==='crop-reset')resetCrop();else if(a==='badge-reset'){selected()[badgeField()]=badgeIsMobile()?{right:8,top:66}:{...BADGE_DESKTOP_DEFAULT};refreshArtEditor();persist()}else if(a==='mobile-art-reset'){selected().mobileArtPosition={x:0,y:0,zoom:1};persist();render()}else if(a==='art-reset'){selected().artPosition={x:0,y:0,zoom:1};persist();render()}else if(a.startsWith('relation-'))updateRelation(a,index);else if(a.startsWith('tag-')){const c=selected();if(!c)return;if(a==='tag-apply'){const input=$('tagQuickInput');if(commitTags(c,input?.value))render();return}const ids=c.tagIds||[];if(a==='tag-left'&&index>0)[ids[index-1],ids[index]]=[ids[index],ids[index-1]];if(a==='tag-right'&&index<ids.length-1)[ids[index+1],ids[index]]=[ids[index],ids[index+1]];if(a==='tag-remove')ids.splice(index,1);persist();render()}else if(a==='appearance-role')updateAppearance(selected(),el.dataset.role);else if(a==='featured-reset')setFeaturedRate(35);else if(a==='show-publish')setSection('publish');else if(a==='export-publish')exportPublish();else if(a==='new-char')newChar();else if(a==='edit-char')openChar(id);else if(a==='edit-prev'||a==='edit-next'){if(id&&doc().characters.some(c=>c.id===id)){const workspace=document.querySelector('.admin-workspace'),scroll=workspace?.scrollTop||0,focused=document.activeElement===el;state.charId=id;render();if(workspace)workspace.scrollTop=scroll;if(focused){const nextButton=document.querySelector(`[data-action="${a}"]:not(:disabled)`)||document.querySelector('.edit-cast-actions button:not(:disabled)');nextButton?.focus({preventScroll:true})}}}else if(a==='move-up')moveChar(id,-1);else if(a==='move-down')moveChar(id,1);else if(a==='delete-char')deleteChar(id);
 else if(a==='world-image-view'){if(!world()||!['select','detail','mobile'].includes(el.dataset.view))return;state.worldImageView=el.dataset.view;const studio=document.getElementById('worldImageStudio');if(studio)studio.outerHTML=worldImageStudio(world());}
 else if(a==='world-image-expand'){worldImageToggleExpand();}
 else if(a==='world-image-reset'){const w=world();if(!w||!w.image)return;const mode=worldImageActiveMode();w.worldImageCrop={...(w.worldImageCrop||{}),[mode]:{x:0,y:0,zoom:1}};worldImageSync();worldImageScheduleSave();}
 else if(a==='show-worlds'){state.section='worlds';state.worldId=null;render()}else if(a==='new-world')newWorld();else if(a==='world-up')moveWorld(id,-1);else if(a==='world-down')moveWorld(id,1);else if(a==='edit-world'){state.worldId=id;state.worldImageView='select';render()}else if(a==='delete-world')deleteWorld(id);
 else if(a==='show-tags')setSection('tags');else if(a==='show-about')setSection('about');else if(a==='new-tag')newTag();else if(a==='delete-tag')deleteTag(id);
 else if(a.startsWith('repeat-'))repeat(el.dataset.repeat,a,index);
 else if(a==='clear-image'){const target=state.section==='worlds'?world():selected();target[el.dataset.field]='';persist();render()}
 else if(a==='preview-char')preview(selected()?.id)
 else if(a==='show-backup')setSection('backup');else if(a==='export')exportData();else if(a==='reset'){if(confirm('下書きの変更が失われます。現在の公開用データで下書きを上書きしていいですか？')){api.reset().then(ok=>{if(ok){setSection('dashboard');notify('公開用データに戻しました')}else notify('復元できませんでした。先にバックアップを取ってください')})}}
}
function updateField(el){
 if(el.dataset.newsField){updateNewsField(el);return}
 if(el.dataset.policyKind){const kind=el.dataset.policyKind,part=el.dataset.policyPart;if(!C.kinds.includes(kind)||!C.parts.some(([suffix])=>suffix===part))return;const t=siteDraft();C.enablePolicy(t,kind);t[kind+part]=el.value;persist('サイト案内を下書きに保存しました');return}
 if(el.dataset.completion){updateCompletion(el);return}const c=selected(),w=world();if(el.dataset.soundMeta){const target=soundTarget(el.dataset.soundScope);if(target){target.soundtrack={...(target.soundtrack||{}),[el.dataset.soundMeta]:el.value};persist()}return}if(el.dataset.worldImageAxis&&w){worldImageSetAxis(el.dataset.worldImageAxis,el.value);return}if(el.dataset.badgeControl&&c){c[badgeField()]={...badgeVals(c),[el.dataset.badgeControl]:Number(el.value)};refreshArtEditor();clearTimeout(state.saveTimer);state.saveTimer=setTimeout(()=>persist('FILE番号位置を保存したよ'),230);return}if(el.dataset.cropAxis&&c){const mode=cropMode(),axis=el.dataset.cropAxis;let p=cropVals(c,mode);if(mode==='mobile'&&Number(el.value)!==Number(p[axis])&&cropMetrics(mode,p.zoom)[axis==='x'?'overflowX':'overflowY']<=1)p={...p,zoom:Math.max(1.3,Number(p.zoom)||1)};setCrop(c,{...p,[axis]:Number(el.value)});showCrop();clearTimeout(state.saveTimer);state.saveTimer=setTimeout(()=>persist('アイコン位置を保存したよ'),230);return}if(el.dataset.mobileArtControl&&c){const k=el.dataset.mobileArtControl,p=c.mobileArtPosition={...mobileArtVals(c),[k]:Number(el.value)},img=$('mobileArtEditorImg'),label=document.querySelector('[data-mobile-art-label="'+k+'"]');if(img)img.style.setProperty('--m'+({zoom:'z',x:'x',y:'y'}[k]),k==='zoom'?p[k]:p[k]+'%');if(label)label.textContent=k==='zoom'?p[k].toFixed(2)+'×':Math.round(p[k])+'%';persist('スマホ立ち絵位置を保存したよ');return}if(el.dataset.artControl&&c){const k=el.dataset.artControl;c.artPosition={...artVals(c),[k]:Number(el.value)};refreshArtEditor();clearTimeout(state.saveTimer);state.saveTimer=setTimeout(()=>persist('立ち絵位置を保存したよ'),230);return}if(el.dataset.relationIndex!==undefined&&c){const item=c.relationships?.[Number(el.dataset.relationIndex)];if(item){item[el.dataset.relationField]=el.value;persist()}return}if(el.matches('[data-crop-zoom]')&&c){setCrop(c,{...cropVals(c,cropMode()),zoom:Number(el.value)});showCrop();persist();return}if(el.dataset.siteField){doc().site=doc().site||{...api.initial.site};doc().site[el.dataset.siteField]=el.value;persist();return}
 if(el.dataset.featuredRate!==undefined){setFeaturedRate(el.value);return}
 if(el.dataset.siteDays!==undefined){doc().site=doc().site||{...api.initial.site};doc().site.newDays=Math.max(0,Math.min(90,Number(el.value)||0));persist();return}
 if(el.dataset.bind){const target=state.section==='worlds'?w:c;if(!target)return;target[el.dataset.bind]=el.value;persist();updatePreview();if(w)worldImageUpdateCopy(w);return}
 if(el.dataset.boolean&&c){c[el.dataset.boolean]=el.checked;persist();return}
 if(el.dataset.range&&c){c[el.dataset.range]=Number(el.value);persist();const label=el.previousElementSibling;if(label)label.textContent='アイコンの縦位置 / '+el.value+'%';return}
 if(el.dataset.tagId&&c){const t=el.dataset.tagId;c.tagIds=el.checked?[...new Set([...c.tagIds,t])]:c.tagIds.filter(x=>x!==t);persist();return}
 if(el.dataset.worldId&&c){const id=el.dataset.worldId;c.worldIds=el.checked?[...new Set([...c.worldIds,id])]:c.worldIds.filter(x=>x!==id);persist();return}
 if(el.dataset.assignmentChar&&w){const match=doc().characters.find(x=>x.id===el.dataset.assignmentChar);if(!match)return;match.worldIds=el.checked?[...new Set([...match.worldIds,w.id])]:match.worldIds.filter(x=>x!==w.id);persist();return}
 if(el.dataset.repeat&&el.dataset.field&&(c||w)){const list=el.dataset.repeat==='worldStories'?w?.stories:el.dataset.repeat==='worldGallery'?w?.gallery:c?.[el.dataset.repeat];const item=list?.[Number(el.dataset.index)];if(!item)return;item[el.dataset.field]=el.value;persist();return}
 if(el.dataset.tagName){const t=doc().tags.find(x=>x.id===el.dataset.tagName);if(t){t.label=el.value;persist()}return}
 if(el.dataset.color&&c){const k=el.dataset.color;c.colors[k]=el.value;const sibling=document.querySelector(`[data-hex="${k}"]`);if(sibling)sibling.value=el.value;persist();updatePreview();const box=document.querySelector(`[data-preview-color="${k}"]`);if(box)box.style.background=el.value;return}
 if(el.dataset.hex&&c&&/^#[0-9a-f]{6}$/i.test(el.value)){const k=el.dataset.hex;c.colors[k]=el.value;document.querySelector(`[data-color="${k}"]`).value=el.value;persist();updatePreview();const box=document.querySelector(`[data-preview-color="${k}"]`);if(box)box.style.background=el.value;return}
 if(el.dataset.worldColor&&w){w.accent=el.value;const inp=document.querySelector('[data-world-hex]');if(inp)inp.value=w.accent;persist();return}
 if(el.dataset.worldHex&&w&&/^#[0-9a-f]{6}$/i.test(el.value)){w.accent=el.value;document.querySelector('[data-world-color]').value=w.accent;persist()}
}
// Resize uploads for the local browser storage demo. Original files are never modified.
async function compress(file,maxSide=1300){return new Promise((resolve,reject)=>{const img=new Image(),src=URL.createObjectURL(file);img.onload=()=>{try{const r=Math.min(1,maxSide/Math.max(img.naturalWidth,img.naturalHeight)),w=Math.round(img.naturalWidth*r),h=Math.round(img.naturalHeight*r);if(w*h>10000000)throw Error('image-too-large');const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;canvas.getContext('2d').drawImage(img,0,0,w,h);window.CAST_MEDIA_PRIVACY.normalizeCanvas(canvas);const out=canvas.toDataURL('image/webp',.78);URL.revokeObjectURL(src);resolve(out)}catch(e){URL.revokeObjectURL(src);reject(e)}};img.onerror=()=>{URL.revokeObjectURL(src);reject(Error('image'))};img.src=src})}
// Batch append uses the same protected private-image pipeline as single uploads.
async function uploadGalleryBatch(el){
 const files=Array.from(el.files||[]),scope=el.dataset.galleryBatch;
 if(!files.length||soundBusy||previewBusy)return;
 const target=scope==='world'&&state.section==='worlds'?world():scope==='character'&&state.section==='characters'?selected():null;
 if(!target)return;
 const panel=$('adminContent'),button=$('adminPublish'),status=el.closest('.gallery-batch')?.querySelector('.gallery-batch-status');
 const added=[],failed=[],original=target.gallery;
 const show=(node,text,error=false)=>{if(node){node.hidden=false;node.textContent=text;node.classList.toggle('is-error',error)}};
 soundBusy=true;el.disabled=true;panel.inert=true;if(button)button.disabled=true;
 let message='',error=false;
 try{
  for(let i=0;i<files.length;i++){
   const file=files[i];
   show(status,`画像を処理・保存中… ${i+1} / ${files.length}`);
   try{
    if(!file.size||file.size>20*1024*1024)throw Error('空の画像、または20MB超過');
    if(file.type?!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type):!/\.(png|jpe?g|webp|gif)$/i.test(file.name))throw Error('対応していない画像形式');
    const image=await storeCompressedImage(file,scope==='world'?1600:1000);
    added.push({image,caption:''});
   }catch(e){failed.push(file.name+'：'+(e.message||'画像を確認してください'))}
  }
  if(added.length){
   target.gallery=[...(original||[]),...added];
   try{if(!(await api.saveDraft()))throw Error(api.getLastError?.()||'下書き保存に失敗しました')}catch(e){target.gallery=original;throw e}
  }
  message=`${added.length} / ${files.length}枚を下書きに追加しました。`;
  if(added.length)message+=' 公開ボタンで反映できます。';
  if(failed.length){error=true;message+='\n追加できなかった画像：\n'+failed.join('\n')}
  if(added.length)render();
 }catch(e){error=true;message='ギャラリーの保存に失敗：'+(e.message||'もう一度お試しください')}
 finally{
  soundBusy=false;el.disabled=false;el.value='';panel.inert=false;if(button)button.disabled=false;
  show(panel.querySelector('.gallery-batch-status'),message,error);
  notify(error?(added.length&&message.startsWith(String(added.length)+' /')?`${added.length}枚追加・${failed.length}枚失敗。詳細を確認してください`:'画像の登録に失敗しました。詳細を確認してください'):`${added.length}枚の画像を下書きに追加しました`);
 }
}
async function upload(el){
 const file=el.files?.[0];if(!file||soundBusy||previewBusy)return;
 const c=selected(),w=world(),target=state.section==='worlds'?w:c;if(!target)return;
 const key=el.dataset.image||'image',gidx=el.dataset.galleryImage;
 const widx=el.dataset.worldGalleryImage;
 const holder=widx!==undefined?w?.gallery?.[Number(widx)]:gidx!==undefined?c?.gallery?.[Number(gidx)]:target,field=widx!==undefined||gidx!==undefined?'image':key;
 if(!holder)return;
 if(file.size>20*1024*1024){notify('20MB以下の画像を選んでね');el.value='';return}
 const button=$('adminPublish'),panel=$('adminContent');soundBusy=true;el.disabled=true;button.disabled=true;panel.inert=true;
 try{
  const data=await storeCompressedImage(file,widx!==undefined?1600:key==='icon'?560:key==='image'?1000:1300),old=holder[field];
  holder[field]=data;
  if(!(await api.saveDraft())){holder[field]=old;throw Error(api.getLastError?.()||'下書き保存に失敗しました')}
  render();notify('画像を非公開ストレージに保存しました（公開ボタンで反映）');
 }catch(e){notify('画像の登録に失敗：'+(e.message||'画像を確認してください'))}
 finally{soundBusy=false;el.disabled=false;button.disabled=false;panel.inert=false}
}
// Admin controls and delegation
$('openAdmin').onclick=enter;$('adminExit').onclick=exit;$('adminPreview').onclick=()=>preview();$('adminPublish').onclick=publish;$('backToAdmin').onclick=enter;
$$('[data-admin-section]').forEach(b=>b.onclick=()=>setSection(b.dataset.adminSection));
$('cloudLogout').addEventListener('click', async()=>{if(confirm('ログアウトしますか？'))await api.signOut()});
$('adminContent').addEventListener('click',e=>{const tab=e.target.closest('[data-char-tab]');if(tab){state.tab=tab.dataset.charTab;render();return}const b=e.target.closest('[data-action]');if(b)handleAction(b)});
$('adminContent').addEventListener('input',e=>{const el=e.target;if(el.matches('[type=file]'))return;updateField(el)});
$('adminContent').addEventListener('change',e=>{const el=e.target;if(el.id==='tagQuickInput'){if(commitTags(selected(),el.value))render();return}if(el.matches('[type=file]')){if(el.id==='backupInput')importData(el.files?.[0]);else if(el.hasAttribute('data-completion-upload'))uploadCompletion(el);else if(el.dataset.soundUpload)uploadSound(el);else if(el.dataset.soundJacket)uploadSoundJacket(el);else if(el.dataset.soundSrt)uploadSoundSrt(el);else if(el.dataset.galleryBatch)uploadGalleryBatch(el);else upload(el)}});
$('adminContent').addEventListener('keydown',e=>{if(e.target?.id==='tagQuickInput'&&e.key==='Enter'){e.preventDefault();if(commitTags(selected(),e.target.value))render()}});$('adminContent').addEventListener('load',e=>{if(e.target?.matches?.('iframe[data-world-image-frame]'))worldImageFrameReady(e.target)},true);
window.addEventListener('resize',()=>{
 const frame=document.querySelector('#worldImageStudio [data-world-image-frame]');
 if(!frame)return;
 const view=state.worldImageView;
 const viewport=view==='mobile'?390:view==='detail'?Math.max(1024,window.innerWidth):Math.max(320,window.innerWidth);
 frame.style.width=viewport+'px';frame.dataset.worldPreviewViewport=String(viewport);
 worldImageFit(frame);
},{passive:true});
$('adminContent').addEventListener('pointerdown',worldImageDragStart);$('adminContent').addEventListener('pointermove',worldImageDragMove);$('adminContent').addEventListener('pointerup',worldImageDragEnd);$('adminContent').addEventListener('pointercancel',worldImageDragEnd);
$('adminContent').addEventListener('pointerdown',startCrop);$('adminContent').addEventListener('pointerdown',startBadge);$('adminContent').addEventListener('pointerdown',startArt);
$('adminContent').addEventListener('pointermove',dragCrop);$('adminContent').addEventListener('pointermove',moveBadge);$('adminContent').addEventListener('pointermove',moveArt);
$('adminContent').addEventListener('pointerup',endCrop);$('adminContent').addEventListener('pointerup',endBadge);$('adminContent').addEventListener('pointerup',endArt);
$('adminContent').addEventListener('pointercancel',endCrop);$('adminContent').addEventListener('pointercancel',endBadge);$('adminContent').addEventListener('pointercancel',endArt);

function clearRowDrag(){state.dragId=null;state.dragKind=null;$$('.admin-row').forEach(r=>r.classList.remove('dragging','drop-target'))}
$('adminContent').addEventListener('dragstart',e=>{const row=e.target.closest('[data-drag-id][draggable="true"]');if(!row||!['characters','worlds'].includes(row.dataset.dragKind))return;clearRowDrag();state.dragId=row.dataset.dragId;state.dragKind=row.dataset.dragKind;row.classList.add('dragging');e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',state.dragId)});
$('adminContent').addEventListener('dragover',e=>{const row=e.target.closest('[data-drag-id][draggable="true"]');if(!row||!state.dragId||row.dataset.dragKind!==state.dragKind)return;e.preventDefault();e.dataTransfer.dropEffect='move';$$('.admin-row.drop-target').forEach(r=>{if(r!==row)r.classList.remove('drop-target')});row.classList.add('drop-target')});
$('adminContent').addEventListener('dragleave',e=>{const row=e.target.closest('[data-drag-id]');if(row&&!row.contains(e.relatedTarget))row.classList.remove('drop-target')});
$('adminContent').addEventListener('drop',e=>{const row=e.target.closest('[data-drag-id][draggable="true"]');if(!row||!state.dragId||row.dataset.dragKind!==state.dragKind)return;e.preventDefault();const kind=state.dragKind,list=doc()[kind],old=list.findIndex(c=>c.id===state.dragId),idx=list.findIndex(c=>c.id===row.dataset.dragId);clearRowDrag();if(old>=0&&idx>=0&&old!==idx){const [m]=list.splice(old,1);list.splice(idx,0,m);const msg=kind==='worlds'?'WORLDの順番を入れ替えたよ':'キャラの順番を入れ替えたよ';persist(msg);render();notify(msg)}});
$('adminContent').addEventListener('dragend',clearRowDrag);
document.addEventListener('keydown',e=>{if(document.body.classList.contains('admin-open')&&e.key==='Escape')exit()});
enter();
});

