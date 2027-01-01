import { Color, InstancedMesh, LinearFilter, MathUtils, Mesh, Vector3 } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { plain, type MaterialFactory, type SurfaceMaterial } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { ranges } from '../../stream/cells.ts'

// Lomar is an island of moonlight inside the northern engraving. Keep the
// key across the street so that faces cut in opposite directions read differently.
export function illumination() {
  const direct={value:new Color()},ambient={value:new Color()},horizon={value:new Color()}
  const sun={value:new Vector3(.64,.57,.51).normalize()}
  const day={value:new Vector3()}
  function light(hour:number) {
    const altitude=Math.sin(Math.PI*(hour-6)/12)
    const t=MathUtils.smoothstep(altitude,-.24,.32)
    const dusk=1-MathUtils.smoothstep(Math.abs(altitude),.01,.32)
    day.value.set(t,dusk,0)
    direct.value.setRGB(.97+.22*t+.22*dusk,.96+.18*t,.94+.2*t-.19*dusk)
    ambient.value.setRGB(.164+.155*t,.177+.18*t,.239+.21*t)
    horizon.value.setRGB(.26+.33*t,.27+.36*t,.34+.38*t)
  }
  function apply(obj:Mesh) {
    const u=(obj.material as SurfaceMaterial).uniforms
    u.uDirect=direct
    u.uAmbient=ambient
    u.uSun=sun
    u.uHorizon=horizon
    u.uDay=day
  }
  return {light,apply}
}

export function distanceBands({root}:SiteRuntime) {
  for(const pivot of root.children) {
    if(!pivot.name.startsWith('far-')) continue
    const name=pivot.name.slice(4)
    const near=root.getObjectByName(name)!.children as InstancedMesh[]
    const far=pivot.children as InstancedMesh[]
    const cutoff=name==='fathers'?34:name==='causeway'?86:name==='ramparts'?68:38
    for(const [i,m] of near.entries()) {
      const distance=m.boundingSphere!.radius*.78+cutoff
      far[i].visible=false
      ranges.set(m,d=>{
        m.visible=d<distance
        far[i].visible=!m.visible
      })
    }
  }
}

export const pavement:MaterialFactory=ctx=>{
  const slab=ctx.textures.get('shadow/0/0')!
  slab.magFilter=LinearFilter
  ctx.uniforms.bakedShade={value:slab}
  return {...plain(ctx),
    vertex:`out vec3 floorPoint;
      void deform(inout vec3 p,inout vec3 n,inout vec3 t){floorPoint=p;}`,
    surface:realmGLSL+`
      in vec3 floorPoint;
      uniform highp sampler2D bakedShade,uNoise;
      vec3 surface(){
        vec2 p=floorPoint.xz;
        vec2 tile=p*vec2(.53,.72);
        vec2 joint=abs(fract(tile+.5)-.5);
        float aa=.004+.65*length(fwidth(tile));
        float seam=1.-smoothstep(.0,aa,min(joint.x,joint.y));
        vec4 wash=filteredNoise(uNoise,p*.44);
        vec4 stroke=filteredNoise(uNoise,p*vec2(2.,6.)+wash.rb);
        vec4 tooth=filteredNoise(uNoise,p*vec2(7.,23.)+1.76*stroke.rg);
        float wear=.86*wash.r+.5*stroke.g+.28*tooth.a;
        float vein=abs(fract(p.x*.061+p.y*.144+.74*wear)-.5);
        float fissure=1.-smoothstep(.002,.035,vein);
        vec3 n=normalize(vNormal);
        float grain=mix(.5,pigment(floor(tile)).x,bandwidth(tile));
        float tone=.46+.25*grain+.14*wear-(.29*seam+.21*fissure)*bandwidth(tile);
        float path=abs(abs(p.x)-9.45);
        float key=1.-smoothstep(.22,.22+aa,path);
        float rim=1.-smoothstep(.026,.026+aa,abs(path-.44));
        tone*=1.-(.61*key+.38*rim)*bandwidth(tile)*step(p.y,106.);
        vec3 tileColour=mix(vec3(.42,.418,.461),vec3(.67,.629,.576),grain);
        vec3 ray=normalize(vView)*mat3(viewMatrix);
        vec3 N=n*mat3(viewMatrix);
        float sheen=pow(max(0.,dot(reflect(ray,N),uSun)),17.);
        vec3 reflection=(.28+.67*wear)*sheen*vec3(.55,.515,.46);
        float shade=mix(texture(bakedShade,(p*2.+vec2(240.,224.))/480.).r,.83,smoothstep(107.,117.,p.y));
        float sun=max(0.,dot(N,uSun));
        vec3 illumination=.63*uAmbient+uDirect*(.22+.55*sun);
        vec3 marble=tileColour*(.62+.37*stroke.r+.36*tooth.b)*tone*illumination;
        return (marble+reflection)*(.16+.66*shade);
      }`}
}
