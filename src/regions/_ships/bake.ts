import { BoxGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Bake } from '../../core/site.ts'
import { models, deckCollision, source } from '../../vehicles/bake.ts'

export const inputs=['src/vehicles/*.ts',...models.map(source)]
export const bake: Bake=async ctx=>{
  const pier=mergeGeometries([
    new BoxGeometry(3.31,.16,1.54).rotateZ(.34).translate(-4.23,.977,3.21),
    new BoxGeometry(2.5,1,1.54).translate(-7,.01,3.21),
  ])
  ctx.mesh({name:'boarding',geometry:pier,position:[0,0,0],ink:0,tone:.7})
  ctx.silhouette({name:'pier',geometry:pier,position:[0,0,0],ink:0,tone:1})
  ctx.collider('pier',pier)
  ctx.collider('deck',await deckCollision())
}
