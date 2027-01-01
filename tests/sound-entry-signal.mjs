import assert from 'node:assert/strict';
import {readFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright';

const css=readFileSync('cast-boot.css','utf8'), js=readFileSync('cast-boot.js','utf8');
const index=readFileSync('index.html','utf8');
const before=execFileSync('git',['show','origin/main:cast-boot.css'],{encoding:'utf8'});
const markup=index.slice(index.indexOf('<div id="castBoot"'),index.indexOf('<noscript>'));
assert.ok(markup.includes('cbFill') && markup.includes('cbRetry'));
assert.ok(css.startsWith(before.trimEnd()),'pre-existing boot CSS changed');
assert.ok(index.includes('cast-boot.css?v=1.2.0') && index.includes('cast-boot.js?v=1.2.0'));
mkdirSync('sound-entry-preview',{recursive:true});
const browser=await chromium.launch();
async function fixture(width,height,{prompt=true,reduced=false,lang='ja',mobile=false}={}){
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:reduced?'reduce':'no-preference',hasTouch:mobile,isMobile:mobile});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setContent('<!doctype html><html lang="'+lang+'"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style></head><body>'+markup+'<main id="destination">SELECT</main></body></html>');
 await page.addStyleTag({content:css});
 await page.evaluate(p=>{window.playCalls=0;window.enterCalls=0;window.CAST_SOUND_BOOT={canPrompt:p,play(){window.playCalls++}}},prompt);
 await page.addScriptTag({content:js});
 assert.equal(await page.locator('.cb-signal-field').count(),0,'loader must not have new background');
 await page.evaluate(motion=>window.CAST_BOOT.ready({motion,enter:()=>window.enterCalls++}),!reduced);
 return {page,errors};
}
try{
 for(const [w,h,size,mobile] of [[1920,1080,136,false],[1920,911,136,false],[2560,1440,154,false],[2560,1271,154,false],[390,844,47.58,true],[800,900,72,false],[801,900,72.09,false]]){
  const {page,errors}=await fixture(w,h,{mobile});
  const btn=page.locator('#cbSoundEntry');await btn.waitFor({state:'visible'});
  const result=await page.evaluate(()=>{
   const line=document.querySelector('.cb-sound-second em'), copy=document.querySelector('.cb-sound-copy'),field=document.querySelector('.cb-signal-field'),r=line.getBoundingClientRect();
   return {font:parseFloat(getComputedStyle(line).fontSize),copy:copy.textContent,opacity:getComputedStyle(field).opacity,aria:field.getAttribute('aria-hidden'),pointer:getComputedStyle(field).pointerEvents,barCount:field.querySelectorAll('.bar').length,railCount:field.querySelectorAll('b').length,rect:{left:r.left,right:r.right},visible:innerWidth};
  });
  assert.ok(Math.abs(result.font-size)<.25,JSON.stringify({w,h,result,size}));
  assert.equal(result.opacity,'1');assert.equal(result.aria,'true');assert.equal(result.pointer,'none');
  assert.equal(result.barCount,50);assert.equal(result.railCount,140);
  assert.ok(result.rect.left>=0 && result.rect.right<=result.visible, 'title out of viewport');
  assert.match(result.copy,w<=800?/タップ/:/クリック/);
  await page.waitForTimeout(650);
  await page.screenshot({path:'sound-entry-preview/'+w+'x'+h+'.png'});
  await btn.click({position:{x:20,y:100}});
  await page.locator('#castBoot').waitFor({state:'hidden'});
  assert.deepEqual(await page.evaluate(()=>[window.playCalls,window.enterCalls,document.getElementById('destination').hasAttribute('inert')]),[1,1,false]);
  assert.deepEqual(errors,[]);await page.close();
 }
 for(const [lang,expected] of [['en','Click to start the music.'],['ko','클릭하면 음악이 재생됩니다']]){
  const {page}=await fixture(1920,1080,{lang});
  await page.locator('#cbSoundEntry').waitFor();
  assert.equal(await page.locator('.cb-sound-copy').innerText(),expected);
  await page.keyboard.press('Escape');await page.locator('#castBoot').waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>window.playCalls),0);await page.close();
 }
 const reduced=await fixture(390,844,{reduced:true,mobile:true});
 await reduced.page.locator('#cbSoundEntry').waitFor();
 assert.equal(await reduced.page.locator('.cb-signal-field .bar').first().evaluate(e=>getComputedStyle(e).animationName),'none');
 await reduced.page.screenshot({path:'sound-entry-preview/mobile-reduced.png'});
 await reduced.page.locator('#castBoot').waitFor({state:'hidden',timeout:5000});
 assert.equal(await reduced.page.evaluate(()=>window.playCalls),0);await reduced.page.close();
 const noPrompt=await fixture(1920,1080,{prompt:false});
 await noPrompt.page.locator('#castBoot').waitFor({state:'hidden'});
 assert.equal(await noPrompt.page.locator('.cb-signal-field').count(),0);await noPrompt.page.close();
 console.log('PASS: signal-only entry, FHD / 2K / mobile sizes, reduced motion, click, Escape, 3s skip and no-prompt');
}finally{await browser.close()}
