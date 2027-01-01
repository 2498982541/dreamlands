import { mapToFrame } from '../../core/coordinates.ts'
import type { TerrainPatch } from '../../core/site.ts'
import { docks } from '../../terrain/decks.ts'
import { clamp, mix, smooth } from '../../terrain/field.ts'

// Local +Z looks down the pier to the sea, +X runs north along the shore.
const berth=docks.get('zakarion')!
export const port={origin:mapToFrame('surface',.5455,.6426),yaw:Math.atan2(-berth.dx,-berth.dz)}
export const edge=118, front=137
export const lift=6.625, quay=1.25, square=quay+3*lift, crown=square+12
export const level=(i:number)=>quay+lift*i
// Where each terrace ends towards the sea.
export const face=(i:number)=>130-26*i
export const run=17, stairHalf=7, lane=64, laneHalf=2.6
export const back=-50
export const upper={half:60,front:-78,back:-172,foot:-58,garden:square+6,stairHalf:9}
export const hall={half:32,front:-97,back:-152,nave:10.5,spine:crown+20}
export const court={half:14,wall:-167}
export const pools=[[7,27],[-41,-7]] as const
export const poolHalf=6.5
export const reading={x0:80,x1:112,z0:-44,z1:-10}

export function footprint(x:number,z:number) {
  const a=Math.max(Math.abs(x)-edge,z-front,back-z)
  const b=Math.max(Math.abs(x)-upper.half,z-back,upper.back-z)
  return Math.min(a,b)
}
// The lie of the land beside the town. It climbs with the terraces and is level with the squares.
function grade(z:number) {
  if(z>face(1)) return quay
  if(z>face(3)) return mix(quay,square,(face(1)-z)/(face(1)-face(3)))
  return square
}
export const terrain:TerrainPatch={
  bounds:[-215,-262,215,232],priority:16,feather:34,
  sample(x,z,base) {
    const gap=footprint(x,z), out=Math.max(0,gap)
    // Under the paving it lies at the true height of the square, at the edges a little lower.
    let top=grade(z)-.125*smooth((gap+20)/12)
    if(z<back) top=mix(top,crown-.5,smooth((back-z-20)/50)*smooth((upper.half+34-Math.abs(x))/34))
    let height=mix(top,base,smooth((out-3)/62))
    // The harbour is dredged between the two ends of the quay.
    const sea=smooth((z-front-1.5)/5)*smooth((edge+16-Math.abs(x))/20)
    height=mix(height,Math.min(-7,base),sea)
    const bare=clamp((out-6)/20)
    return {height,ground:gap<4?'stone':base>70&&bare>.5?'stone':'meadow',wetness:clamp(.4-height*.12),excluded:gap<-1.8}
  },
}
