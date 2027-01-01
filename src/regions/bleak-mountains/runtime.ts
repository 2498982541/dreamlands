import { cliffs } from '../_kit-rock/cliff.ts'
import { DoubleSide } from 'three'
import { live,shade } from '../_kit-west/live.ts'
import { plain } from '../../render/material.ts'
import { giants } from './site.ts'
import { clamp } from '../_kit-west/plan.ts'

const silhouette=`
  in vec2 ground;
  float arm(vec2 p,vec2 a,vec2 b){
    vec2 d=b-a;
    return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));
  }
  bool clipped(){
    float h=ground.x< -34.?111.:ground.x>34.?92.:136.;
    float x=ground.x< -34.?-71.:ground.x>34.?69.:0.;
    float s=x==0.?1.:-1., v=(ground.y+14.)/(h+21.);
    vec2 p=vec2((ground.x-x-s*v*9.)*s,v*100.);
    float d=length((p-vec2(0.,86.))*vec2(1.,.77))-7.1;
    d=min(d,arm(p,vec2(0.,65.),vec2(0.,79.))-4.);
    d=min(d,length((p-vec2(0.,59.))*vec2(1.,.56))-12.);
    for(float k=-1.;k<=1.;k+=2.){
      vec2 q=p*vec2(k,1.);
      d=min(d,arm(q,vec2(5.,46.),vec2(9.,-2.))-4.8);
      vec2 elbow=vec2(18.,64.+k*12.);
      d=min(d,arm(q,vec2(6.,69.),elbow)-4.7);
      d=min(d,arm(q,elbow,vec2(24.,53.+k*27.))-3.4);
      d=min(d,length(q-vec2(24.,53.+k*27.))-4.);
    }
    return d>0.;
  }`
export const attach=live([],async rt=>{
  const stone=await cliffs(rt,'escarpment')
  const shadeOff=await shade(rt,'stride',ctx=>({...plain(ctx),side:DoubleSide,
    vertex:'out vec2 ground; void deform(inout vec3 p,inout vec3 n,inout vec3 t){ground=p.xz;}',
    discard:silhouette,surface:'uniform vec3 uDay; vec3 surface(){return vColour*(.42+.53*uDay.x);}',alpha:'.83',
  }))
  const breath=rt.root.getObjectByName('cold')!
  const cold=await shade(rt,'cold',ctx=>({...plain(ctx),
    surface:'uniform vec3 uDay;vec3 surface(){return vColour*(.54+.67*uDay.x);}',
    alpha:'.28*pow(abs(dot(normalize(vView),normalize(vNormal))),2.)',
  }))
  // Use the same joint positions as the silhouette on the plain.
  function limb(x:number,y:number,a:number,b:number,c:number,d:number) {
    const u=c-a,v=d-b
    const t=clamp(((x-a)*u+(y-b)*v)/(u*u+v*v))
    return Math.hypot(x-a-t*u,y-b-t*v)
  }
  let quiet=0
  function hush(level:number) {
    const {ui,state}=window.dreamlands
    const {ctx,mix}=ui!.audio
    const gain=1-.86*level
    mix.world.gain.setTargetAtTime(state.settings.controls!.ambience*.01*gain,ctx.currentTime,.33)
    mix.music.gain.setTargetAtTime(state.settings.controls!.music*.01*gain,ctx.currentTime,.33)
    quiet=level
  }
  const off=rt.events.on('tick',({clock})=>{
    const sim=window.dreamlands?.game?.sim
    if(!sim||!window.dreamlands.ui) return
    const x=sim.position.x-rt.site.origin[0],z=sim.position.z-rt.site.origin[2]
    let depth=0
    if(sim.frame==='surface' && sim.position.y<rt.site.origin[1]+4) for(const [u,h,s] of giants) {
      const v=(z+14)/(h+21)
      const q=(x-u-s*9*v)*s,a=Math.abs(q),b=100*v,k=Math.sign(q)
      const d=Math.max(7.1-Math.hypot(q,.77*(b-86)),4-limb(a,b,0,65,0,79),
        12-Math.hypot(q,.56*(b-59)),4.8-limb(a,b,5,46,9,-2),
        4.7-limb(a,b,6,69,18,64+k*12),3.4-limb(a,b,18,64+k*12,24,53+k*27),
        4-Math.hypot(a-24,b-53-k*27))
      depth=Math.max(depth,clamp(Math.min(d,z+14)*.45))
    }
    if(depth!==quiet) hush(depth)
    breath.visible=depth>0
    if(!depth) return
    const phase=(clock.hours*31)%1
    const d=.29+.67*phase
    breath.rotation.y=sim.facing+Math.PI
    breath.position.set(x-d*Math.sin(sim.facing),sim.position.y-rt.site.origin[1]+1.65+.24*phase,z-d*Math.cos(sim.facing))
    breath.scale.setScalar(depth*Math.sin(phase*Math.PI))
  })
  return ()=>{if(quiet) hush(0);off();stone();shadeOff();cold()}
})
