import { Body, Onyx, inlaid, wall, trim, glass, gold, amber, timber, pose, sides, ink, rough } from './carving.ts'
import { arcade } from './arches.ts'
import { dome } from './roofs.ts'

export function cask(m:Onyx,x:number,y:number,z:number,k=1) {
  m.at(pose(x,y,z,0,k),()=>{
    m.turn(timber,0,0,[[0,.41],[.21,.461],[.59,.504],[.97,.463],[1.132,.409],[1.132,0]],10)
    for(const y of [.123,.912]) m.ring(ink,0,y,0,.481,.102,10)
  })
}

function lamp(m:Onyx,x:number,y:number,z:number) {
  m.rod(gold,[x,y,z],[x,y-.45,z],.044)
  m.turn(gold,x,z,[[y-.69,.328],[y-.652,.337],[y-.548,.257],[y-.402,.035]],8)
  m.turn(amber,x,z,[[y-1.33,.196],[y-1.09,.317],[y-.685,.293]],8)
  m.ring(gold,x,y-1.392,z,.278,.161,8)
  for(const s of sides) m.rod(gold,[x+s*.202,y-1.327,z],[x+s*.306,y-.667,z],.036)
}

export function tavern(m:Onyx,b:Body,x:number,y:number,z:number,a:number) {
  const mat=pose(x,y,z,a)
  m.at(mat,()=>{
    m.slab(rough,0,-2.68,0,15.65,2.758,12.96)
    m.slab(ink,0,5.522,0,15.81,.475,13.3)
    m.slab(trim,0,5.944,0,16.41,.377,13.68)
    m.box(gold,0,5.747,0,15.989,.13,13.52)
    b.box(0,-2.68,0,15.65,2.758,12.96,mat)
    b.box(0,5.526,0,15.81,.61,13.3,mat)
    m.slab(inlaid,0,.06,-5.812,15.012,5.73,.58)
    b.box(0,0,-5.812,15.012,5.73,.58,mat)
    for(const s of sides) {
      m.slab(wall,s*7.224,0,0,.535,5.66,12.31)
      b.box(s*7.224,0,0,.535,5.66,12.31,mat)
      for(let j=-1;j<=1;j++) m.at(pose(s*7.602,.77,3.55*j,s*Math.PI/2),()=>{
        m.lancet(glass,0,0,0,.986,2.63,1.281)
        m.reveal(.986,2.63,1.281,4,[[0,-.04],[.09,.12,gold],[.327,.04,wall]])
        m.tree(0,.198,.057,.771,3.236,false)
      })
      for(const x of [2.469,7.042]) {
        m.pillar(s*x,0,5.71,.344,3.16)
        b.box(s*x,0,5.71,.879,5.61,1.21,mat)
      }
      m.slab(timber,s*4.321,.911,.46,1.801,.137,5.014)
      b.box(s*4.321,0,.46,1.813,1.031,5.014,mat)
      for(const k of sides) {
        m.slab(timber,s*4.321,.043,.46+k*1.882,1.414,.901,.328)
        m.slab(timber,s*4.321+k*1.36,.476,.46,.443,.148,4.71)
        b.box(s*4.321+k*1.36,0,.46,.443,.635,4.71,mat)
        for(const j of sides) {
          m.box(timber,s*4.321+k*1.36,.06,.46+j*1.86,.319,.48,.316)
          m.turn(gold,s*4.321+k*.52,.46+j*.75,[[1.036,.142],[1.176,.039],[1.306,.158],[1.361,.156],[1.376,0]],8)
        }
      }
      lamp(m,s*4.331,5.588,1.621)
      lamp(m,s*2.321,4.761,6.751)
      cask(m,s*5.41,.082,-4.661,1.38)
      cask(m,s*3.951,.082,-4.864)
    }
    for(let j=-1;j<=1;j++) m.at(pose(j*4.797,0,5.733),()=>arcade(m,4.797,3.062,1.956,.781))
    m.lotus(0,5.153,6.957,1.741)
    dome(m,5.665,9.042,2)
  })
}
