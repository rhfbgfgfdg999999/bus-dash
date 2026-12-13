import * as T from 'three';
import { Model,group,shadow,sign,PI,TAU,canvasMap } from './models.js';
const ivory=0xfff8de,steel=0x344775,blue=0x008bc7,sky=0x45dffc;
const wall=[0xffc079,0xffe6ab,0x8ee6e2,0xff8d79,0xffe7d6,0xa3d3fd];
const awnings=[0xf34546,0x00afad,0xff9c21,0xff613f,0x039dd1,0xeb696c];
function tree(m,x,z,palm){
  m.tube(0x97a79d,x,.222,z,1.18,.21,1.18);
  m.tube(0x6aac48,x,.333,z,1.049,.046,1.049);
  m.tube(0x955338,x,1.91,z,.29,3.4,.29);
  if(palm){
    for(let i=0;i<9;i++){
      let a=i*TAU/9,s=Math.sin(a),c=Math.cos(a),h=i%2;
      m.gem(h?0x6fce42:0x36ba66,x+s*.87,3.85+h*.273,z+c*.87,.91,.37,2.51,0,h?-.4:-.012,a);
      m.gem(h?0x339e40:0x159664,x+s*1.72,3.49+h*.64,z+c*1.72,.654,.236,1.26,0,.65,a);
    }
    for(let i=-1;i<2;i++)m.gem(0xe18029,x+.231*i,3.45,z+.179,.396,.491,.395);
  }else{
    m.gem(0x1da35c,x,3.054,z,2.62,2.718,2.616);
    m.gem(0x76d448,x-.39,3.76,z+.3,2.357,2.17,2.195);
    m.gem(0xb3e744,x+.366,4.02,z-.26,1.82,1.76,1.651);
  }
}
function barrier(m,x,len,z){
  for(let h of [.48,1.01])m.box(ivory,x,h,z,.102,.112,len);
  m.box(blue,x,1.103,z,.13,.06,len);
  for(let j=0;j<len;j+=3)m.box(ivory,x,.614,z-len/2+j,.142,1.08,.142);
}
export function block(seed){
  const root=group(),m=new Model(),home=seed===0;
  // 24-metre road sections with dashed dividers and a promenade.
  for(let i=0;i<4;i++){
    const z=-9+6*i;
    m.box(0x56657e,0,-.186,z,12.16,.37,6.008);
    for(let s of [-1,1]){
      m.box(0xfaf9ee,s*1.925,.004,z,.131,.009,3.26);
      m.box(0xfff1c7,s*5.83,.004,z,.12,.011,6.01);
      m.box(0xeae6d7,s*8.49,.073,z,4.89,.164,5.987);
      m.box(0xffc547,s*6.75,.166,z,.324,.022,5.96);
      m.box(0xffef98,s*6.74,.179,z,.047,.016,5.96);
      for(let j=0;j<3;j++)m.box(j===1?0xfff4dd:0xcfd9de,s*6.068,.115,z-2+2*j,.214,.216,1.996);
    }
  }
  barrier(m,-8.95,24,0);
  if(home)m.box(0xeee9df,17.36,.061,0,13,.17,24);
  m.box(0xffdf98,-11,-.18,0,4,.31,24);
  m.box(0x8ef7ee,-14,-.335,0,3,.083,24);
  for(let j=0;j<8;j++){
    const x=-14.9-((seed*25+j*7)%31);
    m.box(j%2?0xcbffff:0x75efff,x,-.365,j*3-11,.92+(j%3)*.637,.034,.155);
  }
  for(let i=-1;i<2;i+=2){
    const z=i*6+1.4;
    if(!home){
      tree(m,8.93,z,seed%3===1);
      shadow(root,8.53,.185,z+.23,4.89,3.5);
    }
    if(i===1||seed%3===2){
      tree(m,-7.71,z,true);shadow(root,-7.66,.185,z+.23,4.23,4.68);
    }
    if(home)continue;
    const j=(seed+(i+1)*2)%6,w=11.8,h=5.96+(j%3)*2.81;
    m.box(wall[j],15.55,h/2,i*6,9.52,h,w);
    m.box(ivory,15.45,h,i*6,10.19,.48,w+.14);
    m.box(0x27789c,10.74,1.605,i*6,.17,2.83,9.68);
    for(let k=-2;k<3;k++){
      m.box(0xfffbee,10.597,1.677,i*6+k*2,.196,2.96,.147);
      for(let y=4.49;y<h-.76;y+=2.81){
        m.box(0xfff8e6,10.689,y,i*6+k*2,.23,1.8,1.38);
        m.box(0x4c96c1,10.56,y,i*6+k*2,.1,1.54,1.17);
        m.box(0x7dd6ef,10.49,y-.44,i*6+k*2,.066,.596,1.17);
        m.box(ivory,10.46,y-.89,i*6+k*2,.435,.136,1.587);
      }
    }
    for(let k=-7;k<=7;k++){
      m.box(k%2?ivory:awnings[j],10.01,3.27,i*6+k*.682,1.696,.148,.681,.217);
      m.box(k%2?ivory:awnings[j],9.224,2.962,i*6+k*.682,.112,.359,.681);
    }
    if(!home||i>0){
      m.box(0xc67244,9.34,.442,i*6+2.18,.796,.501,2.242);
      m.box(0x38a755,9.34,.808,i*6+2.18,.95,.52,2.35);
      for(let j=0;j<6;j++)m.gem(j%2?0xff5054:0xffd842,9.13,1.078,i*6+1.34+.31*j,.318,.312,.345);
    }
  }
  if(seed%2===0){
    const z=home?9:-10;
    m.tube(steel,-6.41,2.968,z,.107,5.691,.107);
    m.box(steel,-5.63,5.742,z,1.643,.125,.115);
    m.box(ivory,-4.861,5.665,z,1.016,.157,.434);
    m.box(blue,-6.329,4.221,z,.07,1.731,.825);
    for(let i=-1;i<=1;i++)m.box(0xffde59,-6.267,4.21+i*.366,z,.06,.116,.691,0,.45);
  }
  m.mesh(root);return root;
}

export function platform(){
  const root=group(),m=new Model();
  m.box(0xa6bccc,8.68,.23,.62,2.92,.164,7.72);
  m.round(0x027a90,8.69,2.85,.62,2.93,.25,7.767,.11);
  m.round(0x27e6ba,8.69,3.036,.62,3.02,.187,7.935,.084);
  for(let z of [-2.88,.64,4.14]){
    m.tube(steel,9.81,1.55,z,.144,2.84,.144);
    m.tube(steel,7.59,1.55,z,.144,2.84,.144);
  }
  m.box(0x9bddde,9.86,1.76,.64,.101,1.954,7.19);
  m.box(ivory,9.79,1.54,.64,.1,.13,7.19);
  m.box(0xff9841,9.11,.79,.64,.76,.129,5.67);
  for(let z of [-1.39,2.79])m.box(steel,9.11,.551,z,.46,.476,.141);
  m.tube(steel,6.414,1.708,-3.58,.116,3.15,.116);
  m.tube(steel,6.414,.311,-3.58,.441,.343,.441);
  m.round(ivory,6.414,3.26,-3.58,1.53,1.27,.17,.084);
  m.round(blue,6.414,3.26,-3.48,1.41,1.15,.101,.05);
  m.box(ivory,6.414,3.33,-3.41,.969,.636,.104);
  m.box(blue,6.414,3.434,-3.346,.774,.264,.067);
  for(let s of [-1,1])m.box(navyColor,6.414+s*.322,2.99,-3.41,.155,.193,.088);
  m.box(0xffd84d,5.713,.02,0,.208,.018,16);
  for(let i=-4;i<=4;i++)m.box(0xffd849,4.177,.015,i*2,2.41,.018,.17,0,0,.511);
  m.mesh(root);
  sign(root,'BUS','#073e6e','#ffda37',6.416,2.308,-3.58,1.35,.509);
  return root;
}
const navyColor=0x143357;
export function lightModel(){
  const root=group(),m=new Model();
  for(let s of [-1,1]){
    m.tube(steel,s*6.37,2.838,-2,.159,5.565,.159);
    m.tube(0xffbe27,s*6.37,.8,-2,.29,1.366,.29);
    for(let x of [1.925,3.85])m.box(ivory,s*x,.016,0,1.91,.02,.391);
  }
  m.box(steel,0,5.529,-2,12.974,.195,.195);
  m.round(0x142748,0,5.153,-1.816,3.193,1.275,.466,.181);
  for(let x=-5.25;x<5.9;x+=1.05)m.box(ivory,x,.02,-2.713,.65,.022,3.31);
  const lamps=[];
  for(let j=0;j<3;j++){
    m.tube(0x475972,j-1,5.15,-1.519,.858,.155,.858,0,PI/2);
    const a=new T.Mesh(new T.CircleGeometry(.357,20),new T.MeshBasicMaterial());
    a.position.set(j-1,5.15,-1.423);root.add(a);lamps.push(a);
  }
  m.mesh(root);return {root,lamps};
}
function lighthouse(m,x,z){
  m.gem(0x65b952,x,-.915,z,19,4.7,16);
  for(let j=0;j<4;j++)m.tube(j%2?ivory:0xfa5345,x,1.83+2*j,z,3.639-j*.246,2.04,3.639-j*.246);
  m.tube(steel,x,8.88,z,3.65,.43,3.65);
  m.tube(0xffe784,x,9.78,z,2.052,1.84,2.052);
  m.cone(0xf83b37,x,11.34,z,3.814,1.63,3.814);
  m.tube(steel,x,12.38,z,.14,1.631,.14);
  m.box(0xfb3f39,x-.668,12.79,z,1.457,.756,.135);
}
export function seaside(){
  const root=group(),m=new Model();
  m.box(0x1cc9e3,-12,-.57,0,630,.362,640);
  for(let i=-5;i<6;i++){
    const x=-63-(i*i*11%37),z=i*28;
    m.gem(0x60bbad,x,-3,z,39,18+(i*i*7%15),53);
    m.gem(0x87d984,x+8,-3,z+7,32,17+(i*i*7%11),38);
    const xx=x*.48;
    m.box(ivory,xx,.204,z,1.839,.948,5.313);
    m.box(0xf94c33,xx,.426,z,1.879,.193,5.42);
    m.tube(steel,xx,3.76,z,.091,7,.091);
    m.cone(i%2?0xffce45:ivory,xx,3.93,z+1.214,.139,5.835,3.64,0,.304);
  }
  lighthouse(m,-28,19.7);
  lighthouse(m,-34,-75);
  // Coastal skyline
  for(let i=-7;i<=7;i++){
    const h=(i*i+3)%8*3+5;
    m.box(i%2?0xacdce8:0x81bdde,8*i,h/2,-125+(i*i%5)*4,7.86,h,8.16);
  }
  m.mesh(root);return root;
}
export function skyMap(){
  return canvasMap(512,1024,(c,w,h)=>{
    const sky=c.createLinearGradient(0,0,0,h*.62);
    sky.addColorStop(0,'#37adff');sky.addColorStop(.49,'#81dbff');sky.addColorStop(.84,'#ffeec8');
    sky.addColorStop(1,'#b9effd');c.fillStyle=sky;c.fillRect(0,0,w,h);
    for(const [x,y,r] of [[0,215,56],[95,235,23],[461,119,37],[292,280,37],[406,253,21],[154,95,14]]){
      c.fillStyle='rgba(255,255,255,.87)';c.beginPath();
      c.ellipse(x,y,r*1.78,r*.44,0,0,TAU);
      c.ellipse(x+r*.132,y-r*.266,r*.73,r*.73,0,0,TAU);
      c.ellipse(x+r*.722,y-r*.132,r*.636,r*.565,0,0,TAU);c.fill();
    }
  });
}

export function pickup(type){
  const g=group(),m=new Model();
  if(type==='coin'){
    m.tube(0xff9900,0,0,0,1.206,.243,1.206,0,PI/2);
    for(let s of [-1,1]){
      m.tube(0xffeb42,0,0,.14*s,1.178,.07,1.178,0,PI/2);
      m.tube(0xffb208,0,0,.183*s,.93,.041,.93,0,PI/2);
      m.box(0xffed62,0,0,.21*s,.288,.491,.072,.04);
      m.box(0xffed62,0,.05,.21*s,.467,.112,.076,.04);
    }
  }else if(type==='boost'){
    m.round(0x01baff,0,0,0,1.82,1.86,.65,.318);
    m.round(0x005bde,0,0,.234,1.57,1.61,.372,.182);
    for(let y of [-.287,.257])for(let s of [-1,1])m.round(0xbeffff,s*.267,y,.474,.729,.263,.14,.065,-s*.56);
  }else if(type==='blast'){
    m.ball(0xff5c22,0,-.058,0,1.79,1.79,1.79);
    m.ball(0x26254a,0,-.06,.195,1.629,1.629,1.626);
    m.tube(0x251c3d,0,.771,0,.598,.285,.598);
    m.tube(0xff9529,.088,1.001,0,.128,.399,.128,-.49);
    m.gem(0xffed30,.188,1.209,0,.443,.439,.477);
    for(let s of [-1,1])m.box(0xff4a37,s*.283,-.01,.973,.377,.121,.069,s*.45);
  }else{
    m.round(0xb631fc,0,0,0,1.58,1.58,.643,.25,PI/4);
    for(let j=0;j<28;j++){
      const t=j*.346,r=.055+.0241*j;
      m.box(0xffe8ff,Math.cos(t)*r,Math.sin(t)*r,.342,.129,.133+r*.29,.061,t);
    }
  }
  m.mesh(g);return g;
}

export function goalGate(){
  const root=group(),m=new Model();
  for(let k of [-1,1]){
    m.box(0x0c3992,k*6.17,3,0,.37,6,.79);
    m.box(0xfec000,k*6.17,1.12,0,.594,2.24,1.02);
    for(let j=0;j<4;j++)m.box(0x093e80,k*6.17,.45+j*.432,.53,.604,.192,.142);
  }
  m.round(0xffb21e,0,6.08,0,13.36,1.81,1.046,.368);
  m.round(0x1351a5,0,6.08,.394,12.917,1.52,.491,.208);
  for(let i=-12;i<12;i++){
    for(let j=0;j<3;j++){
      const col=(j+i)%2?0xffffff:0x151c38;
      m.box(col,i*.493+.246,.035,-.63+j*.493,.494,.021,.494);
      if(i< -6||i>=6)m.box(col,i*.493+.246,5.61+j*.493,.493,.492,.045,.654);
    }
  }
  m.mesh(root);
  sign(root,'终 点  FINISH','#fff8cc','#f54827',0,6.08,.671,5.83,1.47);
  return root;
}
