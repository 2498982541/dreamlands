import { build,Parts,pose,grid } from '../_kit-west/model.ts'
import { town } from '../_kit-west/houses.ts'
import { sides } from '../_kit-west/plan.ts'
import { blocks } from './site.ts'
import { furnish,landOf,planted,strewn,wall } from '../_kit-west/yard.ts'
export { inputs } from '../_kit-west/yard.ts'
const granite=0x949493, darker=0x666566, pale=0xb8b9b1
export const bake=build(b=>{
  town(b,{wall:granite,roof:darker,beam:0x48494b,trim:pale,top:'square'},blocks)
  const table=new Parts(),tables=[]
  table.box(darker,0,.78,0,1.86,.19,.79)
  table.box(granite,.16,.98,0,.37,.22,.52)
  for(const k of sides) table.box(granite,k*.7,-.2,0,.29,1,.56)
  for(const {x,z,a} of blocks) {
    const u=x+3*Math.cos(a),v=z+4.81*Math.cos(a)
    tables.push(pose(u,0,v,a))
    b.solid.box(darker,u,0,v,1.86,.97,.79)
  }
  b.repeat('work',table,tables)
  const stone=new Parts(), paving=[]
  stone.box(granite,0,-.16,0,1.92,.21,1.92)
  for(let i=-20;i<20;i++) for(let j=-20;j<20;j++) {
    const x=i*2+1,z=j*2+1
    if(Math.abs(x)<5 && z<2 && z>-18) continue
    if(Math.abs(x)%20<4 || Math.abs(z)%20<4) paving.push(pose(x,0,z))
  }
  b.repeat('flags',stone,paving)
  for(const k of sides) {
    b.floor(darker,k*3.31,-3.76,-8,.54,4.09,15.5)
    b.box(pale,k*3.31,.33,-8,.74,.19,15.5)
  }
  b.floor(granite,0,-3.74,-15.1,6.11,4.09,.8)
  for(const x of [-2,2]) b.floor(darker,x,-3.7,-12.71,.52,4.22,.63)
  b.floor(pale,0,-.38,-13.58,6.38,.54,3.29)
  const points=[[0,-.19],[-.17,-.16],[-.115,-.047],[-.212,.06],[-.071,.07],[0,.227],
    [.084,.074],[.21,.061],[.12,-.04],[.17,-.154],[.025,-.19]]
  for(let i=1;i<points.length;i++) {
    b.add(i%2?0x667c35:0x3d642e,grid(1,1,(u,v)=>{
      const [x,y]=points[i-1+u]
      return [.78+x*v,-1.92+y*v,-14.687]
    }))
  }
  b.box(0xa1ad55,.784,-2.24,-14.679,.015,.51,.005)
  const level=landOf(b.ctx),bed=new Parts(),blocks2=[]
  // Dressed blocks wait on their skids. There is always one more house to build.
  bed.box(granite,0,.22,0,2.1,.9,1.15)
  for(const k of sides) bed.box(0x48494b,k*.7,-.05,0,.22,.27,1.5)
  for(const [x,z,a] of [[-37.4,-26,.2],[-37,-29,-.1],[37.6,26,.1],[37,29.4,.3],[-21.6,45.6,1.2],[17,45.8,.1]]) {
    blocks2.push(pose(x,level(x,z),z,a))
    b.solid.box(granite,x,level(x,z),z,2.1,1.1,1.15,a)
  }
  b.repeat('ashlars',bed,blocks2)
  furnish(b.ctx,level,[['cart',-8,46.4,1.4],['cart',37.4,8,.3],['well',37,-11],['barrel',-15.6,17.4],['barrel',15.7,-22.6],['crate',4.6,24.8,.3],['crate',5.4,25.4,1],['tub',-4.6,24.6],['tub',4.7,-24.7],['bench',-24.8,4.4,Math.PI],
    ['sacks',24.6,-4.4,2],['stall',-37,11,Math.PI/2],...wall([-36.4,38],[-36.4,26]),...wall([36.6,-37],[36.6,-25])])
  planted(b.ctx,level,[['pine',-47,-18,.8],['pine',-50,-9,.9],['pine',49,16,.85],['larch',47,-34,.8],['larch',-45,34,.75],['hawthorn',12,50,1],['hawthorn',14.4,50.6,1],['hawthorn',-13,51,1],
    ['grass',-24,-36],['grass',25,36],['meadow',-9,49],['sedge',8,49]])
  strewn(b.ctx,level,b.rng,30,()=>{ const a=6.283*b.rng(),r=48+34*b.rng(); return [r*Math.sin(a),r*Math.cos(a)] },()=>true,.55)
},[[granite],[darker],[0x48494b],[pale],[0x667c35,0x3d642e,0xa1ad55]])
