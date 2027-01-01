import { grow } from '../grow.ts'
import { farCards, individuals, kindNames } from '../kinds.ts'
import { packed } from '../forest-layout.ts'

// Four words a tree, its size, a table of prefix lengths in sixty-fourths of the leaves,
// all distant forms together, and last the vertices and indices one tree after the other.
export function forest() {
  const n=kindNames.length*individuals, head=new Uint32Array(n*4), sizes=new Float32Array(n*2), steps=new Uint32Array(n*65)
  const parts:Uint8Array[]=[], far=new Float32Array(n*farCards*12)
  let at=0
  for(const [k,kind] of kindNames.entries()) for(let i=0;i<individuals;i++) {
    const g=grow(kind,i), id=k*individuals+i, count=g.vertices.length/15
    const body=packed(count,new ArrayBuffer(count*packed.stride))
    for(let v=0;v<count;v++) body.write(v,g.vertices.subarray(v*15,v*15+15))
    head.set([at,count,g.index.length,0],id*4)
    const index=new Uint8Array(Math.ceil(g.index.byteLength/4)*4)
    index.set(new Uint8Array(g.index.buffer))
    parts.push(new Uint8Array(body.buffer),index)
    at+=count*packed.stride+index.length
    sizes.set([g.height,g.radius],id*2)
    for(let s=0,f=0;s<=64;s++) { while(f<g.ranks.length&&g.ranks[f]<=s/64) f++; steps[id*65+s]=f*3 }
    far.set(g.far,id*farCards*12)
    if(!i) console.log(kind,'vertices',count,'triangles',g.index.length/3,'height',g.height.toFixed(1),'radius',g.radius.toFixed(1))
  }
  return Buffer.concat([...[head,sizes,steps,far].map(a=>new Uint8Array(a.buffer)),...parts])
}
