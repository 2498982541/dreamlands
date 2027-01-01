import { CylinderGeometry, Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { BakeContext } from '../core/site.ts'
import { Brush, radial, tau, v } from './brush.ts'
import { plant, flowers, type Flower } from './flowers.ts'
import { tree, type Tree } from './trees.ts'
import { row, write } from './rows.ts'
import { habit, individuals, kindNames, type Kind } from './kinds.ts'
import { random } from '../core/random.ts'

const stone = { stone:0xaaa0a0, basalt:0x353648, onyx:0x312736, marble:0xffe7c2, sandstone:0xcf8751, granite:0x85788a }
type Rock = `${'boulder'|'slab'|'scree'}-${keyof typeof stone}`
export type Part = Tree | Flower | Rock | Kind
const grown=(kind:Part):kind is Kind=>(kindNames as string[]).includes(kind)

function rock(b: Brush,kind: Rock) {
  const [shape,name]=kind.split('-')
  const ink=stone[name as keyof typeof stone], scree=shape==='scree', flat=shape==='slab'
  const r=b.rng
  for (let i=0;i<(scree ? 34 : 5);i++) {
    b.layer=Math.min(3,scree ? i>>3 : i)
    const p=radial(r()*tau,scree ? r() : i ? .82 : 0)
    const s=scree ? .05+r()*.17 : i ? .16+.17*r() : 1
    const h=s*(flat ? .26 : scree ? .62 : 1.42)
    const n=name==='basalt' ? 6 : flat ? 5 : 8
    const rim=Array.from({length:n},(_,j)=>radial(j*tau/n,s*(.94+.26*r())))
    const corner=(j:number,l:number)=>p.clone().addScaledVector(rim[j],l===2 ? .69 : 1)
      .add(v(l*.12*s,[-.29,.55,1][l]*h-.13*rim[j].x,0))
    const top=p.clone().add(v(s*.24,h))
    for (let j=0;j<n;j++) {
      const k=(j+1)%n
      for (let l=0;l<2;l++) {
        const a=corner(j,l), c=corner(k,l), d=corner(k,l+1), e=corner(j,l+1)
        const t=c.clone().sub(a), gain=.42+.47*l+.23*r()
        b.cut(a,c,d,ink,gain,t)
        b.cut(a,d,e,ink,gain+.05,t)
      }
      b.cut(corner(j,2),corner(k,2),top,ink,1.1)
    }
  }
}

export function prototype(kind: Part) {
  const b=new Brush(kind)
  if ((flowers as readonly string[]).includes(kind)) plant(b,kind as Flower)
  else if (/^(boulder|slab|scree)-/.test(kind)) rock(b,kind as Rock)
  else tree(b,kind as Tree)
  const g=b.geometry()
  if (kind==='oak') g.scale(.62,.62,.62)
  if (kind==='dead') g.scale(.41,.56,.41)
  return g
}

export function garden(ctx: BakeContext) {
  const groups=new Map<Part,Matrix4[]>()
  const up=new Vector3(0,1,0), trees:number[][]=[], rng=random('garden/'+ctx.site.id)
  // The city of oil keeps the trees that were painted for it.
  const painted=ctx.site.id.startsWith('celephais')
  function add(kind: Part,x: number,y: number,z: number,yaw=0,size=1) {
    // The three-hundred-year oaks are the largest of their kind.
    if (kind==='ancient-oak' && !painted) return add('oak',x,y,z,yaw,size*1.2)
    if (!painted && grown(kind)) {
      const line=new Float32Array(row)
      write(line,0,{kind,x,y,z,yaw,size,individual:Math.floor(rng()*individuals),tint:rng(),dark:0})
      trees.push([...line])
      return
    }
    const matrix=new Matrix4().makeRotationAxis(up,yaw).scale(v(size,size,size)).setPosition(x,y,z)
    if (!groups.has(kind)) groups.set(kind,[])
    groups.get(kind)!.push(matrix)
  }
  function bake() {
    if (trees.length) {
      const width=row*32, height=Math.ceil(trees.length/32), rows=new Float32Array(width*height)
      rows.set(trees.flat())
      ctx.texture('grove',width,height,new Uint8Array(rows.buffer))
      const trunks=trees.filter(t=>habit(kindNames[t[5]>>2]).solid).map(([x,y,z,size,,id])=>{
        const r=habit(kindNames[id>>2]).solid*size
        return new CylinderGeometry(r*.86,r,3,8).translate(x,y+1.5,z)
      })
      if (trunks.length) ctx.collider('grove',mergeGeometries(trunks))
    }
    for (const [kind,list] of groups) {
      const name='foliage-'+kind, geometry=prototype(kind)
      ctx.mesh({name,geometry,position:[0,0,0],ink:0,tone:1},{repeated:true})
      ctx.place(name,list)
      const stone=kind.startsWith('boulder-') || kind.startsWith('slab-')
      if (!stone && (kind.startsWith('scree-') || (flowers as readonly string[]).includes(kind))) continue
      const r=kind==='ancient-oak' ? 1.34 : kind==='oak' || stone ? .88 : .26
      const h=stone ? kind.startsWith('slab-') ? .24 : 1.34 : 3
      const solid=new CylinderGeometry(r*.86,r,h,8).translate(0,h*.5,0)
      ctx.collider(name,mergeGeometries(list.map(m=>solid.clone().applyMatrix4(m))))
    }
  }
  return { add, bake }
}
