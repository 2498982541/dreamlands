import type { Terrain } from '../../terrain/index.ts'
import { docks } from '../../terrain/decks.ts'

const [x,,z] = docks.get('celephais')!.point(0)
const [a,,b] = docks.get('inganok')!.point(0)
export const island = [(x+a)/2,(z+b)/2]
const ground = { height:0,ground:'sand',wetness:1,excluded:false, normal:[0,1,0] as const, hasGround:true, nightfall:0 }

export const sea: Terrain = {
  depth(x,z) { return -this.sample('surface',x,z).height },
  reef: () => false,
  water(frame,x,z) {
    return { level:0,depth:-this.sample(frame,x,z).height,current:[0,0] }
  },
  sample(frame,x,z) {
    ground.height = 0
    if (frame==='surface') {
      ground.height = Math.hypot(x-a,z-b)<40 ? -1.9 : -36
      if (Math.hypot(x-island[0],z-island[1])<50) ground.height = 1000
    }
    return ground
  },
}
