import { rim, view } from '../_kit-rim/plan.ts'
import { smooth } from '../../terrain/field.ts'

export const hill=(x:number,z:number)=>smooth((Math.abs(z)-5)/25)*(1.7*Math.cos(x*.113+z*z*.001)+2.2*Math.sin(z*z*.0016))
// Even the beds of shingle under the grass match across the wall.
function ground(x:number,z:number) {
  const way=Math.abs(x+1.25*Math.sin(.089*z))<2.4+.52*Math.cos(.28*z)
  return z<1.7 || way && z<52 ? 'road':'meadow'
}
export const site=rim('forbidden-lands',354,'wall-dryStone',196,
  {bounds:[-220,-164,220,164],feather:100,priority:18,sample(x,z){
    return {height:hill(x,z),ground:ground(x,Math.abs(z)),wetness:0,excluded:false}
  }},[
    view('divide',[1,hill(1,23)+2.4,23],[-6,2,0]),
    view('fold',[-48,59,13],[0,0,0],63),
    view('backward',[-2,2.1,-9],[2,1,1]),
  ])

site.matter={bank:'strata',wall:'dryStone',coping:'limestone',cairn:'granite','debris-':'granite'}
site.climate={damp:.51,moss:.48,dust:.14,soot:.12}
