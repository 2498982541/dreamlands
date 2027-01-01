import { Matrix4 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { Body, Pearl, fixed, milk, snow, rose, lilac, gilt, sun, rim, lamp, jade, polar, pose, sides, tau, copies, type P } from '../_kit-pearl/stone.ts'
import { turret, roof } from '../_kit-pearl/roofs.ts'
import { gate, inner, outer } from './plan.ts'

const pi=Math.PI
const lean=.225, top=77, spring=16.5, rise=9.2, r=3.95, foot=20
const arch=(u:number,b=0)=>[-(r+b)*Math.cos(pi*u),spring+(rise+b)*Math.sin(pi*u)]
const depth=(y:number)=>outer-inner-y*lean

// Each end of a vault meets exactly the same monolith. Cut the openings
// through its batter, keeping a single continuous chart along the outside.
function shell(body:Body) {
  const m=new Pearl()
  for(let i=0;i<100;i++) m.at(pose(0,foot,0,gate*i),()=>{
    const crown=outer-lean*top
    for(const s of sides) {
      const distance=(y:number)=>s>0?outer-lean*y:inner
      const point=(x:number,y:number):P=>[x,y,distance(y)]
      const width=(y:number)=>distance(y)*Math.tan(gate/2)
      const c=s>0?snow:lilac
      for(const k of sides) {
        const a=(y:number)=>k*s>0?r+.18:width(y),b=(y:number)=>k*s>0?width(y):r+.18
        m.face(c,point(k*a(-1),-1),point(k*b(-1),-1),point(k*b(spring),spring),point(k*a(spring),spring))
      }
      m.patch(c,18,1,(u,v)=>{
        const t=s>0?u:1-u
        if(t===0||t===1) return point((2*t-1)*width(v?top:spring),v?top:spring)
        const [x,y]=arch((t*18-1)/16,.18)
        return point(v?x*width(top)/width(y):x,v?top:y)
      })
    }
    m.face(snow,[-crown*Math.tan(gate/2),top,crown],[crown*Math.tan(gate/2),top,crown],
      [inner*Math.tan(gate/2),top,inner],[-inner*Math.tan(gate/2),top,inner])
  })
  const g=m.geometry()
  const {position:p,strokeUv,normal,flow,inkTone}=g.attributes
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i),z=p.getZ(i),h=p.getY(i),a=Math.atan2(x,z),d=Math.hypot(x,z)
    inkTone.setY(i,1)
    if(normal.getY(i)>.95) {strokeUv.setXY(i,x,z); continue}
    const outside=d>178
    const dir=outside?1:-1, radial=outside?Math.hypot(1,lean):1
    const sector=Math.floor(i/(p.count/100))
    const bearing=outside?sector*gate:a
    normal.setXYZ(i,dir*Math.sin(bearing)/radial,outside?lean/radial:0,dir*Math.cos(bearing)/radial)
    flow.setXYZ(i,Math.cos(bearing),0,-Math.sin(bearing))
    const az=a+tau*Math.round((sector*gate-a)/tau)
    strokeUv.setXY(i,az*(outside?outer:inner),h*radial)
  }
  // The camera, flying mounts and a traveller can all strike either face.
  body.add(g)
  return g
}

function tunnel(m:Pearl) {
  for(const s of sides) {
    const z=(y:number,b:number)=>s>0?depth(y)-b:b
    const edge=(u:number,v:number):P=>{
      const [x,h]=arch(u,(1-v)*.18)
      return [x,h,z(h,v*.22)]
    }
    m.patch(milk,16,1,(u,v)=>edge(s>0?1-u:u,v),.4)
    for(const k of sides) {
      const lip=(y:number,v:number):P=>[k*(r+.18*(1-v)),y,z(y,v*.22)]
      m.patch(milk,1,1,(u,v)=>lip(s*k>0?spring*u:spring*(1-u),v))
    }
  }
  const dark=0xb7b5d5
  m.patch((_,v)=>v===0||v===1?0xeadecf:dark,16,4,(u,v)=>{
    const [x,h]=arch(u)
    return [x,h,.22+(depth(h)-.44)*v]
  },.6)
  for(const s of sides) {
    m.patch((_,v)=>v===0||v===1?milk:dark,1,5,(u,v)=>{
      const y=spring*(s>0?1-u:u)
      return [s*r,y,.22+v*(depth(y)-.44)]
    })
  }
}

// Carved into the batter itself. The outer archivolt rises above the
// tunnel like a breaking wave, with a deep shadow under the lip.
function gates(m:Pearl) {
  tunnel(m)
  const l=m.level
  // The battered foot dies into the jamb and continues round the next bay.
  for(const s of sides) {
    const foot=[[0,-.2],[0,3.62],[.89,3.62],[1.26,3.31],[1.51,3.32],[4.42,1.06],[4.64,1.21],[5.13,-.21]]
    const point=(y:number,d:number,t:number):P=>{
      const z=outer-lean*y+d
      return [s*(4.08+t*(z*Math.tan(gate/2)-4.08)),y,z-inner]
    }
    for(let i=1;i<foot.length;i++) {
      const [y,d]=foot[i-1],[h,k]=foot[i]
      m.patch(i===4?rose:milk,1,1,(u,v)=>point(v?h:y,v?k:d,s>0?u:1-u))
      m.patch(milk,1,1,(u,v)=>point(v?h:y,(s>0?u:1-u)?(v?k:d):-.27,0))
    }
  }
  for(const s of sides) m.at(pose(0,0,s>0?outer-inner:0,s>0?0:pi),()=>{
    const batter=s>0?lean:0
    m.reveal(r+.17,spring,rise,16,l>1?[[0,-.12],[.21,.68,milk],[.37,.74,gilt],[.41,.99,snow],[1.07,-.09,milk]]:
      [[0,-.18],[.06,.41,lilac],[.23,.55,snow],[.31,.48,rose],[.36,.42,gilt],
      [.48,.79,milk],[.73,.91,snow],[.78,.69,lilac],[.94,.71,snow],[1.06,-.13,milk]],batter)
    if(l<2) {
      const h=spring+rise
      m.patch(snow,2,5,(u,v)=>{
        const y=h+.04+v*4.6
        return [(u-.5)*(.13+1.78*(1-v)**2),y,(u===.5?1.33:.0)*(1-v)-batter*y-.03]
      })
    }
  })
}

function ribs(m:Pearl) {
  const l=m.level
  for(let i=0;i<5;i++) {
    const z=1.1+7.49*i
    m.at(pose(0,0,z),()=>{
      const half=i%2?.44:.63
      m.reveal(r-.46,spring,rise-.39,l<2?16:10,l<2?
        [[.53,-half],[.21,-half,snow],[.17,-.64*half,gilt],[0,-.57*half,milk],
          [0,.57*half,rose],[.17,.64*half,milk],[.21,half,gilt],[.53,half,snow]]:
        [[.51,-half],[0,-half,milk],[0,half,lilac],[.51,half,milk]])
      if(l>=2) return
      for(const s of sides) {
        m.box(rose,s*3.69,0,0,.77,1.1,half*2.58)
        m.box(milk,s*3.69,1.06,0,.84,.26,half*2.77)
        m.box(milk,s*3.69,spring-.74,0,1,.66,half*2.56)
        m.box(gilt,s*3.6,spring-.38,0,.94,.14,half*2.63)
        m.at(pose(s*3.48,1.3,0),()=>m.turn(snow,0,0,[[0,.27],[.23,.3],[.42,.21],[14,.18],[14.5,.31]],8))
      }
    })
  }
}

function lamps(m:Pearl) {
  for(const s of sides) {
    m.at(pose(3.9*s,0,0,-s*pi/2),()=>{
      m.box(lilac,0,.11,0,7.56,.84,.32)
      m.box(milk,0,.88,0,7.57,.16,.5)
      m.box(gilt,0,.8,.173,7.56,.07,.09)
      m.box(rose,0,1.06,-.06,4.64,5.9,.19)
      m.at(pose(0,1.1,0),()=>m.reveal(2.25,4.6,3.53,10,[[0,0],[0,.21,milk],[.18,.24,snow],[.29,-.08,milk]]))
      m.petal(jade,0,1.45,.072,1.13,5.35,.16)
      m.petal(gilt,0,1.68,.144,.48,4.66,.16)
      m.rod(rim,[0,2.33,.21],[0,3.27,.81],.066,.09,6)
      m.rod(gilt,[0,3.25,.81],[0,3.25,.2],.08,.1,6)
      m.at(pose(0,3.18,.81),()=>{
        m.turn(gilt,0,0,[[0,.084],[.2,.37],[.26,.34],[.31,.25],[.93,.29],[1.04,.41],[1.25,.12],[1.58,0]],8)
        m.turn(lamp,0,0,[[.27,.29],[.43,.34],[.94,.34],[1,.3]],8)
        if(m.level<2) m.around(6,.34,.31,()=>m.rod(rim,[0,0,0],[0,.68,0],.035,.033,4))
      })
    })
  }
}

// Between the openings the stone rises in shallow flutes. A single
// continuous cornice and the walk cross the heads of all hundred bays.
function crest(m:Pearl) {
  const l=m.level,d=outer-inner
  const width=(y:number)=>2*(outer-lean*y)*Math.tan(gate/2)
  for(const s of sides) m.patch(milk,4,5,(u,v)=>{
    const y=18+v*56, t=Math.sin(pi*v)
    const x=s*(width(y)/2-(s>0?1-u:u)*(.65+2.36*t))
    const w=s>0?u:1-u
    return [x,y,d-y*lean+(.06+1.72*t)*Math.sin(pi*w)-.045]
  })
  for(const s of sides) m.patch(lilac,2,5,(u,v)=>{
    const a=v*Math.PI,y=27.5+v*41.4
    const f=.39+Math.sin(a)
    return [s*2.13+(u-.5)*2.72*f,y,d-y*lean-.062+(u===.5?1.39*f:0)]
  })
  const edge=[[72,-.14],[73,.37],[73.34,.49],[73.7,.44],[74.6,1.56],[75,1.63],
    [75.2,1.33],[76.31,1.34],[76.6,1.82],[77,1.85],[77,-.02]]
  for(let i=1;i<edge.length;i++) {
    const [y,u]=edge[i-1],[h,v]=edge[i]
    const p=(s:number,k:number,q:number):P=>[s*(outer-lean*k+q)*Math.tan(gate/2),k,d-lean*k+q]
    m.face(i===6?gilt:snow,p(-1,y,u),p(1,y,u),p(1,h,v),p(-1,h,v))
  }
  const z=d-lean*top
  for(const off of [z+1,.31]) {
    const w=2*(off+inner)*Math.tan(gate/2)
    m.box(milk,0,top-.02,off,w+.05,.84,.77)
    m.box(snow,0,top+1.73,off,w+.06,.32,.79)
    if(l>=2) m.box(rose,0,top+.81,off,w,.94,.39)
    else for(let i=0;i<12;i++) {
      m.at(pose((i-5.5)*w/12,top+.8,off),()=>{
        m.turn(milk,0,0,[[0,.22],[.29,.24],[.66,.13],[1,.21]],6)
      })
    }
    if(l<2) m.box(gilt,0,top+1.99,off,w+.07,.1,.61)
  }
  for(const s of sides) {
    m.box(milk,s*4.31,top+.7,z+1,1.14,1.7,1.11)
    m.turn(sun,s*4.31,z+1,[[top+2.4,.42],[top+2.83,.31],[top+3.39,0]],8)
  }
}

export function wall(ctx:BakeContext,body:Body) {
  const fix=ctx.site.anchors.thran.position
  const g=shell(body)
  fixed(ctx,'wall-alabaster',g,fix)
  const bore=new Pearl()
  tunnel(bore)
  const stone=bore.geometry(),portals:Matrix4[]=[],towers:Matrix4[]=[],tips:Matrix4[]=[],alcoves:Matrix4[]=[]
  const rng=random('the southern guard')
  for(let i=0;i<100;i++) {
    const a=i*gate,m=pose(...polar(inner,a,foot),a)
    portals.push(m)
    body.add(stone,m)
    for(let j=0;j<4;j++) alcoves.push(m.clone().multiply(pose(0,0,4.845+j*7.49)))
    const type=i%25===0||i===12||i===15?3:Math.floor(3*rng())
    for(const s of sides) {
      const az=a+s*.0243
      const [x,,z]=polar(outer+(s>0?1.82:-1.41),az)
      const h=23.2+type*4.38+3.5*rng()+s*1.65
      towers.push(pose(x,foot,z,a,1,h/25,1))
      tips.push(pose(x,foot+h-.11,z,a,.96,.84+h/143,.96))
      body.post(x,foot,z,1.43,h)
    }
  }
  copies(ctx,'gate-alabaster',portals,gates,[0,2])
  copies(ctx,'arch-ribs',portals,ribs,[0,2])
  copies(ctx,'arch-lanterns',alcoves,lamps,[0,2])
  copies(ctx,'balustrade',portals,crest,[0,2])
  copies(ctx,'turret-alabaster',towers,turret)
  copies(ctx,'turret-gold',tips,m=>roof(m,2.19,9.43))
}
