import { build,Parts,pose } from '../_kit-west/model.ts'
import { tau,polar,sides } from '../_kit-west/plan.ts'
import { town } from '../_kit-west/houses.ts'
import { houses } from './site.ts'
export { inputs } from '../_kit-west/model.ts'

const bronze=0x89552a
export const bake=build(b=>{
  town(b,{wall:0xe2bf9d,roof:0x9a6963,beam:0x624436,trim:0xc69262,top:'flared'},houses)
  const lights=new Parts(), floor=new Parts()
  floor.post(0x925347,0,-.24,0,12,.273,12,48)
  for(let j=0;j<12;j++) {
    const a=j*tau/12
    for(const x of sides) {
      const [u,,v]=polar(8.66,a+x*.093)
      floor.oval(j%2?0xf1c987:0xff996b,u,.031,v,.37,.018,2.72,8,a+x*.37)
    }
  }
  b.ring(0xedad53,0,.028,0,11.8,.075,64)
  b.ring(0xefa54f,0,.028,0,5.51,.072,44)
  b.effect('parquet',floor)
  const rose=new Parts(),wilted=[]
  rose.rod(0x766032,[0,0,0],[.54,.03,.01],.031)
  for(let j=0;j<4;j++) rose.oval(j%2?0xb26450:0x703328,.52+.09*Math.sin(j*1.57),.09,.081*Math.cos(j*1.57),.096,.084,.081,5)
  for(const {x,z,a,type} of houses) {
    const d=type===1?5:4
    const step=new Parts()
    step.box(0xb99171,0,-.19,d+.49,3.3,.38,.96)
    b.join(step,pose(x,0,z,a))
    for(let j=0;j<7;j++) wilted.push(pose(x,0,z,a).multiply(pose(b.rng()*2.4-1.2,.214,d+.19+.52*b.rng(),tau*b.rng())))
  }
  b.repeat('withered',rose,wilted)
  const hues=[0xff7339,0xffb33b,0x599bab,0xe35b51,0xa979be]
  const lute=new Parts(),players=[]
  lute.oval(0xbf6c32,0,1.03,0,.38,.55,.24,10)
  lute.oval(0xe1a44c,0,1,.16,.32,.46,.113,10)
  lute.oval(0x432320,0,1.12,.26,.123,.123,.035)
  lute.rod(bronze,[0,1.2,.14],[0,2.35,.22],.105,.07)
  for(const x of sides) lute.rod(0xd1a069,[x*.068,.77,.255],[x*.048,2.31,.28],.018)
  for(let j=0;j<16;j++) {
    const a=tau*(j+.5)/16,h=6.61+1.2*Math.sin(3*a)
    const [x,,z]=polar(14.4,a)
    b.post(bronze,x,-.26,z,.25,h+.33,.137)
    b.solid.post(bronze,x,0,z,.23,h,.147)
    b.turn(bronze,x,0,z,[[.43,-.3],[.39,.63],[.23,.76],[.15,h-.67],[.43,h-.34],[.46,h],[.16,h+.27]],8)
    players.push(pose(...polar(14.02,a),a+Math.PI))
    const c=hues[j%5]
    for(const height of [h,2.73]) lights.oval(c,x,height,z,.39,.68,.39,9)
    const bead=(i:number)=>{
      const t=i/8,angle=a+tau*t/16
      return polar(14.4,angle,6.6+1.2*Math.sin(3*angle)-1.11*Math.sin(t*Math.PI))
    }
    for(let i=0;i<8;i++) {
      b.rod(bronze,bead(i),bead(i+1),.048,.048,5)
      if(i%2) {
        const [u,v,w]=bead(i)
        lights.oval(hues[(j+i)%5],u,v-.14,w,.196,.316,.196)
      }
    }
  }
  b.repeat('lutes',lute,players)
  b.effect('lanterns',lights)
})
