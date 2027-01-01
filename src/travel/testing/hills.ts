import type { Terrain } from '../../terrain/index.ts'
import { mappedPlace } from '../../routes/places.ts'
import { island } from './sea.ts'

const [east,,south] = mappedPlace('sunken-city')
export const hills: Terrain = {
  depth(x,z) { return -this.sample('surface',x,z).height },
  reef: () => false,
  water(frame,x,z) {
    return { level:0,depth:-this.sample(frame,x,z).height,current:[0,0] }
  },
  sample(frame,x,z) {
    const h = frame==='void' ? 0 : 22*Math.sin(x*.026)*Math.cos(z*.027)+3*Math.sin((x+z)*.09)
    ground.height = h
    if (frame==='surface') {
      if (x>15900) ground.height = x>=16000 ? 1000 : 0
      if (Math.abs(x-island[0])<520 && Math.abs(z-island[1])<520)
        ground.height = Math.hypot(x-island[0],z-island[1])<50 ? 1000 : -36
      if (Math.abs(x-east)<160 && Math.abs(z-south)<160)
        ground.height = -36-Math.min(27,Math.abs(z-south)*.75)
    }
    ground.wetness = +(frame==='surface' && ground.height<0)
    return ground
  },
}

const ground = { height: 0, ground:'rock', wetness:0, excluded:false, normal:[0,1,0] as const, hasGround:true, nightfall:0 }
