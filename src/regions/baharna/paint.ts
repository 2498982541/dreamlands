import { DoubleSide, FrontSide } from 'three'
import type { MaterialFactory } from '../../render/material.ts'
import { materials } from '../../render/material-layout.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { port } from './plan.ts'

const common=`
${realmGLSL}
uniform float uTime;
uniform sampler2D uLights;
uniform vec3 uWorldEye,uDay;
const mat2 turn=mat2(${Math.cos(port.yaw)},${Math.sin(port.yaw)},${-Math.sin(port.yaw)},${Math.cos(port.yaw)});
vec3 local(vec3 p) {
  vec2 uv=turn*(p.xz-vec2(${port.origin[0]},${port.origin[2]}));
  return vec3(uv.x,p.y,uv.y);
}
float dusk() {
  float hour=mod(uTime/3600.,24.);
  return 1.-smoothstep(4.75,6.6,hour)*(1.-smoothstep(16.9,19.4,hour));
}
vec3 honey(float u) {
  return mix(vec3(1.,.176,.034),vec3(1.,.681,.24),u);
}
`

const paint=`
${common}
uniform sampler2D uLamps,uNoise;
vec4 bristle(vec2 q) {
  return texture(uNoise,q/128.);
}
float pool(vec3 p) {
  vec2 q=clamp((p.xz+vec2(167.,158.))*vec2(1.45,1.06),vec2(.1),vec2(497.9));
  ivec2 i=ivec2(q);
  vec4 a=mix(mix(texelFetch(uLamps,i,0),texelFetch(uLamps,i+ivec2(1,0),0),fract(q.x)),
    mix(texelFetch(uLamps,i+ivec2(0,1),0),texelFetch(uLamps,i+1,0),fract(q.x)),fract(q.y));
  return a.r*exp(-max(0.,abs(p.y-80.*a.g)-2.95)*.62);
}
// Metres above the terrace this wall stands on. They rise by eleven.
float standing(float y) { return y<1.2 ? max(0.,y-.2) : mod(y-1.25,11.); }

vec3 surface() {
  settle();
  vec3 g=normalize(vNormal)*(gl_FrontFacing?1.:-1.), t=normalize(vFlow);
  vec3 p=local(uWorldEye+vView*mat3(viewMatrix));
  float night=dusk(), d=length(vView);
  vec2 q=vChart;
  float h=vUv.y+.0001;
  int kind=int(h/32.);
  vec2 wall=vec2(vUv.x,h-float(kind)*32.);
  vec2 pane=fract(wall)-vec2(.5,.49);
  vec2 w=max(vec2(.0015),min(vec2(.5),fwidth(wall)));
  float lamp=pool(p);
  float tunnel=1.-smoothstep(4.,20.,p.y);
  float cut=min(abs(p.x+36.)+max(0.,p.z-118.)+max(0.,66.-p.z),
    min(abs(length(p.xz-vec2(-68.,66.))-32.)+max(0.,p.z-66.)+max(0.,-68.-p.x),
        abs(p.z-34.)+max(0.,p.x+68.)+max(0.,-146.-p.x)));
  tunnel*=1.-smoothstep(13.,16.,cut);
  float air=exp(-d/uHazeDistance);

  if(kind==5 || kind==7) {
    // The flame stands behind thick yellow glass, brightest at its heart.
    float v=kind==7 ? bristle(q*.8+vec2(uTime*.048,0.)).r : .35+.65*pow(max(0.,dot(g,-normalize(vView))),1.4);
    vec3 fire=mix(vec3(1.02,.34,.05),vec3(2.5,1.60,.62),v)*(.90+.10*sin(uTime*.26+q.y*2.7));
    return mix(uHorizon*.74,fire*mix(.74,1.25,night),air);
  }

  int layer=int(uMatter[vMatter]);
  vec2 bed=q/uStretch[vMatter];
  bool tread=kind==8;
  // Every tread is a stone of its own.
  if(tread) bed.x+=7.3*floor(p.y*5.55+.2);
  Matter m;
  if(layer<0) m=Matter(vColour,.5,vec3(0.,0.,1.),.7,1.);
  else {
    m=matter(layer,bed);
    bool plaster=kind==3 || kind==4;
    m.colour=dyed(m.colour,meanOf(layer),vColour,plaster ? .62 : tread ? .30 : .16);
    if(kind==2) {
      // Trodden ways are pale, the rest keeps the grime of the port.
      float dirt=fleck(p.xz*.23)*.55+fleck(p.xz*.9+3.)*.3+fleck(p.xz*3.1)*.15;
      m.colour*=mix(vec3(.50,.48,.52),vec3(1.10,1.04,.98),smoothstep(.25,.62,dirt));
      m.colour=mix(vec3(grey(m.colour))*vec3(1.05,.95,.95),m.colour,.78);
    }
    m.colour*=mix(.72,1.,vTone);
    if(plaster) {
      // Where the render has fallen the porphyry of the hill looks out.
      float worn=.6*fleck(q*.33+vTone*61.)+.3*fleck(q*1.3)+.22*m.height+.28*exp(-1.1*standing(p.y));
      float bare=smoothstep(.72,.75,worn);
      if(bare>0.) {
        Matter under=matter(${materials.porphyry.layer},q/1.4);
        under.colour*=.86;
        m=Matter(mix(m.colour,under.colour,bare),m.height,normalize(mix(m.normal,under.normal,bare)),
          mix(m.rough,under.rough,bare),mix(m.cavity,under.cavity*(1.-.6*(1.-smoothstep(.75,.79,worn))),bare));
      }
    }
  }

  if(kind==11) {
    float e=min(wall.x,1.-wall.x), gap=max(.022,1.3*w.x);
    float joint=1.-smoothstep(gap*.4,gap,e+.012*(m.height-.5));
    float seam=joint*(1.-smoothstep(.10,.3,w.x));
    m.colour*=(1.-.72*seam)*(1.+.16*(1.-smoothstep(gap,gap*3.,e))*(1.-seam));
    m.cavity*=1.-.7*seam;
  }

  float glass=0.,frame=0.;
  vec3 glow=vec3(0.);
  if(kind==10) {
    // A warehouse gate: planks and iron bands below, a dark fanlight above.
    vec3 seed=pigment(vec2(floor(wall.x),vTone*51.));
    vec2 a=vec2(pane.x,(wall.y-.504)*1.56);
    float arch=length(vec2(a.x,max(a.y,0.)))-.333;
    float aa=.002+max(w.x,w.y*1.5)*.61;
    float inside=1.-smoothstep(-aa,aa,arch);
    float fan=smoothstep(-.06-aa,-.06+aa,a.y);
    if(inside>0.) {
      Matter leaf=matter(${materials.oak.layer},q*vec2(1.,1.)/1.15);
      leaf.colour*=vec3(.50,.40,.42);
      float band=min(abs(a.y+.10),min(abs(a.y+.36),abs(a.y+.62)));
      float strap=1.-smoothstep(.012,.016+aa,band);
      leaf.colour=mix(leaf.colour,vec3(.055,.045,.05),strap);
      leaf.rough=mix(leaf.rough,.42,strap);
      leaf.cavity*=mix(.45,1.,smoothstep(.0,.07,-arch));
      mossy=1.-inside;
      m.colour=mix(m.colour,leaf.colour,inside);
      m.normal=normalize(mix(m.normal,leaf.normal,inside));
      m.rough=mix(m.rough,leaf.rough,inside);
      m.cavity=mix(m.cavity,leaf.cavity,inside);
      vec2 bars=abs(fract(vec2(a.x*7.5,a.y*7.))-.5);
      float grid=1.-smoothstep(.03,.05+4.*aa,min(bars.x,bars.y));
      glass=inside*fan*(1.-.9*grid);
      frame=inside*fan*grid;
      glow=honey(seed.y)*(.10+seed.x*.62)*night*smoothstep(.0,.08,-arch);
    }
  }
  if((kind==3 || kind==4) && !(kind==4 && wall.y<1. && wall.x<1.)) {
    vec2 id=floor(wall)+vec2(vTone*71.,vTone*127.);
    vec3 seed=pigment(id);
    float arch=max(length(vec2(pane.x,max(0.,pane.y-.132)*1.26))-.19,-.245-pane.y);
    float aa=.003+.56*max(w.x,w.y);
    float jamb=1.-smoothstep(.030-aa,.040+aa,arch);
    float inside=1.-smoothstep(-aa,aa,arch);
    // Oblique quarrels in lead, set back in the wall.
    vec2 lattice=vec2(pane.x*1.9+pane.y*2.,pane.x*1.9-pane.y*2.)*11.;
    vec2 e=abs(fract(lattice)-.5);
    float px=max(fwidth(lattice.x),fwidth(lattice.y));
    float lead=(1.-smoothstep(.04,.075+px,min(e.x,e.y)))*(1.-smoothstep(.12,.42,px));
    float open=smoothstep(seed.x*.74,seed.x*.74+.23,night+.02);
    float fire=(.18+2.2*seed.y*seed.y+.38*seed.z)*open;
    glow=honey(seed.z)*fire*(.96+.04*sin(seed.x*42.+uTime*.132))*(.75+.5*pigment(floor(lattice+.5)+id).x*(1.-smoothstep(.25,.7,px)));
    glass=inside*(1.-lead);
    frame=inside*lead+jamb*(1.-inside);
    m.colour=mix(m.colour,m.colour*vec3(.88,.80,.74),jamb*(1.-inside));
    m.cavity*=mix(1.,.35+.65*smoothstep(.0,.07,-arch),inside);
    // Rain draws the lime down from both ends of every sill.
    float sill=smoothstep(-.246,-.262,pane.y)*exp(9.*(pane.y+.25));
    float ends=exp(-240.*pow(abs(pane.x)-.17,2.))+.35*step(abs(pane.x),.2)*fleck(vec2(q.x*8.,q.y*.4));
    m.colour*=1.-.42*sill*ends;
    lampLight+=honey(seed.z)*fire*.22*exp(-7.*max(0.,arch));
  }

  // Hands, salt and sun keep doors, ironwork and pots bare of moss.
  if(layer==${materials.oak.layer} || layer==${materials.iron.layer} || layer==${materials.terracotta.layer}) mossy=0.;
  vec3 n=bumped(m,g,t);
  aged(m,n,g,p,abs(dot(g,viewMatrix[1].xyz))<.5 ? standing(p.y) : 99.);
  if(kind==2 && p.y<1.5) {
    // Rain and fish water stand in the hollows of the quay.
    float low=fleck(p.xz*.37)*.62+fleck(p.xz*1.1+7.)*.38;
    wetness=max(wetness,smoothstep(.56,.69,low+.10*(m.cavity-.5))*smoothstep(.5,.9,m.cavity));
  }
  lampLight+=lamp*vec3(1.05,.42,.12)*(.10+1.5*night+tunnel*1.1)*(.35+.65*max(0.,dot(g,viewMatrix[1].xyz))+.25);
  if(tunnel>0.) lampLight/=1.-tunnel*.91;
  if(glass<1.) n=bumped(m,g,t); else n=g;
  vec3 rgb=lightUp(m,n,g,t,q)*(1.-tunnel*.91);
  // While the sun goes down the west side of every block burns, its lee turns blue, and
  // the harbour lies in the shadow of the earth before the high streets do.
  float late=uDay.y*smoothstep(-.10,.04,uSolar.y)*(1.-smoothstep(.22,.45,uSolar.y))*(1.-tunnel);
  if(late>0.) {
    vec3 west=mat3(viewMatrix)*normalize(vec3(uSolar.x,.12,uSolar.z));
    float turned=dot(n,west), gold=smoothstep(-.25,.95,turned);
    rgb*=mix(vec3(1.),mix(vec3(.60,.64,.90),vec3(1.16,1.02,.88),gold)*mix(.80,1.06,smoothstep(2.,62.,p.y)),late);
    rgb+=m.colour*vec3(.95,.37,.13)*gold*gold*occlusion()*late*mix(.10,.42,smoothstep(0.,48.,p.y));
  }
  if(glass+frame>0.) {
    vec3 mirror=reflect(normalize(vView),g);
    float graze=pow(1.-max(0.,dot(g,-normalize(vView))),4.);
    vec3 dark=vec3(.010,.017,.021)+uHorizon*(.022+.20*graze)*occlusion()*(.4+.6*smoothstep(-.2,.6,dot(mirror,viewMatrix[1].xyz)));
    rgb=mix(rgb,vec3(.016,.015,.017)+.05*uAmbient,frame*step(.001,glass+frame)*.85);
    rgb=mix(rgb,dark*mix(.5,1.,m.cavity)+glow,glass);
  }
  return mix(uHorizon*.74,rgb,air);
}`

// Intersect the reflected viewing ray with the successive fronts. Break the
// reflected image into long pieces with the same swell at every viewing angle.
const sea=`
${common}
uniform highp sampler2D uNoise;
vec4 water(vec2 p) { return texture(uNoise,p/vec2(textureSize(uNoise,0))); }
vec4 elevation(vec2 p) {
  vec2 q=clamp(p*vec2(500.,200.),vec2(.0),vec2(498.,198.));
  ivec2 i=ivec2(q);
  return mix(mix(texelFetch(uLights,i,0),texelFetch(uLights,i+ivec2(1,0),0),fract(q.x)),
    mix(texelFetch(uLights,i+ivec2(0,1),0),texelFetch(uLights,i+1,0),fract(q.x)),fract(q.y));
}
float shoreFade;
float castFire(vec3 p,vec3 ray,vec3 pos,float wave) {
  vec2 line=pos.xz-p.xz;
  float along=dot(ray.xz,line);
  float side=length(line-ray.xz*along);
  float drift=abs(along*ray.y-pos.y);
  return smoothstep(0.,6.,along)*exp(-.14*side*side-.067*drift)*(.25+wave*wave*3.);
}
vec3 surface() {
  vec3 origin=local(uWorldEye);
  vec3 p=local(uWorldEye+vView*mat3(viewMatrix));
  vec2 gaze=normalize(p.xz-origin.xz);
  float rim=max(p.z-419.,abs(p.x)-94.-.17*(p.z-148.));
  rim*=smoothstep(117.,158.,p.z);
  shoreFade=1.-smoothstep(0.,37.,rim);
  float up=(origin.y-p.y)/max(.01,length(p.xz-origin.xz));
  float time=uTime/32.;
  vec2 u=vec2(p.x+.3*p.z,p.z-.15*p.x);
  vec4 roll=water(u*vec2(.25,.86)+vec2(.12,.14)*time);
  vec4 a=water(u*vec2(1.4,5.8)+time*vec2(-.23,.31)+roll.xy);
  vec4 b=filteredNoise(uNoise,u*vec2(2.6,10.)+.81*a.gr-time*vec2(.16,.53));
  vec2 wave=roll.rg*.35+a.xy*.86+b.zw*.56-.885;
  float r=length(vView),night=dusk();
  vec3 ray=vec3(normalize(gaze+wave*.036),0.).xzy;
  ray.y=up*(1.+wave.y*.7)+.061*wave.y;
  float sparkle=smoothstep(.56,.79,a.z*.42+b.y*.58);
  vec3 blue=mix(vec3(.003,.006,.053),vec3(.009,.045,.189),.37+wave.x);
  vec3 day=mix(vec3(.012,.10,.26),vec3(.026,.34,.45),roll.r+.63*wave.x);
  vec3 rgb=mix(day,blue,night)+sparkle*vec3(.25,.41,.69)*(.85-.67*night);
  float inside=(1.-smoothstep(113.,127.,p.z))*smoothstep(-151.,-137.,p.x);
  rgb*=(1.-.87*inside)*mix(.48,1.,sunlit(vView,viewMatrix[1].xyz));
  float dots=smoothstep(.69,.9,.67*a.y+.33*roll.x);
  rgb+=dots*vec3(.36,.66,.94)*night*(1.-inside)*(.43+sparkle);
  float window=0.;
  for(int i=0;i<3;i++) {
    float dist=(p.z-(123.-float(i)*92.))/max(.01,-ray.z);
    vec2 hit=p.xy+dist*ray.xy;
    vec2 tex=vec2((hit.x+150.)/300.,(hit.y+3.)/118.);
    vec4 chart=elevation(tex);
    if(dist>0. && ray.z<-.01 && min(tex.x,tex.y)>0. && max(tex.x,tex.y)<1.) window+=chart[i];
  }
  float fires=castFire(p,ray,vec3(91.,40.,280.),wave.x)+castFire(p,ray,vec3(-91.,33.,237.),wave.x);
  float dash=smoothstep(.24,.71,a.y+.4*wave.x);
  float streak=window*(.4+dash*2.73)*night*(1.-inside);
  rgb+=honey(.13+.79*roll.r)*(streak+fires*(.4+dash*1.46));
  rgb+=honey(.54)*inside*(.045+.14*dash)*pow(max(0.,a.x+.34*b.y),4.);
  return mix(uHorizon,rgb,exp(-r/uHazeDistance));
}`

export const paintCity:MaterialFactory=({uniforms,textures,object})=>{
  uniforms.uLamps={value:textures.get('lamps/0/0')}
  uniforms.uLights={value:textures.get('elevation/0/0')}
  const seaView=object.name==='still-water'
  return {side:object.name==='houses'?FrontSide:DoubleSide,vertex:'void deform(inout vec3 p,inout vec3 n,inout vec3 t){}',
    discard:'bool clipped(){return false;}',surface:seaView?sea:paint,alpha:seaView?'shoreFade':undefined}
}
