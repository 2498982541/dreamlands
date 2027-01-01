import { live,light,effect,watch } from '../_kit-middle/live.ts'
import { half,pi } from '../_kit-middle/plan.ts'
import { ember, night, type Ink, type Lamp } from '../_kit-west/night/index.ts'
import { awake, middle } from '../_kit-west/night/windows.ts'
import { blocks, lots } from './site.ts'

// Wares of this price are watched: fires at the gate and between the stalls, lanterns under the
// sheds that find their own image in the polish, and few windows.
const horn:Ink=[1.5,.86,.33]
const watchers:Lamp[]=[
  ...[-1,1].map((k):Lamp=>({at:[k*7.9,1.15,31.4],as:'fire',ink:ember,reach:17,power:4.2,foot:0})),
  {at:[0,1.05,-13],as:'fire',ink:ember,reach:14,power:3,foot:0,size:.9},
  ...[[-9.6,15],[9.6,15],[-9.6,3],[9.6,-9],[-9.6,-21],[9.6,-21]].map(([x,z],i):Lamp=>({at:[x,3.7,z],hung:5.9,ink:horn,reach:9,power:2,late:i<4?0:.8})),
]

export const attach=live([
  {kind:'merchant',action:'stand',path:[[-2.52,0,18]],yaw:-half},
  {kind:'sailor',action:'talk',path:[[11,0,18]],count:2},
  {kind:'camel-driver',action:'carry',path:[[-12,0,-7],[-12,0,5],[-9,0,9],[-9,0,-2]]},
],async rt=>{
  const dark=night(rt,{lamps:watchers,panes:awake(middle('ogrothan',lots),'ogrothan',{ink:horn,share:.85,rooms:.6})})
  const hood=await effect(rt,'dreamer',light(.82))
  hood.scale.set(1.79,1.72,.22)
  const history:{time:number,x:number,y:number,z:number}[]=[]
  let t=0
  const off=watch(rt,(x,y,z,_,dt)=>{
    t+=dt
    if(dt>0) history.push({time:t+.69,x,y,z})
    while(history.length>1&&history[1].time<=t) history.shift()
    const p=history[0]
    hood.visible=false
    if(!p||t<p.time||Math.abs(p.y)>.5) return
    for(const [a,b] of blocks) {
      const u=p.x-a,v=p.z-b
      const dx=Math.abs(u)-1.25,dz=Math.abs(v)-2.13
      if(Math.max(dx,dz)>4.1) continue
      if(dx>dz&&Math.abs(v)<2.61) {
        hood.position.set(a+Math.sign(u)*1.34,p.y-1.03,b+.62*v)
        hood.rotation.y=-Math.sign(u)*half+.091*v
      } else if(dz>=dx&&Math.abs(u)<1.61) {
        hood.position.set(a+.53*u,p.y-1.03,b+Math.sign(v)*2.23)
        hood.rotation.y=(v>0?pi:0)-.091*u
      } else continue
      hood.visible=true
      break
    }
  })
  return ()=>{off();dark();hood.removeFromParent()}
})
