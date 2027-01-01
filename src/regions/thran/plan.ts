import { localToFrame } from '../../core/coordinates.ts'
import { random } from '../../core/random.ts'
import { mix, smooth } from '../../terrain/field.ts'
import { harbour } from '../_kit-west/coast.ts'
import { at, polar, tau } from '../_kit-west/plan.ts'
import { land } from '../_kit-oukranos/plan.ts'

export const quay=harbour('thran')
export const origin=localToFrame({origin:at('thran'),yaw:quay.yaw},[0,0,-146])
export const gate=tau/100, outer=207, inner=169
export const clearing=outer+16, shade=clearing+52

// Leave the fairway and turning reach of the tender in the old riverbed.
function ground(x:number,z:number,base:number) {
  const r=Math.hypot(x,z)
  const d=Math.max(r-213,(z-214)*3.5)
  const bank=mix(19.875,base,smooth(d/34))
  const cut=Math.max(Math.abs(x)-58,z-243,204-z)
  const waterfront=mix(Math.min(bank,19.75),bank,smooth(cut/9))
  const toe=Math.max(Math.abs(x)-8,z-236,220-z)
  return mix(Math.min(17.6,waterfront),waterfront,smooth(toe/5))
}
export const terrain=land([-367,-291,311,268],16,ground,(x,z)=>Math.hypot(x,z)<212?'stone':'meadow')

export const avenues=[
  // radius, number of plots, level, bearing of first plot in lots, open courts
  [151,36,20,0,[0,4,25]],
  [122,27,27,.5,[]],
  [93,21,35,.14,[9]],
  [64,13,43,.77,[]],
  [34,7,51,.39,[]],
] as const
// The transverse lanes have level crowns. The two slopes either side
// of them are shallow enough to climb head-on, even near the summit.
export const grades=[
  [0,51],[42.5,51],[47.5,47],[50.5,47],[55.5,43],[72.5,43],[77,39],[80,39],[84.5,35],
  [101.5,35],[106,31],[109,31],[113.5,27],[130.5,27],[135,23.5],[138,23.5],[142.5,20],[213,20],
]

export function districts() {
  const rng=random('the hundred roofs')
  return avenues.flatMap(([r,n,y,phase,empty],ring)=>Array.from({length:n},(_,i)=>{
    const a=(i+phase)*tau/n
    const [x,,z]=polar(r,a)
    const shoulder=.5+.5*Math.cos(a*3+ring*.64)
    const peak=ring===4&&(i===1||i===4)||ring===3&&i===9
    const height=peak?(ring===3?231:i===1?252:217)+rng()*23:
      59+ring*23+shoulder**2*54+rng()**2*61
    return {x,y,z,a,ring,i,open:(empty as readonly number[]).includes(i),height,peak,
      width:.88+.21*rng(),tilt:rng()*.5,kind:Math.floor(3*rng())}
  }))
}
