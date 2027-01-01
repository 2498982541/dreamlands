import { BufferGeometry, Float32BufferAttribute, Matrix4 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { BakeContext } from '../../core/site.ts'
import { mend } from '../kadath/figures.ts'
import { rock, type Rock } from '../_kit-rock/rocks.ts'

// Stones of the kit at the size of towers, one mesh for all of them. It is stored at a
// quarter of its size, the lattice of the packed mesh ends at 64 m.
export const small=4
export class Crags {
  private parts:BufferGeometry[]=[]
  private hulls:number[]=[]
  private detail:number
  constructor(detail=4) { this.detail=detail }
  raise(name:Rock,m:Matrix4) {
    this.parts.push(rock(name,this.detail).applyMatrix4(m))
    for(const v of rock(name,1).applyMatrix4(m).toNonIndexed().attributes.position.array) this.hulls.push(v)
  }
  emit(ctx:BakeContext,name:string) {
    const geometry=mend(mergeGeometries(this.parts).scale(1/small,1/small,1/small))
    ctx.mesh({name,geometry,position:[0,0,0],ink:0,tone:1},{repeated:true,authored:true})
    ctx.place(name,[new Matrix4().makeScale(small,small,small)])
    ctx.collider(name,new BufferGeometry().setAttribute('position',new Float32BufferAttribute(this.hulls,3)))
  }
}
