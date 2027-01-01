import { MeshoptSimplifier as reduce } from 'meshoptimizer'
import { weather } from './onyx.ts'
import { Document, NodeIO } from '@gltf-transform/core'
import { Vector3 } from 'three'

export type Field = (x: number, y: number, z: number) => number
export const join = (a: number, b: number, k: number) =>
  Math.min(a,b) - Math.max(k - Math.abs(a-b), 0) ** 2 / (4*k)
export const cut = (a: number, b: number, k: number) => -join(-a,b,k)
export const sat = (a: number) => Math.min(1, Math.max(0,a))
export const mix = (a: number, b: number, t: number) => a+(b-a)*t

export function oval(x:number,y:number,z:number,a:number,b:number,c:number) {
  const r=Math.sqrt((x/a)**2+(y/b)**2+(z/c)**2)
  return (r-1)*r/Math.max(.0001,Math.sqrt((x/a/a)**2+(y/b/b)**2+(z/c/c)**2))
}

type Point = [number,number,number,number]
export function limb(...points: Point[]): Field {
  const links = points.slice(1).map(([x,y,z,r],i) => {
    const [a,b,c,s] = points[i]
    const u=x-a,v=y-b,w=z-c
    const len2=u*u+v*v+w*w
    return (x:number,y:number,z:number) => {
      x-=a; y-=b; z-=c
      const t=sat((u*x+v*y+w*z)/len2)
      return Math.sqrt((x-u*t)**2+(y-v*t)**2+(z-w*t)**2)-mix(s,r,t)
    }
  })
  return (x,y,z) => {
    let d=Infinity
    for (const f of links) d=Math.min(d,f(x,y,z))
    return d
  }
}

export interface Stone {
  vertices: Vector3[]
  indices: number[]
}

// Surface nets. One vertex per crossing cell, a quad around each crossing edge.
// Keep just two layers live and sample densely only along the surface.
export function carve(field: Field, step:number, top:number, target:number): Stone {
  const size = Math.ceil(620/step)+2, area=size*size
  top=600+(Math.ceil((top-600)/step)+.5)*step
  const axes = [1,area,size]
  const corners = Array.from({length:8},(_,i)=>(i&1)+(i>>1&1)*area+(i>>2)*size)
  const edges:number[][]=[]
  for (let i=0;i<8;i++) for(let k=0;k<3;k++)
    if(!(i & 1<<k)) edges.push([i,i+ (1<<k),k])
  const samples = new Float32Array(area*3)
  const layer = new Float32Array(area*2)
  const ids = new Int32Array(area*2)
  const values = new Float32Array(8)
  const pos:number[]=[], tri:number[]=[]
  const sq=(a:number)=>a*a
  const dist=(a:number,b:number)=>sq(pos[a*3]-pos[b*3])+sq(pos[a*3+1]-pos[b*3+1])+sq(pos[a*3+2]-pos[b*3+2])
  for(let row=Math.ceil(top/step)+3;row>=0;row--){
    const y=top-row*step
    samples.copyWithin(0,area)
    ids.copyWithin(0,area)
    for(let j=0;j<size;j++){
      const z=j*step-310
      for(let i=0;i<size;){
        const d=field(i*step-310,y+step,z)
        const skip=Math.min(size-i,Math.max(1,Math.floor((Math.abs(d)-14)/step*.54)))
        const at=2*area+j*size+i
        samples.fill(d,at,at+skip)
        i+=skip
      }
    }
    layer.copyWithin(0,area)
    for(let p=area;p<2*area;p++){
      const v=samples[p]
      layer[p]=Math.max(-y,Math.abs(v)>step*3?v:.4*v+.1*(samples[p-1]+samples[p+1]+samples[p+size]+samples[p-size]+samples[p+area]+samples[p-area]))
    }
    if(y<0) continue
    // A checkerboard square would produce four triangles meeting at one edge.
    for(let j=1;j<size;j++) for(let i=1;i<size;i++){
      const p=area+j*size+i
      const v=layer[p]<0, x=layer[p-1]<0, z=layer[p-size]<0, h=layer[p-area]<0
      if((v!==x && v!==z && (layer[p-size-1]<0)===v) ||
         (v!==h && v!==z && (layer[p-size-area]<0)===v) ||
         (v!==h && v!==x && (layer[p-1-area]<0)===v))layer[p]=v?.14*step:-.14*step
    }
    for(let j=0;j<size-1;j++) for(let i=0;i<size-1;i++){
      const p=j*size+i
      const inside=layer[p]<0
      let m=1
      while(m<8 && (layer[p+corners[m]]<0)===inside) m++
      if(m===8) continue
      for(let k=0;k<8;k++) values[k]=layer[p+corners[k]]
      let a=0,b=0,c=0,n=0
      for(const [lo,hi,k] of edges){
        const u=values[lo],v=values[hi]
        if((u<0)===(v<0)) continue
        const t=u/(u-v)
        a+=k===0?t:lo&1
        b+=k===1?t:lo>>1&1
        c+=k===2?t:lo>>2
        n++
      }
      if(y>600+step && Math.abs(i*step-310)<92 && j*step-310<67) continue
      const vertex=pos.length/3
      ids[p+area]=vertex
      pos.push((i+a/n)*step-310, y+(b/n-1)*step,(j+c/n)*step-310)
      for(let k=0;k<3;k++){
        if((values[1<<k]<0)===inside) continue
        const u=axes[(k+1)%3],v=axes[(k+2)%3]
        const A=vertex,B=ids[p+area-(inside?u:v)],C=ids[p+area-u-v],D=ids[p+area-(inside?v:u)]
        if(dist(A,C)<dist(B,D)) tri.push(A,B,C,A,C,D)
        else tri.push(A,B,D,B,C,D)
      }
    }
  }
  const xyz=Float32Array.from(pos)
  for(let i=1;i<xyz.length;i+=3)if(xyz[i]<.01)xyz[i]=0
  const source=reduce.simplifyPrune(Uint32Array.from(tri),xyz,3,.022)
  const locked=new Uint8Array(pos.length/3)
  function simplify(){
    return reduce.simplifyWithAttributes(source,xyz,3,xyz,3,[0,0,0],locked,target*3,1,['Regularize','PreserveFolds'])[0]
  }
  let index=simplify()
  // A collapse can pinch a narrow crack shut. Retain its original one-ring.
  for(let pass=0;pass<4;pass++){
    const seen=new Set<number>(),pinch=new Set<number>()
    for(let i=0;i<index.length;i+=3)for(let j=0;j<3;j++){
      const a=index[i+j],b=index[i+(j+1)%3]
      const key=a*locked.length+b
      if(seen.has(key)){pinch.add(a);pinch.add(b)}
      seen.add(key)
    }
    console.log('pinch',pinch.size)
    if(!pinch.size)break
    for(let i=0;i<source.length;i+=3){
      const a=source[i],b=source[i+1],c=source[i+2]
      if(pinch.has(a)||pinch.has(b)||pinch.has(c))locked[a]=locked[b]=locked[c]=1
    }
    index=simplify()
  }
  // The underside is a plane. Keep its coastline fixed during a second reduction.
  const floor:number[]=[],cliffs:number[]=[]
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2]
    const dst=xyz[a*3+1]+xyz[b*3+1]+xyz[c*3+1]===0?floor:cliffs
    dst.push(a,b,c)
  }
  const [base]=reduce.simplify(Uint32Array.from(floor),xyz,3,2400*3,1,['Sparse','Regularize','LockBorder','PreserveFolds'])
  index=Uint32Array.from(cliffs.concat(Array.from(base)))
  const [map,count]=reduce.compactMesh(index)
  const vertices=new Array<Vector3>(count)
  for(let i=0;i<map.length;i++) if(map[i]!==0xffffffff)
    vertices[map[i]]=new Vector3().fromArray(xyz,i*3)
  console.log(tri.length/3,'to',index.length/3)
  const stone={vertices,indices:Array.from(index)}
  relax(stone)
  return stone
}

// Pull narrow triangles toward the surrounding plane before cutting the normals.
function relax({vertices,indices}:Stone) {
  const neighbours=vertices.map(()=>[] as number[])
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2]
    neighbours[a].push(b)
    neighbours[b].push(c)
    neighbours[c].push(a)
  }
  const centre=new Vector3()
  for(let pass=0;pass<3;pass++){
    for(let i=0;i<vertices.length;i++){
      const p=vertices[i],ring=neighbours[i]
      if(p.y>599 && Math.abs(p.x)<90) continue
      centre.set(0,0,0)
      for(const v of ring) centre.add(vertices[v])
      centre.multiplyScalar(1/ring.length)
      if(p.y===0){
        const rim=centre.y>0
        centre.y=0
        p.lerp(centre,rim?.084:.7)
      }
      else p.lerp(centre,.17)
    }
  }
}

const grain=(key:number)=>Math.imul(key^key>>>15,2246822519)/2147483648
// A common tilt on each hack of the chisel, limited to the carved stone.
function facet(x:number,y:number,z:number){
  const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z)
  let mark=0,near=Infinity
  for(let i=a;i<=a+1;i++)for(let j=b;j<=b+1;j++)for(let k=c;k<=c+1;k++){
    const m=73856093*i^19349663*j^83492791*k
    const d=(x-i+.32*grain(m+18))**2+(y-j+.32*grain(m+5))**2+(z-k+.32*grain(m-85))**2
    if(d<near){mark=m;near=d}
  }
  return mark
}

export async function save({vertices,indices}:Stone) {
  const doc=new Document(), buffer=doc.createBuffer()
  const mat=doc.createMaterial('onyx').setBaseColorFactor([.051,.058,.062,1]).setRoughnessFactor(.67).setMetallicFactor(.04)
  const tone=weather({vertices,indices})
  const colours:number[]=[]
  const normal: Vector3[]=[]
  const groups=vertices.map(()=>[] as number[])
  const marks:number[]=[]
  const centre=new Vector3()
  const points:Vector3[]=[]
  const edge=new Vector3(), n=new Vector3()
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i], b=indices[i+1], c=indices[i+2]
    n.subVectors(vertices[b],vertices[a]).cross(edge.subVectors(vertices[c],vertices[a])).normalize()
    centre.copy(vertices[a]).add(vertices[b]).add(vertices[c]).multiplyScalar(1/3)
    const {x,y,z}=centre
    const size=y>506 || (z>178 && y<105) ? 10 : 19
    const ux=(x+.15*y+.21*z)/size,uy=(y-.26*z)/size,uz=(z-.24*x+.14*y)/size
    const mark=y>596 && Math.abs(x)<95 ? 0 : y<1?0:facet(ux,uy,uz)
    if(mark){
      const strength=(y>490?.102:.12)*(.7+.38*grain(mark+99))
      n.x+=grain(mark)*strength
      n.y+=grain(mark+13)*strength
      n.z+=grain(mark+37)*strength
      n.normalize()
    }
    for(let j=i;j<i+3;j++){
      const v=indices[j]
      let k=groups[v].find(t=>marks[t]===mark && normal[t].dot(n)>.964*normal[t].length())
      if(k===undefined){
        k=points.push(vertices[v].clone())-1
        normal.push(new Vector3())
        marks.push(mark)
        const l=tone[v]*(1.1+.075*grain(mark))
        colours.push(l*.98,l,l*(1.04-l*.08))
        groups[v].push(k)
      }
      normal[k].add(n)
      indices[j]=k
    }
  }
  const vec=(data:Vector3[])=>doc.createAccessor().setBuffer(buffer).setType('VEC3')
    .setArray(Float32Array.from(data.flatMap(p=>p.toArray())))
  const prim=doc.createPrimitive().setMaterial(mat)
    .setIndices(doc.createAccessor().setBuffer(buffer).setType('SCALAR').setArray(Uint32Array.from(indices)))
    .setAttribute('POSITION',vec(points.map(p=>p.multiplyScalar(1000/733))))
    .setAttribute('COLOR_0',doc.createAccessor().setBuffer(buffer).setType('VEC3')
      .setArray(Uint8Array.from(colours,x=>Math.round(255*sat(x)))).setNormalized(true))
    .setAttribute('NORMAL',vec(normal.map(n=>n.normalize())))
  doc.createScene().addChild(doc.createNode('body').setMesh(doc.createMesh('sentinel').addPrimitive(prim)))
  await new NodeIO().write(import.meta.dirname+'/model.glb',doc)
}
