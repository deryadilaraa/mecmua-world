'use strict';
(()=>{
const KEY='year-wheel-2027-appearance-v1';
const presets=[
{name:'Midnight & gold',paper:'#10192d',surface:'#18233a',accent:'#c6a36a',ink:'#ede6d8'},
{name:'Burgundy & ivory',paper:'#f8f5ee',surface:'#fffdf8',accent:'#712d43',ink:'#502131'},
{name:'Forest & sage',paper:'#20362e',surface:'#2b453b',accent:'#b5c198',ink:'#f4f0e6'},
{name:'Aubergine & blush',paper:'#42243c',surface:'#54324c',accent:'#d1a5bd',ink:'#f6e9e7'},
{name:'Terracotta & sand',paper:'#f5e9df',surface:'#fff6ee',accent:'#a64b38',ink:'#532d26'},
{name:'Monochrome',paper:'#f2f2f2',surface:'#ffffff',accent:'#343434',ink:'#202020'}
];
const DEFAULT=presets[0], fields=[['paper','Background'],['surface','Calendar & panels'],['accent','Accent & rings'],['ink','Text']];
const $=id=>document.getElementById(id),dialog=$('appearanceDialog'),root=document.documentElement;
const normalize=s=>typeof s==='string'&&/^#?[a-f\d]{6}$/i.test(s.trim())?'#'+s.trim().replace(/^#/,'').toLowerCase():null;
function valid(p){return p&&fields.every(([k])=>normalize(p[k]))}
function rgb(hex){return hex.slice(1).match(/../g).map(x=>parseInt(x,16))}
function mix(a,b,p){let aa=rgb(a),bb=rgb(b);return '#'+aa.map((v,i)=>Math.round(v+(bb[i]-v)*p).toString(16).padStart(2,'0')).join('')}
function lum(c){return rgb(c).map(v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)}).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0)}
function contrast(a,b){let la=lum(a),lb=lum(b);return (Math.max(la,lb)+.05)/(Math.min(la,lb)+.05)}
function readable(col,bg,goal=4.5){if(contrast(col,bg)>=goal)return col;let other=contrast('#ffffff',bg)>contrast('#101010',bg)?'#ffffff':'#101010';for(let i=1;i<=20;i++){let next=mix(col,other,i/20);if(contrast(next,bg)>=goal)return next}return other;}
let palette={...DEFAULT};
try{const saved=window.memberStore.initial.palette;if(valid(saved))palette=Object.fromEntries(fields.map(([k])=>[k,normalize(saved[k])]))}catch{}
function apply(persist=false){
 const {paper,surface,accent,ink}=palette, dark=lum(surface)<.18,onAccent=contrast(accent,'#101010')>=contrast(accent,'#ffffff')?'#101010':'#ffffff';
 const props={'paper':paper,'surface':surface,'ink':ink,'dialog-ink':readable(ink,surface),'wine':accent,'rose':mix(accent,ink,.25),'gold':accent,'heading':readable(accent,surface),'on-accent':onAccent,'accent-hover':mix(accent,onAccent,.08),'line':mix(surface,ink,.27),'muted':readable(mix(ink,surface,.26),surface,4.5),'hover':mix(surface,ink,.11),'selected':mix(surface,accent,.30),'input-bg':mix(surface,paper,.5),'alt-surface':mix(surface,ink,.045),'wheel-line':mix(surface,accent,.76),'tick-line':mix(surface,ink,.23),'month-label':mix(surface,accent,.075),'month-alt':mix(surface,ink,.025),'month-active':mix(surface,accent,.26),'arc-active':mix(surface,accent,.18),'day-active':mix(surface,accent,.42),'vision-bg':paper,'vision-border':mix(paper,accent,.52),'tick-text':readable(mix(ink,accent,.25),surface,4.5),'note':readable(mix(accent,ink,.23),surface,3),'intent':readable(dark?'#8cbbab':'#567963',surface,3),'event':readable(dark?'#d99d7d':'#a56e42',surface,3),'scheme':dark?'dark':'light'};
 for(const [k,v] of Object.entries(props))root.style.setProperty('--'+k,v);
 document.querySelector('meta[name=theme-color]').content=paper;
 $('contrastWarning').hidden=contrast(ink,surface)>=4.5&&contrast(ink,paper)>=4.5&&contrast(accent,surface)>=2;
 if(persist){window.memberStore.save('palette',palette);$('appearanceStatus').textContent='Saving colours…'}
 updateControls();
}
function updateControls(skip){for(const [name] of fields){const input=$('pick-'+name),hex=$('hex-'+name);if(input)input.value=palette[name];if(hex&&hex!==skip){hex.value=palette[name].toUpperCase();hex.removeAttribute('aria-invalid')}}for(const b of document.querySelectorAll('[data-preset]')){let p=presets[Number(b.dataset.preset)];b.setAttribute('aria-pressed',String(fields.every(([k])=>p[k]===palette[k])))}}
for(const [i,p] of presets.entries()){let b=document.createElement('button');b.className='preset';b.dataset.preset=i;b.type='button';let swatch=document.createElement('span');swatch.className='preset-swatches';for(let c of [p.paper,p.surface,p.accent,p.ink]){let el=document.createElement('i');el.style.background=c;swatch.append(el)}let n=document.createElement('span');n.textContent=p.name;b.append(swatch,n);b.onclick=()=>{palette={...p};apply(true)};$('presets').append(b)}
for(const [k,label] of fields){let row=document.createElement('div');row.className='colour-row';let l=document.createElement('label');l.htmlFor='pick-'+k;l.textContent=label;let pick=document.createElement('input');pick.type='color';pick.id='pick-'+k;pick.title=label;let hex=document.createElement('input');hex.type='text';hex.id='hex-'+k;hex.className='colour-hex';hex.maxLength=7;hex.setAttribute('aria-label',label+' hex colour');hex.spellcheck=false;hex.autocomplete='off';pick.addEventListener('input',()=>{palette[k]=pick.value;apply(true)});hex.addEventListener('input',()=>{let value=normalize(hex.value);if(value){let pos=hex.selectionStart;palette[k]=value;apply(true);hex.setSelectionRange(Math.min(pos,hex.value.length),Math.min(pos,hex.value.length))}else hex.setAttribute('aria-invalid','true')});hex.addEventListener('blur',()=>{hex.value=palette[k].toUpperCase();hex.removeAttribute('aria-invalid')});row.append(l,pick,hex);$('colourFields').append(row);}
$('appearanceBtn').onclick=()=>{updateControls();dialog.showModal()};$('closeAppearance').onclick=$('doneAppearance').onclick=()=>dialog.close();$('resetAppearance').onclick=()=>{palette={...DEFAULT};apply(true)};
dialog.addEventListener('click',e=>{if(e.target===dialog){let r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
apply();
})();
