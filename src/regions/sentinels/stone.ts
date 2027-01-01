import { readFileSync } from 'node:fs'
import { MeshoptSimplifier as opt } from 'meshoptimizer'
import { BufferGeometry, Float32BufferAttribute, MathUtils, Mesh, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { step } from '../../core/mesh.ts'
import { strokes, type Field } from '../../../tools/bake/strokes/index.ts'

export async function sculpture(id: string) {
  const bytes = readFileSync('build/models/'+id+'.glb')
  return new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
}

export function weld(xyz: number[], indices: number[], priority?: number[]) {
  const p = new Float32Array(xyz)
  const remap = opt.generatePositionRemap(p,3)
  const faces = Uint32Array.from(indices,i => remap[i])
  const [used,size] = opt.compactMesh(faces)
  const source = new Uint32Array(size)
  const metric = new Float32Array(size*3)
  for (let i=0; i<used.length; i++) if (used[i]<size) {
    source[used[i]]=i
    for (let k=0; k<3; k++) metric[used[i]*3+k]=p[3*i+k]*(priority ? priority[i] : 1)
  }
  return (target: number) => {
    const [result] = opt.simplify(faces,metric,3,3*target,1,priority ? [] : ['Prune'])
    const [map,count] = opt.compactMesh(result)
    const ids = new Uint32Array(count)
    for (let i=0; i<map.length; i++) ids[map[i]]=source[i]
    const points = new Float32Array(3*count)
    for (let j=0; j<count; j++) for (let k=0; k<3; k++) points[3*j+k] = p[ids[j]*3+k]
    const g = new BufferGeometry().setAttribute('position',new Float32BufferAttribute(points,3))
    g.setIndex(Array.from(result))
    return { g,ids }
  }
}

// Thin flakes can cross their normal after quantisation. Give the underside
// its own cut instead of turning a shared edge inside out.
export function hew(g: BufferGeometry, field: Field, metres=1) {
  const p = g.attributes.position
  for (let i=0; i<p.array.length; i++) p.array[i] = Math.round(p.array[i]/step)*step
  g.computeVertexNormals()
  const n = g.attributes.normal
  const indices = g.index!.array
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), normal = new Vector3()
  const extra: number[] = [], axes: number[] = []
  const faces: number[] = []
  for (let i=0; i<indices.length; i+=3) {
    const x=indices[i], y=indices[i+1], z=indices[i+2]
    a.fromBufferAttribute(p,x)
    b.fromBufferAttribute(p,y).sub(a).cross(c.fromBufferAttribute(p,z).sub(a)).normalize()
    if (!b.lengthSq()) continue
    const flat = (j: number) => normal.fromBufferAttribute(n,j).dot(b)<.15
    if (flat(x) && flat(y) && flat(z)) {
      for (const j of [x,y,z]) {
        faces.push(p.count+extra.length)
        extra.push(j)
        axes.push(...b)
      }
    } else faces.push(x,y,z)
  }
  if (extra.length) for (const [name,attr] of Object.entries(g.attributes)) {
    const data = new Float32Array((attr.count+extra.length)*attr.itemSize)
    data.set(attr.array)
    if (name==='normal') data.set(axes,attr.array.length)
    else extra.forEach((j,k) => data.set(attr.array.subarray(j*attr.itemSize,(j+1)*attr.itemSize),(attr.count+k)*attr.itemSize))
    g.setAttribute(name,new Float32BufferAttribute(data,attr.itemSize))
  }
  g.setIndex(faces)
  const chart = strokes(g,field)
  // Matching wrapped phases can flatten a tiny wing facet in float32.
  // Isolate its last corner and take the transverse distance on that face.
  const {strokeUv:coords,position:pos}=chart.attributes
  const split:number[]=[], cuts:number[]=[]
  const index=chart.index!.array
  for(let i=0;i<index.length;i+=3) {
    const x=index[i], y=index[i+1], z=index[i+2]
    const u=coords.getX(y)-coords.getX(x), v=coords.getY(y)-coords.getY(x)
    if (u*(coords.getY(z)-coords.getY(x))!==v*(coords.getX(z)-coords.getX(x))) continue
    a.fromBufferAttribute(pos,x)
    b.fromBufferAttribute(pos,y).sub(a)
    c.fromBufferAttribute(pos,z).sub(a)
    const h=c.cross(b).length()/b.length()
    index[i+2]=pos.count+split.length
    split.push(z)
    cuts.push(coords.getX(z)-(Math.abs(u)<Math.abs(v) ? h : 0),coords.getY(z)+(Math.abs(u)>=Math.abs(v) ? h : 0))
  }
  if (split.length) for (const [name,attr] of Object.entries(chart.attributes)) {
    const data=Array.from(attr.array)
    if (name==='strokeUv') data.push(...cuts)
    else for (const j of split) data.push(...attr.array.subarray(j*attr.itemSize,(j+1)*attr.itemSize))
    chart.setAttribute(name,new Float32BufferAttribute(data,attr.itemSize))
  }
  const uv = chart.attributes.strokeUv.array
  for (let i=0; i<uv.length; i++) uv[i]*=metres
  return chart
}

const { abs,exp,sin } = Math
const { smoothstep:smooth } = MathUtils
const spot = (x: number,y: number,z: number) => exp(-x*x-y*y-z*z)

export async function carve(form: number) {
  const second = form===1
  const { scene } = await sculpture(second ? 'sentinel-b' : 'sentinel-a')
  const xyz: number[]=[], tone: number[]=[], faces: number[]=[], priority: number[]=[]
  scene.traverse(m => {
    if (!(m instanceof Mesh)) return
    const g: BufferGeometry = m.geometry
    const { position:p,color } = g.attributes
    const offset = xyz.length/3
    for (const index of g.index!.array) faces.push(index+offset)
    for (let i=0; i<p.count; i++) {
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i)
      const side = Math.sign(x), u=abs(x)-(second ? 63 : 57)
      const h = y-(second ? 804 : 776)-.46*(abs(u)-32)
      const eye = spot((abs(u)-32)/19,h/14,(z-(second ? 108 : 119))/29)
      const brow = spot((abs(u)-30)/32,(h-19)/15,(z-117)/40)
      const muzzle = spot(u/50,(y-702)/54,(z-178)/60)
      const back = second ? 0 : smooth(-z,70,244)*smooth(y,5,134)
      const bed = sin(x*.025+y*.006)+.46*sin(y*.032+z*.027)+.24*sin(.049*x-.038*y)
      const lift = [1,-.46,-1][form]
      const shoulder = smooth(abs(x),116,229)*smooth(y,200,510)
      const palm = smooth(-x,110,179)*smooth(y,450,660)
      let height = y-5*brow+6*muzzle+back*23*bed+lift*(31*shoulder+18*palm)
      if (form===2 && x>0 && x<130 && y>863)
        height = Math.min(height,915+.28*u+6*sin(z*.17+x*.12))
      xyz.push((x+lift*(side*19*shoulder+34*palm)-side*Math.sign(u)*(8*eye+u*u*.002*muzzle))/10,
        height/10,(z+10*brow-13*eye-9*muzzle+back*13*bed+lift*(53*palm+19*shoulder))/10)
      priority.push(.55+1.25*smooth(y,500,795))
      tone.push((.34+.51*color.getY(i))*(1-smooth(eye,.12,.61)))
    }
  })
  const reduce = weld(xyz,faces,priority)
  return (target: number) => {
    const { g,ids } = reduce(target)
    const values = new Float32Array(ids.length*2)
    for (let i=0; i<ids.length; i++) values[i*2+1]=tone[ids[i]]
    g.setAttribute('inkTone',new Float32BufferAttribute(values,2))
    return hew(g,(p,n) => {
      if (p.y>81 || p.x< -16 && p.y>56) return new Vector3(.02,1,.09)
      if (p.y>64) return new Vector3(.17,-.42,1)
      return new Vector3(.37*Math.sign(p.x),-1,-.32).cross(n)
    },10)
  }
}
