import { MathUtils, Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import type { Residence } from '../../core/routes.ts'
import { home, sill } from '../../regions/sunset-city/plan.ts'
import { bedside, leaving, room, site as boston } from '../../regions/old-boston/plan.ts'

interface Walker {
  frame:string; mode:string; position:Vector3; yaw:number; facing:number; pitch:number; fade:number; dark:boolean; morning:boolean
  world:{residence:Residence; contact:{grounded:boolean}; events:{emit(kind:'event',e:{site:string;name:string}):void}}
  settle():void
  wake():void
}
const local=(p:Vector3,at:Vec3,yaw:number)=>{
  const x=p.x-at[0],z=p.z-at[2],c=Math.cos(yaw),s=Math.sin(yaw)
  return [x*c-z*s,p.y-at[1],x*s+z*c] as const
}

export class Homeward {
  sleep=-1
  private release?:()=>void

  // Returns true while the walker has no say.
  step(w:Walker,dt:number) {
    if(w.frame!=='sunset') { this.release?.(); this.release=undefined; this.sleep=-1; return false }
    if(w.mode!=='walk'&&w.mode!=='run') return false
    const p=w.position
    if(p.y>boston.origin[1]-200) return this.boston(w,dt)
    const [x,y,z]=local(p,sill,home.yaw)
    if(Math.hypot(x,z)<90) this.release??=w.world.residence.pin(boston.id)
    if(this.sleep<0) {
      if(Math.abs(x)<1.3&&Math.abs(y)<3.2&&z<-1.5&&z>-7) {
        this.sleep=0
        w.world.events.emit('event',{site:'sunset-city',name:'threshold'})
      } else return false
    }
    this.sleep+=dt
    w.dark=true
    w.fade=MathUtils.smoothstep(this.sleep,0,1.9)
    if(this.sleep<2.6||!w.world.residence.collisionReady(boston.id)) return true
    p.set(...bedside as [number,number,number])
    w.settle()
    w.yaw=w.facing=room.yaw
    w.pitch=.02
    w.morning=true
    this.sleep=0
    w.world.events.emit('event',{site:boston.id,name:'awake'})
    return true
  }

  private boston(w:Walker,dt:number) {
    this.release??=w.world.residence.pin(boston.id)
    if(this.sleep>=0) {
      this.sleep+=dt
      // Eyes open slowly.
      w.dark=true
      w.fade=1-MathUtils.smoothstep(this.sleep,.8,5.2)
      if(this.sleep>5.3) { this.sleep=-1; w.fade=0; w.dark=false }
      return this.sleep>=0&&this.sleep<2.6
    }
    const [x,,z]=local(w.position,boston.origin,boston.yaw)
    if(Math.hypot(x-leaving[0],z-leaving[2])<.95) {
      w.world.events.emit('event',{site:boston.id,name:'gone'})
      w.morning=true
      w.fade=dt/2
      w.wake()
      return true
    }
    return false
  }
}
