import { Color, Float32BufferAttribute, Matrix4 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { circle, pose, sides, Stone, tau, zero, type Point } from '../sarkomand/masonry.ts'
import { door, hall, pit } from './site.ts'

function bronze(ctx:BakeContext,body:Stone,trim:Stone) {
  const casting=new Stone()
  const f=pose(0,hall,pit-18.68)
  casting.frame=body.frame=trim.frame=f
  body.block(0,-.15,0,9.8,11.9,2.25)
  casting.block(0,0,0,7.62,10.11,1.57,.68,.21)
  for(const s of sides){
    trim.block(s*4.59,-.38,0,1.74,10.62,2.45,.69,.19)
    trim.block(s*4.59,-.15,.19,2.11,1.26,2.98,.88,.2)
    trim.block(s*4.59,9.39,.14,2.23,1.06,2.81,.82,.186)
    casting.block(s*3.42,.18,.83,.43,9.72,.32,.86,.09)
    casting.block(s*.133,.16,.78,.204,9.78,.39,.91,.066)
    for(const y of [.46,2.37,7.72,9.64]){
      casting.block(s*1.81,y-.18,.86,3.14,.36,.23,.92,.075)
      for(let j=0;j<5;j++) casting.block(s*(.55+.598*j),y-.093,.993,.21,.186,.11,.97,.061)
    }
  }
  trim.block(0,10.24,0,11.87,1.28,2.82,.81,.18)
  trim.block(0,11.49,0,12.3,.58,3.03,.91,.16)
  casting.frame=f.clone().multiply(pose(0,5,.84)).multiply(new Matrix4().makeRotationX(Math.PI/2))
  casting.turn([[2.63,-.17],[2.63,.12],[2.47,.26],[2.29,.26],[2.24,.13],[1.8,.13],
    [1.62,.32],[1.5,.32],[1.42,.14],[1.04,.14],[.86,.38],[.55,.53],[.16,.61]],.86,48)
  const metal=casting.geometry()
  const colours=new Float32Array(metal.attributes.position.count*3)
  const bronze=new Color(0xffb65c)
  for(let i=0;i<colours.length;i+=3) bronze.toArray(colours,i)
  metal.setAttribute('color',new Float32BufferAttribute(colours,3))
  ctx.mesh({name:door,geometry:metal,position:zero,tone:1,ink:0})
}

export function vault(ctx:BakeContext,body:Stone) {
  const chamber=new Stone(),floor=new Stone(),arch=new Stone(),well=new Stone()
  const mouth=.214
  for(const g of [floor,body]){
    g.frame=pose(0,hall,pit)
    g.paving([[20.51,0],[12,0],[11.67,.06],[8.73,.06],[8.56,0],[6.28,0],[6.08,-.18]],.52,96)
  }
  for(const g of [chamber,body]){
    g.frame=pose(0,hall,pit)
    g.arc([[20,9.21],[20,.58],[19.83,.49],[19.7,-.15]],.51,96,mouth,tau-mouth)
    g.arc([[19.32,12.37],[19.13,12.12],[19.06,11.71],[19.33,11.46],[20,11.08],[20,9.21]],.61,96)
  }
  const dome=Array.from({length:19},(_,i):Point=>{
    const a=(i+1)*Math.PI/38
    return [19.32*Math.sin(a),12.37+15.82*Math.cos(a)]
  })
  chamber.arc(dome,.45,96)
  chamber.turn([[1.72,27.27],[2.12,27.68],[2.12,28.26]],.75,32)
  const rib=new Stone(),pillars=[]
  rib.block(0,-.12,19.52,1.36,11.96,1.21,.65,.12)
  rib.block(0,10.63,19.42,1.89,1.42,1.86,.78,.16)
  rib.block(0,-.27,19.33,1.86,1.18,1.74,.73,.193)
  rib.frame=new Matrix4().makeRotationY(Math.PI*.5)
  rib.arch(18.66,12,15.56,.87,.97,.78,0,1.5)
  for(let i=0;i<18;i++){
    if(i===0 || i===9) continue
    const m=pose(0,hall,pit,i*tau/18)
    pillars.push(m)
    body.frame=m
    body.block(0,-.28,19.42,1.71,11.85,1.86)
  }
  rib.emit(ctx,'architecture-trim-vault',pillars,280)
  body.frame=well.frame=pose(0,hall,pit)
  body.arc([[6.08,0],[6.08,-80]],1)
  well.arc([[6.08,-.18],[6.08,-1.22],[6.22,-1.44],[6.22,-4.1],[6.05,-4.4],[6.05,-10.21]],.43)
  well.arc([[6.05,-10.21],[6.05,-103]],.043)
  well.face(Array.from({length:64},(_,i)=>circle(tau*i/64,6.05,-103)),0)
  for(const g of [floor,body]){
    g.frame=new Matrix4()
    g.block(0,hall-.876,-36.68,9.41,.82,23.84,.51,.109)
  }
  for(const g of [chamber,body]){
    g.frame=pose(0,hall,-36.32)
    for(const s of sides) g.block(s*5.44,-.3,0,2.04,5.6,27,.58,.12)
    g.arch(4.46,5.17,4.32,1.87,27,.58)
  }
  for(let i=0;i<5;i++){
    arch.frame=pose(0,hall,-23.8-i*6.22)
    arch.arch(4.13,5,4.21,.59,1.04,.82)
    for(const s of sides) {
      arch.block(s*4.39,-.1,0,.72,5.31,1.12,.74,.11)
      arch.block(s*4.39,4.43,0,.97,.81,1.38,.82,.083)
    }
  }
  bronze(ctx,body,arch)
  well.emit(ctx,'architecture-soot-pit')
  floor.emit(ctx,'architecture-flagstones-hall')
  chamber.emit(ctx,'architecture-monastery-vault')
  arch.emit(ctx,'architecture-trim-arcades')
}
