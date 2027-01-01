import { live } from '../_kit-rim/live.ts'
import { murmur } from '../../audio/scene.ts'
import { smooth } from '../../terrain/field.ts'
export const attach=live([],rt=>murmur(rt,'breath',(x,z,h)=>
  smooth(1-Math.hypot(x-13,z+46)/32)*(.28+.23*Math.sin(62*h))))
