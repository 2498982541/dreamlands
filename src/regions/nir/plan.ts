import type { Vec3 } from '../../core/frames.ts'
import type { SiteDef } from '../../core/site.ts'
import { mix, smooth } from '../../terrain/field.ts'
import { inks, sun } from '../hatheg-kla/plan.ts'

export const country=(nir:boolean)=>{
  const width=nir?5.6:4.3
  const lane=(z:number)=>nir?(z< -27?18.9-.737*(z+27):Math.max(0,29-z)**2*.00602):Math.max(0,-.212*z-.55)
  const walk=(x:number,z:number,y=0):Vec3=>[lane(z)+x,y,z]
  const well:Vec3=nir?[-3.6,0,-4]:[7.1,0,5.2]
  const pens=nir?[[-35,-22],[27,27]]:[[-33,21],[37,-24]]
  const fields=nir?[[-37,19],[39,2],[-16,-38]]:[[34,14],[-34,-18],[-33,2]]
  const shed:Vec3=nir?[-24,0,2]:[25,0,-2]
  const cottages=[-1,1].flatMap(side=>{
    const street=nir ? (side<0?[-39,-23,-13,9,23,40]:[-35,-21,-7,8,22,40])
      :side<0?[-41,-27,-12,4,17,31,44]:[-37,-22,-9,17,31,42]
    return street.map((z,i)=>{
      const d=width+[6,7.1,6.7,8.5,6.2,7.1,6.4][i]+(nir&&z<0?2:0)
      const turn=Math.atan((lane(z+1)-lane(z-1))/2)
      const yaw=-side*Math.PI/2+turn+.083*Math.sin(i*5.71+side*3)
      const x=lane(z)+d*side
      const kind=(i+(side<0?1:2)+(nir?2:0))%4
      return {x,z,yaw,kind}
    })
  })
  return {width,lane,walk,well,pens,fields,shed,cottages}
}

export function village(nir:boolean):SiteDef {
  const id=nir?'nir':'hatheg'
  const {lane,width,well,walk}=country(nir)
  return {
    id,scene:3,frame:'surface',zone:'ground',yaw:nir?Math.atan2(-80,207):Math.atan2(208,112),
    origin:nir?[-1328,48,3280.9408]:[-1616,72,3375.2736],radius:76,
    owns:{[id]:'street'},anchors:{street:{position:[0,0,0],landmark:'well'},water:{position:well}},
    realm:inks,light:sun,
    matter:{'':[nir?'limewash':'plasterWarm','thatch','dryStone','brick','terracotta',['furrows',.5],'oak'],flock:'plain',sheaves:'thatch','field-wall':'dryStone',lustre:'silk',dyers:'oak'},
    climate:{damp:.6,moss:nir?.55:.4,dust:.3,soot:.3},
    terrain:{bounds:[-77,-77,77,nir?77:97],priority:26,feather:4,
      sample(x,z,h) {
        const r=Math.hypot(x,z)
        const edge=Math.abs(x-lane(z))-width
        const blend=smooth((r-56)/20)
        const deck=smooth((z-48)/19)*smooth((95-z)/11)*smooth((16-Math.abs(x))/10)
        const bank=.0135*z*smooth(z/12)*smooth((8.8-Math.abs(x))/3.3)*(1-blend)
        // Ulthar's causeway to its west bridge wins where it already stands higher than the ramp.
        const height=nir?h*blend+bank:mix(h*blend,Math.max(h,-.089*z-.24),deck)
        return {height,ground:edge<0?'road':'meadow',wetness:.43,excluded:false}
      }},
    views:[
      {name:nir?'high-street':'weavers',eye:walk(0,nir?-33:35,2.28),target:walk(0,nir?-9:6,2.36),fov:55},
      {name:'well',eye:walk(1,10,2.02),target:[well[0],1.4,well[2]],fov:56},
      {name:'fields',eye:[nir?-42:44,3.1,12],target:walk(0,-15,2.2),fov:56,
        ...(nir ? {reveal:{target:'cot-1',minShare:.008}} : {})},
    ],
    must:[{text:'茅草农舍',evidence:'view',view:nir?'high-street':'weavers'},
      {text:'井',evidence:'geometry',name:'well'},{text:'羊圈',evidence:'geometry',name:'folds'}],
  }
}
