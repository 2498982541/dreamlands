import { MathUtils, Vector3 } from 'three'
import type { Attach } from '../../core/site.ts'
import { ceiling, models, print } from './print.ts'
import { drone } from '../../audio/scene.ts'
import { kindle } from '../../render/extensions/fires.ts'
import { fire, light } from '../pnath/flames.ts'
import { hearth } from './site.ts'
import { tau } from './stone.ts'

export const attach:Attach=async rt=>{
  const {events,site,root}=rt
  const time={value:0}, feet={value:new Float32Array(14)}, twist={value:0}
  const factory=print(time,feet)
  const [{parts,remove},cloud]=await Promise.all([models(rt,ctx=>{
    const mat=factory(ctx)
    if(ctx.object.name==='horned'){
      ctx.uniforms.twist=twist
      mat.vertex=`uniform float twist;
        void deform(inout vec3 p,inout vec3 n,inout vec3 t){
          float f=clamp((p.y-.53)*1.31,0.,1.);
          float a=f*.72*sin(twist*2.86+modelMatrix[0].x*3.);
          mat2 bend=mat2(cos(a),sin(a),-sin(a),cos(a));
          p.xz=bend*p.xz;
          p.x+=f*f*a*.36;
          p.y-=.18*f*(1.-abs(a));
          n.xz=bend*n.xz;
          t.xz=bend*t.xz;
        }`
    }
    return mat
  }),ceiling(rt)])
  const flames=await light(rt,fire(hearth[0],-1.25,hearth[1],2.3,[2.5,.8,.13],'leng',true))
  const lamp=kindle(rt.gpu,site,[{at:[hearth[0],.1,hearth[1]],ink:0xff9a48,power:2.4,reach:28,flicker:1}])
  const dancers=Array.from({length:7},(_,i)=>{
    const model=i ? parts.horned.clone() : parts.horned
    if(i) parts.horned.parent!.add(model)
    model.scale.setScalar(.948+.046*Math.sin(i*2.34))
    return model
  })
  const base=new Vector3(...site.origin), eye=new Vector3(), foot=new Vector3()
  const pipes=drone('leng-pipe',events)
  const loose=root.children.filter(p=>p.name.startsWith('scree'))
  const view=site.views[Number(new URLSearchParams(location.search).get("view"))]
  let moving=false
  const off=events.on('tick',({seconds})=>{
    const game=window.dreamlands, sim=game?.game?.sim
    if(sim && sim.frame!=='surface') { pipes.set(0); return }
    if(game) eye.copy(game.eye).sub(base)
    else eye.set(...view.eye)
    foot.copy(sim ? sim.position : eye)
    if(sim) foot.sub(base)
    cloud.set(eye)
    const range=eye.length(),near=range<134
    parts.granite.visible=near
    parts['far-huts'].visible=!near
    parts.apron.visible=range<165
    for(const bed of loose) bed.visible=near
    time.value+=seconds
    const d=Math.hypot(foot.x,foot.z-hearth[1],foot.y+1.33)
    const play=d>(moving?10:13)
    if(play!==moving){
      moving=play
      events.emit('event',{site:'leng',name:moving?'dance':'still'})
    }
    pipes.set(.7*(1-MathUtils.smoothstep(d,17,99)))
    if(play) twist.value+=seconds
    for(const [i,actor] of dancers.entries()){
      const a=i*tau/7+.17*twist.value+.056*Math.sin(i*42+twist.value*2)
      const r=3.1+.42*Math.sin(i*3.77+twist.value*2.41)
      const h=.38*Math.max(0,Math.sin(i*5+twist.value*3.7))
      const x=Math.sin(a)*r,z=Math.cos(a)*r
      actor.visible=range<119
      actor.position.set(x,-1.33+(moving?h:0),z+hearth[1])
      actor.rotation.y=a+Math.PI+.74*Math.cos(i*5+twist.value*1.9)
      feet.value[2*i]=x
      feet.value[2*i+1]=z
    }
  })
  return ()=>{off(); lamp.put(); flames.put(); cloud.dispose(); pipes.dispose(); remove(); dancers.slice(1).forEach(d=>d.removeFromParent())}
}
