import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { Audience } from '../../../src/regions/kadath/audience.ts'
import { court, flight, hall, lane, origin, perch, prow, round, seats, stair } from '../../../src/regions/kadath/plan.ts'
import { route } from '../../../src/routes/kadath/route.ts'
import { Controls } from '../../../src/travel/simulation.ts'
import { find,start as create } from '../routes/slice.ts'

const [ox,oy,oz]=origin
function visitor(x:number,y:number,z:number) {
  const sim=create([ox+x,oy+y+.05,oz+z]), input=new Controls(), p=sim.position
  for(let i=0;i<30;i++) sim.step(input)
  const at=()=>[p.x-ox,p.y-oy,p.z-oz] as const
  function go(x:number,z:number,y?:number) {
    let metres=0
    const old=new Vector3()
    for(let k=0;;k++) {
      const [u,h,w]=at(), dx=x-u, dz=z-w, d=Math.hypot(dx,dz)
      if(d<.3) break
      assert.ok(k<9000 && !sim.dark,'stopped at '+at().map(v=>v.toFixed(2))+' on the way to '+[x,z])
      input.sprint=true
      input.right=dx/d*Math.min(1,d)
      input.forward=-dz/d*Math.min(1,d)
      old.copy(p)
      sim.step(input)
      metres+=p.distanceTo(old)
      assert.ok(Math.abs(at()[1]-h)<.62 || sim.falling,'jolt at '+at())
    }
    input.right=input.forward=0
    for(let i=0;i<20;i++) sim.step(input)
    if(y!==undefined) assert.ok(Math.abs(at()[1]-y)<.12,'height '+at()+' not '+y)
    return metres
  }
  return {sim,go,at,input}
}

export function verifyWalk() {
  const inside=(stair.west+stair.east)/2
  // The way in, and the way back.
  const way:[number,number,number?][]=[[0,prow.end-20,court],[0,445,court],[0,400,court],[4,336,court],[4,312,court],[inside,stair.foot+4,court],
    [inside,stair.head-2,hall],[0,250,hall],[0,120,hall],[0,97,hall],[0,60,hall],[0,20,round],[0,-54,round],[0,-70,hall],[0,-126,hall],[perch[0]+4,perch[2]+2,hall]]
  const {go}=visitor(way[0][0],court,way[0][1])
  let metres=0
  for(const q of way.slice(1)) metres+=go(...q)
  for(const q of way.toReversed().slice(1)) metres+=go(...q)
  console.log('Forecourt to the perch and back',Math.round(metres),'m')
  // Climb the narrow flight along both strings, and down the giants' steps.
  for(const x of [stair.west+.5,stair.east-.5]) {
    const v=visitor(x,court,stair.foot+3)
    v.go(x,stair.head-1,hall)
  }
  for(let z=stair.foot;z>stair.head;z-=.5) assert.ok(flight(z)<=flight(z-.5)+1e-9,'stair falls at '+z)
  // Round the hall behind every throne, and up to each seat.
  const ring=visitor(0,hall,66)
  for(let i=0;i<=24;i++) { const a=i*Math.PI/12; ring.go(Math.sin(a)*88,Math.cos(a)*88,hall) }
  for(const a of seats) { const v=visitor(Math.sin(a)*50,round,Math.cos(a)*50); v.go(Math.sin(a)*67,Math.cos(a)*67,hall) }
  // Down either side of the lane, where the giants will stand.
  for(const [x,y,z] of lane) visitor(x+Math.sign(x)*3,y,z).go(x+Math.sign(x)*3,z+3,round)
  // Over every open edge one falls, and wakes at the edge again.
  let falls=0
  for(const [x,y,z,dx,dz] of [[prow.half-3,court,556,1,0],[-prow.half+3,court,520,-1,0],[0,court,prow.end-3,0,1],
    [0,hall,-202,0,-1],[21,hall,-190,1,0],[-21,hall,-190,-1,0]] as const) {
    const {sim,at,input}=visitor(x,y,z), edge=at()
    input.right=dx
    input.forward=-dz
    let gone=false
    for(let i=0;i<900 && !gone;i++) { sim.step(input); gone=sim.dark }
    if(!gone) { console.log('closed edge at',x,z); continue }
    input.right=input.forward=0
    for(let i=0;i<700;i++) sim.step(input)
    assert.ok(Math.hypot(at()[0]-edge[0],at()[2]-edge[2])<14 && Math.abs(at()[1]-y)<.2 && !sim.dark,'lost after the fall at '+[x,z]+' '+at())
    falls++
  }
  assert.ok(falls>=4)
  console.log(falls,'falls back to the edge')
  // The shantak is reached on foot and leaves by its own route.
  const rider=visitor(perch[0]+5,hall,perch[2])
  rider.input.act=true
  rider.sim.step(rider.input)
  for(let i=0;i<60;i++) rider.sim.step(rider.input)
  assert.equal(rider.sim.vehicle?.home,'kadath')
  const entry=route.fit(find).segments[0].entry.position
  assert.ok(rider.sim.position.distanceTo(new Vector3(...entry))<1,'route starts at '+entry)
  audience()
}

function audience() {
  // The visitor stays, or walks off at `leave`. `voice` plays the narrator: a passage begins
  // two seconds after he has stopped and the next after the pause of twenty.
  const run=(voice:boolean,leave=Infinity)=>{
    const a=new Audience(), names:string[]=[], when:Record<string,number>={}, feet=new Vector3(0,round,24)
    for(let t=0;t<260;t+=1/60) {
      if(t>3) feet.z=8
      if(t>leave) feet.set(0,hall,-168)
      const s=a.spoken, speaking=voice && (s>2 && s<28.8 || s>50.8 && s<72.3)
      a.step(1/60,feet,true,n=>{ names.push(n); when[n]=a.spoken },()=>{},{speaking,said:voice && s>=72.3,able:voice})
    }
    return {a,names,when}
  }
  const order=['first-blast','second-blast','third-blast','fanfare','torches','herald','speech','gift']
  for(const voice of [true,false]) {
    const {a,names,when}=run(voice)
    assert.deepEqual(names,order)
    const distance=Math.hypot(a.at.x,a.at.z-8)
    assert.ok(distance>2.4 && distance<4.2,'he stops '+distance+' m away')
    assert.ok(Math.abs(a.at.x)>1.6,'the traveller hides him')
    assert.ok(when.gift>72.3 && when.gift<78,'the gift comes at '+when.gift)
    assert.equal(a.gone,0)
    console.log(voice ? 'With' : 'Without','voice the gift comes after',when.gift.toFixed(1),'s')
  }
  const {at,yaw}=run(true).a
  assert.ok(Math.cos(yaw-Math.atan2(-at.x,8-at.z))>.85,'he faces away')
  const left=run(true,60)
  assert.deepEqual(left.names,order)
  assert.equal(left.a.gone,1)
  const quiet=new Audience()
  quiet.step(1/60,new Vector3(0,round,2),false,()=>assert.fail(),()=>assert.fail())
}
