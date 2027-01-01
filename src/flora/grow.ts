import { Vector3 } from 'three'
import { random } from '../core/random.ts'
import { farCards, habit, type Kind } from './kinds.ts'

const v=(x=0,y=0,z=0)=>new Vector3(x,y,z), up=v(0,1,0)
interface Card { p:Vector3; axis:Vector3; side:Vector3; n:Vector3; w:number; h:number; shade:number; tint:number }
interface Rod { path:Vector3[]; radii:number[]; rank:number; sides:number }

// position 3, normal 3, uv 2, centre 3, rank, shade, tint, kind (0 bark, 1 leaf)
export const stride=15
export interface Grown { vertices:Float32Array; index:Uint16Array; ranks:Float32Array; far:Float32Array; height:number; radius:number }

function tuft(kind:Kind,individual:number,wide:number):Grown {
  const h=habit(kind), r=random('tuft/'+kind+'/'+individual), vertices:number[]=[], index:number[]=[]
  for(let i=0;i<h.cards;i++) {
    const a=i*2.39996+individual, q=wide*Math.sqrt((i+.4)/h.cards), yaw=a+1.57+(r()-.5)*1.4, tall=h.height*(.72+.45*r())*(1-.25*q/wide)
    const x=q*Math.cos(a),z=q*Math.sin(a),dx=Math.cos(yaw)*h.size*.5,dz=Math.sin(yaw)*h.size*.5, lean=.35*q/wide*tall, tint=r()
    // A bush stands on several floors.
    const y=kind==='rose' ? .42*r() : 0
    for(const [u,v] of [[-1,0],[1,0],[1,1],[-1,1]])
      vertices.push(x+u*dx+v*lean*Math.cos(a),y+v*tall-.03,z+u*dz+v*lean*Math.sin(a),.35*Math.cos(a),.9,.35*Math.sin(a),(u+1)/2,v*.985+.006,x,0,z,.02,v?.95:.30+.3*y,tint,1)
    index.push(...[0,1,2,0,2,3].map(k=>i*4+k))
  }
  return {vertices:Float32Array.from(vertices),index:Uint16Array.from(index),ranks:new Float32Array(h.cards*2),far:new Float32Array(farCards*12),height:h.height,radius:wide+h.size*.5}
}

export function grow(kind:Kind,individual:number):Grown {
  const h=habit(kind)
  if(h.tuft) return tuft(kind,individual,h.tuft)
  // The same crown aloft as on the ground.
  const r=random('tree/'+kind.replace('-bough','')+'/'+individual)
  const near=(x:number,spread:number)=>x*(1+spread*(2*r()-1))
  const H=near(h.height,.14), rods:Rod[]=[], shoots:{a:Vector3;b:Vector3;level:number}[]=[]
  const lean=h.lean??.03, wind=v(Math.cos(individual),0,Math.sin(individual))
  const wander=[r()*6,r()*6]
  const stem=(t:number)=>v(
    h.crook*H*.10*(Math.sin(t*4.2+wander[0])-Math.sin(wander[0])),H*t*(h.hedge?.5:.93),
    h.crook*H*.10*(Math.sin(t*3.7+wander[1])-Math.sin(wander[1]))).addScaledVector(wind,H*lean*t*t)
  const girth=(t:number)=>near(h.trunk,.10)*(1-.86*t**.8)
  const thick=girth(0)/h.trunk
  const boleR=(t:number)=>h.trunk*thick*(1-.88*t**.85)*(1+.9*Math.exp(-t*H/.32))
  if(!h.hedge) {
    // Aloft, the trunk starts just under the fork, inside the bough that carries it.
    const ts=h.aloft ? [h.fork*.85,h.fork,.3,.42,.58,.78,1] : [-.04,0,.012,.035,.08,.16,.28,.42,.58,.78,1]
    rods.push({path:ts.map(t=>t<0?stem(0).add(v(0,t*H,0)):stem(t)),radii:ts.map(t=>Math.max(.012,boleR(Math.max(0,t)))),rank:0,sides:11})
  }
  const turn=r()*6.283
  for(let i=0;i<h.limbs;i++) {
    const t=(i+.35+.4*r())/h.limbs, at=h.fork+(1-h.fork)*t*.97, foot=stem(at)
    const a=turn+i*2.39996+.5*(r()-.5), tip=h.crown(t), length=h.reach*tip*near(1,.20)
    if(length<.12) continue
    const pitch=(h.low+(h.high-h.low)*t)*near(1,.12)
    const out=v(Math.cos(a),0,Math.sin(a)), dir=out.clone().multiplyScalar(Math.sin(pitch)).addScaledVector(up,Math.cos(pitch))
    const cross=v().crossVectors(up,out), sway=r()*6
    const limb=(s:number)=>foot.clone().addScaledVector(dir,length*s).addScaledVector(up,h.lift*length*(h.lift>0?s*s*.55:s*s*.7))
      .addScaledVector(cross,h.crook*length*.22*Math.sin(s*5+sway)).addScaledVector(up,h.crook*length*.12*Math.sin(s*6.2+sway*1.7))
      .addScaledVector(wind,lean*length*s*s*.8)
    const base=Math.min(boleR(at)*.72,.035+.034*length+(h.trunk*.13)), ss=[0,.14,.32,.55,.78,1]
    rods.push({path:ss.map(limb),radii:ss.map(s=>base*(1-.82*s)+.006),rank:.02+.20*i/h.limbs,sides:length>2?7:5})
    shoots.push({a:limb(.72),b:limb(1.02),level:1})
    for(let k=0;k<h.forks;k++) {
      const s=.30+.62*(k+.3+.4*r())/h.forks, p=limb(s), b=(k%2?1:-1)*near(.85,.3)
      const way=limb(Math.min(1,s+.1)).sub(limb(s-.1)).normalize()
      const d=way.clone().applyAxisAngle(up,b).addScaledVector(up,h.flat?.06:.10+.30*r()-.10*(k%2)).normalize()
      const l=length*(.52-.26*s)*near(1,.25)+.25, sag=h.lift<0?-.25*l:.12*l
      const twig=(q:number)=>p.clone().addScaledVector(d,l*q).addScaledVector(up,sag*q*q).addScaledVector(cross,h.crook*l*.13*Math.sin(q*6+k))
      const w=base*(1-.82*s)*.62
      if(!h.hedge || k===0) rods.push({path:[0,.35,.7,1].map(twig),radii:[w,w*.72,w*.42,.005],rank:.24+.5*(i*h.forks+k)/(h.limbs*h.forks),sides:4})
      shoots.push({a:twig(.35),b:twig(1.04),level:2})
    }
  }
  if(!h.hedge) shoots.push({a:stem(.9),b:stem(1).add(v(0,H*.05,0)),level:1})

  // Leaves stand round the twigs, thickest at their ends.
  const cards:Card[]=[], weights=shoots.map(s=>s.a.distanceTo(s.b)+.5), total=weights.reduce((x,y)=>x+y)
  for(const [j,s] of shoots.entries()) {
    const n=Math.max(1,Math.round(h.cards*weights[j]/total)), way=s.b.clone().sub(s.a).normalize()
    for(let i=0;i<n;i++) {
      const t=((i+r())/n)**.72, a=r()*6.283, z=2*r()-1, q=Math.cbrt(r()), ring=Math.sqrt(1-z*z)
      const off=v(ring*Math.cos(a),z*(h.flat?1-h.flat*.85:1),ring*Math.sin(a)).multiplyScalar(q*h.cloud*(.6+.8*t))
      const p=s.a.clone().lerp(s.b,t).add(off), w=h.size*(.72+.55*r())
      const axis=off.clone().multiplyScalar(.9/Math.max(.05,h.cloud)).add(way).add(v(0,h.flat?.05:.35,0))
      if(h.hang) {
        const drop=r()
        p.y-=h.hang*drop*drop*(.4+.6*t)
        axis.lerp(v(.25*(r()-.5),-1,.25*(r()-.5)),h.hang>1?.93:.5)
        p.y=Math.max(p.y,h.hang>1?H*.14:.6)
      }
      axis.normalize()
      cards.push({p,axis,side:v(),n:v(),w:w*(h.broad??1),h:w,shade:1,tint:r()})
    }
  }
  const low=Math.min(...cards.map(c=>c.p.y)), high=Math.max(...cards.map(c=>c.p.y)), centre=cards.reduce((s,c)=>s.add(c.p),v()).divideScalar(cards.length)
  let radius=0
  for(const c of cards) {
    radius=Math.max(radius,Math.hypot(c.p.x,c.p.z)+c.h*.5)
    const n=c.p.clone().sub(centre)
    // A column is lit like a column, a ball like a ball.
    n.y*=Math.max(.25,Math.min(1.1,2*radius/Math.max(1,high-low)))
    const span=Math.max(.4,(high-low)*.5)
    n.addScaledVector(up,.35*Math.min(span,radius)+(h.flat??0)*radius*.7)
    c.n.copy(n.normalize()).addScaledVector(v(r()-.5,r()-.5,r()-.5),.55).normalize()
    const tilt=v(r()-.5,r()-.5,r()-.5).addScaledVector(c.n,h.flat?1.6:.75)
    c.side.crossVectors(c.axis,tilt).normalize()
  }
  // The heart of the crown and its underside are dark because other leaves stand before the sky.
  const reachOut=Math.max(1.1,radius*.42)
  for(const c of cards) {
    let over=0
    for(const o of cards) {
      const dx=o.p.x-c.p.x,dy=o.p.y-c.p.y,dz=o.p.z-c.p.z,d=dx*dx+dy*dy+dz*dz
      if(d>reachOut*reachOut || d<.01) continue
      const cos=(dx*c.n.x+dy*(c.n.y*.6+.4)+dz*c.n.z)/Math.sqrt(d)
      if(cos>.2) over+=o.w*o.h*cos/(d+.35)
    }
    c.shade=Math.exp(-over*.085)
  }
  const mean=cards.reduce((s,c)=>s+c.shade,0)/cards.length
  for(const c of cards) c.shade=Math.max(.06,Math.min(1,c.shade*.62/mean))
  // Ranks spread every later choice evenly over the crown.
  for(let i=cards.length-1;i>0;i--) { const j=Math.floor(r()*(i+1)); [cards[i],cards[j]]=[cards[j],cards[i]] }

  const vertices:number[]=[], faces:{rank:number;at:number[]}[]=[]
  const point=(p:Vector3,n:Vector3,u:number,w:number,c:Vector3,rank:number,shade:number,tint:number,leaf:number)=>{
    vertices.push(p.x,p.y,p.z,n.x,n.y,n.z,u,w,c.x,c.y,c.z,rank,shade,tint,leaf)
    return vertices.length/stride-1
  }
  for(const {path,radii,rank,sides} of rods) {
    let across=v(1).projectOnPlane(path[1].clone().sub(path[0]).normalize()).normalize(), run=0
    const wrap=Math.max(.38,Math.round(6.283*radii[1]/.38)*.38)
    let last=0
    for(const [j,p] of path.entries()) {
      const t=path[Math.min(j+1,path.length-1)].clone().sub(path[Math.max(j-1,0)]).normalize()
      if(j) run+=p.distanceTo(path[j-1])
      across=across.clone().projectOnPlane(t).normalize()
      const other=v().crossVectors(t,across), first=vertices.length/stride
      for(let i=0;i<=sides;i++) {
        const a=6.283185*i/sides, ridge=rank===0&&j<5?1+.16*Math.exp(-j*.6)*Math.sin(a*3+wander[0])+.05*Math.sin(a*5):1
        const n=across.clone().multiplyScalar(Math.cos(a)).addScaledVector(other,Math.sin(a))
        const shade=.35+.65*Math.max(0,Math.min(1,1-(p.y/H-h.fork)*1.7))
        point(p.clone().addScaledVector(n,radii[j]*ridge),n,run,i/sides*wrap,p,rank,shade,.5,0)
        if(j&&i) { const k=first+i,q=last+i; faces.push({rank,at:[q-1,k,q]},{rank,at:[q-1,k-1,k]}) }
      }
      last=first
    }
  }
  for(const [i,c] of cards.entries()) {
    const rank=.02+.98*i/cards.length, k=[[-.5,0],[.5,0],[.5,1],[-.5,1]].map(([x,y])=>
      point(c.p.clone().addScaledVector(c.side,x*c.w).addScaledVector(c.axis,(y-.38)*c.h),c.n,x+.5,y,c.p,rank,c.shade,c.tint,1))
    faces.push({rank,at:[k[0],k[1],k[2]]},{rank,at:[k[0],k[2],k[3]]})
  }
  faces.sort((a,b)=>a.rank-b.rank)

  // Three texels a card: centre and width, axis and height, normal with shade and tint.
  const far=new Float32Array(farCards*12)
  const put=(i:number,c:Card,rank:number)=>far.set([...c.p.toArray(),c.w,...c.axis.clone().multiplyScalar(c.h).toArray(),rank,...c.n.toArray(),c.shade+Math.floor(c.tint*63)*2],i*12)
  const bole=h.hedge||h.aloft?0:2
  for(let i=0;i<bole;i++) {
    const top=stem(Math.min(.95,h.fork+.35)), foot=stem(0).add(v(0,-.4,0)), axis=top.clone().sub(foot)
    put(i,{p:foot,axis:axis.clone().normalize(),side:v(),n:v(i?1:0,0,i?0:1),w:boleR(.12)*2.3,h:axis.length(),shade:.8,tint:.5},0)
  }
  for(let i=bole;i<farCards;i++) put(i,cards[i-bole],(i-bole)/cards.length)
  return {vertices:Float32Array.from(vertices),index:Uint16Array.from(faces.flatMap(f=>f.at)),ranks:Float32Array.from(faces,f=>f.rank),
    far,height:H,radius}
}
