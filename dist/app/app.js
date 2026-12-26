'use strict';
const install = document.getElementById('install');
const info = document.getElementById('install-info');
const status = document.getElementById('offline-status');
const deck = document.getElementById('save-deck');
const standalone = matchMedia('(display-mode: standalone)');
let promptEvent, worker;
function installed() {
  if (!standalone.matches && !navigator.standalone) return;
  install.hidden = true;
  info.hidden = true;
}
installed();
standalone.addEventListener?.('change',installed);
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault(); promptEvent=event;
});
window.addEventListener('appinstalled',()=>{
  promptEvent=null; install.hidden=true; info.hidden=true;
});
install.addEventListener('click',async()=>{
  if(promptEvent){
    const event=promptEvent;promptEvent=null;
    try { await event.prompt(); await event.userChoice; } catch {}
    return;
  }
  info.hidden=!info.hidden;
  install.setAttribute('aria-expanded',String(!info.hidden));
});
function ask(type,timeout=15000){
  return new Promise((resolve,reject)=>{
    if(!worker){reject(Error('Offline service unavailable'));return}
    const channel=new MessageChannel();
    const timer=setTimeout(()=>{channel.port1.close();reject(Error('Offline request timed out'))},timeout);
    channel.port1.onmessage=({data})=>{clearTimeout(timer);channel.port1.close();resolve(data)};
    worker.postMessage({type},[channel.port2]);
  });
}
async function refresh(){
  try{
    const state=await ask('STATUS');
    status.textContent=state.core?'Breathe, My Year and wheel controls ready offline.':'Offline access is not ready yet.';
    deck.hidden=!state.core;
    deck.disabled=state.deck;
    deck.innerHTML=state.deck?'All 22 tarot cards saved offline.':'Save all 22 tarot cards offline <small>15 MB</small>';
  }catch{status.textContent='Offline availability could not be confirmed.'}
}
deck.addEventListener('click',async()=>{
  deck.disabled=true;deck.textContent='Saving tarot artwork…';
  try{
    const result=await ask('SAVE_DECK',180000);
    if(!result.deck)throw Error('Download incomplete');
    await refresh();
  }catch{
    deck.textContent='Download incomplete — try again';
    deck.disabled=false;
  }
});
if('serviceWorker' in navigator){
  const root=new URL('../',location.href);
  navigator.serviceWorker.register(new URL('mecmua-sw.js',root),{scope:root.href}).then(async()=>{
    worker=(await navigator.serviceWorker.ready).active;
    await refresh();
  }).catch(()=>{status.textContent='Offline access unavailable. Open online to retry.'});
  navigator.serviceWorker.addEventListener('controllerchange',async()=>{
    worker=navigator.serviceWorker.controller;
    if(worker)await refresh();
  });
}else status.textContent='This browser does not support offline access.';
