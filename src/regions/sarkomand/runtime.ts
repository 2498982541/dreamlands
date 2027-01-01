import { Vector3 } from 'three'
import type { Attach } from '../../core/site.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import { surroundings } from '../../routes/sarkomand/surroundings.ts'
import { ceiling } from '../leng/print.ts'
import { glimmer } from './glimmer.ts'
import { lions } from './site.ts'
import type { Mesh, ShaderMaterial, Color } from 'three'

export const attach:Attach=async rt=>{
  const sky=await ceiling(rt,[430,1300]),release=surroundings(rt)
  const lid=rt.root.getObjectByName('cloud-lid') as Mesh
  lid.scale.setScalar(3.4)
  // Only the cloud is green. The stones under it keep the colours they were quarried in.
  const inks:Color[]=(lid.material as ShaderMaterial).uniforms.uInks.value
  inks[1].setHex(0x9cff81)
  const shine=await glimmer(rt)
  const base=new Vector3(...rt.site.origin),offset=new Vector3()
  const pair=rt.root.getObjectByName(lions)!,distant=rt.root.getObjectByName(lions+'-far')!
  const stop=beforePlants(rt.gpu,({eye,frame})=>{
    if(frame!=='surface') return
    offset.set(...eye).sub(base)
    sky.set(offset)
    const distance=offset.length()
    shine.lamps.level=distance<150 && Math.hypot(offset.x+7,offset.z)<14 && offset.y<3 ? 1 : 0
    shine.flames.visible=distance<190
    if(offset.y< -12 && Math.hypot(offset.x+7,offset.z)<9.5) return
    pair.visible=distance<56
    distant.visible=distance>=56 && distance<440
  })
  return ()=>{shine.put();stop();release();sky.dispose()}
}
