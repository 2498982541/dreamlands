import { Vector3 } from 'three'
import { random } from '../core/random.ts'
import { tau, v, Wood } from './limb.ts'
import { levels } from './oaks.ts'

const { sin,cos,max,round,PI } = Math
export const species=['bonnet','puffball','trumpet','coral','bracket'] as const
export type Fungus=typeof species[number]

// uv.x is the light the flesh gives off itself.
function cap(w: Wood,at: Vector3,r: number,h: number,lean: number,k: number,round0=.62) {
  const cols=max(5,round(26*k)), rows=max(2,round(7*k))
  const place=(p: Vector3)=>p.applyAxisAngle(v(0,0,1),lean).add(at)
  w.sheet(cols,rows,(u,t)=> {
    const q=u*tau, a=t*PI*.5, rr=r*sin(a)**.9*(1+.035*sin(q*5)*t)
    return place(v(cos(q)*rr,h*cos(a)**round0,sin(q)*rr))
  },(u,t)=>({tone:.72+.2*sin(u*tau*3),ink:1,curve:.1+.3*t,glow:.12+.3*t**3}),[tau*r,r*1.4])
  // Gills, bright right up to the stem.
  w.sheet(cols*(k>.5 ? 2 : 1),1,(u,t)=> {
    const q=u*tau, rr=r*(1-.88*t)
    return place(v(cos(q)*rr,h*.02+t*h*.28,sin(q)*rr))
  },(u,t,p)=>({tone:.8,ink:2,curve:sin(u*tau*26)*.5,glow:.95-.2*t,flow:p.clone().sub(at).setY(0)}),[tau*r,r],true)
}

function bonnet(w: Wood,rng: ()=>number,k: number) {
  const n=k>.4 ? 7 : k>.2 ? 5 : 3
  for (let i=0;i<n;i++) {
    const a=i*2.4+rng(), d=i ? .16+.42*rng() : 0, h=i ? .16+.36*rng() : .72, r=h*(.34+.12*rng()), lean=(rng()-.5)*.35
    const foot=v(cos(a)*d,-.06,sin(a)*d), top=v(foot.x-lean*h*.6,h,foot.z+(rng()-.5)*.1)
    w.limb([foot,foot.clone().lerp(top,.5).add(v(.03,0,.02)),top.clone().add(v(0,h*.05,0))],{radius:t=>h*(.075-.03*t),sides:max(3,round(8*k)),rings:max(2,round(6*k)),ink:2,tone:.8})
    // Stems take light from the gills above them.
    for (let q=w.uv.length-2;q>=0 && w.uv[q]===0 && w.tone[q]===2;q-=2) w.uv[q]=.35
    cap(w,top,r,r*.82,lean,k)
  }
}

function ball(w: Wood,c: Vector3,r: number,k: number,s: number) {
  w.sheet(max(6,round(24*k)),max(3,round(14*k)),(u,t)=> {
    const q=u*tau, a=t*PI*.92, b=r*(1+.035*sin(q*9+a*3+s)*sin(a*11))
    return v(c.x+cos(q)*sin(a)*b,c.y+cos(a)*b*.94,c.z+sin(q)*sin(a)*b)
  },(u,t)=>({tone:.85,ink:1,curve:.5*sin(u*tau*9+t*9+s)*sin(t*31),glow:.2+.55*t}),[tau*r,PI*r])
}

function trumpet(w: Wood,rng: ()=>number,k: number) {
  for (let i=0;i<(k>.4 ? 5 : 3);i++) {
    const a=i*2.3+rng(), d=i ? .3+.22*rng() : 0, h=i ? .22+.24*rng() : .72, r=h*(.52+.1*rng()), s=rng()*9, x=cos(a)*d, z=sin(a)*d
    const flare=(u: number,t: number)=> {
      const q=u*tau, rr=h*.09+(r-h*.09)*t**2.3
      return v(x+cos(q)*rr*(1+.13*sin(q*5+s)*t*t),-.05+h*t**.8+.12*h*sin(q*5+s)*t**5-.16*h*t**9,z+sin(q)*rr*(1+.13*sin(q*4+s)*t*t))
    }
    const cols=max(6,round(30*k)), rows=max(3,round(10*k))
    w.sheet(cols,rows,flare,(u,t)=>({tone:.84,ink:2,curve:.6*sin(u*tau*15),glow:.42+.5*t,flow:v(0,1,0)}),[tau*r,h],true)
    w.sheet(cols,rows,(u,t)=>flare(u,t).add(v(0,.015,0)),(_u,t)=>({tone:.6+.3*t,ink:1,curve:.2*t,glow:.1+.3*t,flow:v(0,1,0)}),[tau*r,h])
  }
}

function coral(w: Wood,rng: ()=>number,k: number) {
  const grow=(p: Vector3,a: number,tilt: number,long: number,r: number,depth: number)=> {
    const q=p.clone().add(v(cos(a)*sin(tilt),cos(tilt),sin(a)*sin(tilt)).multiplyScalar(long))
    const from=w.uv.length
    w.limb([p,p.clone().lerp(q,.5).add(v((rng()-.5)*.03,0,(rng()-.5)*.03)),q],{radius:t=>r*(1-.3*t),sides:max(3,round(7*k)),rings:2,ink:depth ? 1 : 2,tone:.85,cap:k>.4})
    for (let i=from;i<w.uv.length;i+=2) w.uv[i]=.85-.2*depth
    if (depth) for (let i=0;i<(k>.4 ? 3 : 2);i++) grow(q,a+(i-1)*1.5+rng(),tilt*.6+.24+.25*rng(),long*.76,r*.72,depth-1)
  }
  for (let i=0;i<(k>.4 ? 6 : 4);i++) grow(v(cos(i*1.05)*.13,-.04,sin(i*1.05)*.13),i*1.05,.2+.3*rng(),.19,.042,k>.25 ? 2 : 1)
}

// Grows out of bark along -x, facing +x.
function bracket(w: Wood,rng: ()=>number,k: number) {
  for (let i=0;i<5;i++) {
    const y=i*.27-.42+.12*rng(), r=.3+.34*rng(), z=(rng()-.5)*.8, h=r*.26, s=rng()*6
    const rim=(q: number)=>r*(1+.06*sin(q*6+s)+.03*sin(q*13))
    const cols=max(5,round(24*k)), rows=max(2,round(6*k))
    const at=(u: number)=>-PI*.56+u*PI*1.12
    w.sheet(cols,rows,(u,t)=> { const q=at(u), a=rim(q)*t; return v(cos(q)*a-.12,y+h*(1-t*t),z+sin(q)*a) },
      (_u,t)=>({tone:.65+.25*sin(t*17),ink:1,curve:.45*sin(t*21),glow:.07+.4*t**6,flow:v(0,0,1)}),[r*2,r],false)
    w.sheet(cols*(k>.5 ? 2 : 1),rows,(u,t)=> { const q=at(u), a=rim(q)*t; return v(cos(q)*a-.12,y-.62*r*(1-t)**1.3-.02,z+sin(q)*a) },
      (u,t,p)=>({tone:.85,ink:2,curve:.5*sin(u*70),glow:.4+.4*t,flow:v(p.x+.12,0,p.z-z)}),[r*2,r],true)
  }
}

export function fungus(kind: Fungus,level: number) {
  const w=new Wood(), rng=random('fungus/'+kind), k=levels[level]
  if (kind==='bonnet') bonnet(w,rng,k)
  else if (kind==='trumpet') trumpet(w,rng,k)
  else if (kind==='coral') coral(w,rng,k)
  else if (kind==='bracket') bracket(w,rng,k)
  else for (let i=0;i<(k>.25 ? 5 : 3);i++) {
    const r=i ? .09+.13*rng() : .34, a=i*2.2
    ball(w,v(i ? cos(a)*(.34+r*.6) : 0,r*.78,i ? sin(a)*(.34+r*.6) : 0),r,k,i)
  }
  return w
}
