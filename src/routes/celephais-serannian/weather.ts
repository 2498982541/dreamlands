import { Color, Group, MathUtils, Vector3 } from 'three'
import type { Passage } from '../path.ts'
import { Shapes } from '../../travel/shapes.ts'
import type { FrameUniforms } from '../../render/uniforms.ts'
import { cloud, docks } from '../../terrain/decks.ts'
import { site } from '../../regions/serannian/site.ts'
import { mist, sunshine } from '../../vehicles/water.ts'

const skyColour=new Color()
const {light}=site
const angle=(light.time.mode==='fixed' ? light.time.hour-6 : 0)*Math.PI/12
const dawn=new Vector3(Math.cos(angle),Math.sin(angle),.45).normalize()
const port=docks.get('celephais')!

export function seaAir(u:FrameUniforms,sailing:boolean) {
  const {x,y:height,z}=u.uWorldEye.value
  const distance=Math.min(Math.hypot(x-port.x,z-port.z,height),
    Math.hypot(x-cloud[0],height-cloud[1],z-cloud[2]))
  const local=sailing ? 1 : 1-MathUtils.smoothstep(distance,300,550)
  if (!local) return
  const glow=local*Math.max(MathUtils.smoothstep(height,65,2050),sailing ? sunshine.value : 0)
  const high=MathUtils.smoothstep(height,480,3100)
  // The coast, its rivers and its towns stay clear all the way down.
  const air=2600+12400*high+12000*MathUtils.smoothstep(height,5000,8000)
  // Seen from the keel the land keeps its drawing and colour: the haze thins as she climbs off it.
  const near=MathUtils.lerp(u.uHazeDistance.value,air,glow)
  u.uHazeDistance.value=MathUtils.lerp(MathUtils.lerp(near,Math.max(near,14000),MathUtils.smoothstep(height,6,100)),213,mist.value.x)
  u.uHorizon.value.lerp(skyColour.setHex(light.horizon),glow)
  u.uAmbient.value.lerp(skyColour.setHex(light.ambient),glow)
  u.uDirect.value.lerp(skyColour.setHex(light.direct),glow)
  u.uSun.value.lerp(dawn,glow).normalize()
  u.uSolar.value.lerp(dawn,glow).normalize()
  u.uDay.value.x+=(1-u.uDay.value.x)*glow
  u.uDay.value.y*=1-glow
}

export function crossing(route: Passage) {
  const root = new Group()
  const climb = route.segments[1]
  const guide = new Shapes()
  const [a,b,c]=climb.exit.position
  for (const side of [-1,1]) {
    const u=a+side*7
    guide.rod(0xe18d66,[u,b,c+18],[u,b+5.1,c+18],.57,.23,12)
    guide.oval(0xffb339,[u,b+5.38,c+18],[.47,.85,.47],12)
    guide.rod(0xffc54a,[u,b+5.72,c+18],[u,b+7.4,c+18],.19,.016)
    guide.grid(12,2,0xe84642,(t,v)=>[u+t*3.3,b+4.8+.62*v+.24*Math.sin(6*t),c+18+.36*Math.sin(8*t)])
  }
  root.add(guide.mesh('sky-quay'))
  return root
}
