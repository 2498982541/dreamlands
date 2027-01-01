import { random } from '../../core/random.ts'
import { tau, v, Wood } from '../../flora/limb.ts'

const { sin,cos,min,max,round,PI }=Math
const cards=[250,130,56,15], sizes=[1.9,2.5,3.7,7]

// Dark pads that close the roof, and sprays of oak leaves round them. Uv is the place
// in the picture of the spray, ink 3 marks it.
export function crown(level: number,open=false) {
  const w=new Wood(), rng=random('leaves'), k=[1,.55,.3,.22][level], pads: { x: number; y: number; z: number; r: number; lift: number }[]=[]
  for (let i=0;i<(level>2 ? 1 : 6);i++) {
    const a=i*2.4, d=i ? 3.1+2.4*rng() : 0, r=level>2 ? 7.2 : i ? 3.2+1.4*rng() : 4.7, y=i ? -1.3*rng()-.3 : .7, lift=r*(.44+.1*rng()), s=rng()*9
    const cx=cos(a)*d, cz=sin(a)*d
    pads.push({x:cx,y,z:cz,r,lift})
    const bump=(q: number,t: number)=>1+.13*sin(q*3+s)+.09*sin(q*7+s*2+t*5)+.07*sin(q*13+t*11)
    w.sheet(max(6,round(26*k)),max(3,round(9*k)),(u,t)=> {
      const q=u*tau, b=bump(q,t), h=t*PI, rr=r*sin(h)**.72*b
      return v(cx+cos(q)*rr,y+cos(h)*lift*(h<PI/2 ? .86 : .3),cz+sin(q)*rr)
    },(_u,_t,_p,n)=>({tone:.3+.5*max(0,n.y),ink:1}),[r*4,r*2])
  }
  // Where the day comes in there is no pad, only leaves and what falls between them.
  if (open) { w.index.length=0; for (const list of [w.xyz,w.normal,w.flow,w.chart,w.tone,w.uv]) list.length=0 }
  for (let i=0;i<cards[level]*(open ? 1.5 : 1);i++) {
    const p=pads[i%pads.length], q=rng()*tau, h=(.10+.62*rng()**.8)*PI, out=v(cos(q)*sin(h),cos(h)*.8+.12,sin(q)*sin(h)).normalize()
    const at=v(p.x+cos(q)*p.r*sin(h)**.72*(open ? .55+.5*rng() : 1.04),p.y+cos(h)*p.lift*(h<PI/2 ? 1 : .45),p.z+sin(q)*p.r*sin(h)**.72*1.04)
    // Sprays stand up from the crown like tiles, none lies flat on the pad.
    const face=out.clone().add(v(rng()-.5,rng()-.3,rng()-.5).multiplyScalar(1.5)).normalize(), size=sizes[level]*(.7+.6*rng())
    const up=out.clone().add(v(0,.5,0)).add(v(rng()-.5,rng()-.5,rng()-.5)).projectOnPlane(face).normalize(), side=v().crossVectors(up,face)
    const tone=min(1,.22+.60*max(0,cos(h))+.28*rng())
    const base=w.xyz.length/3
    for (const [x,y] of [[0,0],[1,0],[1,1],[0,1]]) w.vertex(at.clone().addScaledVector(side,(x-.5)*size).addScaledVector(up,(y-.3)*size),
      out,up,0,x,y,3,tone*(.75+.25*y),x,y)
    w.index.push(base,base+1,base+2,base,base+2,base+3)
  }
  return w
}
