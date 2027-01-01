
(()=>{
'use strict';
const $=id=>document.getElementById(id),el=$('castBoot');
if(!el)return;
let status='loading',started=false,watchdog=0,soundTimer=0,soundAction=null,soundButton=null;
const bootStarted=performance.now(),MIN_BOOT_MS=1000,PORTRAIT_WAIT_MS=2500,SOUND_ENTRY_MS=3000;
const locked=[];
const prefersMotion=()=>{try{if(matchMedia('(max-width:800px)').matches){const v=localStorage.getItem('cast-signal-mobile-motion');if(v==='on'||v==='off')return v==='on'}}catch{}return !matchMedia('(prefers-reduced-motion: reduce)').matches};
el.classList.toggle('cb-reduce',!prefersMotion());
function phase(a,b,c,n){$('cbPhase').textContent=a;$('cbStatus').textContent=b;$('cbSub').textContent=c;$('cbFill').style.width=n+'%'}
function lock(){for(const node of document.body.children){if(node===el||['SCRIPT','STYLE','NOSCRIPT','LINK'].includes(node.tagName)||node.hasAttribute('inert'))continue;node.setAttribute('inert','');locked.push(node)}}
function unlock(){for(const node of locked)node.removeAttribute('inert');locked.length=0}
function fail(message){if(status!=='loading')return;status='failed';clearTimeout(watchdog);el.classList.add('cb-failed');phase('SIGNAL INTERRUPTED','OFFLINE','RETRY REQUIRED',28);$('cbErrorMessage').textContent=message||'キャラクターデータを読み込めませんでした。';$('cbError').hidden=false;$('cbRetry').focus({preventScroll:true})}
function data(){if(status==='loading')phase('LOADING CAST DATA','ONLINE','ACCESSING FILES',28)}
// SOUND ENTRY — decorative signal array only (the loader never creates this field).
function soundSignalMarkup(){
 const rails=Array.from({length:70},(_,i)=>'<b style="--i:'+i+'"></b>').join('');
 const array=right=>'<span class="array '+(right?'right':'left')+'">'+Array.from({length:25},(_,i)=>{
  const height=12+Math.abs(Math.sin((i+2)*.27)*Math.cos(i*.09))*77;
  return '<i class="bar" style="--i:'+(i+(right?3:0))+';--h:'+height.toFixed(1)+'%"></i>';
 }).join('')+'</span>';
 return '<span class="cb-signal-field" aria-hidden="true"><span class="toprail">'+rails+'</span><span class="bottomrail">'+rails+'</span>'+array(false)+array(true)+'<span class="track"></span><span class="track right"></span><span class="track secondary"></span><span class="track secondary right"></span></span>';
}
function ready({image=null,src='',motion=true,prepare=null,prime=()=>{},enter=()=>{}}={}){
 if(status!=='loading'||started)return;started=true;
 let artReady=false,extrasReady=!prepare,holding=false;
 function finish(){
  artReady=true;
  if(!extrasReady&&status==='loading')phase('LOADING CAST ICONS','RECEIVING','CAST PORTRAITS',82);
  maybeExit();
 }
 function maybeExit(){
  if(status!=='loading'||!artReady||!extrasReady||holding)return;
  holding=true;clearTimeout(watchdog);
  el.classList.toggle('cb-reduce',!motion);el.classList.add('cb-ready');phase('CHARACTER READY','ONLINE','SIGNAL FOUND',100);
  const remaining=Math.max(0,MIN_BOOT_MS-(performance.now()-bootStarted));
  if(remaining>0)setTimeout(afterLoad,remaining);else afterLoad();
 }
 if(prepare){
  let limit;
  // Never turn a failed/slow thumbnail into a blocking site error.
  const bounded=new Promise(resolve=>{limit=setTimeout(resolve,PORTRAIT_WAIT_MS)});
  Promise.race([Promise.resolve().then(prepare),bounded]).catch(()=>{}).then(()=>{
   clearTimeout(limit);extrasReady=true;maybeExit();
  });
 }
 function afterLoad(){
  if(status!=='loading')return;
  // The pre-existing load screen remains untouched; only announce sound once loading is complete.
  // A gesture during loading may already have started music. Never prompt or play it twice.
  if(!window.CAST_SOUND_BOOT?.canPrompt){beginExit();return}
  try{
   const lang=window.CAST_LANGUAGE?.language||document.documentElement.lang;
   const mobile=matchMedia('(max-width:800px)').matches||matchMedia('(pointer:coarse)').matches;
   const copy=lang==='ko'?(mobile?'탭하면 음악이 재생됩니다':'클릭하면 음악이 재생됩니다'):lang==='en'?(mobile?'Tap to start the music.':'Click to start the music.'):mobile?'タップすると音楽が流れます':'クリックすると音楽が流れます';
   soundButton=document.createElement('button');soundButton.type='button';soundButton.id='cbSoundEntry';soundButton.className='cb-sound-entry';
   soundButton.setAttribute('aria-label',copy);
   soundButton.innerHTML='<span class="cb-sound-grid" aria-hidden="true"></span><span class="cb-sound-sweep" aria-hidden="true"></span><span class="cb-sound-type"><span class="cb-sound-pre">AUDIO SYSTEM / STANDBY</span><span class="cb-sound-line cb-sound-first"><em>'+(mobile?'TAP TO':'CLICK TO')+'</em></span><span class="cb-sound-line cb-sound-second"><em>PLAY MUSIC.</em></span><span class="cb-sound-copy"></span><span class="cb-sound-detail" aria-hidden="true"><span class="cb-sound-wave"><b></b><b></b><b></b><b></b><b></b><b></b></span><span>SOUND ARCHIVE</span></span></span>';
   soundButton.querySelector('.cb-sound-copy').textContent=copy;
   soundButton.insertAdjacentHTML('afterbegin',soundSignalMarkup());
   soundAction=play=>{if(status!=='sound-entry')return;try{if(play)window.CAST_SOUND_BOOT?.play()}catch(e){console.warn('CAST sound entry:',e)}finally{beginExit()}};
   soundButton.addEventListener('click',()=>soundAction?.(true));
   el.append(soundButton);status='sound-entry';
   el.classList.add('cb-sound-active');
   soundTimer=setTimeout(()=>soundAction?.(false),SOUND_ENTRY_MS);
   soundButton.focus({preventScroll:true});
  }catch(e){console.warn('CAST sound entry:',e);beginExit()}
 }
 function beginExit(){
  if(status!=='loading'&&status!=='sound-entry')return;status='exiting';
  clearTimeout(soundTimer);soundAction=null;
  soundButton?.querySelector('.cb-signal-field')?.classList.add('resolved');
  try{if(motion)prime()}catch(e){console.warn('CAST boot prime:',e);document.body.classList.remove('cs-boot-primed')}
  let done=false;
  const reveal=()=>{if(done)return;done=true;status='finished';el.hidden=true;unlock();try{enter()}catch(e){document.body.classList.remove('cs-boot-primed','cs-boot-enter');console.warn('CAST boot entrance:',e)}};
  el.classList.add('cb-exit');
  if(!motion){reveal();return}
  el.addEventListener('transitionend',e=>{if(e.target===el&&e.propertyName==='opacity')reveal()});
  setTimeout(reveal,220);
 }
 if(!image||!src){finish();return}
 phase('LOADING CHARACTER','RECEIVING','VISUAL DATA',62);
 let resolved=false;
 function accept(){if(resolved||status!=='loading')return;if(image.getAttribute('src')!==src)return;resolved=true;cleanup();if(image.naturalWidth)finish();else fail('立ち絵を読み込めませんでした。')}
 function reject(){if(resolved)return;resolved=true;cleanup();fail('立ち絵を読み込めませんでした。')}
 function loaded(){if(typeof image.decode==='function'){image.decode().then(accept,()=>{if(image.complete)accept()})}else accept()}
 function cleanup(){image.removeEventListener('load',loaded);image.removeEventListener('error',reject)}
 image.addEventListener('load',loaded);image.addEventListener('error',reject);
 if(image.complete){if(image.naturalWidth)loaded();else reject()}
 else if(typeof image.decode==='function')image.decode().then(accept,()=>{if(image.complete)accept()});
}
$('cbRetry').addEventListener('click',()=>location.reload());
document.addEventListener('keydown',e=>{
 if(status==='finished')return;
 if(status==='failed'&&['Tab','Enter',' '].includes(e.key))return;
 if(status==='sound-entry'){
  e.stopImmediatePropagation();e.preventDefault();
  if(e.key==='Enter'||e.key===' '){if(!e.repeat)soundAction?.(true)}
  else if(e.key==='Escape')soundAction?.(false);
  else if(e.key==='Tab')soundButton?.focus({preventScroll:true});
  return
 }
 e.stopImmediatePropagation();if(e.key!=='Tab')e.preventDefault()
},true);
lock();
watchdog=setTimeout(()=>fail('通信に時間がかかっています。もう一度お試しください。'),20000);
window.CAST_BOOT={get pending(){return status==='loading'},data,fail,ready};
})();
