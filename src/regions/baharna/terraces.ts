import { mix } from '../../terrain/field.ts'
import { at, half, pi, pose, solid, Stone, type P } from '../_kit-baharna/stone.ts'
import { east, face, lanes, level, quay, west } from './plan.ts'
import { brick, bronze, flame, granite, paving, porphyry, shade, sides, tile, trim, vault, wood, type Town } from './blocks.ts'

function plate(t:Town,l:number,r:number,z:number,b:number,y:number) {
  const top=y===quay?y+.042:y
  const row=(v:number):P[]=>[[l,top,v],[r,top,v]]
  const [a,c]=row(z),[d,e]=row(b)
  t.ground.quad(y===quay?porphyry:paving,a,c,e,d)
  t.body.quad([l,y,z],[r,y,z],[r,y,b],[l,y,b])
}

function flight(t:Town,i:number,j:number) {
  const [x,b,w]=lanes(i)[j],z=face(i), y=level(i)
  const a=x-w, u=x+w, v=b-w, e=i===2 && j===0?-6:b+w
  const p=(r:number,h:number,s:number):P=>[mix(mix(a,v,r/28),mix(u,e,r/28),s),y+h,z-r]
  const slope=(r:number,h:number,k:number,l:number)=>{
    const row=[p(r,h,0),p(r,h,1),p(k,l,1),p(k,l,0)] as const
    t.ground.quad(paving,...row)
    t.body.quad(...row)
  }
  if(j===0 && i<3) {
    slope(0,0,28,11)
    return
  }
  // A broad ramp interrupts each pair of flights. The capsule rides the pitch line.
  const stairs=(run:number,rise:number)=>{
    for(let k=0;k<20;k++) {
      const r=run+k*.45, h=rise+.18*k
      for(let a=0;a<4;a++) {
        const u=a/4,v=u+.25
        const col=[0xb6928f,0xc5a29a,0xba979c,0xd3afa0][Math.floor(t.rng()*4)]
        t.ground.quad([col,8],p(r+.045,h+.18,u),p(r+.045,h+.18,v),p(r+.45,h+.18,v),p(r+.45,h+.18,u))
      }
      t.ground.quad([0x634162,8],p(r,h,0),p(r,h,1),p(r,h+.143,1),p(r,h+.143,0))
      t.ground.quad([0xf8c18a,8],p(r,h+.143,0),p(r,h+.143,1),p(r+.045,h+.18,1),p(r+.045,h+.18,0))
    }
    t.body.quad(p(run,rise+.06,0),p(run,rise+.06,1),p(run+9,rise+3.66,1),p(run+9,rise+3.66,0))
  }
  stairs(0,0)
  slope(9,3.6,19,7.4)
  stairs(19,7.4)
  for(const s of sides) for(const k of [0,9,19]) {
    const first=k===0?0:k===9?3.6:7.4, last=k===0?3.6:k===9?7.4:11, end=k===9?19:k+9
    const a=x+s*w, low=y+first, high=y+last
    const q=(off:number,r:number,h:number):P=>[a-s*off,h,z-r]
    t.ground.quad(trim,q(.46,k,low+.45),q(0,k,low+.45),q(0,end,high+.45),q(.46,end,high+.45))
    t.ground.quad(shade,q(.46,k,low-.13),q(.46,k,low+.45),q(.46,end,high+.45),q(.46,end,high-.13))
    if(k!==9) t.lamps.push(pose(a-s*.5,low+.28,z-k))
  }
}

// Between the stair mouths the quay continues under the first terrace.
function stores(t:Town,left:number,right:number,z:number,y:number,n:number) {
  const m=t.ground, b=t.body
  const w=(right-left)/n, r=w*.395, depth=9.8
  plate(t,left,right,z,z-depth,y)
  m.box(shade,(left+right)/2,y+8.9,z-depth/2,right-left,.37,depth)
  for(const x of [left,right]) solid(b,x,y,z-depth/2,.45,9.3,depth)
  solid(b,(left+right)/2,y,z-depth-.2,right-left,9.3,.4)
  for(let i=0;i<=n;i++) {
    const x=left+i*w,d=i===0?1:i===n?-1:0
    const u=x+d*(w/2-r)*.5,a=(w/2-r)*(d?1:2)
    m.box(granite,u,y,z-.61,a,10.89,1.22)
    m.box(trim,u,y+4.8,z-.65,a+.48,.49,2.03)
    m.box(shade,u,y,z-.65,a+.31,.84,1.77)
    solid(b,u,y,z-.61,a,10.89,1.22)
    if(i===n) break
    const k=x+w/2
    vault(m,b,at(k,y,z-1.22),r,5.22,2.64,10.92,1.22,granite,.63)
    shop(t,x,x+w,y,z-depth)
    if(i%2===0) t.lamps.push(pose(k+w*.32,y,z-6.7))
    for(let j=0;j<3;j++) t.jars.push(pose(x+1.18+j*.95,y,z-8.83,0,.52+t.rng()*.37))
  }
}

function shop(t:Town,left:number,right:number,y:number,z:number) {
  const q=(x:number,h:number):P=>[x,h+y,z]
  const n=Math.floor((right-left)/7)
  t.ground.face([0x8f7496,10,.63+t.rng()*.36],[q(left,0),q(right,0),q(right,10.98),q(left,10.98)],
    [[0,0],[n,0],[n,1],[0,1]])
  for(let i=0;i<n;i++) {
    const w=(right-left)/n,x=left+w*(i+.5)
    t.niche.push(pose(x,y,z+.02,0,w,1,1))
    t.lights.push([x,y+5.8,z])
  }
}

function block(t:Town,i:number,l:number,r:number,u:number,v:number) {
  const m=t.ground, z=face(i), y=level(i+1), back=z-28
  const a:P=[l,y,z], b:P=[r,y,z], c:P=[v,y,back], d:P=[u,y,back]
  m.quad(paving,a,b,c,d)
  t.body.quad(a,b,c,d)
  const wall=(p:P,q:P,h:number)=>{
    const A:P=[p[0],h,p[2]], B:P=[q[0],h,q[2]]
    m.quad(granite,A,B,q,p)
    t.body.quad(A,B,q,p)
  }
  wall(d,a,l===west && i===2?11:y-11.4)
  wall(b,c,y-11.4)
  // An opening in the first retaining wall takes the whole width of the water and both walks.
  const faces=i===0 && l<-36 && r>-36?[[l,-50],[-22,r]]:[[l,r]]
  for(const [left,right] of faces) {
    const w=right-left,x=(right+left)/2,n=Math.floor(w/7)
    if(i===0 && left>0) stores(t,left,right,z,y-11,n)
    else if(n>0) {
      shop(t,left,right,y-11,z)
      t.body.quad([left,y-11,z],[right,y-11,z],[right,y,z],[left,y,z])
    } else wall([left,y,z],[right,y,z],y-11)
    m.box(0xc6a2a1,x,y-.73,z+.18,w,.69,.51)
    m.box(shade,x,y-1.26,z+.13,w,.37,.36)
    for(let j=0;j<n;j++) {
      const k=left+w*(j+.5)/n
      if(j%3===1) t.vines.push(pose(k,y-.12,z+.51,0,.76+t.rng()*.7))
      if(j%3===0) t.lamps.push(pose(k-w/n*.41,y-11,z+1.41))
    }
  }
  for(const [k,h,s] of [[l,u,-1],[r,v,1]]) {
    if(k===west || k===east || k!==h || i===2 && k===-6) continue
    for(let j=0;j<4;j++) {
      const z0=z-j*6.2-3.2
      const door=at(k,y-11,z0,s*half)
      const sill=j*2.3+1.08
      m.box([0xaa7271,1],0,j*2.3,.13,4.81,9.5-j*2.3,.33,door)
      m.box(trim,0,9.18,.36,5.12,.33,.66,door)
      if(j<3) {
        m.box(wood,0,sill-.44,.34,2.26,3.63,.27,door)
        m.box(flame,0,sill+2.42,.496,1.98,.71,.07,door)
        for(const a of [-.58,0,.58]) m.box(bronze,a,sill+2.39,.54,.08,.76,.08,door)
        for(const a of sides) {
          m.box(trim,1.19*a,sill-.64,.44,.19,3.88,.33,door)
          m.box(0x9a5a34,.5*a,sill-.44,.5,.94,2.72,.1,door)
          for(const h of [.1,1.7]) m.box(bronze,.5*a,sill+h-.2,.56,.86,.1,.05,door)
        }
        m.box(trim,0,sill+3.17,.47,2.87,.22,.81,door)
        if(j<2) {
          const p=(u:number,v:number)=>door(u,sill+3.42+v*(5.7-sill),.31)
          m.face([0xffcaa1,3],[p(-2.36,0),p(2.36,0),p(2.36,1),p(-2.36,1)],[[0,0],[2,0],[2,1],[0,1]])
        }
        t.vines.push(pose(...door(-1.42,10.83,.69),s*half,.66+t.rng()*.58))
      }
    }
  }
}

export function terraces(t:Town) {
  const m=t.ground
  plate(t,west,-50,148,118,quay)
  plate(t,-22,east,148,118,quay)
  m.box(0x716948,-117,quay,131,18,.077,21)
  for(const s of sides) {
    m.box(trim,-117+9*s,quay,131,.33,.151,21)
    m.box(trim,-117,quay,131+10.5*s,18,.151,.33)
  }
  for(const [l,r] of [[west,-50],[-22,east]]) {
    const w=r-l
    m.box(porphyry,(l+r)/2,-8,147,w,9.24,2)
    m.box(trim,(l+r)/2,.77,148,w,.26,.26)
    solid(t.body,(l+r)/2,-6,147,w,7.25,2)
  }
  for(let i=0;i<6;i++) {
    const z=face(i)
    let l=west,u=west
    for(const [j,[x,b,w]] of lanes(i).entries()) {
      block(t,i,l,x-w,u,b-w)
      flight(t,i,j)
      l=x+w
      u=i===2 && j===0?-6:b+w
    }
    block(t,i,l,east,u,east)
    const end=i===5?-146:z-40,y=level(i+1)
    plate(t,west,east,z-28,end,y)
    for(const far of [t.far,t.distant]) far.box(granite,-5,-5,(z+end)/2,east-west,y+5,z-end)
    for(const x of [west,east]) {
      const low=i===1 && x===west?10:-5
      m.quad(granite,[x,low,z-28],[x,low,end],[x,y,end],[x,y,z-28])
      t.body.quad([x,low,z-28],[x,low,end],[x,y,end],[x,y,z-28])
    }
  }
  for(const [z,w] of [[15,10],[49,2]]) {
    m.box(granite,west,-4,z,.72,15.1,w)
    solid(t.body,west,-4,z,.72,15.1,w)
  }
  m.box(granite,-5,0,-145.7,282,level(6)-.01,.6)
  for(const x of [west,east]) for(let i=0;i<6;i++) {
    const z=face(i)
    if(x===west && i===2) continue
    m.box(granite,x,-6,z-14,.52,level(i)+6,28)
  }
}

export function tavern(t:Town,m:Stone) {
  const y=level(2),x=37,z=61
  const f=at(x,y,z)
  // Open arcade on the alley of steps.
  for(const s of sides) {
    m.box(brick,s*8.3,0,0,1,8.6,12,f)
    solid(t.body,s*8.3,0,0,1,8.6,12,f)
    for(const u of [-7.98,-2.66,2.66,7.98]) {
      m.box(brick,u,0,s*5.6,.62,5.22,1.12,f)
      m.box(trim,u,3,s*5.6,.84,.34,1.42,f)
      solid(t.body,u,0,s*5.6,.62,5.22,1.12,f)
    }
    for(const u of [-5.32,0,5.32]) {
      vault(m,t.body,at(x+u,y,z+s*5.6-.42),2.36,3.31,1.47,5.26,.84,brick,.34,9)
      t.lamps.push(pose(...f(u+2.18,0,s*6.65)))
    }
    m.face([0xc07e68,3],[f(-8,5.2,s*6),f(8,5.2,s*6),f(8,8.61,s*6),f(-8,8.61,s*6)],[[0,0],[5,0],[5,1],[0,1]])
    for(let j=-2;j<=2;j++) t.glass.push(pose(...f(3.2*j,6.87,s*6),s>0?0:pi,3.2,3.41,1))
  }
  m.box(wood,0,5.1,0,16.6,.31,11.2,f)
  solid(t.body,0,5.1,0,16.6,3.8,11.2,f)
  m.box(trim,0,8.61,0,18.6,.38,13.7,f)
  m.box(tile,0,8.99,0,19.16,.42,14.22,f)
  for(const u of [-5,5,16,20]) for(const v of [-2.7,2.7]) {
    m.lathe(wood,u,v,[[0,.63],[.27,.39],[.88,.27],[.9,1.05],[1.06,1.1]],10,f)
    solid(t.body,u,0,v,1.68,1.06,1.68,f)
    t.jars.push(pose(...f(u,1.06,v),0,.24))
    for(const s of sides) m.box(wood,u+s*1.4,0,v,.44,.46,1.3,f)
  }
  for(let k=0;k<6;k++) t.jars.push(pose(...f(-7.1,0,-3+k),0,.66+.24*t.rng()))
  for(const u of [-3,3]) {
    m.rod(wood,f(u,4.1,0),f(u,5.12,0),.06)
    m.lathe(flame,u,0,[[3.62,.25],[3.94,.4],[4.13,.17]],8,f)
  }
}

export function garden(t:Town,m:Stone) {
  const y=level(5)
  for(const a of [-31,-17]) for(const b of [-55,-62]) {
    m.box(brick,a,y,b,5.6,.79,5.4)
    m.box(trim,a,y+.73,b,5.9,.23,5.65)
    // Turned earth, heaped a little towards the tree. What grows on it stands in detail.ts.
    const row=(r:number,h:number)=>[[a-r,y+h,b+r],[a+r,y+h,b+r],[a+r,y+h,b-r],[a-r,y+h,b-r]] as P[]
    m.band(0x716948,row(2.66,.9),row(2.5,.99),false)
    m.band(0x716948,row(2.5,.99),row(1.2,1.12))
    solid(t.body,a,y,b,5.8,1.15,5.58)
    t.trees.push(pose(a,y+1,b,t.rng()*6,1.13))
    for(const s of sides) for(const yaw of [0,pi]) t.vines.push(pose(a+s*1.14,y+1.31,b+2.72+.16*Math.cos(yaw),yaw,1.37))
  }
  for(const x of [-33,-16]) {
    t.lamps.push(pose(x,y,-51))
    t.jars.push(pose(x,y,-48,0,1.4))
    // Leaves have one side. From behind only slivers of them would stand in the air.
    for(const yaw of [0,pi]) t.vines.push(pose(x,y+1.65,-48+.3*Math.cos(yaw),yaw))
  }
  for(const x of [-29,-17]) m.box(trim,x,y,-50,4,.52,1.1)
  for(let k=0;k<6;k++) {
    const x=-35+4.7*k
    t.vines.push(pose(x,y+.17,-41.34,pi,.86))
    m.box(trim,x,y,-41,2.7,.5,.62)
    m.box(0x716948,x,y+.44,-41,2.5,.1,.42)
    solid(t.body,x,y,-41,2.7,.54,.62)
  }
}
