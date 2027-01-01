import { Matrix4, Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import type { Bake } from '../../core/site.ts'
import { ground } from '../hatheg-kla/ground.ts'
import { collider, Paint, pose } from '../hatheg-kla/paint.ts'
import { country } from './plan.ts'
import { cottage, dimensions, oak } from './cottage.ts'
import { textiles } from './cotters.ts'
import { Croft } from './croft.ts'
import { farm } from './farm.ts'

export const inputs=['build/world-patches.json','src/regions/hatheg-kla/{paint,ground}.ts','src/regions/nir/*.ts','src/flora/*.ts','src/creatures/sheep.ts','src/travel/shapes.ts','src/regions/_kit-rock/*.ts']

export const bake:Bake=async ctx=>{
  const nir=ctx.site.id==='nir',plan=country(nir)
  const bed=ground(ctx,96,193)
  const skyline=new Paint(),glazing=new Croft(),smoke=new Paint(),distance=new Croft()
  for(let i=0;i<4;i++) {
    const {w,h,d,end,chimney}=dimensions(i)
    const {g,trim,glass,shell,far}=cottage(i)
    const plans:Matrix4[]=[]
    for(const {x,z,yaw,kind} of plan.cottages) {
      if(kind!==i) continue
      const m=pose(x,0,z,yaw-(end?Math.PI/2:0))
      plans.push(m)
      glazing.add(glass,m)
      distance.add(far,m)
      const [a,b,c]=new Vector3(...chimney).applyMatrix4(m).toArray()
      for(let j=0;j<2;j++) smoke.grid(5,12,(s,t)=>{
        const spread=(s-.5)*(.45+t*5.5),y=t*8.9
        return [a+j*spread-.38*y*t,b+y,c+(1-j)*spread+.07*y]
      },0xe4d6cb)
      const silhouette=new Paint()
      silhouette.box(0,-1,0,w,3.7,d,0xe0b689)
      for(const s of [-1,1]) {
        const p:Vec3=[-s*w/2,2.7,s*d/2],q:Vec3=[s*w/2,2.7,s*d/2]
        silhouette.quad(p,q,[q[0],h,0],[p[0],h,0],0xb8844a)
        silhouette.tri(q,[q[0],2.7,-q[2]],[q[0],h,0],oak)
      }
      skyline.add(silhouette,m)
    }
    g.instances(ctx,'cot-'+i,plans,96)
    trim.instances(ctx,'trim-'+i,plans,41)
    collider(ctx,'cottages-'+i,shell.geometry(),plans)
  }
  ctx.mesh(distance.surface('roofs'))
  ctx.silhouette(skyline.surface('hamlet'))
  glazing.authored(ctx,'leaded')
  smoke.authored(ctx,'peat')
  farm(ctx,plan,bed)
  if(!nir) textiles(ctx)
}
