import chart from '../../../docs/world/locations.json' with {type:'json'}
import berths from '../../../content/world/harbours.json' with {type:'json'}
import { mapToFrame } from '../../core/coordinates.ts'
import type { Vec3 } from '../../core/frames.ts'
import type { SiteDef, TerrainPatch, View } from '../../core/site.ts'
import { clamp, mix, smooth } from '../../terrain/field.ts'

export { clamp, mix, smooth }
export const pi=Math.PI, tau=pi*2, half=pi/2, sides=[-1,1]
export function location(id:string,level=0) {
  const p=chart.locations.find(q=>q.id===id)!
  return mapToFrame('surface',p.u!,p.v!,level)
}
export const view=(eye:Vec3,target:Vec3,fov=55):Omit<View,'name'> & { name?: string }=>({eye,target,fov})
export type Relief=(x:number,z:number,base:number)=>[height:number,ground:string,wet?:number]

export function place(id:string,level:number,landmark:string,radius:number,bounds:TerrainPatch['bounds'],feather:number,
  relief:Relief,views:ReturnType<typeof view>[],yaw=0):SiteDef {
  const carved=id==='parg'||id==='darkwood'
  return {
    id,origin:location(id,level),yaw,scene:null,frame:'surface',zone:'ground',
    radius,
    anchors:{[id]:{position:[0,0,0],landmark}},owns:{[id]:id},must:[],
    light:{name:id,sky:true,sun:true,ambient:0xb7c9ef,direct:0xffe4be,horizon:0xbad8e5,
      hazeDistance:carved?520:3800,time:{mode:'clock'}},
    realm:carved?{id:'carved',inks:id==='parg'?[0xa9dccb,0xffcc8b,0xedbaa4]:[0xc4afe9,0xa4bbda,0xf4e7cc],
      paper:0x151124,shadowFloor:id==='parg'?.127:.105}:{id:'impasto',inks:[0xfffaf5,0xffefdf,0xeefaff],paper:0xffefda,shadowFloor:.062},
    terrain:{bounds,priority:id==='mt-thurai'?17:14,feather,sample(x,z,base) {
      const [height,ground,wetness=0]=relief(x,z,base)
      return {height,ground,wetness,excluded:false}
    }},
    views:views.map((v,i)=>({...v,name:v.name ?? ['approach','overhead','inside','threshold'][i]})),
  }
}

export function port(id:keyof typeof berths,level:number,plaza:number) {
  const [a,,b]=location(id),[x,z]=berths[id]
  const dock=Math.hypot(x-a,z-b), end=dock-65
  const grade=(z:number)=> (1.125-level)*clamp((z-plaza)/(end-plaza))
  function bank(x:number,z:number) {
    const surf=smooth((z-end)/24)
    return grade(z)-surf*(6+2*Math.cos(.08*x))
  }
  return {yaw:Math.atan2(x-a,z-b),dock,end,bank,grade}
}
