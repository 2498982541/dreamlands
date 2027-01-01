import { build,Parts,pose,grid } from '../_kit-west/model.ts'
import { sides,tau } from '../_kit-west/plan.ts'
import { town } from '../_kit-west/houses.ts'
import { golden,stalls,rows } from './site.ts'
export { inputs } from '../_kit-west/model.ts'

const gold=0xe9b744,limestone=0xf1cb73,umber=0x99602f,bronze=0x634631
export const bake=build(b=>{
  town(b,{wall:0xe1af43,beam:0x865229,roof:0x9a5735,trim:0xffdf93,top:'vault'},golden)
  const pillar=new Parts(),posts=[]
  pillar.turn(limestone,0,0,0,[[.71,-.5],[.68,.35],[.53,.53],[.34,4.6],[.44,4.79],[.69,5.06],[.74,5.31]],10)
  pillar.box(umber,0,5.22,0,1.63,.31,1.66)
  for(const [z,y] of rows.slice(0,3)) for(const k of sides) {
    for(const offset of [9,13,18,21,27,30,35,39]) {
      const x=k*offset
      posts.push(pose(x,y,z+7))
      b.solid.post(limestone,x,y-.39,z+7,.49,5.69)
    }
    b.box(limestone,k*24,y+5.53,z+7,32,.62,2.6)
    b.box(umber,k*24,y+6.14,z+7,32.36,.24,2.71)
    b.horizon.box(limestone,k*24,y+5,z+7,32,1,3)
  }
  b.repeat('colonnades',pillar,posts)
  for(const k of sides) for(const [z,y] of [[-57,7],[-25,0],[27,-7.875]]) {
    b.floor(umber,k*33.5,y-.71,z,14.7,8.51,3.6)
    b.box(limestone,k*33.5,y+7.76,z,15.24,.38,4.02)
    for(const x of [27,31,36,40]) b.box(gold,k*x,y-.14,z+1.98,.97,7.93,.93)
  }
  for(const k of sides) {
    const x=k*6.13
    b.floor(gold,x,-13,68,2.6,6.73,14)
    b.post(umber,x,-6.27,68,1.03,6.37,.73,8)
    b.post(limestone,x,.1,68,1.03,.65,1.41,8)
    b.post(gold,x,.75,68,1.29,3.91,.1,4)
    b.horizon.post(gold,x,-10,68,1.82,14,.41,6)
  }
  const booth=new Parts(),sheds=[]
  for(const k of sides) for(const s of sides) booth.post(umber,s*2.74,0,k*1.51,.12,3.36)
  booth.add(0xad5732,grid(8,2,(u,v)=>[7*(v-.5),3.28+.71*Math.sin(Math.PI*u),4*(u-.5)]))
  booth.box(umber,0,.71,.86,5.68,.29,1.14)
  for(const k of sides) booth.box(umber,2.27*k,0,.86,.28,.76,.88)
  for(let j=-3;j<=3;j++)
    booth.turn(j%2?gold:0x718572,j*.76,1,.86,[[.16,0],[.34,.46],[.24,.69],[.12,.73],[.15,.86]],8)
  for(const [x,z] of stalls) {
    const a=-Math.sign(x)*Math.PI/2
    sheds.push(pose(x,0,z,a))
    b.solid.box(umber,x,0,z,6,3.36,3.14,a)
  }
  b.repeat('market',booth,sheds)
  // The steps are narrower than a foot under a cornice that pushes back. To the body they are one block.
  b.solid.box(umber,0,-.24,0,5.2,2.58,4.28)
  b.box(umber,0,-.24,0,5.2,.62,4.28)
  b.box(limestone,0,.38,0,4.68,.38,3.9)
  b.box(gold,0,.76,0,4.13,1.32,3.24)
  b.box(umber,0,2.08,0,4.37,.26,3.54)
  b.horizon.box(gold,0,0,0,4.6,2.32,3.92)
  b.horizon.post(bronze,0,2.32,0,1.27,6.51,1.21,7)
  for(const k of sides) {
    b.oval(bronze,k*.56,2.52,-.34-k*.27,.42,.26,.83,11)
    b.rod(bronze,[k*.56,2.52,-.1-k*.27],[k*.42,5.9,0],.35,.56,9)
  }
  b.add(bronze,grid(64,14,(u,v)=>{
    const a=u*tau
    const r=1.48-.66*v+.13*Math.sin(12*a+v*1.88)+.07*Math.sin(19*a+v*2.9)
    return [Math.sin(a)*r,3.12+v*3.62+.21*Math.cos(a*4)*(1-v),Math.cos(a)*r+.17*(1-v)]
  }))
  b.oval(bronze,0,7.39,0,1.36,1.72,.81,16)
  b.post(0xd89943,0,6.27,0,1.05,.28,1.08,14)
  b.post(bronze,0,8.71,0,.49,.59,.45,13)
  b.rod(bronze,[.94,8,0],[1.83,6.73,-.33],.47,.37)
  b.rod(bronze,[1.83,6.73,-.33],[1.16,5.97,-1.11],.37,.24)
  b.oval(bronze,1.06,5.97,-1.13,.36,.39,.27)
  b.rod(bronze,[-.96,8,0],[-1.67,7.58,-1.19],.47,.37)
  b.rod(bronze,[-1.67,7.58,-1.19],[-1.58,8.4,-2.47],.38,.27)
  b.oval(bronze,-1.56,8.54,-2.63,.33,.28,.47)
  for(let i=0;i<4;i++) b.rod(bronze,[-1.79+.134*i,8.56,-2.67],[-1.82+.149*i,8.86,-3.26],.098,.056)
  const blossoms=[],rose=new Parts()
  rose.oval(0xc34a25,0,0,0,.26,.22,.23,7)
  rose.oval(gold,0,.11,0,.15,.16,.16,6)
  for(let i=0;i<42;i++) {
    const a=tau*i/42
    const x=Math.sin(a),y=Math.cos(a)
    blossoms.push(pose(1.51*x,8.41-1.36*y*y,.87*y,a,.83+.43*b.rng()))
  }
  b.repeat('flowers',rose,blossoms)
})
