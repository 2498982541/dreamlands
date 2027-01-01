import { localToFrame } from '../../core/coordinates.ts'
import type { Vec3 } from '../../core/frames.ts'

// The room under the gable hangs far above the dream in the same frame, so that
// the same sun stands in its window. Its own ground reaches to its own horizon.
export const site={id:'old-boston',origin:[1200,6000,1200] as Vec3,yaw:.36}
export const room={half:3.1,front:-4,back:4,knee:1.5,ridge:4.75,yaw:site.yaw}
export const window={x:0,sill:.72,w:2.5,h:1.75}
export const leaving:Vec3=[1.55,0,5.35]
export const bedside=localToFrame(site,[-.75,.01,1.9])
export const shore=-215, far=-640, tide=-37
export function hill(x:number,z:number) {
  const t=Math.min(1,Math.max(0,(-z-6)/200))
  const crest=17*Math.exp(-(((x-92)/62)**2)-((z+92)/58)**2)
  return z<far ? tide+2+Math.min(34,(far-z)*.022)+9*Math.sin(x/310+1)*Math.min(1,(far-z)/500)
    : z<shore ? tide-3 : -15.5-19*t*t*(3-2*t)+crest
}
