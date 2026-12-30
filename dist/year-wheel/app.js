'use strict';
const YEAR=2027,MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'],WEEKDAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const $=id=>document.getElementById(id), key='year-wheel-2027-v1';
const days=Array.from({length:365},(_,i)=>{let d=new Date(Date.UTC(YEAR,0,i+1));return {index:i,iso:d.toISOString().slice(0,10),month:d.getUTCMonth(),day:d.getUTCDate(),weekday:d.getUTCDay()}});
const monthDays=MONTHS.map((_,i)=>days.filter(d=>d.month===i));
const phaseRows=[
['2026-12-31',3],['2027-01-08',0],['2027-01-16',1],['2027-01-22',2],['2027-01-29',3],['2027-02-07',0],['2027-02-14',1],['2027-02-21',2],['2027-02-28',3],['2027-03-08',0],['2027-03-16',1],['2027-03-22',2],['2027-03-30',3],['2027-04-07',0],['2027-04-14',1],['2027-04-21',2],['2027-04-29',3],['2027-05-06',0],['2027-05-13',1],['2027-05-20',2],['2027-05-28',3],['2027-06-05',0],['2027-06-11',1],['2027-06-19',2],['2027-06-27',3],['2027-07-04',0],['2027-07-11',1],['2027-07-19',2],['2027-07-27',3],['2027-08-02',0],['2027-08-09',1],['2027-08-17',2],['2027-08-25',3],['2027-09-01',0],['2027-09-08',1],['2027-09-16',2],['2027-09-23',3],['2027-09-30',0],['2027-10-07',1],['2027-10-16',2],['2027-10-23',3],['2027-10-30',0],['2027-11-06',1],['2027-11-14',2],['2027-11-21',3],['2027-11-28',0],['2027-12-06',1],['2027-12-14',2],['2027-12-20',3],['2027-12-28',0],['2028-01-05',1]];
const phases=['New moon','First quarter','Full moon','Last quarter'], symbols=['●','◐','○','◑'],phaseMap=Object.fromEntries(phaseRows), times=phaseRows.map(([d,p])=>[Date.parse(d),p]);
function lunar(iso){let t=Date.parse(iso),i=times.findIndex(x=>x[0]>t)-1;i=Math.max(0,i);let [start,p]=times[i],end=times[i+1]?.[0]||start+7*86400000;return (p+Math.min(1,Math.max(0,(t-start)/(end-start))))/4;}
function moonLabel(iso){if(phaseMap[iso]!==undefined)return phases[phaseMap[iso]];let p=lunar(iso)*4;return p<1?'Waxing crescent':p<2?'Waxing gibbous':p<3?'Waning gibbous':'Waning crescent'}
const blank=()=>({days:{},months:{},year:{}});
function validate(data){if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Invalid backup');const result=blank();for(let section of ['days','months','year']){let src=data[section];if(!src||typeof src!=='object'||Array.isArray(src))throw Error('Invalid backup');if(section==='year'){for(let k of ['vision','intentions','notes'])if(typeof src[k]==='string')result.year[k]=src[k];continue}for(let [k,v] of Object.entries(src)){if(section==='days'&&!days.some(d=>d.iso===k)||section==='months'&&!MONTHS.some((_,i)=>String(i)===k))continue;if(!v||typeof v!=='object')continue;let out={};for(let f of ['notes','intentions','events'])if(typeof v[f]==='string')out[f]=v[f];result[section][k]=out;}}return result;}
let data=blank();try{if(window.memberStore.initial.entries)data=validate(window.memberStore.initial.entries);}catch(e){$('saveState').textContent='Saved calendar could not be read.';}
let selected=0,period='day',view='year',zoom=1,toastTimer,scrollOnSelect=false;
// Optional symbolic planning layer, adapted from the supplied 2027 mind map.
// It is not an ephemeris, personal birth chart, or forecast of actual outcomes.
const ASTRO_QUARTERS=[
 {name:'Foundations & capital',short:'Foundations',color:'#c6a36a',line:'Create a stable foundation.'},
 {name:'Green lights & opportunities',short:'Momentum',color:'#99b9a5',line:'Move forward with intention.'},
 {name:'Overseas voyages & resets',short:'Expansion',color:'#8fa7d8',line:'Explore new horizons.'},
 {name:'Consolidation & growth',short:'Harvest',color:'#c7a3d5',line:'Recognise progress and integrate what works.'}
];
const ASTRO_MONTHS=[
 {ring:'FOUNDATIONS',title:'A fresh beginning',signal:'Capricorn New Moon · Mars retrograde, 9th house',focus:'Clarify priorities, assets, and the foundations of the year.',prompt:'What foundation would make everything else feel easier?',action:'Choose one practical foundation to establish this month.'},
 {ring:'RESOURCES',title:'Steward your resources',signal:'Solar eclipse · Mercury retrograde',focus:'Revisit savings, commitments, and what you value.',prompt:'What deserves more of my attention, and what can I simplify?',action:'Review your resources and organise outstanding information.'},
 {ring:'REVIEW',title:'Rebuild with care',signal:'Mars, 8th house · shared resources and property',focus:'Review shared responsibilities, home projects, and unfinished work.',prompt:'What can I repair or resolve without forcing it?',action:'Identify one unresolved commitment and its next practical step.'},
 {ring:'MOMENTUM',title:'The art of moving forward',signal:'Mars direct · Guru Mangala Yoga',focus:'Reassess opportunities and take deliberate steps toward your plans.',prompt:'What would purposeful action look like if I released urgency?',action:'Move one well-considered project from planning into action.'},
 {ring:'EXPLORATION',title:'Open new horizons',signal:'Regulus · Full Moon · long-distance travel',focus:'Make space for learning, discovery, travel ideas, and creative exchange.',prompt:'What new perspective would enrich my life?',action:'Research one destination, collaboration, or learning experience.'},
 {ring:'PREPARE',title:'Make room for movement',signal:'Mars shadow phase · international travel theme',focus:'Prepare for future journeys and review the arrangements that support them.',prompt:'What can I put in order so I feel free to explore?',action:'Check practical arrangements and leave breathing room in the calendar.'},
 {ring:'EXPANSION',title:'The wider world',signal:'Jupiter, 9th house · Capricorn lunar eclipse theme',focus:'Explore education, publishing, cultural exchange, and a broader sense of possibility.',prompt:'What would I explore if I trusted my curiosity?',action:'Choose one meaningful new horizon, then take a small step toward it.'},
 {ring:'RESET',title:'A shift in direction',signal:'Solar and lunar eclipse themes · career transformation',focus:'Reflect on professional direction, identity, and the changes you want to make.',prompt:'What is ready to change, and what is worth keeping?',action:'Review current work and articulate the direction you want to pursue.'},
 {ring:'VENTURES',title:'Cultivate possibility',signal:'Jupiter · business ventures theme',focus:'Develop ideas, creative work, and relationships with discernment.',prompt:'Which idea feels most aligned with the life I am building?',action:'Give one promising creative or business concept focused time.'},
 {ring:'NETWORKS',title:'Connections that matter',signal:'Client networks · expansion theme',focus:'Nurture meaningful relationships, collaborations, and your wider community.',prompt:'Who can I create something meaningful with?',action:'Reconnect with a collaborator or cultivate a new professional relationship.'},
 {ring:'HARVEST',title:'Recognise progress',signal:'Eighteen-year turnaround · financial culmination theme',focus:'Reflect on progress, review lessons, and celebrate what has been built.',prompt:'What have I already created that I once only imagined?',action:'Write a grounded review of the year’s outcomes and lessons.'},
 {ring:'INTEGRATE',title:'Complete the circle',signal:'Financial confidence · holiday travel theme',focus:'Integrate the year, enjoy rest, and prepare for the next cycle.',prompt:'What will I carry forward, and what can I peacefully leave behind?',action:'Make time for restoration and write your intentions for the next year.'}
];
const ASTRO_LENSES={
 master:{name:'Master plan',glyph:'✧',heading:'The year in four movements',summary:'A symbolic map for reflection, not a prediction of events or financial outcomes.',themes:[['Foundations','Establish stability and review resources.'],['Momentum','Move thoughtfully toward opportunities.'],['Expansion','Explore knowledge, culture and new directions.'],['Harvest','Reflect on progress and consolidate what matters.']]},
 capricorn:{name:'Capricorn',glyph:'♑',heading:'Foundation and renewal',summary:'Your map describes a new chapter after a long period of change, with Saturn in Aries as a 4th-house foundation-building theme.',themes:[['Core theme','Personal renewal, stability, home and a more grounded sense of direction.'],['January','New Moon, Sun–Mercury cazimi, Mars retrograde and Chiron direct: identity, beliefs, travel review and family reflection.'],['February–April','Aquarius solar eclipse / 2nd-house wealth; 8th-house shared resources; Guru Mangala Yoga and resolution themes.'],['July–August','Capricorn lunar eclipse and Jupiter 9th-house entry; Leo 8th-house eclipse and career change themes.']]},
 aquarius:{name:'Aquarius',glyph:'♒',heading:'Identity and connection',summary:'The Aquarius branch centres on selfhood, partnership and shared resources.',themes:[['1st house','Identity, sense of self and the body.'],['7th house','Relationships, partnerships and Jupiter in Leo as a partnership growth theme.'],['8th house','Shared resources; Mars retrograde in Virgo as a financial-friction reflection.'],['Key transits','Aquarius eclipse themes: identity shifts; Saturn–Neptune separation in Aries / 3rd-house clarity.']]},
 cusp:{name:'Cusp',glyph:'♑ · ♒',heading:'Tradition meets innovation',summary:'The map’s Capricorn–Aquarius cusp lens (16–22 January) combines Capricorn pragmatism with Aquarian innovation as a symbolic personality reflection.',themes:[['Identity','Saturn and Uranus as symbols of structure and freedom.'],['Relationships','Balance independence and commitment.'],['Career','Innovate within established structures.'],['Personal growth','Honour tradition while embracing progress.']]}
};
const ASTRO_CAP_MONTH={0:'Capricorn lens · New Moon, Sun–Mercury cazimi, Mars retrograde, Chiron direct.',1:'Capricorn lens · Aquarius solar eclipse, Regulus and 2nd-house resources.',2:'Capricorn lens · Mars and 8th-house shared money and property themes.',3:'Capricorn lens · Guru Mangala Yoga and financial resolution themes.',6:'Capricorn lens · First-house lunar eclipse and Jupiter entering the 9th house.',7:'Capricorn lens · Leo 8th-house total solar eclipse and career-shift themes.'};
let astrologyOn=true,astroLens='master';
try{astrologyOn=localStorage.getItem('mecmua-2027-astrology-layer-v1')!=='off';const lens=localStorage.getItem('mecmua-2027-astrology-lens-v1');if(Object.hasOwn(ASTRO_LENSES,lens))astroLens=lens;}catch{}
function astroPreference(key,value){try{localStorage.setItem(key,value)}catch{}}
function renderAstrology(){
 const m=days[selected].month,a=ASTRO_MONTHS[m],q=ASTRO_QUARTERS[Math.floor(m/3)],enabled=astrologyOn;
 $('astroToggle').setAttribute('aria-pressed',String(enabled));$('astroToggle').classList.toggle('active',enabled);
 $('astroToggleText').textContent=enabled?'Astrology on':'Astrology off';
 $('astroCard').hidden=!enabled;$('astroLegend').hidden=!enabled;
 if(!enabled)return;
 $('astroMonth').textContent=MONTHS[m]+' · '+q.name;
 $('astroCard').style.setProperty('--astro-accent',q.color);
 $('astroTitle').textContent=a.title;$('astroFocus').textContent=a.focus;$('astroSignal').textContent=a.signal;
 $('astroPrompt').textContent=a.prompt;$('astroAction').textContent=a.action;
 $('astroPrev').disabled=m===0;$('astroNext').disabled=m===11;
 const cap=astroLens==='capricorn'&&ASTRO_CAP_MONTH[m];$('astroLensNote').hidden=!cap;$('astroLensNote').textContent=cap||'';
 if($('astroDialog').open)renderAstroDialog();
}
function showAstroMonth(m){if(!astrologyOn)setAstrology(true);selectMonth(m);}
function setAstrology(enabled){astrologyOn=enabled;astroPreference('mecmua-2027-astrology-layer-v1',enabled?'on':'off');renderWheel();renderAstrology();}
function renderAstroDialog(){
 const current=days[selected].month,lens=ASTRO_LENSES[astroLens];
 $('astroDialogTitle').textContent=lens.heading;$('astroLensSummary').textContent=lens.summary;
 document.querySelectorAll('[data-astro-lens]').forEach(b=>{b.classList.toggle('active',b.dataset.astroLens===astroLens);b.setAttribute('aria-pressed',String(b.dataset.astroLens===astroLens))});
 const themes=$('astroLensThemes');themes.replaceChildren();
 for(let [label,body] of lens.themes){const box=document.createElement('div'),h=document.createElement('h3'),p=document.createElement('p');box.className='astro-lens-item';h.textContent=label;p.textContent=body;box.append(h,p);themes.append(box);}
 const grid=$('astroQuarterGrid');grid.replaceChildren();
 ASTRO_QUARTERS.forEach((q,qi)=>{
  const card=document.createElement('section'),title=document.createElement('h3'),meta=document.createElement('p');card.className='astro-quarter';card.style.setProperty('--astro-accent',q.color);title.textContent=q.name;meta.textContent=q.line;meta.className='astro-quarter-line';card.append(title,meta);
  for(let m=qi*3;m<qi*3+3;m++){
   const b=document.createElement('button'),label=document.createElement('span'),name=document.createElement('strong'),sub=document.createElement('small'),arrow=document.createElement('span');
   b.className='astro-month-button';b.setAttribute('aria-current',m===current?'date':'false');b.setAttribute('aria-label','Open '+MONTHS[m]+' guidance');label.className='astro-month-number';label.textContent=MONTHS[m].slice(0,3).toUpperCase();name.textContent=ASTRO_MONTHS[m].title;sub.textContent=ASTRO_MONTHS[m].signal;arrow.className='astro-month-arrow';arrow.textContent='↗';const info=document.createElement('span');info.append(name,sub);b.append(label,info,arrow);b.onclick=()=>{$('astroDialog').close();showAstroMonth(m);$('astroTitle').focus({preventScroll:true});};card.append(b);
  }
  grid.append(card);
 });
}
function initAstrology(){
 $('astroToggle').onclick=()=>setAstrology(!astrologyOn);
 $('astroPrev').onclick=()=>showAstroMonth(days[selected].month-1);
 $('astroNext').onclick=()=>showAstroMonth(days[selected].month+1);
 $('astroExplore').onclick=()=>{renderAstroDialog();$('astroDialog').showModal();};
 $('astroClose').onclick=()=>$('astroDialog').close();
 $('astroDialog').addEventListener('click',e=>{if(e.target===$('astroDialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}});
 document.querySelectorAll('[data-astro-lens]').forEach(b=>b.onclick=()=>{astroLens=b.dataset.astroLens;astroPreference('mecmua-2027-astrology-lens-v1',astroLens);renderAstroDialog();renderAstrology()});
 $('astroUsePrompt').onclick=async()=>{
  const m=days[selected].month,prompt=ASTRO_MONTHS[m].prompt,record=data.months[m]??={},old=record.intentions||'';
  if(old.includes(prompt)){toast('Reflection already in this month’s intentions');return;}
  const combined=old.trim()?old.trimEnd()+'\n\n'+prompt:prompt;
  if(combined.length>6000){toast('Monthly intentions are full — make room before adding');return;}
  record.intentions=combined;selectMonth(m);toast(await persist(true)?'Reflection added to monthly intentions':'Reflection added, but save failed — export a backup');
 };
}

const noteColors={notes:'var(--note)',intentions:'var(--intent)',events:'var(--event)'};
function toast(message){$('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2600);}
function persist(immediate=false){return window.memberStore.save('entries',data,immediate);}
function info(day){return data.days[day.iso]||{}}
function nonempty(obj){return Object.values(obj).some(v=>typeof v==='string'&&v.trim())}
function entryFor(){let d=days[selected];return period==='year'?data.year:period==='month'?data.months[d.month]||{}:info(d)}
function editable(field,value){let d=days[selected];let record=period==='year'?data.year:period==='month'?(data.months[d.month]??={}):(data.days[d.iso]??={});record[field]=value;persist();renderWheel();if(view==='month')renderMonth();renderEntries();}
const ns='http://www.w3.org/2000/svg', C=550, R=528, PAPER='var(--surface)', WINE='var(--wine)', INK='var(--ink)', LINE='var(--wheel-line)', LT='var(--tick-line)';
function el(tag,attrs={},parent=null,content=null){let e=document.createElementNS(ns,tag);for(let [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(content!==null)e.textContent=content;if(parent)parent.appendChild(e);return e;}
function pt(r,angle){let a=angle*Math.PI/180;return [C+r*Math.sin(a),C-r*Math.cos(a)]}
function angle(i){return i/365*360}
function arc(r,a,b){let p=pt(r,a),q=pt(r,b);return 'M '+p.join(' ')+' A '+r+' '+r+' 0 '+(b-a>180?1:0)+' 1 '+q.join(' ');}
function wedge(r1,r2,a,b){let p=pt(r2,a),q=pt(r2,b),s=pt(r1,b),t=pt(r1,a);return 'M '+p.join(' ')+' A '+r2+' '+r2+' 0 '+(b-a>180?1:0)+' 1 '+q.join(' ')+' L '+s.join(' ')+' A '+r1+' '+r1+' 0 '+(b-a>180?1:0)+' 0 '+t.join(' ')+' Z';}
function line(svg,r1,r2,a,stroke,width){let p=pt(r1,a),q=pt(r2,a);return el('line',{x1:p[0],y1:p[1],x2:q[0],y2:q[1],stroke,'stroke-width':width},svg);}
function circle(svg,r,stroke,fill='none',width=0.9){return el('circle',{cx:C,cy:C,r,stroke,fill,'stroke-width':width},svg);}
function clickSvg(e,label,fn,focusable=true){e.setAttribute('role','button');e.setAttribute('aria-label',label);if(focusable)e.setAttribute('tabindex','0');e.addEventListener('click',fn);e.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();fn();}});el('title',{},e,label);}
function t(svg,x,y,txt,attrs={}){return el('text',{x,y,fill:INK,'dominant-baseline':'central','text-anchor':'middle',...attrs},svg,txt)}
function wrap(text,len,max){let rows=[],line='';for(let word of text.trim().split(/\s+/)){if(!word)continue;if(word.length>len)word=word.slice(0,len-1)+'…';if((line+' '+word).trim().length>len){rows.push(line);line=word;}else line=(line+' '+word).trim();if(rows.length===max)break;}if(rows.length<max&&line)rows.push(line);if(rows.length===max&&rows.join(' ').length<text.trim().length)rows[max-1]=rows[max-1].replace(/…$/,'')+'…';return rows;}
function drawMoon(svg,d){let p=pt(516,angle(d.index+.5)),r=3.6,f=lunar(d.iso),a=2*Math.PI*f;
let g=el('g',{},svg);el('circle',{cx:p[0],cy:p[1],r,fill:WINE,stroke:WINE,'stroke-width':.55},g);
let l=phaseMap[d.iso];if(l===2){el('circle',{cx:p[0],cy:p[1],r:r-.25,fill:PAPER},g);}
else if(l!==0){let k=Math.cos(a),wax=f<.5;let x=p[0],y=p[1];let sweep=wax?1:0,inside=(wax?k>=0:k<0)?0:1;if(l===1||l===3)k=0;let dpath='M '+x+' '+(y-r)+' A '+r+' '+r+' 0 0 '+sweep+' '+x+' '+(y+r)+' A '+Math.max(.02,Math.abs(k)*r)+' '+r+' 0 0 '+inside+' '+x+' '+(y-r)+' Z';el('path',{d:dpath,fill:PAPER},g);}
el('title',{},g,moonLabel(d.iso));}
function renderWheel(){const svg=$('wheel');svg.replaceChildren();let active=days[selected];
circle(svg,535,LINE,PAPER,1);circle(svg,505,LINE,'none',1);circle(svg,494,LINE,'none',.8);
for(let m=0;m<12;m++){
 let arr=monthDays[m],a=angle(arr[0].index),b=angle(arr.at(-1).index+1),mid=(a+b)/2;
 let isActive=m===active.month;
 el('path',{d:wedge(445,493,a,b),fill:isActive?'var(--arc-active)':m%2?'var(--surface)':'var(--month-alt)',stroke:'none'},svg);
 let area=el('path',{d:wedge(252,389,a,b),fill:m%2?'var(--month-alt)':PAPER,stroke:'none',class:'month-area'},svg);clickSvg(area,'Edit '+MONTHS[m]+' plans',()=>selectMonth(m));
 let labelBg=el('path',{d:wedge(389,428,a,b),fill:isActive?'var(--month-active)':m%2?'var(--alt-surface)':'var(--month-label)',stroke:'none',class:'month-title'},svg);clickSvg(labelBg,'Edit '+MONTHS[m]+' plans',()=>selectMonth(m),false);
 const lab=pt(408,mid), rot=mid>90&&mid<270?mid+180:mid;
 t(svg,...lab,MONTHS[m].toUpperCase(),{'font-size':15,'letter-spacing':3.0,transform:'rotate('+rot+' '+lab.join(' ')+')','font-family':'Arial, sans-serif','font-weight':500});
 let monthData=data.months[m]||{},preview=monthData.intentions?.trim()||monthData.notes?.trim()||monthData.events?.trim()||'';
 let pos=pt(320,mid);
 let nrows=wrap(preview,19,3);
 nrows.forEach((row,i)=>t(svg,pos[0],pos[1]+(i-(nrows.length-1)/2)*16,row,{'font-size':12,fill:WINE,'font-family':'Georgia,serif',transform:'rotate('+rot+' '+pos.join(' ')+')'}));
  if(astrologyOn){
   const q=ASTRO_QUARTERS[Math.floor(m/3)],astro=ASTRO_MONTHS[m];
   const ring=el('path',{d:wedge(352,386,a+.23,b-.23),fill:isActive?'var(--selected)':q.color,'fill-opacity':isActive?1:.18,stroke:q.color,'stroke-width':1.2,class:'astro-month-ring'},svg);
   clickSvg(ring,'Astrology for '+MONTHS[m]+': '+astro.title,()=>showAstroMonth(m));
   const ap=pt(369,mid);t(svg,...ap,astro.ring,{'font-size':12,'font-weight':600,fill:isActive?'var(--ink)':'var(--heading)',class:'astro-ring-type',transform:'rotate('+rot+' '+ap.join(' ')+')'});
  }
 let monthTotal=arr.filter(d=>nonempty(info(d))).length;
 if(monthTotal){let q=pt(267,mid);t(svg,...q,monthTotal+' '+(monthTotal===1?'day':'days'),{'font-size':9,fill:'var(--muted)',transform:'rotate('+rot+' '+q.join(' ')+')'});}
}
for(let d of days){let a=angle(d.index),b=angle(d.index+1),mid=(a+b)/2,selectedDay=d.index===selected&&period==='day',v=info(d),marked=Object.keys(noteColors).filter(f=>v[f]?.trim());
 let target=el('path',{d:wedge(429,494,a,b),fill:selectedDay?'var(--day-active)':d.weekday===0||d.weekday===6?'var(--alt-surface)':'transparent',stroke:LT,'stroke-width':.42,class:'day-target'},svg);clickSvg(target,WEEKDAYS[d.weekday]+' '+d.day+' '+MONTHS[d.month]+(marked.length?', has entries':''),()=>selectDay(d.index,true),false);
 let p=pt(478,mid),q=pt(453,mid),flip=mid>90&&mid<270,rot=flip?mid-90:mid+90;
 t(svg,p[0],p[1],WEEKDAYS[d.weekday].slice(0,2).toUpperCase(),{'font-size':6.1,fill:'var(--tick-text)',transform:'rotate('+rot+' '+p.join(' ')+')'});
 t(svg,q[0],q[1],String(d.day),{'font-size':7.8,'font-weight':selectedDay?700:400,transform:'rotate('+rot+' '+q.join(' ')+')'});
 if(marked.length)marked.forEach((f,i)=>{let k=pt(439-i*5,mid);el('circle',{cx:k[0],cy:k[1],r:2.6,fill:noteColors[f]},svg);});
 if(phaseMap[d.iso]!==undefined){let r=pt(500,mid);el('circle',{cx:r[0],cy:r[1],r:1.8,fill:WINE},svg);}
 drawMoon(svg,d);
}
for(let r of [252,389,428,494,505,528])circle(svg,r,LINE,'none',r===252?1.2:.9);
for(let arr of monthDays)line(svg,252,505,angle(arr[0].index),WINE,1.2);
let center=circle(svg,252,LINE,'var(--vision-bg)',1.2);center.setAttribute('class','vision-area');clickSvg(center,'Change centre image',()=>window.yearWheelArtwork.open());
let defs=el('defs',{},svg), frame=el('clipPath',{id:'artFrame'},defs);
el('circle',{cx:C,cy:C,r:251},frame);
let gradient=el('linearGradient',{id:'visionShade',x1:'0%',y1:'0%',x2:'0%',y2:'100%'},defs);
el('stop',{offset:'0%','stop-color':'#000','stop-opacity':0},gradient);
el('stop',{offset:'58%','stop-color':'#000','stop-opacity':0},gradient);
el('stop',{offset:'78%','stop-color':'#000','stop-opacity':.63},gradient);
el('stop',{offset:'100%','stop-color':'#000','stop-opacity':.84},gradient);
el('image',{id:'wheelArtwork',...window.yearWheelArtwork.frame(),preserveAspectRatio:'none','clip-path':'url(#artFrame)','pointer-events':'none','aria-label':'Centre artwork'},svg);
el('rect',{id:'artworkShade',opacity:window.yearWheelArtwork.hasImage()?1:0,x:C-251,y:C-251,width:502,height:502,fill:'url(#visionShade)','clip-path':'url(#artFrame)','pointer-events':'none'},svg);
el('circle',{cx:C,cy:C,r:251,fill:'none',stroke:LINE,'stroke-width':1.5,'pointer-events':'none'},svg);
t(svg,C,window.yearWheelArtwork.hasImage()?725:C,'2027',{id:'wheelYearText','font-size':window.yearWheelArtwork.hasImage()?43:65,'font-family':'Georgia,serif','letter-spacing':1.5,fill:window.yearWheelArtwork.hasImage()?'#ffffff':WINE,'pointer-events':'none'});
}
function selectDay(i,focus=false){selected=Math.max(0,Math.min(364,i));period='day';renderAll();if(focus)focusEditor();}
function selectMonth(m){if(days[selected].month!==m)selected=monthDays[m][0].index;period='month';renderAll();if(innerWidth<=760)focusEditor();}
function focusEditor(){if(innerWidth<=760)document.querySelector('.planner').scrollIntoView({behavior:'smooth',block:'start'});}
function renderEditor(){let d=days[selected],v=entryFor();$('editorLabel').textContent=period==='day'?WEEKDAYS[d.weekday]+' · Daily planning':period==='month'?'Monthly planning':'Annual planning';$('editorTitle').textContent=period==='year'?'Your 2027':period==='month'?MONTHS[d.month]:d.day+' '+MONTHS[d.month];$('phaseLine').textContent=period==='day'? (phaseMap[d.iso]!==undefined?symbols[phaseMap[d.iso]]+'  ':'')+moonLabel(d.iso)+' · Day '+(d.index+1)+' of 365':period==='month'?monthDays[d.month].length+' days · '+monthDays[d.month].filter(x=>nonempty(info(x))).length+' planned':'Your intentions, dreams and direction';$('datePicker').value=d.iso;$('previous').disabled=selected===0;$('next').disabled=selected===364;document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('on',b.dataset.tab===period);b.setAttribute('aria-selected',b.dataset.tab===period)});
let editor=$('editor');editor.replaceChildren();let definitions=period==='year'?[['vision','Annual vision','What would you like this year to become?','var(--note)'],['intentions','Intentions','What matters most?','var(--intent)'],['notes','Reflections & dreams','Ideas, things to remember…','var(--event)']]:[['notes','Notes',period==='month'?'Ideas, projects, reflections…':'Thoughts, reminders, reflections…',noteColors.notes],['intentions','Intentions',period==='month'?'What do you want to focus on?':'How do you want to show up?',noteColors.intentions],['events','Events',period==='month'?'Milestones, appointments, celebrations…':'Appointments, plans, times…',noteColors.events]];
for(let [name,label,placeholder,color] of definitions){let field=document.createElement('div');field.className='field';let lbl=document.createElement('label');lbl.htmlFor='field-'+name;let dot=document.createElement('i');dot.className='dot';dot.style.background=color;lbl.append(dot,document.createTextNode(label));let text=document.createElement('textarea');text.id='field-'+name;text.placeholder=placeholder;text.value=v[name]||'';text.maxLength=6000;text.rows=period==='year'&&name==='vision'?4:3;text.addEventListener('input',()=>editable(name,text.value));field.append(lbl,text);editor.appendChild(field);}
let footer=document.createElement('div');footer.className='editor-footer';let small=document.createElement('small');small.textContent='Changes save automatically.';let save=document.createElement('button');save.className='primary';save.textContent='Save';save.addEventListener('click',async()=>{save.disabled=true;try{toast(await persist(true)?'Saved':'Could not save — export a backup');}finally{save.disabled=false}});footer.append(small,save);editor.append(footer);
}
function renderEntries(){let m=days[selected].month,list=$('entryList');$('listTitle').textContent=MONTHS[m]+' entries';list.replaceChildren();let populated=monthDays[m].filter(d=>nonempty(info(d)));if(!populated.length){let p=document.createElement('p');p.className='empty';p.textContent='Your planned days will appear here.';list.append(p);return;}for(let d of populated){let obj=info(d),type=Object.keys(noteColors).find(f=>obj[f]?.trim()),b=document.createElement('button');let k=document.createElement('span');k.className='entry-date';k.textContent=d.day+' '+MONTHS[m].slice(0,3);let marker=document.createElement('i');marker.className='dot';marker.style.background=noteColors[type];let text=document.createElement('span');text.textContent=obj[type];b.append(k,marker,text);b.onclick=()=>selectDay(d.index,true);list.append(b);}}
function renderMonth(){let active=days[selected],m=active.month,container=$('monthGrid');container.replaceChildren();let heading=document.createElement('div');heading.className='month-heading';let prev=document.createElement('button');prev.textContent='‹';prev.ariaLabel='Previous month';prev.disabled=m===0;prev.onclick=()=>selectMonth(m-1);let title=document.createElement('h2');title.textContent=MONTHS[m];let next=document.createElement('button');next.textContent='›';next.ariaLabel='Next month';next.disabled=m===11;next.onclick=()=>selectMonth(m+1);heading.append(prev,title,next);container.append(heading);let grid=document.createElement('div');grid.className='calendar-grid';for(let name of ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']){let e=document.createElement('div');e.className='weekday';e.textContent=name;grid.append(e);}let blank=(monthDays[m][0].weekday+6)%7;for(let i=0;i<blank;i++)grid.append(document.createElement('div'));for(let d of monthDays[m]){let e=document.createElement('button');e.className='day-card'+(d.index===selected&&period==='day'?' selected':'')+([0,6].includes(d.weekday)?' weekend':'');e.ariaLabel=WEEKDAYS[d.weekday]+' '+d.day+' '+MONTHS[m];let num=document.createElement('span');num.className='num';num.textContent=d.day;e.append(num);if(phaseMap[d.iso]!==undefined){let moon=document.createElement('span');moon.className='moon';moon.title=phases[phaseMap[d.iso]];moon.textContent=symbols[phaseMap[d.iso]];e.append(moon);}let obj=info(d),types=Object.keys(noteColors).filter(f=>obj[f]?.trim());if(types.length){let preview=document.createElement('span');preview.className='day-preview';preview.textContent=obj[types[0]];e.append(preview);let dots=document.createElement('div');dots.className='dots';for(let f of types){let dot=document.createElement('i');dot.className='dot';dot.style.background=noteColors[f];dots.append(dot);}e.append(dots);}e.onclick=()=>selectDay(d.index,true);grid.append(e);}container.append(grid);
let summary=document.createElement('div');summary.className='month-summary';let h=document.createElement('h3');h.textContent=MONTHS[m]+' intentions';let p=document.createElement('p');p.textContent=data.months[m]?.intentions||'Set a focus for this month.';let b=document.createElement('button');b.textContent='Edit monthly plans';b.onclick=()=>selectMonth(m);summary.append(h,p,b);container.append(summary);}
function renderAll(){let d=days[selected];$('monthSelect').value=d.month;renderWheel();renderEditor();renderEntries();if(view==='month')renderMonth();renderAstrology();}
function setView(v){view=v;$('yearView').classList.toggle('active',v==='year');$('monthView').classList.toggle('active',v==='month');$('yearView').setAttribute('aria-pressed',v==='year');$('monthView').setAttribute('aria-pressed',v==='month');$('wheelScroll').hidden=v!=='year';$('monthGrid').hidden=v!=='month';$('zoomControls').style.display=v==='year'?'flex':'none';$('wheelHint').textContent=v==='year'?'Select a date or month on the wheel':'Select a day to plan';if(v==='month')renderMonth();}
function setZoom(z){zoom=Math.max(1,Math.min(2.6,z));let wrap=$('wheelScroll'),svg=$('wheel');wrap.classList.toggle('zoomed',zoom>1);let base=Math.min(wrap.clientWidth,innerWidth>760?Math.max(420,innerHeight-315):wrap.clientWidth,940);svg.style.width=zoom===1?'':Math.round(base*zoom)+'px';$('zoomReset').textContent=Math.round(zoom*100)+'%';$('zoomOut').disabled=zoom===1;$('zoomIn').disabled=zoom>=2.6;}
for(let [i,m] of MONTHS.entries()){let opt=document.createElement('option');opt.value=i;opt.textContent=m;$('monthSelect').append(opt);}
$('monthSelect').onchange=e=>selectMonth(Number(e.target.value));$('previous').onclick=()=>selectDay(selected-1);$('next').onclick=()=>selectDay(selected+1);$('datePicker').onchange=e=>{let index=days.findIndex(d=>d.iso===e.target.value);if(index>=0)selectDay(index);else e.target.value=days[selected].iso;};document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{period=b.dataset.tab;renderAll();});$('yearView').onclick=()=>setView('year');$('monthView').onclick=()=>setView('month');$('zoomIn').onclick=()=>setZoom(zoom+.4);$('zoomOut').onclick=()=>setZoom(zoom-.4);$('zoomReset').onclick=()=>setZoom(1);
$('printBtn').onclick=()=>{renderWheel();window.print();};
$('exportBtn').onclick=()=>{let file=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download='2027-year-wheel-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);toast('Backup exported');};
$('importBtn').onclick=$('restoreMobile').onclick=()=>$('importFile').click();$('importFile').onchange=async e=>{let file=e.target.files[0];if(!file)return;try{let restored=validate(JSON.parse(await file.text()));if(confirm('Replace the current planner with this backup?')){data=restored;renderAll();toast(await persist(true)?'Backup restored and saved':'Backup loaded; save failed');}}catch{toast('This is not a valid Year Wheel backup.');}e.target.value='';};
initAstrology();renderAll();setView('year');setZoom(1);window.addEventListener('resize',()=>{if(view==='year')setZoom(zoom);});

