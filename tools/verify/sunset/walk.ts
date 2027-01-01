import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { localToFrame } from '../../../src/core/coordinates.ts'
import type { FrameId, Vec3 } from '../../../src/core/frames.ts'
import { terrace } from '../../../src/terrain/decks.ts'
import type { Simulation } from '../../../src/travel/simulation.ts'
import { inside, landings, lanes, sill, square } from '../../../src/regions/sunset-city/plan.ts'
import { bedside, leaving, site as boston } from '../../../src/regions/old-boston/plan.ts'
import { floor, middle, origin, gate } from '../../../src/regions/bronze-gate/plan.ts'
import { find, start, step, terrain } from '../routes/slice.ts'

let metres=0
export function follow(sim:Simulation,name:string,path:Vec3[],sprint=true,until=()=>false) {
  const p=sim.position, old=new Vector3()
  for(const [i,[x,,z]] of path.entries()) {
    let best=Infinity, stalled=0
    for(;;) {
      const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
      if(d<.4||until()) break
      if(d<best-.02) { best=d; stalled=0 }
      assert.ok(++stalled<90,name+' stuck at '+p.toArray().map(v=>v.toFixed(2))+' before '+i+' '+[x.toFixed(1),z.toFixed(1)])
      sim.yaw=Math.atan2(-dx,-dz)
      old.copy(p)
      step(sim,{forward:1,sprint:sprint&&d>1.6})
      assert.ok(sim.mode==='waking'||p.distanceTo(old)<.62||sim.fade>.9,name+' leapt at '+old.toArray())
      assert.ok(p.y>old.y-.5,name+' fell at '+old.toArray().map(v=>v.toFixed(2)))
      metres+=p.distanceTo(old)
    }
  }
}
const sunset:FrameId='sunset'
export function city() {
  const sim=start([terrace[0],terrace[1]+.02,terrace[2]],sunset), p=sim.position
  step(sim,{},30)
  assert.ok(sim.world.contact.grounded&&Math.abs(p.y-terrace[1])<.05,'terrace at '+p.y)

  follow(sim,'terrace',[[0,0,409],[-22,0,414],[-22,0,430],[0,0,436],[22,0,430],[22,0,414],[0,0,406]])
  follow(sim,'the stair',[[0,0,landings[1].to+9]])
  follow(sim,'first terrace',[[-10,0,landings[1].to+2],[-22,0,landings[1].to+2],[-10,0,landings[1].to+2],[8,0,landings[1].to+2],[60,0,landings[1].to+2],[8,0,landings[1].to+2],[0,0,landings[1].to+9]])
  follow(sim,'second flight',[[0,0,landings[2].to+9],[9,0,landings[2].to+2],[60,0,landings[2].to+2],[0,0,landings[2].to+2]])
  follow(sim,'third flight',[[0,0,141],[4,0,120],[-22,0,104],[-22,0,89],[10,0,89],[38,0,100],[38,0,119],[square.x1-2,0,119]])
  assert.ok(Math.abs(p.y-square.y)<.16,'square at '+p.y)
  const lane=(name:string)=>lanes.find(l=>l.name===name)!.path as Vec3[]
  const main=lane('pleasant'),upper=lane('myrtle'),steps=lane('acorn')
  follow(sim,'pleasant',main.slice(1,9))
  follow(sim,'myrtle down',upper.slice().reverse())
  follow(sim,'pleasant again',main.slice(3,7))
  follow(sim,'acorn up',steps)
  follow(sim,'acorn down',steps.slice().reverse())
  follow(sim,'pleasant to the door',main.slice(7))
  const count=metres
  follow(sim,'home',[sill,inside],false,()=>sim.homeward.sleep>=0)
  assert.ok(sim.homeward.sleep>=0,'the door does not let one in at '+p.toArray())
  step(sim,{},170)
  const [x,h,z]=bedside
  assert.ok(Math.hypot(p.x-x,p.z-z)<.05&&Math.abs(p.y-h)<.05&&sim.dark,'did not wake at home but at '+p.toArray())
  step(sim,{},310)
  assert.ok(sim.fade===0&&sim.mode==='walk','eyes stay shut '+sim.fade)
  const at=(u:number,v:number)=>localToFrame(boston,[u,0,v])
  follow(sim,'the room',[at(-.7,-1),at(.2,-3),at(.2,-1),at(.6,1.5),at(leaving[0],3.2)],false)
  assert.ok(Math.abs(p.y-h)<.08)
  follow(sim,'out of the room',[at(leaving[0],leaving[2])],false,()=>sim.mode==='waking')
  assert.ok(String(sim.mode)==='waking'&&sim.morning&&sim.fade>0,'no morning')
  step(sim,{},200)
  assert.ok(sim.frame==='threshold'&&sim.position.distanceTo(new Vector3(...find('deeper-slumber')))<1&&sim.mode==='walk','the world does not go on')
  console.log('The stair, the lanes, the door, the room, the morning:',Math.round(count),'m')
}
export function valley() {
  const at=(x:number,z:number):Vec3=>[origin[0]+x,origin[1]+floor(x,z),origin[2]+z]
  const from=at(middle(-250),-250), sim=start([from[0],terrain.sample.height('surface',from[0],from[2])+.2,from[2]])
  step(sim,{},40)
  assert.ok(sim.world.contact.grounded,'valley mouth')
  const path=Array.from({length:24},(_,i)=>{ const z=-245+i*10; return at(middle(z),z) })
  follow(sim,'golden valley',path)
  follow(sim,'to the wall',[at(0,-9),at(0,-2)])
  follow(sim,'through the gate',[at(.1,.6),at(.1,gate.deep-1)],false)
  assert.ok(Math.abs(sim.position.y-origin[1])<.1,'sill at '+sim.position.y)
  follow(sim,'and back',[at(.1,.4),at(0,-3),...path.slice().reverse()])
  console.log('The golden valley and the gate, both ways')
}
