import { build, Parts,pose } from '../_kit-west/model.ts'
import { polar,tau } from '../_kit-west/plan.ts'
import { basins } from './site.ts'
import { furnish,landOf,planted,strewn } from '../_kit-west/yard.ts'
export { inputs } from '../_kit-west/yard.ts'

const brass=0xc2914b, stone=0x685243, soot=0x3a3035
export const bake=build(b=>{
  const lamp=new Parts(), spots=[], wicks:number[]=[]
  lamp.turn(stone,0,0,0,[[.48,0],[.48,.2],[.32,.26],[.21,1.7],[.29,1.86],[.29,2],[.68,2.32],[.75,2.5],[0,2.51]],10)
  lamp.post(brass,0,1.79,0,.34,.16)
  lamp.post(soot,0,2.4,0,.67,.18)
  lamp.rod(brass,[0,2.25,0],[0,2.56,1.02],.17,.19)
  lamp.post(soot,0,2.48,1,.16,.17)
  for(const [i,[x,z,r,y]] of basins.entries()) {
    const ring=new Parts()
    ring.turn(stone,x,y,z,[[r,-.5],[r,.36],[r+.22,.44],[r+.22,.59],[r-.64,.59],[r-.72,.3],[r-.72,0]],32)
    ring.post(0x181321,x,y,z,r-.67,.4,r-.67,32)
    b.join(ring,pose(0,0,0))
    b.solid.join(ring,pose(0,0,0))
    b.ring(brass,x,y+.6,z,r-.48,.073,36)
    const n=Math.round(r*.96)
    const a=.2+Math.PI/n, stair=new Parts()
    for(let j=0;j<3;j++) {
      const width=2-j*.45
      stair.box(stone,0,-.31,0,2.82,.51+j*.2,width*2)
    }
    const m=pose(x+(r-.18)*Math.sin(a),y,z+(r-.18)*Math.cos(a),a)
    b.join(stair,m)
    const lip=new Parts()
    lip.box(stone,0,-.2,0,2.82,.6,3.36)
    lip.box(stone,0,.4,0,2.82,.2,2.2)
    b.solid.join(lip,m)
    for(let j=0;j<n;j++) {
      const a=tau*j/n+.2, [dx,,dz]=polar(r-.27,a)
      const scale=.92+.19*b.rng()+i*.035
      spots.push(pose(x+dx,y+.59,z+dz,a+Math.PI,scale))
      const [u,,v]=polar(r-.27-scale,a)
      wicks.push(x+u,y+.59+2.62*scale,z+v,1.3*scale)
      b.solid.post(stone,x+dx,y+.56,z+dz,.34,2.51*scale,.23,6)
      b.horizon.post(stone,x+dx,y,z+dz,.34,3.1,.41,4)
    }
    b.horizon.post(soot,x,y-.45,z,r,1,r,12)
  }
  b.repeat('lamps',lamp,spots)
  const floats=Float32Array.from(wicks)
  b.ctx.texture('wicks',floats.length,1,new Uint8Array(floats.buffer))
  const curb=new Parts(), banks=[]
  curb.box(stone,0,-.62,0,4.49,6.56,2)
  curb.box(brass,0,5.93,0,4.51,.14,2.25)
  curb.box(soot,0,6.06,0,4.5,.26,2.33)
  for(const [z,y,gap] of [[-6,0,13],[-40,6,8]]) {
    for(let j=-8;j<=8;j++){
      const x=j*4.5
      if(Math.abs(x-gap)<5) continue
      banks.push(pose(x,y,z-9-1.6*Math.cos(.117*x)))
    }
  }
  b.repeat('retaining',curb,banks)
  for(const m of banks) {
    const [x,y,z]=m.elements.slice(12,15)
    b.solid.box(stone,x,y,z,4.5,6.32,2)
  }
  const level=landOf(b.ctx), free=(x:number,z:number)=>basins.every(([a,c,r])=>Math.hypot(x-a,z-c)>r+1.2)
  // Oil comes up here by the cart.
  furnish(b.ctx,level,[['cart',-5,39,.5],['barrel',-3.2,34],['barrel',-2.6,34.9],['barrel',-3.9,35],['barrel',24,16],['barrel',24.6,17.1],['barrel',16.8,-31],['barrel',17.5,-30.2],['barrel',-15,-52],
    ['bench',-26,12,1.1],['bench',4,-72,-1.2]])
  planted(b.ctx,level,[['thorn',-34,8,1],['thorn',33,2,.85],['thorn',-42,-34,1.1],['olive',36,-38,1],['olive',-33,-64,.9],['thorn',22,42,.9],['gorse',-24,44,1],['gorse',30,24,.9],
    ['gorse',-38,-18,1],['sedge',-7,43],['sedge',7,46],['sedge',24,-38],['sedge',-29,-20]])
  strewn(b.ctx,level,b.rng,40,()=>{ const a=6.283*b.rng(),r=30+58*b.rng(); return [r*Math.sin(a),r*Math.cos(a)-10] },free,.5)
})
