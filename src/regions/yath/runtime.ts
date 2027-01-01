import { DoubleSide } from 'three'
import type { Attach } from '../../core/site.ts'
import { attachGarden } from '../../render/extensions/flora.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { cliffs } from '../_kit-rock/cliff.ts'
import { reach } from '../hatheg-kla/display.ts'
import { mount } from '../_kit-baharna/use.ts'

const water=`
${realmGLSL}
uniform float uTime;
uniform sampler2D uNoise;
uniform vec3 uDay;
in vec2 shore;
vec3 surface() {
  vec2 q=shore;
  float d=length(vView),t=uTime/30.;
  vec3 eye=normalize(vView)*mat3(viewMatrix);
  vec4 ripple=texture(uNoise,(q*vec2(1.2,2.9)+vec2(.12,-.47)*t)/128.);
  vec4 wave=texture(uNoise,(q*vec2(.084,.33)+.23*ripple.ba+.08*t)/128.);
  float swell=.018*wave.x+.009*ripple.r;
  float sky=pow(1.-abs(eye.y),4.);
  float glint=pow(max(0.,dot(reflect(eye,normalize(vec3(.19*ripple.r-.1,1.,swell*5.-.068))),uSun)),87.);
  float mark=family(q.y+.33*q.x+wave.b*1.84+ripple.b*.14,.074+.14*wave.x,5.3);
  float silver=smoothstep(.49,.86,.51*wave.g+.49*ripple.a);
  vec3 blue=mix(vec3(.002,.008,.042),vec3(.036,.184,.57),mark*(.4+silver));
  blue+=sky*vec3(.04,.18,.38)*silver;
  vec3 day=mix(vec3(.022,.135,.31),vec3(.034,.369,.36),ripple.b)*(.64+wave.r*.54);
  float light=sunlit(vView,viewMatrix[1].xyz);
  day*=mix(.48,1.,light);
  day+=uHorizon*sky*(.14+.4*silver)+uDirect*light*(glint+silver*mark*.26);
  return mix(uHorizon*.68,mix(blue,day,uDay.x),exp(-d/uHazeDistance));
}`
const land=`
${realmGLSL}
uniform vec3 uDay;
vec3 surface() {
  vec3 rgb=impasto(normalize(vNormal)*(gl_FrontFacing?1.:-1.),normalize(vFlow),vChart,vTone,vColour,1.);
  return vUv.y>31.?mix(vec3(1.,.48,.14),rgb,uDay.x):rgb;
}`
export const attach:Attach=async rt=>{
  attachGarden(rt)
  const shore=await cliffs(rt,'headlands')
  reach(rt,{'littoral-stone':65,'littoral-slab':196,'littoral-':520})
  await mount(rt,({object})=>({
    side:DoubleSide,discard:'bool clipped(){return false;}',
    vertex:'out vec2 shore;void deform(inout vec3 p,inout vec3 n,inout vec3 t){shore=p.xz;}',
    surface:object.name==='yath'?water:land,
  }),{'foliage-orange':201,'foliage-reeds':72})
  return shore
}
