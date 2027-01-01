import type { Attach } from '../../core/site.ts'
import { procession } from '../../creatures/yak/model.ts'
import { mount } from '../../creatures/yak/mount.ts'
import { ravens } from './ravens.ts'

export const attach:Attach=async rt=>{
  const flock=await ravens(rt,false)
  const animal=await (new URLSearchParams(location.search).has('shot') ? procession(rt,63) : mount(rt))
  return ()=>{flock();animal()}
}
