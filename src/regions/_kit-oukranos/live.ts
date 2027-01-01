import { InstancedBufferAttribute, InstancedMesh, Matrix4 } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { attachGarden, beforePlants } from '../../render/extensions/flora.ts'
import { plain, type Drawable,type MaterialFactory,type SurfaceMaterial } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { ranges } from '../../stream/cells.ts'
import { floats } from '../_kit-ulthar/open.ts'
import { reach } from '../_kit-ulthar/reach.ts'

const shoots:Record<string,number>=reach

export function distances(rt:SiteRuntime,radius:number,extra:Record<string,number>={}) {
  attachGarden(rt)
  for(const group of rt.root.children) {
    const name=group.name
    const reachTo=extra[name]??shoots[name]??(name.startsWith('near-')?32:name.startsWith('high-')?163:name.startsWith('house-')?137:0)
    if(!reachTo) continue
    for(const mesh of group.children) if(mesh instanceof InstancedMesh) {
      const end=reachTo+mesh.boundingSphere!.radius
      ranges.set(mesh,d=>{mesh.visible=d<end})
    }
  }
  // Street detail beyond a wall or a dense canopy is occluded.
  // Keep the skyline through gaps. The stream resets the view on every rebase.
  const parent=rt.root.parent!,outline=parent.getObjectByName('offshore')!
  const shield:Record<string,number>={thran:204,kled:112,hlanith:47,kiran:38}
  const cover=shield[rt.site.id]
  return beforePlants(rt.gpu,({frame,eye,uniforms})=>{
    // Beneath the Enchanted Wood's canopy only the skyline crosses the boughs.
    const limit=radius*rt.gpu.quality.lodScale*(1-.3*uniforms.uClimate.value.y)
    if(rt.root.visible&&parent.position.length()>Math.max(limit,rt.site.radius*1.5)) {
      rt.root.visible=false
      outline.visible=true
    }
    if(!cover||!rt.root.visible||frame!=='surface') return
    const {x,z}=parent.position, game=window.dreamlands?.game
    const r=Math.hypot(x,z)
    if(!game || r>cover*3.5 || eye[1]>rt.site.anchors[rt.site.id].position[1]+cover*.26) return
    for(const {stream,site} of game.stream.entries) {
      if(site.frame!==frame || !stream.detailed || stream.pinned) continue
      const target=stream.root.position, d=Math.hypot(target.x,target.z)
      if(d<Math.max(850,site.radius*5)+cover) continue
      // At a tangent the nearest roofs disappear before the district centre.
      const along=(x*target.x+z*target.z)/d
      const behind=along>0 && Math.abs(x*target.z-z*target.x)<d*cover+along*site.radius
      if(r<cover||behind) stream.rebase(eye,rt.gpu.quality.lodScale,false)
    }
  })
}

const kindle:MaterialFactory=ctx=>{
  const lamp=ctx.object.name==='lamp-glass'
  return {...plain(ctx),surface:realmGLSL+`
    uniform vec3 uDay;
    vec3 surface(){
      vec3 rgb=impasto(normalize(vNormal),normalize(vFlow),vChart,vTone,vColour,1.);
      float bright=${lamp?'(1.-uDay.x)*2.3':'1.52*uDay.y*smoothstep(.26,.91,uDay.y)'};
      return rgb+vColour*bright*exp(-length(vView)/uHazeDistance);
    }`}
}

export async function light(rt:SiteRuntime,name:string) {
  const {geometry,material}=(await rt.use(name,kindle)).children[0] as Drawable
  const offset=(material as SurfaceMaterial).uniforms.uOffset.value.toArray()
  const data=floats(rt,name),count=data.length/16
  const mesh=new InstancedMesh(geometry,material,count)
  const m=new Matrix4(),tone=new Float32Array(count*2)
  mesh.name=name
  for(let i=0;i<count;i++) {
    mesh.setMatrixAt(i,m.fromArray(data,16*i))
    tone[i*2+1]=1
  }
  mesh.instanceColor=new InstancedBufferAttribute(tone,2)
  await rt.gpu.mesh(mesh,{site:rt.site,chunk:{name,offset},factory:kindle})
  rt.root.getObjectByName(name)!.add(mesh)
  const off=beforePlants(rt.gpu,({uniforms})=>{
    if(name==='lamp-glass') mesh.visible=uniforms.uDay.value.x<.995 && rt.root.parent!.position.length()<420
  })
  return ()=>{off();mesh.removeFromParent();mesh.material.dispose();mesh.dispose()}
}
