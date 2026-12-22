'use strict';
(()=>{
const IMAGE_KEY='year-wheel-2027-image-v1',CROP_KEY='year-wheel-2027-image-crop-v1';
const original={src:'',w:502,h:502},initial={zoom:100,x:0,y:0},$=id=>document.getElementById(id),clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const dialog=$('artworkDialog'),preview=$('artworkPreview'),status=$('artworkStatus');
let image={...original},crop={...initial},reading=false,saved=true;
function validImage(v){return v&&typeof v.src==='string'&&/^data:image\/(webp|jpeg|png);base64,/.test(v.src)&&v.src.length<=650000&&Number.isFinite(v.w)&&v.w>0&&Number.isFinite(v.h)&&v.h>0;}
try{const custom=window.memberStore.initial.artwork?.image;if(validImage(custom))image=custom;const existing=window.memberStore.initial.artwork?.crop;if(existing){for(let k of ['zoom','x','y'])if(Number.isFinite(existing[k]))crop[k]=clamp(existing[k],k==='zoom'?100:-100,k==='zoom'?250:100)}}catch{}
function frame(){const size=502,zoom=crop.zoom/100,scale=Math.max(size/image.w,size/image.h)*zoom,w=image.w*scale,h=image.h*scale;
return{href:image.src,x:550-w/2+(w-size)/2*crop.x/100,y:550-h/2+(h-size)/2*crop.y/100,width:w,height:h}}
function persistCrop(){window.memberStore.save('artwork',{image,crop});return true}
function persistImage(){return persistCrop()}
function paint(){const f=frame(),wheel=$('wheelArtwork');if(wheel)for(let [k,v] of Object.entries(f))wheel.setAttribute(k,v);
preview.hidden=!image.src;if(image.src){if(preview.getAttribute('src')!==image.src)preview.src=image.src;}else preview.removeAttribute('src');
const shade=$('artworkShade');if(shade)shade.setAttribute('opacity',image.src?'1':'0');
const year=$('wheelYearText');if(year){year.setAttribute('y',image.src?'725':'550');year.setAttribute('font-size',image.src?'43':'65');year.setAttribute('fill',image.src?'#fff':'var(--wine)');}preview.style.width=(f.width/502*100)+'%';preview.style.height=(f.height/502*100)+'%';preview.style.left=((f.x-299)/502*100)+'%';preview.style.top=((f.y-299)/502*100)+'%';
$('artworkZoom').value=crop.zoom;$('artworkX').value=crop.x;$('artworkY').value=crop.y;$('artworkX').disabled=f.width<=502.01;$('artworkY').disabled=f.height<=502.01;$('zoomValue').textContent=crop.zoom+'%';
$('positionXValue').textContent=crop.x===0?'Centre':Math.abs(crop.x)+'% '+(crop.x<0?'left':'right');$('positionYValue').textContent=crop.y===0?'Centre':Math.abs(crop.y)+'% '+(crop.y<0?'up':'down');$('restoreArtwork').disabled=image.src===original.src;$('resetCrop').disabled=crop.zoom===100&&crop.x===0&&crop.y===0;}
function showStatus(message){status.textContent=message}
function changed(){paint();if(!persistCrop()){saved=false;showStatus('Could not save the crop. Try again.')}else if(saved)showStatus('Your image and crop save with your calendar.')}
function open(){paint();if(saved)showStatus('Your image and crop save with your calendar.');if(!dialog.open)dialog.showModal()}
$('artworkBtn').onclick=open;$('closeArtwork').onclick=$('doneArtwork').onclick=()=>dialog.close();$('uploadArtwork').onclick=()=>$('artworkFile').click();
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
for(const [id,k] of [['artworkZoom','zoom'],['artworkX','x'],['artworkY','y']])$(id).addEventListener('input',e=>{crop[k]=Number(e.target.value);changed()});
$('resetCrop').onclick=()=>{crop={...initial};changed()};
$('restoreArtwork').onclick=()=>{image={...original};crop={...initial};saved=persistImage();paint();showStatus(saved?'Image removed.':'Could not save the change.')};
async function readImage(file){if(file.size>40*1024*1024)throw Error('Please choose an image under 40 MB.');if(file.type==='image/svg+xml')throw Error('Choose a JPG, PNG, WebP or another photo format.');
const url=URL.createObjectURL(file),img=new Image();try{await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('This image format could not be opened. Try a JPG, PNG or WebP.'));img.src=url});
let factor=Math.min(1,1400/Math.max(img.naturalWidth,img.naturalHeight)),w=Math.max(1,Math.round(img.naturalWidth*factor)),h=Math.max(1,Math.round(img.naturalHeight*factor));
let canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)throw Error('Image processing is not available on this browser.');
let src;for(let attempt=0;attempt<8;attempt++){canvas.width=w;canvas.height=h;ctx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--surface').trim()||'#10192d';ctx.fillRect(0,0,w,h);ctx.drawImage(img,0,0,w,h);src=canvas.toDataURL('image/webp',.86-attempt*.09);if(!/^data:image\/webp;/.test(src))src=canvas.toDataURL('image/jpeg',.86-attempt*.09);if(src.length<620000)break;w=Math.max(1,Math.round(w*.83));h=Math.max(1,Math.round(h*.83));}
if(!validImage({src,w:canvas.width,h:canvas.height}))throw Error('Image is too large to store. Please choose a smaller image.');
return {src,w:canvas.width,h:canvas.height};
}finally{URL.revokeObjectURL(url)}}
$('artworkFile').onchange=async e=>{let file=e.target.files?.[0];e.target.value='';if(!file||reading)return;reading=true;$('uploadArtwork').disabled=true;showStatus('Preparing image…');try{image=await readImage(file);crop={...initial};saved=persistImage();paint();showStatus(saved?'Image updated. Saving…':'Could not save the image.')}catch(error){showStatus(error.message||'Could not open the chosen image.')}finally{reading=false;$('uploadArtwork').disabled=false}};
window.yearWheelArtwork={frame,open,hasImage:()=>Boolean(image.src)};
paint();
})();
