import { AnimationMixer, MeshStandardMaterial, Quaternion, SkinnedMesh, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { readFileSync } from 'node:fs'
import { step } from '../../core/mesh.ts'
import { Form, pose, type Works } from '../_kit-rim/model.ts'
import { circle } from './site.ts'

// Use the merchant's own arm lengths. Swing the elbow out in front, then turn the palms back.
export async function listeners(w:Works) {
  const {scene,animations}=await new GLTFLoader().parseAsync(readFileSync('build/models/people.glb').buffer,'')
  const merchant=scene.getObjectByName('merchant')!
  const mixer=new AnimationMixer(scene)
  mixer.clipAction(animations.find(a=>a.name==='stand')!).play()
  mixer.setTime(0)
  scene.updateMatrixWorld()
  const bones=(merchant.children[0] as SkinnedMesh).skeleton.bones
  const bone=(name:string)=>bones.find(b=>b.userData.name===name)!
  const pos=(name:string)=>bone(name).getWorldPosition(new Vector3())
  function aim(name:string,next:string,point:Vector3) {
    const b=bone(name),a=pos(name)
    const rotation=new Quaternion().setFromUnitVectors(pos(next).sub(a).normalize(),point.sub(a).normalize())
    b.quaternion.copy(b.parent!.getWorldQuaternion(new Quaternion()).invert()
      .multiply(rotation).multiply(b.getWorldQuaternion(new Quaternion())))
    b.updateMatrixWorld(true)
  }
  for(const [side,s] of [['_L',1],['_R',-1]] as const) {
    const ear=pos('head').add(new Vector3(.13*s,.042,.06))
    aim('arm'+side,'forearm'+side,new Vector3(.365*s,1.408,.21))
    aim('forearm'+side,'hand'+side,ear)
    aim('hand'+side,'fingers'+side,pos('head').add(new Vector3(.086*s,.085,-.052)))
  }
  const crowd=new Form()
  for(const [x,z,yaw] of circle) {
    const m=pose(x,0,z,yaw)
    for(const mesh of merchant.children as SkinnedMesh[]) {
      const a=mesh.geometry.attributes.position,idx=mesh.geometry.index!.array
      const points=Array.from({length:a.count},(_,i)=>mesh.applyBoneTransform(i,new Vector3().fromBufferAttribute(a,i))
        .applyMatrix4(mesh.matrixWorld).applyMatrix4(m).divideScalar(step).round().multiplyScalar(step))
      const c=(mesh.material as MeshStandardMaterial).color.getHex()
      for(let i=0;i<idx.length;i+=3) {
        const [a,b,d]=[points[idx[i]],points[idx[i+1]],points[idx[i+2]]]
        if(b.clone().sub(a).cross(d.clone().sub(a)).lengthSq()) crowd.face(c,[a.toArray(),b.toArray(),d.toArray()])
      }
    }
  }
  w.effect('listeners-wool',crowd)
}
