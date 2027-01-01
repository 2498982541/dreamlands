import { garden } from '../../flora/index.ts'
import { build, crag, pose, solid } from '../_kit-rim/model.ts'
import { sides } from '../_kit-rim/plan.ts'
import { hill } from './site.ts'
import { inputs as rim } from '../_kit-rim/model.ts'
import { Mass,Talus,inputs as rocks } from '../_kit-rock/mass.ts'
export const inputs=[...rocks,...rim]

export const bake=build(w=>{
  const green=garden(w.ctx)
  const wall=w.part('wall-dryStone')
  for(const s of sides) {
    const x=s*54
    wall.block(0x787466,x,-.72,0,104,1.86,1.89)
    solid(w.body,x,-.72,0,104,2.13,1.89)
    w.sky.box(0x766d64,x,-.4,0,104,1.86,2)
    for(let j=0;j<26;j++) {
      const m=pose(s*(4+4*j),1.14,0)
      w.put('coping-granite',m,p=>p.block(0x979180,0,0,0,4,.28,2.09))
    }
    wall.block(0x797063,s*2.7,-.19,0,1.5,1.81,2.31)
    wall.block(0xb8ab89,s*2.7,1.62,0,1.64,.25,2.47)
    for(const [kind,u,v,b,a] of [
      ['birch',-12,15,1.08,.6],['birch',-15,18,.77,.9],['birch',22,24,1.34,1.3],
      ['cypress',8,7,1.51,0],['cypress',10,10,.8,1.1],['cypress',-44,26,1.22,.9],
      ['cypress',-37,31,1.5,.1],['cypress',37,11,.95,.5],['cypress',53,14,1.6,1],
    ] as const) {
      const y=hill(u,v)
      green.add(kind,u,y-.12,s*v,s*a,b)
      w.sky.lathe(0x475034,u,s*v,[[y,.45*b],[y+4*b,1.46*b],[y+10*b,.24]],6)
    }
    let y=hill(-6,6)-.32
    for(let j=0;j<6;j++) {
      const d=1.6-.24*j
      crag(w,'cairn-granite',0x97927f,j,pose(-6+.12*Math.sin(j),y,s*6,s*.4*j,d,d*.4,d))
      y+=d*.51
    }
    solid(w.body,-6,-.15,s*6,1.85,2.03,1.63)
  }
  for(let i=0;i<33;i++) {
    const u=w.rng()*108-54,v=4+w.rng()*39,d=.22+w.rng()*.6
    if(Math.abs(u)<4) continue
    for(const s of sides) crag(w,'cairn-granite',0x97927f,i%10,pose(u,hill(u,v)-d*.24,s*v,i*s,d,d*.71,d))
  }
  const rise=new Mass(),talus=new Talus(w.rng,hill)
  // Every breach in one slope has its counterpart beyond the wall.
  for(let i=0;i<20;i++) {
    const u=-104+11*i,v=59+9*w.rng(),h=9+19*w.rng(),r=8+w.rng()*11
    for(const s of sides) {
      const y=hill(u,v)
      rise.spur(u,y-2,s*v,r,h,r*.76,.35*Math.sin(i),u,14)
      solid(w.body,u,y-4,s*v,r*1.31,h,r*.89)
      if(i%2===0) w.sky.lathe(0x887969,u,s*v,[[y-4,r],[y+h,.54*r]],6)
    }
    for(let j=0;j<4;j++) {
      const x=u+w.rng()*8,z=v-r*(.95+.33*w.rng()),d=.1+w.rng()**2*.9
      if(Math.abs(x)>4) for(const s of sides) talus.stone(x,z*s,d)
    }
  }
  rise.emit(w.ctx,'bank')
  talus.emit(w.ctx)
  green.bake()
})
