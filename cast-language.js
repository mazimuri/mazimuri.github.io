/* GLOBAL SIGNAL / public language engine. Original records remain unchanged. */
(()=>{
'use strict';
const WORDS={"キャラ選択":["캐릭터 선택","Choose cast"],"キャラ一覧":["캐릭터 목록","Cast list"],"世界観":["세계관","Worlds"],"サイト案内":["사이트 안내","About"],"すべて":["전체","All"],"zetaで遊べる":["zeta에서 플레이","Playable on zeta"],"zetaで遊ぶ":["zeta에서 플레이","Play on zeta"],"紹介のみ":["소개 전용","Showcase"],"登録順":["등록순","Archive order"],"新着順 ↓":["최신순 ↓","Newest ↓"],"キャラ名・作品・タグで検索":["이름·작품·태그로 검색","Search names, stories, tags"],"同じ世界に暮らすキャラクターを、作品から探す。":["같은 세계에 사는 캐릭터를 작품을 통해 만나 보세요.","Discover characters who share a world through their stories."],"ファンアート、zetaのトークスクショ、感想など、mazimuriの作品にまつわる投稿を受信中！":["팬아트, zeta 대화 스크린샷, 감상 등 mazimuri의 작품에 관한 게시물을 수신 중!","Receiving fan art, zeta chat screenshots, thoughts, and other posts about mazimuri's work!"],"画像について":["이미지 이용 안내","Image policy"],"二次創作・ファンアート":["2차 창작 · 팬아트","Fan works & fan art"],"zetaのトークスクショ":["zeta 대화 스크린샷","zeta chat screenshots"],"zetaの利用規約を確認する ↗":["zeta 이용약관 확인 ↗","Read zeta's terms ↗"],"作品の感想やファンアートも大歓迎。気軽に見せてね！":["감상과 팬아트도 대환영! 부담 없이 보여 주세요!","Thoughts and fan art are always welcome. Feel free to share!"],"楽曲はページを切り替えても再生を継続します。":["페이지를 이동해도 음악은 계속 재생됩니다.","Music keeps playing as you explore the site."],"キャラクターデータを読み込めませんでした。":["캐릭터 데이터를 불러오지 못했습니다.","Unable to load character data."],"立ち絵を読み込めませんでした。":["캐릭터 이미지를 불러오지 못했습니다.","Unable to load character artwork."],"通信に時間がかかっています。もう一度お試しください。":["연결이 지연되고 있습니다. 다시 시도해 주세요.","The connection is taking too long. Please try again."],"RETRY / 再試行":["RETRY / 재시도","RETRY"],"公開中のキャラクターはまだいません。":["아직 공개된 캐릭터가 없습니다.","No characters have been published yet."],"名前未定":["이름 미정","Unnamed"],"紹介文は準備中です。":["소개글 준비 중입니다.","Introduction coming soon."],"関連キャラ":["관련 캐릭터","Connections"],"TAP TO VIEW CONNECTION / アイコンをタップして関係性を見る":["TAP TO VIEW CONNECTION / 아이콘을 눌러 관계 보기","TAP TO VIEW CONNECTION"],"種族":["종족","Species"],"性別":["성별","Gender"],"年齢":["나이","Age"],"身長":["키","Height"],"基本データ":["기본 정보","Basic data"],"基本データは未登録です":["기본 정보가 아직 등록되지 않았습니다.","Basic data not registered."],"人物像":["인물상","Character traits"],"設定準備中":["설정 준비 중","Profile coming soon"],"タグ":["태그","Tags"],"作品を見る":["작품 보기","View story"],"リンクなし":["링크 없음","No link"],"登録された作品はありません。":["등록된 작품이 없습니다.","No stories registered."],"URLをコピーしました":["URL을 복사했습니다.","URL copied"],"このURLをコピー":["이 URL 복사","Copy this URL"],"画像はまだ登録されていません。":["아직 등록된 이미지가 없습니다.","No images registered yet."],"キャラクターテーマ曲あり":["캐릭터 테마곡 있음","Character theme available"],"テーマ曲あり":["테마곡 있음","Theme available"],"該当するキャラが見つかりません。":["해당하는 캐릭터를 찾을 수 없습니다.","No matching characters."],"世界観の紹介は準備中です。":["세계관 소개 준비 중입니다.","World introduction coming soon."],"CAST / 登場キャラ未登録":["CAST / 등장 캐릭터 미등록","CAST / Not registered"],"登場キャラ":["등장 캐릭터","Appearing cast"],"WORLDが見つかりません":["WORLD를 찾을 수 없습니다.","World not found."],"登録した作品URLへ進む":["등록된 작품 링크로 이동","Open registered story link"],"準備中":["준비 중","Coming soon"],"WORLD INTELLIGENCE / 世界観の説明":["WORLD INTELLIGENCE / 세계관 소개","WORLD INTELLIGENCE"],"世界観の詳細は準備中です。":["세계관 상세 정보 준비 중입니다.","World details coming soon."],"キャラクターはまだ登録されていません。":["아직 등록된 캐릭터가 없습니다.","No characters registered yet."],"CREATOR LINKS / 準備中":["CREATOR LINKS / 준비 중","CREATOR LINKS / Coming soon"],"LINKS / 準備中":["LINKS / 준비 중","LINKS / Coming soon"],"CONNECTION FILE / 関係性":["CONNECTION FILE / 관계","CONNECTION FILE"],"プロフィールを見る":["프로필 보기","View profile"],"投稿用タグをコピーしたよ":["게시물 태그를 복사했어요!","Hashtag copied!"],"投稿用タグをコピー":["게시물 태그 복사","Copy hashtag"],"ギャラリー画像":["갤러리 이미지","Gallery image"],"全キャラを見る":["전체 캐릭터 보기","View all cast"],"全キャラクター発見済み！":["모든 캐릭터 발견 완료!","All characters discovered!"],"公開キャラなし":["공개 캐릭터 없음","No published cast"],"未発見のキャラを優先します":["미발견 캐릭터 우선","Undiscovered cast prioritized"],"全キャラからランダムに表示":["전체 캐릭터에서 랜덤 선택","Random selection from all cast"],"すべてのシグナルを発見しました。":["모든 시그널을 발견했습니다.","All signals discovered."],"全キャラクター発見完了":["모든 캐릭터 발견 완료","ALL CHARACTERS DISCOVERED"],"音源を再生できませんでした。接続を確認し、再生ボタンをもう一度押してください。":["음원을 재생하지 못했습니다. 연결을 확인하고 다시 재생해 주세요.","Unable to play audio. Check your connection and try again."],"楽曲はまだ登録されていません。":["아직 등록된 곡이 없습니다.","No track registered yet."],"LYRICS / 歌詞":["LYRICS / 가사","LYRICS"],"和訳 / JP — 未同期":["일본어 번역 / JP — 비동기","Japanese translation / JP — unsynced"],"和訳 / JP":["일본어 번역 / JP","Japanese translation / JP"],"アクセス解析：訪問・閲覧・楽曲操作等を日別に匿名集計します。IPアドレス・個人ID・閲覧履歴は解析用データに保存しません（サービス側の通信ログを除く）。":["접속 분석: 방문, 조회, 음악 조작 등을 일별로 익명 집계합니다. IP 주소, 개인 ID, 열람 기록은 분석 데이터에 저장하지 않습니다(서비스 통신 로그 제외).","Analytics: visits, views and music actions are aggregated anonymously by day. IP addresses, personal IDs and browsing histories are not stored in the analytics dataset (excluding service communication logs)."],"このブラウザの解析除外を解除":["이 브라우저의 분석 제외 해제","Enable analytics for this browser"],"このブラウザの解析を除外する":["이 브라우저를 분석에서 제외","Exclude this browser from analytics"],"キャラクター選択画面に戻る":["캐릭터 선택 화면으로 돌아가기","Back to character selection"],"ページナビゲーション":["페이지 탐색","Page navigation"],"メニューを開く":["메뉴 열기","Open menu"],"メニューを閉じる":["메뉴 닫기","Close menu"],"スマホ用ナビゲーション":["모바일 탐색 메뉴","Mobile navigation"],"作者のSNSリンク":["작가의 SNS 링크","Creator's social links"],"キャラクター選択画面":["캐릭터 선택 화면","Character selection"],"キャラクター紹介":["캐릭터 소개","Character introduction"],"キャラクタープロフィールを開く":["캐릭터 프로필 열기","Open character profile"],"元の世界観に戻る":["이전 세계관으로 돌아가기","Return to previous world"],"キャラクターの名前と台詞":["캐릭터 이름과 대사","Character name and quote"],"人物紹介・キャラクター探索":["인물 소개 · 캐릭터 탐색","Character introduction and discovery"],"ランダムキャラクター探索を開く":["랜덤 캐릭터 탐색 열기","Open random character discovery"],"ランダムキャラ探索を開く":["랜덤 캐릭터 탐색 열기","Open random character discovery"],"探索モジュールを閉じる":["탐색 모듈 닫기","Close discovery module"],"キャラクター発見ログ":["캐릭터 발견 기록","Character discovery log"],"スマホ用キャラクター切り替え":["모바일 캐릭터 전환","Mobile character selector"],"前のキャラクター":["이전 캐릭터","Previous character"],"次のキャラクター":["다음 캐릭터","Next character"],"登場キャラクター":["등장 캐릭터","Appearing cast"],"キャラクター選択。奥から手前へ大きくなるセレクター":["캐릭터 선택","Character selector"],"キャラクターのグループ移動":["캐릭터 그룹 이동","Move through cast groups"],"4人前へ":["4명 이전","Back four characters"],"4人先へ":["4명 다음","Forward four characters"],"キャラクター切り替え。選択中のキャラクターは最下段に表示されます":["캐릭터 전환. 선택한 캐릭터는 맨 아래에 표시됩니다.","Character selector. Current character appears at the bottom."],"キャラクター切り替え":["캐릭터 전환","Switch character"],"前のキャラクターに切り替える":["이전 캐릭터로 전환","Switch to previous character"],"次のキャラクターに切り替える":["다음 캐릭터로 전환","Switch to next character"],"前のキャラ":["이전 캐릭터","Previous cast"],"次のキャラ":["다음 캐릭터","Next cast"],"キャラ一覧を開く":["캐릭터 목록 열기","Open cast list"],"キャラクター詳細":["캐릭터 상세","Character details"],"プロフィールを閉じる":["프로필 닫기","Close profile"],"プロフィール項目":["프로필 항목","Profile sections"],"キャラクター一覧":["캐릭터 목록","Character list"],"キャラクター表示範囲":["캐릭터 표시 범위","Filter cast"],"zetaで遊ぶリンクがないキャラクター":["zeta 플레이 링크가 없는 캐릭터","Characters without a zeta link"],"キャラクターの並び替え":["캐릭터 정렬","Sort characters"],"NEWバッジ付きのキャラクターのみ表示":["NEW 배지가 있는 캐릭터만 표시","Show only new characters"],"一覧の表示切り替え":["목록 표시 방식","Change list view"],"検索結果・キャラクター一覧":["검색 결과 · 캐릭터 목록","Search results and cast"],"世界観から探す":["세계관으로 탐색","Explore by world"],"WORLD詳細":["WORLD 상세","World details"],"このサイトについて":["사이트 소개","About this site"],"作品の投稿共有用ハッシュタグ":["작품 공유용 해시태그","Community hashtag"],"共通投稿タグをコピー":["공통 게시물 태그 복사","Copy community hashtag"],"Xで共通投稿タグを検索":["X에서 공통 게시물 태그 검색","Search the community hashtag on X"],"ギャラリー画像を拡大表示":["갤러리 이미지 확대","Expand gallery image"],"画像ビューアを閉じる":["이미지 뷰어 닫기","Close image viewer"],"前の画像":["이전 이미지","Previous image"],"次の画像":["다음 이미지","Next image"],"音楽ミニプレイヤー":["미니 음악 플레이어","Music mini player"],"再生":["재생","Play"],"一時停止":["일시 정지","Pause"],"ミュート":["음소거","Mute"],"SOUND ARCHIVEを開く":["SOUND ARCHIVE 열기","Open SOUND ARCHIVE"],"SOUND ARCHIVEを閉じる":["SOUND ARCHIVE 닫기","Close SOUND ARCHIVE"],"アニメーションのON/OFF":["애니메이션 켜기/끄기","Toggle animations"],"再生位置":["재생 위치","Playback position"],"1曲リピート":["한 곡 반복","Repeat one track"],"前の曲":["이전 곡","Previous track"],"次の曲":["다음 곡","Next track"],"楽曲情報":["곡 정보","Track information"],"プレイヤーに戻る":["플레이어로 돌아가기","Back to player"],"歌詞の表示言語":["가사 표시 언어","Lyrics language"],"歌詞本文":["가사 본문","Lyrics"],"CAST // SIGNAL 起動中":["CAST // SIGNAL 시작 중","CAST // SIGNAL starting"],"関連キャラと所属WORLD":["관련 캐릭터 및 소속 WORLD","Connections and worlds"],"関連キャラのプロフィール":["관련 캐릭터 프로필","Related character profiles"],"ギャラリー画像一覧":["갤러리 이미지 목록","Gallery images"],"選択中の画像を拡大表示":["선택한 이미지 확대","Expand selected image"],"ギャラリー画像を選択":["갤러리 이미지 선택","Select gallery image"],"WORLD GALLERY 画像を切り替え":["WORLD GALLERY 이미지 전환","Browse world gallery"],"キャラ選択に戻る":["캐릭터 선택으로 돌아가기","Back to character selection"],"関係性を閉じる":["관계 정보 닫기","Close connection"],"端末の動きを減らす設定に従っています。ONにするとSELECT演出を再生します。":["기기의 동작 줄이기 설정을 따릅니다. ON으로 변경하면 SELECT 연출이 재생됩니다.","Follows your reduced motion setting. Turn ON to play SELECT animations."],"新着キャラ":["신규 캐릭터","New character"],"NEWキャラ":["신규 캐릭터","New character"],"全キャラ一覧を見る":["전체 캐릭터 목록 보기","View all characters"],"前のキャラクターへ":["이전 캐릭터로","Previous character"],"次のキャラクターへ":["다음 캐릭터로","Next character"],"前のキャラクターへ（Shift＋クリックで4人前）":["이전 캐릭터 (Shift+클릭: 4명 이전)","Previous character (Shift+click: back four)"],"次のキャラクターへ（Shift＋クリックで4人先）":["다음 캐릭터 (Shift+클릭: 4명 다음)","Next character (Shift+click: forward four)"],"All signals discovered. 全キャラクター発見完了":["모든 캐릭터 발견 완료","All signals discovered."],"オリジナル達成バナー":["오리지널 달성 배너","Original achievement banner"],"テーマ曲未登録":["테마곡 미등록","No theme track"],"テーマ曲を一時停止":["테마곡 일시 정지","Pause theme"],"ミュートを解除":["음소거 해제","Unmute"],"テーマ曲を再開":["테마곡 재개","Resume theme"],"テーマ曲を再生":["테마곡 재생","Play theme"],"ミュート中":["음소거 중","Muted"],"再生中":["재생 중","Playing"],"一時停止中":["일시 정지 중","Paused"],"zetaで遊ぶ（新しいタブ）":["zeta에서 플레이 (새 탭)","Play on zeta (new tab)"],"zeta作品を選ぶ":["zeta 작품 선택","Choose a zeta story"],"キャラクターデータの読み込みに失敗しました。ページを再読み込みしてください。":["캐릭터 데이터를 불러오지 못했습니다. 페이지를 새로고침해 주세요.","Unable to load character data. Please reload the page."],"RETRY / 再試行 ↗":["RETRY / 재시도 ↗","RETRY ↗"],"ランダムにキャラを表示":["랜덤 캐릭터 표시","Show random cast"],"ランダムに表示":["랜덤 표시","Show random"],"CAST // SIGNAL を表示するには JavaScript を有効にしてください。":["CAST // SIGNAL을 표시하려면 JavaScript를 활성화해 주세요.","Enable JavaScript to display CAST // SIGNAL."]};

const KEY='cast-signal-language-v1', langs=['ja','ko','en'];
const valid=v=>langs.includes(v)?v:null;
function saved(){try{return valid(localStorage.getItem(KEY))}catch{return null}}
function explicit(){try{return valid(new URL(location.href).searchParams.get('lang'))}catch{return null}}
function browser(){const prefs=navigator.languages?.length?navigator.languages:[navigator.language];return valid(String(prefs[0]||'').toLowerCase().split(/[-_]/)[0])||'en'}
let language=explicit()||saved()||browser();
const ja=/[\u3040-\u30ff\u3400-\u9fff]/;
function tr(source,lang=language){
 if(lang==='ja'||typeof source!=='string')return source;
 const index=lang==='ko'?0:1,trim=source.trim(),word=Object.prototype.hasOwnProperty.call(WORDS,trim)?WORDS[trim]:null;
 if(word)return source.replace(trim,()=>word[index]);
 let m=trim.match(/^未発見のキャラ：(\d+)人$/);
 if(m)return lang==='ko'?'미발견 캐릭터: '+m[1]+'명':'Undiscovered: '+m[1];
 return source;
}
function project(doc,lang=language){
 if(!doc||lang==='ja'||!window.CAST_LOCALIZATION)return doc;
 const copy=JSON.parse(JSON.stringify(doc)),L=window.CAST_LOCALIZATION;
 // Keep matching keys in the display copy, never in persisted data.
 for(const c of copy.characters||[]){
  c._castSearch=[c.name,c.reading,c.aliases,c.roleJa,c.type,...(c.works||[]).map(w=>typeof w==='string'?w:w.title),...(c.tagIds||[]).map(id=>copy.tags?.find(t=>t.id===id)?.label),...(c.worldIds||[]).map(id=>copy.worlds?.find(w=>w.id===id)?.title)].filter(Boolean).join(' ');
  for(const w of c.works||[])if(w&&typeof w==='object')w._castSourceTitle=w.title;
 }
 for(const w of copy.worlds||[])for(const s of w.stories||[]){s._castSourceTitle=s.title;s._castSourceLabel=s.label}
 const fields=L.enumerate(copy);
 for(const e of fields)e.record[e.field]=L.localized(e.record,e.field,lang);
 return copy;
}
const textOriginal=new WeakMap(),attrOriginal=new WeakMap();
const attrs=['aria-label','title','placeholder','data-hint'];
// Runtime-generated interface labels only; content is translated by project().
const UI='.file-section-label small,.file-empty,.file-reading,.connection-tap-hint,.connection-detail-head small,.connection-detail-go,.sf-action,.sf-empty,.tab-paragraph,.empty,.cast-ost-sr,.world-story-cast-unlinked,.world-story-cast-caption,.world-primary-link b,.world-story-arrow-label,.wd4-side-play,.wd4-brief-kicker,.world-detail-empty,.about-link-pending,#mobileSocialLinks small,#directoryFilterSummary,.v155-action-text small,[data-rs-remain],[data-rs-result],.rs-completion-foot span,.cv-effect svg text,#cbErrorMessage,#cs-note,.cs-lyric-label,[data-cast-privacy] span,[data-cast-privacy] button,#toast';
function mapAttr(source,lang){
 const exact=tr(source,lang);if(exact!==source||lang==='ja')return exact;
 // Dynamic ARIA labels preserve translated names verbatim.
 const pairs=[[/の立ち絵$/,'의 캐릭터 이미지',' — character artwork'],[/を選ぶ$/,' 선택',' — select'],[/を選択$/,' 선택',' — select'],[/のプロフィールを開く$/,' 프로필 열기',' — open profile'],[/の詳細を見る$/,' 상세 보기',' — view details'],[/のSELECT画面へ移動$/,' SELECT 화면으로 이동',' — open SELECT'],[/のキャラクター選択画面へ移動$/,' 캐릭터 선택 화면으로 이동',' — open character selection'],[/の世界観詳細に戻る$/,' 세계관 상세로 돌아가기',' — return to world'],[/へ戻る$/,' 돌아가기',' — return'],[/を開く$/,' 열기',' — open']];
 for(const [re,ko,en] of pairs)if(re.test(source))return source.replace(re,()=>lang==='ko'?ko:en);
 return source;
}
function translateText(node,staticScan=false){
 const p=node.parentElement;if(!p||p.closest('script,style,textarea,noscript,[data-cast-language]'))return;
 const old=textOriginal.get(node),value=node.nodeValue;
 if(old&&value===old.out){const next=tr(old.source);if(next!==value)node.nodeValue=next;old.out=next;return}
 if(!ja.test(value)||(!staticScan&&!p.closest(UI)))return;
 const next=tr(value);if(next!==value||Object.prototype.hasOwnProperty.call(WORDS,value.trim())||/^未発見のキャラ：\d+人$/.test(value.trim())){textOriginal.set(node,{source:value,out:next});if(next!==value)node.nodeValue=next}
}
function translateAttr(el,name){
 if(!el.hasAttribute(name)||el.closest('[data-cast-language]'))return;
 if(name==='data-hint'&&!el.matches('button.cs-char-sound'))return;
 const value=el.getAttribute(name),records=attrOriginal.get(el)||{},old=records[name],source=old&&value===old.out?old.source:value;
 if(!ja.test(source))return;
 const next=mapAttr(source,language);if(next!==source||old){records[name]={source,out:next};attrOriginal.set(el,records);if(next!==value)el.setAttribute(name,next)}
}
function scan(root,staticScan=false){
 if(root.nodeType===3){translateText(root,staticScan);return}
 if(root.nodeType!==1)return;
 for(const n of attrs)translateAttr(root,n);
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
 let n;while(n=walker.nextNode()){if(n.nodeType===3)translateText(n,staticScan);else for(const k of attrs)if(n.hasAttribute(k))translateAttr(n,k)}
}
function paint(){
 document.documentElement.lang=language;
 for(const b of document.querySelectorAll('[data-cast-lang]'))b.setAttribute('aria-pressed',String(b.dataset.castLang===language));
 if(document.body)scan(document.body);
}
function share(url){const u=new URL(url,location.href);u.searchParams.set('lang',language);return u}
function set(lang,{persist=true,updateUrl=true}={}){
 if(!valid(lang))return false;
 if(persist)try{localStorage.setItem(KEY,lang)}catch{}
 if(updateUrl){const url=share(location.href);url.searchParams.set('lang',lang);try{history.replaceState(history.state,'',url.href)}catch{}}
 if(lang===language){paint();return true}
 language=lang;document.documentElement.lang=lang;
 window.CAST_PUBLIC?.changeLanguage?.();
 paint();return true;
}
function controls(){
 for(const host of document.querySelectorAll('[data-cast-language]')){
  const mobile=host.dataset.castLanguage==='mobile';
  host.innerHTML=(mobile?'<small>LANGUAGE</small>':'<span class="gl-icon" aria-hidden="true"><svg viewBox="0 0 18 18"><circle cx="9" cy="9" r="7"/><path d="M2 9h14M9 2c4 4 4 10 0 14M9 2C5 6 5 12 9 16"/></svg></span>')+'<div class="gl-buttons" role="group" aria-label="Language">'+[['ja','日本語','JA'],['ko','한국어','KO'],['en','English','EN']].map(([id,name,short])=>'<button type="button" data-cast-lang="'+id+'" lang="'+id+'" aria-label="'+name+'" aria-pressed="'+(id===language)+'">'+(mobile?name:short)+'</button>').join('')+'</div>';
  host.addEventListener('click',e=>{const b=e.target.closest('[data-cast-lang]');if(b)set(b.dataset.castLang)});
 }
}
function start(){
 document.documentElement.lang=language;
 if(!document.body)return;
 controls();
 // Capture only fixed initial labels before app.js renders its content.
 scan(document.body,true);
 const observer=new MutationObserver(records=>{
  for(const r of records){
   if(r.type==='attributes'){translateAttr(r.target,r.attributeName);continue}
   if(r.type==='characterData'){translateText(r.target);continue}
   for(const node of r.addedNodes){if(node.nodeType===3)translateText(node);else if(node.nodeType===1)scan(node)}
  }
 });
 observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
 window.addEventListener('popstate',()=>{const l=explicit()||saved()||browser();if(l!==language)set(l,{persist:false,updateUrl:false})});
}
window.CAST_LANGUAGE={get language(){return language},tr,project,share,set,paint};
if(typeof document!=='undefined')start();
})();