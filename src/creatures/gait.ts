import { MathUtils } from 'three'

const {lerp,smoothstep}=MathUtils

// Metres per cycle from the backward travel of the planted hooves.
export function horseCycle(stride:number,speed:number) {
  const length=lerp(lerp(1.85,3.35,smoothstep(speed,2,3.8)),8.43,smoothstep(speed,6.6,8.7))
  return stride/(3.28*length)
}

// The gallop has two close pairs. Accent the first hoof of each pair,
// resting the weaker accent once in eight cycles (15 beats in 67.44 m).
export function hoofBeat(before:number,after:number,speed:number) {
  const crosses=(at:number)=>Math.floor(before-at)<Math.floor(after-at)
  if(speed<2.9) return crosses(.22)||crosses(.44)||crosses(.72)||crosses(.94)
  if(speed<7.65) return crosses(.02)||crosses(.52)
  return crosses(.01)||crosses(.36)&&Math.floor(after)%8!==7
}
