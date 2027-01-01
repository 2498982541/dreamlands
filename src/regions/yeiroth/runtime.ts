import { live,watch } from '../_kit-middle/live.ts'
import { smooth } from '../_kit-middle/plan.ts'

export const attach=live([],async rt=>{
  const town=['mirage-limestone','mirage-wall-limestone'].map(n=>rt.root.getObjectByName(n)!)
  return watch(rt,(x,y,z)=>{
    const lift=smooth((y-39.99)/.17)*smooth((3.84-Math.abs(x))/.6)*smooth((-z-66)/.75)
    for(const part of town) {
      part.visible=lift>0
      part.scale.y=lift
    }
  })
})
