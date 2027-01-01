import type { Bake } from '../../core/site.ts'
import { ground } from './ground.ts'
import { foot, length } from './plan.ts'
import { outcrops, rubble } from './rock.ts'
import { mark } from './mark.ts'
import { clouds } from './clouds.ts'
import { Paint, tau } from './paint.ts'

export const inputs=['build/world-patches.json']

export const bake:Bake=async ctx=>{
  const bed=ground(ctx,1300,289)
  mark(ctx)
  clouds(ctx)
  outcrops(ctx,bed)
  rubble(ctx,bed,foot,length-22)
  const skyline=new Paint()
  for(let j=0;j<9;j++){
    const a=tau*j/9
    const point=(da:number,y:number,r:number):[number,number,number]=>[r*Math.sin(a+da),y,r*Math.cos(a+da)]
    skyline.tri(point(.05,842,77),point(.34,855,69),point(.12,935,29),0xe6dcdd)
  }
  ctx.silhouette(skyline.surface('crown'))
}
