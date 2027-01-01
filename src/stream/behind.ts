import type { FrameId } from '../core/frames.ts'

export type Ground = (frame:FrameId,x:number,z:number) => number
export interface Bulk { x:number; z:number; radius:number; top:number }

// Whether the land hides all of a thing, however tall it is and wherever in its circle it
// stands. The far ground is drawn coarser than it is known and the eye rises between two
// frames, so a ridge counts as lower and the eye as higher than they are.
export function behind(ground:Ground) {
  let hit=0
  return (frame:FrameId,[ex,ey,ez]:readonly [number,number,number],{x,z,radius,top}:Bulk)=>{
    const dx=x-ex, dz=z-ez, d=Math.hypot(dx,dz), near=d-radius, y=ey+12
    // Closer things still throw their shadows to the feet of the traveller.
    if (near<600) return false
    const slope=top>y ? (top-y)/near : (top-y)/(d+radius)
    const across=Math.asin(radius/d), rays=Math.ceil(radius/12)
    for (let k=0;k<=rays;k++) {
      const a=Math.atan2(dz,dx)+across*(2*k/rays-1), u=Math.cos(a), v=Math.sin(a)
      const above=(t:number)=>ground(frame,ex+u*t,ez+v*t)-Math.max(4,.012*t)-y>slope*t
      // Neighbouring rays meet the same ridge.
      if (hit>0 && hit<near && above(hit)) continue
      hit=0
      for (let t=40;t<near;t+=Math.max(24,.03*t)) if (above(t)) { hit=t; break }
      if (!hit) return false
    }
    return true
  }
}
