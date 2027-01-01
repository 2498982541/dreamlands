import { DoubleSide, MathUtils } from 'three'
import type { Attach } from '../../core/site.ts'
import { plain } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { levels, preview } from '../_kit-coast/display.ts'
import { margin } from './site.ts'
import { singing } from './voices.ts'

import { night, type Ink, type Lamp } from '../_kit-west/night/index.ts'
import { arbours, level } from './site.ts'

// A lamp of rose glass hangs in every arbour, and the sea before the flowers repeats them.
const rose:Ink=[1.9,.62,.40]
const lamps:Lamp[]=arbours.map(([x,z,s])=>{ const h=level(x,z); return {at:[x,h+6.2*s,z],hung:h+9*s,ink:rose,power:4,reach:12*s,size:2.4*s,...(z>140?{water:.2}:{})} })

export const attach:Attach=async rt=>{
  const {root,site,events}=rt
  levels(rt,{sleepers:62,'petal-fall':36})
  const stop=await preview(rt,[11.68,13,17.7]),rot={value:0}
  const group=root.getObjectByName('blossom')!
  const flowers=await rt.use('blossom',ctx=>{
    ctx.uniforms.rot=rot
    return {
      ...plain(ctx),side:DoubleSide,
      vertex:`
        uniform float rot;
        void deform(inout vec3 p,inout vec3 n,inout vec3 t){
          vec2 r=p.xz-uv;
          p.xz+=r*rot*.56;
          p.y+=rot*length(r)*.64;
          float black=1.-smoothstep(.13,.26,length(r));
          vColour=mix(vColour,mix(vec3(.86,.79,.63),vec3(.052,.013,.048),black),rot);
        }`,
      surface:realmGLSL+`
        vec3 surface(){
          vec3 n=normalize(vNormal);
          return impasto(dot(n,vView)>0.?-n:n,normalize(vFlow),vChart,vTone,vColour,1.);
        }`,
    }
  })
  group.add(flowers)
  const reeds=root.getObjectByName('lilies')!
  const dark=night(rt,{lamps})
  const voices=singing(rt)
  const off=events.on('tick',({seconds})=>{
    const app=window.dreamlands
    if(!app) return
    const sim=app.game?.sim, p=sim?sim.position:app.eye
    const x=p.x-site.origin[0],z=p.z-site.origin[2], d=Math.hypot(x,z-164)
    reeds.visible=group.visible=d<112
    const wind=MathUtils.smoothstep(margin(x)-z,16,23)
    rot.value=sim ? MathUtils.damp(rot.value,wind,2.9,seconds) : wind
    if(!app.ui || !seconds) return
    voices.step((1-MathUtils.smoothstep(d,49,230))*(1-rot.value),seconds)
  })
  return ()=>{dark();off();stop();flowers.removeFromParent();voices.dispose()}
}
