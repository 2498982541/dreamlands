import type { Matrix4 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { boulders, drop, pick, scatter, seat, slabs, type Bed } from '../_kit-rock/rocks.ts'
import { pose, scree } from './relief.ts'

export function shore(ctx:BakeContext,lake:boolean) {
  const rng=random('the receding shore')
  const chips:Matrix4[]=[]
  const height=(u:number)=>112+(Math.max(0,u-(lake?20:32))+Math.min(0,u))*(lake?.48:.43)
  const bed:Bed={}
  for(let i=0;i<70;i++) {
    const x=(i%2?1:-1)*(6+rng()*(lake?27:31)),u=rng()*85-18
    const z=lake?-196-u:309+u,a=rng()*6.28,t=.25+1.61*rng(),name=pick([...boulders,...slabs],rng)
    drop(bed,name,seat(name,x,height(u),z,.5+1.35*t,rng))
    for(let j=0;j<3;j++){
      const d=(rng()-.5)*8
      chips.push(pose(x+3.3*Math.sin(a+j),height(u+(lake?-d:d))-.08,z+d,a,rng()*1.3+.5))
    }
  }
  scatter(ctx,bed,{prefix:'shore-',cellSize:120,tint:.8})
  scree(ctx,chips)
}
