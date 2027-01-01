import { shantak } from '../../creatures/shantak/bake.ts'
import { Matrix4, Vector3 } from 'three'
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Bake } from '../../core/site.ts'
import { arc, forms, levels } from './range.ts'
import { carve } from './stone.ts'
import { cairn, crags, gravel, skyline, zero } from './crags.ts'
import { survey } from './survey.ts'

export const inputs=['build/world-patches.json','build/models/sentinel-a.glb','build/models/sentinel-b.glb','build/models/shantak.glb','src/creatures/shantak/*.ts']

export const bake: Bake = async ctx => {
  const bed=survey(ctx)
  const mesh:typeof ctx.mesh=surface=>ctx.mesh(surface,{repeated:true,authored:true})
  for (const [k,form] of forms.entries()) {
    const reduce=await carve(k)
    const placements=arc.filter(s=>s.form===k).map(s=>new Matrix4().makeRotationY(s.yaw)
      .scale(new Vector3().setScalar(10*s.scale)).setPosition(s.x,s.y,s.z))
    for (const level of levels) {
      const name=level ? form+'-'+level : form
      const geometry=reduce([38500,14500,5500,1500][level])
      mesh({ name,geometry,position:zero,tone:1,ink:0 })
      ctx.place(name,placements)
      // From the finest carving: a coarse one lies metres inside it, and the bird flew into the figure.
      if (level===0) {
        const p=geometry.attributes.position
        const points=Array.from({length:p.count},(_,i)=>new Vector3().fromBufferAttribute(p,i))
        const hulls=[0,22,52,72].map((y,i)=>new ConvexGeometry(points.filter(v=>v.y>=y-3 && v.y<[25,55,75,102][i])))
        ctx.collider(form,mergeGeometries(placements.flatMap(m=>hulls.map(g=>g.clone().applyMatrix4(m)))))
      }
    }
  }
  await shantak({...ctx,mesh})
  skyline(ctx,bed)
  crags(ctx,bed)
  cairn(ctx)
  gravel(ctx,bed,false)
}
