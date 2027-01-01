import { MathUtils, Vector3 } from 'three'
import type { Attach } from '../../core/site.ts'
import { attachGarden } from '../../render/extensions/flora.ts'
import { backdrop, reach } from '../hatheg-kla/display.ts'
import { preview } from './shore.ts'
import { stillLake } from './lake.ts'
import { figure, hewn, newt } from './hewn.ts'
import { gibbous, idol } from './plan.ts'

export const attach:Attach=async rt=>{
  const {root,site,events,gpu}=rt
  attachGarden(rt)
  const brightness={value:0},fog={value:0}
  const breath={value:0},wake={value:0},stride={value:0}
  const [lake,ground,lizard,stone]=await Promise.all([
    stillLake(rt,brightness,fog),
    backdrop(rt,230,0x5a5c43),
    rt.use('lizard',newt(breath,wake,stride)),
    // Sea-green once. The marks of the lake that rose for Ib are still on it.
    figure(rt,'bokrug',hewn({tint:[.098,.178,.128],share:.9,still:1.02,moss:.95,scale:1.15}),new Vector3().setFromMatrixPosition(idol),[13,38]),
  ])
  root.add(lizard)
  lizard.scale.setScalar(.15)
  reach(rt,{pebble:27,stone:60,'grass-rush':62})
  let opening=preview
  const view=Number(new URLSearchParams(location.search).get('view'))
  let time=0,stay=0,visible=false
  const off=events.on('tick',({clock,seconds})=>{
    if(opening){
      clock.hours=[412.84,14.5,9.8,412.84,17.4][view]
      opening=false
    }
    const eye=gpu.frame.uWorldEye.value
    const near=preview||Math.hypot(eye.x-site.origin[0]+183,eye.z-site.origin[2]-94,eye.y-39)<369
    const light=gibbous(clock.hour,clock.phase)
    if(near&&light&&!visible) events.emit('event',{site:site.id,name:'gibbous'})
    visible=near&&light>0
    brightness.value=light
    stay=MathUtils.clamp(stay+seconds*(near?1:-4),0,90)
    const thick=MathUtils.smoothstep(stay,31,90)
    if(thick===1&&fog.value<1) events.emit('event',{site:site.id,name:'green-mist'})
    fog.value=thick
    time+=seconds
    // It runs a few steps, then lies still for a long while and breathes.
    const turn=time/11, run=MathUtils.smoothstep(turn%1,.80,1)
    const a=.6+(Math.floor(turn)+run)*.83
    breath.value=time
    wake.value=Math.sin(Math.PI*run)**.6
    stride.value=run*20
    lizard.position.set(-2.45+1.29*Math.sin(a),.0,-1.68+1.29*Math.cos(a))
    lizard.rotation.y=a+Math.PI/2+.25*Math.sin(3*Math.floor(turn))
  })
  return ()=>{off();stone.release();ground();lake();root.remove(lizard)}
}
