/* Remove generation metadata without changing layout or playback. */
(()=>{'use strict';
const MAX=5*1024*1024, MAX_PIXELS=12000000;
const str=(a,i,n)=>String.fromCharCode(...a.subarray(i,i+n));
const magic=s=>s.startsWith('stealth_pngcomp')||s.startsWith('stealth_pnginfo')||s.startsWith('stealth_rgbcomp')||s.startsWith('stealth_rgbinfo');
function normalizePixels(image,{rgb=false}={}){
 const d=image.data;for(let i=0;i<d.length;i+=4){const a=d[i+3];d[i+3]=a>=254?255:a&254;if(rgb){d[i]&=254;d[i+1]&=254;d[i+2]&=254}}
 return image
}
function normalizeCanvas(canvas){const ctx=canvas.getContext('2d'),p=ctx.getImageData(0,0,canvas.width,canvas.height);ctx.putImageData(normalizePixels(p),0,0);return canvas}
function signature(p,channel,column){const d=p.data,w=p.width,h=p.height;let s='',b=0;const len=Math.min(w*h,120);for(let i=0;i<len;i++){const x=column?Math.floor(i/h):i%w,y=column?i%h:Math.floor(i/w);b=(b<<1)|(d[4*(y*w+x)+channel]&1);if(i%8===7){s+=String.fromCharCode(b);b=0}}return magic(s)}
function getMarkers(p){let alpha=false,rgb=false;for(const col of [true,false]){alpha||=signature(p,3,col);for(let c=0;c<3;c++)rgb||=signature(p,c,col)}return {alpha,rgb}}
function pngScan(a){let i=8,animated=false;while(i+12<=a.length){const n=new DataView(a.buffer,a.byteOffset+i,4).getUint32(0);if(n>a.length-i-12)throw Error('PNGの形式が正しくありません');const k=str(a,i+4,4);if(k==='acTL')animated=true;i+=12+n;if(k==='IEND')return {animated}}throw Error('PNGの終端がありません')}
function webpScan(a){if(str(a,0,4)!=='RIFF'||str(a,8,4)!=='WEBP')throw Error('WebPの形式が正しくありません');let metadata=false,animated=false;const v=new DataView(a.buffer,a.byteOffset,a.byteLength);if(v.getUint32(4,true)+8!==a.length)metadata=true;for(let i=12;i+8<=a.length;){const k=str(a,i,4),n=v.getUint32(i+4,true);if(n>a.length-i-8)throw Error('WebPの形式が正しくありません');if(k==='ANIM'||k==='ANMF')animated=true;if(!['VP8 ','VP8L','VP8X','ALPH','ICCP','ANIM','ANMF'].includes(k))metadata=true;if(k==='VP8X'&&(a[i+8]&12))metadata=true;i+=8+n+(n&1)}return {metadata,animated}}
// Keep the GIF animation frames, palettes, disposal/transparency and loop control.
// Drop comments, arbitrary application extensions, and trailing payloads.
function cleanGIF(a){if(!['GIF87a','GIF89a'].includes(str(a,0,6))||a.length<14)throw Error('GIFの形式が正しくありません');let i=13+(a[10]&128?3*(1<<((a[10]&7)+1)):0);if(i>a.length)throw Error('GIFの形式が正しくありません');const parts=[a.slice(0,i)];const block=()=>{while(i<a.length){let n=a[i++];if(!n)return;if(i+n>a.length)throw Error('GIFブロック破損');i+=n}throw Error('GIF終端がありません')};while(i<a.length){const start=i,k=a[i++];if(k===0x3b){parts.push(a.slice(start,i));return new Blob(parts,{type:'image/gif'})}if(k===0x2c){if(i+9>a.length)throw Error('GIF画像破損');let packed=a[i+8];i+=9+(packed&128?3*(1<<((packed&7)+1)):0);if(i>=a.length)throw Error('GIF画像破損');i++;block();parts.push(a.slice(start,i));continue}if(k!==0x21||i>=a.length)throw Error('未対応GIF形式');const label=a[i++];if(label===0xf9){block();parts.push(a.slice(start,i));continue}const loop=label===0xff&&a[i]===11&&['NETSCAPE2.0','ANIMEXTS1.0'].includes(str(a,i+1,11));block();if(loop)parts.push(a.slice(start,i))}throw Error('GIF終端がありません')}
async function decode(blob){const url=URL.createObjectURL(blob);try{const img=new Image();img.src=url;await img.decode();if(!img.naturalWidth||img.naturalWidth*img.naturalHeight>MAX_PIXELS)throw Error('画像の解像度が大きすぎます');const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);return {c,ctx,p:ctx.getImageData(0,0,c.width,c.height)}}finally{URL.revokeObjectURL(url)}}
function encode(c,type,quality){return new Promise((resolve,reject)=>c.toBlob(b=>b&&b.size?resolve(b):reject(Error('画像の再保存に失敗')),type,quality))}
async function sanitizeBlob(blob){if(!blob||!blob.size)throw Error('画像ファイルがありません');const a=new Uint8Array(await blob.arrayBuffer());if(blob.type==='image/gif')return cleanGIF(a);if(!['image/png','image/jpeg','image/webp'].includes(blob.type))throw Error('未対応の画像形式です');let mustClean=blob.type!=='image/webp';if(blob.type==='image/png'&&pngScan(a).animated)throw Error('アニメーションPNGはメタデータ検証できません。GIFをご使用ください');if(blob.type==='image/webp'){const flag=webpScan(a);if(flag.animated)throw Error('アニメーションWebPはメタデータ検証できません。GIFをご使用ください');mustClean=flag.metadata}
const {c,ctx,p}=await decode(blob),markers=getMarkers(p);if(!mustClean&&!markers.alpha&&!markers.rgb)return blob;
ctx.putImageData(normalizePixels(p,{rgb:markers.rgb}),0,0);
let result=await encode(c,'image/png');if(result.size>MAX)result=await encode(c,'image/webp',.95);if(result.size>MAX)throw Error('メタデータ除去後の画像が5MBを超えています');
const check=await decode(result),after=getMarkers(check.p);if(after.alpha||after.rgb)throw Error('隠しメタデータの除去を確認できません');if(result.type==='image/webp'&&webpScan(new Uint8Array(await result.arrayBuffer())).metadata)throw Error('画像メタデータの除去を確認できません');return result}
window.CAST_MEDIA_PRIVACY=Object.freeze({normalizeCanvas,sanitizeBlob});
})();
