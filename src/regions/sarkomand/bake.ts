import type { Bake } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { bakedTerrain } from '../../../tools/world/runtime.ts'
import { avenues, harbour } from './avenues.ts'
import { escarpment } from './crags.ts'
import { galleries } from './galleries.ts'
import { forum } from './forum.ts'
import { Stone } from './masonry.ts'
import { ridge } from './ridge.ts'
import { origin } from './site.ts'
import { spiral } from './spiral.ts'

export const inputs=['src/regions/sentinels/stone.ts','src/routes/sarkomand/well.ts','build/world-patches.json']

export const bake:Bake=async ctx=>{
  const body=new Stone(),sky=new Stone()
  forum(ctx,body)
  harbour(ctx,body)
  galleries(ctx,body)
  spiral(ctx,body)
  const rng=random('topless basalt')
  const {peak,emit}=escarpment(ctx,body,sky)
  const field=bakedTerrain('build/assets/world',[ctx.site.id])
  const bed=(x:number,z:number)=>field.sample('surface',x+origin[0],z+origin[2]).height-origin[1]
  avenues(ctx,body,sky,bed)
  const wall=new Stone()
  ridge(wall,body,sky,'lightless cliffs',38,0,-1,i=>{
    const x=i*9.1-171,z=-137+16*Math.sin(x*.044)+9*rng()
    const y=bed(x,z)
    return [x,z,y-21,y+56+90*rng(),46]
  })
  ridge(wall,body,sky,'terraces of Leng',31,1,0,i=>{
    const z=i*9.6-127,x=131+13*Math.cos(z*.037)+rng()*3
    const y=bed(x,z)
    return [x,z,y-22,y+62+rng()*81,44]
  })
  wall.emit(ctx,'strata-escarpment')
  for(let i=0;i<13;i++){
    const x=i*22-159,z=-128+13*Math.sin(x*.044)
    peak(x,bed(x,z)-1,z,6+rng()*5,12,26+53*rng(),.26)
  }
  for(const x of [-21.2,-19.7,-10.1,-8.4]) peak(x,-4,-17.8,2.23,3.88,14+rng()*11,0)
  emit()
  body.solid(ctx,'ruins')
  sky.horizon(ctx)

  const heights=new Float32Array(137*137)
  const coord=(i:number)=>Math.sign(i)*i*i*.222
  for(let j=-68;j<=68;j++) for(let i=-68;i<=68;i++)
    heights[(j+68)*137+i+68]=bed(coord(i),coord(j))
  ctx.texture('land',137,137,new Uint8Array(heights.buffer))
}
