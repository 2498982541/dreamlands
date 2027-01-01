import { Matrix4, Vector3 } from 'three'
import type { Bake } from '../../core/site.ts'
import { Paint, pose } from '../hatheg-kla/paint.ts'
import { ground } from '../hatheg-kla/ground.ts'
import { akurion, outcrop } from '../akurion/stone.ts'
import { idol } from './plan.ts'
import { levels, solid, stand } from './sculpture.ts'
import { pier } from './pier.ts'
import { feast } from './feast.ts'
import { fringe, inputs as shared, tuft } from './reeds.ts'
export const inputs=[...shared,'build/models/beasts/*.bin','src/regions/sarnath/sculpture.ts']

export const bake:Bake=async ctx=>{
  const bed=ground(ctx,230,461)
  feast(ctx)
  pier(ctx)
  akurion(false).authored(ctx,'rock-reflection')
  const mist=new Paint()
  for(const x of [-137,-283,-497]) mist.grid(1,1,(u,v)=>[x+u*41,-3.22+v*37,u*430-80],0xffffff)
  for(const z of [198,333]) mist.grid(1,1,(u,v)=>[u*800-680,-3.22+v*27,z+u*45],0xffffff)
  mist.authored(ctx,'vapour',10)
  const stone=levels('bokrug',[idol])
  stand(ctx,'bokrug',stone)
  solid(ctx,'eikon',stone[3])
  ctx.mesh({name:'lizard',geometry:levels('lizard')[0],position:[0,0,0],ink:0,tone:1},{repeated:true,authored:true})
  ctx.place('lizard',[new Matrix4()])
  const far=outcrop('relic',[[-1,-5.9,1,2.2,4,0],[1.45,-5.8,.9,1,1.75,1]],9)
  const reeds=tuft('idol',true,19)
  const places=[], within=idol.clone().invert(), at=new Vector3()
  for(let i=0;i<40;i++){
    const x=-6.4+(2.7+.5*Math.sin(i*5.1))*Math.cos(i*2.27),z=2.2+4.1*Math.sin(i*2.27)
    // The face stays free, and nothing grows through the stone.
    if(z<-.2 && x> -8 || at.set(x,0,z).applyMatrix4(within).x**2/4.6+at.z**2/10<1) continue
    places.push(pose(x,bed(x,z),z,i*4,.82+.23*Math.sin(i)))
  }
  reeds.instances(ctx,'grass-rush',places,32)
  ctx.silhouette(far.surface('half-buried'))
  fringe(ctx,bed,[-111,-38,78,133])
}
