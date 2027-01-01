import { cliffs } from '../_kit-rock/cliff.ts'
import { live,shade } from '../_kit-west/live.ts'
import { plain } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'

export const attach=live([
  {kind:'raven',action:'glide',count:7,path:[[-20,55,48],[10,62,0],[34,51,-47],[68,62,48]]},
],async rt=>{
  const ground=await cliffs(rt,'escarpment')
  const bell=await shade(rt,'bell',ctx=>({...plain(ctx),
  vertex:`uniform float uTime;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
      float a=.38*sin(uTime*.025);
      mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));
      p.yz=r*p.yz; n.yz=r*n.yz; t.yz=r*t.yz;
    }`,
  surface:realmGLSL+'vec3 surface(){return impasto(normalize(vNormal),normalize(vFlow),vChart,1.,vColour,1.);}',
}))
  return ()=>{ground();bell()}
})
