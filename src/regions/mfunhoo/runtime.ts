import { live } from '../_kit-middle/live.ts'
import { choir } from '../../audio/scene.ts'
import { halls } from './site.ts'

import { ember, night, type Ink, type Lamp, type Pane } from '../_kit-west/night/index.ts'
import { place } from '../_kit-west/night/windows.ts'
import { random } from '../../core/random.ts'

// The towers are hearths. Their holes glow out of the dark, brighter towards the foot, where the fire is.
const rng=random('embers of Mfunhoo')
const holes:Pane[]=halls.flatMap(([x,z,a,tall]):Pane[]=>{
  const [h,lean]=tall<17?[14,-.61]:tall<28?[21,1.58]:[32,-2.08], at=place(x,0,z,a,1,tall/h,1), list:Pane[]=[]
  let y=3.84
  for(let j=0;j<3;j++) {
    const base=y+(h-y-1.3)/(4-j), n=[9,7,6][j]
    for(let i=0;i<n;i++) {
      if(rng()<.22) continue
      const b=i*2*Math.PI/n+.32*j, v=base+.665, r=4.94-3.25*(v/h)**.68+.23*Math.sin(11*v/h)-.05, d=1.86*((i+j)%3===0?.42:.28), hot=1.25-.33*j+.3*rng()
      list.push({m:at.clone().multiply(place(lean*(v/h)**2+Math.sin(b)*r,v,Math.cos(b)*r,b,d)),ink:[1.05*hot,.23*hot*hot,.03*hot**3],late:.55*rng(),bars:'round'})
    }
    y=base+1.33
  }
  return list
})
const oven:Ink=[1.9,.46,.08]
const lamps:Lamp[]=[-1,1].map((k):Lamp=>({at:[k*7.8,1.1,31.2],as:'fire',ink:ember,foot:0,power:4,reach:14}))
for(const [x,z] of halls) lamps.push({at:[x*.8,1.4,z*.8],as:'glow',ink:oven,power:1.6,reach:9})

export const attach=live([
  {kind:'merchant',action:'talk',path:[[-10,0,14]],count:2},
  {kind:'child',action:'walk',path:[[-7,0,3],[-7,0,-12],[1,0,-13],[9,0,-10],[8,0,11],[-5,0,14]]},
  {kind:'gardener',action:'stand',path:[[8,0,-13]]},
],async rt=>{
  const dark=night(rt,{panes:holes,lamps})
  const still=await choir(rt,halls.map(at=>({kind:'termite-hall',at})),(i,{hour,t})=>{
  const h=Math.floor(hour),fundamental=[130.81,146.83,155.56,196,207.65,233.08][h%6]
  const overtone=[1,1.5,2,2,3,3,4,4,6][i]
  const breath=.51+.3*Math.cos(.72*t+i*2.2)+.18*Math.sin(.31*t)
  const accent=1+Math.max(0,1-(hour-h)*23)*1.3
  return [fundamental*overtone/262,.2*breath*accent/Math.sqrt(overtone)]
  })
  return ()=>{dark();still()}
})
