import { MathUtils, Vector3, type DataTexture, type InstancedMesh } from 'three'
import { grove } from '../../flora/forest.ts'
import type { SiteRuntime } from '../../core/site.ts'
import type { Frame, RenderExtension } from '../graph.ts'
import type { Resources } from '../resources.ts'

type Step = (frame: Frame) => void
const worlds = new WeakMap<Resources,Step[]>()
export function beforePlants(gpu: Resources, update: Step) {
  const steps=worlds.get(gpu)!
  steps.push(update)
  return () => { steps.splice(steps.indexOf(update),1) }
}

export default function install(gpu: Resources): RenderExtension {
  const steps:Step[]=[]
  worlds.set(gpu,steps)
  return {passes:[{
    stage:'shadow', setSize(){}, dispose(){ worlds.delete(gpu) },
    render(f){ for (let i=0;i<steps.length;i++) steps[i](f) },
  }]}
}

// The nested crowns use a common prefix. Retire complete triangles
// gradually instead of dropping an entire layer as a cell crosses the eye.
export function attachGarden({root,gpu,site,textures}: SiteRuntime) {
  const parts=[...textures].filter(([key])=>key.startsWith('grove/')).sort((a,b)=>Number(a[0].split('/')[2])-Number(b[0].split('/')[2]))
    .map(([,t])=>(t as DataTexture).image.data as Uint8Array)
  if(parts.length) {
    const bytes=new Uint8Array(parts.reduce((n,p)=>n+p.length,0))
    let at=0
    for(const p of parts) { bytes.set(p,at); at+=p.length }
    void grove(gpu,site,root,new Float32Array(bytes.buffer),step=>beforePlants(gpu,step))
  }
  const centre=new Vector3()
  for (const pivot of root.children) {
    if (!pivot.name.startsWith('foliage-')) continue
    for (const mesh of pivot.children as InstancedMesh[]) {
      mesh.onBeforeRender=(_renderer,_scene,_camera,g)=>{
        const sphere=mesh.boundingSphere!
        const foot=gpu.frame.uDreamer.value
        centre.copy(sphere.center).applyMatrix4(mesh.matrixWorld)
        const d=(Math.min(centre.length(),centre.distanceTo(foot))-sphere.radius)/gpu.quality.lodScale
        const [core,small,medium,full]=g.userData.layers
        const n=full+(medium-full)*MathUtils.smoothstep(d,25,34)+
          (small-medium)*MathUtils.smoothstep(d,34,45)+(core-small)*MathUtils.smoothstep(d,45,62)
        g.setDrawRange(0,3*Math.round(n/3))
      }
    }
  }
}
