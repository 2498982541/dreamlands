import { individuals, kindNames, type Kind } from './kinds.ts'

export interface Tree { kind:Kind; x:number; y:number; z:number; yaw:number; size:number; individual:number; tint:number; dark:number }
export const row=8 // x y z size, yaw id tint dark
export function write(to:Float32Array,at:number,t:Tree) {
  to[at]=t.x; to[at+1]=t.y; to[at+2]=t.z; to[at+3]=t.size
  to[at+4]=t.yaw; to[at+5]=kindNames.indexOf(t.kind)*individuals+t.individual; to[at+6]=t.tint; to[at+7]=t.dark
}

