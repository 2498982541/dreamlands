import type { Matrix4 } from 'three'
import { random } from '../../core/random.ts'
import type { Bake,BakeContext } from '../../core/site.ts'
import { horizon, repeat } from '../_kit-coast/form.ts'
import { Body, Stone, pi, pose, seat, sides } from '../_kit-oukranos/stone.ts'
import { market } from '../_kit-oukranos/market.ts'
import { gardenLands } from '../_kit-oukranos/garden.ts'
import { raise,type Style } from '../_kit-ulthar/house.ts'
import { Shell } from '../_kit-ulthar/shell.ts'
export { inputs } from '../_kit-oukranos/stone.ts'

const granite=0x958a82,coping=0xbeb2a0,dark=0x655956,oak=0x95643e
const y=8.14
function wall(ctx:BakeContext,body:Body) {
  const m=new Stone('grey gate'),bastions:Matrix4[]=[]
  for(const [x,z,a,w] of [[0,63,0,51],[0,-39,pi,51],[51,0,pi/2,39],[-51,0,-pi/2,39]]) {
    m.at(pose(x,y,z,a),()=>{
      m.arch(granite,7.04,4.43,4.82,3.32,11.71,5.42)
      for(const s of sides) {
        m.at(pose(0,0,s*2.7,s<0?pi:0),()=>m.mould(coping,4.44,4.82,3.32,.53,.29))
        const span=w===51?w:s*a>0?39:63
        const cx=(7+span)*s*.5,d=span-7
        m.slab(granite,cx,-1,0,d,10.45,4.06)
        m.slab(dark,cx,8.61,0,d,.34,4.22)
        m.slab(coping,cx,9.38,0,d,.44,4.58)
        m.slab(dark,cx,-.54,0,d,1.44,4.58)
        m.slab(granite,s*6.83,-.5,0,1.41,11.7,6.64)
      }
      m.slab(coping,0,11.65,0,14.49,.56,6.94)
      m.slab(granite,0,12.19,0,13.64,.98,6.25)
      m.slab(dark,0,13.16,0,14.25,.29,6.75)
    })
  }
  for(const x of [-51,51]) for(const z of [-39,63]) {
    bastions.push(pose(x,y,z))
    body.post(x,y,z,5.35,15.3)
  }
  const tower=new Stone('quay towers')
  tower.turn(granite,0,0,[[-1,5.51],[1,5.51],[1.35,5.12],[10.67,4.83],[11.5,5.24],[12.04,5.68],[14.23,5.68],[14.4,5.87],[14.77,5.87],[14.92,0]],10)
  tower.inlay(1,()=>tower.turn(0x52454a,0,0,[[14.59,6.36],[14.99,6.36],[15.33,5.62],[21.4,.16],[21.53,0]],10))
  repeat(ctx,'tower-granite',tower,bastions)
  body.add(m.geometry())
  seat(ctx,'gate-granite',m,[0,8,0])
}

function quay(ctx:BakeContext,body:Body) {
  const m=new Stone('quay'),pave=new Stone('cobbled street'),pile=new Stone('piles')
  const piers:Matrix4[]=[]
  m.slab(oak,0,.49,117,102,.78,28,.11)
  body.box(0,.52,117,102,.75,28)
  for(const s of sides) {
    m.slab(oak,s*34,.42,140,10,.82,33)
    body.box(s*34,.42,140,10,.82,33)
    for(const k of sides) for(let j=0;j<5;j++) piers.push(pose(s*34+4.57*k,1.22,132+j*5.94))
  }
  for(const z of [104,130.58]) for(let i=-9;i<=9;i++) if(i && Math.abs(i)!==6)
    piers.push(pose(i*5.6,1.25,z))
  pile.turn(0x563a2c,0,0,[[-10,.42],[.84,.42],[.95,.37],[1,0]],10)
  pile.inlay(1,()=>pile.turn(0x504d49,0,0,[[.43,.42],[.46,.45],[.58,.45],[.61,.42]],10))
  repeat(ctx,'pile-oak',pile,piers)
  for(const [a,b,h,k,w] of [[-43,68,y,y,101],[68,100,y,1.26,18],[100,103,1.26,1.26,18]]) {
    pave.face(0xb9a68f,[-w/2,h,a],[-w/2,k,b],[w/2,k,b],[w/2,h,a])
    for(const s of sides) {
      const x=s*w/2
      pave.face(granite,[x,h-1,a],[x,k-1,b],[x,k,b],[x,h,a])
    }
  }
  for(const s of sides) {
    m.patch(oak,1,1,(u,v)=>[s*33+(u-.5)*19,1.27-.36*v,103-v*3.4])
    for(const hand of sides) {
      const x=s*33+9.5*hand
      m.face(oak,[x,.5,103],[x,.5,99.6],[x,.91,99.6],[x,1.27,103])
    }
    body.face([[s*33-9.5,1.27,103],[s*33+9.5,1.27,103],
      [s*33+9.5,.91,99.6],[s*33-9.5,.91,99.6]])
  }
  body.add(pave.geometry())
  seat(ctx,'street-cobbles',pave,[0,8,0])
  seat(ctx,'wharf-oak',m,[0,1.27,117])
}

const styles:Style[]=['timber','stone','shutters','green','timber','gallery','ochre','shingle']
export const bake:Bake=async ctx=>{
  const body=new Body(),outline=new Stone('trim gables'),stalls=market(ctx,body)
  wall(ctx,body)
  quay(ctx,body)
  const r=random('waking port')
  const types=styles.map((style,i)=>({
    style,w:9+r()*2.24,d:8+r()*2.11,storeys:2+i%3,pitch:.76+r()*.6,jetty:.07+r()*.32,lean:r()*.06-.03,
    fronted:i!==5&&i!==7,open:[true,true] as [boolean,boolean],seed:i,drop:2,pend:0,
  }))
  const homes=types.map(()=>[] as Matrix4[])
  for(const s of sides) for(const u of [8,31.5]) for(const z of [-24,-11,12,25,38,51]) {
    if(u===8&&z===12&&s===1) continue
    const x=s*(u+r()*1.38),yaw=-pi/2*s
    const i=Math.floor(r()*types.length),h={...types[i],x,y,z,yaw}
    homes[i].push(pose(x,y,z,yaw))
    const shell=new Shell('house'+i)
    // Collect the warped sockets separately at every placement.
    raise(shell,h,stalls.out)
    if(homes[i].length===1) {
      const g=shell.geometry().translate(-x,-y,-z).rotateY(-yaw)
      for(let j=0;j<g.attributes.flow.count;j++) {
        const a=g.attributes.flow,b=a.getX(j),c=a.getZ(j)
        a.setXYZ(j,-Math.sin(yaw)*c,a.getY(j),Math.sin(yaw)*b)
      }
      ctx.mesh({name:'gable-'+h.style+i,position:[0,0,0],geometry:g,ink:0,tone:1},{repeated:true,cellSize:120})
    }
    outline.box(0xc8ad92,x+s*4.5,y,z,9,h.storeys*2.65,10)
  }
  for(const [i,list] of homes.entries()) if(list.length) ctx.place('gable-'+styles[i]+i,list)
  for(const [i,name] of ['wool','loaves','apples'].entries()) {
    const z=8+4.75*i
    stalls.put('stall',9,y,z,-pi/2)
    stalls.put(name,8.69,y+.84,z,-pi/2)
    body.box(9,y,z,1.9,.86,3)
  }
  stalls.put('cart',-4,y,39,.24)
  body.box(-4,y,39,1.7,1.25,2.4)
  for(const s of sides) for(let i=0;i<12;i++) {
    const x=s*(8+i*3.16),z=109+r()*13
    stalls.put(['crate','sacks','barrel'][i%3],x,1.26,z,r())
    body.box(x,1.26,z,.78,.6,.7)
  }
  const land=gardenLands(ctx)
  for(const s of sides) for(let j=0;j<10;j++) {
    const x=s*(15+j*3.5), z=75+7*r()
    land.add('birch',x,land.height(x,z)-.24,z,2*pi*r(),.66+.44*r())
  }
  for(let i=0;i<36;i++) {
    const x=(i%2?1:-1)*(62+r()*28),z=108*r()-43
    if(Math.abs(z)>7&&land.soil(x,z)) land.add('birch',x,land.height(x,z)-.18,z,r()*6,1+r()*.44)
  }
  land.bake()
  stalls.bake()
  body.bake(ctx)
  horizon(ctx,outline)
}
