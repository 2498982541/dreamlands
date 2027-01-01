import { MathUtils, Vector3 } from 'three'
import type { SiteDef } from '../core/site.ts'
import { beforePlants } from '../render/extensions/flora.ts'
import type { Resources } from '../render/resources.ts'
import { load } from './animation.ts'
import { actor } from './motion.ts'
import { travellers } from './travellers.ts'

// Open places among the seated cats on the two highest tile crests above the inn.
const tiles=[
  [-1492.02,82.39,3518.93],[-1491,82.24,3520.87],[-1490.48,82.25,3521.85],
  [-1489.97,82.31,3522.82],[-1489.46,82.37,3523.79],
  [-1484.17,82.10,3526.75],[-1486.12,82.02,3527.76],[-1489,82.09,3529.38],[-1489.94,82.16,3529.94],
]
const thatch=Array.from({length:7},(_,i)=>{
  // The reed cap sags between the rafters. Leave the north end to the chimney.
  const d=-3.64+i*1.07, a=d/4.19
  return [-1594.96+d*Math.cos(-1.99),78.18-.13*Math.cos(2.7*a)-.043*Math.cos(7*a+.6),3372.06-d*Math.sin(-1.99)]
})
const coats=['white','black','grey','white','white','grey','white','black','white']
export async function ridges(gpu:Resources,site:SiteDef) {
  const book=await load(gpu,site,'cat',coats.length), batch=travellers(book)
  batch.root.name='road-cats'
  const cats=coats.map((coat,i)=>{
    const b=actor(book.models['cat-'+coat],'cat')
    b.tint=20+(i===3?1.2:i===6?1.8:0)
    b.size=1.88+.15*Math.cos(i*6.93)
    return b
  })
  const p=new Vector3()
  const off=beforePlants(gpu,f=>{
    if(!batch.start(f)) return
    const t=f.uniforms.uTime.value/30, moon=f.uniforms.uMoon.value
    const [ex,ey,ez]=f.eye
    const ridge=t%2880<21.9*120?tiles:thatch
    const time=t%2880-(ridge===tiles?20.9:22.1)*120
    if(time< -24 || time>117 || Math.abs(ex-ridge[0][0])>660 || Math.abs(ez-ridge[0][2])>660) return
    const now=(time+24)%72-24
    for(const [i,[x,y,z]] of ridge.entries()) {
      const b=cats[i], rise=now+19-i*1.19, leap=now-i*1.57
      if(rise<0 || leap>12) continue
      b.yaw=Math.atan2(moon.x,moon.z)
      p.set(x,y,z)
      if(rise<2.4) {
        const a=ridge===thatch?-1.99:i<5?-.48:1.07
        const u=1-rise/2.4
        b.yaw=a
        p.x-=Math.sin(a)*u*2.3
        p.z-=Math.cos(a)*u*2.3
        p.y-=u*1.85+1.9*MathUtils.smoothstep(u,.68,1)
        b.action='walk'
        b.pitch=-.61
        b.seconds=rise*1.05
      } else if(leap<0) {
        b.action='sit'
        b.pitch=0
        b.seconds=t+i*1.367
      } else {
        const stretch=1-Math.exp(-leap*2.1)
        p.addScaledVector(moon,leap*(3.62+2.15*leap))
        p.y+=3.25*leap*Math.exp(-leap*.83)
        b.action='leap'
        b.pitch=-.59+.24*stretch
        b.seconds=.11+stretch*.32+.036*Math.sin(leap*3)
      }
      b.x=p.x; b.y=p.y; b.z=p.z
      const d=Math.hypot(b.x-ex,b.y-ey,b.z-ez)
      if(d<365) batch.draw(f,b,book,d<22?0:d<47?1:d<98?2:3)
    }
  })
  return ()=>{off();batch.dispose()}
}
