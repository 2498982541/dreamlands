import { mapToFrame } from '../../core/coordinates.ts'
import type { Vec3 } from '../../core/frames.ts'
import type { SiteDef, TerrainPatch } from '../../core/site.ts'
import { clamp, mix, smooth } from '../../terrain/field.ts'

export const plateau=mapToFrame('surface',.2165,.2309,397)
export const street=.125
export const tower=[-44,40+street,72] as const
export const pole:Vec3=[0,Math.cos(Math.PI/20),-Math.sin(Math.PI/20)]
export const square=[0,0,0] as const
export const axes=[-33,33]
export const gate=102
export const origin={
  olathoe:plateau,
  'mt-noton':mapToFrame('surface',.205,.2211,865),
  'mt-kadiphonek':mapToFrame('surface',.235,.2211,1040),
  daikos:mapToFrame('surface',.205,.1982,335),
  banof:mapToFrame('surface',.181,.2309,142.75),
  gnophkehs:mapToFrame('surface',.1975,.1739,85.875),
}

export function lomar(id:keyof typeof origin,radius:number,landmark:string,views:SiteDef['views']):SiteDef {
  return {
    id,scene:17,origin:origin[id],yaw:0,frame:'surface',zone:'ground',radius,
    realm:{id:'sublime',inks:[0xfff9f0,0xf3f3ff,0xfaf9ff],paper:0xc4c2cc,shadowFloor:.19},
    light:{name:'Sarkis',sky:true,sun:true,time:{mode:'clock'},direct:0xffedde,
      ambient:0xb8c1d6,horizon:0xb9b9c8,hazeDistance:1810},
    owns:{[id]:landmark},anchors:{[landmark]:{position:square,landmark}},views,must:[],
  }
}

// The road appears on a high traverse of Noton's eastern shoulder. Its
// first bend faces Thapnen and the far end is hidden behind the watershed.
export function pass(d:number) {
  const waviness=smooth((d-120)/100)
  const bend=-33+waviness*(24*Math.sin(d*.035)+9*Math.sin(d*.061)-.22*(d-176))
  const x=mix(bend,-368,smooth((d-463)/242))
  const y=92*smooth((d-119)/310)-154*clamp((d-425)/290)
  return {x,y}
}

export const terrain:TerrainPatch={
  bounds:[-489,-798,233,445],priority:22,feather:32,
  sample(x,z,base) {
    const r=Math.max(Math.abs(x)-94,Math.abs(z)-111)
    let h=mix(0,base,smooth(r/84))
    if(z< -104) {
      const road=pass(-z)
      const d=Math.abs(x-road.x)
      const crest=Math.sin(z*.041+x*.071)*8+Math.cos(z*.073-x*.127)*4
      const shoulder=Math.min(50,Math.max(0,d-9)*.81)*smooth((-z-139)/147)*(1-smooth((-z-603)/83))
      const flank=road.y+shoulder*(1+crest*.042)
      h=mix(h,flank,smooth((-z-104)/20)*(1-smooth((d-9)/115))*(1-smooth((-z-715)/32)))
    }
    if(z>100) {
      const path=mix(0,32,smooth((z-265)/108))
      const edge=Math.abs(x-path)
      const floor=-11*smooth((z-262)/122)
      const ravine=28*Math.sin(Math.PI*clamp((z-114)/144))**2
      const bed=floor-ravine-.28*Math.max(0,edge-9)*smooth((z-108)/62)
      h=mix(h,bed,smooth((z-100)/14)*(1-smooth((edge-21)/103)))
    }
    return {height:h,ground:'snow',wetness:0,excluded:false}
  },
}

export const columns=[-29,-21,-13,-5,5,13,21,29]
export const circuit=Array.from({length:9},(_,i):Vec3=>{
  const a=i*Math.PI/2
  return [tower[0]+11*(Math.cos(a)+Math.sin(a)),street+5*i,tower[2]+11*(Math.cos(a)-Math.sin(a))]
})
