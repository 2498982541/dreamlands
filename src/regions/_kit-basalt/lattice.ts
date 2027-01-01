import type { Vec3 } from '../../core/frames.ts'
import { Body, Carving, dark, lit, rock, top } from './carving.ts'

// One lattice of basalt columns for a whole town: streets, houses, towers,
// rooms and moles are the same cells cut to different heights. Neighbours
// share their corners, so the rock stays closed however far they are moved.
export const size=.88
const half=size*Math.sqrt(3)/2

export function hash(a:number,b:number,c=0) {
  let h=Math.imul(a,374761393)+Math.imul(b,668265263)+Math.imul(c,1274126177)|0
  h=Math.imul(h^h>>>13,1274126177)
  h=Math.imul(h^h>>>16,597399067)
  return ((h^h>>>15)>>>0)/4294967296
}
export function wave(x:number,z:number,cell:number,seed:number) {
  const u=x/cell, v=z/cell, i=Math.floor(u), j=Math.floor(v)
  const s=(t:number)=>t*t*(3-2*t), a=s(u-i), b=s(v-j)
  const h=(m:number,n:number)=>hash(i+m,j+n,seed)
  return (h(0,0)*(1-a)+h(1,0)*a)*(1-b)+(h(0,1)*(1-a)+h(1,1)*a)*b
}

export interface Cell {
  q:number; r:number
  x:number; z:number
  floor:number // walking level here, also under a house
  open:boolean // a street, a room or a quay
  spans:[number,number][] // solid rock from, to
}

type Settle=(x:number,z:number,seed:(k:number)=>number)=>Omit<Cell,'q'|'r'|'x'|'z'> | undefined
export type Bounds=readonly [minX:number,minZ:number,maxX:number,maxZ:number]

function moved(x:number,z:number):[number,number] {
  return [x+5*(wave(x,z,31,1)-.5)+1.6*(wave(x,z,9,2)-.5),z+5*(wave(x,z,31,3)-.5)+1.6*(wave(x,z,9,4)-.5)]
}
const key=(q:number,r:number)=>(q+4096)*8192+r+4096
const offsets=(r:number):[number,number][]=>{
  const o=r&1
  return [[1,0],[o,1],[o-1,1],[-1,0],[o-1,-1],[o,-1]]
}

export class Lattice {
  cells=new Map<number,Cell>()

  constructor([minX,minZ,maxX,maxZ]:Bounds,settle:Settle) {
    for(let r=Math.floor(minZ/(1.5*size));r<=maxZ/(1.5*size);r++) for(let q=Math.floor(minX/(2*half));q<=maxX/(2*half);q++) {
      const [x,z]=moved(half*(2*q+(r&1)),1.5*size*r)
      const cell=settle(x,z,k=>hash(q,r,k))
      if(cell) this.cells.set(key(q,r),{q,r,x,z,...cell})
    }
  }

  near(x:number,z:number) {
    let u=x, v=z
    for(let i=0;i<4;i++) { const [a,b]=moved(u,v); u+=x-a; v+=z-b }
    const r0=Math.round(v/(1.5*size))
    let best:Cell | undefined, d=Infinity
    for(let r=r0-1;r<=r0+1;r++) {
      const q0=Math.round((u/half-(r&1))/2)
      for(let q=q0-1;q<=q0+1;q++) {
        const c=this.cells.get(key(q,r))
        if(!c) continue
        const e=(c.x-x)**2+(c.z-z)**2
        if(e<d) { d=e; best=c }
      }
    }
    return d<(1.3*size)**2 ? best : undefined
  }

  corner({q,r}:Cell,k:number):[number,number] {
    const a=(k-.5)*Math.PI/3
    const u=half*(2*q+(r&1))+size*Math.cos(a), v=1.5*size*r+size*Math.sin(a)
    const i=Math.round(u/half), j=Math.round(2*v/size)
    const [x,z]=moved(u,v)
    return [x+.4*size*(hash(i,j,11)-.5),z+.4*size*(hash(i,j,12)-.5)]
  }

  neighbour({q,r}:Cell,k:number) {
    const [a,b]=offsets(r)[k]
    return this.cells.get(key(q+a,r+b))
  }

  // Whoever lands on the roofs must be able to leave them. Flood from the exits
  // upwards and raise every hollow that is deeper than a jump.
  drain(exit:(c:Cell)=>boolean,jump=.85) {
    const crown=(c:Cell)=>c.spans.at(-1)![1]
    const heap:Cell[][]=[], seen=new Set<Cell>()
    const push=(c:Cell)=>{ (heap[Math.max(0,Math.round((crown(c)+12)*8))]??=[]).push(c); seen.add(c) }
    for(const c of this.cells.values()) if(exit(c)) push(c)
    let raised=0
    for(let level=0;level<heap.length;level++) for(const c of heap[level] ?? []) for(let k=0;k<6;k++) {
      const n=this.neighbour(c,k)
      if(!n || seen.has(n)) continue
      if(!n.open && crown(n)<crown(c)-jump) { n.spans.at(-1)![1]=crown(c)-jump; raised++ }
      push(n)
    }
    return raised
  }

  // Emits every exposed face. `sheet` picks the mesh for a cell.
  emit(sheet:(c:Cell)=>Carving,body:Body,windows:(c:Cell,k:number,y:number)=>number) {
    let slits=0
    for(const c of this.cells.values()) {
      const out=sheet(c)
      const seed=hash(c.q,c.r,20)
      const ring=Array.from({length:6},(_,k)=>this.corner(c,k))
      const shade=(y:number)=>.42+.58*Math.min(1,Math.max(0,(y-c.floor)/19))
      // Leaning ranks. The first storeys stand upright beside the street.
      const lean=(x:number,z:number,y:number):Vec3=>{
        const h=Math.max(0,y-c.floor-5)
        return [x+h*.13*(wave(x,z,38,5)-.5),y,z+h*.13*(wave(x,z,38,6)-.5)]
      }
      const last=c.spans.at(-1)!
      const slopeX=c.open ? 0 : .2*(hash(c.q,c.r,21)-.5), slopeZ=c.open ? 0 : .2*(hash(c.q,c.r,22)-.5)
      for(const span of c.spans) {
        const [from,to]=span
        const tilt=(k:number)=>span===last ? slopeX*(ring[k][0]-c.x)+slopeZ*(ring[k][1]-c.z) : 0
        const rim=[5,4,3,2,1,0].map(k=>lean(...ring[k],to+tilt(k)))
        out.cap(rim,{kind:top,seed,tone:c.open ? .9 : shade(to),curve:c.open ? [-1,-1] : [1,1]})
        if(!c.open || span!==c.spans[0]) body.fan(rim)
        if(from>c.floor+1) {
          const under=[0,1,2,3,4,5].map(k=>lean(...ring[k],from))
          out.cap(under,{kind:rock,seed,tone:.3})
          body.fan(under)
        }
        for(let k=0;k<6;k++) {
          const next=this.neighbour(c,k), j=(k+1)%6
          let rest:[number,number][]=[[from,to]]
          for(const [a,b] of next?.spans ?? []) rest=rest.flatMap(([y,z]):[number,number][]=>{
            const lo=a+(a>c.floor ? .35 : 0), hi=b-.35
            if(hi<=y || lo>=z) return [[y,z]]
            const parts:[number,number][]=[]
            if(lo>y) parts.push([y,lo])
            if(hi<z) parts.push([hi,z])
            return parts
          })
          const face=(s:number,t:number,y:number)=>{
            const [ax,az]=ring[j], [bx,bz]=ring[k]
            const d=(1-s)*tilt(j)+s*tilt(k)
            return lean(ax+(bx-ax)*s,az+(bz-az)*s,y+(t ? d : 0))
          }
          // A higher neighbour round the corner makes it a cleft.
          const beside=(i:number,y:number)=>{ const n=this.neighbour(c,(k+i)%6); return n && n.spans.some(([a,b])=>a<y && y<b) ? -1 : 1 }
          for(const [y0,y1] of rest) {
            // The rest lies behind the neighbour's own crown.
            if(y1-y0<(c.open && next?.open ? .352 : .2)) continue
            const crown=y1===to ? 1 : 0
            const holes:[number,number,boolean][]=[]
            if(!c.open) for(let y=Math.max(c.floor+4.4,y0+1.1);y+2.4<y1;y+=3.3) {
              const w=windows(c,k,y)
              if(w) holes.push([y,y+1.75,w>1])
            }
            let y=y0
            const strip=(a:number,b:number,s0=0,s1=1)=>out.quad(face(s0,0,a),face(s1,0,a),face(s1,b===y1 ? crown : 0,b),face(s0,b===y1 ? crown : 0,b),
              {kind:rock,seed,tone:[shade(a),shade(a),shade(b),shade(b)],
                curve:[s0 ? 1 : beside(1,(a+b)/2),s1<1 ? 1 : beside(5,(a+b)/2)]})
            for(const [a,b,lamp] of holes) {
              strip(y,a)
              strip(a,b,0,.33)
              strip(a,b,.67,1)
              // Splayed jambs to a slit of glass half a column deep.
              const inner=(s:number,h:number):Vec3=>{
                const p=face(s,0,h)
                return [p[0]+(c.x-p[0])*.42,p[1],p[2]+(c.z-p[2])*.42]
              }
              const A=face(.33,0,a), B=face(.67,0,a), C=face(.67,0,b), D=face(.33,0,b)
              const E=inner(.4,a+.16), F=inner(.6,a+.16), G=inner(.6,b-.1), H=inner(.4,b-.1)
              const jamb={kind:rock,seed,tone:lamp ? .9 : .5}
              out.quad(A,B,F,E,jamb)
              out.quad(B,C,G,F,jamb)
              out.quad(C,D,H,G,jamb)
              out.quad(D,A,E,H,jamb)
              out.quad(E,F,G,H,{kind:lamp ? lit : dark,seed:hash(c.q,c.r,Math.round(a*8))})
              slits++
              y=b
            }
            strip(y,y1)
            if(y1>c.floor+.12 || c.open && y1-y0>.6) body.quad(face(0,0,y0),face(1,0,y0),face(1,crown,y1),face(0,crown,y1))
          }
        }
      }
    }
    return slits
  }
}
