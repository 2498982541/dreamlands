import type { Bake } from '../../core/site.ts'
import { ground } from '../hatheg-kla/ground.ts'
import { Paint, pose } from '../hatheg-kla/paint.ts'
import { fringe, inputs as shared } from '../sarnath/reeds.ts'
import { levels, merged, stand } from '../sarnath/sculpture.ts'

export const inputs=[...shared,'build/models/beasts/ib-*.bin','src/regions/sarnath/sculpture.ts']

// Place, bearing, lean across and forward, size, how deep the mud has it.
const stones=[
  ['tall',-6,1,-2.98,.10,-.035,1,.3],
  ['stump',6,-4,2.47,-.16,.10,1.05,.25],
  ['lying',-17.4,6,1.35,.06,.05,1,.30],
  ['lying',-11.6,-11,.5,-.14,.10,.62,.32],
  ['stump',-27,-22,-2.94,.21,-.06,1.2,.3],
  ['lying',-34,-28,1.8,.1,-.1,.8,.4],
  ['lying',-8,17.5,.41,-.08,.12,.75,.45],
] as const

export const bake:Bake=async ctx=>{
  const bed=ground(ctx,124,249)
  const far=new Paint()
  const all=merged((['tall','stump','lying'] as const).map(kind=>levels('ib-'+kind,stones.filter(s=>s[0]===kind)
    .map(([,x,z,yaw,across,forward,size,deep])=>{
      const at=pose(x,bed(x,z)-deep,z,yaw,size).multiply(pose(0,0,0).makeRotationZ(across)).multiply(pose(0,0,0).makeRotationX(forward)), block=new Paint()
      if(kind==='lying') block.box(0,-1,0,7,1.7,2,0x6f7d6b)
      else block.box(0,-1,0,3.8,kind==='tall' ? 8.8 : 3.6,1.9,0x6f7d6b)
      far.add(block,at)
      return at
    }))))
  stand(ctx,'worn-stones',all)
  ctx.collider('remnants',all[3])
  ctx.silhouette(far.surface('Ib'))
  fringe(ctx,bed,[-68,-61,32,51])
}
