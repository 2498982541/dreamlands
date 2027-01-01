import { Matrix4,type InstancedMesh } from 'three'
import { live } from '../_kit-middle/live.ts'
import { beside, struck } from '../../audio/scene.ts'
import { pi,smooth } from '../_kit-middle/plan.ts'

import { night, type Ink, type Lamp } from '../_kit-west/night/index.ts'
import { awake, middle } from '../_kit-west/night/windows.ts'
import { riverfront } from './site.ts'

// One lamp hangs in every bay of the two arcades, so that the street lies between two rows of lit
// vaults. Past midnight every third is left.
const oil:Ink=[1.7,.92,.36], blue:Ink=[.34,.72,1.7]
const lamps:Lamp[]=[-1,1].flatMap(k=>[0,1,2,3,4,5].map((i):Lamp=>
  ({at:[k*8.1,4.7,20-8*i],hung:7.3,ink:oil,power:3,reach:8,late:(i+(k>0?1:0))%3 ? .62+.05*i : 0})))
lamps.push(...[-1,1].map((k):Lamp=>({at:[k*4.2,3.6,31.9],foot:0,ink:blue,power:2.6,reach:8,size:1.3})))

export const attach=live([
  {kind:'merchant',action:'talk',path:[[-7.36,0,15]],count:2},
  {kind:'woman-with-jar',action:'walk',path:[[8,0,16],[8,0,-15],[8.3,0,-21],[8.5,0,-4]]},
  {kind:'camel-driver',action:'stand',path:[[-8.7,0,33]]},
  {kind:'sailor',action:'carry',path:[[-2,0,2],[-2,0,27],[1,0,37],[2,0,1]]},
],async rt=>{
  const shutters=['west-cedar','east-cedar'].flatMap((name,i)=>{
    const parts=rt.root.getObjectByName(name)!.children as InstancedMesh[]
    return parts.map(mesh=>{
      const closed=Array.from({length:mesh.count},(_,j)=>{
        const m=new Matrix4()
        mesh.getMatrixAt(j,m)
        return m
      })
      return {mesh,closed,sign:i?1:-1}
    })
  })
  const stop=struck(rt,'shutters',here=>[[-15,12],[14,-4],[-15,-15],[14,15]].map((at,take)=>
    ({...beside(here,at),beat:Math.floor((here.t/120-18)/24),take})))
  const tilt=new Matrix4(),m=new Matrix4()
  const bytes=shutters.reduce((n,{mesh})=>n+mesh.instanceMatrix.array.byteLength,0)
  let last=-1
  // One upload keeps both banks on the very same beat, also on the first tick after waiting for dusk.
  const off=rt.events.on('tick',({clock})=>{
    const angle=(pi-.15)*smooth((6-Math.abs(clock.hour-12))*156)
    if(angle===last) return
    last=angle
    void rt.gpu.queue.schedule(bytes,()=>{
      for(const {mesh,closed,sign} of shutters) {
        tilt.makeRotationY(angle*sign)
        for(let i=0;i<closed.length;i++) mesh.setMatrixAt(i,m.multiplyMatrices(closed[i],tilt))
        mesh.instanceMatrix.needsUpdate=true
      }
    })
  })
  const dark=night(rt,{lamps,panes:awake(middle('rinar',riverfront),'rinar',{ink:oil,share:.5,rooms:.4})})
  return ()=>{off();stop();dark()}
})
