import { Color, DoubleSide, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three'
import type { Attach, SiteRuntime } from '../../core/site.ts'
import type { SurfaceMaterial } from '../../render/material.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import { mount } from '../_kit-baharna/use.ts'
import { all, common, fixed, paint } from './paint.ts'
import { port, twilight } from './plan.ts'

// In the standalone viewer neither the ocean nor the fields are loaded.
async function sea(rt:SiteRuntime) {
  const mesh=new Mesh(new PlaneGeometry(15000,15000).rotateX(-Math.PI/2),new MeshBasicMaterial())
  await rt.gpu.mesh(mesh,{site:rt.site,factory:()=>({
    side:DoubleSide,vertex:fixed,discard:all,surface:`
      ${common}
      vec3 surface(){
        vec3 p=place(), ray=normalize(vView)*mat3(viewMatrix);
        float d=length(vView);
        float a=dabble(p.xz*vec2(.26,1.42)).b;
        float b=dabble(p.xz*vec2(.84,4.4)).a;
        float glow=smoothstep(.64,.855,.58*a+.42*b);
        float angle=1.-abs(ray.y);
        vec3 shade=mix(vec3(.015,.034,.10),vec3(.146,.072,.188),angle);
        return smoke(shade*(.28+1.34*a)+gold*glow*angle,d);
      }`
  })})
  rt.root.add(mesh)
  return ()=>{mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose()}
}

export const attach:Attach=async rt=>{
  const preview=new URLSearchParams(location.search).get('shot')===rt.site.id
  await mount(rt,paint,{lanterns:128,capitals:191})
  const remove=preview?await sea(rt):undefined
  const {root}=rt
  const far=root.getObjectByName('headlands')!
  const near=root.children.filter(p=>p!==far)
  for(const m of root.getObjectByName('glass-cliffs')!.children) {
    // The lit galleries supply the colour behind the glass. The outer skin owns the reveal.
    const material=(m as Mesh).material as SurfaceMaterial
    material.depthWrite=true
    material.visibility.visible=true
  }
  const sun=new Vector3(-.97,.069,.24).normalize()
  const air=new Color(twilight.horizon),light=new Color(twilight.ambient),key=new Color(twilight.direct)
  const oil=new Vector3(0,0,1)
  const off=beforePlants(rt.gpu,({eye,frame,uniforms:u})=>{
    if(frame!=='surface') return
    const d=Math.hypot(eye[0]-port.origin[0],eye[1]-101,eye[2]-port.origin[2]-194)
    far.visible=d>1020
    for(const p of near) p.visible=!far.visible
    const k=1-MathUtils.smoothstep(d,622,932)
    if(!k || eye[1]<0) return
    // A narrow range of twilight even at noon. Do not change dream time or lunar phase.
    u.uDay.value.x=MathUtils.lerp(u.uDay.value.x,.5+.19*u.uDay.value.x,k)
    u.uDay.value.y=MathUtils.lerp(u.uDay.value.y,.94,k)
    u.uSun.value.lerp(sun,k).normalize()
    u.uRealm.value.lerp(oil,k)
    u.uAmbient.value.lerp(light,.79*k)
    u.uDirect.value.lerp(key,.6*k)
    u.uHorizon.value.lerp(air,.74*k)
  })
  return ()=>{off();remove?.()}
}
