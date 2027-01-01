import { Color, SkinnedMesh, Vector3, type MeshStandardMaterial } from 'three'
import { step } from '../../core/mesh.ts'
import { read } from '../../vehicles/bake.ts'
import { Stone, type P } from './stone.ts'

// Pose the same rig as the mount, including the bridle and saddle.
export async function zebra(pose:'grass'|'fallen'|'stand') {
  const {scene}=await read('zebra')
  const turn=(name:string,angle:number)=>scene.getObjectByName(name)!.rotateX(angle)
  if(pose==='grass') {
    turn('neck1',1.66)
    turn('neck2',.33)
    turn('head',-.83)
    turn('shoulder_L',-.28)
    turn('shoulder_R',.27)
  } else if(pose==='fallen') {
    turn('neck1',.72)
    turn('head',-.69)
    turn('thigh_R',.28)
    turn('shoulder_L',-.26)
    turn('forearm_L',-.23)
    turn('cannon_L',.46)
    turn('gaskin_L',-.31)
  }
  scene.updateMatrixWorld()
  const m=new Stone()
  scene.traverse(part=>{
    if(!(part instanceof SkinnedMesh)) return
    const {geometry:g}=part
    const {position,color}=g.attributes
    const coat=(part.material as MeshStandardMaterial).color
    const points:P[]=[], colours:Color[]=[]
    for(let i=0;i<position.count;i++) {
      const p=new Vector3().fromBufferAttribute(position,i)
      part.applyBoneTransform(i,p).applyMatrix4(part.matrixWorld)
      if(pose==='fallen') {
        // The flank touches first. Let the neck and hooves settle to the soil.
        const x=p.y-1.04, y=.35-p.x-.14*Math.max(0,1-1.9*p.y)-.17*Math.max(0,p.z-.66)
        p.set(x,Math.max(.012,y),p.z)
      }
      points.push(p.multiplyScalar(1/step).round().multiplyScalar(step).toArray())
      colours.push(color?new Color().fromBufferAttribute(color,i).multiply(coat):coat)
    }
    const index=g.index!.array
    for(let i=0;i<index.length;i+=3) {
      const v=[index[i],index[i+1],index[i+2]]
      const [a,b,c]=v.map(j=>new Vector3(...points[j]))
      if(b.sub(a).cross(c.sub(a)).lengthSq()<1e-11) continue
      m.face([0xffffff,9],v.map(j=>points[j]))
      for(let k=0;k<3;k++) colours[v[k]].toArray(m.colour,m.colour.length-9+3*k)
    }
  })
  return m
}
