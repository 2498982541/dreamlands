import type { Attach } from '../../core/site.ts'
import { attachLife } from '../../life/index.ts'
import { harbour,prism } from '../_kit-coast/prism.ts'
import { levels,preview } from '../_kit-coast/display.ts'

export const attach:Attach=async rt=>{
  levels(rt,{tiles:107,gilt:121,pagodas:705,'moon-pavilion':1220})
  const stop=await preview(rt,[336,14.4,17.8])
  const remove=await prism(rt,'crystal-arch')
  const close=await harbour(rt,'crystal-headlands')
  const people=await attachLife(rt,[
    {kind:'gardener',action:'walk',path:[[-1,60.105,-568],[-1,60.105,-641],[1,60.105,-641],[1,60.105,-568]],count:3},
    {kind:'noblewoman',action:'walk',path:[[1.5,8.105,404],[1.5,8.105,352],[-1.5,8.105,352],[-1.5,8.105,404]],count:2},
    {kind:'woman-with-jar',action:'stand',path:[[1.6,1.12,510]],yaw:2.7},
  ])
  return ()=>{people();remove();close();stop()}
}
