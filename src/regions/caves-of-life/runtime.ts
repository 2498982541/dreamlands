import { cliffs } from '../_kit-rock/cliff.ts'
import { kindle } from '../../render/extensions/fires.ts'
import { grottoes } from './site.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { scenery } from '../../render/realms/scenery.ts'
import { effect,light,live,watch } from '../_kit-middle/live.ts'
import { murmur } from '../../audio/scene.ts'
import { smooth } from '../_kit-middle/plan.ts'
export const attach=live([],async rt=>{
  const roof=await cliffs(rt,'vault-chalk',2)
  const glow=kindle(rt.gpu,rt.site,grottoes.map(([x])=>({at:[x,1,-6],ink:0x91d3ab,power:1.21,reach:13,flicker:.05})))
  const water=await effect(rt,'spring-water',ctx=>({
    ...light(1,'p.y+=.013*sin(.046*uTime+4.*p.x+3.*p.z);')(ctx),
    surface:realmGLSL+`
      uniform float uTime;
      vec3 surface() {
        vec2 p=worldAt().xz;
        float eddy=fleck(.91*p+.013*uTime)+.37*fleck(2.16*p-.021*uTime);
        float glint=pow(1.-abs(dot(normalize(vView),normalize(vNormal))),3.);
        return vColour*vec3(.28,.24,.19)*(.46+.71*eddy)+glint*vec3(.09,.18,.2);
      }`,
  }))
  const mist=await effect(rt,'warm-mist',ctx=>({
    ...light(1,'p.x+=1.3*sin(p.z*.21+uTime*.013);p.y+=.19*sin(p.x*.51+uTime*.023);')(ctx),
    surface:'vec3 surface(){return vec3(.83,.66,.45);}',alpha:'.064*vColour.r',
  }))
  const core=await effect(rt,'chrysalis',ctx=>({
    ...light(1)(ctx),
    surface:realmGLSL+`
      vec3 surface() {
        vec3 n=normalize(vNormal)*(gl_FrontFacing?1.:-1.);
        vec3 shell=worked(n,normalize(vFlow),vChart,vTone,vColour);
        return shell*.57+vColour*.13;
      }`,
  }))
  const fern=await effect(rt,'fronds',scenery)
  const roots=[[-15,13],[-8,12],[7,9],[8,14],[15,9],[18,17],[26,11],[29,14],[-25,13],[-17,19]]
  const curled=[[-2,-6],[1.1,-6.8],[.42,-4.17],[23,-6],[22,-3.93],[-20,-6]]
  const sprouts=roots.map(([x,z],i)=>{
    const g=fern.clone()
    g.position.set(x,0,z)
    g.rotation.y=i*2.39
    g.scale.setScalar(.37)
    fern.parent!.add(g)
    return g
  })
  const young=curled.map(([x,z],i)=>{
    const g=core.clone()
    g.position.set(x,.02,z)
    g.rotation.y=i*2.39
    g.scale.setScalar(.73+.21*Math.sin(i))
    core.parent!.add(g)
    return g
  })
  core.visible=fern.visible=false
  let t=0
  const off=watch(rt,(x,y,z,_,dt)=>{
    const yaw=window.dreamlands?.game?.sim.yaw??0
    t+=dt
    for(const [i,plant] of sprouts.entries()) {
      const dx=x-plant.position.x,dz=z-plant.position.z,d=Math.hypot(dx,dz)
      plant.visible=Math.hypot(d,y)<83
      const grow=smooth((dx*Math.sin(yaw)+dz*Math.cos(yaw)-.48*d)*.64)*smooth((32-d)/14)
      plant.scale.setScalar(Math.min(1.19+.26*Math.cos(i),plant.scale.x+dt*grow*.24))
    }
    for(const [i,g] of young.entries()) {
      g.visible=Math.hypot(x-g.position.x,y,z-g.position.z)<82
      const inhale=Math.sin(t*1.62+i*2.27)
      g.scale.y=g.scale.x*(1.02+.14*inhale)
    }
  })
  const stop=await murmur(rt,'breath',(x,z)=>.48*smooth((21-Math.hypot(x,z+6))/12)*(.73+.27*Math.sin(t*1.62)))
  return ()=>{off();stop();roof();glow.put();for(const g of [water,mist,core,fern,...sprouts,...young]) g.removeFromParent()}
})
