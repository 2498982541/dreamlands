import type { Bake } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { ground } from '../hatheg-kla/ground.ts'
import { Paint } from '../hatheg-kla/paint.ts'
import { Mass,Talus,inputs as rocks } from '../_kit-rock/mass.ts'
import { ford } from './site.ts'

export const inputs=[...rocks,'src/regions/hatheg-kla/{ground,paint}.ts','build/world-patches.json']
export const bake:Bake=async ctx=>{
  const bed=ground(ctx,675,271),rng=random('banof')
  const skyline=new Paint(),mass=new Mass(),talus=new Talus(rng,bed)
  for(const side of [-1,1]) {
    const spine=(u:number,t:number)=>{
      const z=(u-.5)*362
      const x=ford(z)+side*(27+8*t+2*Math.cos(z*.081+side))
      const h=56+13*Math.sin(z*.044)+9*Math.cos(.128*z)+7*Math.sin(.41*z+side)
      return [x,bed(x,z)-25+(h+23)*t,z] as const
    }
    mass.ridge(120,spine,16,side)
    for(const k of [-1,1]) for(let i=0;i<36;i++) {
      const foot=(j:number)=>{
        const [x,y,z]=spine(j/36,0)
        return [x-16*k,y+12,z] as const
      }
      const start=k>0?i:i+1, end=start+k
      skyline.quad(foot(start),foot(end),spine(end/36,1),spine(start/36,1),0x807770)
    }
    for(let i=0;i<6;i++) {
      const z=(i-3)*56+5*rng(),r=4+3*rng()
      const x=ford(z)+side*(9+r+2*rng())
      mass.spur(x,bed(x,z)-4,z,r,22+24*rng(),r*1.61,side*.72,i+side)
    }
    for(let i=0;i<167;i++) {
      const z=rng()*346-173
      talus.stone(ford(z)+side*(4+13*rng()),z,.075+1.61*rng()**3)
    }
  }
  mass.emit(ctx,'throat')
  ctx.collider('chasm',mass.geometry())
  ctx.silhouette(skyline.surface('chasm'))
  talus.emit(ctx)
}
