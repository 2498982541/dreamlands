import type { Matrix4 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { repeat, tau } from '../_kit-coast/form.ts'
import { polar } from '../_kit-west/plan.ts'
import { Stone, Body, sides, ivory, pi, pose, stair, seat } from '../_kit-oukranos/stone.ts'

const warm=0xf7dcae,pale=0xffefd3,gilt=0xb3854f
const level=18.2

function leaf() {
  const m=new Stone('door')
  m.slab(warm,0,0,0,3.67,9,.38)
  for(const s of sides) {
    for(const h of [2.45,6.57]) {
      m.slab(ivory,0,h-1.97,.23*s,3.24,3.95,.12)
      m.inlay(1,()=>m.slab(gilt,0,h-1.82,.27*s,2.93,3.64,.11,.04))
      m.slab(warm,0,h-1.72,.31*s,2.73,3.44,.11,.04)
      m.slab(pale,0,h-1.56,.35*s,2.47,3.12,.11,.04)
    }
    m.inlay(1,()=>m.oval(gilt,1.46*s,3.47,s*.45,.15,.19,.21))
  }
  return m
}

function roof(m:Stone,x:number,z:number,y:number,r:number) {
  m.turn(warm,x,z,[[y,r],[y+.68,r],[y+.98,r*.94],[y+1.26,r*.91],
    [y+r*.36,r*.86],[y+r*.39,r*.91],[y+r*.43,r*.91],[y+r*.45,r*.87]],32)
  const h=y+r*.45
  m.patch(pale,13,36,(u,v)=>{
    const [dx,,dz]=polar(u===1?0:r*.87*Math.cos(u*pi/2),-v*tau)
    return [x+dx,h+Math.sin(pi*u/2)*r*.73,z+dz]
  },.72)
  for(let i=0;i<12;i++) {
    const a=i*tau/12
    m.at(pose(x,y,z,a),()=>{
      m.at(pose(0,1.19,.924*r),()=>m.pane(0xb59570,r*.079,r*.137,r*.071))
      m.rod(ivory,[r*.17,.94,r*.906],[r*.17,r*.4,r*.865],r*.032,r*.031,7)
    })
  }
  m.turn(ivory,x,z,[[h+r*.699,r*.18],[h+r*.74,r*.16],[h+r*.76,r*.095],[h+r*.87,0]],16)
}

export function palace(ctx:BakeContext,body:Body,outline:Stone) {
  const m=new Stone('undecayed'),dark=new Stone('within')
  const leaves:Matrix4[]=[],columns:Matrix4[]=[],cornice:Matrix4[]=[],inner:Matrix4[]=[]
  m.slab(warm,0,10,-3,87,7.52,45)
  m.slab(ivory,0,17.41,-3,87.7,.59,45.7)
  m.slab(pale,0,18,-3,87.85,.2,45.85,.055)
  body.box(0,10,-3,87.85,8.2,45.85)
  stair(m,body,pale,0,15.5,27.42,17,2.7,7.5)
  dark.slab(0x664437,0,30.05,-3,24,.34,28)
  for(const s of sides) {
    stair(m,body,warm,s*32,15.5,26.97,8.2,2.7,7.05)
    for(const x of [9.5,26.81,37.28]) {
      const z=23.52
      m.slab(ivory,s*x,15.25,z,1.74,1.04,7.23)
      m.slab(warm,s*x,16.24,22.25,1.54,1.12,4.67)
      m.slab(pale,s*x,17.25,21.15,1.39,1.01,2.41)
      body.box(s*x,15.44,z,1.74,.78,7.23)
      body.box(s*x,16.22,22.25,1.54,1.12,4.67)
      body.box(s*x,17.33,21.15,1.39,.92,2.41)
    }
    m.slab(ivory,s*24,level,-3,24,12.68,30.36)
    body.box(s*24,level,-3,24,12.68,30.36)
    dark.slab(0x664b43,s*11.99,level,-3,.24,12.5,29)
    for(const z of [-13,-5,3,9]) {
      inner.push(pose(s*8.56,level,z))
      body.post(s*8.56,level,z,.66,12)
    }
    for(let i=0;i<6;i++) {
      const x=s*(6.5+6.8*i)
      columns.push(pose(x,level,17.41))
      body.post(x,level,17.41,.76,12.18)
      if(i<5) cornice.push(pose(x+s*3.4,level+9.41,17.41))
    }
    for(let i=0;i<5;i++) {
      const z=10.61-6.8*i
      columns.push(pose(s*40.5,level,z))
      body.post(s*40.5,level,z,.76,12.18)
      cornice.push(pose(s*40.5,level+9.41,z+3.4,pi/2))
    }
    for(const x of [17.3,24.1,30.9]) {
      dark.at(pose(s*x,level+.71,12.28),()=>{
        dark.pane(0xc39d6a,2.33,6.54,2.71)
        dark.mould(pale,2.36,6.54,2.71,.32,.38)
        dark.slab(ivory,0,-.25,0,5.86,.42,1.27)
      })
    }
    const hinge=pose(3.67*s,level,11.54,s<0?.92:-1.09).multiply(pose(-s*1.83,0,0))
    leaves.push(hinge)
    body.box(0,0,0,3.67,9,.65,hinge)
    roof(m,s*28,-4,32.25,7.95)
  }
  const doors=leaf()
  repeat(ctx,'door-ivory',doors,leaves)
  dark.slab(0x705047,0,level,-17.39,24.3,12.7,1.49)
  body.box(0,level,-17.39,24.3,12.7,1.49)
  dark.slab(0x96765b,0,level,-2.54,24.16,.06,28.95)
  body.box(0,level,-2.54,24.16,.06,28.95)
  const gate=new Stone('ajar')
  gate.arch(ivory,12.04,3.77,8.72,3.35,13.18,1.54,24)
  gate.at(pose(0,0,.72),()=>{
    gate.mould(pale,3.77,8.72,3.35,.64,.42,24)
    gate.mould(warm,4.43,8.72,4.02,.39,.55,24)
  })
  body.add(gate.geometry(),pose(0,level,11.45))
  ctx.mesh({name:'portal-ivory',geometry:gate.geometry(),position:[0,level,11.45],ink:0,tone:1})
  m.slab(pale,0,29.89,18.21,84.67,.46,2.48)
  m.slab(warm,0,30.34,18.25,85.33,.38,2.74)
  m.slab(ivory,0,30.26,-2.29,85.1,1.04,43.22)
  m.slab(warm,0,31.3,-2.29,86.27,.48,44.35)
  m.slab(pale,0,31.78,-2.29,87.14,.74,45.25)
  body.box(0,30.26,-2.29,86,2.26,44.35)
  roof(m,0,-2,32.4,14.9)
  const col=new Stone('unbroken')
  col.column(pale,.81,12.13,18)
  col.turn(warm,0,0,[[2.02,.81],[2.12,.904],[2.23,.89],[2.33,.8]],18)
  col.turn(pale,0,0,[[10.42,.66],[10.51,.86],[10.62,.86],[11.34,1.06],[11.49,1.27]],18)
  const arch=new Stone('arcading')
  arch.arch(ivory,3.4,2.75,.11,2.36,2.75,1.34)
  arch.at(pose(0,0,.63),()=>arch.mould(pale,2.76,.13,2.33,.26,.2))
  repeat(ctx,'column-ivory',col,columns.concat(inner))
  repeat(ctx,'arcade-ivory',arch,cornice)
  seat(ctx,'hall-ivory',m,[0,18.125,0])
  seat(ctx,'recess-ivory',dark,[0,18,1])
  outline.box(warm,0,14,-3,83,18,43)
  outline.oval(pale,0,34,-2,14,14,14,10)
}
