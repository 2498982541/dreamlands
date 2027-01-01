import { readBinary } from '../../bake/binary.ts'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Box3, Vector3 } from 'three'
import { flight, footfall } from '../../../src/routes/threshold/way.ts'
import { animator, clipName, type Gesture } from '../../../src/creatures/dreamer/animation.ts'
import type { Model } from '../../../src/creatures/dreamer/data.ts'

const dir='build/assets/dreamer/'
const model:Model=JSON.parse(readFileSync(dir+'model.json','utf8'))
const keys=new Float32Array(readBinary(dir+'keys.bin').buffer)
const gestures:Record<Gesture,string>={
  idle:'stand',walk:'walk',run:'run',climb:'climb',ride:'ride',rail:'rail',glide:'glide',fall:'fall',wake:'wake',
  takeoff:'takeoff',air:'air',land:'land',takeoffRun:'takeoffRun',airRun:'airRun',landRun:'landRun',
}
for(const [action,name] of Object.entries(gestures)) {
  assert.equal(clipName(action as Gesture,1.6),name)
  assert.ok(model.clips[name].frames>0,name)
}
assert.equal(clipName('walk',2.3),'stride')

// There is no skull mesh inside the hood. Its first joint marks the crown.
const {bone}=animator(model,keys)
const bounds=model.levels[0][0].bounds, crown=bone('hood1').rest.y-bounds.min[1]
assert.ok(Math.abs(crown-1.85)<.001 && bounds.max[1]<=1.96)
console.log('Crown',crown,'m, hood',bounds.max[1],'m')

// Measure each contact patch while it bears weight, from heel strike through toe-off.
for (const [name,speed,stance] of [['walk',1.6,.605],['stride',3.2,.34],['run',7.8,.125]] as const) {
  const {animate,feet}=animator(model,keys)
  const stride=model.clips[name].stride
  const steps=1000, point=new Vector3()
  let slip=0
  for(let side=0;side<2;side++) {
    const {heel,foot,ball,toes}=feet[side]
    const back=new Box3(), front=new Box3()
    for(let i=0;i<=steps*stance;i++) {
      const d=(side*.5+i/steps)*stride
      animate(name==='run' ? 'run' : 'walk',d/speed,i ? stride/steps : side*(.5-stance)*stride,speed,0,0,0,()=>0)
      const rear=i<steps*stance*.4
      point.copy(rear ? heel : ball).applyMatrix4(rear ? foot.skin : toes.skin)
      point.z-=d
      assert.ok(Math.abs(point.y)<.04,name+' sole height '+point.y)
      const box=rear ? back : front
      box.expandByPoint(point)
    }
    for (const box of [back,front]) slip=Math.max(slip,box.getSize(point).setY(0).length())
  }
  console.log(name,'slip',slip*100,'cm')
  assert.ok(slip<=.03)
}

const stairs=(z:number)=>{ const {p}=flight.along(z+60); return footfall(p.x,p.z) }
for (const ground of [(z:number)=>-.61*z,stairs]) {
  const {animate,feet}=animator(model,keys)
  const {stride}=model.clips.stride
  let gap=0
  const point=new Vector3()
  for(let i=0;i<240;i++) {
    const z=44-i*stride/120
    const floor=(_:number,d:number)=>ground(z+d)-ground(z)
    animate('walk',i*stride/120/3.2,i ? stride/120 : 0,3.2,0,0,0,floor)
    if(i%60>40) continue
    const {heel,foot,ball,toes}=feet[Math.floor(i/60)%2]
    point.copy(heel).applyMatrix4(foot.skin)
    const back=point.y-floor(point.x,point.z)
    point.copy(ball).applyMatrix4(toes.skin)
    gap=Math.max(gap,Math.abs(Math.min(back,point.y-floor(point.x,point.z))))
  }
  console.log(ground===stairs ? 'Stairs' : 'Slope','contact gap',gap*100,'cm')
  assert.ok(gap<=.04)
}
await import('./motion.ts')
await import('./unstick.ts')
