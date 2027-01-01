import { readFileSync } from 'node:fs'
import { MeshoptSimplifier as opt } from 'meshoptimizer'
import { BufferGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import { random } from '../../core/random.ts'
import { step } from '../../core/mesh.ts'
import { shrink } from './shrink.ts'
import type { Vec3 } from '../../core/frames.ts'
import { mix, smooth } from '../../terrain/field.ts'
import { along, bare, carved, route, toLine } from './plan.ts'

const grid = step*shrink

export interface Carving { position: Float32Array; normal: Float32Array; shade: Float32Array; index: Uint32Array }

// What sculpt/build.py wrote: position, normal, occlusion, curvature, polish of each vertex
// and the hours at which the evening sun comes to it and leaves it, then the triangles.
export function carving(part: string): Carving {
  const bytes=readFileSync('build/models/ngranek/'+part+'.bin')
  const all=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)
  const [n,t]=new Uint32Array(all,0,2), rows=new Float32Array(all,8,n*11)
  const position=new Float32Array(n*3), normal=new Float32Array(n*3), shade=new Float32Array(n*5)
  for (let i=0; i<n; i++) for (let k=0; k<11; k++) {
    const v=rows[i*11+k]
    if (k<3) position[i*3+k]=Math.round(v/grid)*grid
    else if (k<6) normal[i*3+k-3]=v
    else shade[i*5+k-6]=v
  }
  return {position,normal,shade,index:new Uint32Array(all,8+n*44,t*3)}
}

const way=route.filter((_,i) => along[i]>=bare).map(([x,,z]) => [x,z] as const)
// How far the open land reaches into the carved rock from its border: 1 at the hem, 0 inside.
// Beside the way the band is narrow, for there every step is carved.
export function hem(x: number,z: number,width: number) {
  const wide=smooth((toLine(way,x,z)-40)/90)
  return 1-smooth((carved(x,z)-mix(8,14,wide))/mix(15,width,wide))
}
// The rock leans over into the slope around it and ends deep below it, so that its edge
// is a line on the ground at every distance.
export function rooted(c: Carving,ground: (x: number,z: number) => number): Carving {
  const position=c.position.slice(), normal=c.normal.slice(), up=new Vector3(), own=new Vector3()
  for (let i=0; i<position.length; i+=3) {
    const x=position[i], y=position[i+1], z=position[i+2], share=hem(x,z,34)
    if (!share) continue
    const low=ground(x,z)-2-46*(1-smooth((carved(x,z)+2)/17))
    // What already lies deep in the mountain stays there.
    if (y>low-60) position[i+1]=Math.round(mix(y,low,share)/grid)*grid
    up.set(ground(x-6,z)-ground(x+6,z),12,ground(x,z-6)-ground(x,z+6)).normalize()
    own.fromArray(normal,i).lerp(up,share).normalize().toArray(normal,i)
  }
  return {...c,position,normal}
}

const a=new Vector3(), b=new Vector3(), c=new Vector3(), n=new Vector3()

// The smooth normal of the field can lean over a facet at a sharp edge. Such corners are bent back over it.
// Raw rock breaks along its facets, so there an arris stays an arris.
export function facets({position,normal,shade,index}: Carving,tint: (at: Vec3,normal: Vec3,ao: number,bend: number,polish: number) => Vec3) {
  const xyz=Array.from(position), nor=Array.from(normal), dark=Array.from(shade), faces: number[]=[]
  for (let i=0; i<index.length; i+=3) {
    const tri=[index[i],index[i+1],index[i+2]]
    a.fromArray(position,tri[0]*3)
    b.fromArray(position,tri[1]*3).sub(a).cross(c.fromArray(position,tri[2]*3).sub(a))
    if (b.lengthSq()<1e-10) continue
    b.normalize()
    for (const j of tri) {
      const lean=n.fromArray(normal,j*3).dot(b), raw=shade[j*5+2]<.3
      if (lean>(raw ? .72 : .12)) { faces.push(j); continue }
      faces.push(xyz.length/3)
      xyz.push(position[j*3],position[j*3+1],position[j*3+2])
      if (raw && lean>.12) n.lerp(b,.45).normalize()
      else n.addScaledVector(b,.3-lean).normalize()
      nor.push(n.x,n.y,n.z)
      for (let k=0; k<5; k++) dark.push(shade[j*5+k])
    }
  }
  const colour: number[]=[]
  for (let i=0; i<xyz.length/3; i++) colour.push(...tint(
    [xyz[i*3],xyz[i*3+1],xyz[i*3+2]],[nor[i*3],nor[i*3+1],nor[i*3+2]],dark[i*5],dark[i*5+1],dark[i*5+2]))
  const g=new BufferGeometry().setIndex(faces)
  g.setAttribute('uv',new Float32BufferAttribute(dark.filter((_,i) => i%5>2),2))
  g.setAttribute('position',new Float32BufferAttribute(xyz.map(v => v/shrink),3))
  g.setAttribute('normal',new Float32BufferAttribute(nor,3))
  g.setAttribute('color',new Float32BufferAttribute(colour,3))
  return g
}

// Plain body for collisions, shadows and the far silhouette.
export function plain({position,index}: Carving,triangles: number,error: number,near?: (x: number,y: number,z: number) => boolean) {
  const fine: number[]=[], rest: number[]=[], out: number[]=[]
  for (let i=0; i<index.length; i+=3) {
    const j=index[i]*3
    ;(near?.(position[j],position[j+1],position[j+2]) ? fine : rest).push(index[i],index[i+1],index[i+2])
  }
  const [thin]=opt.simplify(new Uint32Array(rest),position,3,triangles*3,error,['LockBorder','ErrorAbsolute'])
  for (const list of [fine,thin]) for (const j of list) out.push(position[j*3],position[j*3+1],position[j*3+2])
  return new BufferGeometry().setAttribute('position',new Float32BufferAttribute(out,3))
}

// Places under overhanging lips where ice would hang: position and size.
export function eaves({position,normal,shade}: Carving,chance: (x: number,y: number,z: number) => number,size: (x: number,y: number,z: number) => number) {
  const rng=random('icicles'), out: Matrix4[]=[]
  for (let i=0; i<position.length/3; i++) {
    const x=position[i*3], y=position[i*3+1], z=position[i*3+2]
    if (normal[i*3+1]>-.32 || shade[i*5+1]<.03 || shade[i*5+2]>.2 || rng()>chance(x,y,z)) continue
    const s=size(x,y,z)
    for (let k=0; k<4; k++) {
      const w=s*(.35+.75*rng()), d=.16*s
      out.push(new Matrix4().makeRotationY(rng()*6).scale(new Vector3(w*.75,w,w*.75)).setPosition(x+(rng()-.5)*d,y+.05*s,z+(rng()-.5)*d))
    }
  }
  return out
}
