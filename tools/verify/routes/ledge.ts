import type { Vec3 } from '../../../src/core/frames.ts'
import { axis, end, gate, origin, smooth } from '../../../src/regions/onyx-path/track.ts'

export const ledge:Vec3[]=[]
for(let z=gate;z>end;z-=1) ledge.push([origin[0]+axis(z),0,origin[2]+z])
for(let z=end;z>=end-42;z-=2) ledge.push([origin[0],0,origin[2]+z])
for(let x=0;x<454;x+=4) ledge.push([origin[0]-x,0,origin[2]+end-42-102*smooth(x/153)])
export const desert:Vec3[]=[[-268,0,-6420],[-268,0,-6536],[-243,0,-6550],[-243,0,-7263]]
