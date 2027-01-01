import type { Vec3 } from '../core/frames.ts'

export interface Part {
  name:string
  planes:Record<string,[offset:number,count:number,size:number]>
  faces:number
  counts:number[]
}
export interface Hull { bow:number; stern:number; beam:number }
export interface Vessel {
  hull?:Hull
  parts:Part[]
  stations:Record<string,number[]>
  lamps:Vec3[]
  deck?:[start:number,count:number]
}
export type Yard = Record<string,Vessel>
