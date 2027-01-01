import { Vector3 } from 'three'
import { random } from '../../core/random.ts'
import type { Simulation } from '../../travel/simulation.ts'
import { end, height, join, lip, origin, smooth } from '../onyx-path/track.ts'

const rng=random('silent stones')
export const stones:Vector3[]=[]
for(let z=-5;z>end+14;z-=9+rng()*23)
  stones.push(new Vector3(lip(z)+.38+.42*rng(),height(z)+.036,z))

export class Brink {
  time=new Array<number>(stones.length).fill(-1)
  whirr=2

  step(sim:Simulation,seconds:number) {
    if(sim.frame!=='surface') return
    const x=sim.position.x-origin[0], y=sim.position.y-origin[1], z=sim.position.z-origin[2]
    if(x<-901 || x>32 || z<end || z>join) return
    // The pit breathes out over the lip and takes hold of the cloak.
    const open=1-smooth((x-lip(z))/9)
    sim.wind+=open*(.11+.13*Math.sin(sim.time*.314)*Math.sin(sim.time*1.7)+.05*Math.sin(sim.time*4.1))
    this.whirr-=seconds
    if(this.whirr<=0) {
      this.whirr=6+4*Math.sin(sim.time*1.89)
      // Somewhere between sixty metres below and out of all measure.
      const deep=.5+.5*Math.sin(sim.time*.73)
      sim.world.events.emit('sound',{site:'giant-quarry',name:'wing',gain:.1+.38*(1-deep)**2})
    }
    for(let i=0;i<stones.length;i++) {
      const p=stones[i]
      if(this.time[i]<0 && (x-p.x)**2+(y-p.y)**2+(z-p.z)**2<.64) {
        this.time[i]=0
        sim.world.events.emit('event',{site:'giant-quarry',name:'dislodged'})
      }
      if(this.time[i]>=0 && this.time[i]<13) this.time[i]+=seconds
    }
  }
}
