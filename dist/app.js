const $ = sel => document.querySelector(sel);
const all = sel => [...document.querySelectorAll(sel)];
const reduced = matchMedia('(prefers-reduced-motion:reduce)');
const header = $('header'), menu = $('.menu');
function openMenu(open) {
  menu.setAttribute('aria-expanded',open);
  header.classList.toggle('open',open);
}
menu.onclick = () => openMenu(!header.classList.contains('open'));
document.addEventListener('click',e => {if(!menu.contains(e.target)) openMenu(false)});
document.addEventListener('keydown',e => {if (e.key==='Escape' && header.classList.contains('open')) { openMenu(false);menu.focus() }});

const select = all('.select button'), wildlife = all('.subject img');
function choose(i) {
  select.forEach((b,j)=>{
    b.setAttribute('aria-pressed',i===j);
    wildlife[j].classList.toggle('chosen',i===j);
    wildlife[j].setAttribute('aria-hidden',i!==j);
  });
}
select.forEach((b,i)=> b.onclick=()=>choose(i));
const species = [
 ['Loxodonta africana','Watch those ears on a warm afternoon. As an elephant flaps them, the blood flowing through the thin skin cools down. That cooler blood then circulates through the rest of its body.','elephant'],
 ['Panthera leo','Listen for the pride joining in. One lion’s roar can set off a whole chorus. Roars help lions recognise each other and tell neighbouring prides whose territory they’re near.','lion'],
 ['Equus quagga','A foal’s first stripes are often brown and white. Within about twenty minutes of birth, it can take its first steps. An hour in, it can already run alongside its mother.','zebra']
];
const cards=all('.portrait'),profile=$('#profile');
cards.forEach((card,i)=>card.onclick=()=>{
  const [name,fact,source]=species[i];
  $('#species').textContent=card.innerText.trim();
  $('.profile-image').style.setProperty('--pos',i*50+'%');
  $('.description em').textContent=name;
  $('.description p').textContent=fact;
  $('.description a').href='https://animals.sandiegozoo.org/animals/'+source;
  profile.showModal();
  profile.scrollTop=0;
});
all('dialog').forEach(d=>{
  d.querySelector('.close').onclick=()=>d.close();
  d.onclick=e=>{
    const r=d.getBoundingClientRect();
    if(e.target===d && (e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)) d.close();
  };
});
const tours=all('.tours details'),pictures=all('.photo div');
tours.forEach((d,i)=>d.ontoggle=()=>{
  if (!d.open) return;
  tours.forEach((item,j)=>{ if(i!==j) item.open=false; pictures[j].classList.toggle('active',i===j) });
});
const planner=$('#planner'), stops=$('#stops'), slots=all('.slots button');
const places=['Safari Gate','Forest Gate','Waterhole Deck'];
const schedules=[
 [[0,'9:00 – 10:00 am'],[1,'10:15 – 11:00 am'],[2,'11:30 – 11:50 am']],
 [[1,'1:00 – 1:45 pm'],[0,'2:00 – 3:00 pm'],[2,'3:30 – 3:50 pm']]
];
let mode=0;
const picked = new Set([0,1,2]);
function schedule(next) {
  mode=next;
  slots.forEach((el,i)=>el.setAttribute('aria-pressed',i===next));
  stops.replaceChildren();
  schedules[mode].forEach(([i,time])=>{
    const row=document.createElement('label');
    row.innerHTML='<input type="checkbox"><span><b>'+tours[i].querySelector('summary').textContent+'</b><small>'+time+' · '+places[i]+'</small></span>';
    const check=row.firstChild;
    check.checked=picked.has(i);
    check.onchange=()=>{picked[check.checked?'add':'delete'](i);$('.download').disabled=!picked.size};
    stops.append(row);
  });
}
schedule(0);
slots.forEach((b,i)=>b.onclick=()=>schedule(i));
all('.plan').forEach(b=>b.onclick=()=>{planner.showModal();planner.scrollTop=0});
$('.download').onclick=()=>{
  const lines=['Safari 3D Demo',slots[mode].textContent+' itinerary',''];
  schedules[mode].forEach(([i,time])=>{
    if(picked.has(i)) lines.push(time+' | '+tours[i].querySelector('summary').textContent+' | '+places[i],tours[i].querySelector('p').textContent,'');
  });
  lines.push('Sample itinerary for a fictional park.');
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));
  link.download='Safari-3D-Demo-'+slots[mode].textContent+'.txt';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),5000);
};

// A lightly weathered print texture on the display lettering.
const grain=document.createElement('canvas');
grain.width=grain.height=550;
const ink=grain.getContext('2d');
ink.fillRect(0,0,550,550);
ink.globalCompositeOperation='destination-out';
for(let n=0;n<17500;n++) {
  const r=Math.pow(Math.random(),6)*2+.32;
  ink.globalAlpha=.09+Math.random()*.53;
  ink.fillRect(Math.random()*550,Math.random()*550,r,r*.65);
}
$('h1 strong').style.setProperty('--grain','url('+grain.toDataURL()+')');

// Project the scenic layers along a common perspective axis.
const stage=$('.stage'),land=$('.landscape'),heading=$('h1'),subject=$('.subject');
const toolbar=$('.toolbar'), shade=$('.shade'),photo=$('.photo');
const sections=all('main section'), links=all('nav a');
const limit=x=>Math.max(0,Math.min(1,x));
let field,mouseX=0,mouseY=0,px=0,py=0,frame=0,last=0;
const world=$('.world'), safariSection=$('#safari'), guide=$('#guide'), photoSplit=$('#experiences');
const chapters=all('.chapter'),haze=$('.haze'),faq=all('#guide .split>div');
const blend=(a,b,v)=>{const f=limit((v-a)/(b-a));return f*f*(3-2*f)};
let safari, damped, start=0,length=0, lastWorldUpdate=0,lastMove;

// Dampen only vertical wheel/trackpad input during the scenes. Native touch,
// keyboard, scrollbar dragging, browser zoom and anchored links stay independent.
let glideFrame=0, destination=0, previousTick=0, wheelDirection=0;
function stopGlide(){
  cancelAnimationFrame(glideFrame);
  glideFrame=0;
}
function glide(now){
  const dt=Math.min(48,Math.max(1,now-previousTick));
  previousTick=now;
  const remaining=destination-scrollY;
  const next=Math.abs(remaining)<2?destination:scrollY+remaining*(1-Math.exp(-dt/63));
  window.scrollTo({top:next,behavior:'instant'});
  if(Math.abs(destination-scrollY)>1 && Math.abs(remaining)>1)glideFrame=requestAnimationFrame(glide);
  else glideFrame=0;
}
window.addEventListener('wheel',e=>{
  if(!e.cancelable||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY)
    ||reduced.matches||document.querySelector('dialog[open],header.open')||!safari||document.hidden){
    stopGlide();return;
  }
  const y=scrollY, h=world.clientHeight, dir=Math.sign(e.deltaY);
  const campY=-guide.getBoundingClientRect().top/h;
  const t=(y-start)/length;
  const onDrive=t>=0&&t<1;
  const inCamp=campY>-.43&&campY<1.61;
  const inJournal=getComputedStyle(photo.parentElement).position==='sticky'&&photoSplit.getBoundingClientRect().top<=0&&campY<-.65;
  if(campY>=1.61||y<=0&&dir<0){stopGlide();return}
  let speed=.78;
  if(t<0)speed=.56;
  if(onDrive)speed=t<.32?.46:t<.56?.39:.52;
  if(inJournal||inCamp)speed=.58;
  e.preventDefault();
  const px=e.deltaY*(e.deltaMode===1?20:e.deltaMode===2?h:1);
  const step=dir*Math.min(Math.abs(px)*speed,h*.19);
  if(!glideFrame||dir!==wheelDirection)destination=y;
  wheelDirection=dir;
  const maxLead=h*(onDrive?.33:.51);
  destination=Math.max(0,Math.min(document.documentElement.scrollHeight-h,
    y+Math.min(maxLead,Math.max(-maxLead,destination-y+step))));
  if(!glideFrame){previousTick=performance.now()-12;glideFrame=requestAnimationFrame(glide)}
},{passive:false});
for(const type of ['pointerdown','keydown','touchstart','hashchange','resize','visibilitychange']){
  window.addEventListener(type,stopGlide,{passive:true});
}
reduced.addEventListener('change',stopGlide);

// Keep the sightline through the windscreen for more than half a viewport.
function driveTiming(t){
  if(t<=.30||t>=.64)return t;
  const stops=[[.30,.30],[.419,.462],[.509,.48],[.64,.64]];
  for(let i=1;i<stops.length;i++){
    const [a,b]=stops[i-1], [c,d]=stops[i];
    if(t<=c)return b+(d-b)*(t-a)/(c-a);
  }
  return t;
}

function journey(y,h,now,moving){
  const worldH=world.clientHeight;
  start=safariSection.offsetTop+$('.voyage').offsetTop;
  length=Math.max(1,safariSection.offsetHeight-worldH);
  const raw=(y-start)/length;
  const enter=moving?blend(.36,1.19,y/worldH):1;
  world.style.opacity=enter===0?0:1;
  world.style.maskImage=enter===1||!enter?'none':'linear-gradient(to bottom,transparent '+(100-145*enter)+'%,black '+(145-145*enter)+'%)';
  if(y<start-worldH*1.12){damped=undefined;return false}
  const dt=Math.min(.091,(now-lastMove)/1000||.02);
  lastMove=now;
  if(damped===undefined||Math.abs(damped-raw)>.22||raw>=1)damped=raw;
  else damped+=(raw-damped)*(1-Math.exp(-dt*14));
  const p=moving?driveTiming(Math.max(-.14,Math.min(damped,1.06))):.27;
  const top=guide.getBoundingClientRect().top;
  const atCamp=-top/worldH;
  const tail=limit((y-start-length)/(top+y-start-length+worldH*.15));
  const arrival=moving?blend(-.8,.08,atCamp):+(atCamp>-.55);
  const night=moving?blend(-.12,.90,atCamp):arrival;
  if(night>0)world.classList.add('night');else world.classList.remove('night');
  
  haze.style.opacity=.84-.45*blend(.32,.49,p);
  const alpha=[1-blend(.26,.33,p),blend(.315,.36,p)*(1-blend(.39,.43,p)),blend(.61,.68,p)*(1-blend(.88,.95,p))];
  chapters.forEach((el,i)=>{
    el.style.opacity=alpha[i]*blend(-.075,.005,p)*(moving?1:1-blend(.1,.9,(y-start)/h));
    el.style.transform='translateZ('+(-220*(1-alpha[i]))+'px) rotateX('+((1-alpha[i])*31)+'deg)';
  });
  const byFire=night>.005 && atCamp<2.55;
  if(safari && (now-lastWorldUpdate>(byFire?26:13)||!moving||!byFire&&raw>=1)){
    safari(!moving&&arrival?1.06:p,moving?tail:arrival,moving?px:0,moving?py:0,moving?now/1000:0,night,arrival);
    lastWorldUpdate=now;
  }
  return moving && safari && (byFire || Math.abs(raw-damped)>.00009 || (p<.995&&raw>-.15));
}

let page=-1;
const campTitle=$('.camp-title');
function paint(now) {
  frame=0;
  const h=stage.clientHeight, y=scrollY, vh=innerHeight, mobile=innerWidth<=640;
  const moving=!reduced.matches;
  const p=moving?limit(y/(h*.95)):0;
  const alive=journey(y,h,now,moving);
  const visible=y<h*1.22 && !document.hidden;
  px+=(mouseX-px)*.075;py+=(mouseY-py)*.075;
  if(!moving) px=py=0;
  header.classList.toggle('compact',y>60);
  header.classList.toggle('end',faq[0].parentElement.getBoundingClientRect().top<150);
  let active=0;
  sections.forEach((s,i)=>{if(s.getBoundingClientRect().top<=vh*.37)active=i});
  if(y+vh>=document.documentElement.scrollHeight-2)active=links.length-1;
  links.forEach((link,i)=>{
    if(i===active && !link.hasAttribute('aria-current'))link.setAttribute('aria-current','location');else if(i!==active)link.removeAttribute('aria-current');
  });
  if(visible){
    land.style.transform='translate3d('+(-px*5)+'px,'+(-py*4)+'px,'+(p*130)+'px)';
    heading.style.transform='translate3d('+px*8+'px,'+(-p*h*.38+py*6)+'px,'+(-p*480)+'px) rotateX('+p*36+'deg)';
    heading.style.opacity=limit(1-p*2.1);
    subject.style.transform='translate3d('+px*16+'px,'+(-p*h*.16+py*10)+'px,'+p*580+'px)';
    toolbar.style.opacity=limit(1-p*5);
    toolbar.inert=p>=.2;
    shade.style.backgroundColor='rgba(14,20,14,'+(limit((p-.55)*.41))+')';
    if(field && (now-last>30||!moving)){field.render(p,px,py,moving?now/1000:0); last=now}
  }
  const top=$('.gallery').getBoundingClientRect().top;
  cards.forEach((c,i)=>{
    const center=top+(mobile?i*(c.offsetHeight+24):0);
    const t=moving?blend(vh*.32,vh*1.01,center+(mobile?0:vh*i*.05)):0;
    const leave=moving?blend(-c.offsetHeight*.24,-c.offsetHeight*1.35,center):0;
    const side=mobile?(i%2?1:-1):i-1;
    const turn=(mobile?side:1)*t;
    c.style.transform='translate3d('+(-side*160*t+turn*93)+'px,'+(t*82+leave*50)+'px,'+(-t*(i===1?380:530)-leave*560)+'px) rotateY('+(-turn*115+leave*55)+'deg) rotateX('+(t*21-leave*32)+'deg) rotateZ('+(side*34*t)+'deg)';
    c.style.opacity=1-blend(.63,.98,t);
  });

  const sectionTop=photoSplit.getBoundingClientRect().top;
  const pinned=getComputedStyle(photo.parentElement).position==='sticky';
  const turnPage=limit(-sectionTop/Math.max(1,photoSplit.offsetHeight-vh));
  if(pinned && moving && sectionTop<=0 && sectionTop>=vh-photoSplit.offsetHeight){
    const index=turnPage<.29?0:turnPage<.68?1:2;
    if(index!==page){
      page=index;
      tours[index].open=true;
    }
  }
  const t=moving?blend(vh*.15,vh*.97,photo.parentElement.getBoundingClientRect().top):0;
  photo.style.transform='translateZ('+(-430*t)+'px) translateY('+t*105+'px) rotateY('+t*83+'deg) rotateX('+(-t*22)+'deg) rotateZ('+(-4+t*18+(pinned?5*turnPage:0))+'deg)';
  const campT=moving?guide.getBoundingClientRect().top/vh:0;
  campTitle.style.opacity=blend(.83,.25,campT)*(1-blend(-.03,-.56,campT));
  campTitle.style.transform='translate3d(0,0,'+(-Math.max(0,campT)*510)+'px) rotateX('+(-Math.max(0,campT)*32)+'deg)';
  const arrival=moving?blend(vh*.44,vh,faq[0].parentElement.getBoundingClientRect().top):0;
  faq.forEach((piece,i)=>piece.style.transform='translateZ('+(-arrival*370)+'px) rotateY('+((i?1:-1)*arrival*48)+'deg) rotateX('+(arrival*21)+'deg)');
  if(moving && !document.hidden && (alive||visible&&field||Math.abs(px-mouseX)+Math.abs(py-mouseY)>.01))requestPaint();
}
function requestPaint(){if(!frame)frame=requestAnimationFrame(paint)}
for(const e of ['scroll','resize','pageshow'])addEventListener(e,requestPaint,{passive:true});
document.addEventListener('visibilitychange',requestPaint);
reduced.addEventListener('change',requestPaint);
addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||reduced.matches)return;
  mouseX=e.clientX/innerWidth*2-1;mouseY=e.clientY/innerHeight*2-1;
  requestPaint();
});
requestPaint();
import('./field.js').then(m=>{
  safari=m.safari($('#savanna'));
  field=m.createField($('#field'));
  requestPaint();
}).catch(error=>{document.body.classList.add('no-gl');console.warn('3D rendering unavailable',error);requestPaint()});

// Quiet wind and distant birds. No audio is created before the visitor opts in.
const sound=$('.sound');
let audio, volume, calling;
function startSound(){
  audio=new AudioContext();
  volume=audio.createGain();
  volume.gain.value=0;
  volume.connect(audio.destination);
  const wind=audio.createBufferSource();
  wind.buffer=audio.createBuffer(2,8*audio.sampleRate,audio.sampleRate);
  for(let k=0;k<2;k++){
    const data=wind.buffer.getChannelData(k);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  }
  const filter=audio.createBiquadFilter();
  filter.type='lowpass';filter.Q.value=.35;filter.frequency.value=540;
  const breeze=audio.createOscillator(),amount=audio.createGain();
  breeze.frequency.value=.18;amount.gain.value=240;
  breeze.connect(amount).connect(filter.frequency);breeze.start();
  wind.loop=true;wind.connect(filter).connect(volume);wind.start();
}
function birds(){
  const start=audio.currentTime+.25,base=1450+Math.random()*960;
  const pan=audio.createStereoPanner();pan.pan.value=Math.random()*1.6-.8;pan.connect(volume);
  for(let j=0;j<3;j++){
    const when=start+j*.18,f=base*(j===1?1.22:1);
    const bird=audio.createOscillator(),level=audio.createGain();
    bird.frequency.setValueAtTime(f*.8,when);
    bird.frequency.exponentialRampToValueAtTime(f*1.2,when+.075);
    bird.frequency.exponentialRampToValueAtTime(f*.91,when+.145);
    level.gain.setValueAtTime(.00001,when);
    level.gain.linearRampToValueAtTime(.045,when+.035);
    level.gain.exponentialRampToValueAtTime(.00001,when+.16);
    bird.connect(level).connect(pan);bird.start(when);bird.stop(when+.17);
  }
  calling=setTimeout(birds,3700+Math.random()*6200);
}
let audible=false, suspend;
function updateAudio(){
  if(!audio)return;
  clearTimeout(calling);clearTimeout(suspend);
  const play=audible&&!document.hidden;
  if(play){audio.resume();birds()}
  volume.gain.setTargetAtTime(play?.38:0,audio.currentTime,.12);
  if(!play)suspend=setTimeout(()=>audio.suspend(),700);
}
sound.onclick=()=>{
  if(!audio)startSound();
  audible=!audible;
  sound.setAttribute('aria-pressed',audible);
  sound.lastElementChild.textContent=audible?'Sound on':'Sound off';
  updateAudio();
};
document.addEventListener('visibilitychange',updateAudio);
