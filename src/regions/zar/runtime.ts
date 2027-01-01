import { MathUtils } from 'three'
import { frameToLocal } from '../../core/coordinates.ts'
import type { Attach } from '../../core/site.ts'
import { levels,preview } from '../_kit-coast/display.ts'

import { night, type Ink, type Lamp } from '../_kit-west/night/index.ts'
import { gardens } from './site.ts'

// White lamps in the halls of the white terraces, one above the other up the dark hill. Those on the
// highest forget to go out.
const pearl:Ink=[1.55,1.18,.78]
const lamps:Lamp[]=gardens.map(([x,z,y,s],i)=>({at:[x,y+7.6*s,z],hung:y+13.5*s,ink:pearl,power:8,reach:15*s,size:3.4*s,late:y<40&&i%3!==1?.38+.05*(i%9):0}))

export const attach:Attach=async rt=>{
  const {site,events}=rt, clear=site.light.hazeDistance
  levels(rt,{capitals:180})
  const stop=await preview(rt,[9.2,15,17.8])
  const dark=night(rt,{lamps})
  let high=230, returns=0, fog=0, returning=false
  const off=events.on('tick',({seconds})=>{
    const sim=window.dreamlands?.game?.sim
    if(!sim) return
    const [x,,z]=frameToLocal(site,sim.position.toArray())
    const walking=sim.frame==='surface' && (sim.mode==='walk'||sim.mode==='run') && Math.abs(x)<232 && z<274 && z> -220
    if(walking) {
      if(returning && z<high-17) { returning=false; high=z }
      high=returning?Math.max(high,z):Math.min(high,z)
      if(!returning && high<202 && z>high+9) {
        returning=true
        returns++
        high=z
        events.emit('event',{site:site.id,name:'forgetting'})
      }
    } else { high=230; returning=false }
    // Contract the visible horizon on each return. The boards emerge at the waterline.
    const veil=returning ? MathUtils.smoothstep(273-z,0,40)*Math.min(1,.34+returns*.18) : 0
    fog=MathUtils.damp(fog,veil,1.4,seconds)
    site.light.hazeDistance=1/(1/clear+fog/22)
  })
  return ()=>{dark();off();stop();site.light.hazeDistance=clear}
}
