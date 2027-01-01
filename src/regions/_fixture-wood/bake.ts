import { BoxGeometry, ConeGeometry, Matrix4 } from 'three'
import type { Bake } from '../../core/site.ts'
import { random } from '../../core/random.ts'

export const bake: Bake = async ctx => {
  const rng = random(ctx.site.id)
  const trunks: Matrix4[] = [], crowns: Matrix4[] = []
  for (let row=0; row<125; row++) for (let col=0; col<160; col++) {
    const x = (col-80+rng())*5, z = (row-62.5+rng())*5
    const h = 5+7*rng(), r = 1.2+1.5*rng()
    crowns.push(new Matrix4().makeScale(r,h,r).setPosition(x,h/2+2,z))
    trunks.push(new Matrix4().makeTranslation(x,1,z))
  }
  const surface = { position: [0,0,0], ink: 0, tone: 1 } as const
  ctx.mesh({ ...surface, name: 'trunk', geometry: new BoxGeometry(.5,2,.5,1,3,1) },{ repeated: true })
  const geometry = new ConeGeometry(1,1,8,2)
  geometry.setAttribute('strokeUv',geometry.attributes.uv.clone())
  ctx.mesh({ ...surface, name: 'crown', geometry },{ repeated: true })
  ctx.place('trunk',trunks)
  ctx.place('crown',crowns)
  ctx.silhouette({ ...surface, name: 'profile', geometry: new BoxGeometry(800,8,625) })
}
