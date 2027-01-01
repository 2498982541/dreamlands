import { mkdirSync, writeFileSync } from 'node:fs'
import { readBinary } from '../../../../tools/bake/binary.ts'
import { sampler } from '../../../terrain/field.ts'
import { carved, caves, face, mountain, origin, shelf, trail, way } from '../plan.ts'

// The coarse mountain for Blender: planes of 32 bit floats on a two metre grid.
const out=process.argv[2], none=new Uint8Array(0)
const read=(name: string) => readBinary('build/world-raw/'+name+'.bin')
const land=sampler({surface:read('surface'),moon:none,underworld:none,sunset:none},read('nightfall'))
const x0=-780, z0=-770, step=2, width=750, depth=500
const planes=Array.from({length:11}).map(() => new Float32Array(width*depth))
for (let j=0; j<depth; j++) for (let i=0; i<width; i++) {
  const x=x0+i*step, z=z0+j*step, k=j*width+i
  const base=land.height('surface',x+origin[0],z+origin[2])-origin[1]
  const {d,at,height}=trail(x,z)
  const m=mountain(x,z,base)
  planes[0][k]=m.raw
  for (const [n,v] of [m.out,m.k,m.rise,m.fall,m.bottom,m.body].entries()) planes[5+n][k]=v
  planes[1][k]=carved(x,z)
  planes[2][k]=Math.min(d,60)
  planes[3][k]=shelf(at)
  planes[4][k]=height
}
mkdirSync(out,{recursive:true})
for (const [n,p] of planes.entries()) writeFileSync(out+'/plane-'+n+'.f32',p)
writeFileSync(out+'/ground.json',JSON.stringify({x0,z0,step,width,depth,face,
  caves:caves.map(([m,up,radius,deep]) => {
    const [x,y,z]=way(m), [a,,b]=way(m-3), [c,,d]=way(m+3), l=Math.hypot(c-a,d-b)
    return {at:[x,y+up,z],into:[-(d-b)/l,0,(c-a)/l],radius,deep}
  })}))
