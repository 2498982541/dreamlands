import { Vector3 } from 'three'
import type { FrameId, Vec3 } from '../core/frames.ts'
import { seat } from '../creatures/shantak/clip.ts'
import { stations } from '../vehicles/galley.ts'

export const rigs = {
  horse:{ mode:'mounted',seat:.76 }, camel:{ mode:'mounted',seat:.76 },
  zebra:{ mode:'mounted',seat:.72 }, yak:{ mode:'mounted',seat:.83 },
  shantak:{ mode:'flying',seat },
  galley:{ mode:'aboard',seat:.5 }, black:{ mode:'aboard',seat:1.24 },
} as const

export type Kind = keyof typeof rigs
export type Station = [kind:Kind, home:string, point:Vec3, yaw?:number]
export type Vehicle = ReturnType<typeof fleet>[number]

export function fleet() {
  return stations.map(([kind,home,p,yaw=0])=>{
    const rig=rigs[kind], station=new Vector3(...p)
    return {
      id:home+'/'+rig.mode,home,kind,...rig,frame:'surface' as FrameId,
      station,stationYaw:yaw,position:station.clone(),yaw,
    }
  })
}
