import { plain } from '../../render/material.ts'
import { distances } from '../_kit-oukranos/live.ts'
import { live,shade } from '../_kit-west/live.ts'

export const attach=live([
  {kind:'priest',action:'stand',path:[[-4.66,18.26,1.2]]},
  {kind:'priest',action:'stand',path:[[4.66,18.26,1.2]]},
],async rt=>{
  const far=distances(rt,494,{'foliage-palm':183,'foliage-frond':28,'foliage-fan':58,'foliage-orchid':42})
  const flies=await shade(rt,'fireflies',ctx=>({...plain(ctx),vertex:`
    uniform float uTime;
    uniform vec3 uDay;
    out float glow;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t){
      float a=p.z*.31+uTime*.07;
      p+=vec3(cos(a),.45*sin(a*1.3),sin(a));
      glow=(1.-uDay.x)*smoothstep(.14,.99,sin(a*.85+p.x));
    }`,surface:`
    vec3 surface(){return vColour*glow*3.;}`,
    discard:'in float glow; bool clipped(){return glow<.14 || length(vView)>63.;}',
  }))
  return ()=>{far();flies()}
})
