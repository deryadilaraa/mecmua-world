'use strict';
// GitHub Pages has no server-side accounts. This calendar is device-local;
// never use the site's existing mock email session as a security boundary.
(async()=>{
 const $=id=>document.getElementById(id), namespace='mecmua-year-wheel-2027-device-v1', parts=['entries','palette','artwork'];
 const initial={};
 let available=true;
 try{
  for(const part of parts){const raw=localStorage.getItem(namespace+':'+part);if(raw)initial[part]=JSON.parse(raw);}
 }catch{available=false}
 const current={...initial};
 const failed=new Set();
 function status(){
  $('retrySave').hidden=!failed.size;
  $('saveState').textContent=failed.size?'Not saved — export backup':available?'Saved in this browser':'Browser storage unavailable';
  $('appearanceStatus').textContent=failed.has('palette')?'Colours were not saved.':'Colours save in this browser.';
  $('artworkStatus').textContent=failed.has('artwork')?'Image could not be saved.':'Image and crop save in this browser.';
 }
 async function save(part,value){
  if(!parts.includes(part))return false;
  current[part]=JSON.parse(JSON.stringify(value));
  try{localStorage.setItem(namespace+':'+part,JSON.stringify(current[part]));available=true;failed.delete(part);status();return true}
  catch{failed.add(part);status();return false}
 }
 $('retrySave').onclick=()=>Promise.all([...failed].map(part=>save(part,current[part])));
 window.addEventListener('beforeunload',e=>{if(failed.size){e.preventDefault();e.returnValue=''}});
 window.memberStore={initial,save};
 function script(src){return new Promise((resolve,reject)=>{let s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=reject;document.body.append(s)})}
 try{
  await script('theme.js');await script('artwork.js');await script('app.js');
  $('memberGate').hidden=true;document.body.classList.remove('member-loading');status();
  const footer=document.querySelector('.footer');const note=document.createElement('span');
  note.textContent='Device calendar · Not an authenticated member account. Export a backup to move your entries to another device.';
  footer.prepend(note);window.dispatchEvent(new Event('resize'));
 }catch{$('gateMessage').textContent='Could not open the calendar.';$('gateRetry').hidden=false;$('gateRetry').onclick=()=>location.reload()}
})();
