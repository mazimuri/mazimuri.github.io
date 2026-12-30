
(() => {
'use strict';
const $=id=>document.getElementById(id), mini=$('cs-mini'), deck=$('cs-deck');let audio=$('cs-audio');
const glyph={play:'<path d="M7 3v18l15-9z"/>',pause:'<path d="M5 4h5v16H5zm9 0h5v16h-5z"/>',prev:'<path d="M5 4h3v16H5zm14 0L8 12l11 8z"/>',next:'<path d="M16 4h3v16h-3zM5 4l11 8-11 8z"/>',volume:'<path d="M3 9h4l5-5v16l-5-5H3z M15 7a7 7 0 0 1 0 10l-1-2a4 4 0 0 0 0-6z M18 4a11 11 0 0 1 0 16l-1-2a9 9 0 0 0 0-12z"/>',mute:'<path d="M3 9h4l5-5v16l-5-5H3z M15 8l3 3 3-3 1 1-3 3 3 3-1 1-3-3-3 3-1-1 3-3-3-3z"/>',down:'<path d="M3 8l9 9 9-9-2-2-7 7-7-7z"/>',up:'<path d="M3 16l9-9 9 9-2 2-7-7-7 7z"/>',missing:'<path d="M10 5v10a4 4 0 1 1-2-3.5V4l11-2v11a4 4 0 1 1-2-3.5V6z" opacity=".5"/><path d="M3 3l18 18-1.5 1.5L1.5 4.5z"/>'};
const svg=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+glyph[k]+'</svg>';

let tracks=[{id:'main',title:'CAST // SIGNAL',by:'MAIN THEME',genre:'',color:'#eaff55',src:'',art:''}];
let current=0,ctx,analyser,master,active,volume=.35,muted=false,repeat=true,shuffle=false,shuffleBag=[],wantsPlay=false,revision=0,loadedSignature='',gestureUsed=false;
// The link uses the selected track, not the character currently on screen.
const profileIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21v-2a7 7 0 0 1 7-7h2l-3 3 2 2 4-4 4 4v4z"/><path d="M17 2h5v5h-2V5.4l-5 5-1.4-1.4 5-5H17z"/></svg>';
function initProfileLinks(){
 const button=el('button','cs-ctl cs-profile-link');button.type='button';button.id='cs-mini-profile';button.hidden=true;button.innerHTML=profileIcon;
 $('cs-expand').before(button);
 const full=el('button','cs-profile-full');full.type='button';full.id='cs-deck-profile';full.hidden=true;full.textContent='CHARACTER SELECT ↗';$('cs-genre').after(full);
 const go=()=>{const t=tracks[current],api=window.CAST_PUBLIC;if(!t?.src||t.id==='main'||typeof api?.selectCharacter!=='function')return;const mobile=matchMedia('(max-width:800px)').matches;api.selectCharacter(t.id);if(deck.classList.contains('cs-open')){if(mobile){open(false);$('cs-expand').focus({preventScroll:true})}else place()}};
 button.onclick=full.onclick=go;
}
function syncProfileLinks(){
 const t=tracks[current],ready=!!t?.src&&t.id!=='main'&&typeof window.CAST_PUBLIC?.selectCharacter==='function';
 for(const id of ['cs-mini-profile','cs-deck-profile']){const b=$(id);if(!b)continue;b.hidden=!ready;b.disabled=!ready;const label=t.by+'のキャラクター選択画面へ移動';b.title=label;b.setAttribute('aria-label',label)}
}
const channels=new Set(),freq=new Uint8Array(128);const FADE_IN=.85,FADE_OUT=.65,CROSS=1.5,END_FADE=1.15;
function setIcon(id,k){$(id).innerHTML=svg(k)}
function safeColor(c){return /^#[0-9a-f]{6}$/i.test(c||'')?c:null}
function contrast(hex){const h=hex.slice(1);return (parseInt(h.slice(0,2),16)*.299+parseInt(h.slice(2,4),16)*.587+parseInt(h.slice(4),16)*.114)>145?'#111719':'#fff'}
function safeSrc(s,draft=false){if(typeof s!=='string')return '';if(draft&&/^data:audio\/mpeg;base64,[A-Za-z0-9+/=]+$/.test(s))return s;return /^(https:\/\/[^\s]+|assets\/[A-Za-z0-9_./-]+\.(?:mp3|m4a|ogg|wav))$/i.test(s)?s:''}
function hydrateTracks(){const info=window.CAST_PUBLIC?.getSoundContext?.();if(!info?.doc)return;const d=info.doc,allowDraft=info.mode==='draft',main=d.site?.soundtrack||{};
const next=[{id:'main',title:String(main.title||'CAST // SIGNAL'),by:'MAIN THEME',genre:String(main.genre||''),color:'#eaff55',src:safeSrc(main.src,allowDraft),art:main.jacket||'',lyrics:String(main.lyrics||''),translation:String(main.translation||''),lyricsSrt:String(main.lyricsSrt||''),translationSrt:String(main.translationSrt||'')}];
for(const c of d.characters||[]){if(!allowDraft&&c.published===false)continue;const m=c.soundtrack||{},src=safeSrc(m.src,allowDraft);if(!src)continue;next.push({id:c.id,title:String(m.title||c.name||'CHARACTER THEME'),by:String([c.roman,c.surname].filter(Boolean).join(' ')||c.name),genre:String(m.genre||''),color:safeColor(c.colors?.accent)||'#eaff55',src,art:m.jacket||c.icon||c.artwork||'',lyrics:String(m.lyrics||''),translation:String(m.translation||''),lyricsSrt:String(m.lyricsSrt||''),translationSrt:String(m.translationSrt||'')})}
const signature=JSON.stringify(next);if(signature===loadedSignature)return;loadedSignature=signature;
const old=tracks[current],ix=next.findIndex(t=>t.id===old?.id&&t.src===old?.src);
tracks=next;shuffleBag=[];if(ix>=0){current=ix;if(active)active.index=ix}else{wantsPlay=false;++revision;for(const c of [...channels])dispose(c);active=null;audio=new Audio();current=0}
render();
}
function ensureAudio(){if(!ctx){try{ctx=new (window.AudioContext||window.webkitAudioContext)();analyser=ctx.createAnalyser();analyser.fftSize=256;analyser.smoothingTimeConstant=.75;master=ctx.createGain();master.gain.value=muted?0:volume;master.connect(analyser);analyser.connect(ctx.destination)}catch(e){console.warn('Audio graph unavailable',e);ctx=null;master=null;analyser=null}}if(ctx?.state==='suspended')ctx.resume().catch(()=>{})}
function gainNow(c){if(!c.ramp)return c.level;const x=Math.max(0,Math.min(1,(performance.now()-c.ramp.start)/c.ramp.ms));return c.ramp.from+(c.ramp.to-c.ramp.from)*x}
function applyFallback(c){if(c.gain)return;const end=Number.isFinite(c.audio.duration)?Math.max(0,Math.min(1,(c.audio.duration-c.audio.currentTime)/END_FADE)):1;try{c.audio.volume=Math.max(0,Math.min(1,gainNow(c)*end*(muted?0:volume)))}catch{}}
function fade(c,to,seconds){if(!c||c.disposed)return;const from=gainNow(c),ms=Math.max(0,seconds*1000);c.level=to;c.ramp=ms?{from,to,start:performance.now(),ms}:null;if(c.gain){const p=c.gain.gain,t=ctx.currentTime;p.cancelScheduledValues(t);p.setValueAtTime(ms?from:to,t);if(ms)p.linearRampToValueAtTime(to,t+seconds)}else{clearInterval(c.fallback);applyFallback(c);if(ms)c.fallback=setInterval(()=>{applyFallback(c);if(performance.now()>=c.ramp?.start+c.ramp?.ms){clearInterval(c.fallback);c.fallback=null}},25)}}
function endEnvelope(c){if(c.disposed)return;if(!c.endGain){applyFallback(c);return}const p=c.endGain.gain,t=ctx.currentTime,d=c.audio.duration,remaining=d-c.audio.currentTime;p.cancelScheduledValues(t);if(!Number.isFinite(remaining)){p.setValueAtTime(1,t);return}const r=Math.max(0,remaining/Math.max(.01,c.audio.playbackRate||1));p.setValueAtTime(Math.min(1,r/END_FADE),t);if(r>END_FADE)p.setValueAtTime(1,t+r-END_FADE);if(r>0&&!c.audio.paused)p.linearRampToValueAtTime(0,t+r)}
function setMaster(){if(master){const t=ctx.currentTime,p=master.gain;p.cancelScheduledValues(t);p.setTargetAtTime(muted?0:volume,t,.035)}for(const c of channels)applyFallback(c);state()}
function makeChannel(i,a){const c={index:i,audio:a||new Audio(),level:0,ramp:null,disposed:false,retireTimer:null,pauseTimer:null,reportId:tracks[i].id,reportManual:true,reportStarted:false,reportAuto:false,reportSeconds:0,reportLast:null,report30:false,reportDone:false};c.audio.preload='auto';c.audio.loop=false;c.audio.crossOrigin='anonymous';c.audio.src=tracks[i].src;if(ctx&&master){try{c.source=ctx.createMediaElementSource(c.audio);c.gain=ctx.createGain();c.endGain=ctx.createGain();c.gain.gain.value=0;c.source.connect(c.gain);c.gain.connect(c.endGain);c.endGain.connect(master)}catch(e){console.warn('Audio channel fallback',e)}}if(!c.gain)c.audio.volume=0;channels.add(c);
for(const event of ['loadedmetadata','play','playing','seeked','ratechange','pause'])c.audio.addEventListener(event,()=>{if(c.disposed)return;endEnvelope(c);if(c===active){update();state()}});
c.audio.addEventListener('playing',()=>{if(c!==active||c.disposed)return;if(c.reportManual&&!c.reportStarted){c.reportStarted=true;window.CAST_ANALYTICS?.emit('sound',c.reportId)}else if(!c.reportManual&&!c.reportAuto){c.reportAuto=true;window.CAST_ANALYTICS?.emit('sound_auto',c.reportId)}c.reportLast={media:c.audio.currentTime,wall:performance.now()}});
for(const event of ['seeking','seeked','pause','ratechange'])c.audio.addEventListener(event,()=>{c.reportLast=null});
c.audio.addEventListener('timeupdate',()=>{checkAutomaticTransition(c);if(!c.gain)applyFallback(c);if(c===active){if(c.reportStarted&&!c.audio.paused&&!c.audio.seeking&&!muted&&volume>0){const now={media:c.audio.currentTime,wall:performance.now()},prev=c.reportLast;if(prev){const delta=now.media-prev.media,elapsed=(now.wall-prev.wall)/1000;if(delta>0&&delta<=elapsed*Math.max(1,c.audio.playbackRate)+.3&&elapsed<=5)c.reportSeconds+=delta}c.reportLast=now;if(!c.report30&&c.reportSeconds>=30){c.report30=true;window.CAST_ANALYTICS?.emit('sound_30',c.reportId)}}else c.reportLast=null;update()}});c.audio.addEventListener('ended',()=>{if(c.disposed)return;if(c.reportStarted&&!c.reportDone&&Number.isFinite(c.audio.duration)&&c.reportSeconds>=c.audio.duration*.9){c.reportDone=true;window.CAST_ANALYTICS?.emit('sound_complete',c.reportId)}if(c!==active)return;if(wantsPlay)advanceAutomatically(c)});c.audio.load();return c}
function dispose(c){if(!c||c.disposed)return;c.disposed=true;clearTimeout(c.retireTimer);clearTimeout(c.pauseTimer);clearInterval(c.fallback);c.audio.pause();c.audio.removeAttribute('src');c.audio.load();try{c.source?.disconnect();c.gain?.disconnect();c.endGain?.disconnect()}catch{}channels.delete(c)}
function retire(c,seconds=CROSS){if(!c||c.disposed)return;clearTimeout(c.retireTimer);clearTimeout(c.pauseTimer);fade(c,0,seconds);c.retireTimer=setTimeout(()=>{if(c!==active)dispose(c)},seconds*1000+80)}
function playChannel(c,seconds,rev,previous){clearTimeout(c.pauseTimer);clearTimeout(c.retireTimer);const p=c.audio.play();Promise.resolve(p).then(()=>{if(c.disposed)return;if(c!==active){if(!c.retireTimer)retire(c,.3);return}if(rev!==revision||!wantsPlay)return;endEnvelope(c);fade(c,1,seconds);for(const old of channels)if(old!==c)retire(old,seconds);state()}).catch(()=>{if(c!==active||rev!==revision)return;wantsPlay=false;if(previous&&!previous.disposed){active=previous;audio=previous.audio;current=previous.index;previous.transitioning=false;clearTimeout(previous.retireTimer);previous.retireTimer=null;wantsPlay=!audio.paused;if(wantsPlay)fade(previous,1,.3);dispose(c);render()}$('cs-note').textContent='音源を再生できませんでした。接続を確認し、再生ボタンをもう一度押してください。';state()})}
function start(auto=false){if(!tracks[current]?.src){$('cs-note').textContent='楽曲はまだ登録されていません。';return}gestureUsed=true;ensureAudio();if(!active){active=makeChannel(current,audio);audio=active.audio}active.reportManual=!auto;if(audio.ended)audio.currentTime=0;wantsPlay=true;const rev=++revision;playChannel(active,FADE_IN,rev);state()}
// Read-only boot availability and the same first-gesture playback path used elsewhere.
window.CAST_SOUND_BOOT={
 get canPrompt(){return !gestureUsed&&!wantsPlay&&current===0&&!!tracks[0]?.src},
 play(){if(this.canPrompt)start(true)}
};
function pauseSound(){wantsPlay=false;++revision;const c=active;if(c){clearTimeout(c.pauseTimer);fade(c,0,FADE_OUT);c.pauseTimer=setTimeout(()=>{if(c===active&&!wantsPlay&&!c.disposed)c.audio.pause()},FADE_OUT*1000+30)}for(const old of channels)if(old!==c)retire(old,FADE_OUT);state()}
function toggle(){if(wantsPlay)pauseSound();else start()}
function select(i){if(!tracks[i]?.src)return;gestureUsed=true;if(i===current){start();return}ensureAudio();const previous=active,overlap=[...channels].some(c=>!c.audio.paused&&gainNow(c)>.01);const c=makeChannel(i);active=c;audio=c.audio;current=i;wantsPlay=true;const rev=++revision;render();playChannel(c,overlap?CROSS:FADE_IN,rev,previous)}
function nextAutomaticIndex(){
 const available=tracks.map((t,i)=>t.src?i:-1).filter(i=>i>=0);
 if(!available.length)return -1;
 if(repeat)return current;
 if(shuffle){
  shuffleBag=shuffleBag.filter(i=>available.includes(i)&&i!==current);
  if(!shuffleBag.length){shuffleBag=available.filter(i=>i!==current);for(let i=shuffleBag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[shuffleBag[i],shuffleBag[j]]=[shuffleBag[j],shuffleBag[i]]}}
  return shuffleBag.pop()??current;
 }
 return available[(available.indexOf(current)+1)%available.length];
}
function advanceAutomatically(old){
 if(old!==active||old.disposed||!wantsPlay||old.transitioning)return;
 const next=nextAutomaticIndex();if(next<0){wantsPlay=false;state();return}
 old.transitioning=true;
 const nextChannel=makeChannel(next);nextChannel.reportManual=false;active=nextChannel;audio=nextChannel.audio;current=next;
 const rev=++revision;render();playChannel(nextChannel,old.audio.ended?FADE_IN:CROSS,rev,old);
}
function checkAutomaticTransition(c){
 if(c!==active||c.disposed||c.transitioning||!wantsPlay||c.audio.paused||c.audio.seeking)return;
 const d=c.audio.duration,t=c.audio.currentTime;
 if(Number.isFinite(d)&&d>0&&Number.isFinite(t)&&d-t<=Math.min(CROSS,d/2))advanceAutomatically(c);
}
function number(i){return String(i).padStart(2,'0')}
function format(s){s=Math.max(0,Math.floor(s||0));return number(Math.floor(s/60))+':'+number(s%60)}
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function artFor(t,cls){const a=el('span',cls);if(t.art){const img=el('img');img.loading='lazy';img.decoding='async';img.src=t.art;img.alt='';a.append(img)}else if(cls==='cs-art-content')a.append(el('span','cs-disc'));else a.textContent='◉';return a}
function render(){const t=tracks[current];syncProfileLinks();mini.style.setProperty('--sound',t.color);deck.style.setProperty('--sound',t.color);$('cs-mini-title').textContent=t.title;$('cs-title').textContent=t.title;$('cs-by').textContent=t.by;$('cs-genre').textContent=t.genre||'CHARACTER SOUNDTRACK';const art=$('cs-art');art.replaceChildren();if(t.art){const im=el('img');im.src=t.art;im.alt='';art.append(im)}else art.append(el('span','cs-disc'));art.append(el('b','','CS / '+number(current)));$('cs-count').textContent=number(tracks.filter(x=>x.src).length)+' TRACKS';const list=$('cs-list');list.replaceChildren();tracks.forEach((x,i)=>{const b=el('button','cs-track');b.type='button';b.style.setProperty('--c',x.color);b.setAttribute('aria-current',String(i===current));const info=el('span');info.append(el('strong','',x.title),el('small','',x.by+' / '+x.genre));const status=el('span','cs-status');status.setAttribute('aria-hidden','true');if(i===current){for(let j=0;j<3;j++)status.append(el('i'))}else status.innerHTML=svg('play');b.append(el('span','cs-num',number(i)),artFor(x,'cs-thumb'),info,status);b.disabled=!x.src;b.onclick=()=>select(i);if(!x.src)b.querySelector('small').textContent=x.by+' / NOT SET';list.append(b)});const w=$('cs-wave');w.replaceChildren();for(let j=0;j<82;j++){const bar=el('i');bar.style.setProperty('--h',(12+Math.abs(Math.sin(j*2.17+current)*Math.cos(j*.16))*85)+'%');w.append(bar)}const cursor=el('span');cursor.id='cs-cursor';w.append(cursor);update();state();renderLyrics()}
function parseSrt(raw){
 const text=String(raw||'').replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim();
 if(!text)return [];
 if(new TextEncoder().encode(text).length>65536)throw Error('SRTは64KB以下にしてください。');
 const time=(h,m,s,ms)=>Number(h)*3600+Number(m)*60+Number(s)+Number(ms.padEnd(3,'0'))/1000;
 const result=[];
 for(const block of text.split(/\n[ \t]*\n/)){
  const ls=block.split('\n'),i=ls.findIndex(l=>l.includes('-->'));
  const m=i>=0&&ls[i].match(/^\s*(\d+):([0-5]\d):([0-5]\d)[,.](\d{1,3})\s*-->\s*(\d+):([0-5]\d):([0-5]\d)[,.](\d{1,3})(?:\s+.*)?$/);
  if(!m)throw Error('SRTの時刻形式を確認してください（字幕 '+(result.length+1)+'）。');
  const start=time(...m.slice(1,5)),end=time(...m.slice(5,9)),t=ls.slice(i+1).join('\n').trim().replace(/<\/?(?:i|b|u|font)(?:\s[^>]*)?>/gi,'');
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||!t)throw Error('SRTの開始・終了時刻または本文が不正です。');
  result.push({s:start,e:end,t});
 }
 if(result.length>1500)throw Error('SRTは1500字幕以下にしてください。');
 return result.sort((a,b)=>a.s-b.s);
}
window.CAST_LYRICS={parseSrt};
function safeCues(raw){try{return parseSrt(raw)}catch{return []}}
let lyricsView=false,lyricsLang='both',lyricKey='',lyricTrack='',lyricCues=[],lyricRows=[],lyricActive=-2,lyricFollow=true,lyricTouch=false,lyricManualUntil=0,lyricManualAt=0,lyricLastScroll=0,lyricIgnore=0,lyricTick=0;
const lyricScroll=$('cs-lyric-scroll');
function lyricParagraphs(value){return String(value||'').trim().split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean)}
function cueIndex(cues,time){let lo=0,hi=cues.length-1,n=-1;while(lo<=hi){const m=(lo+hi)>>1;if(cues[m].s<=time){n=m;lo=m+1}else hi=m-1}for(let i=n;i>=0;i--)if(time<cues[i].e)return i;return -1}
function lyricTranslation(c,jp){return jp.filter(x=>x.s<c.e&&x.e>c.s).map(x=>x.t).join('\n')}
function lyricVisible(){return lyricsView&&deck.classList.contains('cs-open')}
function refreshLyricFollow(){$('cs-lyric-follow').hidden=!lyricCues.length||lyricFollow}
function padLyrics(){if(!lyricScroll.clientHeight||!lyricRows.length)return;const half=lyricScroll.clientHeight/2;lyricScroll.style.setProperty('--lyric-before',Math.max(0,half-lyricRows[0].offsetHeight/2)+'px');lyricScroll.style.setProperty('--lyric-after',Math.max(0,half-lyricRows.at(-1).offsetHeight/2)+'px')}
// Match SELECT/PROFILE motion opt-in on mobile, even with OS reduced motion.
function lyricMotionAllowed(mobile){
 const classes=document.body.classList;
 return !classes.contains('no-motion')&&(!matchMedia('(prefers-reduced-motion: reduce)').matches||(mobile&&classes.contains('mb-motion-opt-in')));
}
let lyricScrollFrame=0,lyricScrollRun=0;
function cancelLyricSlide(){++lyricScrollRun;if(lyricScrollFrame)cancelAnimationFrame(lyricScrollFrame);lyricScrollFrame=0}
function slideMobileLyric(top){
 const from=lyricScroll.scrollTop,to=Math.max(0,Math.min(top,lyricScroll.scrollHeight-lyricScroll.clientHeight)),delta=to-from;
 if(Math.abs(delta)<1){lyricScroll.scrollTo({top:to,behavior:'instant'});return}
 const run=++lyricScrollRun,start=performance.now(),duration=200;
 const step=now=>{
  lyricScrollFrame=0;
  if(run!==lyricScrollRun||!lyricVisible()||!lyricFollow)return;
  if(!lyricMotionAllowed(true)){lyricScroll.scrollTo({top:to,behavior:'instant'});return}
  const p=Math.max(0,Math.min(1,(now-start)/duration)),ease=1-Math.pow(1-p,3);
  lyricScroll.scrollTo({top:from+delta*ease,behavior:'instant'});
  if(p<1)lyricScrollFrame=requestAnimationFrame(step);
 };
 lyricScrollFrame=requestAnimationFrame(step);
}
function centerLyric(smooth){
 if(!lyricVisible()||!lyricRows[lyricActive]||!lyricScroll.clientHeight)return;
 cancelLyricSlide();padLyrics();
 const row=lyricRows[lyricActive],top=Math.max(0,row.offsetTop+(row.offsetHeight-lyricScroll.clientHeight)/2);
 lyricIgnore=performance.now()+850;
 const mobile=matchMedia('(max-width:800px)').matches,animate=smooth&&lyricMotionAllowed(mobile);
 if(mobile&&animate)slideMobileLyric(top);
 else lyricScroll.scrollTo({top,behavior:animate?'smooth':'instant'});
}
function markLyricManual(){if(!lyricCues.length||!lyricVisible())return;cancelLyricSlide();lyricFollow=false;lyricManualAt=audio.currentTime||0;lyricManualUntil=performance.now()+750;refreshLyricFollow()}
function syncLyrics(force=false){
 if(!lyricVisible()||!lyricCues.length||tracks[current]?.id!==lyricTrack)return;
 const now=performance.now(),time=audio.currentTime||0;
 if(!force&&now-lyricTick<70)return;lyricTick=now;
 const idx=cueIndex(lyricCues,time);
 if(idx!==lyricActive||force){
  lyricActive=idx;
  lyricRows.forEach((b,i)=>{b.classList.toggle('active',i===idx);b.classList.toggle('past',lyricCues[i].e<=time);if(i===idx)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});
  if(lyricFollow)centerLyric(!force);
 }
 if(!lyricFollow&&wantsPlay&&!audio.paused&&!lyricTouch&&now>=lyricManualUntil&&now-lyricLastScroll>=220&&Math.abs(time-lyricManualAt)>.12&&lyricRows[idx]){
  const row=lyricRows[idx],offset=row.offsetTop+row.offsetHeight/2-lyricScroll.scrollTop-lyricScroll.clientHeight/2;
  if(Math.abs(offset)<=Math.max(18,Math.min(38,lyricScroll.clientHeight*.075))){lyricFollow=true;refreshLyricFollow();centerLyric(true)}
 }
}
let lyricSeekRun=0;
function seekLyric(cue){
 lyricFollow=true;refreshLyricFollow();
 if(!active||!wantsPlay||audio.paused||audio.ended)start();
 const target=audio,run=++lyricSeekRun,seek=()=>{if(audio!==target||run!==lyricSeekRun)return;try{target.currentTime=Math.min(Number.isFinite(target.duration)?target.duration:cue.s+.001,cue.s+.001);syncLyrics(true)}catch{}};
 if(target.readyState>=1)seek();else target.addEventListener('loadedmetadata',seek,{once:true});
}
function renderLyrics(){
 const t=tracks[current],cues=safeCues(t.lyricsSrt),jp=safeCues(t.translationSrt),en=lyricParagraphs(t.lyrics),ja=jp.length?jp.map(x=>x.t):lyricParagraphs(t.translation),has=!!t.src&&!!(cues.length||en.length||ja.length);
 if(!has)lyricsView=false;
 $('cs-tabs').hidden=!has;$('cs-tracks-pane').hidden=lyricsView;$('cs-lyrics-pane').hidden=!lyricsView;deck.classList.toggle('cs-reading',lyricsView);
 $('cs-tracks-tab').setAttribute('aria-pressed',String(!lyricsView));$('cs-lyrics-tab').setAttribute('aria-pressed',String(lyricsView));
 if(!has){cancelLyricSlide();lyricCues=[];lyricRows=[];lyricKey='';return}
 const original=!!(cues.length||en.length),translated=!!ja.length,lang=original&&translated?lyricsLang:original?'en':'both';
 $('cs-lyrics-title').textContent=t.title;$('cs-sync-status').textContent=cues.length?'◆ LIVE SYNC':'TEXT / MANUAL';
 deck.querySelectorAll('[data-cs-lang]').forEach(b=>{const l=b.dataset.csLang;b.disabled=l==='en'?!original:!translated;b.setAttribute('aria-pressed',String(l===lang))});
 const key=JSON.stringify([t.id,t.lyrics,t.translation,t.lyricsSrt,t.translationSrt,lang]);
 if(key===lyricKey){if(lyricVisible())requestAnimationFrame(()=>{if(lyricFollow){padLyrics();syncLyrics(true)}});return}
 cancelLyricSlide();lyricKey=key;lyricTrack=t.id;lyricCues=cues;lyricRows=[];lyricActive=-2;lyricFollow=true;lyricTouch=false;lyricIgnore=performance.now()+850;lyricScroll.replaceChildren();lyricScroll.classList.toggle('cs-static-lyrics',!cues.length);refreshLyricFollow();
 if(cues.length){
  for(const cue of cues){const b=el('button','cs-sync-line');b.type='button';b.setAttribute('aria-label',format(cue.s)+' '+cue.t);b.append(el('span','cs-sync-original',cue.t));if(lang==='both'&&jp.length){const tr=lyricTranslation(cue,jp);if(tr)b.append(el('span','cs-sync-translation',tr))}b.onclick=()=>seekLyric(cue);lyricRows.push(b);lyricScroll.append(b)}
  if(lang==='both'&&!jp.length&&ja.length){const aside=el('div','cs-unsynced-translation');aside.append(el('div','cs-lyric-label','和訳 / JP — 未同期'));for(const p of ja)aside.append(el('p','cs-lyric-translation',p));lyricScroll.append(aside)}
 }else if(lang==='both'&&original&&en.length!==ja.length){for(const [name,parts] of [['ORIGINAL',en],['和訳 / JP',ja]]){if(!parts.length)continue;lyricScroll.append(el('div','cs-lyric-label',name));for(const line of parts)lyricScroll.append(el('p',name==='ORIGINAL'?'cs-lyric-original':'cs-lyric-translation',line))}}
 else{for(let i=0;i<Math.max(en.length,ja.length);i++){const p=el('div','cs-lyric-block');if(en[i])p.append(el('p','cs-lyric-original',en[i]));if(lang==='both'&&ja[i])p.append(el('p',original?'cs-lyric-translation':'cs-lyric-original',ja[i]));if(p.childNodes.length)lyricScroll.append(p)}}
 lyricScroll.scrollTop=0;requestAnimationFrame(()=>{padLyrics();syncLyrics(true)});
}
function showLyrics(v){if(!v)cancelLyricSlide();if(v&&!lyricsView)window.CAST_ANALYTICS?.emit('lyrics',tracks[current].id);lyricsView=v;renderLyrics();if(v){lyricFollow=true;refreshLyricFollow();requestAnimationFrame(()=>{padLyrics();syncLyrics(true)})}}
$('cs-tracks-tab').onclick=$('cs-lyrics-back').onclick=()=>{showLyrics(false);$('cs-lyrics-tab').focus({preventScroll:true})};
$('cs-lyrics-tab').onclick=()=>{showLyrics(true);$('cs-lyrics-back').focus({preventScroll:true})};
deck.querySelectorAll('[data-cs-lang]').forEach(b=>b.onclick=()=>{lyricsLang=b.dataset.csLang;renderLyrics()});
$('cs-lyric-follow').onclick=()=>{lyricFollow=true;refreshLyricFollow();syncLyrics(true)};
for(const evt of ['wheel','touchmove'])lyricScroll.addEventListener(evt,markLyricManual,{passive:true});
lyricScroll.addEventListener('touchstart',()=>{lyricTouch=true},{passive:true});
for(const evt of ['touchend','touchcancel'])lyricScroll.addEventListener(evt,()=>{lyricTouch=false},{passive:true});
lyricScroll.addEventListener('keydown',e=>{if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End'].includes(e.key)){markLyricManual();e.stopPropagation()}});
lyricScroll.addEventListener('scroll',()=>{lyricLastScroll=performance.now();if(lyricFollow&&lyricLastScroll>lyricIgnore)markLyricManual();else if(!lyricFollow)lyricManualUntil=lyricLastScroll+750},{passive:true});
if(typeof ResizeObserver==='function')new ResizeObserver(()=>{if(lyricVisible()){padLyrics();if(lyricFollow)centerLyric(false)}}).observe(lyricScroll);
function trackFor(n){const id=window.CAST_PUBLIC?.getSoundContext?.()?.id;const index=tracks.findIndex((t,i)=>i>0&&t.id===id&&t.src);return index<1?null:index}
function bounceSoundButton(b){
 if(document.body.classList.contains('no-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches||typeof b.animate!=='function')return;
 b._csBounce?.cancel();
 b._csBounce=b.animate([
  {transform:'scale(.80,.86)',offset:0},
  {transform:'scale(1.21,1.13)',offset:.33},
  {transform:'scale(.95,.97)',offset:.61},
  {transform:'scale(1.045,1.03)',offset:.82},
  {transform:'scale(1)',offset:1}
 ],{duration:380,easing:'cubic-bezier(.2,.7,.3,1)',fill:'none'});
}
function renderButtons(){for(const id of ['heroJapanese','mobileQuoteName','dossierName']){const n=$(id);if(!n)continue;let b=n.querySelector('.cs-char-sound');if(!b){b=el('button','cs-char-sound');b.type='button';b.addEventListener('click',e=>{e.stopPropagation();const i=trackFor(n);if(i==null)return;bounceSoundButton(b);if(i===current){if(muted||volume===0){muted=false;if(volume===0)volume=.35;setMaster();start()}else toggle()}else select(i)});b.addEventListener('dblclick',e=>e.stopPropagation());n.append(b)}const i=trackFor(n),selected=i===current,playing=selected&&wantsPlay,audible=playing&&!muted&&volume>0,st=i==null?'missing':audible?'playing':playing?'muted':selected?'paused':'ready';const label=i==null?'SOUNDTRACK / NOT SET':audible?'SOUNDTRACK / PLAYING':playing?'SOUNDTRACK / MUTED':selected?'SOUNDTRACK / PAUSED':'SOUNDTRACK / READY';const hint=i==null?'テーマ曲未登録':audible?'テーマ曲を一時停止':playing?'ミュートを解除':selected?'テーマ曲を再開':'テーマ曲を再生';
 b.disabled=i==null;b.title=hint;b.dataset.hint=hint;b.setAttribute('aria-label',hint);b.setAttribute('aria-pressed',String(audible));if(i!=null){b.style.setProperty('--cs-char',tracks[i].color);b.style.setProperty('--cs-ink',contrast(tracks[i].color))}if(!b.querySelector('.cs-speaker')){b.innerHTML='<span class="cs-speaker"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17V5l11-2v12M9 8l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2.3"/><ellipse cx="17" cy="16" rx="3" ry="2.3"/></svg></span><span class="cs-speaker-off" aria-hidden="true"></span>'}b.dataset.state=st;if(!audible)b.style.setProperty('--cs-pulse','1');}}
function state(){for(const [id,on] of [['cs-repeat',repeat],['cs-shuffle',shuffle]])$(id).setAttribute('aria-pressed',String(on));const playing=wantsPlay,isMuted=muted||volume===0,available=!!tracks[current]?.src;const row=$('cs-list').querySelector('.cs-track[aria-current=true]');if(row){row.dataset.playback=playing?(isMuted?'muted':'playing'):'paused';row.setAttribute('aria-label',tracks[current].title+' / '+(playing?(isMuted?'ミュート中':'再生中'):'一時停止中'))}for(const id of ['cs-play','cs-mini-play'])$(id).disabled=!available;$('cs-main-return').disabled=!tracks[0]?.src;$('cs-prev').disabled=$('cs-next').disabled=tracks.filter(t=>t.src).length<2;for(const id of ['cs-mini-prev','cs-mini-next'])if($(id))$(id).disabled=$('cs-prev').disabled;for(const id of ['cs-play','cs-mini-play']){setIcon(id,playing?'pause':'play');$(id).setAttribute('aria-label',playing?'一時停止':'再生')}for(const id of ['cs-mute','cs-mini-mute']){setIcon(id,isMuted?'mute':'volume');$(id).setAttribute('aria-pressed',String(isMuted))}$('cs-system').textContent='◆ AUDIO SYSTEM / '+(playing?'ONLINE':'STANDBY');$('cs-mini-status').textContent=(playing?(isMuted?'AUDIO / MUTED':'NOW PLAYING'):'AUDIO / STANDBY')+' / '+number(current);$('cs-selected').textContent=(playing?'NOW PLAYING':'SELECTED TRACK')+' / '+number(current);$('cs-volume-label').textContent=Math.round(volume*100)+'%';$('cs-volume').value=Math.round(volume*100);renderButtons()}
function update(){const d=Number.isFinite(audio.duration)?audio.duration:0,p=d>0?Math.min(1,audio.currentTime/d||0):0;$('cs-elapsed').textContent=format(audio.currentTime);$('cs-duration').textContent=format(d);$('cs-mini-progress').style.width=p*100+'%';$('cs-wave').setAttribute('aria-valuenow',Math.round(p*100));$('cs-wave').querySelectorAll('i').forEach((b,j)=>b.classList.toggle('done',j/82<p));if($('cs-cursor'))$('cs-cursor').style.left=p*100+'%';syncLyrics()}
function place(){const r=mini.getBoundingClientRect(),header=document.querySelector('.topbar').getBoundingClientRect();deck.style.setProperty('--cs-top',Math.max(0,header.bottom)+'px');if(innerWidth>800)deck.style.right=Math.max(0,document.documentElement.clientWidth-r.right)+'px';else deck.style.right='0'}
function open(v){if(v)place();else cancelLyricSlide();deck.classList.toggle('cs-open',v);deck.inert=!v;deck.setAttribute('aria-hidden',String(!v));deck.hidden=false;$('cs-expand').setAttribute('aria-expanded',String(v));$('cs-expand').setAttribute('aria-label',v?'SOUND ARCHIVEを閉じる':'SOUND ARCHIVEを開く');if(!$('cs-expand').querySelector('svg'))setIcon('cs-expand','down');if(v&&lyricsView)requestAnimationFrame(()=>{padLyrics();syncLyrics(true)})}
function mute(){muted=!muted;if(!muted&&volume===0)volume=.35;setMaster()}
$('cs-expand').onclick=()=>open(!deck.classList.contains('cs-open'));$('cs-close').onclick=()=>{open(false);$('cs-expand').focus()};$('cs-play').onclick=$('cs-mini-play').onclick=toggle;$('cs-mute').onclick=$('cs-mini-mute').onclick=mute;$('cs-main-return').onclick=()=>select(0);function stepTrack(delta){for(let n=1;n<=tracks.length;n++){const i=(current+delta*n+tracks.length)%tracks.length;if(tracks[i].src){select(i);return}}}$('cs-prev').onclick=()=>stepTrack(-1);$('cs-next').onclick=()=>stepTrack(1);setIcon('cs-prev','prev');setIcon('cs-next','next');$('cs-repeat').onclick=()=>{repeat=!repeat;if(repeat)shuffle=false;shuffleBag=[];state()};$('cs-shuffle').onclick=()=>{shuffle=!shuffle;if(shuffle)repeat=false;shuffleBag=[];state()};$('cs-volume').oninput=e=>{volume=Number(e.target.value)/100;muted=false;try{localStorage.setItem('cs-audio-study-volume',e.target.value)}catch{}setMaster()};try{const n=localStorage.getItem('cs-audio-study-volume');volume=n==null?.35:Math.max(0,Math.min(1,Number(n)/100));if(!Number.isFinite(volume))volume=.35}catch{volume=.35}
$('cs-wave').onclick=e=>{if(Number.isFinite(audio.duration)){const r=e.currentTarget.getBoundingClientRect();audio.currentTime=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*audio.duration;update()}};$('cs-wave').onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();e.stopPropagation();if(Number.isFinite(audio.duration))audio.currentTime=Math.max(0,Math.min(audio.duration,audio.currentTime+(e.key==='ArrowLeft'?-2:2)))}};window.addEventListener('resize',place);if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(()=>{if(deck.classList.contains('cs-open'))place()});observer.observe(mini);observer.observe(document.querySelector('.topbar'));observer.observe(document.documentElement)}// SPACE controls playback only while the expanded archive is open.
function soundSpaceKey(e){
 if((e.code!=='Space'&&e.key!==' ')||e.defaultPrevented||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||!deck.classList.contains('cs-open')||!tracks[current]?.src)return;
 const target=e.target;
 if(target?.isContentEditable||target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"],[role="slider"]'))return;
 if(target?.closest?.('button,a,[role="button"],[role="link"]')&&!deck.contains(target)&&!mini.contains(target))return;
 e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)toggle();
}
document.addEventListener('keydown',soundSpaceKey,true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&deck.classList.contains('cs-open')){e.stopImmediatePropagation();open(false);$('cs-expand').focus()}},true);document.addEventListener('pointerdown',e=>{if(deck.classList.contains('cs-open')&&!deck.contains(e.target)&&!mini.contains(e.target))open(false)},true);
const g=$('cs-eq').getContext('2d'),reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');let pulse=1,lowAverage=0;function frame(){const playing=wantsPlay&&!muted&&volume>0,animate=!document.body.classList.contains('no-motion')&&!reduceMotion.matches;if(playing&&analyser)analyser.getByteFrequencyData(freq);const low=playing&&analyser?(freq[2]+freq[3]+freq[4]+freq[5])/1020:0;lowAverage=lowAverage*.92+low*.08;const target=playing&&animate?1+Math.min(.14,low*.035+Math.max(0,low-lowAverage)*.48):1;pulse+=(target-pulse)*(target>pulse?.48:.18);g.clearRect(0,0,90,80);g.fillStyle=tracks[current].color;g.globalAlpha=playing?1:.45;for(let i=0;i<9;i++){const h=6+(playing?(animate&&analyser?freq[Math.floor(2+i*i*.65)]/255*67:[15,29,43,25,53,31,19,34,12][i]):0);g.fillRect(i*10+2,(80-h)/2,6,h)}document.querySelectorAll('.cs-char-sound[data-state="playing"]').forEach(b=>b.style.setProperty('--cs-pulse',pulse.toFixed(3)));syncLyrics();requestAnimationFrame(frame)}
function initMiniTransport(){
 const play=$('cs-mini-play');if(!play)return;
 const group=el('span','cs-mini-transport');play.before(group);
 const prev=el('button','cs-ctl cs-mini-skip'),next=el('button','cs-ctl cs-mini-skip');
 for(const [b,id,label,delta] of [[prev,'cs-mini-prev','前の曲',-1],[next,'cs-mini-next','次の曲',1]]){
  b.type='button';b.id=id;b.title=label;b.setAttribute('aria-label',label);b.innerHTML=svg(delta<0?'prev':'next');b.onclick=()=>stepTrack(delta)
 }
 group.append(prev,play,next)
}
// Original short synthesized achievement sound, mixed through the existing volume/mute bus.
// Never start or replace music, and never bypass browser autoplay restrictions.
function discoveryChime(event){
 if(muted||volume<=0||!ctx||!master)return;
 if(ctx.state!=='running'){if(event?.detail?.preview&&ctx.state==='suspended')ctx.resume().then(()=>{if(ctx?.state==='running')discoveryChime()}).catch(()=>{});return}
 try{
  const t=ctx.currentTime+.025;
  const note=(type,f0,f1,delay,duration,level)=>{
   const o=ctx.createOscillator(),g=ctx.createGain(),s=t+delay,e=s+duration;
   o.type=type;o.frequency.setValueAtTime(f0,s);o.frequency.exponentialRampToValueAtTime(f1,e);
   g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(level,s+.018);g.gain.exponentialRampToValueAtTime(.0001,e);
   o.connect(g);g.connect(master);o.onended=()=>{o.disconnect();g.disconnect()};o.start(s);o.stop(e+.01)
  };
  note('triangle',260,1450,.02,.27,.16);note('sine',105,47,.33,.48,.28);
  note('triangle',523.25,523.25,.33,.42,.13);note('triangle',783.99,783.99,.41,.45,.10);note('sine',1046.5,1046.5,.49,.48,.10)
 }catch(e){console.warn('Achievement audio unavailable',e)}
}
window.addEventListener('cast-discovery-complete',discoveryChime);
window.addEventListener('cast-completion-preview-audio',()=>{if(/admin\.html$/i.test(location.pathname)&&!muted&&volume>0)ensureAudio()});
function setup(){initProfileLinks();initMiniTransport();render();open(false);frame();for(const id of ['heroJapanese','mobileQuoteName','dossierName']){const n=$(id);if(n)new MutationObserver(()=>{if(!n.querySelector('.cs-char-sound'))renderButtons()}).observe(n,{childList:true})}window.addEventListener('cast-sound-refresh',hydrateTracks);window.CAST_DATA_READY?.then(()=>{hydrateTracks();render()});if(!/admin\.html$/i.test(location.pathname)){const firstGesture=e=>{if(gestureUsed||!tracks[0]?.src||e.target.closest?.('#cs-mini,#cs-deck,.cs-char-sound,#cbSoundEntry'))return;gestureUsed=true;if(current===0)start(true)};document.addEventListener('click',firstGesture,{capture:true});document.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')firstGesture(e)},{capture:true});}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});else setup();
})();
