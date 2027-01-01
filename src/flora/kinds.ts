import { layerOf, type Spray } from './sprays.ts'

// One family for the whole world. Lengths in metres, angles in radians from upright.
export interface Habit {
  height:number; trunk:number
  fork:number // share of the height where the crown begins
  limbs:number; reach:number // longest limb
  crown:(t:number)=>number // reach along the crown, foot to tip
  low:number; high:number // bearing of the limbs at the foot and at the tip
  lift:number // limbs that turn up again, or hang when negative
  forks:number; crook:number; lean?:number
  spray:Spray; cards:number; size:number; broad?:number
  cloud:number // how far the leaves stand from their twig
  hang?:number // strands of a weeping crown
  flat?:number // leaves lie in shelves
  leaf:readonly [number,number]; bark:number; accent?:number
  shine?:number // light that the leaf lets through
  solid:number // radius of the collider
  hedge?:true
  aloft?:true
  tuft?:number // a low plant of upright sprays, this wide
}
const low={trunk:0,fork:0,limbs:0,reach:0,crown:()=>0,low:0,high:0,lift:0,forks:0,crook:0,cloud:0,bark:0x6a5c40,solid:0}
const round=(t:number)=>Math.sin(Math.PI*Math.min(1,.16+.80*t))**.72
const egg=(t:number)=>Math.sin(Math.PI*(.22+.76*t)**.78)**.8
const cone=(t:number)=>(1-t)**.82+.06
const column=(t:number)=>Math.sin(Math.PI*(.06+.9*t)**.72)**.62
const plate=(t:number)=>.55+.45*t

const oak:Habit={height:13,trunk:.52,fork:.20,limbs:11,reach:6.8,crown:round,low:1.42,high:.42,lift:.30,forks:5,crook:.34,
  spray:'oak',cards:1150,size:1.02,cloud:.62,leaf:[0x2f4a17,0x8a8f30],bark:0x7a6a58,solid:.52}
const ash:Habit={height:16,trunk:.40,fork:.30,limbs:12,reach:4.9,crown:egg,low:1.02,high:.25,lift:.45,forks:4,crook:.16,
  spray:'ash',cards:950,size:1.05,cloud:.55,leaf:[0x3c5a20,0x98a23c],bark:0x8d8574,solid:.42}
const elm:Habit={height:17,trunk:.46,fork:.27,limbs:12,reach:5.3,crown:t=>.45+.62*Math.sin(Math.PI*(.12+.76*t)),low:.86,high:.30,lift:-.12,forks:5,crook:.22,
  spray:'elm',cards:1150,size:1.0,cloud:.58,leaf:[0x34501c,0x83923a],bark:0x74685a,solid:.46}

export const kinds={
  oak,
  ash,
  elm,
  poplar:{height:19,trunk:.31,fork:.09,limbs:26,reach:2.5,crown:column,low:.46,high:.16,lift:.42,forks:2,crook:.08,
    spray:'poplar',cards:900,size:.82,cloud:.36,leaf:[0x3f5c22,0xa7ab45],bark:0x99907d,solid:.33},
  cypress:{height:10.5,trunk:.20,fork:.05,limbs:30,reach:1.32,crown:column,low:.34,high:.10,lift:.42,forks:1,crook:.03,
    spray:'cypress',cards:760,size:.80,cloud:.22,leaf:[0x1c3218,0x46602c],bark:0x6b5a48,solid:.28},
  apple:{height:5.2,trunk:.20,fork:.28,limbs:8,reach:2.8,crown:round,low:1.30,high:.40,lift:.22,forks:4,crook:.40,
    spray:'apple',cards:620,size:.62,cloud:.36,leaf:[0x40591f,0x96a03f],bark:0x786a5c,accent:0xb8341c,solid:.26},
  willow:{height:10,trunk:.48,fork:.24,limbs:11,reach:4.3,crown:round,low:1.0,high:.36,lift:.12,forks:4,crook:.30,
    spray:'willow',cards:880,size:1.30,broad:.62,cloud:.34,hang:3.4,leaf:[0x5b7036,0xb1b464],bark:0x7b6d58,shine:1.2,solid:.5},
  pine:{height:17,trunk:.34,fork:.50,limbs:16,reach:3.4,crown:t=>.62+.42*Math.sin(Math.PI*t),low:1.52,high:.72,lift:.34,forks:4,crook:.26,
    spray:'pine',cards:760,size:.92,cloud:.44,flat:.5,leaf:[0x1f3a24,0x5e7440],bark:0x9a6748,solid:.35},
  larch:{height:18,trunk:.30,fork:.12,limbs:34,reach:3.5,crown:cone,low:1.72,high:.95,lift:.22,forks:3,crook:.08,
    spray:'larch',cards:900,size:.90,cloud:.26,flat:.72,leaf:[0x4c6a2c,0xb0a046],bark:0x7d6350,solid:.31},
  birch:{height:12,trunk:.17,fork:.26,limbs:15,reach:2.6,crown:egg,low:.86,high:.22,lift:-.35,forks:3,crook:.14,
    spray:'birch',cards:760,size:.68,cloud:.40,hang:.5,leaf:[0x5a7428,0xb9b04a],bark:0xe9e2d4,shine:1.2,solid:.2},
  umbrella:{height:13,trunk:.38,fork:.70,limbs:14,reach:5.6,crown:plate,low:1.12,high:.52,lift:.42,forks:4,crook:.20,
    spray:'umbrella',cards:980,size:.95,cloud:.42,flat:.6,leaf:[0x274624,0x6f8844],bark:0xa06a4a,solid:.4},
  thorn:{height:4.6,trunk:.21,fork:.26,limbs:9,reach:2.9,crown:round,low:1.36,high:.5,lift:.16,forks:4,crook:.55,lean:.42,
    spray:'thorn',cards:470,size:.58,cloud:.30,flat:.35,leaf:[0x3d4c20,0x7f8440],bark:0x6e6458,accent:0x8e2416,solid:.24},
  olive:{height:6,trunk:.42,fork:.24,limbs:9,reach:2.9,crown:round,low:1.15,high:.4,lift:.2,forks:4,crook:.50,
    spray:'olive',cards:720,size:.66,cloud:.42,leaf:[0x5a6848,0xa9b08a],bark:0x8a7c68,solid:.42},
  ginkgo:{height:10.5,trunk:.32,fork:.22,limbs:14,reach:3.6,crown:egg,low:1.05,high:.3,lift:.3,forks:3,crook:.2,
    spray:'ginkgo',cards:900,size:.78,cloud:.46,leaf:[0x6c8a26,0xd0c448],bark:0x86796a,shine:1.3,solid:.34},
  'gold-ginkgo':{height:10.5,trunk:.32,fork:.22,limbs:14,reach:3.6,crown:egg,low:1.05,high:.3,lift:.3,forks:3,crook:.2,
    spray:'ginkgo',cards:900,size:.78,cloud:.46,leaf:[0xc27a10,0xffd238],bark:0x86796a,shine:1.3,solid:.34},
  orange:{height:4.8,trunk:.17,fork:.27,limbs:9,reach:2.1,crown:round,low:1.1,high:.35,lift:.3,forks:4,crook:.22,
    spray:'orange',cards:620,size:.60,cloud:.38,leaf:[0x23451c,0x64843a],bark:0x7c6b58,accent:0xf07a10,solid:.24},
  // Two that grow nowhere but in dreams: one hangs out pale lamps at dusk, one
  // spreads its leaves in still, silver-rose terraces.
  lamp:{height:11,trunk:.36,fork:.26,limbs:10,reach:5.4,crown:round,low:1.2,high:.4,lift:-.22,forks:4,crook:.46,
    spray:'lamp',cards:780,size:.92,cloud:.5,hang:1.1,leaf:[0x2a5a50,0x7fae86],bark:0xb8b2b4,accent:0xffe2a8,shine:1.2,solid:.4},
  parasol:{height:12,trunk:.42,fork:.30,limbs:15,reach:5.6,crown:t=>1.02-.62*t,low:1.50,high:1.18,lift:.10,forks:5,crook:.26,
    spray:'parasol',cards:980,size:.86,cloud:.24,flat:.96,leaf:[0x7d5a68,0xd6b6b0],bark:0x5d4c50,shine:1.2,solid:.45},
  // Sydathria. The spice stands like a flame, the nut spreads in shelves of old gold and rose.
  spice:{height:7.6,trunk:.27,fork:.24,limbs:20,reach:1.75,crown:column,low:.62,high:.16,lift:.42,forks:3,crook:.18,
    spray:'olive',cards:760,size:.72,cloud:.32,leaf:[0x9c2f26,0xf08a3a],bark:0x7d5a48,accent:0xf2c25a,shine:1.3,solid:.3},
  nut:{height:6.4,trunk:.36,fork:.30,limbs:11,reach:3.1,crown:round,low:1.35,high:.5,lift:.26,forks:4,crook:.44,
    spray:'orange',cards:720,size:.74,cloud:.34,flat:.4,leaf:[0xb5493c,0xf2a83c],bark:0x7a5a4c,accent:0x7c2f24,shine:1.25,solid:.36},
  'magnolia-tree':{height:8,trunk:.30,fork:.20,limbs:11,reach:4.2,crown:round,low:1.25,high:.38,lift:.34,forks:5,crook:.30,
    spray:'blossom',cards:720,size:.78,cloud:.36,leaf:[0x46602a,0x8fa04c],bark:0x8f8478,accent:0xffe3dc,shine:1.2,solid:.34},
  // Xura. Lovely from the sea, and on a stem like a bruise.
  peach:{height:7.4,trunk:.44,fork:.34,limbs:14,reach:4.7,crown:t=>1.04-.60*t,low:1.46,high:1.05,lift:.16,forks:5,crook:.52,
    spray:'blossom',cards:820,size:.86,cloud:.30,flat:.86,leaf:[0x9a2f44,0xe07a68],bark:0x6b454c,accent:0xff9c94,shine:1.35,solid:.42},
  rosebush:{height:1.7,trunk:.05,fork:.02,limbs:12,reach:1.25,crown:t=>1-.3*t,low:1.3,high:.25,lift:.25,forks:2,crook:.35,
    spray:'roses',cards:210,size:.62,cloud:.26,leaf:[0x274a22,0x6c8a3a],bark:0x5d4a3c,accent:0xe85a72,solid:0,hedge:true},
  withered:{height:1.2,trunk:.05,fork:.02,limbs:11,reach:.95,crown:t=>1-.3*t,low:1.3,high:.3,lift:-.2,forks:2,crook:.6,
    spray:'roses',cards:200,size:.46,cloud:.20,leaf:[0x5a4e40,0x9a8a6c],bark:0x54464a,accent:0xb9a2b4,solid:0,hedge:true},
  hawthorn:{height:2.1,trunk:.06,fork:.02,limbs:13,reach:1.35,crown:t=>.95-.25*t,low:1.25,high:.25,lift:.25,forks:2,crook:.3,
    spray:'hedge',cards:230,size:.66,cloud:.30,leaf:[0x34491c,0x7d8a38],bark:0x65594a,accent:0xd8d0b8,solid:0,hedge:true},
  gorse:{height:1.5,trunk:.05,fork:.02,limbs:12,reach:.95,crown:t=>1-.3*t,low:1.2,high:.2,lift:.3,forks:2,crook:.3,
    spray:'broom',cards:200,size:.52,cloud:.20,leaf:[0x3e5224,0x76863c],bark:0x5d5140,accent:0xf0b820,solid:0,hedge:true},
  // What the gardens call flowers. Fourteen sprays each, gone at seventy metres.
  grass:{...low,height:.46,spray:'turf',cards:14,size:.56,tuft:.46,leaf:[0x5b6530,0x9a9450]},
  meadow:{...low,height:.52,spray:'daisy',cards:14,size:.54,tuft:.44,leaf:[0x55622e,0x93924e],accent:0xf4eedf},
  poppy:{...low,height:.56,spray:'poppy',cards:12,size:.56,tuft:.36,leaf:[0x4f6330,0x87904c],accent:0xe0341c},
  iris:{...low,height:.62,spray:'bell',cards:12,size:.56,tuft:.32,leaf:[0x47603a,0x7f9058],accent:0x6d55d0},
  lavender:{...low,height:.60,spray:'heath',cards:14,size:.58,tuft:.38,leaf:[0x5e6c50,0x98a07c],accent:0x9a7ad8},
  sedge:{...low,height:.74,spray:'seeds',cards:14,size:.62,tuft:.50,leaf:[0x7a6a34,0xc2a75c]},
  corn:{...low,height:.98,spray:'wheat',cards:10,size:.66,tuft:.40,leaf:[0x9a7430,0xe0b45a]},
  reeds:{...low,height:1.75,spray:'reeds',cards:14,size:.95,tuft:.55,leaf:[0x5a6430,0xa39c58]},
  rose:{...low,height:1.0,spray:'apple',cards:26,size:.52,tuft:.36,leaf:[0x2f4a20,0x64793a],accent:0xd62848},
  // Crowns that grow out of a bough far above the ground: no trunk below the fork.
  'oak-bough':{...oak,aloft:true,solid:0},
  'ash-bough':{...ash,aloft:true,solid:0},
  'elm-bough':{...elm,aloft:true,solid:0},
} satisfies Record<string,Habit>
export type Kind=keyof typeof kinds
export const kindNames=Object.keys(kinds) as Kind[]
export const tuftEnd=70
export const individuals=4
export const farCards=192 // cards kept for the distant form, the first of them the trunk
export const habit=(kind:Kind):Habit=>kinds[kind]
export const sprayOf=(kind:Kind)=>layerOf(habit(kind).spray)
