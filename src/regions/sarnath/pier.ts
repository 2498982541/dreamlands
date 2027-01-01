import { BoxGeometry } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { Paint, pose } from '../hatheg-kla/paint.ts'

export function pier(ctx:BakeContext){
  const wood=new Paint(),boards=[],posts=[]
  const rng=random('the young men of Falona')
  const end=-93,y=-.155,z=96
  for(let j=0;j<49;j++) {
    const x=end+.25+j*.5
    boards.push(pose(x,y-.014*rng(),z+.14*rng(),(rng()-.5)*.024,1,1,.93+.11*rng()))
  }
  for(const s of [-1,1]) {
    wood.box(-80.7,y-.53,z+1.3*s,24.6,.41,.29,0x594634)
    for(let i=0;i<7;i++){
      const x=end+.48+i*3.76
      posts.push(pose(x,y+.09+rng()*.31,z+1.54*s,rng()*6))
    }
  }
  const plank=new Paint()
  plank.box(0,-.184,0,.49,.184,3.66,0x897052)
  for(let k=0;k<6;k++) {
    const x=rng()*.46-.23,h=rng()*2.29-1.13
    plank.tri([x,.003,h-.53],[x-.022,.003,h+.72],[x+.022,.003,h+.42],0x52483a)
  }
  const pile=new Paint()
  pile.rod([0,-6,0],[0,0,0],.18,.165,0x644d3b,8)
  pile.rod([0,-.11,0],[0,-.031,0],.172,.176,0xa78554,8)
  pile.rod([0,-.03,0],[0,.009,0],.156,.15,0xb89b6e,8)
  plank.instances(ctx,'duckboards',boards,64)
  pile.instances(ctx,'piles',posts,64)
  ctx.mesh(wood.surface('stringers'))
  ctx.collider('duckboards',new BoxGeometry(24.5,.44,3.52).translate(-80.75,y-.22,z+.07))
}
