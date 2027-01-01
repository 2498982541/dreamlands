import { Mesh, MeshBasicMaterial, PlaneGeometry, type DataTexture } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { frameToLocal } from '../../core/coordinates.ts'
import { plain } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { port } from './plan.ts'

// The isolated site viewer has no world. Use the same heights there, too.
// The city verifier loads the full world, its clipmaps and ocean.
async function isolated(rt:SiteRuntime,t:DataTexture) {
  const data=t.image.data!
  const meshes:Mesh<PlaneGeometry,MeshBasicMaterial>[]=[]
  for(const water of [false,true]) {
    const n=water?1:133
    const g=new PlaneGeometry(water?18000:1596,water?18000:1596,n,n).rotateX(-Math.PI/2)
    const p=g.attributes.position
    if(!water) for(let i=0;i<p.count;i++) {
      const k=(i%134+Math.floor(i/134)*400)*12
      const h=(data[k]+data[k+1]*256)/8-3000
      p.setXYZ(i,...frameToLocal(port,[1054+p.getX(i),h,1566+p.getZ(i)]))
    }
    g.computeVertexNormals()
    const mesh=new Mesh(g,new MeshBasicMaterial())
    mesh.name=water?'sea':'banks'
    await rt.gpu.mesh(mesh,{site:rt.site,factory:ctx=>({...plain(ctx),surface:realmGLSL+`
      vec3 surface(){
        vec3 n=normalize(vNormal), p=vView*mat3(viewMatrix)+uCameraMod;
        float glint=fleck(p.xz*vec2(.28,1.82));
        vec3 c=${water?'mix(vec3(.012,.19,.37),vec3(.15,.77,.86),glint)+vec3(smoothstep(.78,.86,glint))':
          'mix(vec3(.24,.31,.18),vec3(.89,.95,1.),smoothstep(520.,828.,p.y+glint*82.))'};
        return impasto(n,normalize(vFlow),p.xz,1.,c,1.);
      }`})})
    rt.root.add(mesh)
    meshes.push(mesh)
  }
  return ()=>{
    for(const m of meshes) {
      m.removeFromParent()
      m.material.dispose()
      m.geometry.dispose()
    }
  }
}

export async function coast(rt:SiteRuntime,preview:boolean) {
  const t=rt.textures.get('estuary/0/0') as DataTexture
  if(preview && !location.pathname.endsWith('/celephais/view.html')) return isolated(rt,t)
  const {uEstuary}=rt.gpu.frame
  uEstuary.value=t
  return ()=>{ uEstuary.value=null }
}
