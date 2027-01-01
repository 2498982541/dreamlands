import { Group, MathUtils, Vector3 } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import type { Prototypes } from '../../regions/sentinels/prototypes.ts'
import { arc, onRock } from '../../regions/sentinels/range.ts'
import { aviary } from './model.ts'

export async function flock(rt:SiteRuntime,models:Prototypes) {
  const spawn=await aviary(models), group=new Group()
  const waiting=spawn('waiting')
  const lap=(i:number)=>new Vector3(...(arc[i].form===1
    ? onRock(arc[i],-130,371,160) : onRock(arc[i],-130,353,180)))
  const seats=[6,3,8,10]
  const perched=seats.map(i=>{
    const b=spawn('perch-'+i)
    b.root.position.copy(lap(i))
    b.root.rotation.y=arc[i].yaw+.39
    b.root.scale.setScalar(1.04)
    return {bird:b,x:b.root.position.x}
  })
  const circle=Array.from({length:9},(_,i)=>spawn('shantak-'+i))
  const roosts=[7,6,3,8,10,5,1,2,0]
  const starts=roosts.map(lap)
  group.add(waiting.root,...perched.map(b=>b.bird.root),...circle.map(b=>b.root))
  group.visible=false
  rt.root.add(group)
  const target=new Vector3()
  waiting.root.rotation.y=Math.PI
  waiting.root.scale.setScalar(.97)

  function update(eye:Vector3,time:number,flight:number,offset:Float32Array) {
    group.visible=true
    waiting.root.visible=!window.dreamlands?.game
    if(waiting.root.visible) waiting.animate(time,0,eye.length())
    for(let i=0;i<perched.length;i++) {
      const {bird,x}=perched[i]
      bird.root.position.x=x+offset[seats[i]]
      bird.animate(time+i,0,bird.root.position.distanceTo(eye))
    }
    for(let i=0;i<circle.length;i++) {
      const bird=circle[i], g=bird.root
      const elapsed=flight-i*.51
      g.visible=i===0 || elapsed>0
      const phase=(flight-46)*.055-i*.096
      const rise=MathUtils.smoothstep(elapsed,0,26)
      const a=Math.sin(phase), b=Math.cos(phase)
      const dive=Math.exp(-13*(1-b))
      target.set(-1075+972*b+44*Math.sin(i*1.78),361-461*dive+17*i,616+630*a)
      g.position.lerpVectors(starts[i],target,rise)
      g.position.x+=(1-rise)*(offset[roosts[i]]+(i ? 36 : 0))
      g.position.y+=191*Math.sin(Math.PI*rise)
      g.rotation.set(-.07,Math.atan2(-972*a,630*b)+.28*dive,-.19,'YXZ')
      g.scale.setScalar(.94+.02*i)
      bird.animate(flight+i*.36-.28,MathUtils.smoothstep(elapsed,0,1.64),g.position.distanceTo(eye)/g.scale.x)
    }
  }
  return {update,dispose(){group.removeFromParent()}}
}
