import type { Matrix4 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { Pearl, Body, copies, sides, pose, wood, oak, gilt, rim, sun, jade, glass, lamp, linen, sea, lapis, ruby, saffron, range, type P } from '../_kit-pearl/stone.ts'

// Two shallow-draught merchants lie lengthwise in the pockets between the moles.
// The middle berth, the turning reach and the larger playable galleon stay free.
function hull(m:Pearl) {
  const n=m.level<2?22:14
  const rib=(u:number,h:number,s:number):P=>{
    const z=u*2-1,end=z**4
    return [s*2.61*(1-end)**.68*(.32+.68*Math.sin(h*1.98)),-1.26+h*(3.49+end*1.45),10.5*z]
  }
  for(const s of sides) {
    for(const [low,high,c] of [[0,.52,oak],[.52,.6,gilt],[.6,.78,wood],[.78,.84,gilt],[.84,.95,sea],[.95,1,gilt]])
      m.patch(c,n,1,(u,v)=>rib(s>0?1-u:u,v?high:low,s))
    if(m.level>1) continue
    for(let j=0;j<12;j++) {
      const [x,y,z]=rib((j+1.5)/14,.692,s)
      m.oval(gilt,x,y,z,.125,.266,.23,7)
      m.oval(glass,x+.04*s,y,z,.121,.183,.151,7)
    }
    m.rod(oak,[0,1,s*10.45],[0,4.83,s*10.53],.19,.28,8)
    m.oval(sun,0,4.96,s*10.53,.43,.52,.46,8)
    m.rod(gilt,[0,4.73,s*10.48],[0,6.31,s*10.78],.28,.044,8)
  }
  m.patch(wood,n,1,(u,v)=>rib(u,.98,2*v-1))
  for(const [z,h,w] of [[1.3,16,5.5],[-5.7,11,3.9]]) {
    m.rod(wood,[0,1.84,z],[0,h+.58,z],.21,.104,8)
    m.rod(oak,[-w,h-1,z],[w,h-2,z],.11,.11,6)
    m.oval(gilt,0,h+.57,z,.22,.36,.22,7)
    const silk=(u:number,v:number):P=>[(u*2-1)*w*(.84+.14*v),4+v*(h-5-u)+.98*(u-.5)**2,
      z+.05+1.82*Math.sin(Math.PI*v)*(1.2-(u-.5)**2)]
    for(const s of sides) {
      for(const [a,b,c] of [[0,.077,gilt],[.077,.927,z<0?linen:sea],[.927,1,gilt]])
        m.patch(c,m.level<2?10:5,6,(u,v)=>silk(s>0?u:1-u,a+(b-a)*v))
      m.rod(oak,[0,h,z],rib(s>0?.19:.79,1,s),.043,.035,4)
      m.rod(gilt,[s*w*.91,h-1.5,z],rib(s>0?.69:.31,1,s),.036,.026,4)
    }
    m.patch(ruby,7,1,(u,v)=>[.37*Math.sin(8*u),h+.14+.36*v-.82*u,z-3.7*u])
    if(m.level<2) for(let i=0;i<8;i++) {
      const a=i*Math.PI/4
      m.patch(sun,2,5,(u,v)=>{
        const t=.043+v*.245,d=(u-.5)*.105*Math.sin(.02+v*3.1)
        const [x,y,b]=silk(.5+t*Math.sin(a)+d*Math.cos(a),.52+t*Math.cos(a)-d*Math.sin(a))
        return [x,y,b+.14]
      })
    }
  }
  m.slab(oak,0,2.24,-7.1,3.38,1.52,3.73)
  m.slab(gilt,0,3.7,-7.1,3.68,.21,3.97)
  for(const s of sides) for(let j=-1;j<=1;j++) m.box(lamp,s*1.701,2.84,-7.1+j,.048,.57,.51)
}

function stall(m:Pearl,kind:number) {
  const cloth=[ruby,sea,lapis,saffron]
  m.slab(wood,0,.07,0,3.84,.79,1.57)
  m.slab(oak,0,.82,0,4.01,.135,1.72)
  for(const side of sides) {
    for(const z of [-.82,.82]) {
      m.rod(wood,[1.84*side,0,z],[1.84*side,3.35,z],.085,.068,7)
      m.oval(gilt,side*1.84,3.37,z,.11,.16,.11)
    }
    for(let i=0;i<6;i++) {
      const c=cloth[(i+kind)%4]
      const x=(i-2.5)*.601
      if(side>0) {
        m.rod(c,[x,1.095,.63],[x,1.095,-.42],.134,.134,9)
        m.rod(gilt,[x,1.095,.55],[x,1.095,.61],.141,.141,9)
      }
      const fabric=(u:number,v:number):P=>[x+(u-.5)*.595,.99-v*(.74+.08*Math.cos(i)),.89+.034*Math.cos(u*9)]
      for(const [a,b,ink] of [[0,.73,c],[.73,.87,gilt],[.87,1,c]])
        m.patch(ink,6,1,(u,v)=>fabric(side>0?1-u:u,v?b:a))
    }
    for(let i=0;i<9;i++) {
      const c=i%2?cloth[kind]:linen
      m.patch(c,3,7,(u,v)=>{
        const t=side>0?u:1-u,x=((i+t)/9-.5)*4.24
        return [x,3.6-.71*v-.31*Math.sin(v*Math.PI)-.04*Math.sin(t*Math.PI),v*2.82-1.41]
      })
      for(const [a,b,d] of [[0,.09,gilt],[.09,1,c]]) m.patch(d,6,1,(u,v)=>
        [(i+(side>0?u:1-u)-4.5)*4.24/9,2.89-(1-(v?b:a))*(.24+.14*Math.sin(Math.PI*u)),1.41])
    }
  }
  // A patterned rug hangs from the back rail.
  const colour=cloth[(kind+2)%4]
  for(const side of sides) {
    const panel=(x:number,y:number,d=0):P=>[x*side,y,-.91+.041*Math.cos(x*side*7+kind)+side*d]
    m.patch(colour,24,1,(u,v)=>panel((u-.5)*3.65,.69+v*2.64))
    for(const h of [1.78,1.98,2.89,3.06])
      m.patch(gilt,24,1,(u,v)=>panel((u-.5)*3.65,h+v*.062,.019))
    for(let i=-2;i<=2;i++) for(const [a,c] of [[.29,gilt],[.21,cloth[kind]],[.109,linen]]) {
      m.patch(c,6,1,(u,v)=>panel(i*.66+(2*u-1)*a,2.455+(2*v-1)*a*1.28*(1.02-Math.abs(2*u-1)),.079-a*.194))
    }
  }
  for(const z of [-1.4,1.39]) m.rod(oak,[-2.11,z<0?3.56:2.88,z],[2.11,z<0?3.56:2.88,z],.072,.072)
  for(const side of sides) {
    m.rod(wood,[side*1.84,3.26,-.82],[side*1.84,3.56,-1.4],.074,.069)
    m.rod(wood,[side*1.84,2.35,.82],[side*1.84,2.88,1.39],.074,.067)
  }
  // Bolts rolled on the counter, folded brocade and pierced jugs behind.
  for(let i=0;i<4;i++) {
    const x=(i-1.5)*.817
    for(let j=0;j<=(i+kind)%3;j++) m.slab(cloth[(i+j+kind)%4],x,.954+.136*j,-.55,.69,.14,.47,.042)
    m.at(pose(x,1.09+.136*((i+kind)%3),-.51,i*.73,1,1.04-i*.083,1),()=>{
      m.turn((i+kind)%2?jade:rim,0,0,[[0,.132],[.064,.106],[.29,.219],[.42,.206],[.54,.12],[.68,.092],[.76,.149],[.78,.109],[.69,.072]],14)
      m.band(gilt,.299,.227,.062,14)
      m.band(gilt,.739,.156,.043,14)
      for(const s of sides) m.tube(gilt,[[s*.151,.322,0],[s*.273,.43,0],[s*.255,.57,0],[s*.087,.61,0]],()=>.029,5)
    })
  }
}

export function traders(ctx:BakeContext,b:Body) {
  const stalls=range(3,()=>[] as Matrix4[])
  for(const s of sides) for(let i=0;i<4;i++) {
    const x=s*(7.4+4.6*i),z=163+.22*Math.sin(x)
    stalls[(i+s+1)%3].push(pose(x,20,z,Math.PI+.061*Math.cos(x),1,1+.09*Math.cos(x*2),1))
    b.box(x,20,z,3.81,.95,1.88)
  }
  stalls.forEach((row,i)=>copies(ctx,'bazaar-'+i,row,m=>stall(m,i),[0]))
  copies(ctx,'moorings',range(2,i=>pose(i?20:-21,17.16,234.61,i?1.59:-1.55,i?.92:1)),hull,[0,2])
}

export function guard(m:Pearl) {
  for(const side of sides) {
    const x=side*.132
    m.rod(oak,[x,.063,0],[x,.66,0],.069,.104,9)
    m.oval(oak,x,.071,.067,.085,.077,.158,10)
  }
  // A folded ankle-length cloak leaves the boots and the spear hand free.
  for(const [y,h,r,w,c] of [[.19,.23,.361,.351,gilt],[.23,.97,.35,.185,ruby],
    [.97,1.043,.202,.205,gilt],[1.04,1.39,.202,.282,ruby],[1.39,1.51,.281,.138,ruby]]) {
    m.patch(c,36,3,(u,v)=>{
      const a=u*Math.PI*2,f=r+(w-r)*v+.018*Math.cos(12*a)
      return [Math.sin(a)*f,y+(h-y)*v,.87*Math.cos(a)*f-.107*(1-v)*(1-y)]
    })
  }
  m.oval(ruby,0,1.365,0,.358,.16,.241,12)
  m.oval(gilt,0,1.399,.216,.061,.076,.031)
  for(const s of sides) {
    m.rod(ruby,[s*.24,1.38,0],[s*.307,1.04,.068],.103,.084,8)
    m.rod(rim,[s*.307,1.05,.068],[s*(s>0?.38:.143),s>0?1.28:.881,.241],.081,.062,8)
    m.oval(wood,s*(s>0?.38:.143),s>0?1.28:.881,.25,.064,.082,.064,9)
  }
  m.oval(glass,0,1.604,0,.136,.193,.129,12)
  m.turn(gilt,0,0,[[1.643,.158],[1.687,.175],[1.712,.163],[1.817,.104],[1.944,0]],16)
  for(const s of sides) m.oval(rim,.113*s,1.58,.07,.044,.142,.063)
  m.rod(gilt,[0,1.697,.151],[0,1.539,.136],.022,.017,6)
  m.rod(wood,[.38,.003,.264],[.38,2.31,.264],.026,.022,7)
  m.turn(gilt,.38,.264,[[2.2,.036],[2.297,.052],[2.33,.022],[2.42,.074],[2.691,0]],8)
}
