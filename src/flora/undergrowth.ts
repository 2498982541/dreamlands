import { random } from '../core/random.ts'
import { tau, v, Wood } from './limb.ts'
import { levels } from './oaks.ts'

const { sin,cos,max,round,PI }=Math

export function fern(level: number) {
  const w=new Wood(), rng=random('fern'), n=[9,7,5,3][level], k=[13,8,5,3][level]
  for (let i=0;i<n;i++) {
    const a=i*2.4+rng()*.5, long=.5+.35*rng(), rise=.34+.22*rng(), wide=.085+.03*rng()
    const spine=(t: number)=>v(cos(a)*long*t,rise*sin(t*2.3)*1.1,sin(a)*long*t)
    const across=v(-sin(a),.18,cos(a)).normalize()
    // Each pinna is one leaning blade, so the edge is cut like a frond.
    for (let j=0;j<k;j++) for (const s of [-1,1]) {
      const t=(j+.6)/k, p=spine(t), q=spine(Math.min(1,t+.6/k)), size=wide*sin(PI*(.12+.86*(1-t)))*1.9
      const tip=p.clone().addScaledVector(across,s*size).add(v(cos(a)*size*.5,-.02,sin(a)*size*.5))
      const nrm=v().crossVectors(q.clone().sub(p),tip.clone().sub(p)).normalize()
      if (nrm.y<0) nrm.negate()
      const flow=tip.clone().sub(p).normalize()
      const b=[p,q,tip].map((x,m)=>w.vertex(x,nrm,flow,.2,m===2 ? size : 0,m===1 ? long/k*.6 : 0,1,.5+.3*t))
      w.index.push(b[0],b[1],b[2])
    }
  }
  return w
}

export function moss(level: number) {
  const w=new Wood(), rng=random('moss'), k=levels[level]
  for (let i=0;i<(level>1 ? 3 : 6);i++) {
    const a=i*2.4, d=i ? .25+.35*rng() : 0, r=.2+.24*rng(), h=r*(.3+.2*rng()), s=rng()*9
    w.sheet(max(5,round(20*k)),max(2,round(5*k)),(u,t)=> {
      const q=u*tau, b=1+.1*sin(q*5+s)+.06*sin(q*11+t*9)
      return v(cos(a)*d+cos(q)*r*sin(t*1.7)*b,-.05+h*cos(t*1.7)*b+.05,sin(a)*d+sin(q)*r*sin(t*1.7)*b)
    },(u,t,_p,n)=>({tone:.75+.25*max(0,n.y),curve:.3+.5*sin(u*50+s)*sin(t*20),ink:1}),[tau*r,r])
  }
  // Oak leaves and acorn cups lie between the cushions.
  for (let i=0;i<(level ? 4 : 12);i++) {
    const p=v((rng()-.5)*1.3,.03+.02*rng(),(rng()-.5)*1.3), a=rng()*tau, l=.07+.05*rng(), tilt=v((rng()-.5)*.6,1,(rng()-.5)*.6).normalize()
    const x=v(cos(a),0,sin(a)).projectOnPlane(tilt).normalize(), z=v().crossVectors(tilt,x)
    const mid=w.vertex(p,tilt,x,.2,0,0,0,.75), rim: number[]=[]
    for (let j=0;j<=8;j++) {
      const q=-j/8*tau, r=l*(j%2 ? .55 : .95), c=p.clone().addScaledVector(x,cos(q)*r*1.5).addScaledVector(z,sin(q)*r*.7)
      rim.push(w.vertex(c,tilt,x,.3,cos(q)*r*1.5,-sin(q)*r*.7,0,.8))
    }
    for (let j=0;j<8;j++) w.index.push(mid,rim[j],rim[j+1])
  }
  return w
}

// A door no higher than a cat, in a bank of roots. Deep inside there is a hearth.
export function burrow(level: number) {
  const w=new Wood(), rng=random('burrow'), k=levels[level]
  const cols=max(9,round(40*k)), rows=max(3,round(12*k))
  const mound=(u: number,t: number)=> {
    const q=PI/2+u*tau, r=1.9*sin(t*PI/2)**.8*(1+.07*sin(q*5)+.04*sin(q*11)), h=1.15*cos(t*PI/2)**.9
    const front=max(0,sin(q))**6*t
    return v(cos(q)*r,h-.12-.1*front,sin(q)*r*(1-.42*front))
  }
  w.sheet(cols,rows,mound,(u,t,_p,n)=>({tone:.35+.4*max(0,n.y),curve:.4*sin(u*60)*sin(t*15),ink:1}),[tau*1.5,2])
  w.sheet(max(7,round(18*k)),2,(u,t)=> {
    const q=u*tau, r=.4+.13*sin(t*PI)
    return v(cos(q)*r*(1+.15*sin(q*3)),.33+sin(q)*r*1.05,1.12+.24*t-.1*sin(q))
  },(u)=>({tone:.8,curve:.5*sin(u*40),flow:v(0,0,1)}),[2.6,.4],false)
  w.sheet(max(7,round(18*k)),2,(u,t)=> { const q=u*tau, r=.44*(1-t); return v(cos(q)*r,.33+sin(q)*r,1.17-.02*t) },
    (_u,t)=>({tone:.9,ink:2,glow:-(.12+.55*t),flow:v(1,0,0)}),[2.6,.4],false)
  if (level<2) for (let i=0;i<5;i++) {
    const a=rng()*tau
    w.limb([v(cos(a)*.3,1,sin(a)*.3-.2),v(cos(a+.3)*1.2,.75,sin(a+.3)*1.2-.2),v(cos(a+.4)*2,.2,sin(a+.4)*2-.2),v(cos(a+.2)*2.8,-.2,sin(a+.2)*2.8-.2)]
      .map(p=>p.z>.7 && Math.abs(p.x)<.7 ? p.clone().setX(p.x<0 ? -.8 : .8) : p),{radius:t=>.15-.11*t,sides:max(4,round(8*k)),rings:max(4,round(14*k)),tone:.7,knots:.1})
  }
  return w
}
