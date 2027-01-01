import { at, half, pi, pose, solid, Stone, type P, type Point } from '../_kit-baharna/stone.ts'
import { bronze, flame, granite, porphyry, shade, sides, trim, vault, wood, type Town } from './blocks.ts'
import { thrown } from './detail.ts'
import { bend, canal, canalAt, east, moles, quay, thal, thon, west } from './plan.ts'

export function tunnel(t:Town,m:Stone,water:Stone) {
  const {body}=t
  const point=(s:number,r:number,y:number):P=>{
    const [x,z]=canalAt(s,r)
    return [x,y,z]
  }
  // A run of barrel vaults follows the centreline into the elbow.
  const arc=pi*bend/2
  const runs=[-82,-63,-52,-39,-26,-13,0,...Array.from({length:16},(_,i)=>arc*(i+1)/16),
    ...Array.from({length:6},(_,i)=>arc+(i+1)*13)]
  function arch(s:number,w:number,k:number) {
    const a=pi*k/20
    return point(s,(14-w)*Math.cos(a),5.77+(4.48-w)*Math.sin(a))
  }
  for(let i=1;i<runs.length;i++) {
    const a=runs[i-1],b=runs[i]
    water.quad(0x10294c,point(a,-7,.153),point(a,7,.153),point(b,7,.153),point(b,-7,.153))
    for(const s of sides) {
      const walk=[point(a,s*7,quay+.042),point(a,s*14,quay+.042),point(b,s*14,quay+.042),point(b,s*7,quay+.042)] as const
      m.quad(porphyry,...walk)
      body.quad(...walk)
      for(const [r,y,h] of [[7,-7,quay],[14,a<-52?-6:0,a<-52?quay:5.77]]) {
        const wall=[point(a,r*s,y),point(b,r*s,y),point(b,r*s,h),point(a,r*s,h)] as const
        m.quad(granite,...wall)
        body.quad(...wall)
      }
      if(i===2 || i<7 && i%2 || i>=7 && (i-7)%4===0 || i>=23) {
        const [x,z]=canalAt(a,12.8*s)
        t.lamps.push(pose(x,quay,z))
      }
    }
    if(a<-52) continue
    const rib=i<7 || (i-7)%4===0 || i>=23
    for(let k=0;k<20;k++) {
      const soffit=[arch(a,0,k),arch(b,0,k),arch(b,0,k+1),arch(a,0,k+1)] as const
      m.quad([0x6e5c79,6],...soffit)
      body.quad(...soffit)
      if(rib) {
        m.quad(shade,arch(a,.42,k),arch(a+.85,.42,k),arch(a+.85,.42,k+1),arch(a,.42,k+1))
        for(const u of [a,a+.85]) m.quad(granite,arch(u,0,k),arch(u,.42,k),arch(u,.42,k+1),arch(u,0,k+1))
      }
    }
  }
  for(const [x,z,yaw] of [[canal,118,0],[west,34,-half]]) {
    const f=at(x,0,z,yaw)
    vault(m,body,f,14,5.77,4.48,12.25,1.1,granite,1.17,20)
    for(const s of sides) {
      const u=15.83*s
      m.box(granite,u,-2,.2,3.66,14.25,3.8,f)
      m.box(trim,u,11.76,.2,4.08,.62,4.28,f)
      m.box(shade,u,2.62,.2,4,1.12,4.1,f)
      solid(body,u,0,.2,3.66,12.25,3.8,f)
      for(let k=0;k<5;k++) m.box([0x8f8085,1],u,3.74+k*1.61,2.16,3.43,1.48,.3,f)
      // Both granite leaves are held back against the cheeks of the cut.
      m.box(granite,s*13.42,.15,-4,1.12,5.84,9.4,f)
      solid(body,s*13.42,0,-4,1.12,6,9.4,f)
      for(const y of [1.85,4.65]) {
        m.box(bronze,s*13.32,y,-4,1.4,.43,9.69,f)
        m.lathe(bronze,s*13.16,-.38,[[y-.3,.84],[y+.7,.84]],8,f)
      }
      t.vines.push(pose(...f(u,12.4,2.23),yaw,1.8))
    }
  }
  // Turn from one towpath onto the other on a shallow bridge inside the elbow.
  const bridge=at(-36,quay,79)
  for(const s of sides) {
    const row=[bridge(10*s,0,-2.5),bridge(10*s,0,2.5),bridge(4*s,1.66,2.5),bridge(4*s,1.66,-2.5)] as const
    m.quad(porphyry,...row)
    body.quad(...row)
    for(const k of sides) m.quad(granite,bridge(10*s,0,k*2.5),bridge(4*s,1.66,k*2.5),bridge(4*s,.85,k*2.5),bridge(10*s,-.81,k*2.5))
  }
  m.box(porphyry,0,.85,0,8,.81,5,bridge)
  solid(body,0,.85,0,8,.81,5,bridge)
  for(const side of sides) {
    const a=side>0?-22:west,b=side>0?east:-50
    for(let x=a+3;x<b;x+=5.37) {
      if(Math.abs(x)<5 || Math.abs(x-113)<6 || Math.abs(x+111)<8) continue
      const from=m.xyz.length
      m.lathe(porphyry,x,146.84,[[quay,.54],[quay+.37,.48],[quay+.47,.33],[quay+1,.32],[quay+1.17,.44]],18)
      thrown(m,x,146.84,from)
      if(t.rng()<.28) t.lamps.push(pose(x,quay+.91,146.84,0,.7))
    }
  }
}

export function beacon(t:Town,m:Stone,[x,z]:Point,y:number,height:number) {
  const H=y+height
  m.lathe(granite,x,z,[[y-.12,7.2],[y+2,6.9],[y+2.3,6],[H-4.12,3.46],[H-1,3.46],[H,5.12]],16)
  m.lathe(trim,x,z,[[H-1,3.6],[H-.25,5.2],[H+.25,5.22]],16)
  m.lathe(bronze,x,z,[[H+.25,2.1],[H+1.35,3.26],[H+1.62,3.31]],16)
  for(let k=0;k<16;k++) {
    const a=k*pi/8
    const f=at(x,H,z,a)
    m.rod(bronze,f(0,.37,2.64),f(0,3.48,3.59),.12)
    m.rod(wood,f(0,-1.12,3.29),f(0,-.04,4.98),.25)
    m.rod(bronze,f(0,3.09,3.49),at(x,H,z,a+pi/8)(0,3.09,3.49),.14)
    if(k%4===0) {
      for(const drop of [6,14,22]) {
        const r=3.45+2.54*(drop-4)/(height-6)
        m.box(shade,0,-drop-2,r,1.06,2.39,.59,f)
        m.box(flame,0,-drop-1.83,r+.31,.69,1.86,.13,f)
      }
    }
  }
  const rim=(a:number,r:number,h:number):P=>[x+Math.sin(a)*r,H+h,z+Math.cos(a)*r]
  for(let k=0;k<15;k++) {
    const a=k*2*pi/15
    const u=rim(a,2.68*t.rng(),1.49)
    const h=3+t.rng()*5,r=.64+t.rng()*.81
    m.lathe([0xff8f24,7],0,0,[[0,r],[h*.4,r*.72],[h,.07]],6,at(...u))
  }
  const n=12
  for(let k=0;k<n;k++) {
    const a=k*2*pi/n,b=(k+1)*2*pi/n
    t.body.quad(rim(a,7.2,-height),rim(b,7.2,-height),rim(b,3.46,-4),rim(a,3.46,-4))
  }
  t.far.lathe(granite,x,z,[[-5,8],[H,4],[H+6,.42]],8)
}

export function harbour(t:Town,m:Stone,water:Stone) {
  for(const [i,path] of moles.entries()) {
    for(let k=1;k<path.length;k++) {
      const [x,z]=path[k-1],[a,b]=path[k]
      const d=Math.hypot(a-x,b-z),yaw=Math.atan2(a-x,b-z)
      const f=at(x,0,z,yaw)
      const top=quay+.038*k
      m.box(porphyry,0,-12,d/2,10,12+top,d+3,f)
      solid(t.body,0,-12,d/2,10,12+top,d+3,f)
      for(const s of sides) {
        m.box(trim,s*4.88,.87,d/2,.74,.37,d+3,f)
        for(let j=5;j<d-5;j+=13) t.lamps.push(pose(...f(s*4.48,top,j)))
      }
    }
    const [x,z]=path.at(-1)!
    m.lathe([0x72536a,1],x,z,[[-18,19.8],[0,13],[1.49,12.7]],18)
    m.lathe(trim,x,z,[[1,12.91],[1.28,12.85]],18)
    t.body.fan(Array.from({length:18},(_,j)=>[x+12.7*Math.sin(pi*j/9),1.49,z+12.7*Math.cos(pi*j/9)]))
    t.far.lathe(porphyry,x,z,[[-9,16],[1.5,13]],8)
    beacon(t,i?t.arch:m,i?thal:thon,1.49,i?28:35)
  }
  water.quad(0x192748,[-192,.153,474],[196,.153,474],[184,.153,148],[-139,.153,148])
}
