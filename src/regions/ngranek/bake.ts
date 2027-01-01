import { readFileSync } from 'node:fs'
import { MeshoptSimplifier } from 'meshoptimizer'
import { BufferGeometry, Float32BufferAttribute, Matrix3, Matrix4, Vector3 } from 'three'
import { step } from '../../core/mesh.ts'
import { random } from '../../core/random.ts'
import { clamp, smooth } from '../../terrain/field.ts'
import type { Bake } from '../../core/site.ts'
import type { Vec3 } from '../../core/frames.ts'
import { bakedTerrain } from '../../../tools/world/runtime.ts'
import { face, grain, shelf, trail } from './plan.ts'
import { shrink } from './shrink.ts'
import { carving, eaves, facets, hem, plain, rooted, type Carving } from './stone.ts'
import { dress, icicle } from './dress.ts'

export const inputs=['build/models/ngranek/*','build/world-patches.json','src/flora/*.ts']
const zero: Vec3=[0,0,0]

export const bake: Bake = async ctx => {
  await MeshoptSimplifier.ready
  const {sample}=bakedTerrain('build/assets/world')
  const [ox,oy,oz]=ctx.site.origin
  const ground=(x: number,z: number) => sample.height('surface',x+ox,z+oz)-oy
  // Red: occlusion. Green: curvature. Blue: above one half worn by feet and hands on the way,
  // polished on the god, below it how much of the open land is in the rock. The brow stays black.
  const blue=(x: number,z: number,use: number) => use>.02 ? .5+.5*use : .5-.5*hem(x,z,90)*smooth((Math.hypot(x-face.x,z-face.z)-130)/60)
  const tint=([x,y,z]: Vec3,[,up]: Vec3,ao: number,bend: number): Vec3 => {
    const {d,at,height}=trail(x,z)
    const tread=smooth((shelf(at)+.6-d)/1.8)*smooth((up-.6)*4)*smooth((3-Math.abs(y-height))/2)
    // On the wall beside the way blue is the height at which hands reach.
    const hand=smooth((shelf(at)+3.4-d)/1.4)*smooth((.5-up)*4)*smooth((y-height-.35)/.5)*smooth((height+2.5-y)/.6)
    return [clamp(ao),clamp(.5+.5*bend),blue(x,z,Math.max(tread,hand))]
  }
  const climb=rooted(carving('climb'),ground), god=rooted(carving('likeness'),ground)
  const rough=(c: Carving,triangles: number): Carving => ({...c,index:MeshoptSimplifier.simplify(c.index,c.position,3,triangles*3,9,['LockBorder','ErrorAbsolute'])[0]})
  const parts={climb,likeness:god,'climb-far':rough(climb,5600),'likeness-far':rough(god,9950)}
  for (const [name,part] of Object.entries(parts)) {
    ctx.mesh({name,geometry:facets(part,name.startsWith('climb') ? tint : ([x,,z],[],ao,bend,polish) => [clamp(ao),clamp(.5+.5*bend),blue(x,z,polish)]),position:zero,ink:0,tone:1},{repeated:true,authored:true})
    ctx.place(name,[new Matrix4().makeScale(shrink,shrink,shrink)])
  }
  const near=(x: number,y: number,z: number) => {
    const {d,height}=trail(x,z)
    return d<9 && Math.abs(y-height)<8 || Math.hypot(x+4,z+3)<17 && Math.abs(y)<11
  }
  ctx.collider('climb',plain(climb,16000,.6,near))
  ctx.collider('likeness',plain(god,24000,1.5))
  // The terrain already supplies the mountain at a distance. Spend the
  // silhouette on the projecting features, where the height field cannot.
  const brow:number[]=[]
  for(let i=0;i<god.index.length;i+=3) {
    const k=3*god.index[i], x=god.position[k]-face.x, y=god.position[k+1], z=god.position[k+2]-face.z
    if(Math.abs(x*face.fz-z*face.fx)<134 && y>-76 && y<263 && x*face.fx+z*face.fz>-48)
      brow.push(god.index[i],god.index[i+1],god.index[i+2])
  }
  const [few]=MeshoptSimplifier.simplifySloppy(new Uint32Array(brow),god.position,3,null,3*565,1)
  const far=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(
    Array.from(few).flatMap(j=>Array.from(god.position.subarray(j*3,j*3+3))),3))
  far.computeVertexNormals()
  ctx.silhouette({name:'far-likeness',geometry:far,position:zero,ink:0,tone:.5})
  // Four tiles that share their border texels.
  const map=readFileSync('build/models/ngranek/elevation.rgba'), size=1000
  for (const [i,j] of [[0,0],[1,0],[0,1],[1,1]]) {
    const tile=new Uint8Array(500*500*4)
    for (let y=0; y<500; y++) for (let x=0; x<500; x++) {
      const u=Math.min(size-1,x+i*499), v=Math.min(size-1,y+j*499), k=4*(v*size+u)
      tile.set(map.subarray(k,k+4),4*(y*500+x))
    }
    ctx.texture('elevation-'+i+j,500,500,tile)
  }
  ctx.texture('hours',500,500,new Uint8Array(readFileSync('build/models/ngranek/hours.rgba')))
  // Ice on the lips: man-high over the way, as long as trees on the brow.
  const cold=(y: number) => smooth((y+110)/150)
  const rng=random('hanging ice')
  for (const [name,places] of [
    ['icicles',eaves(climb,(_x,y) => .075*cold(y),(_x,y) => .7+1.9*cold(y))],
    // A crown on the brow of the crag, and fringes under the ledges of the wall.
    ['brow-ice',eaves(god,(x,y,z) => {
      const u=(x-face.x)*face.fz-(z-face.z)*face.fx, f=(x-face.x)*face.fx+(z-face.z)*face.fz
      return Math.abs(u)<170 && f>-90 && y>face.chin+258 && y<face.chin+385 ? .5*smooth(1.6*grain(x/15+4,z/15)+.1) : y>0 ? .03 : 0
    },(x,y,z) => Math.hypot(x,z)<120 ? 2.6 : y>face.chin+258 ? 17+14*grain(x/11,z/11) : 7)],
  ] as const) {
    const form=icicle(), at=form.attributes.position, xyz: number[]=[], nor: number[]=[], colour: number[]=[], index: number[]=[]
    const p=new Vector3(), q=new Matrix3()
    for (const m of places) {
      const base=xyz.length/3, own=rng()
      q.getNormalMatrix(m)
      for (let i=0; i<at.count; i++) {
        colour.push(-at.getY(i),own,.5+at.getY(i)*.5)
        xyz.push(...p.fromBufferAttribute(at,i).applyMatrix4(m).divideScalar(shrink).toArray().map(v => Math.round(v/step)*step))
        nor.push(...p.fromBufferAttribute(form.attributes.normal,i).applyMatrix3(q).normalize().toArray())
      }
      for (const i of form.index!.array) index.push(base+i)
    }
    console.log(name,places.length,index.length/3)
    const g=new BufferGeometry().setIndex(index)
    for (const [key,list] of [['position',xyz],['normal',nor],['color',colour]] as const) g.setAttribute(key,new Float32BufferAttribute(list,3))
    ctx.mesh({name,geometry:g,position:zero,ink:0,tone:1},{repeated:true,authored:true})
    ctx.place(name,[new Matrix4().makeScale(shrink,shrink,shrink)])
  }
  dress(ctx,ground)
}
