import { effect,live } from '../_kit-middle/live.ts'
import { murmur } from '../../audio/scene.ts'
import { water } from '../_kit-west/water.ts'
import { light, type Puff } from '../pnath/flames.ts'
import { random } from '../../core/random.ts'

const white:Puff['ink']=[.86,.95,1]
export const attach=live([
  {kind:'priest',action:'walk',path:[[9,0,0],[0,0,9],[-9,0,0],[0,0,-9]],count:3},
  {kind:'woman-with-jar',action:'stand',path:[[-4,0,5]],yaw:2.51},
],async rt=>{
  const spring=await effect(rt,'source',water(9,.9))
  const rng=random('spray of the fount')
  const round=(r:number,y:number,w:number,h=w):Puff=>{ const a=rng()*6.283; return {at:[r*Math.sin(a),y,r*Math.cos(a)],w,h,ink:white} }
  const spray=await light(rt,{
    mist:[
      // Where it leaves the basin, all the way up, and the head that breaks at the top.
      ...Array.from({length:22},()=>round(1.2+2*rng(),1.3+rng(),1.5+1.8*rng())),
      ...Array.from({length:40},(_,i)=>round(.6+.8*rng(),4+i*2,2.6+2*rng())),
      ...Array.from({length:26},()=>round(5*rng(),79+9*rng(),6+5*rng())),
    ],
    drop:[
      ...Array.from({length:150},()=>round(1+1.6*rng(),1.4,.07,1.2+2.6*rng())),
      ...Array.from({length:90},()=>round(1.2*rng(),82+3*rng(),.3,9+14*rng())),
    ],
  })
  const stop=await murmur(rt,'river',(x,z)=>Math.max(0,1-Math.hypot(x,z)/33)*.68)
  return ()=>{spring.removeFromParent();spray.put();stop()}
})
