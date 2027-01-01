import { level, pitch, radius, reach, rest, turns } from './well.ts'
import { leg, plus } from '../path.ts'
import { passage } from '../places.ts'

export const route = passage('sarkomand','sarkomand','sarkomand-stair','walk',(a,b) => {
  const spiral=Array.from({length:turns*20+1},(_,i)=>{
    const t=i*Math.PI/10
    return plus(a,radius*(Math.cos(t)-1),-i*pitch/20,-radius*Math.sin(t))
  })
  const end=spiral.at(-1)!
  const upper=spiral.slice()
  upper.splice(rest*20,20,...Array.from({length:32},(_,i)=>{
    const t=i*Math.PI/16,r=radius-2.94*reach(2*i)
    return plus(a,r*Math.cos(t)-radius,level(2*i)-rest*pitch,-r*Math.sin(t))
  }))
  return [
    leg('surface',upper,[[0,3.2],[.05,2.9]],[0,'winged-lions',.15],[.3,'seep',.08]),
    leg('underworld',spiral.map(([x,y,z])=>plus(b,x-end[0],y-end[1],z-end[2])),
      [[0,2.9],[1,3.2]],[.6,'deep-wind',.25]),
  ]
},true)
