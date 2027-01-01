import { beforePlants } from '../../render/extensions/flora.ts'
import { Group, MathUtils, Vector3 } from 'three'
import type { Attach } from '../../core/site.ts'
import { carved } from '../pnath/carved.ts'
import { marker, range } from '../pnath/distance.ts'
import { drone } from '../../audio/scene.ts'
import { circles, plain, warrens } from './plain.ts'
import { kindle } from '../../render/extensions/fires.ts'
import { light as shine, spectral, type Puff } from '../pnath/flames.ts'
import type { Vec3 } from '../../core/frames.ts'

export const attach:Attach=async rt=>{
  const {root,events,site}=rt
  range(root,'scree',0,55)
  for(const name of ['slate-headstones','salem-slate-1','salem-slate-2']) range(root,name,0,117)
  const [hound,reach,hock]=await Promise.all(['hound','reach','hock'].map(n=>rt.use(n,carved)))
  const pack=new Group()
  const figures=circles.map(([x,z,w,d],i)=>{
    const body=new Group(),torso=hound.clone()
    body.name='ghoul-'+i
    body.add(torso)
    const limbs=[-1,1].map(side=>{
      const arm=reach.clone(),leg=hock.clone()
      arm.position.set(.23*side,.46,.16)
      leg.position.x=.135*side
      arm.scale.x=leg.scale.x=side
      torso.add(arm)
      body.add(leg)
      return {arm,leg,side}
    })
    pack.add(body)
    return {body,limbs,torso,x,z,w,d,i}
  })
  // Corpse candles stand in the mouths of the dens and over the stolen graves.
  const dens=warrens.map(([x,z,a]):Vec3=>[x-1.5*Math.sin(a+.6),.3,z-1.5*Math.cos(a+.6)])
  const graves=plain.filter(t=>!t.rock && t.i%9===0).slice(0,34).concat(plain.slice(-14).filter((_,i)=>i%4===1)).map((t):Vec3=>[t.x+.9*Math.sin(t.yaw),.1,t.z+.9*Math.cos(t.yaw)])
  const candles=[...dens.map(at=>({at,h:1.5})),...graves.map((at,i)=>({at,h:.42+.05*(i%6)}))]
  const flames=await shine(rt,{
    flame:candles.flatMap(({at:[x,y,z],h},i)=>[0,1].map((k):Puff=>({at:[x+k*h*.4,y,z+k*h*.3*(i%2?1:-1)],w:h*.5,h:h*(1.1-.4*k),ink:spectral}))),
    halo:candles.map(({at:[x,y,z],h}):Puff=>({at:[x,y+.4*h,z],w:h*7,h:h*7,ink:[.30,.60,.44]})),
    spore:candles.flatMap(({at:[x,y,z],h},i)=>[0,1,2].map((k):Puff=>({at:[x+k-1,y,z+.5*(i%3)],w:.02,h:2+h,ink:spectral}))),
  })
  const lamps=kindle(rt.gpu,site,[
    ...dens.map(at=>({at:[at[0],2.6,at[2]] as Vec3,ink:0xb6dec8,power:2.5,reach:31,flicker:.5})),
    ...graves.map(([x,y,z])=>({at:[x,y+.9,z] as Vec3,ink:0xb6dec8,power:1.6,reach:14,flicker:.6})),
    // The grey twilight of the plain comes from far above and from the gulf behind the brink.
    {at:[90,230,150] as Vec3,ink:0xc6ccd0,power:.85,reach:760},
  ])
  root.add(pack)
  const release=marker(rt,'ladder-exit')
  const sound=drone('ghoul-meep',events,6.3)
  const base=new Vector3(...site.origin),p=new Vector3()
  const light=beforePlants(rt.gpu,({frame,uniforms:u})=>{
    if(frame!=='underworld' || p.length()>257) return
    if(!window.dreamlands?.game?.sim.journey){
      u.uHazeDistance.value=83+295*MathUtils.smoothstep(p.length(),143,257)
    }
  })
  let time=0,calling=false
  const off=events.on('tick',({seconds})=>{
    const app=window.dreamlands,sim=app?.game?.sim
    if(sim && sim.frame!=='underworld'){sound.set(0);return}
    if(app) p.copy(app.eye).sub(base)
    time+=seconds
    pack.visible=p.length()<138
    lamps.level=sim?.journey && !sim.journey.index ? 0 : 1
    sound.set(.29*(1-MathUtils.smoothstep(p.length(),29,137)))
    if(!pack.visible) return
    if(!calling){
      events.emit('sound',{site:site.id,name:'meeping'})
      calling=true
    }
    for(const {body,torso,x,z,w,d,i,limbs} of figures){
      const t=time*4/w+i*2.4,a=time*9+i
      const stride=.68*Math.sin(a)
      body.position.set(x+w*Math.sin(t),.875-.11*stride**2,z+d*Math.cos(t))
      body.rotation.y=Math.atan2(w*Math.cos(t),-d*Math.sin(t))
      torso.rotation.x=.42+.145*Math.sin(2*a)
      for(const {arm,leg,side} of limbs){
        leg.rotation.x=stride*side
        arm.rotation.x=-.71*Math.sin(a+.35)*side-.54
      }
    }
  })
  return ()=>{lamps.put();flames.put();off();light();release();sound.dispose();pack.removeFromParent()}
}
