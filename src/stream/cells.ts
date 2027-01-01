import { MathUtils, type RawShaderMaterial, Box3, InstancedBufferAttribute, InstancedMesh, Sphere, Vector3, type Group } from 'three'
import type { BakedMesh, Cell, Chunk, Lod } from '../core/assets.ts'
import type { Drawable } from '../render/material.ts'
import type { Resources } from '../render/resources.ts'

export function selectLod(distance: number, radius: number, current: Lod, scale: number): Lod {
  const d = distance / (radius * scale)
  if (d>10*(current<=2 ? 1.1 : .9)) return 3
  if (d>4*(current<=1 ? 1.1 : .9)) return 2
  return d>1.5*(current===0 ? 1.1 : .9) ? 1 : 0
}

// The compiler lets a level stray by .002, .005 and .01 of the size of the thing. Where that is
// well below a pixel the coarser one looks the same, however wide the cell round it is.
function finest(near:number,size:number,current:Lod):Lod {
  const d=near/size, slack=(l:Lod)=>current>=l ? .9 : 1.1
  return d>60*slack(3) ? 3 : d>30*slack(2) ? 2 : d>12*slack(1) ? 1 : 0
}

// Boulders strewn over a hundred metres would all be as fine as the nearest of them, and none
// would be left out behind the back. In quarters most of them are neither.
function quarters({count}:Cell,triangles:number,matrices:Float32Array,{center,radius}:Sphere) {
  if(radius<45 || count<8 || count*triangles<15000) return [undefined]
  const parts:number[][]=[[],[],[],[]]
  for(let k=0;k<count;k++) parts[+(matrices[16*k+12]>center.x)+2*+(matrices[16*k+14]>center.z)].push(k)
  return parts.filter(rows=>rows.length)
}
const at=new Vector3(), extent=new Vector3()

export const ranges=new WeakMap<InstancedMesh,(distance:number)=>void>()

// Complementary masks in both geometry passes. Shared prototype materials
// need each cell's interval again when the renderer changes draw order.
export function houseLevels(near:InstancedMesh,mid:InstancedMesh,far:InstancedMesh,range:number) {
  function interval(mesh:InstancedMesh) {
    const cut=new Float32Array(2)
    mesh.onBeforeRender=(_renderer,_scene,_camera,_geometry,material)=>{
      const shader=material as RawShaderMaterial
      shader.uniforms.uInterval.value=cut
      shader.uniformsNeedUpdate=true
    }
    return (lo:number,hi:number)=>{
      mesh.visible=hi>lo
      cut[0]=lo
      cut[1]=hi
    }
  }
  const a=interval(near), b=interval(mid), c=interval(far)
  ranges.set(near,d=>{
    const f=1-MathUtils.smoothstep(d,range-1.6,range+1.6)
    const g=1-MathUtils.smoothstep(d,range+65,range+75)
    a(0,f)
    b(f,g)
    c(g,1)
  })
}

export function cells(mesh:BakedMesh, pivot:Group, gpu:Resources,
  fetchCell:(cell:Cell)=>Promise<ArrayBuffer>, prepare:(chunk:Chunk)=>Promise<Drawable|undefined>,
  signal:AbortSignal) {
  const pending:Promise<void>[]=[]
  const ready:Drawable[][]=[]
  const fields=mesh.cells!.map(cell=>{
    const {min,max}=cell.bounds
    return {cell,sphere:new Box3(new Vector3(...min),new Vector3(...max)).getBoundingSphere(new Sphere())}
  })
  const batches:{place:number;sphere:Sphere;centre:Vector3;level:Lod;size:number;objects:(InstancedMesh & Drawable)[]}[]=[]

  // One in-flight request per prototype level. A cell switches all its chunks together.
  function load(level:Lod) {
    return pending[level] ??= Promise.all(mesh.lods[level].map(prepare)).then(parts=>{ ready[level]=parts.filter(o=>!!o) })
  }
  function select(batch:Pick<typeof batches[number],'sphere'|'level'|'size'>,distance:number,scale:number) {
    const {sphere,level,size}=batch
    return Math.max(selectLod(distance,sphere.radius*.67,level,scale),finest(distance-sphere.radius,size*scale,level)) as Lod
  }
  async function start(eye:Vector3,scale:number) {
    pivot.visible=false
    await Promise.all(fields.map(async ({cell,sphere},n)=>{
      const level=select({sphere,level:0,size:Infinity},eye.distanceTo(sphere.center.clone().add(pivot.position)),scale)
      const [data]=await Promise.all([fetchCell(cell),load(level)])
      if (signal.aborted) return
      const matrices=new Float32Array(data,0,cell.count*16), variation=new Float32Array(data,cell.count*64)
      const reach=Math.max(...ready[level].map(({geometry})=>geometry.boundingSphere!.center.length()+geometry.boundingSphere!.radius))
      await Promise.all(quarters(cell,mesh.lods[0].reduce((n,c)=>n+c.triangles,0),matrices,sphere).map(async (rows,quarter)=>{
        const own=rows ? new Box3() : undefined, count=rows?.length ?? cell.count
        let large=0
        for (let k=0;k<count;k++) {
          const i=16*(rows?.[k] ?? k), stretch=Math.hypot(matrices[i],matrices[i+1],matrices[i+2])
          large=Math.max(large,stretch)
          own?.union(new Box3().setFromCenterAndSize(at.fromArray(matrices,i+12),extent.setScalar(2*reach*stretch)))
        }
        const ball=own?.getBoundingSphere(new Sphere()) ?? sphere, size=large*reach
        const placed=new InstancedBufferAttribute(rows ? Float32Array.from({length:16*count},(_,i)=>matrices[16*rows[i>>4]+i%16]) : matrices,16)
        const varied=new InstancedBufferAttribute(rows ? Float32Array.from({length:2*count},(_,i)=>variation[2*rows[i>>1]+i%2]) : variation.subarray(0,2*count),2)
        const objects=ready[level].map(source=>{
          const object:InstancedMesh & Drawable=new InstancedMesh(source.geometry,source.material,0)
          // All placement is in the instance buffer. The cell itself never moves.
          object.matrixAutoUpdate=false
          object.count=count
          object.instanceMatrix=placed
          object.instanceColor=varied
          object.boundingSphere=ball
          return object
        })
        batches.push({place:4*n+quarter,sphere:ball,centre:ball.center.clone().add(pivot.position),level,size,objects})
        await gpu.upload(objects[0],true,signal)
      }))
    }))
    if (signal.aborted) return
    // They arrive in any order, but sites pair the cells of a near and a far form by their number.
    batches.sort((a,b)=>a.place-b.place)
    for (const b of batches) pivot.add(...b.objects)
  }
  function update(eye:Vector3,scale:number) {
    for (let i=0;i<batches.length;i++) {
      const b=batches[i], distance=eye.distanceTo(b.centre)
      const next=select(b,distance,scale)
      if (next!==b.level) {
        const parts=ready[next]
        if (!parts) void load(next)
        else {
          b.level=next
          for (let j=0;j<parts.length;j++) {
            b.objects[j].geometry=parts[j].geometry
            b.objects[j].material=parts[j].material
          }
        }
      }
      for (let j=0;j<b.objects.length;j++) ranges.get(b.objects[j])?.(distance/scale)
    }
  }
  function dispose() {
    for (const {objects} of batches) for (const object of objects) {
      object.removeFromParent()
      gpu.queue.retire(object)
    }
  }
  return {start,update,dispose}
}
