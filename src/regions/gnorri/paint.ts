import { DoubleSide } from 'three'
import type { MaterialFactory } from '../../render/material.ts'
import { all, common, fixed, lightField } from '../ilek-vad/paint.ts'

const wet=`
${common}
${lightField}
vec3 surface(){
  vec3 p=place()+vec3(400.,0.,-100.);
  vec3 n=normalize(vNormal)*(gl_FrontFacing?1.:-1.);
  float up=dot(n,viewMatrix[1].xyz);
  vec2 q=vChart;
  float r=length(vView);
  int kind=int((vUv.y+.02)/32.);
  float t=uTime*.002;
  vec4 broad=dabble(vec2(.56,.36)*q);
  vec4 oil=dabble(vec2(1.12,6.1)*q+vec2(.78,.26)*broad.rg);
  vec3 c=vColour*vTone*(.41+.68*broad.g+.64*oil.r);
  float cut=seam(q.y*.57+.046*broad.a,.034);
  float edge=pow(max(0.,1.-abs(dot(n,normalize(vView)))),2.);
  float turn=dot(n,mat3(viewMatrix)*normalize(vec3(-.43,.74,-.21)));
  float wash=.22+.69*max(0.,turn);
  vec2 shaft=p.xz+vec2(.42,.31)*p.y;
  vec4 ray=dabble(shaft*vec2(.073,.12)+vec2(t*.38,.13));
  float beam=pow(ray.b*.6+oil.z*.14+.26*ray.r,3.);
  float caustic=1.-smoothstep(.0,.088,abs(dabble(shaft*.48+.46*ray.rb).r-.55));
  vec3 jade=vec3(.058,.49,.32);
  if(kind==10) return vec3(.007,.096,.099)*(.4+.58*ray.g+.31*oil.b+.34*beam)*smoothstep(-46.,-9.,p.y);
  // What stands in the sea goes up through its skin and is lost in the light there.
  bool under=uWorldEye.y<0.;
  float sunk=1.-smoothstep(-.7,.2,p.y), skin=under ? smoothstep(-6.5,-.4,p.y+1.1*(broad.g-.5)) : 0.;
  vec3 wet=c*(vec3(.43,.92,.87)*wash+vec3(.09,.31,.26)*edge)*(1.-cut*.53);
  wet+=jade*beam*(.43+.9*up)*(.85+.43*caustic);
  float light=lamp((p.xz+vec2(248.,161.))*1.21,p.y+40.);
  wet+=vec3(.83,.58,.12)*light*(.19+.56*max(0.,up)+.33*broad.a);
  wet*=.43+smoothstep(-36.,-6.,p.y);
  wet+=vec3(.026,.104,.104)*(.1+.65*edge);
  if(kind==8 || kind==9) {
    wet*=.48;
    wet+=vec3(.24,.63,.55)*edge*edge;
    if(kind==9) wet+=vec3(.91,.56,.126)*(.48+oil.b*.55);
  }
  vec3 rgb=mix(c*(vec3(.19,.11,.29)+max(0.,turn)*vec3(.47,.19,.1)),wet,sunk);
  if(kind==5) rgb=vec3(3.2,2.04,.7)*(.64+.67*oil.a);
  float fog=1.-exp(-r*.015);
  vec3 mist=vec3(.009,.129,.139)*(.38+ray.g*.64)+jade*beam*(.51+.78*caustic);
  vec3 far=mix(smoke(rgb,r),mix(rgb,mist,fog),sunk);
  return mix(far,vec3(.007,.056,.085)*(.75+.7*broad.g),.97*skin);
}`

// The normal ocean copy already holds all the opaque arches, before water absorption.
// Use it a second time only in the clear shoal, including the gallery's glazed floor.
const clear=`
${common}
uniform highp sampler2D uBehind;
uniform vec2 uResolution;
uniform int uLayer;
float opacity;
vec3 surface() {
  vec3 p=place()+vec3(400.,0.,-100.);
  vec2 coord=gl_FragCoord.xy/uResolution;
  vec3 v=normalize(vView);
  float slope=abs(dot(v,normalize(vNormal)));
  vec4 current=dabble(p.xz*vec2(.56,1.41)+uTime*.002);
  vec4 oil=dabble(p.xz*vec2(.29,.42)+.34*current.rg);
  float pane=step(1.,p.y);
  vec2 offset=(current.rg-.5)*vec2(.004,.006)*(1.-pane);
  vec4 depths=texture(uBehind,coord+offset);
  float cut=max(seam(vUv.x,.009),seam(vUv.y,.01));
  float lamp=max(0.,depths.r-.29);
  float d=length(vView);
  float fade=1.-smoothstep(138.,192.,length((p.xz+vec2(51.,-4.))*vec2(.91,1.24)));
  vec3 rgb=depths.rgb*vec3(.83,1.06,.94)+vec3(.004,.022,.028);
  rgb+=vec3(.02,.045,.071)*oil.g*(1.+pane);
  rgb+=vec3(.96,.75,.38)*min(1.,lamp)*.45;
  float bevel=seam(vUv.y*2.,.009)*.21+seam(vUv.x*4.,.008)*.18;
  rgb+=pane*mix(vec3(.018,.031,.057),vec3(.47,.39,.18),cut+bevel)*(.61+oil.r*.58);
  float clear=fade*smoothstep(.044,.38,slope)*.91;
  opacity=mix(clear,.94,pane);
  if(uLayer==0) {
    opacity=pane*(.13+.51*cut);
    rgb=vec3(.14,.32,.41);
  }
  if(uWorldEye.y<0.) {
    opacity=.94;
    rgb=vec3(.033,.27,.239)*(.29+current.b*.39+.65*oil.r);
  }
  return smoke(rgb,d);
}`

export const paint:MaterialFactory=({object,uniforms,textures})=>{
  uniforms.uLampMap={value:textures.get('lamplight/0/0')}
  const glass=object.name==='green-sea'||object.name==='glazing'
  return {side:DoubleSide,vertex:object.name.startsWith('gnorri')?`
    uniform float uTime;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t){
      float sweep=sin(uTime*.088+modelMatrix[3].x*.11+p.y);
      // The tail beats slowly, the beard drifts after it. The hands keep still for the light.
      float beat=uTime*.055+modelMatrix[3].x*.4;
      p.x+=.34*sin(beat+1.5*p.z)*smoothstep(-.3,-2.4,p.z);
      p.x+=.075*sin(beat*.8+3.*p.y)*smoothstep(2.3,1.2,p.y)*smoothstep(.35,.6,p.z)*(1.-smoothstep(.75,.95,p.z));
      p.y+=.05*sweep;
    }`:fixed,
    discard:all,surface:glass?clear:wet,alpha:glass?'opacity':undefined}
}
