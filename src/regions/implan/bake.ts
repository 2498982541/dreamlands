import { build, Parts, pose,grid } from '../_kit-west/model.ts'
import { at,sides,tau } from '../_kit-west/plan.ts'
import { height,hills } from './site.ts'
import { Mass, Talus, inputs as rocks } from '../_kit-rock/mass.ts'
import { inputs as west } from '../_kit-west/model.ts'
export const inputs=[...west,...rocks]

function goat() {
  const p=new Parts(), hair=0xeee1bc, dark=0x523931
  p.oval(hair,0,.68,0,.24,.32,.53)
  p.rod(hair,[0,.7,.31],[0,1.08,.55],.22,.14)
  p.oval(hair,0,1.08,.61,.157,.161,.22)
  p.oval(dark,0,1.017,.79,.104,.085,.099,6)
  p.rod(hair,[0,.8,-.43],[0,.98,-.58],.094,.047)
  p.rod(dark,[0,.98,.746],[0,.787,.702],.068,.018)
  for(const s of sides) {
    p.oval(dark,s*.131,1.121,.684,.036,.039,.039,6)
    p.rod(hair,[s*.11,1.15,.58],[s*.29,1.09,.5],.073,.024)
    p.rod(dark,[s*.085,1.19,.55],[s*.147,1.45,.46],.058,.039)
    p.rod(dark,[s*.147,1.45,.46],[s*.157,1.53,.28],.04,.009)
    for(const k of sides) {
      p.rod(hair,[s*.134,.62,.29*k],[s*.15,.08,k*.34],.078,.043)
      p.post(dark,s*.15,0,k*.34,.06,.11,.051,5)
    }
  }
  return p
}
export const bake=build(b=>{
  const [x,,z]=at('implan'),[a,,d]=at('sarnath')
  const facing=Math.atan2(a-x,d-z)
  const herd=[], beds=new Mass(), talus=new Talus(b.rng,height)
  for(const [i,[cx,cz,n]] of hills.entries()) {
    b.horizon.post(0x947454,cx,-5,cz,n*3.7,5+n*5.5,2,7)
    for(let j=0;j<n;j++) {
      const r=3.8*(n-j)+3.8,y=5.5*j
      const outline=(u:number)=>1+.116*Math.sin(u*3*tau+i)+.066*Math.cos(u*tau*7+i)+.04*Math.sin(10*u*tau+j)
      const point=(u:number,h:number,R:number)=>[cx+Math.sin(u*tau)*R*.94+.57*j,y+h,cz+Math.cos(tau*u)*R-.27*j] as const
      const rim=(u:number)=>(r-1.7)*outline(u)
      // The hoof path is the unbroken last bed. The seam below it splits
      // at each joint and undercuts the rim without moving the herd.
      const side=(u:number,v:number)=>{
        const t=[-1.6,.83,2.24,2.53,4.7,5.55][Math.round(v*5)]
        const a=tau*u, dip=.51*Math.sin(4*a+j)+.29*Math.sin(9*a-i)
        const shift=[j?.82:2.8,1.44,.46,1.13,-.18,0][Math.round(v*5)]
        const crack=.94*Math.abs(Math.sin(8*a+i-.4*v))+.54*Math.sin(17*a+j)
        return point(u,t+dip*(1-v),rim(u)+shift+(crack-.53)*Math.sin(Math.PI*v))
      }
      beds.patch(36,5,side)
      const cap=(u:number,v:number)=>point(u,5.55,rim(u)-v*(j===n-1?rim(u):Math.min(8,.88*rim(u))))
      b.add(0xada48b,grid(36,1,cap))
      b.solid.add(0,grid(18,2,(u,v)=>side(u,v)))
      b.solid.add(0,grid(18,1,cap))
      if(!j) for(let k=0;k<11;k++) {
        const u=b.rng(), [x,,z]=point(u,0,rim(u)+2.6+4*b.rng())
        if(Math.abs(x)>6) talus.stone(x,z,.11+.61*b.rng()**2)
      }
      for(let k=0;k<Math.ceil(r/16);k++) {
        const u=Math.floor(b.rng()*24)/24
        herd.push(pose(...point(u,5.55,(r-2.64)*outline(u)),facing,.83+.39*b.rng()))
      }
    }
  }
  for(const [u,v] of [[-2,-1],[3,-3],[3.5,6],[-1,9],[1,-9]]) herd.push(pose(u,0,v,facing))
  beds.emit(b.ctx,'escarpment',2)
  talus.emit(b.ctx)
  b.repeat('kids',goat(),herd)
})
