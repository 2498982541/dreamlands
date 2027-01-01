import { Float32BufferAttribute, Matrix4 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { mix, smooth } from '../../terrain/field.ts'
import { half, reach, wide, type Streets } from './towns.ts'
import { type Body, Onyx, type P, pose, ink, rough, silk, sides, tau, timber, trim, ivory } from './carving.ts'

const {abs,max,min,hypot,sin}=Math

// Metres outside the paved town. The road runs on a little before its slabs give out.
function outside({z,south,north,fork}:Streets,x:number,v:number) {
  const box=(x0:number,x1:number,z0:number,z1:number)=>{
    const a=max(x0-x,x-x1),b=max(z0-v,v-z1)
    return a>0&&b>0 ? hypot(a,b) : max(a,b)
  }
  const middle=fork?.(v)??0
  return min(box(-wide,wide,north,south),box(-reach,reach,z-half,z+half),fork ? box(middle-5,middle+5,z,south+17) : 99)
}

// Hollowed by wheels in the middle, falling to a gutter before each kerb.
const section=[[0,-.105],[1.05,-.135],[2.3,-.1],[5,-.135],[5.3,-.175],[5.72,-.175],[half,-.01],[half+.03,0]]
function profile(v:number) {
  const a=abs(v)
  const i=section.findIndex(([x])=>x>=a)
  if(i<0) return 0
  if(!i) return section[0][1]
  const [x0,y0]=section[i-1],[x1,y1]=section[i]
  return mix(y0,y1,(a-x0)/(x1-x0))
}

export function pave(ctx:BakeContext,b:Body,town:Streets) {
  const rows=section.flatMap(([x])=>x ? [town.z-x,town.z+x] : [town.z])
  for(let v=town.north-10;v<=town.south+(town.fork?27:10);v+=2.5) if(abs(v-town.z)>half+1) rows.push(v)
  rows.sort((a,b)=>a-b)
  const n=2*(reach+10)/2,x=(i:number)=>-reach-10+2*i
  const at=(i:number,j:number):P=>{
    const u=x(i),v=rows[j],d=outside(town,u,v)
    const sag=.012*sin(u*.61+v*.33)+.012*sin(u*.23-v*.71)
    // Lower slabs have a flatter rim, so that it goes under the ground at the same distance.
    const sunk=town.sunk?.(v)??0
    return [u,profile(v-town.z)+sag-mix(.62,.18,sunk)*smooth((d+1)/8)-.185*sunk+town.land(v),v]
  }
  const m=new Onyx(0),share:number[]=[]
  m.patch(ink,n,rows.length-1,(u,v)=>at(Math.round(u*n),rows.length-1-Math.round(v*(rows.length-1))))
  const g=m.geometry(),p=g.attributes.position
  for(let i=0;i<p.count;i++) {
    const s=min(1,max(0,.5-outside(town,p.getX(i),p.getZ(i))/16))
    share.push(s,s,s)
  }
  g.setAttribute('color',new Float32BufferAttribute(share,3))
  ctx.mesh({name:'street-slabs',geometry:g,position:[0,0,0],ink:0,tone:1},{repeated:true,authored:true})
  ctx.place('street-slabs',[new Matrix4()])
  for(let i=0;i<n;i+=2) for(let j=1;j<rows.length;j++) {
    const k=min(n,i+2),q=[at(i,j),at(k,j),at(k,j-1),at(i,j-1)] as [P,P,P,P]
    b.face(q)
  }
}

function wheel(m:Onyx,at:Matrix4) {
  m.at(at,()=>{
    m.turn(timber,0,0,[[-.055,.6],[-.055,.71],[.055,.71],[.055,.6],[-.055,.6]],18)
    m.turn(ink,0,0,[[-.062,.7],[-.062,.735],[.062,.735],[.062,.7]],18)
    m.turn(timber,0,0,[[-.17,.06],[-.13,.12],[.13,.12],[.17,.06]],8)
    for(let i=0;i<10;i++) m.at(pose(0,0,0,i*tau/10),()=>m.rod(timber,[0,0,.1],[0,0,.63],.036))
  })
}
// Two wheels, a bed and hewn onyx under a cloth. Without its yak it rests on the shafts.
export function cart(m:Onyx,b:Body,x:number,y:number,z:number,a:number,load:boolean) {
  const mat=pose(x,y,z,a),tip=load ? 0 : -.17
  b.box(0,0,0,1.75,1.5,2.7,mat)
  m.at(mat,()=>{
    for(const s of sides) wheel(m,new Matrix4().makeRotationZ(Math.PI/2).setPosition(s*.93,.735,-.1))
    m.rod(ink,[-.95,.735,-.1],[.95,.735,-.1],.05)
    m.at(new Matrix4().makeRotationX(-tip).setPosition(0,.8,0),()=>{
      for(let i=0;i<6;i++) m.box(timber,-.625+i*.25,.04,0,.235,.055,2.6)
      for(const k of [-1.1,0,1.1]) m.box(timber,0,-.05,k,1.55,.09,.13)
      for(const s of sides) {
        m.box(timber,s*.79,.05,0,.07,.36,2.6)
        for(const k of [-1.24,-.42,.42,1.24]) m.box(timber,s*.84,-.06,k,.06,.62,.08)
        m.rod(timber,[s*.55,-.03,1.2],[s*.42,load?.16:-.02,3.5],.045)
      }
      m.box(timber,0,.05,-1.28,1.5,.36,.06)
      if(!load) return
      m.slab(rough,-.31,.1,-.42,.78,.62,1.4)
      m.slab(trim,.42,.1,-.3,.6,.5,1.7)
      m.patch(silk,8,6,(u,v)=>{
        const p=u*2-1,q=v*2-1
        return [p*.82,.76-.42*abs(p)**5-.12*abs(q)**3+.035*sin(9*u+5*v),.62+q*.62]
      },.8)
    })
  })
}

// Bales, chests and rough blocks, each stack another.
export function wares(m:Onyx,b:Body,x:number,z:number,a:number,rng:()=>number) {
  const mat=pose(x,0,z,a)
  b.box(0,0,0,2.7,1.3,1.5,mat)
  m.at(mat,()=>{
    for(let i=0;i<3;i++) {
      const u=-.88+.88*i,h=.52+.2*rng(),turn=.24*(rng()-.5)
      m.at(pose(u,0,.1*(rng()-.5),turn),()=>{
        if(i===Math.floor(rng()*3)) {
          m.slab(rough,0,0,0,.8,h+.2,1.1)
          return
        }
        m.slab(ivory,0,0,0,.78,h,1.08,.1)
        for(const k of [-.28,.28]) m.box(timber,0,-.005,k,.81,h+.02,.06)
        if(rng()<.55) m.at(pose(.05,h,0,.3*(rng()-.5)),()=>{
          m.slab(timber,0,0,0,.66,.46,.86,.03)
          for(const k of [-.24,.24]) m.box(ink,0,-.004,k,.69,.475,.05)
        })
      })
    }
  })
}
