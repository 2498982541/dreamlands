import { writeBinary } from '../../tools/bake/binary.ts'
import { globSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import {
  AnimationMixer, Color, Mesh, SkinnedMesh,
  Vector3, Vector4, type AnimationClip, type BufferGeometry, type MeshStandardMaterial, type Object3D,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptSimplifier } from 'meshoptimizer'
import { families, pageSize, samples, type Atlas, type Clip, type Family, type Model } from './data.ts'

const source='build/models/'
const out='build/assets/life/'
const byte=(x:number)=>Math.round(255*Math.min(1,x))
const pair=(x:number,y:number)=>(Math.round(x)&65535)|(Math.round(y)<<16)
const axis=new Vector3(), shawl=new Color().setRGB(.55,.06,.09)
function oct(n:Vector3) {
  const l=Math.abs(n.x)+Math.abs(n.y)+Math.abs(n.z)
  const a=n.x/l, b=n.y/l
  const x=n.z>=0 ? a : (1-Math.abs(b))*(a<0 ? -1 : 1)
  const y=n.z>=0 ? b : (1-Math.abs(a))*(b<0 ? -1 : 1)
  return byte(.5*x+.5) | byte(.5*y+.5)<<8
}

class Pages {
  data:Uint32Array[]=[]
  length=0
  push(a:number,b:number) {
    const i=(this.length++%pageSize)*2
    if (i===0) this.data.push(new Uint32Array(2*pageSize))
    const page=this.data[this.data.length-1]
    page[i]=a
    page[i+1]=b
  }
}

type Part=SkinnedMesh<BufferGeometry,MeshStandardMaterial>
function model(kind:keyof typeof samples,scene:Object3D,animations:AnimationClip[],sourceNode:Object3D,pages:Pages) {
  const parts:Part[]=[]
  sourceNode.traverse(o=>{ if(o instanceof Mesh) parts.push(o as Part) })
  scene.updateMatrixWorld()
  const head=parts[0].skeleton.bones.find(b=>b.userData.name==='head')!
  const seat=scene.getObjectByName('seat'), lead=scene.getObjectByName('lead')
  const points:Vector3[]=[], faces:number[]=[], paint:number[]=[], weights:number[]=[]
  for (const mesh of parts) {
    const {position,color,skinIndex,skinWeight}=mesh.geometry.attributes
    const mat=mesh.material, base=points.length
    for (const j of mesh.geometry.index!.array) faces.push(base+j)
    for(let i=0;i<position.count;i++) {
      const p=new Vector3().fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld)
      points.push(p)
      const c=mat.color.clone()
      if (color) c.multiply(new Color().fromBufferAttribute(color,i))
      // Celephais knows no time. Nobody there has a grey hair or beard, and
      // pale head cloths would pass for one across a square.
      if (mat.name==='hair' && c.g>.06) c.setRGB(.055,.026,.013).multiplyScalar(.7+.6*c.r)
      if (mat.name==='cloth-b' && sourceNode.name==='woman-with-jar') c.multiply(shawl)
      let w=0
      for(let j=0;j<4;j++) {
        const bone=mesh.skeleton.bones[skinIndex.getComponent(i,j)]
        if (bone===head || bone.parent===head) w+=skinWeight.getComponent(i,j)
      }
      paint.push(byte(c.r) | byte(c.g)<<8 | byte(c.b)<<16 | byte(w)<<24)
      if(kind==='cat' && mat.name==='hide') {
        // Keep the tabby markings on the skin as the back and tail bend.
        const band=Math.sin(96*p.z+38*p.y+2*Math.sin(60*p.x))
        const bib=p.z>.232 && p.y<.289 || p.y<.032
        weights.push(bib?0:byte(.5+.5*band)+2)
      } else weights.push(mat.name.startsWith('cloth') ? 1 : mat.name==='hair' ? 2 : 0)
    }
  }
  const vertices=points.length
  const clips:Record<string,Clip>={}
  const mixer=new AnimationMixer(scene)
  const p=new Vector3(), n=new Vector4()
  for (const [name,length] of Object.entries(samples[kind])) {
    const clip=animations.find(a=>a.name===name)!
    const seconds=clip.duration
    const track:Clip={start:pages.length,seconds,length,head:[],seat:[],lead:[]}
    clips[name]=track
    mixer.clipAction(clip).play()
    for(let j=0;j<length;j++) {
      mixer.setTime(j*seconds/length)
      scene.updateMatrixWorld()
      track.head.push(head.getWorldPosition(axis).toArray())
      if (seat) track.seat.push(seat.getWorldPosition(axis).toArray())
      if (lead) track.lead.push(lead.getWorldPosition(axis).toArray())
      for (const mesh of parts) {
        const {position,normal}=mesh.geometry.attributes
        for(let i=0;i<position.count;i++) {
          p.fromBufferAttribute(position,i)
          if(kind==='cat' && mesh.material.name==='eye' && mesh.geometry.attributes.color.getX(i)<.02) {
            // Keep the narrow pupils clear of the iris at the atlas precision.
            p.x+=.6*(p.x-Math.sign(p.x)*.0175)
            p.z+=.0015
          }
          n.set(normal.getX(i),normal.getY(i),normal.getZ(i),0)
          mesh.applyBoneTransform(i,p)
          mesh.applyBoneTransform(i,n)
          p.applyMatrix4(mesh.matrixWorld)
          axis.set(n.x,n.y,n.z).transformDirection(mesh.matrixWorld)
          pages.push(pair(p.x*8192,p.y*8192),pair(p.z*8192,oct(axis)))
        }
      }
    }
    mixer.stopAllAction()
  }

  const positions=Float32Array.from(points.flatMap(p=>p.toArray()))
  const full=Uint32Array.from(faces)
  const targets=kind==='people' ? [2500,750,298,108] : [0,.45,.18,.06].map(f=>Math.floor(f*faces.length/3))
  const levels=targets.map(target=>{
    const idx=target && target*3<full.length ? MeshoptSimplifier.simplify(full,positions,3,3*target,1,['Permissive','Prune'])[0] : full
    const offset=pages.length
    const uv=new Int16Array(6)
    for(let k=0;k<idx.length;k+=3) {
      const a=points[idx[k]], b=points[idx[k+1]], c=points[idx[k+2]]
      const normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize()
      const u=(Math.abs(normal.y)<.93 ? new Vector3(0,1,0) : new Vector3(0,0,1)).projectOnPlane(normal).normalize()
      const v=normal.clone().cross(u)
      for(let j=0;j<3;j++) {
        const q=points[idx[k+j]]
        uv[2*j]=Math.round(q.dot(u)*8192)
        uv[2*j+1]=Math.round(q.dot(v)*8192)
      }
      // A collapse can leave a sliver thinner than one chart texel.
      const [x,y,x1,y1,x2,y2]=uv
      if ((x1-x)*(y2-y)===(x2-x)*(y1-y)) continue
      for(let j=0;j<3;j++) {
        const i=idx[k+j]
        pages.push(i,paint[i])
        pages.push(pair(uv[2*j],uv[2*j+1]),oct(u)|(weights[i]<<16))
      }
    }
    return {offset,count:(pages.length-offset)/2}
  })
  return {vertices,clips,levels} satisfies Model
}

await MeshoptSimplifier.ready
mkdirSync(out,{recursive:true})
for(const family of Object.keys(families) as Family[]) {
  const read=(id:string)=>new GLTFLoader().parseAsync(readFileSync(source+id+'.glb').buffer,'')
  const glb=await read(family)
  const pages=new Pages()
  const atlas:Atlas={models:{},pages:0}
  for (const name of families[family]) {
    const {scene,animations}=name==='yak' ? await read(name) : glb
    const node=family==='people' || family==='cat' ? scene.getObjectByName(name)! : scene
    const m=model(name==='yak' ? name : family,scene,animations,node,pages)
    atlas.models[name]=m
    console.log(name,m.vertices,'vertices',m.levels.map(l=>l.count/3))
  }
  atlas.pages=pages.data.length
  for(const file of globSync(out+family+'[0-9]*.bin')) unlinkSync(file)
  pages.data.forEach((page,i)=>writeBinary(out+family+i+'.bin',page))
  writeFileSync(out+family+'.json',JSON.stringify(atlas))
}
await import('../creatures/dreamer/bake.ts')
