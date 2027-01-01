import type { Attach } from '../../core/site.ts'
import { cliffs } from '../_kit-rock/cliff.ts'
import { air } from '../olathoe/air.ts'
import { spindrift } from '../olathoe/frost.ts'

export const attach:Attach=async rt=>{
  const [ground,bank,cliff]=await Promise.all([air(rt,675),spindrift(rt,false),cliffs(rt,'throat')])
  const off=rt.events.on('tick',({seconds})=>{bank.march.value+=.016*seconds})
  return ()=>{off();bank.dispose();ground();cliff()}
}
