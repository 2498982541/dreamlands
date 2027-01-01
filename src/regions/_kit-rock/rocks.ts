import { BufferGeometry, Float32BufferAttribute, IcosahedronGeometry, Matrix4, Quaternion, Vector3 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { step } from '../../core/mesh.ts'
import { random } from '../../core/random.ts'

// Extent in metres at scale one, faces of the split, roundness of the arrises,
// subdivision, and how much of the stone the ground has swallowed.
const kinds = {
  'boulder-1': { size:[1.05,.80,.90], cuts:16, soft:0.023, detail:6, sunk:.30 },
  'boulder-2': { size:[1.25,.66,.85], cuts:13, soft:0.019, detail:6, sunk:.34 },
  'boulder-3': { size:[.85,1.05,.80], cuts:15, soft:0.021, detail:6, sunk:.24 },
  'block-1':   { size:[1.10,.72,.70], cuts:10, soft:0.013, detail:6, sunk:.26 },
  'slab-1':    { size:[1.35,.27,.95], cuts:12, soft:0.012, detail:5, sunk:.34 },
  'slab-2':    { size:[1.05,.36,1.15], cuts:11, soft:0.013, detail:5, sunk:.38 },
  'stone-1':   { size:[.95,.62,.80], cuts:12, soft:0.032, detail:3, sunk:.30 },
  'stone-2':   { size:[1.10,.44,.78], cuts:11, soft:0.027, detail:3, sunk:.34 },
  'stone-3':   { size:[.80,.70,.86], cuts:15, soft:0.040, detail:3, sunk:.32 },
  'splinter-1':{ size:[.42,1.55,.36], cuts:11, soft:0.011, detail:5, sunk:.22 },
  'splinter-2':{ size:[.62,1.25,.34], cuts:10, soft:0.012, detail:5, sunk:.24 },
  'pebble-1':  { size:[.95,.58,.80], cuts:12, soft:0.050, detail:1, sunk:.36 },
  'pebble-2':  { size:[1.05,.46,.70], cuts:10, soft:0.042, detail:1, sunk:.38 },
} as const
export type Rock = keyof typeof kinds
export const rocks = Object.keys(kinds) as Rock[]
export const boulders: readonly Rock[] = ['boulder-1','boulder-2','boulder-3','block-1']
export const slabs: readonly Rock[] = ['slab-1','slab-2']
export const stones: readonly Rock[] = ['stone-1','stone-2','stone-3']
export const pebbles: readonly Rock[] = ['pebble-1','pebble-2']
export const splinters: readonly Rock[] = ['splinter-1','splinter-2']

const up = new Vector3(0,1,0)
const v = new Vector3(), p = new Vector3(), a = new Vector3(), b = new Vector3()

// A stone is what several splits have left of a block. The smooth minimum over
// the splits rounds the arrises as frost does, a few grooves cut in as cracks.
function body(name: Rock) {
  const { size,cuts,soft } = kinds[name], rng = random('rock '+name)
  const planes = Array.from({ length:cuts },(_,i) => {
    const y = 1-2*(i+.5)/cuts, t = i*2.39996+rng()*.9, r = Math.sqrt(1-y*y)
    const n = new Vector3(r*Math.cos(t),y+(rng()-.5)*.35,r*Math.sin(t)).normalize()
    return { n,h:.68+.34*rng() }
  })
  const cracks = Array.from({ length:3 },() => ({
    n:new Vector3(rng()-.5,(rng()-.5)*.5,rng()-.5).normalize(), at:(rng()-.5)*.8, deep:.03+.035*rng(), bend:rng()*6,
  }))
  const waves = Array.from({ length:7 },(_,i) => ({
    k:new Vector3(rng()-.5,rng()-.5,rng()-.5).normalize().multiplyScalar(3.2*1.62**i), at:rng()*6.3, tall:.021/1.36**i,
  }))
  function field(d: Vector3) {
    let first = 9, second = 9, sum = 0, face = 0, next = 0
    for (const [i,{ n,h }] of planes.entries()) {
      const c = d.dot(n)
      if (c<.05) continue
      const r = h/c
      sum += Math.exp(-r/soft)
      if (r<first) { second = first; next = face; first = r; face = i } else if (r<second) { second = r; next = i }
    }
    let r = -soft*Math.log(sum)
    let split = 0
    for (const { n,at,deep,bend } of cracks) {
      const s = d.dot(n)*r-at+.05*Math.sin(5*d.y*r+bend)+.03*Math.sin(11*d.x+bend)
      const g = Math.exp(-((s/.026)**2))
      r -= deep*g
      split = Math.max(split,g)
    }
    for (const { k,at,tall } of waves) r += tall*Math.sin(d.dot(k)+at)
    return { r,face,next,gap:second-first,edge:Math.exp(-(second-first)/(1.6*soft)),split }
  }
  const at = (d: Vector3,out: Vector3) => out.copy(d).multiplyScalar(field(d).r).multiply(p.fromArray(size))
  return { field,at,planes }
}

export function rock(name: Rock,detail: number = kinds[name].detail) {
  const { field,at,planes } = body(name), size = new Vector3(...kinds[name].size)
  const sphere = new IcosahedronGeometry(1,detail).attributes.position
  const data: Record<string,number[]> = { position:[],normal:[],flow:[],strokeUv:[],color:[],uv:[] }
  const index: number[] = [], seen = new Map<string,number>()
  const axes = planes.map(({ n }) => {
    const m = n.clone().divide(size).normalize()
    const u = (Math.abs(m.y)>.8 ? new Vector3(1,0,0) : up.clone().cross(m)).projectOnPlane(m).normalize()
    return { m,u,w:m.clone().cross(u) }
  })
  // Pull the corners of the net that lie next to an arris onto it.
  const reach = .62/(detail+1), dirs = [new Vector3(),new Vector3(),new Vector3()]
  function settle(d: Vector3) {
    for (let k=0; k<2; k++) {
      const { face,next } = field(d)
      a.copy(planes[face].n).divideScalar(planes[face].h).sub(b.copy(planes[next].n).divideScalar(planes[next].h))
      const off = d.dot(a)/a.length()
      if (Math.abs(off)<reach) d.addScaledVector(a.normalize(),-off).normalize()
    }
  }
  for (let i=0; i<sphere.count; i+=3) {
    for (const [k,d] of dirs.entries()) settle(d.fromBufferAttribute(sphere,i+k).normalize())
    // Judge the faces after they have landed on the packed lattice.
    const points = dirs.map(d => at(d,new Vector3()).divideScalar(step).round().multiplyScalar(step))
    const turned = a.subVectors(points[1],points[0]).cross(b.subVectors(points[2],points[0]))
    if (turned.lengthSq()<1e-13) continue
    turned.normalize()
    let { face } = field(v.copy(dirs[0]).add(dirs[1]).add(dirs[2]).normalize())
    // A sliver between two splits belongs to neither. Take the chart it faces.
    if (axes[face].m.dot(turned)<.35) for (const [k,{ m }] of axes.entries()) if (m.dot(turned)>axes[face].m.dot(turned)) face = k
    const { m,u,w } = axes[face]
    for (const [k,d] of dirs.entries()) {
      const key = d.toArray().map(x => x.toFixed(4)).join()+face
      if (!seen.has(key)) {
        const { edge,split } = field(d), q = points[k]
        // Split faces stay flat, the frost has only broken their rims.
        const n = m.clone().lerp(turned,.30).lerp(v.copy(q).divide(size).divide(size).normalize(),.10+.16*edge).normalize()
        const shade = Math.max(.25,1-.6*split)
        seen.set(key,data.position.length/3)
        data.position.push(...q.toArray())
        data.normal.push(...n.toArray())
        data.flow.push(...u.toArray(),Math.max(-1,Math.min(1,edge*.8-split)))
        data.strokeUv.push(q.dot(u),q.dot(w))
        data.color.push(shade,shade,shade)
        data.uv.push(0,0)
      }
      index.push(seen.get(key)!)
    }
  }
  const g = new BufferGeometry()
  for (const [key,values] of Object.entries(data))
    g.setAttribute(key,new Float32BufferAttribute(values,key==='flow' ? 4 : key==='strokeUv' || key==='uv' ? 2 : 3))
  return g.setIndex(index)
}

const turn = new Quaternion(), lean = new Quaternion(), slope = new Vector3()
// One stone in the ground at x, y, z: half as wide as given, turned, tipped with
// the slope and sunk as deep as its kind lies.
export function seat(name: Rock,x: number,y: number,z: number,half: number,rng: () => number,normal: readonly number[] = [0,1,0]) {
  const { size,sunk } = kinds[name]
  const upright = name.startsWith('splinter') ? .25 : .7
  slope.fromArray(normal).lerp(up,1-upright).add(v.set((rng()-.5)*.22,0,(rng()-.5)*.22)).normalize()
  turn.setFromAxisAngle(up,rng()*2*Math.PI).premultiply(lean.setFromUnitVectors(up,slope))
  const s = half*(.86+.28*rng())
  return new Matrix4().compose(new Vector3(x,y+s*size[1]*(1-2*sunk)*.86,z),turn,new Vector3(s,s*(.85+.3*rng()),s*(.88+.24*rng())))
}

export type Bed = Partial<Record<Rock,Matrix4[]>>
export function drop(bed: Bed,name: Rock,matrix: Matrix4) { (bed[name] ??= []).push(matrix) }
export const pick = <T>(list: readonly T[],rng: () => number) => list[Math.floor(rng()*list.length)]

// Everything of one place in one call. prefix keeps two beds of a site apart,
// solid is the smallest half width that stops a walker, tint darkens the stone.
export function scatter(ctx: BakeContext,bed: Bed,{ cellSize=96,prefix='',solid=.42,tint=1 } = {}) {
  const walls: number[] = []
  for (const [name,places] of Object.entries(bed) as [Rock,Matrix4[]][]) {
    const coarse = (kinds[name].detail>3 ? [3,2,1] : kinds[name].detail>1 ? [2,1,0] : [0,0,0]).map(detail => rock(name,detail))
    const all = [rock(name),...coarse]
    if (tint!==1) for (const g of all) { const c = g.attributes.color.array; for (let i=0; i<c.length; i++) c[i] *= tint }
    ctx.mesh({ name:prefix+name,geometry:all[0],coarse:all.slice(1),position:[0,0,0],ink:0,tone:1 },{ repeated:true,cellSize })
    ctx.place(prefix+name,places)
    const hull = body(name), ball = new IcosahedronGeometry(1,1).attributes.position
    for (const m of places) {
      if (v.setFromMatrixScale(m).x<solid) continue
      for (let i=0; i<ball.count; i++) walls.push(...hull.at(b.fromBufferAttribute(ball,i).normalize(),new Vector3()).applyMatrix4(m).toArray())
    }
  }
  if (walls.length) ctx.collider(prefix+'rocks',new BufferGeometry().setAttribute('position',new Float32BufferAttribute(walls,3)))
}
