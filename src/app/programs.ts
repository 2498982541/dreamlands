import { DataArrayTexture, DataTexture, RGIntegerFormat, UnsignedIntType, Group, InstancedMesh, Mesh, MeshBasicMaterial, PlaneGeometry, Vector2, Vector3 } from 'three'
import type { EventBus } from '../core/events.ts'
import { planes,byteLength } from '../core/mesh.ts'
import type { SiteDef, SiteRuntime } from '../core/site.ts'
import { aviary } from '../creatures/shantak/model.ts'
import { plumage } from '../creatures/shantak/clip.ts'
import { halter } from '../creatures/yak/model.ts'
import { factory } from '../life/animation.ts'
import type { Family } from '../life/data.ts'
import { depthPaint } from '../regions/celephais/depth.ts'
import { mountain } from '../regions/sentinels/rock.ts'
import { tracks } from '../regions/sentinels/sand.ts'
import { limit } from '../render/extensions/life.ts'
import type { MaterialFactory } from '../render/material.ts'
import type { Resources } from '../render/resources.ts'
import { sites } from '../stream/registry.ts'
import { release, upload } from '../travel/shapes.ts'
import { boat } from '../vehicles/boats.ts'
import { galley } from '../vehicles/galley.ts'
import { painted } from '../vehicles/paint.ts'

const layouts=import.meta.glob<{sheets:string[]}>('../../build/layouts.json',{eager:true,import:'default'})

// Keep a reference to each streamed program across evictions. Materials use
// the same factories as play, with a single triangle for ANGLE's input layout.
export async function programs(gpu:Resources,events:EventBus,traveller:SiteDef) {
  const root=new Group(), tasks:Promise<unknown>[]=[]
  const empty=new DataTexture()
  const {sheets}=Object.values(layouts)[0]
  const integers=new DataArrayTexture(new Uint32Array(2),1,1,1)
  integers.format=RGIntegerFormat
  integers.type=UnsignedIntType
  tasks.push(gpu.texture(integers,8))
  const textures=new Map(sheets.filter(t=>t.startsWith(plumage)).map(t=>[t,empty]))
  const triangle=planes(new ArrayBuffer(byteLength(3,1)),3)
  triangle.index!.array.set([0,1,2])
  const plane=new PlaneGeometry()
  function packed(id:string,name:string,repeated:boolean,factory?:MaterialFactory) {
    const mat=new MeshBasicMaterial()
    const mesh=repeated ? new InstancedMesh(triangle,mat,1) : new Mesh(triangle,mat)
    mesh.name=name
    root.add(mesh)
    tasks.push(gpu.mesh(mesh,{site:sites[id],chunk:{name,offset:[0,0,0]},factory,textures}))
  }
  function plain(id:string,factory?:MaterialFactory) {
    const mesh=new Mesh(plane,new MeshBasicMaterial())
    root.add(mesh)
    tasks.push(gpu.mesh(mesh,{site:sites[id],factory}))
  }
  for (const repeated of [false,true]) {
    packed('celephais','skyline',repeated)
    packed('serannian','sky-quay',repeated)
    packed('sentinels','cairn',repeated)
    packed('giant-quarry','delvings',repeated)
  }
  packed('celephais','house-1',true)
  packed('celephais','terraces',false)
  packed('celephais','house-4',true)
  packed('sentinels','ridge-',true)
  packed('sentinels','watcher',false,mountain({value:0},{value:0},{value:new Vector2()},{value:new Vector3()}))
  plain('giant-quarry')
  plain('celephais',depthPaint)
  for (const family of Object.keys(limit) as Family[]) {
    plain('celephais',factory(integers,new Float32Array(limit[family]*16),family))
  }
  // The ships wait for the land, and their paint takes longer than anything else then.
  const fleet=[boat('fishing'),galley(false).root,galley(true).root]
  root.add(...fleet)
  tasks.push(...fleet.map(ship=>upload(ship,gpu,traveller,painted())))
  const site=sites.sentinels
  const rt:SiteRuntime={gpu,events,site,root,textures,anchors:site.anchors,
    async use(name,paint) {
      if (name===plumage+'0') packed(site.id,name,false,paint)
      return root
    }}
  await aviary(rt)
  const [line,prints]=await Promise.all([halter(rt),tracks(rt),...tasks])
  return ()=>{
    line.dispose()
    prints.dispose()
    for (const mesh of root.children) if (mesh instanceof InstancedMesh && mesh.geometry===triangle) mesh.dispose()
    release(root)
    integers.dispose()
    empty.dispose()
  }
}
