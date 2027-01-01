import { MathUtils, Vector3 } from 'three'
import type { Attach } from '../../core/site.ts'
import { pose } from '../hatheg-kla/paint.ts'
import { air } from '../olathoe/air.ts'
import { spindrift } from '../olathoe/frost.ts'
import { figure } from '../sarnath/hewn.ts'
import { hide, squall } from './hide.ts'
import { seen } from './plan.ts'

export const attach:Attach=async rt=>{
  const breath={value:0}
  const [ground,wind,gusts,beasts]=await Promise.all([air(rt,540),spindrift(rt,true),squall(rt),
    Promise.all(seen.map(({at,yaw,size})=>figure(rt,'gnophkeh',hide(breath),new Vector3(...at),[17,48],pose(...at,yaw,size))))])
  const eye=rt.gpu.frame.uWorldEye, from=seen.map(({at})=>new Vector3(...at).add(new Vector3(...rt.site.origin)))
  const gone=seen.map(()=>0)
  const off=rt.events.on('tick',({seconds})=>{
    wind.march.value+=.73*seconds
    breath.value+=seconds
    gusts.march.value+=seconds
    seen.forEach((_,i)=>{
      // Whoever walks up to it walks into a gust, and when that has passed there is nothing.
      const d=eye.value.distanceTo(from[i])
      gone[i]=MathUtils.clamp(gone[i]+seconds*(d<12 ? .5 : d>60 ? -.4 : 0),0,1)
      beasts[i].group.visible=gone[i]<.75
      gusts.thick[i].value=(i ? .42 : .09)+.09*Math.sin(breath.value*.23+i*2)+.6*Math.sin(Math.PI*gone[i])
    })
  })
  return ()=>{ off(); for(const b of beasts) b.release(); gusts.dispose(); wind.dispose(); ground() }
}
