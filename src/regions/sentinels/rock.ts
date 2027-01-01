import { FrontSide, type IUniform } from 'three'
import type { MaterialFactory } from '../../render/material.ts'
import { rockGLSL } from '../../render/look.ts'
import { materials } from '../../render/material-layout.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { origin } from './range.ts'

const strata=materials.strata.layer, granite=materials.granite.layer
const bank=`
  in vec3 rock;
  uniform float uGlow, uDrift;
  in float buried;
  bool clipped(){ return buried>64.; }
`

// From Vornai and the house of the worm one sees the back of the range in the full sun.
// There it stays black, and only the snow on its ledges is white.
const back='float kaarAt(vec3 eye) { return 1.-smoothstep(700.,1500.,distance(eye.xz,vec2(-3248.,-5880.))); }'
// Streamed ridge LODs share the loader's coverage and depth programs.
export const crest=realmGLSL+rockGLSL+`
  uniform vec3 uWorldEye;
  ${back}
  vec3 surface() {
    settle();
    vec3 g=normalize(vNormal), N=g*mat3(viewMatrix), lean;
    vec3 near=vView*mat3(viewMatrix), p=near+uWorldEye;
    px=dFdx(near); py=dFdy(near);
    float fold=fleck(p.xz*.0061+p.y*.004);
    vec3 bed=vec3(p.x,p.y+.32*p.z+.13*p.x+31.*fold,p.z);
    Matter m=cragAt(${strata},${granite},bed,N,.8*smoothstep(.42,.66,fold),lean);
    m.colour*=.75;
    vec3 n=normalize(g+mat3(viewMatrix)*lean*1.5);
    m.cavity*=mix(.5,1.,smoothstep(-.35,.15,vCurvature));
    float kaar=kaarAt(uWorldEye);
    if(kaar>0.) {
      float lying=smoothstep(.52,.72,(n*mat3(viewMatrix)).y+.30*(fleck(p.xz*.031)-.5)+.25*(.7-m.cavity));
      m.colour*=1.-kaar*mix(.86,.30,lying);
    }
    vec3 c=lightUp(m,n,g,normalize(vFlow),vec2(p.x-.39*p.z,p.y+.32*p.z+.13*p.x));
    return vec3(.0014)+c*exp(-length(vView)*.00019);
  }`
export function mountain(glow:IUniform,drift:IUniform,stride:IUniform,eye:IUniform):MaterialFactory {
  return ({uniforms,textures})=>{
    uniforms.uScree={value:textures.get('scree/0/0')}
    uniforms.uGlow=glow
    uniforms.uDrift=drift
    uniforms.uEye=eye
    uniforms.uStride=stride
    return {
      side:FrontSide,discard:bank,
      vertex:`
        uniform vec2 uStride;
        out vec3 rock;
        out float buried;
        uniform sampler2D uScree;
        uniform vec3 uEye;
        void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
          rock=p;
          // Continue the seated carving into scree where the spur cuts the base.
          p.y-=(1.-uStride.x)*(1.-smoothstep(0.,13.,p.y))*(27.+4.*sin(p.x*.31+p.z*.62));
          float leg=(1.-smoothstep(12.,57.,p.y))*tanh(p.x*.3);
          float palm=(1.-smoothstep(-19.,-11.,p.x))*smoothstep(42.,69.,p.y);
          p.z+=uStride.x*(leg*uStride.y*23.+smoothstep(42.,80.,p.y)*10.+palm*21.);
          p.y+=uStride.x*(smoothstep(4.,50.,p.y)*39.+max(leg*uStride.y,0.)*12.-palm*34.);
          vec3 q=(modelMatrix*vec4(p,1.)).xyz+uEye;
          vec2 cell=vec2(q.x+3664.,1000.-q.z)/16.;
          buried=texture(uScree,(cell+.5)/vec2(337.,113.)).r*1530.-600.-q.y;
        }`,
      surface:`${realmGLSL}
        ${back}
        uniform vec3 uEye;
        uniform vec2 uStride;
        float vapour(vec2 q) {
          return .5*fleck(q)+.28*fleck(q*2.21)+.15*fleck(q*4.31)+.07*fleck(q*10.5);
        }
        vec4 mist(vec3 p) {
          vec2 q=vec2((p.x+.49*p.z)*.0037-uDrift*.022,p.y*.011);
          q+=.93*vec2(vapour(q),vapour(q+vec2(1,5)));
          q.y+=.28*sin(q.x*3.+q.y)+.13*sin(q.x*7.-2.*q.y);
          float mass=vapour(q);
          float h=q.y+.44*mass+.18*sin(5.*q.x+q.y)+.12*fleck(q*5.);
          float wisps=fleck(vec2(q.x*5.,h*44.));
          float veil=smoothstep(.34,.74,mass);
          return vec4((.007+mix(vec3(.24,.25,.23),vec3(dot(uHorizon,vec3(.3,.6,.1))),.42)*pow(mass,2.2))*(.91+.3*sin(h*9.))*(.31+1.3*wisps),veil);
        }
        vec3 surface(){
          vec3 n=normalize(vNormal);
          vec3 p=uEye+transpose(mat3(viewMatrix))*vView;
          vec4 fog=mist(p);
          settle();
          float shadow=1.-uStride.x*.84;
          // The figures are cut from one mountain: chisel marks near by, beds and
          // cracks from afar, and the clouds light only what looks up.
          float far=clamp(log2(max(1.,length(vView)/90.)),0.,5.), broad=exp2(floor(far));
          Matter m=matter(${materials.onyx.layer},vChart/broad), wide=matter(${granite},vChart/(broad*3.));
          m.colour=mix(m.colour,wide.colour,.55)*(.5+.5*vTone);
          m.normal=normalize(m.normal+1.1*vec3(wide.normal.xy,0.));
          m.height=mix(m.height,wide.height,.5);
          m.cavity=min(m.cavity,wide.cavity)*mix(.45,1.,smoothstep(-.30,.12,vCurvature));
          vec3 up=viewMatrix[1].xyz;
          float kaar=kaarAt(uEye+vec3(${origin.map(v=>v.toFixed(1)).join()}));
          if(kaar>0.) m.colour*=1.-kaar*mix(.88,.35,smoothstep(.60,.80,dot(n,up)+.30*(m.height-.5)));
          float edge=pow(max(0.,1.-abs(dot(n,normalize(vView)))),3.);
          float ledge=smoothstep(.04,.41,vCurvature+.24*edge)*smoothstep(.1,.8,dot(n,up))*(1.-.7*kaar);
          lampLight=mix(uInks[1],2.*uHorizon,.34*uGlow)*(1.6*ledge+.9*edge*(.3+.7*max(0.,dot(n,up))))
            // Beside the cairn a rim is as wide as a house. Only its grain may catch the light there.
            *mix(.05+.30*smoothstep(.45,.8,m.height),1.,smoothstep(260.,1100.,length(vView)));
          vec3 lean=bumped(m,n,normalize(vFlow));
          vec3 stone=vec3(.0012,.0013,.0011)+lightUp(m,lean,n,normalize(vFlow),vChart/broad)*shadow*exp(-length(vView)*.00023);
          float high=smoothstep(90.,106.,rock.y+6.*sin(p.x*.014));
          float low=(1.-uGlow)*smoothstep(41.,88.,rock.y);
          float w=high*(.12+.43*fog.a)+low*(.06+.67*fog.a);
          return mix(stone, fog.rgb+.002,clamp(w,0.,1.));
        }`,
    }
  }
}
