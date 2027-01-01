import { DoubleSide } from 'three'
import type { Attach } from '../../core/site.ts'
import { plain } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { levels,preview } from '../_kit-coast/display.ts'
import { ceiling, lid } from './pall.ts'
import { awaken } from './street.ts'

export const attach:Attach=async rt=>{
  const {events,root}=rt
  levels(rt,{joints:23,skulls:41,ribs:36,bones:80,drifts:110,galleries:510,spires:1500,'endless-wall':1460})
  const clouds=await rt.use('pall',lid)
  clouds.scale.setScalar(22)
  clouds.position.y=ceiling
  const air=await rt.use('silver-air',ctx=>({
    ...plain(ctx),side:DoubleSide,alpha:'density',
    vertex:`
      out vec3 mass;
      void deform(inout vec3 p,inout vec3 n,inout vec3 t) { mass=p*4.; }`,
    surface:realmGLSL+`
      in vec3 mass;
      uniform float uTime;
      float density;
      vec3 surface(){
        vec2 uv=vec2(mass.x+.23*mass.y+uTime*.006,mass.y*.21);
        float light=fleck(uv*.066)+.29*fleck(uv*.32);
        float side=1.-smoothstep(11.,40.,abs(mass.x));
        float high=smoothstep(2.,91.,mass.y)*(1.-smoothstep(110.,180.,mass.y));
        float fade=smoothstep(7.,56.,length(vView));
        density=side*fade*(.054+.34*high)*(.36+light);
        return (uAmbient*.94+uDirect*.48)*(.39+.66*light);
      }`,
  }))
  air.scale.setScalar(4)
  root.add(clouds,air)
  const stop=await preview(rt,[16.8,17.26,10,14])
  const off=events.on('tick',()=>{
    const sim=window.dreamlands?.game?.sim
    if(sim) awaken(sim)
  })
  return ()=>{ off(); stop(); root.remove(clouds,air) }
}
