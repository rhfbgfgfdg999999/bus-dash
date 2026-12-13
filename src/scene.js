import * as T from 'three';
import {PI,TAU,group,vehicle,passenger,walk,sign,shadow} from './models.js';
import {LANE,route,willStop,signal,mix,smooth,clamp} from './race.js';
import {goalGate,block,platform,lightModel,pickup,seaside,skyMap} from './world.js';

export class Scene {
  constructor(canvas){
    this.renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance'});
    this.scene=new T.Scene();
    this.scene.background=skyMap();
    this.scene.fog=new T.Fog(0xbbeaf6,32,129);
    this.camera=new T.PerspectiveCamera(57,1,.12,222);
    this.pan=0;
    const hemi=new T.HemisphereLight(0xfffaff,0xffefed,2.15);
    const sun=new T.DirectionalLight(0xfff2dd,2.17);
    sun.position.set(7,10,-5);
    const rim=new T.DirectionalLight(0xa5e4ff,.72);
    rim.position.set(-4,3,8);
    this.scene.add(hemi,sun,rim);
    this.blocks=Array.from({length:8},(_,i)=>block(i));
    this.blocks.forEach(a=>this.scene.add(a));
    this.sea=seaside();this.scene.add(this.sea);
    this.vehicles=new Map();
    this.cars=[0,2,1].map(s=>vehicle(s));
    this.cars.forEach(a=>this.scene.add(a.base));this.vehicles.set(0,this.cars[0]);
    this.hero=passenger(0);this.scene.add(this.hero.root);
    this.guests=Array.from({length:16},(_,i)=>passenger(i+1));
    this.guests.forEach(a=>this.scene.add(a.root));
    this.stop=platform();this.scene.add(this.stop);
    this.stops=route.map(([n])=>sign(this.stop,n,'#ffffff','#037899',7.297,2.449,-2.951,2.632,.756));
    this.gate=goalGate();this.gate.position.z=-route[route.length-1][1]-3.5;this.scene.add(this.gate);
    this.light=lightModel();this.scene.add(this.light.root);
    this.items={};
    for(let type of ['coin','boost','spin','blast']){
      const base=pickup(type);
      this.items[type]=Array.from({length:type==='coin'?20:5},()=>{
        const root=group(this.scene),model=base.clone();
        root.add(model);shadow(root,0,.029,0,1.474,1.094);
        return {root,model};
      });
    }
    this.tip=new T.Vector3();
    this.quality=1;this.resize();
  }
  resize(){
    const c=this.renderer.domElement,w=c.clientWidth,h=c.clientHeight;
    this.camera.aspect=w/h;
    this.renderer.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(1850000/(w*h)))*this.quality);
    this.renderer.setSize(w,h,false);
  }
  skin(id){
    if(this.cars[0].id===id)return;
    this.cars[0].base.visible=false;
    if(!this.vehicles.has(id)){
      const v=vehicle(id);this.vehicles.set(id,v);this.scene.add(v.base);
    }
    this.cars[0]=this.vehicles.get(id);
    this.cars[0].base.visible=true;
  }
  point(x,y,z){
    this.tip.set(x,y,z).project(this.camera);
    return [(this.tip.x+1)*50,(1-this.tip.y)*50];
  }
  draw(r,t,view,phase,angle,dt){
    const home=view==='home'||view==='garage'||view==='help',garage=view==='garage';
    const fly=home?0:view==='launch'?smooth(phase):1;
    const camera=this.camera,p=r.p,d=p.d;
    const aspect=camera.aspect;
    const art=clamp((aspect-.56)/.84);
    const startAngle=garage?angle:2.345+.038*Math.sin(t*.7);
    const startRadius=clamp(6.04/aspect,9.82,14.7)*(garage?1.135:1);
    const fov=clamp(62+(0.48-aspect)*42,47,69);
    const theta=mix(startAngle,0,fly);
    const radius=mix(startRadius,14.54,fly)-Math.sin(PI*fly)*4.4;
    const dock=r.stops.find(st=>Math.abs(st.d-d)<32);
    const near=dock&&p.x>2&&(p.wait||p.finished||(dock===r.stops[p.stop]&&willStop(p,dock)));
    const targetPan=near?2.53*smooth((32-Math.abs(dock.d-d))/27):0;
    if(!fly)this.pan=0;
    this.pan=mix(this.pan,targetPan,1-Math.exp(-dt*(near?4.3:2.5)));
    const aim=mix(4.128-(garage?.278:0),p.x*.56+this.pan,fly);
    const camX=mix(aim,p.x*.7+this.pan,fly)+Math.sin(theta)*radius;
    const y=mix(3.31+art*.29+(garage?.53:0),8.27,fly)+Math.sin(PI*fly)*5;
    const z=Math.cos(theta)*radius-d+mix(-.48,0,fly);
    camera.fov=mix(clamp(57-art*9,43,57),fov+(p.boost>0?Math.min(4,p.boost*6):0),fly);
    camera.position.set(camX,y,z);
    const pitch=mix(Math.atan2(y-(garage?1.18:1.69+art*.099),startRadius),.216+art*.049,fly)+Math.sin(PI*fly)*.438;
    const lookX=aim;
    const lookZ=-d-mix(.48,0,fly)-fly*8;
    camera.lookAt(lookX,y-Math.hypot(camX-lookX,z-lookZ)*Math.tan(pitch),lookZ);
    camera.rotation.z-=p.turn*.093*fly;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    // Stream the street through a fixed-size pool. Only the nearest platforms are detailed.
    const base=Math.round(d/24);
    for(let j=0;j<8;j++){
      const k=home||fly<1?j-3:base+j-1;
      const part=this.blocks[(k+8)%8];
      part.position.z=-k*24;
      part.visible=k*24-d<141;
    }
    this.sea.position.z=-d*.973;
    this.gate.visible=d>route[route.length-1][1]-123;
    const arrive=smooth((t-.3)/2.17);
    const person=this.hero;
    person.root.visible=home&&!garage&&arrive<.985;
    if(person.root.visible){
      const turn=smooth((arrive-.39)*2.5);
      person.root.position.set(mix(7.91,4.824,arrive),.169+smooth((arrive-.71)*4)*.507,mix(-.15,-1.96,smooth(arrive*1.234)));
      person.root.rotation.y=mix(-2.29,-1.57,turn);
      walk(person,t,arrive>.002?1:0);
    }
    for(let j=0;j<3;j++){
      const b=r.cars[j],v=this.cars[j],gap=b.d-d;
      v.base.visible=!j||(fly>.56&&gap>-11&&gap<124);
      if(!v.base.visible)continue;
      v.base.position.set(b.x,0,-b.d);
      const spin=b.spin?smooth(b.spin/1.48)*TAU:b.stun?smooth(b.stun/2.1)*TAU:0;
      v.g.rotation.set(b.braking?-.028:0,spin-b.turn,-b.turn*.32+(b.stun?.26*Math.sin(b.stun*8):0));
      v.g.position.y=.014*Math.sin(t*6)+(b.stun?Math.abs(Math.sin(b.stun*5.95))*.79:0);
      v.stop.visible=b.braking||b.wait>0;
      v.streams.visible=b.boost>.01&&b.v>4;
      v.streams.scale.z=1+.25*Math.cos(t*37);
      const door=(home&&!garage)?1-smooth((t-2.408)/.365):b.door;
      v.doors[0].position.z=-2.174-.462*door;v.doors[1].position.z=-1.682+.462*door;
    }
    let si=Math.max(0,r.stops.findIndex(s=>s.d>d-14));
    const station=r.stops[si],show=fly>.54&&station.d-d<125&&station.d>d-14;
    this.stop.visible=show;
    this.stop.position.z=-station.d;
    this.stops.forEach((a,i)=>a.visible=i===si);
    const at=Math.abs(station.d-d)<.12&&p.wait>0;
    const exiting=at?this.off||0:0,entering=at?this.up||0:0;
    for(let i=0;i<this.guests.length;i++){
      const a=this.guests[i],leaving=i<exiting,ii=leaving?i:i-exiting;
      const board=at&&ii>=0&&ii<entering;
      const n=at?entering:station.n;
      a.root.visible=show&&(leaving||ii<n);
      if(!a.root.visible)continue;
      const anim=at?clamp(((this.dwell-p.wait)-ii*.082-.13)/Math.max(.55,this.dwell-.84)):0;
      const z=-2.034+ii*.813;
      const dx=leaving?mix(5.04,8.72,anim):mix(6.58+(ii%2)*.41,4.88,anim);
      a.root.position.set(dx,.185+Math.max(0,1-(dx-5.11)*1.44)*.5,-station.d+(leaving?-1.954-anim*(1.1+.39*ii):mix(z,-1.916,anim)));
      a.root.rotation.y=leaving?1.971:-1.54-ii*.091;
      if(at&&(anim>=1||leaving&&anim<.03))a.root.visible=false;
      walk(a,t+i,board||leaving?1:0);
    }
    const l=r.lights.find(e=>e.d>d-9);
    this.light.root.visible=!!l&&l.d-d<126;
    if(this.light.root.visible){
      this.light.root.position.z=-l.d;
      const state=signal(l,r.time).state;
      this.light.lamps.forEach((a,i)=>a.material.color.set(state===['red','yellow','green'][i]?[0xff2433,0xffc522,0x36ff7e][i]:0x2b3550));
    }
    const used={coin:0,blast:0,boost:0,spin:0};
    if(!home)for(let item of r.items){
      const gap=item.d-d;
      if(item.hit||gap< -5||gap>113)continue;
      const a=this.items[item.type][used[item.type]++];
      if(!a)continue;
      a.root.visible=true;
      a.root.position.set(item.lane*LANE,0,-item.d);
      a.model.position.y=(item.type==='coin'?1.25:1.51)+Math.sin(t*3.6+item.d*.139)*.16;
      a.model.rotation.y=item.type==='coin'?t*3+item.d*.047:Math.sin(t*3+item.d)*.282;
      a.model.rotation.x=-.19;
    }
    for(const type in this.items)for(let i=used[type];i<this.items[type].length;i++)this.items[type][i].root.visible=false;
    this.renderer.render(this.scene,camera);
  }
}
