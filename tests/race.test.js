import test from 'node:test';
import assert from 'node:assert/strict';
import {newRace,willStop,LANE,step,info,changeLane,signal,route} from '../src/race.js';

function make(){return newRace(0,()=>.3)}
function advance(r,seconds){for(let j=0;j<seconds*60;j++)step(r,1/60)}
function near(b,d){b.d=d-.2;b.v=15}
test('the opening passenger pays only when delivered; the first bus takes the queue',()=>{
  const r=make(),s=r.stops[0];
  near(r.p,s.d);advance(r,.3);
  assert.equal(s.n,0);assert.equal(s.owner,0);
  assert.equal(r.served,1);assert.equal(r.coins,8);
  assert.equal(r.p.on.length,route[0][2]);assert.ok(r.p.wait>0);
  near(r.cars[1],s.d);advance(r,.3);assert.deepEqual(r.cars[1].on,[1]);
});
test('lost queue leaves the dropoff prompt intact; a true empty stop is skippable',()=>{
  const r=make(),s=r.stops[0];near(r.cars[1],s.d);advance(r,.4);
  assert.equal(s.owner,1);assert.equal(info(r).off,1);
  assert.ok(info(r).need);r.p.on=[];
  assert.equal(info(r).need,false);
  near(r.p,s.d);advance(r,.3);
  assert.equal(r.p.wait,0);assert.equal(r.missed,0);
});
test('missed pickup or dropoff emits a speech event, with no fare',()=>{
  for(const [down,up] of [[1,0],[1,3],[0,2]]){
    const r=make();changeLane(r,-1);r.p.on=Array(down).fill(0);r.stops[0].n=up;
    near(r.p,r.stops[0].d);advance(r,.2);
    assert.deepEqual(r.events.find(e=>e.type==='miss'),{type:'miss',down,up});
    assert.equal(r.coins,0);assert.equal(r.stops[0].n,up);assert.equal(r.p.on.length,0);
  }
});
test('each type of pickup triggers once and only in the matching lane',()=>{
  for(const type of ['coin','spin','boost','blast']){
    const r=make();r.items=[{type,d:2,lane:1},{type,d:3,lane:0}];advance(r,.4);
    assert.equal(r.events.filter(a=>a.type===type).length,1);
    if(type==='coin')assert.equal(r.coins,1);
    if(type==='spin'){assert.equal(r.p.v,0);assert.ok(r.p.spin>1);advance(r,2);assert.ok(r.p.v>0)}
    if(type==='boost'){advance(r,1);assert.ok(r.p.v>21)}
    if(type==='blast')assert.ok(r.cars.slice(1).every(b=>b.stun>1&&b.v===0));
  }
});
test('traffic stops at red and resumes at green',()=>{
  const r=make();r.lights=[{d:10,offset:0}];advance(r,2.6);
  assert.equal(signal(r.lights[0],r.time).state,'red');assert.equal(r.p.v,0);assert.ok(r.p.d<=10);
  advance(r,1.5);assert.ok(r.p.d>10);
});
test('each swipe moves a single lane, and the bus cannot leave the road',()=>{
  const r=make();changeLane(r,1);assert.equal(r.p.lane,1);
  for(let j=0;j<3;j++)changeLane(r,-1);
  assert.equal(r.p.lane,-1);
  changeLane(r,1);assert.equal(r.p.lane,0);
  assert.equal(willStop(r.p,r.stops[0]),false);
  changeLane(r,1);assert.equal(r.p.lane,1);
  assert.equal(willStop(r.p,r.stops[0]),true);
});
test('a late swipe to the curb finishes the lane change before boarding',()=>{
  const r=make();changeLane(r,-1);advance(r,.75);
  near(r.p,r.stops[0].d);changeLane(r,1);advance(r,.1);
  assert.equal(r.p.stop,0);advance(r,.8);
  assert.equal(r.p.stop,1);assert.equal(r.served,1);
  assert.ok(Math.abs(r.p.x-LANE)<.16);
  changeLane(r,-1);assert.equal(r.p.lane,1);
});
test('changing away from the curb while approaching lets the player pass',()=>{
  const r=make();r.p.d=r.stops[0].d-10;r.p.v=20;
  advance(r,.1);assert.ok(r.p.braking);
  changeLane(r,-1);advance(r,.9);
  assert.equal(r.p.wait,0);assert.equal(r.missed,1);assert.equal(r.served,0);
  assert.ok(r.p.d>r.stops[0].d);
});
test('repeated full races settle the final stop, fare and place bonus exactly once',()=>{
  for(let i=0;i<12;i++){
    let seed=i+1;
    const r=newRace(0,()=>((seed=seed*16807%2147483647)/2147483647));
    for(let j=0;j<12500&&!r.ended;j++){
      if(i%3&&info(r)?.need&&info(r).d<38&&j%12===0)changeLane(r,1);
      if(j%437===0)changeLane(r,j%2?1:-1);
      step(r,1/60);
    }
    assert.ok(r.ended);assert.equal(r.p.stop,route.length);assert.equal(r.p.on.length,0);
    assert.ok([1,2,3].includes(r.p.rank));
    assert.equal(r.coins,r.served*8+r.bonus+r.events.filter(e=>e.type==='coin').length);
    assert.equal(r.events.filter(e=>e.type==='station'&&e.k===route.length-1).length,1);
  }
});
