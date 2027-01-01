import { CylinderGeometry } from 'three'
import { build,pose,Shape,body } from '../_kit-middle/model.ts'
import { pi,sides,tau } from '../_kit-middle/plan.ts'
import { arcade,tufts } from '../_kit-middle/stone.ts'
export {inputs} from '../_kit-middle/model.ts'

export const bake=build(w=>{
  const basin=w.part('basin-marble'),blue=0x4895a6,wall=0xcdb58b,pale=0xffdfb3
  basin.turn(pale,0,0,[[-.31,6.48],[.14,5.76],[.18,5.7],[.18,5.29],[.32,5.08],[.36,4.94],
    [.44,4.37],[.81,4.48],[1.14,4.91],[1.33,4.98],[1.45,4.89],[1.45,4.57],[1.07,4.31],[.83,3.62],[.82,0]],48)
  for(const [r,y] of [[5.7,.18],[5.05,.36],[4.75,1.45]]) w.solids.push(
    new CylinderGeometry(r,y<1?r+.62:r,y+.23,48).translate(0,(y-.23)/2,0))
  w.part('water').turn(0x4a9ea2,0,0,[[1.31,4.5],[1.31,0]],48)
  // The column: a heart of water, a looser skin round it and cords that wind up through both.
  const column=(radius:number,thin:number,sway:number,turn:number,phase:number)=>({
    path:Array.from({length:44},(_,j)=>{
      const y=1.2+j*2, a=phase+j*turn
      return [sway*Math.cos(a),y,sway*Math.sin(a)] as const
    }),
    radius:(t:number)=>radius*(1-t*thin)*(1+.16*Math.sin(t*97+phase*3)),
  })
  w.effect('source',m=>{
    for(const [colour,shape,sides] of [[0x9fe2e8,column(1.15,.84,.12,.9,0),14],[0x6cc7d4,column(1.9,.8,.22,.55,2),18]] as const)
      m.tube(colour,shape.path,shape.radius,sides)
    for(let i=0;i<6;i++) {
      const shape=column(.36,.8,1.3+.35*(i%3),.42,i*tau/6)
      m.tube(i%2?0x8fdbe4:0xc4f1f2,shape.path,shape.radius,7)
    }
  })
  for(const k of sides) arcade(w,wall,'arch-limestone',29*k,9,7,6,4.4)
  const curtain=new Shape('curtain'),tower=new Shape('keep'),spires=new Shape('copper')
  const walls=[],keeps=[]
  for(const [i,h] of [9,11,13,14,15,16,17,18,19,20,21,23,25,27,26,24,22,20,19,18,17,16,15,14,13,12,11,9].entries()) {
    const a=(i%14+1.5)*pi/16+(i>=14?pi:0)
    const m=pose(29*Math.sin(a),0,29*Math.cos(a),a,1,h/10,1)
    walls.push(m)
    w.solids.push(body(0,-.7,0,5.84,10.7,2.9).applyMatrix4(m))
    w.distant.at(m,()=>w.distant.box(wall,0,-2,0,5.92,12.4,2.88))
    if(i%14===0||i%14===13||i%14===6) {
      const high=i%14===6?1.6:i>=14?1.35:1
      const t=pose(...m.elements.slice(12,15) as [number,number,number],a,1,high,1)
      keeps.push(t)
      w.solids.push(body(0,-1,0,6.12,23,6.12).applyMatrix4(t))
      w.distant.at(t,()=>w.distant.turn(blue,0,0,[[-2,4],[19,4],[28,0]],7))
    }
  }
  curtain.block(wall,0,-2.2,0,5.87,12.23,2.86)
  curtain.block(pale,0,9.85,0,6.01,.41,3.48)
  for(const k of sides) curtain.block(wall,k*1.48,10.16,1.13,1.66,1.2,.94)
  tower.turn(wall,0,0,[[-1.81,4.22],[1.52,4.22],[2.71,3.63],[15.9,3.17],[17.22,4.08],[17.61,4.12],[18,3.91]],16)
  for(let j=0;j<10;j++) {
    const a=j*tau/10
    tower.turn(pale,3.24*Math.sin(a),3.24*Math.cos(a),[[17.86,.44],[18.32,.52],[18.54,.31],[21,.29],[21.37,.53]],7)
  }
  spires.turn(blue,0,0,[[21.13,0],[21.13,4.58],[21.46,4.57],[22.14,3.14],[23.6,2],[30,.11],[30.24,0]],18)
  w.repeat('wall-limestone',curtain,walls)
  w.repeat('tower-limestone',tower,keeps)
  w.repeat('spire-copper',spires,keeps)
  tufts(w,'sedge',Array.from({length:244},(_,i)=>{
    const a=i*2.399,r=37+w.rand()*34,x=r*Math.sin(a),z=r*Math.cos(a)
    return pose(x,w.ctx.site.terrain!.sample(x,z,0).height,z,a,2.32)
  }))
})
