import type { Attach } from '../../core/site.ts'
import { harbour,prism } from '../_kit-coast/prism.ts'
import { preview } from '../_kit-coast/display.ts'

export const attach:Attach=async rt=>{
  const stop=await preview(rt,[336,17.7])
  const remove=await prism(rt,'quartz')
  const close=await harbour(rt,'sona-nyl')
  return ()=>{stop();remove();close()}
}
