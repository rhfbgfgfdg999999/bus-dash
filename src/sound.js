let ctx,master,motor;
export function unlock(active){
  try{
    if(!ctx){
      ctx=new (window.AudioContext||window.webkitAudioContext)();
      master=ctx.createGain();master.connect(ctx.destination);
      const osc=ctx.createOscillator(),amp=ctx.createGain();
      amp.gain.value=0;osc.type='triangle';osc.connect(amp);amp.connect(master);osc.start();
      motor={osc,amp};
    }
    master.gain.value=active?.46:0;
    if(active)ctx.resume();
  }catch{}
}
export function engine(v,play){
  if(!ctx||!motor)return;
  motor.osc.frequency.setTargetAtTime(43+2*v,ctx.currentTime,.12);
  motor.amp.gain.setTargetAtTime(play?.042+v*.002:0,ctx.currentTime,.08);
}
const sounds={
  tap:[525],coin:[1050,1575],station:[784,988,1175],miss:[460,380,290],
  taken:[520,390],boost:[370,555,740,1109,1480],spin:[698,622,550,392,310,262,196],
  blast:[141,90,62,36],go:[392,523,659,784,1047],book:[990,755],
  red:[659,494],green:[660,950],win:[523,659,784,1046,784,1046,1318,1568]
};
export function sound(type){
  if(!ctx||!master?.gain.value)return;
  const speed=type==='coin'?.054:type==='win'?.121:type==='spin'?.128:.092;
  sounds[type]?.forEach((note,i)=>{
    const a=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*speed;
    a.type=type==='blast'?'sawtooth':type==='spin'?'triangle':'sine';
    a.frequency.value=note;
    if(type==='boost'||type==='spin'||type==='blast')a.frequency.exponentialRampToValueAtTime(note*(type==='boost'?1.7:.5),t+.135);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(type==='blast'?.19:.24,t+.012);
    g.gain.exponentialRampToValueAtTime(.0001,t+.29);
    a.connect(g);g.connect(master);a.start(t);a.stop(t+.31);
  });
}
