import { readFileSync } from 'node:fs'
import { AnimationMixer, BufferGeometry, Float32BufferAttribute, SkinnedMesh, Vector3, type Matrix4 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptSimplifier } from 'meshoptimizer'
import { random } from '../../core/random.ts'
import { materials } from '../../render/material-layout.ts'
import { crest, ground } from '../moon-city/plan.ts'
import { pose, tau } from '../moon-city/form.ts'

// Keep the leap on the same vertices as the seated pose, including the far ranks.
export async function cat() {
  const {scene,animations}=await new GLTFLoader().parseAsync(readFileSync('build/models/cat.glb').buffer,'')
  const rig=scene.getObjectByName('cat-black')!
  const mixer=new AnimationMixer(scene)
  const parts:SkinnedMesh[]=[]
  rig.traverse(m=>{ if(m instanceof SkinnedMesh) parts.push(m) })
  function sample(clip:string,time:number) {
    mixer.stopAllAction()
    mixer.clipAction(animations.find(a=>a.name===clip)!).play()
    mixer.setTime(time)
    scene.updateMatrixWorld()
    return parts.flatMap(m=>{
      const p=m.geometry.attributes.position
      return Array.from({length:p.count},(_,i)=>m.applyBoneTransform(i,new Vector3().fromBufferAttribute(p,i)).applyMatrix4(m.matrixWorld))
    })
  }
  const sit=sample('sit',0), leap=sample('leap',.39)
  const indices:number[]=[],weights:number[]=[],ink:number[]=[],offset:number[]=[]
  for(const [part,m] of parts.entries()) {
    const {skinIndex,skinWeight}=m.geometry.attributes, start=weights.length/2
    for(const id of m.geometry.index!.array) indices.push(id+start)
    for(let i=0;i<skinIndex.count;i++) {
      let neck=0,tail=0
      for(let j=0;j<4;j++) {
        const bone=m.skeleton.bones[skinIndex.getComponent(i,j)].userData.name
        const w=skinWeight.getComponent(i,j)
        if(bone==='head'||bone.startsWith('ear')) neck+=w
        if(bone.startsWith('tail')) tail+=w
      }
      weights.push(neck,tail)
      ink.push(materials[part===1?'bone':'wool'].layer,part===2?.07:1)
      const k=start+i
      offset.push(...leap[k].sub(sit[k]).addScalar(.5).toArray())
    }
  }
  const xyz=new Float32BufferAttribute(sit.flatMap(p=>p.toArray()),3)
  const all=Uint32Array.from(indices)
  return [0,342,139,71].map(target=>{
    const ids=target?MeshoptSimplifier.simplify(all,xyz.array as Float32Array,3,target*3,1,['Permissive','Prune'])[0]:all
    const g=new BufferGeometry().setIndex(Array.from(ids))
    g.setAttribute('position',xyz)
    g.setAttribute('inkTone',new Float32BufferAttribute(ink,2))
    g.setAttribute('uv',new Float32BufferAttribute(weights,2))
    g.setAttribute('color',new Float32BufferAttribute(offset,3))
    const model=target?g.toNonIndexed():g
    model.computeVertexNormals()
    return model
  })
}

export function army() {
  const rnd=random('the call of the clan'), cats:Matrix4[]=[]
  const add=(x:number,z:number,yaw:number,size:number)=>{
    cats.push(pose(x-780,ground(x,z)-80,z+620,yaw,size))
  }
  const [cx,cz]=crest
  for(let row=0;row<30;row++) {
    const r=4.15+row*1.55+Math.max(0,row-21)*.45
    const count=Math.floor(tau*r/(row<11?.89:1.27))
    for(let i=0;i<count;i++) {
      const a=tau*(i+row*.447+rnd()*.13)/count
      const d=r+(rnd()-.5)*.24
      const x=cx+d*Math.sin(a),z=cz+d*Math.cos(a)
      if(z>cz&&Math.abs(x-cx)<1.85||x>cx&&Math.abs(z-cz+.26*(x-cx))<1.8) continue
      // Stagger the lookouts over the lip so one line is ahead of a runner and one of a walker.
      const approach=z>cz && Math.abs(x-cx)<12
      const scout=d>31&&d<34.3 || approach&&(row===10||row===11||row===24)
      add(x,z,a+(scout?0:Math.PI)+.51*(rnd()-.5),1.26+rnd()*.56)
    }
  }
  for(const sign of [-1,1]) for(let k=0;k<6;k++) add(105-5*k+sign*3,-278+k*5.7,.22,1.3)
  for(const [x,z,a] of [[102.4,-335,.5],[105.71,-335,-.6],[105,-336,.19],[104,-336.65,-.3]])
    add(x,z,a,1.63)
  for(const k of [-1,1]) {
    add(cx+k*1.3,cz+1.56,Math.PI+.37*k,1.72)
    add(cx+k*1.94,cz+.36,Math.PI+.66*k,1.53)
    add(cx+k*1.17,cz+2.72,Math.PI-.27*k,1.66)
  }
  return cats
}
