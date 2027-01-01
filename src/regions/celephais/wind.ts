import type { MaterialContext, Description } from '../../render/material.ts'
import { materials } from '../../render/material-layout.ts'
import { paving } from './paving.ts'
import { cityClip } from '../../terrain/shader.ts'

const banner=`
  float f=clamp((p.x+.61)/1.31,0.,1.);
  float a=instanceMatrix[3].x+.26*uTime;
  p.z+=f*(.37*sin(a-6.*f)+.12*sin(2.*a-12.*f));
  p.y+=f*(.16*sin(a-4.*f)-.14);`
const crown=`
  float a=dot(instanceMatrix[3].xz,vec2(.024,.037))+.043*uTime;
  p.x+=max(0.,p.y-3.)*(.051*sin(a)+.028*cos(3.*a));`

// Half the rooms are awake, each with its own number of candles. A program
// of its own for the houses: on every wall of the city it cost a millisecond.
const windows=`
      if(uSolar.y<.06 && vColour.b>vColour.r*3. && vColour.b<.14) {
        vec3 p=uWorldEye+vView*mat3(viewMatrix);
        float awake=pigment(floor(p.xy/vec2(3.7,3.4))+floor(p.z/3.7)*vec2(7.,13.)).x;
        if(awake>.5) return vec3(1.9,.78,.16)*(awake-.32)*smoothstep(.06,-.04,uSolar.y);
      }`

const id=(name:keyof typeof materials)=>materials[name].layer
// The kit colours every part by its substance, and one mesh holds them all.
export const kinds=`
  int stuffOf(vec3 c) {
    float high=max(c.r,max(c.g,c.b)), low=min(c.r,min(c.g,c.b));
    if(low>.42*high && high>.22) return ${id('marble')};
    if(c.b>1.3*c.r && c.g>2.4*c.r) return c.b>.8*c.g ? ${id('turquoise')} : -1;
    if(c.b>1.5*c.r && c.b<.42) return ${id('polishedOnyx')};
    if(c.r>2.2*c.b && c.g>.26*c.r && c.g<.72*c.r) return c.r<.33 ? ${id('oak')} : ${id('bronze')};
    if(c.g>1.1*c.r) return -1;
    return ${id('canvas')};
  }`

// A banner, a lamp and the next statue share a program even before
// their cell enters the frustum. Both passes use the same displacement.
export function districtPaint({object,site,uniforms}:MaterialContext,base:Description) {
  const name=object.name
  uniforms.motion={value:name==='banner'?1:name==='ginkgo'?2:0}
  uniforms.bronze={value:/^(far-)?statue-/.test(name)}
  uniforms.cloth={value:/lighters|galley/.test(name)}
  uniforms.walked={value:name==='onyx'}
  uniforms.crown={value:name==='ginkgo'}
  uniforms.lamp={value:name.startsWith('lamp')?(site.id==='celephais-quays'?.21:.04):-2}
  base.discard=cityClip('surface')+(name==='ginkgo' ? `
    float leafAt(vec2 p) { vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      vec4 h=fract(sin(vec4(dot(i,vec2(12.9,78.2)),dot(i+vec2(1,0),vec2(12.9,78.2)),dot(i+vec2(0,1),vec2(12.9,78.2)),dot(i+1.,vec2(12.9,78.2))))*437.58);
      return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }
    bool clipped(){
      float px=length(fwidth(vChart));
      return cityHidden() || .6*leafAt(vChart*.42)+.4*leafAt(vChart*1.1+7.)<.31*(1.-smoothstep(.9,3.,px));
    }` : 'bool clipped(){return cityHidden();}')
  base.vertex=`
    uniform int motion;
    uniform float uTime;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t){
      #ifdef USE_INSTANCING
        #ifdef MOTION_PASS
          vec3 original=p;
          if(motion==1){${banner.replace('uTime','uPreviousTime')}}
          if(motion==2){${crown.replace('uTime','uPreviousTime')}}
          vec3 prior=p; p=original;
        #endif
        if(motion==1){${banner}}
        if(motion==2){${crown}}
        #ifdef MOTION_PASS
          velocity=mat3(modelMatrix)*mat3(instanceMatrix)*(prior-p);
        #endif
      #endif
    }`
  if(name==='terraces') return paving
  const home=name.includes('house-')
  return kinds+`
    uniform bool bronze,cloth,crown,walked;${home?'uniform vec3 uWorldEye;':''}
    uniform float lamp;
    vec3 surface() {
      vec3 n=normalize(vNormal);
      settle();
      vec3 c=vColour;
      int layer=bronze ? ${id('bronze')} : stuffOf(c);
      float share=layer==${id('bronze')} ? .75 : .9;
      bool glass=layer==${id('polishedOnyx')} && c.b<.12;
      if(layer==${id('polishedOnyx')}) c*=.62;
      if(bronze) c=vec3(.62,.34,.10);
      if(lamp>-1. && layer==${id('canvas')}) layer=-1;
      if(layer==${id('canvas')}) c*=.78;
      // The knife is for stone. Metal, glass and cloth keep their own faces.
      brush=layer==${id('marble')} ? 1. : layer==${id('turquoise')} ? .4 : layer==${id('oak')} ? .3 :
        layer==${id('polishedOnyx')} && !glass ? .6 : 0.;
      vec2 q=vChart;
      if(cloth) { layer=${id('canvas')}; c*=vec3(.74,.70,.62); brush=.45; breadth=2.4; }
      else if(crown) {
        // A crown is dabs of gold over dabs of green shade, not a gilded stone.
        layer=-1; breadth=2.2;
        Stroke dab=stroke(q);
        c=mix(vec3(.56,.27,.012),vec3(.23,.17,.018),dab.seed.x)*(.45+1.1*dab.seed.y)*(.6+.6*c.r);
        n=normalize(n*.25+viewMatrix[1].xyz*.6+1.5*vec3(dab.slope,0.));
        brush=0.;
      }
      else if(layer==${id('marble')}) {
        layer=${id('trim')};
        share=.85;
        c*=vec3(.86,.80,.73);
        vec3 up=viewMatrix[1].xyz, of;
        if(abs(dot(normalize(vFlow),up))>.7) q=q.yx;
        if(abs(dot(n,up))<.5) {
          float joint=coursed(q,vec2(1.5,.74),of);
          c*=(.86+.28*of.z)*mix(vec3(1.),vec3(.50,.45,.46),joint);
        }
      }
      vec3 above=viewMatrix[1].xyz;
      if(walked && dot(n,above)>.9) {
        // Onyx underfoot, a night sky slab by slab with a gold thread through it.
        vec3 of;
        float joint=coursed(q,vec2(1.9,1.05),of);
        c=mix(c*1.4,mix(vec3(.062,.056,.115),vec3(.165,.125,.19),of.z),.9)*(.75+.5*of.y)*(1.-.6*joint);
        vec2 v=mat2(.83,.56,-.56,.83)*q;
        float run=v.x*.23+1.7*fleck(v*.41)+.4*fleck(v*1.6)+.4*of.x;
        float pixel=fwidth(q.x)+fwidth(q.y), off=abs(fract(run)-.5)*pixel/max(1.e-5,fwidth(run));
        c=mix(c,vec3(.52,.36,.17),.55*(1.-smoothstep(.002,.010+pixel,off))*(1.-smoothstep(.02,.08,pixel)));
        layer=${id('trim')}; share=.95; brush=1.; breadth=1.8;
      }
      vec3 ink=wrought(n,normalize(vFlow),q,mix(1.,vTone,.6),c,layer,1.,share);
      if(layer==${id('bronze')}) {
        // Gilding gives back the sky above and the warm street below.
        vec3 eye=-normalize(vView), r=reflect(-eye,n);
        float high=smoothstep(-.35,.55,dot(r,viewMatrix[1].xyz));
        ink+=c*mix(uDirect*vec3(.22,.12,.05),uHorizon*.55,high)*(.22+.6*pow(1.-max(0.,dot(n,eye)),2.))*occlusion();
      }
      ink=aired(ink);
${home?windows:''}
      return uSolar.y<lamp && vColour.r>.8 && vColour.g>.51 ? vec3(6.,2.9,.74) : ink;
    }`
}
