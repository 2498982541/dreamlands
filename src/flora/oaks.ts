import { Vector3 } from 'three'
import { random } from '../core/random.ts'
import { tau, v, Wood, type Limb } from './limb.ts'

const { sin,cos,min,max,round,PI } = Math
const mix=(a: number,b: number,t: number)=>a+(b-a)*t
// Rings and sides of the four authored levels, as a share of the first.
export const levels=[1,.55,.3,.17]

function scaled(shape: Limb,level: number,least=4): Limb {
  const k=levels[level]
  const sides=max(least,round(shape.sides*k))
  return {...shape,sides,rings:max(2,round(shape.rings*k)),strands:sides>=(shape.strands ?? 0)*2 ? shape.strands : 0,
    depth:sides>=(shape.strands ?? 0)*2 ? shape.depth : 0}
}

const taper=(a: number,b: number,power=1)=>(t: number)=>b+(a-b)*(1-t)**power

function roots(w: Wood,foot: Vector3,girth: number,count: number,reach: number,level: number,rng: ()=>number,gap?: number,keep=0) {
  const start=rng()*tau
  for (let i=0;i<count;i++) {
    let long=reach*(.55+.6*rng()), size=girth*(.24+.18*rng()), bend=(rng()-.5)*1.5, lift=.5+rng()*.8
    let a=start+tau*(i+.55*rng())/count
    // Leave the opening of an arch free to walk through.
    if (gap!==undefined) { const d=Math.atan2(sin(a-gap),cos(a-gap)); if (Math.abs(d)<.8) a+=d<0 ? -.8 : .8 }
    // One that runs towards the road ends short of it.
    if (keep) {
      const toward=Math.max(cos(a-gap!),cos(a+bend-gap!))
      if (toward>0) long=Math.min(long,Math.max(1,(Math.abs(foot.x)-keep-girth*.55)/toward))
    }
    const path=[0,.16,.36,.6,.82,1].map((t,k)=> {
      const b=a+bend*t*t+.23*sin(k*2.1+i), r=girth*.55+long*t
      const y=k===0 ? girth*lift+.55 : k===1 ? girth*lift*.45+.22 : size*(.42-.95*t)+.1*sin(k*2+i)
      return v(foot.x+cos(b)*r,foot.y+y,foot.z+sin(b)*r)
    })
    if (level>1 && i%2) continue
    const root=scaled({radius:taper(size,.045,.8),sides:11,rings:22,strands:4,depth:.22,twist:.35*(rng()-.5)*2,
      tone:t=>.72-.3*t,phase:rng()*9,knots:.07},level,3)
    // Roots come much nearer to a walker than the tree they belong to. Seven rings would bend them like a rule.
    w.limb(path,level===2 ? {...root,sides:4,rings:14} : root)
  }
}

function spread(w: Wood,from: Vector3,heading: number,length: number,girth: number,level: number,rng: ()=>number,rise=.7) {
  const path=[from.clone()], p=from.clone()
  let a=heading, climb=rise
  const n=7
  for (let i=1;i<=n;i++) {
    a+=(rng()-.5)*.95
    climb=mix(climb,(rng()-.42)*.9,.45)
    p.add(v(cos(a),climb,sin(a)).normalize().multiplyScalar(length/n))
    path.push(p.clone())
  }
  const curve=w.limb(path,scaled({radius:taper(girth,girth*.16,.9),sides:14,rings:26,strands:5,depth:.2,
    twist:.45*(rng()-.5)*2,tone:.7,phase:rng()*9,knots:.06},level,3))
  if (level>2) return
  const twigs=level===2 ? 1 : 3
  for (let i=0;i<twigs;i++) {
    const t=.35+.6*(i+rng()*.8)/3, q=curve.getPointAt(min(.97,t)), dir=curve.getTangentAt(min(.97,t))
    let b=Math.atan2(dir.z,dir.x)+(i%2 ? 1 : -1)*(.6+.7*rng())
    const branch=[q.clone()], r=q.clone()
    const long=length*(.2+.24*rng())
    for (let k=1;k<=4;k++) {
      b+=(rng()-.5)*1.1
      r.add(v(cos(b),.5*(rng()-.25),sin(b)).normalize().multiplyScalar(long/4))
      branch.push(r.clone())
    }
    w.limb(branch,scaled({radius:taper(girth*(1-t)*.55+.07,.03,.8),sides:7,rings:11,strands:0,tone:.62,phase:rng()*9,knots:.14},level,3))
  }
}

export interface Arch { seed: string; span: number; height: number; girth: number; cords: number; tall: number }
export const arches: Arch[]=[
  {seed:'gatekeeper',span:4.3,height:6.5,girth:2.05,cords:7,tall:4},
  {seed:'three-in-one',span:3.9,height:6.1,girth:1.5,cords:6,tall:3},
  {seed:'kneeling',span:4.7,height:6.8,girth:1.8,cords:8,tall:5},
  {seed:'crooked-ring',span:4.1,height:7.2,girth:1.65,cords:6,tall:4},
]

// Two boles grown into one another over an opening along z.
export function arch({seed,span,height,girth,cords,tall}: Arch,level: number) {
  const w=new Wood(), rng=random(seed)
  const strands=seed==='three-in-one' ? 3 : 2
  const feet: Vector3[]=[]
  for (let i=0;i<strands;i++) {
    const s=i%2 ? 1 : -1, g=girth*(i ? .74+.2*rng() : 1), z=(i-(strands-1)/2)*1.25*girth*.8+(rng()-.5)*.6
    const x=span+g+.4*rng()
    const top=height+g*.5+i*.42
    feet.push(v(s*x,0,z))
    const path=[
      v(s*(x+.35),-1.3,z),v(s*(x+.15*g),.9,z+.2),v(s*(x+.55),3.1,z+s*.7),v(s*(x-.15),top*.79,z+s*1.1),
      v(s*span*.52,top+.32,z+.3*s),v(-s*span*.12,top-.28,z-s*.9),v(-s*span*.68,top-.42,z-s*.95),
      v(-s*(span+.9),top*.64,z-s*.45),v(-s*(span+1.55+.4*rng()),top*.33,z-s*.1),v(-s*(span+1.2),-.8,z+.25*s),
    ]
    w.limb(path,scaled({sides:30,rings:58,strands:cords,depth:.2,twist:.17*s,phase:rng()*9,knots:.055,tone:.8,
      radius:t=>g*(t<.16 ? mix(1.55,1.04,(t/.16)**.55) : mix(1.04,.52,((t-.16)/.84)**.7))+(t>.9 ? g*(t-.9)*3.6 : 0)},level,5))
  }
  for (const [i,f] of feet.entries()) roots(w,f,girth*(i ? .8 : 1),level>2 ? 0 : 9,8.4,level,rng,f.x>0 ? PI : 0,3.6)
  roots(w,v(feet[0].x>0 ? -span-1.7 : span+1.7,0,-1),girth*.7,level>2 ? 0 : 5,6,level,rng,feet[0].x>0 ? 0 : PI,3.6)
  for (let i=0;i<tall;i++) {
    const s=i%2 ? 1 : -1, x=s*(span*(.3+.8*rng())), z=(rng()-.5)*1.5
    const a=(s>0 ? 0 : PI)+(rng()-.5)*2.2
    spread(w,v(x,height*(.86+.1*rng()),z),a,11+6*rng(),girth*(.42+.16*rng()),level,rng,.95)
  }
  return w
}

// A long snake of a limb, lying over its neighbours.
export function bough(seed: string,level: number) {
  const w=new Wood(), rng=random(seed), path: Vector3[]=[], n=9
  for (let i=0;i<=n;i++) path.push(v((i/n-.5)*27,1.15*sin(i*1.35+rng())+(i===0 || i===n ? 2.2 : 0),2.5*sin(i*.92+1.5*rng())))
  const curve=w.limb(path,scaled({sides:18,rings:54,strands:6,depth:.21,twist:.24,knots:.07,phase:rng()*9,tone:.76,
    radius:t=>(.10+.79*sin(PI*min(1,.08+t*.98))**.7*(1-.35*t))*min(1,.06+t*7)},level,4))
  for (let i=0;i<(level>2 ? 0 : level>1 ? 2 : 6);i++) {
    const p=curve.getPointAt(.12+.76*(i+rng()*.6)/6)
    spread(w,p,rng()*tau,4+5*rng(),.22+.16*rng(),min(3,level+1),rng,.35)
  }
  return w
}

// Bare and broken, among the logs near the slab.
export function dead(seed: string,level: number) {
  const w=new Wood(), rng=random(seed), h=6.5+2*rng()
  w.limb([v(.2,-1,0),v(0,1,.2),v(.5,3.3,-.2),v(.1,5,.5),v(.7,h,.2)],scaled({sides:24,rings:30,strands:7,depth:.27,twist:.3,knots:.1,tone:.85,
    radius:t=>1.25*(t<.18 ? mix(1.6,1,(t/.18)**.6) : mix(1,.38,(t-.18)/.82)),cap:true},level,5))
  roots(w,v(),1.2,level>2 ? 0 : 7,5,level,rng)
  for (let i=0;i<4;i++) spread(w,v(.2,3+i*.95,0),i*2.1+rng(),3.5+3*rng(),.36-.05*i,min(3,level+(level ? 1 : 0)),rng,.8)
  return w
}

export function log(seed: string,level: number) {
  const w=new Wood(), rng=random(seed)
  w.limb([v(-5,.35,0),v(-2.4,.5,.3),v(.4,.38,-.1),v(3,.45,.35),v(5.4,.2,.1)],scaled({sides:20,rings:24,strands:6,depth:.24,twist:.2,
    knots:.12,tone:.72,phase:rng()*9,radius:t=>.8-.32*t,cap:true},level,5))
  for (let i=0;i<3;i++) spread(w,v(-3+3*i,.6,0),1.3+i*2.4,2.2+rng(),.2,min(3,level+1),rng,1)
  return w
}

// A nest of surface roots along the way.
export function rootwork(seed: string,level: number) {
  const w=new Wood(), rng=random(seed)
  for (let i=0;i<7;i++) {
    const z=(i-3)*.72+rng()*.5, bend=rng()*2, long=5+4*rng(), path: Vector3[]=[], r=.13+.2*rng()**1.5
    for (let k=0;k<=7;k++) path.push(v((k/7-.5)*long*1.6,r*.4+(k%7 ? .16*sin(k*2.2+i) : -.35),z+.8*sin(k*.9+bend)))
    w.limb(path,scaled({radius:t=>r*(.35+.9*sin(PI*min(1,t+.12))),sides:11,rings:52,strands:4,depth:.2,twist:.6,tone:.7,phase:rng()*9,knots:.08},level,3))
  }
  return w
}

export const hollow={radius:4.6,door:1.55,arch:3.5,wall:.75}
// The stump where the Zoogs sit in council: a door grown pointed, a broken rim, a hearth within.
export function dwelling(level: number) {
  const w=new Wood(), k=levels[level], {radius:R,door,arch:top,wall}=hollow
  const cols=max(14,round(110*k)), rows=max(5,round(34*k))
  const height=(a: number)=>7.6+1.3*sin(a*3+.6)+.7*sin(a*7+2)+.36*sin(a*17)
  const at=(inside: boolean)=>(u: number,t: number)=> {
    const y0=t*7.6-.9, open=y0<top ? door*max(0,1-max(0,y0/top)**2.2)**.55 : 0
    const gap=open/R, a=PI/2+gap+u*(tau-2*gap)
    const h=t*(height(a)+.9)-.9
    const flare=1+.75*max(0,1-(h+.9)/4.2)**2.2
    const cord=Math.abs(sin(a*7+h*.2))**.6
    const r=inside ? R-wall-.35*sin(a*5)*.3-(t>.8 ? (t-.8)*-1.2 : 0) : R*flare*(.9+.17*cord)+.18*sin(a*3+h)
    return v(cos(a)*r,h,sin(a)*r)
  }
  const paint=(inside: boolean)=>(u: number,t: number)=> {
    const a=PI/2+u*tau, cord=Math.abs(sin(a*7+t*1.7))**.6
    return {tone:inside ? .5 : .42+.5*cord,curve:inside ? 0 : cord-.55,flow:v(0,1,0),glow:0,ink:0}
  }
  w.sheet(cols,rows,at(false),paint(false),[tau*R,8.5],true,true)
  w.sheet(max(10,cols>>1),max(4,rows>>1),at(true),paint(true),[tau*R,8.5],false,true)
  const rim=at(false), core=at(true)
  w.sheet(cols,1,(u,t)=>rim(u,1).lerp(core(u,1),t),()=>({tone:.95,curve:.5}),[tau*R,wall],true)
  for (const side of [0,1]) w.sheet(1,rows,(u,t)=>rim(side,t).lerp(core(side,t),u),()=>({tone:.9,curve:.6,flow:v(0,1,0)}),[wall,8.5],side===0)
  const rng=random('council')
  roots(w,v(),4.6,level>2 ? 0 : 15,9.5,level,rng,PI/2)
  for (let i=0;i<5;i++) spread(w,v(cos(i*1.3+2.6)*4,6.4,sin(i*1.3+2.6)*4),i*1.3+2.6,8+5*rng(),.75,level,rng,.7)
  return w
}

// Silver, unlike the others. Its leaves hang like coins and carry their own pale light.
export function moonTree(level: number) {
  const w=new Wood(), rng=random('seed dropped from the moon'), k=levels[level]
  for (let i=0;i<4;i++) {
    const a=i*tau/4
    w.limb([v(cos(a)*.9,-.5,sin(a)*.9),v(cos(a+.7)*.42,.8,sin(a+.7)*.42),v(cos(a+2)*.3-.35,2.3,sin(a+2)*.3),v(cos(a+3.1)*.27+.3,3.8,sin(a+3.1)*.27),
      v(cos(a+3.7)*.45,5,sin(a+3.7)*.45)],scaled({radius:t=>.42-.2*t,sides:10,rings:26,ink:2,tone:.95,knots:.05},level,4))
  }
  const root=rng
  for (let i=0;i<11;i++) {
    const a=i*tau/11+root()*.4, long=2+2.4*root()
    w.limb([v(cos(a)*.5,.55,sin(a)*.5),v(cos(a)*1.2,.16,sin(a)*1.2),v(cos(a+.2)*long*.7,.05,sin(a+.2)*long*.7),v(cos(a+.1)*long,-.22,sin(a+.1)*long)],
      scaled({radius:taper(.2,.03),sides:7,rings:10,ink:2,tone:.8},level,3))
  }
  const leaves: Vector3[]=[]
  const fork=(p: Vector3,a: number,rise: number,long: number,girth: number,depth: number)=> {
    const path=[p.clone()], q=p.clone()
    for (let i=0;i<3;i++) {
      a+=(rng()-.5)*.7
      rise*=.72
      q.add(v(cos(a),rise,sin(a)).normalize().multiplyScalar(long/3))
      path.push(q.clone())
    }
    if (depth>0 || level<2) w.limb(path,scaled({radius:taper(girth,girth*.55),sides:7,rings:8,ink:2,tone:.95},level,3))
    if (!depth) { leaves.push(...path.slice(1)); return }
    for (let i=0;i<(depth>1 ? 3 : 2);i++) fork(q,a+(i-(depth>1 ? 1 : .5))*(.75+.3*rng()),.8-.25*i*rng(),long*.74,girth*.55,depth-1)
  }
  for (let i=0;i<5;i++) fork(v(cos(i*tau/5)*.35,4.7,sin(i*tau/5)*.35),i*tau/5+.3*rng(),1.1,3,.2,3)
  const step=[1,2,3,6][level], n=k>.5 ? 9 : 6
  for (let i=0;i<leaves.length;i+=step) for (let j=0;j<2;j++) {
    const p=leaves[i], size=(.2+.17*rng())*Math.sqrt(step), a=rng()*tau, tilt=(rng()-.5)*.9
    const c=p.clone().add(v((rng()-.5)*.7,-.28-.5*rng(),(rng()-.5)*.7))
    const x=v(cos(a),0,sin(a)), y=v(-sin(a)*sin(tilt),cos(tilt),cos(a)*sin(tilt)), m=v().crossVectors(x,y)
    for (const side of [1,-1]) {
      const base=w.vertex(c,m.clone().multiplyScalar(side),x,0,0,0,2,1,.8)
      for (let h=0;h<=n;h++) {
        const q=tau*h/n*side, f=c.clone().addScaledVector(x,size*cos(q)).addScaledVector(y,size*sin(q))
        w.vertex(f,m.clone().multiplyScalar(side),x,.3,size*cos(q),size*sin(q)*side,2,1,.5)
        if (h) w.index.push(base,base+h,base+h+1)
      }
    }
  }
  return w
}
