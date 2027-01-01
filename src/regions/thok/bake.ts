import type { Bake } from '../../core/site.ts'
import { Relief, skyline } from '../pnath/relief.ts'
import { crusts, mountains, needles } from './plan.ts'

import { inputs as common } from '../pnath/relief.ts'
export const inputs=[...common,'src/regions/thok/plan.ts']
const {sin}=Math

export const bake:Bake=async ctx=>{
  const horizon=new Relief()
  for(const [i,parts] of needles.entries()) {
    const rock=new Relief(),glow=new Relief()
    rock.unit=glow.unit=52
    for(const [k,p] of parts.entries()) p.build(rock,k?9:16,t=>.30+.70*t)
    rock.instances(ctx,i?'granite-ribs-'+i:'granite-pinnacles',mountains[i],52,2800)
    for(const {part,a,j} of crusts[i]) parts[part].crust(glow,a,.55,j,Math.min(parts[part].rows,j+5),3)
    glow.instances(ctx,i?'death-fire-'+i:'death-fire',mountains[i],52,2800)
  }
  horizon.grid(32,2,(u,v,i)=>{
    const tooth=i===16?0:-37-19*sin(i*1.512)
    return [(u-.5)*418,tooth-(1-v)*141,(1-v)*69]
  },.78)
  skyline(ctx,horizon)
}
