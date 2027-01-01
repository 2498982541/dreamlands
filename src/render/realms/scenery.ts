import { DoubleSide, FrontSide } from 'three'
import type { MaterialFactory } from '../material.ts'
import { realmGLSL } from './index.ts'
import { country } from './country.ts'

// Silhouettes have flat faces and no baked charts. Project each facet on
// its broadest plane. Route meshes keep their own pigments and deformations.
const styles: Record<string, number> = {
  celephais: 1, serannian: 1, 'sunset-city': 1, inganok: 2, kadath: 3,
  ulthar: 6, 'enchanted-wood': 4, kled: 4, parg: 4, darkwood: 4, 'basalt-pillars': 5,
  sentinels: 5, 'giant-quarry': 5, 'dylath-leen': 7,
}

export const scenery: MaterialFactory = ({ object, uniforms }) => {
  const painted = object.geometry.hasAttribute('pigment')
  const point=painted ? 'p' : 'vLocal'
  const chart=painted && object.name!=='quays' ? 'vUv*2.8' :
    `a.y>.71 ? ${point}.xz : vec2(a.x>a.z ? ${point}.z : ${point}.x,${point}.y)`
  uniforms.uFinish = { value: painted ? -1 : styles[object.name] ?? 0 }
  return {
    side: painted ? DoubleSide : FrontSide,
    discard: 'bool clipped(){return false;}',
    vertex: `
      ${painted ? 'in vec3 pigment;' : 'out vec3 vLocal;'}
      void deform(inout vec3 p, inout vec3 n, inout vec3 t) {
        ${painted ? 'vColour=pigment;' : 'vLocal=p;'}
      }`,
    surface: `
      ${realmGLSL}
      ${country}
      ${painted ? '' : 'in vec3 vLocal;'}
      uniform int uFinish;
      uniform highp sampler2D uNoise;
      vec3 surface() {
        vec3 p = uWorldEye+vView*mat3(viewMatrix);
        vec3 n = normalize(vNormal);
        if (dot(n,vView)>0.) n=-n;
        vec3 N = n*mat3(viewMatrix);
        vec3 a = abs(N);
        vec2 uv = ${chart};
        vec4 mottling = filteredNoise(uNoise,uv*vec2(.12,.048));
        vec4 chisel = filteredNoise(uNoise,uv*vec2(.34,.21)+mottling.ba);
        if(uFinish==5 || uFinish==4) uv+=mottling.rg*5.8+chisel.gb;
        vec3 weights = realmAt(p.xz);
        float r = length(vView);
        float cut = printShare(weights.x);
        float roof = smoothstep(.1,.47,N.y);
        vec3 c = mix(vec3(.73,.5,.31),vec3(.41,.076,.041),roof);
        if (uFinish==1) c = mix(vec3(.94,.86,.81),mix(vec3(.025,.52,.59),vec3(1.,.58,.079),step(.77,roof)),roof);
        if (uFinish==4) c = vec3(.07,.32,.14);
        if (uFinish==5 || uFinish==7) c = vec3(.13,.108,.156);
        if (uFinish<0) c=vColour;
        float courses = smoothstep(.16,.76,mottling.g*.68+chisel.a*.32);
        c *= mix(vec3(.64,.62,.85),vec3(1.14,1.13,.93),courses);
        vec3 rgb = vec3(0.);
        {
          vec3 flow=normalize(vFlow);
          rgb+=(1.-cut)*oils(n,flow,uv,1.,c,false);
        }
        {
          float blue = uFinish==3 ? 1. : 0.;
          float side = dot(N,normalize(vec3(-.69,.48,.42)));
          float rim = pow(max(0.,1.-abs(dot(n,normalize(vView)))),3.);
          float key = pow(max(0.,side),4.);
          float value = ((.016+.15*rim+.14*roof)*occlusion()+.23*key*sunlit(vView,n))*(.12+1.27*courses);
          value*=smoothstep(.06,.69,mottling.b+.2*chisel.g);
          float rib = family(uv.x,.066,8.);
          float line = incision(uv.yx,value,vec3(3.71,.21,.9));
          vec3 ink = darkInk(p,blue);
          if (uFinish<0) ink=mix(ink,sqrt(max(c,vec3(0.))),.6);
          if (uFinish==2) ink=mix(ink,vec3(1.,.63,.16),roof);
          vec3 print = ink*(line+.074*rib*max(0.,side)*courses);
          float t=exp(-r/uHazeDistance);
          rgb += cut*(vec3(.0016)+mix(.029*ink,print,t));
        }
        if (uFinish==2 || uFinish==6 || uFinish==7) {
          float warm = uFinish==6 ? 1. : 0.;
          vec2 wall = uv/mix(vec2(5.6,8.2),vec2(3.6,3.8),warm);
          vec2 bay = fract(wall)-.5;
          float shutter=textureLod(uNoise,(floor(wall)+.5)/vec2(textureSize(uNoise,0)),0.).b;
          vec2 arch = vec2(abs(bay.x)*(2.5-1.48*warm),max(0.,bay.y-.08));
          float edge=max(length(arch)-.139,-bay.y-.26);
          float fade=bandwidth(wall*3.)*(1.-smoothstep(.04,.26,abs(N.y)));
          float w=.012+.5*fwidth(edge);
          float frame=1.-smoothstep(.031-w,.031+w,edge);
          float glass=1.-smoothstep(-.009-w,-.009+w,edge);
          vec3 trim=mix(vec3(.072,.061,.051),vec3(.24,.085,.025),warm)*(.38+courses);
          vec3 pane=vec3(.004,.008,.014)+vec3(.8,.32,.07)*smoothstep(.38,.85,shutter)*
            (1.-smoothstep(-.1,.1,uSolar.y))*mix(.14,1.,warm);
          float light=smoothstep(.08,.32,shutter+warm*.13);
          rgb=mix(rgb,mix(trim,pane,glass),frame*fade*light);
        }
        if (uLayer==1 && uRealm.x<1. && cut>0.) {
          float mist=(1.-uRealm.x)*cut*smoothstep(480.,2200.,r);
          rgb=mix(rgb,rgb*.63+uHorizon*vec3(.19,.32,.49),mist);
        }
        return rgb;
      }`,
  }
}
