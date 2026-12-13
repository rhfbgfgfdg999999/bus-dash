// All distances are in metres. The simulation does not depend on the renderer.
export const LANE = 3.85;
export const skins = [
  ['橘子汽水',0,0xffa312,0xff5a15,0xfff7d9,'01'],
  ['薄荷海盐',88,0x21debc,0x027ea7,0xf3fff3,'02'],
  ['草莓奶昔',148,0xff7fab,0xef3268,0xffefde,'03'],
  ['星光快线',228,0x8866f8,0x422abe,0xffdd49,'07'],
  ['赤焰赛车',328,0xff4534,0xb50f31,0x262e52,'66'],
  ['午夜极光',488,0x27345d,0x121937,0x40ffe6,'99']
];
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b));
export const smooth=x=>(x=clamp(x),x*x*(3-2*x));
export const mix=(a,b,t)=>a+(b-a)*t;
export const route = [
  ['椰风路',171,5],['帆船港',417,6],['彩虹街',675,4],['蓝湾公园',954,7],
  ['云朵广场',1215,5],['灯塔路',1496,6],['晴湾总站',1750,0]
];
export const signal=(light,time)=>{
  const t=(time+light.offset)%10;
  return {state:t<3?'red':t<8.7?'green':'yellow',left:Math.ceil(t<3?3-t:10-t)};
};
export function bus(id,skin,lane,d){
  return {id,skin,lane,x:lane*LANE,d,v:0,stop:0,light:0,wait:0,boost:0,spin:0,stun:0,
    on:[],finished:false,turn:0,braking:false,door:0,rank:0};
}
export function newRace(skin=0,random=Math.random){
  const p=bus(0,skin,1,0);
  p.on=[0];
  const race={p,cars:[p,bus(1,2,-1,3),bus(2,1,0,8)],time:0,coins:0,served:0,missed:0,won:0,rank:1,
    stops:route.map(([name,d,n])=>({name,d,n,owner:-1})),events:[],ended:false,finished:0,items:[],
    lights:[306,820,1360,1630].map((d,i)=>({d,offset:[4.8,1.9,7,6][i]}))};
  race.cars.slice(1).forEach((b,i)=>{
    b.pace=route.map((_,k)=> k===0 ? [18.5,18.8][i] : 17.8+random()*4.3);
    b.on=[i+1];
  });
  const put=(d,lane,type)=>race.items.push({d,lane,type,hit:false});
  const line=(d,l,n=4)=>{for(let j=0;j<n;j++)put(d+j*6,l,'coin')};
  line(23,1); put(60,0,'boost'); line(80,0,5); put(99,-1,'spin'); put(121,1,'blast');
  for(let i=0;i<route.length-1;i++){
    const base=route[i][1],len=route[i+1][1]-base;
    const a=Math.floor(random()*3)-1,b=(a+2)%3-1,c=-a-b;
    line(base+22,1); put(base+42,0,i%2?'blast':'boost');
    line(base+61,a); put(base+75,b,'spin'); put(base+91,c,i%2?'boost':'blast');
    line(base+114,b,5); put(base+143,c,'spin');
    put(base+len-81,a,'boost'); line(base+len-63,a); put(base+len-40,b,'blast');
  }
  return race;
}
export function info(r){
  const p=r.p, s=r.stops[p.stop];
  if(!s)return null;
  const off=p.on.filter(k=>k===p.stop).length;
  return {s,off,d:s.d-p.d,last:p.stop===r.stops.length-1,need:!!(off+s.n)};
}
// Lane choice is the player's only driving input. Re-evaluate as queues change.
export function willStop(b,s){
  return b.stop===route.length-1 ||
    ((b.id!==0||b.lane===1)&&(s.n>0||b.on.includes(b.stop)));
}
export function changeLane(r,dir){
  const b=r.p;
  if(b.spin||b.stun||b.finished||b.wait)return;
  if(b.stop===route.length-1&&r.stops[b.stop].d-b.d<55)return;
  b.lane=clamp(b.lane+Math.sign(dir),-1,1);
}
function give(r,n){
  r.coins+=n;
  r.events.push({type:'earn',n});
}
function arrive(r,b,s){
  const serve=willStop(b,s);
  const k=b.stop++,last=k===route.length-1;
  const down=b.on.filter(x=>x===k).length;
  const up=s.n;
  b.on=b.on.filter(x=>x!==k);
  if(!serve){
    if(b.id===0&&(down||up)){
      r.missed++;
      r.events.push({type:'miss',down,up});
    }
    return;
  }
  if(down+up||last){
    b.wait=last?2.25:1.28+Math.min(0.78,(down+up)*0.095);
    b.d=s.d;
    b.v=0;
    if(up){
      s.owner=b.id;
      s.n=0;
      for(let j=0;j<up;j++)b.on.push(Math.min(route.length-1,k+1+(j+b.id+k)%3));
    }
    if(b.id===0){
      r.served+=down;
      if(up)r.won++;
      if(down)give(r,down*8);
      r.events.push({type:'station',up,down,k});
    }else if(up&&r.p.stop===k){
      r.events.push({type:'taken',id:b.id,k});
    }
  }
  if(last){
    b.finished=true;
    b.rank=++r.finished;
    if(!b.id){r.bonus=[0,60,35,20][b.rank];give(r,r.bonus)}
  }
}
function move(r,b,dt){
  const user=b.id===0;
  b.door=clamp(b.door+dt*(b.wait>0.28?4:-4));
  b.boost=Math.max(0,b.boost-dt);
  b.stun=Math.max(0,b.stun-dt);
  b.spin=Math.max(0,b.spin-dt);
  b.wait=Math.max(0,b.wait-dt);
  b.braking=false;
  if(b.finished||b.wait||b.stun||b.spin){
    b.v=0; b.turn*=0.87;
    if(user&&b.finished&&!b.wait)r.ended=true;
    return;
  }
  const k=b.stop,s=r.stops[k],dist=s.d-b.d;
  const mustStop=willStop(b,s);
  if(user&&k===route.length-1&&dist<55)b.lane=1;
  let speed=user?(b.boost?34:20.5):b.pace[k];
  let until=mustStop?dist:Infinity;
  const light=r.lights[b.light];
  if(light){
    const gap=light.d-b.d;
    const state=signal(light,r.time).state;
    if(gap<0||((state==='yellow'||state==='green')&&gap<b.v*0.56+0.35)) b.light++;
    else if(state==='red'||(state==='yellow'&&gap<30))until=Math.min(until,gap);
  }
  if(until<speed*speed/21){
    speed=Math.sqrt(Math.max(0,until)*21);
    b.braking=true;
  }
  if(!user&&Math.abs(r.p.d-b.d)<19&&b.lane===r.p.lane){
    const other=r.cars[3-b.id];
    b.lane=[-1,0,1].filter(l=>l!==r.p.lane&&l!==other.lane)[0];
  }
  const dx=(b.lane*LANE-b.x)*(1-Math.exp(-dt*(user?8:4)));
  b.x+=dx;
  // Allow a last-moment swipe to finish pulling in before the doors open.
  if(user&&mustStop&&dist<1&&Math.abs(b.x-LANE)>.16)speed=0;
  b.turn=mix(b.turn,clamp(dx/dt*0.009,-0.14,0.14),1-Math.exp(-dt*11));
  b.v=Math.min(speed,b.v+dt*(b.boost?22:12));
  const old=b.d;
  b.d+=Math.min(Math.max(until,0),b.v*dt);
  if(user){
    for(const item of r.items){
      if(item.hit||item.d<old-1.5||item.d>b.d+2.3||Math.abs(item.lane*LANE-b.x)>1.54)continue;
      item.hit=true;
      if(item.type==='coin')give(r,1);
      if(item.type==='boost')b.boost=3.6;
      if(item.type==='spin'){b.spin=1.48;b.v=0;b.boost=0}
      if(item.type==='blast'){
        const targets=r.cars.slice(1).filter(a=>!a.finished);
        targets.forEach(a=>{a.stun=2.1;a.v=0});
      }
      r.events.push({type:item.type});
    }
  }
  if(b.d>=s.d-0.001)arrive(r,b,s);
}
export function step(r,dt){
  r.time+=dt;
  // Resolve arrivals in crossing-time order, including two vehicles in the same frame.
  const order=r.cars.slice().sort((a,b)=>{
    const eta=q=>q.finished?Infinity:(r.stops[q.stop].d-q.d)/Math.max(.01,q.v);
    return eta(a)-eta(b);
  });
  for(const b of order)move(r,b,dt);
  r.rank=r.p.rank||1+r.cars.filter(b=>b.d>r.p.d).length;
}
