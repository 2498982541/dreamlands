import type { Name } from '../../../src/sky-events/programme.ts'

// Bearing from north over east and height of the look, in degrees. Three moments and one known landscape.
export interface Shot { name:string; t:number; at:readonly [number,number]; az:number; el:number; up?:number; y?:number; fov?:number; plain?:true }
const skai=[-1300,3646] as const, bridge=[-1352,3338] as const, ridge=[1590,2058] as const, forum=[-9072,-6191] as const

export const shots:Record<Name,Shot[]>={
  shadow:[
    {name:'1-coming',t:.36,at:skai,az:120,el:-12,up:140},
    {name:'2-over',t:.5,at:skai,az:120,el:-14,up:140},
    {name:'3-known',t:.385,at:skai,az:106,el:0},
    {name:'4-sea',t:.33,at:ridge,az:135,el:-10,up:90},
  ],
  fleet:[
    {name:'1-caught',t:.25,at:bridge,az:-6,el:15},
    {name:'2-climbing',t:.55,at:bridge,az:-6,el:15},
    {name:'3-last',t:.78,at:bridge,az:-6,el:15},
    {name:'4-known',t:.5,at:ridge,az:0,el:12,up:40},
  ],
  rising:[
    {name:'1-first',t:.037,at:ridge,az:185,el:8,up:3},
    {name:'2-rain',t:.6,at:ridge,az:185,el:10,up:3},
    {name:'3-hills',t:.6,at:ridge,az:20,el:10,up:40},
    {name:'4-known',t:.62,at:[952,1752],y:6.5,az:100,el:9},
  ],
  moon:[
    {name:'1-surfacing',t:.12,at:bridge,az:136,el:13},
    {name:'2-full',t:.5,at:bridge,az:136,el:13},
    {name:'3-known',t:.5,at:skai,az:-60,el:-10},
    {name:'4-plain',t:.5,at:skai,az:-60,el:-10,plain:true},
  ],
  rainbow:[
    {name:'1-feet',t:.17,at:skai,az:192,el:8},
    {name:'2-whole',t:.5,at:skai,az:192,el:8},
    {name:'3-leaving',t:.86,at:skai,az:192,el:8},
    {name:'4-known',t:.5,at:[-1420,3488],az:185,el:4,up:60},
  ],
  aurora:[
    {name:'1-curtains',t:.2,at:forum,y:397.6,az:10,el:24},
    {name:'2-face',t:.41,at:forum,y:475,az:10,el:22},
    {name:'3-later',t:.7,at:forum,y:397.6,az:10,el:24},
    {name:'4-known',t:.62,at:[-8908,-5972],y:486,az:-32,el:10},
  ],
  comet:[
    {name:'1-dusk',t:.05,at:bridge,az:12,el:15},
    {name:'2-night',t:.5,at:bridge,az:12,el:15},
    {name:'3-known',t:.5,at:skai,az:12,el:12,up:80},
    {name:'4-coast',t:.5,at:ridge,az:8,el:15,up:40},
  ],
  absence:[
    {name:'1-night',t:.5,at:bridge,az:12,el:15},
    {name:'2-coast',t:.5,at:ridge,az:8,el:15,up:40},
  ],
}
