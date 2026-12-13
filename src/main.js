import {Scene} from './scene.js';
import {skins,step,newRace,signal,info,changeLane,reserve,route,clamp} from './race.js';
import {unlock,sound,engine} from './sound.js';

const $=id=>document.getElementById(id);
const put=(id,x)=>{if($(id).textContent!==String(x))$(id).textContent=x};
const show=(id,v)=>$(id).style.visibility=v?'visible':'hidden';
const icon=name=>'<svg><use href="#'+name+'"/></svg>';
const canvas=$('scene'),effects=$('fx'),ctx=effects.getContext('2d');
let world;
try{world=new Scene(canvas)}catch(error){
  $('loading').innerHTML='<p style="text-align:center;padding:18px">当前无法开启 3D 画面<br>请用支持 WebGL 2 的浏览器打开<br><button class="plain" onclick="location.reload()">重新加载</button></p>';
  throw error;
}
const key='busdash-seaside-v1';
const profile={coins:0,skin:0,owned:[0],sound:true,record:0,games:0};
try{
  const s=JSON.parse(localStorage.getItem(key));
  if(s&&Array.isArray(s.owned)&&skins[s.skin]&&Number.isFinite(s.coins))Object.assign(profile,s);
}catch{}
let stored=true;
function save(){
  put('balance',profile.coins);
  try{localStorage.setItem(key,JSON.stringify(profile))}catch{stored=false}
}
let view='home',r,clock=0,phase=0,shop=0,angle=2.245,drag=null;
let toastTime=0,talkTime=0,called=-1,lamp='',carry=0;
let particles=[],prevFrame=0,frameCount=0,slow=0;
let lost=world.renderer.getContext().isContextLost();
function mode(s){
  view=s;
  if(!lost)document.body.dataset.view=s;
  if(view!=='run')engine(0,false);
  if(s!=='launch')put('goWord','');
}
function audioIcon(){
  $('audio').innerHTML=icon(profile.sound?'sound':'mute');
  $('audio').setAttribute('aria-label',profile.sound?'关闭声音':'开启声音');
}
function click(id,fn){
  $(id).addEventListener('click',()=>{
    if(id!=='audio'){unlock(profile.sound);sound('tap')}
    fn();
  });
}
function fresh(){
  r=newRace(profile.skin);world.skin(profile.skin);
  world.off=world.up=world.dwell=0;
  clock=phase=carry=toastTime=talkTime=0;called=-1;lamp='';
  particles=[];put('toast','');put('talk','');put('goWord','');put('signal','');
  $('line').innerHTML='<em></em>'+r.stops.map(s=>'<i style="left:'+100*s.d/route[route.length-1][1]+'%"></i>').join('')+icon('bus');
}
function home(){
  fresh();mode('home');
}
function launch(again=false){
  if(again){fresh();clock=2.85}
  phase=0;mode('launch');
}
function pause(){
  if(view!=='run')return;
  mode('pause');drag=null;
}
function resume(){
  if(view!=='pause')return;
  mode('run');prevFrame=performance.now();
}
function finish(){
  mode('result');
  const best=profile.record<r.coins;
  profile.games++;profile.record=Math.max(profile.record,r.coins);
  save();
  put('place',['','冠军到站！','第二名到站！','第三名到站！'][r.p.rank]);
  put('record',best?'新纪录 · 单局 '+r.coins+' 金币':'最佳收入 · '+profile.record+' 金币');
  put('people',r.served+' 人');put('missed',r.missed+' 站');put('bonus','+'+r.bonus);put('sum',r.coins);
  sound('win');
}
function updateGarage(){
  world.skin(shop);
  const [name,price]=skins[shop];
  put('skinName',name);
  const bought=profile.owned.includes(shop),equipped=shop===profile.skin;
  $('equip').innerHTML=equipped?'已装备':bought?'装备这款':icon('coin')+price+'　购买并装备';
  $('equip').disabled=equipped;
  put('shopTip',!stored?'浏览器未允许存档，本次生效':!bought&&price>profile.coins?'还差 '+(price-profile.coins)+' 金币':'左右滑动可转动车身');
  $('swatches').innerHTML='';
  skins.forEach(([n,,c,t,f],i)=>{
    const a=document.createElement('button'),hex=x=>'#'+x.toString(16).padStart(6,'0');
    a.style.background='linear-gradient(140deg,'+hex(c)+' 52%,'+hex(f)+' 52% 66%,'+hex(t)+' 66%)';
    a.setAttribute('aria-label',n);a.classList.toggle('pick',i===shop);
    if(profile.owned.includes(i))a.innerHTML='<span>'+(profile.skin===i?'✓':'已购')+'</span>';
    a.onclick=()=>{shop=i;sound('tap');updateGarage()};
    $('swatches').appendChild(a);
  });
}
function openGarage(){
  fresh();mode('garage');angle=2.235;shop=profile.skin;updateGarage();
}
function browse(dir){
  shop=(shop+dir+skins.length)%skins.length;updateGarage();
}
function buy(){
  const cost=skins[shop][1];
  if(!profile.owned.includes(shop)){
    if(profile.coins<cost){
      put('shopTip','金币不足，再跑一趟吧！');sound('miss');
      $('equip').animate([{transform:'translateX(-5px)'},{transform:'translateX(5px)'}],{duration:80,iterations:4});
      return;
    }
    profile.coins-=cost;profile.owned.push(shop);sound('win');burst(50,52,'#ffd635',25);
  }
  profile.skin=shop;save();updateGarage();
}
function toast(msg,duration=1.6){
  put('toast',msg);toastTime=duration;
  $('toast').animate([{scale:'.75',opacity:0},{scale:'1',opacity:1}],{duration:160});
}
function talk(msg,duration=2.2){
  put('talk',msg);talkTime=duration;
  $('talk').animate([{opacity:0,marginTop:'12px'},{opacity:1,marginTop:'-5px'},{opacity:1,marginTop:0}],{duration:225});
}
function lane(dir){
  if(view==='garage'){browse(dir);return}
  if(view!=='run')return;
  const b=r.p,old=b.lane;
  changeLane(r,dir);
  if(old!==b.lane)sound('tap');
}
function stop(){
  if(view!=='run')return;
  const f=info(r);
  if(!f||f.last||r.p.wait)return;
  if(!f.need&&!r.p.booked){toast('本站无人上下车，直接通过');return}
  const before=r.p.booked;
  reserve(r);
  if(before===r.p.booked)return;
  sound(r.p.booked?'book':'tap');
  toast(r.p.booked?'已预约 · '+f.s.name:'取消停靠',1);
}
click('audio',()=>{
  profile.sound=!profile.sound;unlock(profile.sound);audioIcon();save();sound('tap');
});
click('guide',()=>mode('help'));click('closeGuide',()=>mode('home'));
click('start',()=>launch());click('pauseBtn',pause);click('resume',resume);
click('retry',()=>launch(true));click('exit',home);click('again',()=>launch(true));
click('endShop',openGarage);click('endHome',home);click('toGarage',openGarage);
click('leave',home);click('next',()=>browse(1));click('prev',()=>browse(-1));click('equip',buy);
for(const [id,fn] of [['left',()=>lane(-1)],['right',()=>lane(1)],['stop',stop]]){
  $(id).onpointerdown=e=>{e.preventDefault();fn()};
  $(id).onclick=e=>{if(e.detail===0)fn()};
}
canvas.onpointerdown=e=>{
  if(view!=='run'&&view!=='garage')return;
  drag={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  const dx=e.clientX-drag.x;
  if(view==='garage'){angle=clamp(angle-dx*.009,1.13,2.66);drag.x=e.clientX}
  if(view==='run'&&Math.abs(dx)>Math.max(32,innerWidth*.078)&&Math.abs(dx)>Math.abs(e.clientY-drag.y)){
    lane(Math.sign(dx));drag.x=e.clientX;drag.y=e.clientY;
  }
};
canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
window.addEventListener('keydown',e=>{
  if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
  const k=e.code;
  if(k==='ArrowLeft'||k==='KeyA')lane(-1);
  else if(k==='ArrowRight'||k==='KeyD')lane(1);
  else if(k==='Space'||k==='Enter'){
    if(view==='run')stop();
    else if(view==='home')$('start').click();
    else if(view==='result')$('again').click();
    else if(view==='pause')$('resume').click();
    else if(view==='help')$('closeGuide').click();
    else if(view==='garage')$('equip').click();
  }else if(k==='Escape'||k==='KeyP'){
    if(view==='run')pause();else if(view==='pause')resume();
    else if(view==='help')mode('home');else if(view==='garage')home();
  }else return;
  e.preventDefault();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();prevFrame=performance.now()});
canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();lost=true;pause();document.body.dataset.view='loading';
});
canvas.addEventListener('webglcontextrestored',()=>{
  lost=false;resize();mode(view);prevFrame=performance.now();
});

function events(){
  for(const e of r.events){
    if(e.type==='earn'){
      profile.coins+=e.n;save();continue;
    }
    sound(e.type);
    const b=r.p;
    switch(e.type){
      case 'coin':{
        const [x,y]=world.point(b.x,2.93,-b.d-2);
        burst(x,y,'#ffdd24',7);break;
      }
      case 'station':
        world.off=e.down;world.up=e.up;world.dwell=b.wait;
        toast([e.down?'下车 '+e.down+' 人  +'+e.down*8+' 金币':'',e.up?'上车 '+e.up+' 人':''].filter(Boolean).join('  ·  ')||'到达终点',1.65);
        if(e.down){talk('到站啦，谢谢！',1.25);burst(50,51,'#ffdb29',15)}
        break;
      case 'miss':
        talk(e.down?'我要下车呀！':'等等我，我要上车！',2.5);
        toast(e.down&&e.up?'漏停 · 还有人在等车':'错过了 '+r.stops[b.stop-1].name,1.7);break;
      case 'taken':
        toast('乘客被对手接走了',1.7);break;
      case 'boost':toast('极速冲刺！',1.3);break;
      case 'spin':toast('打滑了！',1.4);burst(50,63,'#de74ff',20);break;
      case 'blast':
        toast('炸弹命中 · 对手暂停 2 秒',1.65);
        for(const a of r.cars.slice(1)){
          const [x,y]=world.point(a.x,2.2,-a.d);
          if(a.d>b.d-8&&a.d<b.d+100)burst(x,y,'#ff7630',35);
        }
        break;
    }
  }
  r.events.length=0;
}
function hud(dt){
  const b=r.p,f=info(r);
  toastTime-=dt;talkTime-=dt;
  if(toastTime<=0)put('toast','');
  if(talkTime<=0)put('talk','');
  put('rank',r.rank);put('value',r.coins);put('onboard',b.on.length);put('km',Math.round(b.v*3.6));
  const frac=b.d/route[route.length-1][1]*100+'%',line=$('line');
  line.firstChild.style.width=frac;line.lastChild.style.left=frac;
  for(let i=0;i<route.length;i++)line.children[i+1].classList.toggle('done',b.stop>i);
  let label='停靠',coach='';
  if(b.wait||!f){
    const s=r.stops[b.stop-1];
    put('stationName',s?.name||'晴湾总站');put('dist',b.finished?'终点':'停靠中');
    put('passengerInfo','下车 '+world.off+' 人　上车 '+world.up+' 人');label='已停靠';
  }else{
    put('stationName',f.s.name);put('dist',Math.max(1,Math.ceil(f.d))+' m');
    const msg=f.need?(f.off?f.off+' 人要下车':'无人下车')+'　'+(f.s.n?f.s.n+' 人候车':'无人候车'):'无人上下车 · 可直接通过';
    put('passengerInfo',msg);
    $('passengerInfo').classList.toggle('alert',f.d<113&&f.off>0);
    if(f.d<109&&called!==b.stop&&f.off){
      called=b.stop;talk(f.last?'终点到啦！':'下一站，我要下车！',1.85);sound('book');
    }
    if(f.last)label='终点自停';
    else if(b.booked)label='已预约';
    else if(!f.need)label='可通过';
    if(!profile.games&&b.stop===0&&!b.booked){
      if(r.time<3.8)coach='左右滑动换道，收集金币';
      else if(f.d<107)coach='点右下角停靠，接送乘客';
    }
  }
  const ctl=$('stop');
  ctl.disabled=!!(b.wait||!f||f.last);
  ctl.classList.toggle('booked',b.booked);
  ctl.classList.toggle('urgent',!!(f&&!b.wait&&!f.last&&f.d<112&&f.need&&!b.booked));
  ctl.lastElementChild.textContent=label;
  put('coach',coach);show('speed',!coach);
  const l=r.lights[b.light];
  if(l&&l.d-b.d<92&&l.d>b.d-.25){
    const {state,left}=signal(l,r.time);
    if(state!==lamp){
      if(state==='red'||state==='green'&&lamp==='red')sound(state);
      lamp=state;
    }
    const red=state==='red';
    $('signal').style.setProperty('--light',red?'#ff4d4d':state==='yellow'?'#ffe31a':'#2eff8b');
    put('signal',red?(b.v<.1&&l.d-b.d<1?'红灯等待 ':'前方红灯 ')+left+'s':state==='yellow'?'黄灯 · 注意减速':'绿灯通行');
  }else{put('signal','');lamp=''}
  const [x,y]=world.point(b.x,3.65,-b.d);
  $('talk').style.left=clamp(x,27,73)+'%';
  $('talk').style.top=clamp(y-5,44,61)+'%';
  engine(b.v,true);
}
function burst(x,y,color,n){
  for(let i=0;i<n;i++){
    const a=Math.random()*Math.PI*2,s=50+Math.random()*151;
    particles.push({x:x*innerWidth/100,y:y*innerHeight/100,vx:Math.cos(a)*s,vy:Math.sin(a)*s-63,
      color:i%4?color:'white',time:.35+Math.random()*.38,size:3+Math.random()*5});
  }
}
function fx(delta){
  ctx.clearRect(0,0,effects.width,effects.height);
  if(view==='run'&&r.p.boost&&r.p.v>18){
    ctx.save();ctx.translate(innerWidth*.5,innerHeight*.38);
    ctx.scale(innerWidth,innerHeight);ctx.strokeStyle='rgba(158,245,255,.68)';ctx.lineWidth=.005;
    ctx.beginPath();
    for(let j=0;j<44;j++){
      const x=Math.sin(j*6.68),y=Math.cos(j*6.68),n=.42+(clock*1.87+j*.17)%.31;
      ctx.moveTo(x*n,y*n);ctx.lineTo(x*(n+.12),y*(n+.12));
    }
    ctx.stroke();ctx.restore();
  }
  for(let a of particles){
    a.time-=delta;a.x+=a.vx*delta;a.y+=a.vy*delta;a.vy+=delta*340;
    ctx.save();ctx.globalAlpha=clamp(a.time*4);ctx.translate(a.x,a.y);ctx.rotate(a.time*7);
    ctx.fillStyle=a.color;const u=a.size;
    ctx.beginPath();ctx.moveTo(0,-u*1.54);ctx.lineTo(u*.36,-u*.34);ctx.lineTo(u,0);
    ctx.lineTo(u*.32,u*.38);ctx.lineTo(0,u*1.54);ctx.lineTo(-u*.35,u*.38);ctx.lineTo(-u,0);ctx.lineTo(-u*.34,-u*.31);ctx.fill();ctx.restore();
  }
  particles=particles.filter(a=>a.time>0);
}
function resize(){
  world.resize();world.needsFrame=true;effects.width=innerWidth;effects.height=innerHeight;
}
window.addEventListener('resize',resize);
function frame(now){
  requestAnimationFrame(frame);
  const raw=Math.max(0,(now-prevFrame)/1000),dt=Math.min(.1,raw);prevFrame=now;
  if(document.hidden||lost)return;
  if(view==='pause'||view==='result'){
    if(world.needsFrame){world.draw(r,clock,'run',1,angle,0);world.needsFrame=false}
    return;
  }
  clock+=dt;
  if(view==='launch'&&clock>=2.77){
    phase=clamp(phase+dt/1.31);
    if(phase>.76)put('goWord','发车！');
    if(phase===1){mode('run');sound('go')}
  }
  if(view==='run'){
    carry+=dt;
    while(carry>=1/60&&!r.ended){
      step(r,1/60);carry-=1/60;
      if(r.events.length)events();
    }
    if(r.ended){finish();ctx.clearRect(0,0,effects.width,effects.height);return}
    hud(dt);
    if(raw>.038)slow++;
    if(++frameCount>=100){
      if(slow>57&&world.quality>.61){world.quality*=.78;resize()}
      slow=frameCount=0;
    }
  }
  if(view==='garage'&&!drag)angle=clamp(angle+Math.cos(clock*.97)*dt*.065,1.13,2.66);
  world.draw(r,clock,view==='launch'&&!phase?'home':view,phase,angle,dt);
  fx(dt);
}
audioIcon();save();resize();home();requestAnimationFrame(frame);
