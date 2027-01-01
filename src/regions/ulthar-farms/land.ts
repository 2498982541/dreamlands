import type { Vec3 } from '../../core/frames.ts'

// All places here are written in the metres of the town and moved to the middle of the farms.
export const middle:Vec3=[215,-25,70]
export const cottages=[
  [127,92,0,9,5.6,0xa3b184],[178,121.5,Math.PI+.1,9.6,5.8,0x93a58a],[236,82,-.05,10,6,0xb1bb93],[299,75,.1,9,5.6,0xa3b184],
  [214,126.5,.35,7.6,5,0xc9b795],[232,129,-.1,7.2,5,0x9fb0a6],[249,127.5,-.35,7.8,5,0xc4a08c],
] as const
export const mills=[[192,56,.5],[288,38,-.4]] as const
export type Crop='wheat'|'cabbage'|'plough'|'flax'
export const fields:readonly [number,number,number,number,Crop][]=[
  [132,12,176,44,'wheat'],[134,50,176,80,'cabbage'],[206,14,248,46,'plough'],[206,50,226,72,'flax'],[254,46,282,70,'wheat'],
  [256,8,280,40,'cabbage'],[142,124,170,136,'wheat'],[262,106,292,126,'plough'],
]
export const jetty={x:231,z:140}
