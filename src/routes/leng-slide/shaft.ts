import { DoubleSide, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import type { MaterialFactory } from '../../render/material.ts'
import { plain } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { Shapes, release } from '../../travel/shapes.ts'
import type { Curve, Passage } from '../path.ts'
import { tunnel } from '../scenery.ts'

function chute(part:Curve) {
  const bed=new Shapes(),p=new Vector3(),f=new Vector3(),side=new Vector3(),up=new Vector3()
  bed.grid(10,Math.ceil(part.length/1.68),0xffffff,(u,v)=>{
    if(!u) {
      part.at(part.length*v,p,f)
      side.set(-f.z,0,f.x).normalize()
      up.crossVectors(side,f)
    }
    const x=2*u-1
    return p.clone().addScaledVector(side,2.24*x).addScaledVector(up,1.03*x**4-.09).toArray()
  })
  return bed.mesh('worn-slide')
}

const rock:MaterialFactory=ctx=>({
  ...plain(ctx),side:DoubleSide,
  surface:`${realmGLSL}
    uniform float span;
    vec3 surface(){
      vec2 q=vec2(vUv.y*span,vUv.x*${ctx.object.name==='worn-slide'?'4.48':'50.'});
      float bed=${ctx.object.name==='worn-slide'?'1.':'0.'};
      float seam=fleck(q*vec2(.16,1.87));
      float flint=fleck(q*vec2(.54,4.6)+seam);
      float r=length(vView);
      float sheen=exp(-4.2*abs(vUv.x-.5));
      float value=(.078+.4*bed*sheen+.16*seam)*(.46+.94*flint);
      float line=family(q.y+(.56*seam+.084*flint)*(1.-bed*.81),value,4.4);
      vec3 ink=mix(vec3(.49,.32,.17),vec3(.3,.33,.42),smoothstep(.08,.9,vUv.y));
      return .0016+ink*line*exp(-.043*r);
    }`,
})

// Keep the path's continuous camera BVH. Both shafts already have an angular
// chart, so the wall needs only a new material. The slide alone has a floor.
export function passages(rt:SiteRuntime,routes:Passage[]) {
  const restore:(()=>void)[]=[]
  for(const route of routes){
    if(route.id!=='leng-slide' && route.id!=='leng-well') continue
    for(const [i,shaft] of tunnel(route).meshes.entries()){
      const part=route.segments[i]
      const factory:MaterialFactory=ctx=>{
        ctx.uniforms.span={value:part.length}
        return rock(ctx)
      }
      const wall=new Mesh(shaft.geometry,new MeshBasicMaterial())
      const old=shaft.material
      const ready=rt.gpu.mesh(wall,{site:rt.site,factory}).then(material=>{shaft.material=material})
      restore.push(()=>void ready.then(()=>{shaft.material=old; wall.material.dispose()}))
      if(route.id==='leng-slide'){
        const bed=chute(part)
        const ready=rt.gpu.mesh(bed,{site:rt.site,factory}).then(()=>shaft.add(bed))
        restore.push(()=>void ready.then(()=>release(bed)))
      }
    }
  }
  return ()=>restore.forEach(f=>f())
}
