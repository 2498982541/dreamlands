import { BoxGeometry, ConeGeometry, Matrix4 } from 'three'
import type { Bake } from '../../core/site.ts'
import { random } from '../../core/random.ts'

export const bake: Bake = async ctx => {
  const rng = random(ctx.site.id)
  const blocks: Matrix4[] = [], spires: Matrix4[] = []
  for (let row=0; row<50; row++) for (let col=0; col<60; col++) {
    const x = (col-29.5)*10, z = (row-24.5)*10, h = 5 + 4*rng()
    blocks.push(new Matrix4().makeScale(7,h,7).setPosition(x,h/2,z))
    spires.push(new Matrix4().makeScale(5.4,4,5.4).setPosition(x,h+2,z))
    // Four facades, with a ring of window bays and a pointed hood over each.
    for (let j=0; j<19; j++) {
      const side = Math.floor(j/5), offset = j%5 * 1.35-2.7
      const wall = new Matrix4().makeRotationY(side*Math.PI/2).setPosition(x,h*.55,z)
      blocks.push(wall.clone().multiply(new Matrix4().makeScale(.85,1.9,.45).setPosition(offset,0,3.5)))
      spires.push(wall.multiply(new Matrix4().makeScale(.78,.7,.65).setPosition(offset,1.3,3.5)))
    }
  }
  const surface = { position: [0,0,0], ink: 0, tone: 1 } as const
  ctx.mesh({ ...surface, name: 'block', geometry: new BoxGeometry() },{ repeated: true })
  ctx.mesh({ ...surface, name: 'spire', geometry: new ConeGeometry(1,1,4).rotateY(Math.PI/4) },{ repeated: true })
  ctx.place('block',blocks)
  ctx.place('spire',spires)
  ctx.silhouette({ ...surface, name: 'profile', geometry: new BoxGeometry(600,10,500) })
}
