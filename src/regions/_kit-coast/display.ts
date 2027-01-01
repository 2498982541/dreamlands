import { attachGarden } from '../../render/extensions/flora.ts'
import { DataTexture, InstancedMesh, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { layers } from '../../render/uniforms.ts'
import { plain } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { release } from '../../travel/shapes.ts'
import { shelter } from './depth.ts'
import { ranges } from '../../stream/cells.ts'

export function levels(rt:SiteRuntime,extra:Record<string,number>={}) {
  attachGarden(rt)
  const {root}=rt
  for(const group of root.children) {
    const range=extra[group.name]
    if(!range) continue
    for(const mesh of group.children) if(mesh instanceof InstancedMesh) {
      const reach=range+mesh.boundingSphere!.radius
      ranges.set(mesh,d=>{ mesh.visible=d<reach })
    }
  }
}

// Isolated views have neither the ocean nor the world clipmaps.
export async function preview(rt:SiteRuntime,hours:number[]) {
  const {site,events,root,gpu}=rt
  const stop=shelter(rt)
  const params=new URLSearchParams(location.search)
  if(!params.has('shot')&&!params.has('fly')) return stop
  const own=params.get('shot')===site.id
  const hour=hours[Number(params.get('view'))]
  const off=events.on('tick',({clock})=>{if(own) clock.hours=hour})
  // The site viewer normally has a fixed daylight dome. The moon needs the world sky.
  const sky=own && hour===336
  const immersion=gpu.frame.uClimate.value.w
  const {uLayer,uRegionMap,uClimate}=gpu.frame
  const region=new DataTexture(new Uint8Array([0,0,0,128]),1,1)
  if(sky) {
    await gpu.texture(region,4)
    uLayer.value=layers.surface
    uClimate.value.w=0
    uRegionMap.value=region
  }
  const bank=site.terrain!, [l,b,r,f]=bank.bounds
  const g=new PlaneGeometry(r-l,f-b,108,124).rotateX(-Math.PI/2).translate((l+r)/2,0,(b+f)/2)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++) {
    const {height,ground}=bank.sample(p.getX(i),p.getZ(i),-19)
    p.setY(i,height-.023)
    g.attributes.uv.setX(i,ground==='stone'?1:ground==='sand'?.74:0)
  }
  g.computeVertexNormals()
  const meshes:Mesh[]=[]
  for(const water of [false,true]) {
    if(water&&!own) continue
    const m=new Mesh(water?new PlaneGeometry(16000,16000).rotateX(-Math.PI/2):g,new MeshBasicMaterial())
    m.name=water?'sea':'banks'
    await gpu.mesh(m,{site,factory:ctx=>({
      ...plain(ctx),
      vertex:`void deform(inout vec3 p,inout vec3 n,inout vec3 t){ vChart=p.xz; vUv.y=p.y; }`,
      discard:water?plain(ctx).discard:'bool clipped(){ return vUv.y<0.; }',
      surface:realmGLSL+`
        uniform vec3 uDay;
        vec3 surface(){
          vec3 n=normalize(vNormal);
          float glint=fleck(vChart*vec2(.28,1.94));
          vec3 c=${water?'mix(vec3(.009,.16,.39),vec3(.08,.52,.66),glint)+vec3(smoothstep(.78,.93,glint))':
            'mix(vec3(.14,.31,.043),vec3(.58,.44,.31),smoothstep(.41,.71,vUv.x))'};
          ${water?'':'c=mix(c,vec3(.19,.19,.23),smoothstep(.79,.95,vUv.x));'}
          vec3 ink=${site.realm.id}(n,normalize(vFlow),vChart,.78+.2*glint,c,1.);
          ${water?`
            vec3 lunar=normalize(vec3(-uSun.x*.92,.14-.4*uSun.y,-.86));
            vec3 ray=normalize(vView)*mat3(viewMatrix);
            float ripple=fleck(vChart*vec2(.23,3.4)+glint);
            float track=dot(normalize(ray.xz),normalize(lunar.xz));
            float path=smoothstep(.972,.999,track+.013*(ripple-.5));
            float moon=(.5-.5*cos(6.283185*uDay.z))*(1.-uDay.x);
            ink+=vec3(.52,.73,1.)*moon*path*(.15+2.*smoothstep(.59,.83,ripple));
          `:''}
          return ink;
        }`,
    })})
    root.add(m)
    meshes.push(m)
  }
  return ()=>{
    stop()
    off()
    meshes.forEach(release)
    if(sky) {
      uLayer.value=0
      uClimate.value.w=immersion
      uRegionMap.value=null
      region.dispose()
    }
  }
}
