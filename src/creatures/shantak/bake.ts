import { AnimationMixer, Float32BufferAttribute, Matrix4, Mesh, type Material, SkinnedMesh, Vector3 } from 'three'
import type { Bake } from '../../core/site.ts'
import { hew, sculpture, weld } from '../../regions/sentinels/stone.ts'
import { flyFrames, frames, pageSize, plumage, restFrames } from './clip.ts'

export const shantak: Bake = async ctx => {
  const { scene,animations }=await sculpture('shantak')
  const mixer=new AnimationMixer(scene)
  const xyz:number[]=[], index:number[]=[], parts:Mesh[]=[], vertex:number[]=[], light:number[]=[]
  scene.updateMatrixWorld()
  scene.traverse(obj=>{
    if (!(obj instanceof Mesh)) return
    const g=obj.geometry, p=g.attributes.position, c=g.attributes.color
    const offset=parts.length
    const name=obj.material.name
    const point=new Vector3()
    for (const j of g.index.array) index.push(j+offset)
    for(let j=0;j<p.count;j++) {
      point.fromBufferAttribute(p,j).applyMatrix4(obj.matrixWorld)
      xyz.push(...point)
      parts.push(obj)
      vertex.push(j)
      light.push(name==='rime' ? .84 : name==='claw' || name==='eye' ? .16 :
        name==='membrane' ? .12+.7*c.getY(j) : .21+.66*c.getY(j))
    }
  })
  const {g,ids}=weld(xyz,index)(26500)
  const base=g.attributes.position
  const xyz2=Array.from(base.array)
  const reduce=weld(xyz2,Array.from(g.index!.array))
  for (const [level,target] of [26500,10200,4100,1500].entries()) {
    const next=level ? reduce(target) : {g:g.clone(),ids:Uint32Array.from(ids,(_,i)=>i)}
    const uv=new Float32Array(2*next.ids.length)
    for (let i=0; i<next.ids.length; i++) {
      const j=next.ids[i]
      uv[2*i]=j
      uv[2*i+1]=light[ids[j]]
    }
    next.g.setAttribute('uv',new Float32BufferAttribute(uv,2))
    const geometry=hew(next.g,{axis:[.4,.36,1]})
    const name=plumage+level
    ctx.mesh({name,geometry,position:[0,0,0],tone:1,ink:1},{repeated:true})
    ctx.place(name,[new Matrix4()])
  }

  const pages=Array.from({length:Math.ceil(ids.length/pageSize)},()=>new Uint8Array(500*500*4))
  const rings=Array.from(ids,()=>new Set<number>())
  const faces=g.index!.array
  for(let j=0;j<faces.length;j+=3) for(let k=0;k<3;k++) {
    const a=faces[j+k], b=faces[j+(k+1)%3]
    rings[a].add(b)
    rings[b].add(a)
  }
  const point=new Vector3(), avg=new Vector3(), normal=new Vector3()
  const moves=new Float32Array(3*ids.length)
  // The sheet carries the horse's head on a longer neck. No clip moves these joints.
  for(const k of [2,3,4,5]) scene.getObjectByName('neck'+k)!.position.multiplyScalar(1.3)
  const seat=scene.getObjectByName('seat')!, saddle=new Float32Array(frames*3)
  let frame=0
  for(const [clip,count] of [['fly',flyFrames],['perched',restFrames]] as const) {
    const action=mixer.clipAction(animations.find(a=>a.name===clip)!).play()
    for(let k=0;k<count;k++) {
      mixer.setTime(action.getClip().duration*k/count)
      scene.updateMatrixWorld()
      seat.getWorldPosition(point).toArray(saddle,frame*3)
      for (let j=0;j<ids.length;j++) {
        const id=ids[j], m=parts[id]
        m.getVertexPosition(vertex[id],point)
        if (!(m instanceof SkinnedMesh)) point.applyMatrix4(m.matrixWorld)
        base.setXYZ(j,point.x,point.y,point.z)
      }
      // Relax across the welded ice/skin seam. When tucked, the fourth
      // spar and the web must lie on the same side of the upper arm.
      for (let pass=0;pass<5;pass++) {
        for (let j=0;j<ids.length;j++) {
          const name=(parts[ids[j]].material as Material).name
          point.fromBufferAttribute(base,j)
          if (name==='rime' || clip==='perched' && name==='membrane') {
            avg.setScalar(0)
            for (const n of rings[j]) avg.add(normal.fromBufferAttribute(base,n))
            point.lerp(avg.divideScalar(rings[j].size),name==='rime' ? .44 : .31)
            if (clip==='perched' && point.y>4.3 && point.z<1.5 && point.z> -2.4) {
              const rise=4.96+.21*Math.cos(point.z*1.26)
              point.y=Math.min(point.y,rise)
            }
          }
          point.toArray(moves,3*j)
        }
        base.array.set(moves)
      }
      g.computeVertexNormals()
      for(let j=0;j<ids.length;j++) {
        const page=pages[Math.floor(j/pageSize)], at=8*((j%pageSize)*frames+frame)
        point.fromBufferAttribute(base,j).addScalar(16).multiplyScalar(2048).round()
        normal.fromBufferAttribute(g.attributes.normal,j)
        normal.divideScalar(Math.abs(normal.x)+Math.abs(normal.y)+Math.abs(normal.z))
        const {x,y,z}=normal
        const u=z>=0 ? x : (1-Math.abs(y))*Math.sign(x)
        const v=z>=0 ? y : (1-Math.abs(x))*Math.sign(y)
        page.set([point.x>>8,point.y>>8,point.z>>8,128+u*127,point.x,point.y,point.z,128+v*127],at)
      }
      frame++
    }
    action.stop()
  }
  ctx.texture('saddle',saddle.length,1,new Uint8Array(saddle.buffer))
  pages.forEach((data,i)=>ctx.texture(plumage+i,500,500,data))
}
