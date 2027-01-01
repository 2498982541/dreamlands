import { plain } from '../../render/material.ts'
import { shade } from '../_kit-west/live.ts'
import { light, live } from '../_kit-rim/live.ts'

export const attach=live([],async rt=>{
  const lamps=await light(rt,'lantern-light')
  const ice=await shade(rt,'clear-ice',ctx=>({...plain(ctx),alpha:'.23'}))
  return ()=>{lamps();ice()}
})
