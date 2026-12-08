/* CAST // SIGNAL — SIGNAL VERIFIED / shared achievement presentation */
(()=>{
'use strict';
const clamp=(v,min,max,fallback)=>v==null||v===''||!Number.isFinite(Number(v))?fallback:Math.max(min,Math.min(max,Number(v)));
function settings(site){const raw=site?.completion||{};return {mode:raw.mode==='custom'?'custom':'default',image:typeof raw.image==='string'?raw.image:'',duration:clamp(raw.duration,1.5,5,2.8),size:clamp(raw.size,60,140,100),sound:raw.sound!==false}}
function artwork(total){
 const n=String(Math.max(0,Math.floor(Number(total)||0))).padStart(2,'0');
 return '<svg class="cv-verified" viewBox="0 0 960 436" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="All signals discovered. 全キャラクター発見完了"><g fill="none" stroke="#eaff55"><path d="M32 32H196M764 364H928" stroke-width="4"/><path d="M220 32H360M596 364H740" opacity=".65"/></g><path d="M32 48H888L928 88V348H72L32 308Z" fill="#eaff55"/><path d="M724 48H888L928 88V348H648Z" fill="#141d20"/><path d="M698 48H704L628 348H622Z" fill="#141d20" opacity=".8"/><defs><clipPath id="cv-dock-clip"><path d="M724 48H888L928 88V348H648Z"/></clipPath></defs><g clip-path="url(#cv-dock-clip)" stroke="#eaff55" stroke-width="1" opacity=".2">'+Array.from({length:16},(_,i)=>'<path d="M'+(725+i*13)+' 49l-76 298"/>').join('')+'</g><path d="M738 60H880L916 96V336H664Z" fill="#141d20"/><g stroke="#141d20" stroke-width="1.2" fill="none"><path d="M46 96V60H676M86 336H602"/><path d="M62 106H668M64 270H606" opacity=".55"/></g><g fill="#141d20" font-family="Consolas, monospace"><text x="62" y="92" font-size="16.4" letter-spacing="3">//// ACHIEVEMENT UNLOCKED</text><text x="676" y="92" text-anchor="end" font-size="14">SYS.01</text></g><g fill="#141d20" font-family="Arial,sans-serif" font-style="italic"><text x="62" y="166" font-size="48" font-weight="700" letter-spacing="7.2">ALL SIGNALS</text><text class="cv-impact" x="54" y="248" font-size="86" font-weight="900" letter-spacing="-5.4" textLength="550" lengthAdjust="spacingAndGlyphs">DISCOVERED.</text></g><text x="332" y="306" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="22" letter-spacing="4" fill="#141d20">全キャラクター発見完了</text><g class="cv-certified" stroke="#eaff55" fill="none"><circle cx="816" cy="102" r="16" stroke-width="1.8"/><path d="M808 102L814 108L824 96" stroke-width="2.8"/></g><g fill="#eaff55"><text x="816" y="144" text-anchor="middle" font-family="Consolas,monospace" font-size="14" letter-spacing="2.6">VERIFIED</text><text x="802" y="226" text-anchor="middle" font-family="Arial,sans-serif" font-size="92" font-style="italic" font-weight="900" letter-spacing="-6">100</text><text x="806" y="258" text-anchor="middle" font-family="Arial,sans-serif" font-size="28" font-weight="900">%</text>'+Array.from({length:9},(_,i)=>'<path class="cv-meter" style="--cv-i:'+i+'" d="M'+(710+i*21.2)+' 286h16l-6 18h-16z"/>').join('')+'<text x="806" y="326" text-anchor="middle" font-family="Consolas,monospace" font-size="12" letter-spacing="2">'+n+' / '+n+'</text></g><g fill="#c5d1c8" font-family="Consolas,monospace" font-size="15" letter-spacing="2.8"><text x="34" y="396">CAST // SIGNAL</text><text x="926" y="396" text-anchor="end">DISCOVERY SYSTEM / COMPLETE</text></g></svg>'
}
let generation=0,live=null,timer=0;
function stop(){generation++;clearTimeout(timer);live?.remove();live=null}
function safeImage(src){return /^(https:\/\/[^\s]+|assets\/[a-z0-9_./-]+\.(png|jpe?g|webp|gif)|data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/=]+)$/i.test(src)}
function load(src){return new Promise(resolve=>{
 if(!safeImage(src)){resolve(null);return}
 const img=new Image();let done=false;const finish=v=>{if(done)return;done=true;clearTimeout(timeout);img.onload=img.onerror=null;resolve(v)};
 const timeout=setTimeout(()=>finish(null),1500);
 img.alt='オリジナル達成バナー';img.className='cv-custom';img.onload=()=>finish(img.naturalWidth?img:null);img.onerror=()=>finish(null);img.src=src;
})}
async function play(site,total,{preview=false}={}){
 stop();const token=generation,s=settings(site);let img=null;
 if(s.mode==='custom'&&s.image)img=await load(s.image);
 if(token!==generation)return;
 const fx=document.createElement('div');fx.className='cv-effect';fx.setAttribute('role','status');fx.setAttribute('aria-label','全キャラクター発見完了');fx.style.setProperty('--cv-duration',s.duration+'s');fx.style.setProperty('--cv-width',Math.round(790*s.size/100)+'px');
 fx.innerHTML='<div class="cv-scan" aria-hidden="true"></div><div class="cv-banner"></div>';
 const banner=fx.querySelector('.cv-banner');if(img)banner.append(img);else banner.innerHTML=artwork(total);
 document.body.append(fx);live=fx;timer=setTimeout(()=>{if(live===fx){fx.remove();live=null}},Math.round(s.duration*1000)+80);
 if(s.sound)window.dispatchEvent(new CustomEvent('cast-discovery-complete',{detail:{total,preview}}));
}
window.CAST_COMPLETION={settings,artwork,play,stop};
})();
