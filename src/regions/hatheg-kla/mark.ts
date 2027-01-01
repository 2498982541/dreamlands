import { ShapeUtils, Vector2 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import type { Vec3 } from '../../core/frames.ts'
import { random } from '../../core/random.ts'
import { Paint, tau } from './paint.ts'

type Trace={p:Vector2; w:number}[]
const polar=(a:number,r:number)=>new Vector2(r*Math.sin(a),r*Math.cos(a))

// A single slab, pierced before triangulation. The bevels and the bottom of
// the stroke are solid too, so the cut is there underfoot in every light.
export function mark(ctx:BakeContext) {
  const rng=random('Pnakotic / fifty cubits')
  const g=new Paint(),rim=Array.from({length:47},(_,i)=>polar(i*tau/47,13.1+rng()*1.6))
  const grooves:Vector2[][]=[]
  const at=(p:Vector2,y=.32):Vec3=>[p.x,y,p.y]
  function chisel(trace:Trace) {
    const a:Vector2[]=[],b:Vector2[]=[]
    for(const [i,{p,w}] of trace.entries()) {
      const d=trace[Math.min(i+1,trace.length-1)].p.clone().sub(trace[Math.max(0,i-1)].p).normalize()
      const v=new Vector2(-d.y,d.x).multiplyScalar(w*(.91+.17*rng()))
      a.push(p.clone().add(v))
      b.push(p.clone().sub(v))
    }
    grooves.push([...a,...b.slice().reverse()])
    const f=(i:number,t:number,y:number)=>at(a[i].clone().lerp(b[i],t),y)
    const cuts=[[0,.32],[.09,.245],[.32,.028],[.66,.028],[.91,.27],[1,.32]]
    const colors=[0xeacb96,0x201d3a,0x11132b,0x604861,0xffe3ac]
    for(let i=1;i<trace.length;i++) for(let j=0;j<5;j++) {
      const [l,h]=cuts[j],[r,k]=cuts[j+1]
      g.quad(f(i-1,l,h),f(i,l,h),f(i,r,k),f(i-1,r,k),colors[j],.78+.28*rng())
    }
    for(const i of [0,trace.length-1]) for(let j=1;j<5;j++) {
      const [l,h]=cuts[j],[r,k]=cuts[j+1]
      const q=f(i,0,.32),u=f(i,l,h),v=f(i,r,k)
      g.tri(q,i?v:u,i?u:v,0x433749)
    }
  }
  chisel(Array.from({length:118},(_,i)=>{
    const t=i/117
    return {p:polar(.68+tau*2.44*t,.44+5.95*t),w:.055+.52*Math.sin(Math.PI*t)**.55+.19*t}
  }))
  for(let i=0;i<14;i++){
    const a=tau*i/14,r=i%2?9.45+rng():11.25
    chisel(Array.from({length:13},(_,j)=>{
      const t=j/12
      return {p:polar(a+.10*Math.sin(5*t+.4)-.14*t,7.13+(r-7.13)*t),w:.05+.64*(1-t)**.65}
    }))
  }
  const vertices=[...rim,...grooves.flat()]
  for(const [i,j,k] of ShapeUtils.triangulateShape(rim,grooves))
    g.tri(at(vertices[i]),at(vertices[k]),at(vertices[j]),0x8a8293,.87+.17*rng())
  for(const [i,p] of rim.entries()) {
    const q=rim[(i+1)%rim.length]
    g.quad(at(p),at(p.clone().multiplyScalar(1.3),-.12),at(q.clone().multiplyScalar(1.3),-.12),at(q),0x786f81,.8+.4*rng())
  }
  ctx.collider('riven',g.geometry().translate(0,940,0))
  ctx.mesh(g.surface('fifty-cubits',[0,940,0]))
}
