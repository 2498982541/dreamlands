import { Matrix4, Vector3 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { pose, Stone } from './masonry.ts'

// The outer terraces rise unevenly into the basalt. A few spans still carry
// an upper storey. Elsewhere only the springing of the vaults remains.
export function galleries(ctx:BakeContext,body:Stone) {
  const piers=new Stone(),span=new Stone(),arches:Matrix4[]=[]
  const rng=random('that former metropolis')
  span.arch(3.99,0,5.45,1.95,3.64,.69)
  span.arch(3.89,0,5.42,.49,4.09,.83)
  for(const [x,y,z,a,bays,scale] of [
    [110,16,-37,1.43,5,1.05],[118,10,56,1.7,6,1.19],[76,22,-85,2.35,4,1.27],
    [-22,9,-115,2.9,5,.91],[-88,14,-91,3.62,4,1.14],[-104,7,46,-1.08,3,.84],
  ]) {
    const base=pose(x,y,z,a).scale(new Vector3(scale,scale,scale))
    const at=(i:number,h=0)=>base.clone().multiply(pose((i-bays/2)*10.4,h,0))
    for(let j=0;j<=bays;j++){
      const high=j>0 && j<bays
      const top=high?17.6:6.8
      body.frame=piers.frame=at(j)
      piers.block(0,-25,0,2.79,top+25,4.15,.68,.27)
      piers.block(0,-.71,0,3.77,.94,4.78,.9,.23)
      piers.block(0,6.24,0,3.33,1.56,4.44,.77,.18)
      if(high) piers.block(0,top-.24,0,3.5,.65,4.71,.9,.15)
      body.block(0,-25,0,2.79,top+25,4.15)
      if(j===bays) continue
      arches.push(at(j+.5))
      body.frame=piers.frame=at(j+.5)
      piers.block(0,7.08,0,10.31,1.17,4.87,.74,.19)
      body.block(0,5.4,0,8.03,2.8,3.87)
      if(high && j+1<bays) {
        if(rng()<.72) arches.push(at(j+.5,17.51))
        else piers.arch(3.99,17.51,5.45,1.95,3.64,.76,1.98,Math.PI)
      }
    }
  }
  span.emit(ctx,'architecture-trim-gallery',arches,155)
  piers.emit(ctx,'architecture-monastery-piers')
}
