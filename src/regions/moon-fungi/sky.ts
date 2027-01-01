import { BackSide, CircleGeometry, DataTexture, LinearFilter, Mesh, MeshBasicMaterial, RedFormat, SphereGeometry } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import { plain } from '../../render/material.ts'
import { night } from '../../render/realms/night.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { release } from '../../travel/shapes.ts'

export async function firmament({site,gpu}:SiteRuntime) {
  const stars=new Mesh(new SphereGeometry(1,24,14),new MeshBasicMaterial())
  stars.name='firmament'
  stars.frustumCulled=false
  stars.renderOrder=100
  await gpu.mesh(stars,{site,factory:ctx=>({...plain(ctx),side:BackSide,
      vertex:`void deform(inout vec3 p,inout vec3 n,inout vec3 t){p=p*21300.-modelMatrix[3].xyz;}`,
      surface:`
        ${realmGLSL}
        uniform float uTime;
        uniform highp sampler2D uNoise;
        vec4 noise4(vec2 p){return texture(uNoise,p);}
        float storm(vec2 p){return noise4(p).r;}
        ${night}
        vec3 surface(){
          vec3 ray=normalize(vView)*mat3(viewMatrix);
          float d=length(ray-uSolar);
          float sun=2.6*(1.-smoothstep(.04,.042,d))+.89*exp(-33.*d)+.077*exp(-6.*d);
          return vec3(.0006+sun+stars(ray*83.,.043,.061)*2.5+stars(ray*169.,.039,.082)*.72);
        }`})})
  const stop=beforePlants(gpu,f=>{
    if(f.frame!=='moon') return
    f.dome=true
    f.sky=stars
  })
  return ()=>{ stop();release(stars) }
}

export async function sky(rt:SiteRuntime) {
  const {site,gpu,root,textures}=rt
  const clear=await firmament(rt)
  const disc=new Mesh(new CircleGeometry(1,190),new MeshBasicMaterial())
  disc.frustumCulled=false
  disc.name='earth'
  disc.renderOrder=95
  // Four byte channels carry four consecutive lunar pixels, one upload unit in all.
  const pixels=(textures.get('earth/0/0') as DataTexture).image.data as Uint8Array
  const earth=new DataTexture(pixels,1000,1000,RedFormat)
  earth.magFilter=earth.minFilter=LinearFilter
  await gpu.texture(earth,pixels.length)
  const altitude={value:0}
  await gpu.mesh(disc,{site,factory:ctx=>{
      ctx.uniforms.disc={value:earth}
      ctx.uniforms.altitude=altitude
      return {...plain(ctx),
        vertex:`
          uniform float altitude;
          void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
            float s=sin(altitude),c=cos(altitude);
            vec3 axis=vec3(0.,s,-c);
            p=12500.*(axis+13.*.049*(vec3(p.x,0.,0.)+p.y*vec3(0.,c,s)))-modelMatrix[3].xyz;
          }`,
        surface:`
          uniform highp sampler2D disc;
          // White cuts on a block inked blue. The air glows along the limb.
          vec3 surface(){
            float v=texture(disc,vUv).r*1.23, r=length(vUv-.5)*2.;
            vec3 sea=vec3(.006,.030,.115)*(.6+.8*vUv.y);
            vec3 c=sea*(1.-smoothstep(.02,.62,v))+vec3(.80,.93,1.1)*v;
            return c+vec3(.02,.16,.62)*smoothstep(.80,1.,r)*(1.-.6*smoothstep(.3,1.,v));
          }
        `}
  }})
  root.add(disc)
  return {
    show(t:number) {
      altitude.value=.03+.215*t
    },
    dispose(){ clear();release(disc);earth.dispose() },
  }
}
