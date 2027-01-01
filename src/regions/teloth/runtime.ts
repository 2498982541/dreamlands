import { attachGarden } from '../../render/extensions/flora.ts'
import { live } from '../_kit-west/live.ts'
import { blocks } from './site.ts'
import { night, type Ink } from '../_kit-west/night/index.ts'
import { west } from '../_kit-west/night/windows.ts'

// Work ends with the light and nobody in Teloth sings. One window is still lit, all night, and nobody says whose.
const tallow:Ink=[1.7,1.12,.46]
const [,m]=west(blocks.filter(b=>b.x===10&&b.z===10),'square')[0]

export const attach=live(blocks.filter((_,i)=>i%3===0).map(({x,z,a})=>({
  kind:'merchant',action:'sweep',yaw:a+Math.PI,path:[[x+3*Math.cos(a),0,z+5.77*Math.cos(a)]],
})),async rt=>{ attachGarden(rt); return night(rt,{
  panes:[{m,ink:tallow,late:0,bars:[2,3]}],lamps:[{at:[8.2,5.2,15.2],as:'glow',ink:tallow,power:1.3,reach:12}]}) })
