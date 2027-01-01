import { createHash } from 'node:crypto'
import { globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { AnimationMixer, BufferAttribute, BufferGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial,
  SkinnedMesh, Vector3 } from 'three'
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { MeshoptSimplifier } from 'meshoptimizer'
import { cached, record } from '../../tools/bake/step.ts'
import { readBinary, writeBinary } from '../../tools/bake/binary.ts'
import { strokes } from '../../tools/bake/strokes/index.ts'
import { unitLimit } from '../core/assets.ts'
import { localToFrame } from '../core/coordinates.ts'
import { town } from '../regions/ulthar/plan.ts'
import { port } from '../regions/celephais/plan.ts'
import { port as blackPort, quay } from '../regions/dylath-leen/plan.ts'
import { origin as summit, perch } from '../regions/kadath/plan.ts'
import { origin, point } from '../regions/onyx-path/track.ts'
import { origin as onyxCity, quay as onyxQuay } from '../regions/inganok/plan.ts'
import { origin as cairn } from '../regions/sentinels/range.ts'
import { mappedPlace } from '../routes/places.ts'
import { docks, plankHeight } from '../terrain/decks.ts'
import { sampler } from '../terrain/field.ts'
import type { Station } from '../travel/vehicles.ts'
import type { Part, Vessel, Yard } from './yard.ts'

export const models=['galley','black-galley','people']
export const source=(id:string)=>'build/models/'+id+'.glb'
export async function read(id:string) {
  const file=readFileSync(source(id))
  const glb=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'')
  glb.scene.updateMatrixWorld()
  return glb
}

function painted(mesh:Mesh,cloth:boolean) {
  const g=mesh.geometry.clone()
  const {color,position}=g.attributes
  const {color:c,name}=mesh.material as MeshStandardMaterial
  const ink=new Float32BufferAttribute(new Float32Array(4*position.count),4)
  const a=name==='glass'?2:name==='gold'||name==='bronze'?1:0
  for(let i=0;i<ink.count;i++) {
    if(cloth||!color) ink.setXYZW(i,c.r,c.g,c.b,cloth?-color.getX(i):a)
    else ink.setXYZW(i,c.r*color.getX(i),c.g*color.getY(i),c.b*color.getZ(i),a)
  }
  const result=new BufferGeometry()
  result.setIndex(g.index)
  for(const k of ['position','normal']) result.setAttribute(k,g.attributes[k])
  return result.setAttribute('pigment',ink)
}

function sailor(glb:GLTF,add:(name:string,g:BufferGeometry)=>void) {
  const crew:SkinnedMesh[]=[]
  glb.scene.getObjectByName('sailor')!.traverse(obj=>{ if(obj instanceof SkinnedMesh) crew.push(obj) })
  const mixer=new AnimationMixer(glb.scene)
  const p=new Vector3()
  for(const clip of glb.animations.filter(c=>['row','stand','walk'].includes(c.name))) {
    mixer.clipAction(clip).play()
    const pieces=crew.map(m=>painted(m,false))
    for(let i=0;i<8;i++) {
      mixer.setTime(i*clip.duration/8)
      glb.scene.updateMatrixWorld()
      crew.forEach((m,j)=>{
        const xyz=m.geometry.attributes.position
        const pose=new BufferAttribute(new Float32Array(xyz.count*3),3)
        for(let k=0;k<xyz.count;k++) {
          m.applyBoneTransform(k,p.fromBufferAttribute(xyz,k)).applyMatrix4(m.matrixWorld)
          pose.setXYZ(k,p.x,p.y,p.z)
        }
        pieces[j].setAttribute('pose'+i,pose)
      })
    }
    add(clip.name,mergeGeometries(pieces))
    mixer.stopAllAction()
  }
}

function stations():Station[] {
  const binary=(id:string)=>readBinary('build/assets/world/'+id+'.bin')
  const sample=sampler({
    surface:binary('surface'), moon:binary('moon'), sunset:binary('sunset'), underworld:binary('underworld'),
  },binary('nightfall'))
  // A built quay is no part of the ground's fields.
  function mount(kind:Station[0],home:string,dx:number,dz:number,paved?:number):Station {
    const [u,,v]=mappedPlace(home)
    const [x,,z]=docks.get(home)?.point(dx,dz) ?? [u+dx,0,v+dz]
    const y=paved ?? sample('surface',x,z).height
    return [kind,home,[x,Math.max(y,plankHeight('surface',x,y,z)),z]]
  }
  return [
    ['horse','ulthar',localToFrame(town,[6.2,.17,-2.6])],
    ['camel','celephais',localToFrame(port,[4,5,-6])],
    ['horse','dylath-leen',localToFrame(blackPort,[20,quay,163])],
    mount('zebra','baharna',72,4),
    mount('yak','inganok',72,4,onyxCity[1]+onyxQuay),
    mount('yak','leng',-4,0),
    ['shantak','sentinels',cairn],
    ['shantak','kadath',localToFrame({origin:summit,yaw:0},perch)],
    ['shantak','giant-quarry',localToFrame({origin,yaw:0},point(-6,19))],
    ...Array.from(docks,([id,{home}]):Station=>[id==='dylath-leen'?'black':'galley',id,home.socket,home.yaw]),
    ['galley','sunken-city',mappedPlace('sunken-city')],
  ]
}

// Keep a single set of chart vertices and four contiguous index ranges. Changing
// detail then costs no streaming or buffer writes, even on the travelling rig.
export async function yard() {
  const dir='build/yard/'
  const hash=createHash('sha256').update(process.version)
  for(const file of globSync(['src/vehicles/bake.ts','tools/bake/binary.ts','tools/bake/strokes/**/*.ts','src/core/mesh.ts','src/core/assets.ts',
    'src/terrain/{field,decks}.ts','src/regions/{onyx-path/track,sentinels/range,*/plan}.ts',
    'src/{core/coordinates,routes/places}.ts','build/world-patches.json','pnpm-lock.yaml',...models.map(source)]).sort()) hash.update(file).update(readFileSync(file))
  const key=hash.digest('hex')
  const file=dir+'ships.json', bin=dir+'ships.bin'
  if (cached('yard',key)) return
  await MeshoptSimplifier.ready
  const fleet:Yard={}, buffers:Uint8Array[]=[]
  let offset=0
  function append(a:ArrayBufferView) {
    const start=offset
    buffers.push(new Uint8Array(a.buffer,a.byteOffset,a.byteLength))
    offset+=a.byteLength
    return start
  }
  for(const id of models) {
    const glb=await read(id)
    const ship:Vessel={ parts:[],stations:{},lamps:[] }
    fleet[id]=ship
    function add(name:string,geometry:BufferGeometry) {
      const start=offset
      const g=strokes(geometry,name==='hull'||name==='deck'?{axis:[0,0,1]}:
        name==='silk'||name.startsWith('oar-')?{axis:[1,0,0]}:'curvature')
      const indices=Uint32Array.from(g.index!.array)
      const xyz=Float32Array.from(g.attributes.position.array)
      const rates=id==='people'?[.4,.24,.14,.055]:[1,.48,.19,.075]
      const ranges=rates.map((r,i)=>r===1?indices:MeshoptSimplifier.simplify(indices,xyz,3,
        Math.max(1,Math.floor(indices.length*r/3))*3,id==='people'?.068:[0,.006,.023,.065][i],['Permissive','Prune'])[0])
      const part:Part={ name,planes:{},faces:0,counts:ranges.map(r=>r.length) }
      for(const [key,a] of Object.entries(g.attributes)) {
        part.planes[key]=[append(Float32Array.from(a.array)),a.count,a.itemSize]
      }
      part.faces=offset
      for(const r of ranges) append(r)
      if(offset-start>unitLimit) throw Error(id+' '+name+' exceeds upload limit')
      ship.parts.push(part)
    }
    if(id==='people') sailor(glb,add)
    else {
      const deck=glb.scene.getObjectByName('collider-deck') as Mesh
      const body=deck.geometry.toNonIndexed().applyMatrix4(deck.matrixWorld).rotateY(Math.PI)
      ship.deck=[append(Float32Array.from(body.attributes.position.array)),body.attributes.position.count]
      const groups=new Map<string,BufferGeometry[]>()
      glb.scene.traverse(node=>{
        if(/^(seat-|helm|stand-|gangway|oar-|steering-)/.test(node.name)&&!node.name.includes('_'))
          ship.stations[node.name]=node.matrixWorld.toArray()
        if(node.name.startsWith('lamp-')) ship.lamps.push(node.position.toArray())
        if(!(node instanceof Mesh)||node.name==='collider-deck') return
        const name=node.name.includes('_') ? node.parent!.name : node.name
        const sweep=/^(oar-|steering-)/.test(name)
        if(sweep&&name.startsWith('oar-')&&!name.endsWith('01')) return
        const cloth=/^(sail|pennant-|awning)/.test(name)
        const g=painted(node,cloth)
        if(!sweep) g.applyMatrix4(node.matrixWorld)
        const key=sweep?name:cloth?'silk':name==='hull'||name==='deck'?name:name==='yard'||name==='rigging'?'spars':'fittings'
        if(!groups.has(key)) groups.set(key,[])
        groups.get(key)!.push(g)
      })
      for(const [name,parts] of groups) {
        const g=mergeGeometries(parts)
        if(name==='hull') {
          g.computeBoundingBox()
          const {min,max}=g.boundingBox!, z=ship.stations.gangway[14]
          // The rig turns the GLB through π and puts the gangway at local Z zero.
          ship.hull={bow:max.z-z,stern:z-min.z,beam:Math.max(-min.x,max.x)}
        }
        // Keep one set of chart vertices and all four LODs in each upload.
        const index=g.index!.array
        for(let i=0;i<index.length;i+=21600) {
          const faces=Uint32Array.from(index.slice(i,i+21600))
          const [map,count]=MeshoptSimplifier.compactMesh(faces)
          const section=new BufferGeometry()
          section.setIndex(new BufferAttribute(faces,1))
          for(const [key,a] of Object.entries(g.attributes)) {
            const plane=new BufferAttribute(new Float32Array(count*a.itemSize),a.itemSize)
            for(let j=0;j<map.length;j++) if(map[j]<count) plane.copyAt(map[j],a as BufferAttribute,j)
            section.setAttribute(key,plane)
          }
          add(name,section)
        }
      }
    }
    console.log(id, [0,1,2,3].map(i=>ship.parts.reduce((n,p)=>n+p.counts[i]/3,0)))
  }
  mkdirSync('build/yard',{recursive:true})
  writeBinary(bin,Buffer.concat(buffers))
  writeFileSync(file,JSON.stringify({key,bytes:offset,fleet,stations:stations()}))
  record('yard',key,[file,bin])
}

export async function deckCollision() {
  const {scene}=await read('galley')
  const deck=scene.getObjectByName('collider-deck') as Mesh
  return deck.geometry.applyMatrix4(deck.matrixWorld).rotateY(Math.PI)
}
