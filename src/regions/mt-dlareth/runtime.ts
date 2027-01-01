import { effect,light,live,watch } from '../_kit-middle/live.ts'
import { kindle } from '../../render/extensions/fires.ts'
import { fire,light as burn } from '../pnath/flames.ts'

export const attach=live([{kind:'merchant',action:'sweep',path:[[-2.5,-44,47]],yaw:1.7}],async rt=>{
  const hearth=await effect(rt,'coals',light(4.38,`p.y+=.1*sin(.33*uTime+7.1*p.z);`))
  const flames=await burn(rt,fire(0,-42.95,44.1,1.9,[2.6,.72,.08],'forge'))
  const lamp=kindle(rt.gpu,rt.site,[{at:[0,-41.8,44.6],ink:0xff7a2c,power:3,reach:22,flicker:.8}])
  const age={value:0}
  const off=watch(rt,(x,y,z,_,dt)=>{
    if(age.value>0 || Math.hypot(x,y+44,z-54)<85) age.value+=dt
  })
  const sparks=await effect(rt,'sparks',ctx=>{
    ctx.uniforms.age=age
    const desc=light(3.2,`
    float phase=floor(p.y+.5);
    float t=clamp(age/12.-phase*.049,0.,1.);
    vec2 wind=vec2(sin(phase*231.3),cos(phase*127.3));
    p.y+=-phase+t*(146.+wind.x*38.);
    p.xz+=t*t*wind*93.+t*vec2(34.,-12.);
    p.xz+=sin(vec2(6.,11.)*t+phase)*sin(t*3.14159)*3.;
    vColour=mix(vColour,vec3(.89,.93,1.),t*t);`)(ctx)
    desc.vertex='uniform float age;'+desc.vertex
    return desc
  })
  return ()=>{off();lamp.put();flames.put();hearth.removeFromParent();sparks.removeFromParent()}
})
