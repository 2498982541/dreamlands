import type { Lattice } from '../_kit-basalt/lattice.ts'
import type { Lamp } from './fittings.ts'
import { lamplight } from './light.ts'

// The lamps never move, so their light is one chart seen from above:
// strength, the direction it comes from, and the height of the flame.
export function lightmap(town:Lattice,lamps:readonly Lamp[]) {
  const { minX,minZ,span,side,low,high }=lamplight
  const texel=span/side
  const wall=new Float32Array(side*side).fill(-99)
  for(let j=0;j<side;j++) for(let i=0;i<side;i++) {
    const c=town.near(minX+(i+.5)*texel,minZ+(j+.5)*texel)
    if(c && !c.open) wall[j*side+i]=c.spans.at(-1)![1]
  }
  const sum=new Float32Array(side*side*4)
  const reach=15
  for(const { at:[x,y,z],power } of lamps) {
    const i0=Math.floor((x-reach-minX)/texel), i1=Math.ceil((x+reach-minX)/texel)
    const j0=Math.floor((z-reach-minZ)/texel), j1=Math.ceil((z+reach-minZ)/texel)
    for(let j=Math.max(0,j0);j<=Math.min(side-1,j1);j++) for(let i=Math.max(0,i0);i<=Math.min(side-1,i1);i++) {
      const u=minX+(i+.5)*texel, v=minZ+(j+.5)*texel
      const dx=x-u, dz=z-v, d=Math.hypot(dx,dz)
      if(d>reach) continue
      let clear=1
      const n=Math.ceil(d/(texel*.8))
      // The last metre at each end belongs to the wall that carries the lamp or takes its light.
      for(let k=1;k<n;k++) {
        const t=k/n
        if(t*d<1 || (1-t)*d<.9) continue
        const a=Math.floor((u+dx*t-minX)/texel), b=Math.floor((v+dz*t-minZ)/texel)
        if(wall[b*side+a]>y-.5) { clear=0; break }
      }
      if(!clear) continue
      const e=power*clear*(1-(d/reach)**2)**2/(1+d*d*.16)
      const p=4*(j*side+i)
      sum[p]+=e
      sum[p+1]+=e*dx/(d+.7)
      sum[p+2]+=e*dz/(d+.7)
      sum[p+3]+=e*y
    }
  }
  const data=new Uint8Array(side*side*4)
  for(let p=0;p<data.length;p+=4) {
    const e=sum[p]
    if(!e) { data[p+1]=data[p+2]=128; continue }
    data[p]=Math.round(255*Math.sqrt(Math.min(1,e/1.6)))
    data[p+1]=Math.round(127.5+127.5*sum[p+1]/e)
    data[p+2]=Math.round(127.5+127.5*sum[p+2]/e)
    data[p+3]=Math.round(255*(sum[p+3]/e-low)/(high-low))
  }
  // Carry the height of the flame past the edge of its light, or the filter would bend it.
  for(let pass=0;pass<3;pass++) {
    const old=data.slice()
    for(let j=1;j<side-1;j++) for(let i=1;i<side-1;i++) {
      const p=4*(j*side+i)
      if(old[p+3]) continue
      for(const q of [p-4,p+4,p-4*side,p+4*side]) if(old[q+3]) data[p+3]=old[q+3]
    }
  }
  return { side,data }
}
