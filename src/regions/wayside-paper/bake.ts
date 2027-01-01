import { Piece, build, half, pose, sides, tau, type P } from '../_kit-wayside/model.ts'
import { brass, lamp, post, stone } from '../_kit-wayside/joinery.ts'
import { grove } from '../_kit-wayside/growth.ts'
export { inputs } from '../_kit-wayside/model.ts'

function fold(f:Piece) {
  for(const s of sides){
    const crest:P=[0,.25,-.02],b:P=[0,.19,.51],tail:P=[0,.26,-.77],belly:P=[s*.18,0,.01]
    const wing:P=[s*.91,.67,-.29]
    f.face(0xffefd3,crest,b,belly)
    f.face(0xfff9ee,crest,belly,wing)
    f.face(0xd9cfc1,belly,tail,wing)
    f.face(0xfff7db,belly,[0,.03,-.6],tail)
    f.face(0xfaf2ca,belly,b,[s*.11,.46,.52])
    f.face(0xb65b3b,b,[0,.25,.69],[s*.11,.46,.52])
  }
}

export const bake=build(w=>{
  const f=w.part('dovecote'),bay=new Piece('nest')
  for(const s of sides) for(const z of [-2.79,.99]){
    post(f,s*1.91,0,z,3.7,.32)
    w.solid(s*1.91,0,z,.74,3.62,.74)
    f.of('turquoise',()=>f.turn(0x52a0a9,s*1.91,z,[[.63,.37],[.89,.37],[.98,.31]],12))
  }
  f.turn(0xfceacf,0,-.9,[[3.45,0],[3.45,3],[3.72,3.48],[3.93,3.49],[4.04,2.86],[8.42,2.86],[8.56,3.17]],12)
  f.of('copper',()=>f.turn(0x67a4a0,0,-.9,[[8.41,2.89],[8.52,3.85],[8.79,3.76],[9.34,2.39],[10.14,1.3],[11.04,.48],[11.36,.33]],12))
  f.of('bronze',()=>f.turn(brass,0,-.9,[[11.27,.56],[11.54,.64],[11.83,.27],[12.21,.13],[12.86,0]],12))
  bay.of('plain',()=>bay.block(0x251e27,0,0,.07,.67,.81,.15))
  bay.of('trim',()=>{
    bay.arch(white,0,.61,.12,.34,.35,.1,.22,9)
    for(const s of sides)bay.box(stone,.39*s,0,.12,.12,.68,.16)
  })
  bay.of('turquoise',()=>bay.block(0x5196a4,0,-.15,.27,1.15,.18,.73))
  const nests=[]
  for(let i=0;i<12;i++) for(let j=0;j<3;j++){
    const a=(i+.5)*tau/12
    nests.push(pose(2.75*Math.sin(a),4.41+1.34*j,2.75*Math.cos(a)-.9,a))
  }
  w.repeat('nest',bay,nests)
  w.actor('folded-wings',p=>{
    for(let j=0;j<15;j++){
      const a=tau*j/15,k=.42+.62*w.rand()
      const d=4.34+w.rand()*1.84
      p.at(pose(Math.sin(a)*d,5.33+4.89*w.rand(),Math.cos(a)*d,a+half,k),()=>p.of('canvas',()=>fold(p)))
    }
  },[0,0,-.9])
  f.of('oak',()=>f.block(0x703828,0,.37,-.9,1.51,.35,1.52))
  f.block(stone,0,-.4,-.9,1.26,.81,1.21)
  w.solid(0,-.43,-.9,1.52,1.14,1.51)
  w.actor('light',g=>{
    f.rod(brass,[0,3.54,-.9],[0,2.87,-.9],.05)
    lamp(f,g,0,2.13,-.9,1.57)
  })
  grove(w,[['cypress',-5.4,-3,1.26],['cypress',5.7,-2,1],['rose',1.6,.9,1.4],['rose',-1.9,1,1.1]])
  w.distant.turn(white,0,-.9,[[3.2,0],[3.6,3.3],[8.32,3.1],[8.54,3.75],[12.7,0]],12)
  for(const s of sides)w.distant.box(stone,1.91*s,0,-.9,.66,3.6,1.63)
})
const white=0xffffea
