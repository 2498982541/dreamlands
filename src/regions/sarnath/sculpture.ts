import { readFileSync } from 'node:fs'
import { BufferGeometry, Float32BufferAttribute, Matrix3, Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { step } from '../../core/mesh.ts'
import type { BakeContext } from '../../core/site.ts'

// Cast by sculpt/build.sh.
export const beasts='build/models/beasts/'

// What a point is made of: its ink, then its own colour. Without one, red, green and blue
// reach the shader as the sculptor left them.
export type Pigment=(red:number,green:number,blue:number,tone:number,y:number)=>readonly [ink:number,r:number,g:number,b:number]

// The levels of a figure, set where it stands.
export function levels(name:string,places:readonly Matrix4[]=[new Matrix4()],pigment?:Pigment):BufferGeometry[] {
  const bytes=readFileSync(beasts+name+'.bin'), size=bytes.readUInt32LE(0)
  const parts=JSON.parse(bytes.toString('utf8',4,4+size)) as {vertices:number;triangles:number}[]
  let at=bytes.byteOffset+4+size
  const take=<T>(Kind:new(b:ArrayBuffer,o:number,n:number)=>T,n:number)=>{ const a=new Kind(bytes.buffer as ArrayBuffer,at,n); at+=4*n; return a }
  return parts.map(({vertices:n,triangles})=>{
    const xyz=take(Float32Array,3*n), normal=take(Float32Array,3*n), tone=take(Float32Array,n), bend=take(Float32Array,n), colour=take(Float32Array,3*n), faces=take(Uint32Array,3*triangles)
    return mergeGeometries(places.map(m=>placed(m,xyz,normal,tone,bend,colour,faces,pigment)))
  })
}

function placed(m:Matrix4,xyz:Float32Array,normal:Float32Array,tone:Float32Array,bend:Float32Array,colour:Float32Array,faces:Uint32Array,pigment?:Pigment) {
  const turn=new Matrix3().getNormalMatrix(m), data={position:[] as number[],normal:[] as number[],flow:[] as number[],inkTone:[] as number[],color:[] as number[]}
  const p=new Vector3(), n=new Vector3(), u=new Vector3(), a=new Vector3(), b=new Vector3(), c=new Vector3()
  function add(i:number,own?:Vector3) {
    p.fromArray(xyz,3*i).applyMatrix4(m).divideScalar(step).round().multiplyScalar(step)
    if(own) n.copy(own)
    else n.fromArray(normal,3*i).applyMatrix3(turn).normalize()
    u.set(n.z,0,-n.x)
    if(u.lengthSq()<.002) u.set(1,0,0)
    u.projectOnPlane(n).normalize()
    data.position.push(...p)
    data.normal.push(...n)
    data.flow.push(...u,bend[i])
    const [r,g,b]=colour.subarray(3*i,3*i+3)
    const [ink,...rgb]=pigment?.(r,g,b,tone[i],xyz[3*i+1]) ?? [0,r,g,b]
    data.inkTone.push(ink,tone[i])
    data.color.push(...rgb)
  }
  for(let i=0;i<tone.length;i++) add(i)
  const index:number[]=[]
  for(let i=0;i<faces.length;i+=3) {
    const face=[...faces.subarray(i,i+3)]
    a.fromArray(data.position,3*face[0])
    b.fromArray(data.position,3*face[1]).sub(a)
    c.fromArray(data.position,3*face[2]).sub(a)
    const way=b.cross(c).clone()
    if(!way.lengthSq()) continue
    // Slivers turn over on the lattice. They get corners of their own.
    if(face.some(j=>way.dot(a.fromArray(data.normal,3*j))<=0)) {
      way.normalize()
      for(const j of face) { index.push(data.position.length/3); add(j,way) }
    } else index.push(...face)
  }
  const g=new BufferGeometry()
  for(const [name,list] of Object.entries(data)) g.setAttribute(name,new Float32BufferAttribute(list,name==='flow' ? 4 : name==='inkTone' ? 2 : 3))
  return g.setIndex(index)
}

// Near, middle and far as meshes with a paint of their own, see figure() in hewn.ts.
export function stand(ctx:BakeContext,name:string,forms:readonly BufferGeometry[],places:readonly Matrix4[]=[new Matrix4()]) {
  for(const [i,geometry] of forms.slice(0,3).entries()) {
    const id=i ? name+'-'+i : name
    ctx.mesh({name:id,geometry,position:[0,0,0],ink:0,tone:1},{repeated:true,authored:true})
    ctx.place(id,places)
  }
}

// The third level as walls, in one piece.
export function solid(ctx:BakeContext,name:string,form:BufferGeometry) { ctx.collider(name,form) }

export function merged(lists:readonly (readonly BufferGeometry[])[]) { return [0,1,2,3].map(i=>mergeGeometries(lists.map(l=>l[i]))) }
