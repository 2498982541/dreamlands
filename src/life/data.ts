import type { Vec3 } from '../core/frames.ts'

export const residents=['merchant','sailor','woman-with-jar','priest','child','camel-driver','gardener','noblewoman'] as const
export const cats=['cat-black','cat-grey','cat-white'] as const
export const families={people:residents,cat:cats,zebra:['zebra'],camel:['camel','yak'],gull:['gull'],raven:['raven']} as const
export type Family=keyof typeof families
export type Figure=typeof families[Family][number]
export const pageWidth=512, pageHeight=240, pageSize=pageWidth*pageHeight

export const samples={
  people:{walk:10,stand:8,talk:12,carry:10,sit:6,row:10,sweep:8,bow:8,sign:20},
  zebra:{stand:8,walk:12,trot:10,gallop:10},
  camel:{stand:8,walk:14,kneel:10},
  yak:{stand:8,walk:12,balk:8,bolt:12},
  cat:{sit:10,walk:10,watch:10,leap:10},
  raven:{glide:6,flap:10,perch:8},
  gull:{glide:6,flap:10},
}
export type Group={
  [K in keyof typeof samples]: {
    kind:K extends 'camel'|'yak' ? K : typeof families[K & Family][number]
    action:keyof typeof samples[K]
    path:readonly Vec3[]
    count?:number
    yaw?:number
    phase?:number
    hour?:number
    awake?:readonly [from:number,to:number]
    old?:boolean
  }
}[keyof typeof samples]

export interface Clip { start:number; length:number; seconds:number; head:Vec3[]; seat:Vec3[]; lead:Vec3[] }
export interface Model { vertices:number; clips:Record<string,Clip>; levels:{offset:number;count:number}[] }
export interface Atlas { pages:number; models:Record<string,Model> }
