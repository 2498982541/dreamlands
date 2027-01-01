import { attachLife } from '../../life/index.ts'
import type { Attach } from '../../core/site.ts'
import { live, flame } from '../_kit-wayside/live.ts'
const lights=live({fires:[flame([-1.76,2.53,-1.82]),flame([1.76,2.53,-1.82])]})
export const attach:Attach=async rt=>{
  const stop=await lights(rt)
  const cats=await attachLife(rt,[{kind:'cat-black',action:'watch',path:[[-1.36,.15,-.22]],yaw:1.72},
    {kind:'cat-grey',action:'sit',path:[[2.21,0,3.42]],yaw:-2.48}])
  return ()=>{cats();stop()}
}
