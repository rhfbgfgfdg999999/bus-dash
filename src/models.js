import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { skins } from './race.js';

export const PI=Math.PI,TAU=2*PI;
export const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
const geom={},mat=new T.Matrix4(),norm=new T.Matrix3(),vec=new T.Vector3(),color=new T.Color(),q=new T.Quaternion();
const labels=new Map();
export function group(parent,x=0,y=0,z=0){
  const g=new T.Group();
  g.position.set(x,y,z);parent?.add(g);return g;
}
// Batch painted primitives into one indexed mesh to keep mobile draw calls down.
export class Model {
  p=[];n=[];c=[];i=[];
  add(geo,col,x,y,z,w,h,d,rz=0,rx=0,ry=0){
    q.setFromEuler(new T.Euler(rx,ry,rz));
    mat.compose(new T.Vector3(x,y,z),q,new T.Vector3(w,h,d));
    norm.getNormalMatrix(mat);
    const a=geo.attributes,count=a.position.count,off=this.p.length/3;
    color.set(col);
    for(let j=0;j<count;j++){
      vec.fromBufferAttribute(a.position,j).applyMatrix4(mat);
      this.p.push(vec.x,vec.y,vec.z);
      vec.fromBufferAttribute(a.normal,j).applyNormalMatrix(norm);
      this.n.push(vec.x,vec.y,vec.z);
      this.c.push(color.r,color.g,color.b);
    }
    if(geo.index){for(const ix of geo.index.array)this.i.push(ix+off)}
    else for(let j=0;j<count;j++)this.i.push(j+off);
    return this;
  }
  box(...args){return this.add(geom.cube??=new T.BoxGeometry(),...args)}
  round(col,x,y,z,w,h,d,r=.1,rz=0,rx=0,ry=0){
    const key=[w,h,d,r].join('/');
    const g=geom[key]??=new RoundedBoxGeometry(w,h,d,1,r);
    return this.add(g,col,x,y,z,1,1,1,rz,rx,ry);
  }
  ball(...args){return this.add(geom.ball??=new T.SphereGeometry(0.5,12,8),...args)}
  gem(...args){return this.add(geom.gem??=new T.DodecahedronGeometry(.54,0),...args)}
  tube(...args){return this.add(geom.tube??=new T.CylinderGeometry(.5,.5,1,14),...args)}
  cone(...args){return this.add(geom.cone??=new T.CylinderGeometry(.08,.5,1,10),...args)}
  mesh(parent,material=paint){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
    g.setIndex(this.i);
    const mesh=new T.Mesh(g,material);parent?.add(mesh);return mesh;
  }
}
export function canvasMap(w,h,draw){
  const el=document.createElement('canvas');
  el.width=w;el.height=h;draw(el.getContext('2d'),w,h);
  const tex=new T.CanvasTexture(el);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}
const plane=new T.PlaneGeometry(1,1);
export function sign(g,text,fg,bg,x,y,z,w,h,ry=0,rx=0){
  const key=[text,fg,bg,(w/h).toFixed(2)].join('/');
  if(!labels.has(key)){
    const map=canvasMap(Math.round(96*w/h),96,(c,W,H)=>{
      c.fillStyle=bg;c.fillRect(0,0,W,H);c.fillStyle=fg;
      c.font='1000 71px Arial, "Microsoft YaHei", sans-serif';
      c.textAlign='center';c.textBaseline='middle';c.fillText(text,W/2,52,W*.93);
    });
    labels.set(key,new T.MeshBasicMaterial({map,transparent:bg==='transparent',alphaTest:0.2}));
  }
  const plate=new T.Mesh(plane,labels.get(key));
  plate.position.set(x,y,z);plate.rotation.set(rx,ry,0);
  plate.scale.set(w,h,1);g.add(plate);return plate;
}
const shadowMat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvasMap(128,128,(c,W,H)=>{
  const a=c.createRadialGradient(64,64,1,64,64,64);
  a.addColorStop(0,'#0f183de0');a.addColorStop(.64,'#12274996');a.addColorStop(1,'#16345000');
  c.fillStyle=a;c.fillRect(0,0,W,H);
})});
export function shadow(g,x,y,z,w,d){
  const m=new T.Mesh(plane,shadowMat);
  m.scale.set(w,d,1);m.rotation.x=-PI/2;m.position.set(x,y,z);g.add(m);return m;
}
const navy=0x162341,rubber=0x142138,glass=0x214668,glint=0x76c9ed,white=0xfffdf4;
export function vehicle(id){
  const [,cost,body,trim,cream,num]=skins[id],base=group(),g=group(base),m=new Model();
  const windowBlue=id===5?0x18537a:0x235781;
  shadow(base,0,.025,.08,4.45,8.5);
  shadow(base,0,.026,0,3.6,7.6);
  m.round(navy,0,.54,0,2.18,.51,5.41,.2);
  m.round(body,-.15,1.49,0,2.01,2.14,5.51,.23);
  m.round(body,.96,1.49,.61,.39,2.14,4.28,.16);
  m.round(body,.96,1.49,-2.53,.39,2.14,.45,.16);
  m.round(cream,0,2.57,0,2.34,.4,5.5,.195);
  m.round(body,0,2.77,-.12,2.09,.11,5.08,.055);
  m.round(cream,0,2.86,.24,1.48,.16,1.94,.08);
  for(let i=0;i<7;i++)m.box(0x86a1b0,0,2.947,.3+i*.105,1.02,.014,.045);
  for(let s of [-1,1]){
    m.round(trim,s*1.04,2.78,0,.065,.063,4.54,.03);
    const isDoor=s===1;
    const oz=isDoor?.515:0,sz=isDoor?4.03:5.01;
    m.box(cream,s*1.151,1.31,oz,.018,.36,sz);
    m.box(trim,s*1.154,.712,oz,.025,.15,sz);
    m.round(navy,s*1.129,1.94,oz,.096,1.139,sz,.048);
    const count=isDoor?3:4;
    for(let i=0;i<count;i++){
      const z=oz+(i-(count-1)*.5)*sz/count;
      m.round(windowBlue,s*1.174,1.948,z,.042,.9,sz/count-.102,.02);
      m.box(0x316fa0,s*1.197,2.19,z,.012,.34,sz/count-.149);
      m.box(0x5496bc,s*1.202,2.31,z,.012,.061,sz/count-.149);
      m.box(0x92dbec,s*1.206,2.06,z+.24,.012,.52,.052,0,.45);
      m.box(0x5d97c3,s*1.207,2.11,z+.08,.01,.42,.11,0,.45);
    }
    for(const z of [-1.77,1.73]){
      m.tube(navy,s*1.109,.51,z,1.09,.17,1.09,PI/2);
      m.tube(rubber,s*1.168,.49,z,.956,.205,.956,PI/2);
      m.tube(0xc4d3e0,s*1.279,.49,z,.612,.049,.612,PI/2);
      m.tube(0x647792,s*1.31,.49,z,.438,.027,.438,PI/2);
      m.tube(body,s*1.337,.49,z,.245,.048,.245,PI/2);
    }
    for(let i=0;i<3;i++)m.box(trim,s*1.173,1.23,.16+i*.27,.024,.35,.135,0,-.49);
    m.round(navy,s*1.246,2.14,-2.52,.42,.068,.08,.032);
    m.round(trim,s*1.428,1.98,-2.53,.223,.42,.18,.083);
    m.box(0xc9efff,s*1.421,1.987,-2.438,.146,.31,.02);
    // A wraparound destination display, headlamps and rear lights.
    m.round(navy,0,1.967,s*2.715,2.04,1.23,.193,.095);
    m.round(glass,0,1.84,s*2.795,1.89,.844,.082,.04);
    m.box(windowBlue,0,2.04,s*2.84,1.81,.33,.017);
    m.box(0x387da3,0,2.137,s*2.853,1.8,.12,.013);
    for(let k=-1;k<=1;k+=2){
      m.box(0x548db2,k*.596,1.91,s*2.85,.086,.57,.01,.37);
      m.box(0x427ba1,k*.596+.117,1.91,s*2.852,.036,.53,.01,.37);
      m.round(navy,k*.796,.998,s*2.737,.469,.328,.134,.066);
      m.round(s<0?0xfffbcc:0xff3044,k*.796,1.028,s*2.798,.371,.191,.096,.045);
      m.box(s<0?0xffc849:0xff96a0,k*.797,.888,s*2.807,.29,.038,.04);
      m.round(0xffda60,k*.82,2.526,s*2.794,.158,.073,.062,.031);
    }
    m.round(cream,0,.599,s*2.726,2.144,.223,.18,.083);
    m.round(trim,0,.793,s*2.744,1.056,.064,.043,.02);
    m.round(0xffdf44,0,.601,s*2.829,.56,.179,.04,.018);
    sign(g,'BD·'+num,'#182540','#ffdf51',0,.609,s*2.852,.487,.13,s<0?PI:0);
    sign(g,num+'  晴湾环线','#ffdf65','#121932',0,2.411,s*2.821,1.34,.264,s<0?PI:0);
  }
  m.round(navy,0,1.034,-2.743,.709,.178,.074,.036);
  for(let j=0;j<3;j++)m.box(trim,0,.932+j*.092,2.776,.76,.04,.043);
  m.box(glint,0,1.5,-2.846,.041,.17,.018);
  for(const x of [-.45,.45])m.box(navy,x,1.53,-2.846,.56,.042,.02,-.18);
  sign(g,num,id>=3?'#fcfffb':'#fffde4','transparent',0,2.83,-1.66,1.2,1.04,0,-PI/2);
  m.box(navy,.976,1.552,-1.904,.32,1.842,.885);
  m.box(0x7795a1,1.09,.68,-1.945,.35,.128,.87);
  m.mesh(g);
  const doors=[];
  for(let s of [-1,1]){
    const leaf=group(g,1.21,0,-1.928+s*.246);
    const a=new Model();
    a.box(trim,0,1.553,0,.075,1.813,.498);
    a.box(navy,.045,1.637,0,.04,1.58,.405);
    a.box(glass,.067,1.74,0,.026,1.29,.318);
    a.box(0x68aec9,.083,2.17,0,.01,.314,.29);
    a.mesh(leaf);doors.push(leaf);
  }
  const brakes=new Model();
  for(let s of [-1,1])brakes.box(0xffded7,.797*s,1.03,2.853,.295,.127,.028);
  brakes.box(0xff2512,0,2.633,2.759,.857,.078,.042);
  const stop=brakes.mesh(g,new T.MeshBasicMaterial({vertexColors:true}));
  stop.visible=false;
  const streams=group(g,0,.55,2.68);
  const f=new Model();
  for(let s of [-1,1]){
    f.cone(0x1cefff,s*.75,0,.99,.44,2.25,.45,0,PI/2);
    f.cone(white,s*.75,0,.63,.455,1.31,.46,0,PI/2);
  }
  f.mesh(streams,new T.MeshBasicMaterial({vertexColors:true}));streams.visible=false;
  return {base,g,doors,stop,streams,id};
}

export function passenger(i=0){
  const coat=[0xff5434,0x25b7e0,0xffbc24,0x895bf3,0x44d57b,0xff6eab][i%6],
  skin=[0xffc188,0xffcf9f,0xbd7044,0xffc08d][i%4],hair=[0x42263a,0x241d34,0x702e25][i%3];
  const root=group(),top=group(root),a=new Model(),legs=[];
  a.round(coat,0,.708,0,.432,.525,.34,.11);
  a.round(skin,0,1.194,0,.582,.543,.491,.145);
  a.round(hair,0,1.394,-.024,.617,.301,.55,.127);
  a.round(hair,0,1.235,-.16,.61,.385,.261,.107);
  a.round(0x22436c,0,.73,-.222,.37,.432,.206,.069);
  a.box(0xffbd3c,0,.68,-.335,.27,.142,.026);
  for(let s of [-1,1]){
    a.ball(navy,.114*s,1.16,.239,.05,.083,.034);
    a.ball(0xff9176,.183*s,1.10,.223,.075,.034,.035);
    a.round(coat,s*.246,.74,.013,.168,.31,.205,.071,s*.13);
    a.ball(skin,s*.268,.571,.04,.154,.189,.161);
    a.box(navy,s*.151,.803,.165,.049,.283,.036);
    const leg=group(root,.112*s,.536,0),l=new Model();
    l.round(0x29416b,0,-.237,0,.186,.486,.205,.063);
    l.round(white,0,-.45,.047,.21,.164,.299,.05);
    l.mesh(leg);legs.push(leg);
  }
  if(i%3===0){
    a.round(0xffbc15,0,1.524,-.024,.663,.205,.603,.099);
    a.round(0xff9810,0,1.455,.273,.61,.061,.296,.03);
  }else if(i%3===1)a.ball(hair,0,1.54,-.135,.369,.355,.368);
  a.mesh(top);shadow(root,0,.016,0,1.11,.85);
  return {root,top,legs};
}
export function walk(p,t,moving){
  const s=Math.sin(t*13)*moving;
  p.legs[0].rotation.x=s*.61;p.legs[1].rotation.x=-s*.61;
  p.top.position.y=Math.abs(s)*.066+.017*Math.sin(t*4);
}
