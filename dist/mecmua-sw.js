'use strict';
// Public, device-local experiences only. No account routes, APIs, or private entries.
const SCOPE=new URL(self.registration.scope);
const PREFIX='mecmua-app-'+SCOPE.pathname+'-';
const CORE=PREFIX+'core-v3';
const DECK=PREFIX+'tarot-v1';
const DOCUMENTS=new Map([
  ['', ''],['index.html',''],
  ['app','app/'],['app/','app/'],['app/index.html','app/'],
  ['breathe','breathe/'],['breathe/','breathe/'],['breathe/index.html','breathe/'],
  ['year-wheel','year-wheel/'],['year-wheel/','year-wheel/'],['year-wheel/index.html','year-wheel/'],
  ['year-wheel/mind-map','year-wheel/mind-map/'],['year-wheel/mind-map/','year-wheel/mind-map/'],['year-wheel/mind-map/index.html','year-wheel/mind-map/']
]);
const CORE_PATHS=[
  '', 'app/', 'app/app.css','app/app.js','app.webmanifest',
  'app/icons/icon-192.png','app/icons/icon-512.png','app/icons/maskable-512.png','app/icons/apple-touch-icon.png',
  'favicon.ico','assets/brand/mecmua-wordmark.png','tokens/fonts.css','tokens/typography.css',
  'assets/fonts/Marzo-Regular.otf','assets/fonts/Marzo-Regular.ttf',
  'breathe/','breathe/clock-still.css','breathe/clock-still.js','breathe/rain-ambient.js',
  'breathe/media/ocean-rain-still.webp','breathe/media/soft-ney-chimes.mp3','breathe/media/whisper-rain.mp3',
  'year-wheel/','year-wheel/mind-map/','year-wheel/member-sync.js','year-wheel/theme.js','year-wheel/artwork.js','year-wheel/app.js',
  'previews/wheel/wheel.png','previews/wheel/leather-clicker.png','previews/wheel/wheel-click.mp3'
];
const CORE_SET=new Set(CORE_PATHS);
const DECK_PATHS=Array.from({length:22},(_,i)=>String(i).padStart(2,'0')).flatMap(n=>['front','scroll'].map(face=>'previews/wheel/tarot-revised/'+n+'-'+face+'.webp'));
const DECK_SET=new Set(DECK_PATHS);
const url=path=>new URL(path,SCOPE).href;
async function ensure(cache,path,reload=false){
  const key=url(path);
  if(!reload && await cache.match(key))return;
  const response=await fetch(key,{cache:'reload',credentials:'same-origin'});
  if(!response.ok||response.status!==200)throw Error('Could not cache '+path);
  await cache.put(key,response);
}
async function batch(cache,paths,reload=false){
  // Bounded parallelism avoids a burst of concurrent downloads on mobile.
  const wait=[...paths];
  const results=await Promise.allSettled(Array.from({length:4},async()=>{
    while(wait.length)await ensure(cache,wait.shift(),reload);
  }));
  if(results.some(r=>r.status==='rejected'))throw Error('Offline download incomplete');
}
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{await batch(await caches.open(CORE),CORE_PATHS,true);await self.skipWaiting()})());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const name of await caches.keys())if(name.startsWith(PREFIX)&&name!==CORE&&name!==DECK)await caches.delete(name);
    await self.clients.claim();
  })());
});
async function hasAll(name,paths){
  const cache=await caches.open(name);
  return (await Promise.all(paths.map(path=>cache.match(url(path))))).every(Boolean);
}
async function state(){return {core:await hasAll(CORE,CORE_PATHS),deck:await hasAll(DECK,DECK_PATHS)}}
let deckDownload;
self.addEventListener('message',event=>{
  if(!event.ports[0]||!['STATUS','SAVE_DECK'].includes(event.data?.type))return;
  event.waitUntil((async()=>{
    if(event.data.type==='SAVE_DECK'){
      if(!deckDownload)deckDownload=(async()=>batch(await caches.open(DECK),DECK_PATHS))().finally(()=>{deckDownload=null});
      try{await deckDownload}catch{}
    }
    event.ports[0].postMessage(await state());
  })());
});
async function rangeResponse(response,range){
  const match=/^bytes=(\d*)-(\d*)$/.exec(range);
  if(!match||(!match[1]&&!match[2]))return null;
  const body=await response.arrayBuffer(), size=body.byteLength;
  let start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]));
  let end=match[1]&&match[2]?Math.min(Number(match[2]),size-1):size-1;
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=size||end<start)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
  return new Response(body.slice(start,end+1),{status:206,statusText:'Partial Content',headers:{
    'Content-Type':response.headers.get('Content-Type')||'application/octet-stream',
    'Content-Range':'bytes '+start+'-'+end+'/'+size,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'
  }});
}
async function documentResponse(request,path){
  const cache=await caches.open(CORE),key=url(path);
  // Keep the live site fresh; a failed connection falls back to the downloaded page.
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),4000);
  try{
    const response=await fetch(request,{signal:abort.signal});
    if(response.ok&&response.status===200){try{await cache.put(key,response.clone())}catch{}return response}
    return await cache.match(key)||response;
  }catch{return await cache.match(key)||await cache.match(url('app/'))||Response.error()}
  finally{clearTimeout(timer)}
}
async function assetResponse(request,path,name){
  const cache=await caches.open(name),key=url(path),hit=await cache.match(key);
  const range=request.headers.get('Range');
  if(hit && range){
    const partial=await rangeResponse(hit,range);
    if(partial)return partial;
  }
  if(hit && name===DECK && !range)return hit;
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),4000);
  try{
    const response=await fetch(request,{signal:abort.signal});
    if(!range&&response.ok&&response.status===200){try{await cache.put(key,response.clone())}catch{}}
    return response.ok?response:hit||response;
  }catch{return hit||Response.error()}
  finally{clearTimeout(timer)}
}
self.addEventListener('fetch',event=>{
  const request=event.request,u=new URL(request.url);
  if(request.method!=='GET'||u.origin!==SCOPE.origin||!u.pathname.startsWith(SCOPE.pathname))return;
  const path=u.pathname.slice(SCOPE.pathname.length);
  if(request.mode==='navigate'&&DOCUMENTS.has(path)){
    event.respondWith(documentResponse(request,DOCUMENTS.get(path)));return;
  }
  if(CORE_SET.has(path)&&!DOCUMENTS.has(path)){
    event.respondWith(assetResponse(request,path,CORE));return;
  }
  if(DECK_SET.has(path))event.respondWith(assetResponse(request,path,DECK));
});

