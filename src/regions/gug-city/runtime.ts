import { MathUtils, Mesh, Vector3 } from 'three'
import type { Attach } from '../../core/site.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import { marker, range } from '../pnath/distance.ts'
import { drone } from '../../audio/scene.ts'
import { kindle } from '../../render/extensions/fires.ts'
import { fire, light as shine, red, together, type Puff } from '../pnath/flames.ts'
import { avenue, doors, end, offset, pits, streets } from './avenue.ts'

export const attach:Attach=async rt=>{
  const {root,site,events}=rt
  const remove=marker(rt,'koth-entry')
  range(root,'floor-flag',0,86)
  range(root,'scree',0,84)
  range(root,'hearth',0,84)
  for(let i=0;i<4;i++) range(root,i?'grave-basalt-'+i:'lichened-slabs',0,194)
  for(let i=0;i<3;i++){
    range(root,i?'arch-basalt-'+i:'round-towers',0,246)
    range(root,'blind-arcade-'+i,0,246)
    range(root,'storeys-'+i,0,328)
  }
  const hands=['black-fur','claws'].map(name=>root.getObjectByName(name)!)
  const base=new Vector3(...site.origin),p=new Vector3()
  const sleepers=[drone('gug-breath',rt.events),drone('gug-breath',rt.events,6.3)]
  const flames=await shine(rt,together(
    ...doors.map(({fire:[x,y,z]})=>fire(x,y,z,2.7,red,'door')),
    ...pits.map(([x,z,r])=>fire(x,.25*r,z,r*.95,red,'pit',true)),
    // The lanes end in the smoke of all these fires, and the towers stand before it.
    {halo:[[0,-150,46],[offset*.4,-330,60],[offset,-520,70],[-150,-240,60],[190,-260,60],[-120,-470,60],[230,-520,60],[0,60,30]].map(([x,z,y]):Puff=>({at:[x,y,z],w:330,h:190,ink:[.17,.028,.012]}))},
  ))
  const lamps=kindle(rt.gpu,site,[
    ...doors.map(({glow})=>({at:glow,ink:0xff8a4a,power:5.6,reach:58,flicker:.7})),
    ...pits.map(([x,z,r])=>({at:[x,1.5+r,z] as [number,number,number],ink:0xff8040,power:4.2,reach:46,flicker:1})),
  ])
  let breathing=false
  const off=events.on('tick',()=>{
    const app=window.dreamlands,sim=app?.game?.sim
    if(!sim || sim.frame!=='underworld'){ sleepers.forEach(s=>s.set(0));return }
    p.copy(sim.position).sub(base)
    const {x,z}=p
    const approach=Math.hypot(x-offset,z-end)
    const strength=1-MathUtils.smoothstep(Math.abs(x-avenue(z)),164,247)
    const hush=MathUtils.smoothstep(approach,29,61)
    const close=z<20 && z>end && strength>.1 && Math.abs(p.y)<12
    if(close && !breathing && approach>62){
      breathing=true
      events.emit('event',{site:site.id,name:'breath'})
    }
    if(breathing && approach<32){
      breathing=false
      events.emit('event',{site:site.id,name:'silence'})
    }
    for(const [i,s] of sleepers.entries()){
      let distance=100
      for(const t of streets) if((t.k<3)===!i) distance=Math.min(distance,Math.hypot(x-t.x,z-t.z))
      const gain=close?(.18+.22*(1-MathUtils.smoothstep(distance,15,62)))*strength:0
      s.set(gain*(i?hush:1),Math.cos(sim.yaw)*(i?.65:-.65))
    }
    const paw=Math.hypot(p.x-11,p.z+64)<84
    for(const h of hands) h.visible=paw
    if(paw){
      const breath=.5-.5*Math.cos(2*Math.PI*sim.time/8.9)
      hands[0].position.y=hands[1].position.y=.067*breath
      hands[1].position.x=.043*breath
      for(const [i,h] of hands.entries()) h.traverse(o=>{
        if(!(o instanceof Mesh))return
        if(i) for(const c of o.material.uniforms.uInks.value) c.setHex(0xf2dcc0)
      })
    }
  })
  const light=beforePlants(rt.gpu,({frame,eye,uniforms:u})=>{
    if(frame!=='underworld') return
    const d=Math.hypot(eye[0]-base.x,eye[1]-base.y,eye[2]-base.z+241)
    flames.visible=d<760
    if(d>840) return
    const game=window.dreamlands?.game
    const x=eye[0]-base.x,z=eye[2]-base.z
    if(game && z<263 && z>end-48 && x> -165 && x<279 && Math.abs(eye[1]-base.y)<74){
      game.terrain.root.getObjectByName('underworld')!.visible=false
    }
    if(game?.sim.journey?.route.id==='koth' && z<end+6) return
    u.uHazeDistance.value=150+820*MathUtils.smoothstep(d,564,840)
    u.uHorizon.value.setHex(0x080202)
  })
  return ()=>{ lamps.put();flames.put();off();light();remove();sleepers.forEach(v=>v.dispose()) }
}
