import { Color, MathUtils, Vector3 } from 'three'
import type { Attach } from '../../core/site.ts'
import { frameToLocal } from '../../core/coordinates.ts'
import { attachLife } from '../../life/index.ts'
import { attachGarden, beforePlants } from '../../render/extensions/flora.ts'
import { nearestFirst } from '../_kit-zakarion/order.ts'
import { mount } from '../_kit-baharna/use.ts'
import { murmur } from '../../audio/scene.ts'
import { paint } from './paint.ts'
import { population } from './people.ts'
import { crown, hall, poolHalf, pools, port } from './plan.ts'

const reach:Record<string,number>={knob:120,bollard:150,lamp:260,bench:150,jar:130,bale:130,ring:170,ivy:120,
  'library-case':150,'library-desk':90,'library-desk-small':80,'library-chair':90,'library-stool':60,
  'foliage-reeds':95,'foliage-rose':60}
// Here it is always the last hour before the lamps. The sun stands low over the southern shore.
const local=new Vector3(-.90,.30,.26).normalize()
const c=Math.cos(port.yaw), s=Math.sin(port.yaw)
const sun=new Vector3(c*local.x+s*local.z,local.y,-s*local.x+c*local.z)
const direct=new Color(0xffcf8c).multiplyScalar(1.08), ambient=new Color(0x9a9cc4), horizon=new Color(0xf2b06c)

export const attach:Attach=async rt=>{
  attachGarden(rt)
  await mount(rt,paint,reach)
  const sorted=nearestFirst(rt,/^(ground|basins|sunk|water|rose)$/)
  const off=beforePlants(rt.gpu,({eye,frame,uniforms:u})=>{
    if(frame!=='surface') return
    const [x,y,z]=frameToLocal(port,[eye[0],eye[1],eye[2]])
    const k=1-MathUtils.smoothstep(Math.hypot(x,y-crown,z),420,760)
    if(!k||eye[1]<0) return
    // Under the great roof the eye gets used to the dark.
    const within=MathUtils.smoothstep(hall.half+1-Math.abs(x),0,3)*MathUtils.smoothstep(hall.front+4-z,0,9)*MathUtils.smoothstep(z-hall.back,-1,6)*(y<crown+16?1:0)
    u.uDay.value.x=MathUtils.lerp(u.uDay.value.x,.70,k)
    u.uDay.value.y=MathUtils.lerp(u.uDay.value.y,.80,k)
    u.uSun.value.lerp(sun,k).normalize()
    u.uSolar.value.copy(u.uSun.value)
    u.uDirect.value.lerp(direct,k)
    u.uAmbient.value.lerp(ambient,k).multiplyScalar(1-.62*within)
    u.uHorizon.value.lerp(horizon,k)
  })
  const pages=await Promise.all([
    attachLife(rt,population()),
    murmur(rt,'sea-air',(x,z)=>.10*Math.max(0,1-Math.hypot(x,z+124)/52)),
    murmur(rt,'river',(x,z)=>{ let d=Infinity; for(const [a,b] of pools) d=Math.min(d,Math.hypot(Math.max(0,Math.abs(x)-poolHalf),Math.max(0,a-z,z-b))); return .05*Math.max(0,1-d/14) }),
  ])
  return ()=>{ off(); sorted(); pages.forEach(stop=>stop()) }
}
