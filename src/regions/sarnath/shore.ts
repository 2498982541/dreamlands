import { Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { attachGarden } from '../../render/extensions/flora.ts'
import { plain, type MaterialFactory } from '../../render/material.ts'
import { release } from '../../travel/shapes.ts'
import { backdrop, reach } from '../hatheg-kla/display.ts'
import { water } from './plan.ts'

export const preview=new URLSearchParams(location.search).has('shot')

export async function shore(rt:SiteRuntime,span:number){
  const {site,root,gpu}=rt
  attachGarden(rt)
  reach(rt,{pebble:27,stone:60,'grass-rush':55})
  const land=await backdrop(rt,span,0x585634)
  if(!preview)return land
  const surface=new Mesh(new PlaneGeometry(2*span,2*span).rotateX(-Math.PI/2),new MeshBasicMaterial())
  await gpu.mesh(surface,{site,factory:ctx=>({...plain(ctx),surface:`
    uniform vec3 uDay;
    vec3 surface(){return vec3(.034,.106,.093)*(.29+uDay.x);}`})})
  surface.position.y=water-site.origin[1]
  root.add(surface)
  return ()=>{land();release(surface)}
}

export const reflection:MaterialFactory=ctx=>({
  ...plain(ctx),
  surface:`
    uniform mat4 viewMatrix;
    uniform vec3 uDay;
    vec3 surface(){
      vec3 n=normalize(vNormal)*mat3(viewMatrix);
      return vColour*(.16+.47*uDay.x)*(.7-.49*n.y);
    }`,
})
