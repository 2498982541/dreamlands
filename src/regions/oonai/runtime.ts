import { live,shade } from '../_kit-west/live.ts'
import { murmur } from '../../audio/scene.ts'
import { plain } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { polar,tau } from '../_kit-west/plan.ts'
import { life } from '../../render/extensions/life.ts'
import { group } from '../../life/motion.ts'
import type { Group } from '../../life/data.ts'

const dancers:Group[]=[5,9].map((r,j)=>({
  kind:j?'noblewoman':'sailor',action:'walk',count:6,awake:[18,5],
  path:Array.from({length:12},(_,i)=>polar(r+.94*Math.cos(i*1.57),(j?1:-1)*tau*i/12,.033)),
}))
export const attach=live([],async rt=>{
  const dance=await life(rt.gpu).add(rt.site,'people',models=>dancers.flatMap((d,j)=>
    group(rt.site,d,models[d.kind],'people').map((motion,i)=>{
      const {body,move}=motion
      motion.move=t=>{
        move(t)
        const bar=(t*.25+i*.5+j*.25)%1
        const spin=Math.min(1,bar*3)
        body.yaw+=(j?1:-1)*tau*spin*spin*(3-2*spin)
        body.bank=.063*Math.sin(tau*bar*2)
      }
      return motion
    })))

  const lamps=await shade(rt,'lanterns',ctx=>({...plain(ctx),surface:`
    uniform vec3 uDay;
    uniform float uTime;
    vec3 surface(){return vColour*(.34+(1.-uDay.x)*(6.2+sin(.12*uTime+vChart.x)));}`}))
  const floor=await shade(rt,'parquet',ctx=>({...plain(ctx),
    vertex:'out vec2 stage; void deform(inout vec3 p,inout vec3 n,inout vec3 t){stage=p.xz;}',
    surface:realmGLSL+`
      uniform vec3 uDay;
      uniform float uTime;
      in vec2 stage;
      vec3 surface(){
        vec3 tile=impasto(normalize(vNormal),normalize(vFlow),vChart,1.,vColour,1.);
        vec2 p=stage+vec2(.003);
        float ray=atan(p.x,p.y),r=length(p);
        vec3 beam=.51+.45*cos(3.*ray+vec3(0.,2.,4.)+.46*r+.027*uTime);
        return tile+(1.-uDay.x)*(.12+.35*vColour)*beam*(1.+.53*cos(16.*ray));
      }`}))
  const song=await murmur(rt,'lute-oonai',(x,z,hour)=>(hour>=18||hour<5)?.91*Math.max(0,1-Math.hypot(x,z)/86):0)
  return ()=>{dance();song();floor();lamps()}
})
