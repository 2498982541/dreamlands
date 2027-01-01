import { Matrix4 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { outer } from '../../routes/sarkomand/well.ts'
import { centre, rim, rise } from './site.ts'
import { pose, sides, Stone, tau } from './masonry.ts'
import { seats } from './sculpture.ts'

export function forum(ctx:BakeContext,body:Stone) {
  const slabs=new Stone(),onyx=new Stone(),plinth=new Stone(),relief=new Stone()
  const rng=random('broken onyx')
  body.frame=slabs.frame=onyx.frame=pose(centre,0,0)
  slabs.paving([[27,0],[26.6,.043],[23,.043],[22.7,0],[19.8,0],[19.56,.056],[17,.056],[16.8,0],
    [12,0],[11.7,.05],[10.4,.05],[10.24,0],[outer,0]],.56,128)
  body.arc([[27,0],[outer,0]],1,128)
  onyx.arc([[outer+.91,-.22],[outer+.91,.036],[outer+.83,.107],[outer+.17,.107],[outer,.03],[outer,-.31]],.86,96,.03,1.27)
  const post=new Stone(),posts=[]
  post.turn([[.254,-.06],[.254,.18],[.19,.26],[.136,.31],[.184,.64],[.139,.81],
    [.247,.87],[.247,1.12],[.193,1.18]],.81,10)
  for(let i=0;i<32;i++) {
    const start=tau*i/32,end=tau*(i+1)/32
    if(i>=5 && i<10 || i===0 || i===15 || i===24) continue
    const base=rng()>.34?.255:.144
    if(i>5) onyx.arc([[10.28,0],[10.28,base-.06],[10.21,base],[9.42,base],[9.33,base-.08],[9.33,0]],
      .64,4,start+.003,end-.002)
    if(i<5 || rng()<.42) continue
    const a=start+.074
    posts.push(pose(centre+9.82*Math.sin(a),base,9.82*Math.cos(a),a))
    body.frame=posts.at(-1)!
    body.block(0,-.15,0,.4,1.27,.4)
  }
  post.emit(ctx,'architecture-onyx-balusters',posts)
  onyx.emit(ctx,rim)
  for(const m of seats){
    body.frame=plinth.frame=m.clone().multiply(pose(0,-1.31,0))
    plinth.block(0,-.31,0,5.37,.61,6.69,.72,.146)
    plinth.block(0,.25,0,5.02,.81,6.38,.67,.084)
    plinth.block(0,.99,0,5.26,.35,6.58,.82,.11)
    body.block(0,-.18,0,5.27,1.5,6.61)
    body.block(0,1.29,0,3.01,2.52,5.51)
    body.block(0,3.6,1.4,2.51,2.43,2.75)
    for(const s of sides) {
      const face=body.frame.clone().multiply(pose(0,.64,3.174*s,s>0?0:Math.PI))
      for(let j=-5;j<=5;j++){
        relief.frame=face.clone().multiply(pose(.405*j,0,0))
        relief.frame.multiply(new Matrix4().makeRotationZ(.43*Math.sign(j)))
        relief.turn([[.034,-.301],[.12,-.139],[.166,.13],[.092,.211],[.035,.293]],.91,8)
      }
    }
  }
  plinth.emit(ctx,'architecture-cyclopean-seats')
  relief.emit(ctx,'architecture-trim-reliefs')
  const stairs=new Stone()
  stairs.frame=pose(centre-27,0,0,Math.PI/2)
  stairs.flight(body,11.6,rise,18,34,-.36)
  stairs.emit(ctx,'architecture-flagstones-steps')
  slabs.emit(ctx,'architecture-flagstones-court')
}
