import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import { step } from '../../core/mesh.ts'
import type { BakeContext, Surface } from '../../core/site.ts'

// Cloth that folds back on itself and points where a solid of revolution closes
// have no chart of their own. Such faces get the plane they lie in.
export function mend(g:BufferGeometry) {
  if(!g.attributes.normal) g.computeVertexNormals()
  const a=g.attributes, position=a.position.clone(), names=Object.keys(a)
  for(let i=0;i<position.array.length;i++) position.array[i]=Math.round(position.array[i]/step)*step
  const data=Object.fromEntries(names.map(k=>[k,k==='position'?Array.from(position.array):Array.from(a[k].array)]))
  const faces=g.index?Array.from(g.index.array):Array.from({length:position.count},(_,i)=>i), out:number[]=[]
  const p=[new Vector3(),new Vector3(),new Vector3()],n=new Vector3(),q=new Vector3(),u=new Vector3(),v=new Vector3()
  let next=position.count
  for(let i=0;i<faces.length;i+=3) {
    const f=[faces[i],faces[i+1],faces[i+2]]
    f.forEach((j,k)=>p[k].fromBufferAttribute(position,j))
    n.subVectors(p[1],p[0]).cross(q.subVectors(p[2],p[0]))
    const area=n.length()
    if(area<1e-7) continue
    n.divideScalar(area)
    const uv=a.strokeUv,[x,y,z]=f
    const det=(uv.getX(y)-uv.getX(x))*(uv.getY(z)-uv.getY(x))-(uv.getY(y)-uv.getY(x))*(uv.getX(z)-uv.getX(x))
    const facing=f.every(j=>q.fromBufferAttribute(a.normal,j).dot(n)>.02)
    if(Math.abs(det)>.04*area&&facing) { out.push(...f); continue }
    u.set(n.z,0,-n.x)
    if(u.lengthSq()<1e-4) u.set(1,0,0)
    u.normalize()
    v.crossVectors(n,u)
    f.forEach((j,k)=>{
      for(const name of names) for(let c=0;c<a[name].itemSize;c++) data[name].push(name==='position'?position.getComponent(j,c):a[name].getComponent(j,c))
      data.strokeUv.splice(-2,2,p[k].dot(u),p[k].dot(v))
      if(!facing) data.normal.splice(-3,3,...n)
      if(data.flow) data.flow.splice(-a.flow.itemSize,3,...u)
      out.push(next++)
    })
  }
  const r=new BufferGeometry().setIndex(out)
  for(const k of names) r.setAttribute(k,new Float32BufferAttribute(data[k],a[k].itemSize))
  return r
}
export function mending(ctx:BakeContext):BakeContext {
  const fix=(s:Surface)=>s.geometry.attributes.strokeUv?{...s,geometry:mend(s.geometry)}:s
  return {...ctx,mesh:(s,o)=>ctx.mesh(fix(s),o),silhouette:s=>ctx.silhouette(fix(s))}
}
// Low plants vanish at a stone's throw. In the usual large cells they never would.
export function patches(ctx:BakeContext):BakeContext {
  return {...ctx,mesh:(s,o)=>ctx.mesh(s,s.name==='foliage-cypress'?o:{...o,repeated:true,cellSize:36})}
}
