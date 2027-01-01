import { relief, rim, view } from '../_kit-rim/plan.ts'
import { smooth } from '../../terrain/field.ts'

export const site=rim('city-not-well',105,'wall-limestone',130,
  relief([-98,-98,98,98],28,'meadow',(x,z,base)=>{
    const r=Math.hypot(x,z*1.2)
    const terrace=-4*smooth((r-48)/18)
    // The channel turns along the south-west corner of the terrace.
    return terrace+(base-terrace)*smooth((Math.hypot(x,z-1.5)-57)/9)
  }),[
    view('shut',[-22,-1.5,62],[0,12,10],51),
    view('courts',[39,66,56],[0,8,0],56),
    view('broken',[7,2.2,36],[-5,6,25],62),
  ])

export const roofs=Array.from({length:16},(_,i)=>{
  const x=(i%4-1.5)*14,z=(Math.floor(i/4)-1.5)*10
  return {x,z,h:11.25+(i*13%7)*.71,rise:3.7+(i*7%4)*.91}
})
