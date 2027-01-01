import { build,Parts,pose,grid } from '../_kit-west/model.ts'
import { sides } from '../_kit-west/plan.ts'
import { posts } from './site.ts'
export { inputs } from '../_kit-west/model.ts'

const horn=0xd8ad72,oak=0x583b2b,hair=0x302622
function herdAnimal() {
  const p=new Parts()
  p.oval(oak,0,1.18,0,.5,.55,1.13,9)
  p.oval(hair,0,1.31,.51,.6,.69,.66)
  p.rod(oak,[0,1.2,.74],[0,.43,1.24],.38,.27)
  p.oval(hair,0,.39,1.43,.231,.25,.42)
  p.rod(hair,[0,1.31,-1],[0,.45,-1.17],.082,.061)
  for(const k of sides) {
    p.rod(horn,[.12*k,.53,1.35],[.47*k,.68,1.32],.094,.071)
    p.rod(horn,[.47*k,.68,1.32],[.53*k,.91,1.37],.074,.006)
    for(const s of sides) {
      p.rod(oak,[k*.28,1.32,s*.58],[k*.31,.18,s*.72],.177,.084)
      p.post(hair,k*.31,0,s*.72,.122,.21,.09,6)
    }
  }
  return p
}

export const bake=build(b=>{
  const post=new Parts(), places=[]
  post.turn(oak,0,0,0,[[.64,-1],[.54,.44],[.4,.56],[.33,5.7],[.62,6],[.57,6.3],[0,6.31]],9)
  post.rod(oak,[0,5.9,0],[0,7.84,-.29],.46,.39)
  post.rod(oak,[0,7.68,-.28],[0,7.19,1.14],.47,.31,9)
  post.rod(horn,[0,7.21,1],[0,7.09,1.32],.32,.29)
  for(let i=0;i<7;i++) post.rod(hair,[0,7.91-.28*i,-.48],[0,7.77-.26*i,-1.1+.07*i],.187,.035)
  for(const k of sides) {
    post.rod(oak,[k*.23,7.91,-.26],[k*.31,8.54,-.37],.17,.022)
    post.oval(horn,.41*k,7.72,.21,.076,.112,.112)
    post.rod(horn,[k*.33,3.65,0],[k*1.21,3.78,0],.123,.146)
  }
  for(const h of [2.4,3.91,5.63]) post.post(horn,0,h,0,.412,.13)
  for(const [x,z] of posts) {
    const y=b.ctx.site.terrain!.sample(x,z,0).height
    places.push(pose(x,y,z,.77))
    b.solid.post(oak,x,y-.33,z,.46,6.63)
    b.horizon.post(oak,x,y-2,z,.64,10.24,.73,6)
  }
  b.repeat('heads',post,places)
  const cows=[]
  for(const [x,z] of [[-26,10],[30,-14],[-46,-46],[54,31]]) for(let i=0;i<11;i++) {
    // Loosely together, most of them grazing against the wind.
    const r=3.1*Math.sqrt(i+.6)*(.85+.5*b.rng()),a=i*2.4+b.rng()
    cows.push(pose(x+7+1.5*r*Math.sin(a),0,z+6+r*Math.cos(a),1.1+1.9*(b.rng()-.5)+(i%5?0:2.6),.86+.39*b.rng()))
  }
  b.repeat('herd',herdAnimal(),cows)
  const grass=new Parts()
  grass.add(0xffffff,grid(24,24,(u,v)=>[(2*u-1)*122,.09,(1-2*v)*122]))
  b.effect('gust',grass)
  for(let i=0;i<8;i++) b.oval(0x89704d,Math.sin(i*2.4)*.64,.11,Math.cos(i*2.4)*.64-3,.39,.23,.36,6)
})
