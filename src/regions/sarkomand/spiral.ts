import { Vector3 } from 'three'
import { random } from '../../core/random.ts'
import type { Vec3 } from '../../core/frames.ts'
import type { BakeContext } from '../../core/site.ts'
import { edge, inner, level, outer, pitch, radius, rest, turns } from '../../routes/sarkomand/well.ts'
import { circle, pose, Stone, tau } from './masonry.ts'

// The way out of the well, in the angles of the shaft, and the arch it passes through.
export const doorway=[1.51,2.74] as const
export const soffit=(x:number)=>4.46+3.2*Math.sqrt(Math.max(0,1-(x/3.35)**2))

// Both frames carry the shaft beyond the seam, including the distant mouth.
export function spiral(ctx:BakeContext,body:Stone) {
  const upper=ctx.site.frame==='surface'
  const positions=Array.from({length:turns*2},(_,i)=>pose(-radius,pitch*((upper?0:2*turns)-i),0))
  for(const landing of [false,true]){
    const count=landing?64:60
    const treads=new Stone()
    if(landing) treads.frame=positions[rest]
    const at=(k:number,r:number,y:number)=>circle(Math.PI/2+k*tau/count,r,y)
    const start=(k:number)=>landing?edge(k):inner
    const height=(k:number)=>landing?level(k):-pitch*k/count
    const row=(k:number,h:number):Vec3[]=>[at(k,start(k),h),at(k,outer+.07,h)]
    for(let i=0;i<count;i++){
      const a=height(i),b=height(i+1),y=(a+b)*.5
      const next=(b+height(i+2))*.5
      if(y===next) treads.strip([row(i,y),row(i+1,y)],.78,false)
      else treads.strip([row(i,y),row(i+.916,y),row(i+1,y-.042),row(i+1,next)],.77,false)
      const section=(k:number):Vec3[]=>{
        const h=height(k),r=start(k)
        return [at(k,outer+.04,h-1.32),at(k,r+.38,h-.67),at(k,r,h-.58),at(k,r,y)]
      }
      treads.strip([section(i),section(i+1)],.49,false)
    }
    if(landing) treads.emit(ctx,'architecture-moss-rest')
    else treads.emit(ctx,'architecture-moss',positions.filter((_,i)=>i!==rest),46)
    const path=Array.from({length:count+1},(_,i)=>row(i,height(i)))
    for(let i=upper?0:turns;i<(upper?turns:2*turns);i++) if(landing===(i===rest)) {
      body.frame=positions[i]
      body.strip(path,1,false)
    }
  }
  const wall=new Stone()
  wall.arc([[outer,0],[outer,-3.47],[outer-.13,-3.57],[outer-.14,-3.84],[outer,-3.94],
    [outer,-pitch+.78],[outer-.22,-pitch+.62],[outer-.22,-pitch+.13],[outer,-pitch]],.42,64)
  wall.emit(ctx,'architecture-soot',upper?positions:positions.slice(0,-1),48)
  const rng=random('nitre'),salt=new Stone()
  for(let i=0;i<9;i++){
    const h=.48+1.86*rng()
    salt.frame=pose((i-4)*.247,-h,0)
    salt.turn([[.04,0],[.122,.32*h],[.112,.62*h],[.24,.92*h],[.22,h],[.13,h+.23]],.94,8)
  }
  const stains=Array.from({length:85},(_,i)=>{
    const a=tau*(i+rng())/85*turns*2
    const y=(upper?0:2*turns)*pitch-pitch*Math.floor(a/tau)-3.62
    const [x,,z]=circle(a,outer-.014)
    return pose(x-radius,y,z,a).scale(new Vector3(.63+rng(),.6+1.3*rng(),1))
  })
  salt.emit(ctx,'architecture-limestone-nitre',stains,54)
  if(!upper) {
    const door=new Stone()
    door.frame=pose(-radius,0,0)
    door.arc([[outer,pitch],[outer,-1]],.44,55,doorway[1],tau+doorway[0])
    // Over the way out the wall stands on the arch, whose underside runs on to meet it.
    const course=Array.from({length:29},(_,i)=>doorway[0]+(doorway[1]-doorway[0])*i/28)
    const foot=course.map(a=>{ const [x,,z]=circle(a,outer); return [x,soffit(x-radius)+.1,z] as Vec3 })
    door.strip([course.map(a=>circle(a,outer,pitch)),foot],.44,false)
    door.emit(ctx,'architecture-soot-exit')
    body.frame=door.frame
    body.arc([[outer,pitch],[outer,5.4]],1)
    body.arc([[outer,5.4],[outer,-1]],1,55,2.74,tau+1.51)
  }
  body.frame=pose(-radius,0,0)
  if(upper) {
    body.arc([[outer,0],[outer,-turns*pitch]],1)
    const landing=new Stone()
    landing.frame=body.frame
    for(const g of [landing,body]) g.arc([[outer+.05,0],[inner,0],[inner,-.63],[outer,-1.28]],.71,5,Math.PI/2-.51,Math.PI/2)
    landing.emit(ctx,'architecture-flagstones-landing')
  }
}
