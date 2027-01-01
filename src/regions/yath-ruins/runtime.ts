import { DoubleSide } from 'three'
import type { Attach } from '../../core/site.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import { mount, sheet } from '../_kit-baharna/use.ts'
import { origin } from './plan.ts'

const surface=`
${realmGLSL}
uniform vec3 uDay;
uniform float uTime;
vec3 surface() {
  vec3 p=worldAt()-vec3(${origin.join(',')});
  vec3 n=normalize(vNormal)*(gl_FrontFacing?1.:-1.);
  int k=int(vUv.y/32.+.01);
  vec2 uv=k==6?p.xz:vChart;
  vec3 c=worked(n,normalize(vFlow),uv,vTone,vColour);
  if(k==4 || k==5) {
    float wet=fleck(p.xz*vec2(2.48,4.6)+vec2(.1,.46)*uTime/30.);
    c+=vec3(.09,.36,.65)*wet*(k==5?.72:.12);
  }
  // Wet clay picks up the same faint cold light as the marks in the mud.
  float moon=(1.-uDay.x)*(1.-smoothstep(3.,12.,length(p-vec3(11.,7.,0.))));
  c+=vec3(.021,.037,.061)*moon*(.47+.53*abs(n.y));
  float stair=smoothstep(12.,32.,p.x)*(1.-smoothstep(4.,5.7,abs(p.z)))*(1.-smoothstep(9.,13.,p.y));
  return aired(c)*(1.-stair*.998);
}`

const breath=`
uniform float uTime;
void deform(inout vec3 p,inout vec3 n,inout vec3 t){
  float a=sin(uTime*.082);
  p.y+=.018*a*smoothstep(.63,1.47,p.y);
  p.x+=.027*a*smoothstep(.86,1.76,p.y);
}`
// At night the skin hangs loose over the ribs, collapsed against the ground.
const hide=`void deform(inout vec3 p,inout vec3 n,inout vec3 t){
  float hollow=smoothstep(.2,.52,p.x)*(1.-smoothstep(.71,1.21,abs(p.z)));
  p.y*=.47-.23*hollow+.032*sin(36.*p.z);
  n.y*=2.;
}`
export const attach:Attach=async rt=>{
  await mount(rt,({object})=>({
    side:DoubleSide,vertex:object.name==='stand'?breath:object.name==='fallen'?hide:'void deform(inout vec3 p,inout vec3 n,inout vec3 t){}',
    discard:'bool clipped(){return false;}',surface,
  }),{'lost-courses':113,sherds:48})
  const parts=(names:string[])=>names.map(name=>rt.root.getObjectByName(name)!)
  const ground=parts(['shore','descending'])
  const day=parts(['rope','stand']),night=parts(['webbed-prints','loose-rope','fallen'])
  const preview=sheet(rt,[22,15,22,11])
  let awake=true
  const off=rt.events.on('tick',({clock})=>{ awake=clock.hour>=5.5 && clock.hour<19.5 })
  const levels=beforePlants(rt.gpu,({eye})=>{
    const d=Math.hypot(eye[0]-origin[0],eye[1],eye[2]-origin[2])
    for(const mesh of ground) mesh.visible=d<425
    for(const mesh of day) mesh.visible=awake && d<175
    for(const mesh of night) mesh.visible=!awake && d<175
  })
  return ()=>{ levels(); off(); preview?.() }
}
