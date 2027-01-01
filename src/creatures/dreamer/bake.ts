import { writeBinary } from '../../../tools/bake/binary.ts'
import { globSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { BufferGeometry, Color, Float32BufferAttribute, Quaternion, SkinnedMesh, type MeshStandardMaterial } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptSimplifier } from 'meshoptimizer'
import { bakeMesh } from '../../../tools/bake/mesh.ts'
import { planes } from '../../core/mesh.ts'
import { hew } from '../../regions/sentinels/stone.ts'
import type { Model } from './data.ts'

const out='build/assets/dreamer/'
mkdirSync(out,{recursive:true})
for (const path of globSync(out+'*.bin')) unlinkSync(path)
const {scene,animations}=await new GLTFLoader().parseAsync(readFileSync('build/models/dreamer.glb').buffer,'')
const node=scene.getObjectByName('dreamer')!
const parts=node.children as SkinnedMesh<BufferGeometry,MeshStandardMaterial>[]
const {bones}=parts[0].skeleton
const model:Model={
  bones:bones.map(b=>({name:b.name,parent:bones.findIndex(p=>p===b.parent),offset:b.position.toArray()})),
  clips:{},levels:[],
}

// Only the hips translate. Rotations are local so the cloak can inherit a moving shoulder.
const keys:number[]=[]
for (const animation of animations) {
  const hip=animation.tracks.find(t=>t.name==='hips.position')!
  const tracks=bones.map(b=>animation.tracks.find(t=>t.name===b.name+'.quaternion'))
  const {name,duration}=animation
  const frames=Math.max(...animation.tracks.map(t=>t.times.length))-1
  model.clips[name]={start:keys.length,frames,seconds:duration,stride:node.userData.stride[name] ?? 0}
  for(let i=0;i<=frames;i++) {
    const h=hip.times.length===1 ? 0 : 3*i
    keys.push(...hip.values.subarray(h,h+3))
    for (const track of tracks) {
      const q=new Quaternion()
      if (track) q.fromArray(track.values,track.times.length===1 ? 0 : i*4)
      keys.push(...q)
    }
  }
}
writeBinary(out+'keys.bin',Float32Array.from(keys))

const xyz:number[]=[], dye:number[]=[], uv:number[]=[], faces:number[]=[], joints:number[]=[], weights:number[]=[]
for(const {geometry,material} of parts) {
  const {position,color,skinIndex,skinWeight}=geometry.attributes
  const start=xyz.length/3
  for (const i of geometry.index!.array) faces.push(i+start)
  for (let i=0;i<position.count;i++) {
    xyz.push(position.getX(i),position.getY(i),position.getZ(i))
    dye.push(...new Color().fromBufferAttribute(color,i).multiply(material.color).toArray())
    // Preserve the source of each split chart vertex through the standard packer.
    uv.push(start+i,0)
    let sum=0
    for (let k=0;k<4;k++) {
      joints.push(skinIndex.getComponent(i,k))
      const w=Math.round(255*skinWeight.getComponent(i,k))
      weights.push(w)
      sum+=w
    }
    const four=weights.slice(-4)
    weights[weights.length-4+four.indexOf(Math.max(...four))]+=255-sum
  }
}
await MeshoptSimplifier.ready
const index=Uint32Array.from(faces), position=Float32Array.from(xyz)
for(const target of [0,5200,1700]) {
  const indices=target ? MeshoptSimplifier.simplify(index,position,3,target*3,1,['Permissive','Prune'])[0] : index
  const g=new BufferGeometry()
  g.setIndex(Array.from(indices))
  g.setAttribute('position',new Float32BufferAttribute(position,3))
  g.setAttribute('color',new Float32BufferAttribute(dye,3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  const geometry=hew(g,{axis:[0,1,0]})
  const packed:ArrayBuffer[]=[]
  const name='dreamer'
  const chunks=bakeMesh({name,geometry,position:[0,0,0],ink:1,tone:1},[0],(_,data)=>{
    const path=`${model.levels.length}-${packed.length}.bin`
    packed.push(data)
    return {name,path,bytes:data.byteLength}
  }).lods[0]
  for(const [i,{vertices,path}] of chunks.entries()) {
    // Each split vertex still carries its source index. Use the eight UV bytes
    // for the four joint indices and four normalized weights after remapping.
    const data=packed[i], source=planes(data,vertices).attributes.uv
    const skin=new Uint8Array(data,source.array.byteOffset,vertices*8)
    for (let k=0;k<vertices;k++) {
      const j=4*source.getX(k)
      skin.set(joints.slice(j,j+4),8*k)
      skin.set(weights.slice(j,j+4),8*k+4)
    }
    writeBinary(out+path,new Uint8Array(data))
  }
  model.levels.push(chunks)
  console.log(name,chunks.map(c=>[c.triangles,c.vertices,c.bytes]))
}
writeFileSync(out+'model.json',JSON.stringify(model))
