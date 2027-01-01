import { DoubleSide, type Texture, type Vector4 } from 'three'
import { stableId } from '../../core/random.ts'
import type { MaterialFactory } from '../../render/material.ts'
import { origin } from './plan.ts'

const kinds:Record<string,number>={
  'processional-way':1,'lantern-fish':2,'round-window':3,dolphins:4,wrack:5,algae:5,
  oriab:6,air:7,school:8,'temple-stairs':9,monolith:10,
}

const vertex=`
uniform int kind;
uniform float tide;
out vec3 local;
mat2 spin(float a) {
  float s=sin(a),c=cos(a);
  return mat2(c,s,-s,c);
}
void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
  local=p;
  if(kind==6) {
    float f=max(0.,-p.y);
    p.x+=.078*f*sin(1.13*tide-.7*f);
    p.z-=.044*f*(1.+cos(.86*tide+f));
  }
  #ifdef USE_INSTANCING
    vec3 seed=instanceMatrix[3].xyz;
    float size=length(instanceMatrix[0].xyz);
    float h=dot(seed.xz,vec2(.36,.71));
    if(kind==4) {
      float a=tide*.247+(seed.y>12.?-.27:seed.y>11.?2.4:-.59);
      float rise=seed.y<11.?1.:2.75;
      vec3 d=vec3(sin(a)*10.,rise*sin(2.*a),cos(a)*8.);
      float pitch=atan(2.*rise*cos(2.*a),9.);
      float yaw=atan(-8.*sin(a),10.*cos(a));
      float tail=smoothstep(.29,2.24,-p.x);
      p.y+=.34*tail*sin(5.6*tide+1.77*p.x+h);
      p.xy=spin(pitch)*p.xy;
      n.xy=spin(pitch)*n.xy;
      p.xz=spin(yaw)*p.xz;
      n.xz=spin(yaw)*n.xz;
      p+=d/size;
    }
    if(kind==8) {
      float a=tide*.35+atan(instanceMatrix[2].x,instanceMatrix[0].x);
      p.z+=.074*sin(tide*9.+h)*smoothstep(.05,.31,-p.x);
      p.xz=spin(-a)*p.xz;
      p+=vec3(3.6*sin(a),.51*sin(tide*.71+h),3.6*cos(a))/size;
    }
    if(kind==2) {
      p.x+=.28*sin(tide*1.38+h);
      p.y+=.16*cos(1.47*tide+seed.y*4.);
      p.z+=.06*sin(tide*10.+h)*smoothstep(.05,.32,-p.x);
    }
    if(kind==5) p.x+=p.y*p.y*.083*sin(1.34*tide+h+p.y*1.33);
    if(kind==7) {
      float y=mod(seed.y+tide*(1.56+size*.42),33.8);
      p+=(vec3(.61*sin(.54*y+h),y-seed.y,.42*cos(y*.56+h)))/size;
    }
  #endif
}`

const water=`
uniform mat4 viewMatrix;
uniform vec3 uWorldEye,uDay;
uniform sampler2D uNoise;
uniform float tide;
uniform vec4 keel;
const vec3 origin=vec3(${origin[0].toFixed(3)},-34.,${origin[2].toFixed(4)});
vec4 grain(vec2 p) { return texture(uNoise,p/128.); }
float spot(vec2 p,float k) { return exp(-dot(p,p)*k); }
float hull(vec2 p) {
  vec2 d=p+origin.xz-keel.xy;
  vec2 q=vec2(keel.w*d.x-keel.z*d.y,dot(keel.zw,d));
  float v=abs((q.y-3.)/21.5);
  float beam=3.76*(1.-v*v);
  float body=1.-smoothstep(-.6,.88,max(v*21.5-21.5,abs(q.x)-beam));
  float yard=1.-smoothstep(.1,1.22,max(abs(q.x-3.)-7.,abs(q.y-8.+.32*q.x)-2.3));
  return max(body,.95*yard);
}
float net(vec2 p) {
  vec2 warp=grain(p*.42+.12*tide).xy-.5;
  vec2 a=grain(.92*p+warp-.06*tide).rg-.48;
  vec2 b=grain(1.71*p+warp+.08*tide).gb-.51;
  float f=abs(a.x*a.y+.115*b.y);
  return .022/(.022+f*4.)+.17*exp(-abs(b.x)*34.);
}
vec2 projectLight(vec3 p) { return p.xz+p.y*vec2(.54,.27); }
// Closest point on the viewer's ray to a shaft of light. The projection
// shears the sea so all rays from a given opening have the same XZ.
float shaft(vec2 a,vec2 b,float d,float k) {
  float t=clamp(-dot(a,b)/max(.001,dot(b,b)),0.,d);
  return spot(a+t*b,k)*smoothstep(0.,5.,t)*smoothstep(-2.,4.,d-t)*exp(-.016*t);
}
vec3 veil(vec3 ray,vec3 eye,float d) {
  vec2 a=projectLight(eye), b=projectLight(ray);
  float f=1.-exp(-d*.015);
  float rim=pow(max(0.,dot(ray,normalize(vec3(-.54,1.,-.27)))),5.);
  vec2 transverse=vec2(b.y,-b.x)/max(.035,length(b));
  float fan=dot(transverse,a*.075+vec2(5.,-3.));
  float beams=grain(vec2(fan*3.7+.084*tide,7.)).r;
  beams*=.29+grain(vec2(fan*13.-.17*tide,10.)).b;
  float light=beams*beams*.74;
  vec2 dome=eye.xz+vec2(24.,48.);
  float pool=shaft(dome,ray.xz,d,.18);
  float bubbles=shaft(a+vec2(.3,48.),b,d,.067);
  float wash=shaft(a+vec2(21.,45.),b,d,.0046);
  vec3 sea=mix(vec3(.0007,.011,.025),vec3(.001,.045,.074),uDay.x);
  sea+=vec3(.007,.081,.12)*(.18+.18*ray.y+rim+(rim+.36)*light);
  sea+=vec3(.009,.138,.211)*wash*(.3+1.46*light);
  vec3 glow=vec3(.22,.55,.49)*pool*(.43+.73*light)+vec3(.045,.23,.28)*bubbles*(.32+.65*light);
  return sea*f+glow;
}`

const surface=`
${water}
uniform int kind;
uniform highp sampler2D lightMap;
in vec3 local;
vec3 surface() {
  vec3 rel=vView*mat3(viewMatrix);
  float d=length(rel);
  vec3 eye=uWorldEye-origin,ray=rel/d,p=eye+rel;
  vec3 normal=normalize(vNormal)*mat3(viewMatrix);
  vec3 N=dot(normal,ray)<0.?normal:-normal;
  vec2 m=p.xz+p.y*vec2(.21,.97);
  vec4 worn=grain(m*.68), grit=grain(vChart*5.37);
  vec2 uv=(p.xz+vec2(149.,115.))/297.6;
  vec2 sun=(projectLight(p)+vec2(149.,115.))/297.6;
  vec3 map=texture(lightMap,uv).rgb;
  float shadow=texture(lightMap,sun).g*36.43;
  float mask=1.-smoothstep(.22,1.87,shadow-p.y);
  float sky=1.-.78*smoothstep(.57,7.,map.r*36.43-p.y);
  float ship=hull(projectLight(p)-vec2(.54,.27)*34.);
  float clear=1.-ship;
  float height=map.r*36.43-p.y;
  float ao=1.-.4*smoothstep(.21,1.4,height);
  vec3 L=normalize(vec3(-.54,1.,-.27));
  float key=max(0.,dot(L,N)),up=max(.0,N.y);
  float gloss=pow(max(0.,dot(reflect(ray,N),L)),26.);
  float edge=pow(1.-abs(dot(N,ray)),3.);
  float moon=.5-.5*cos(6.2831853*uDay.z);
  float strength=.51+.49*moon+.78*uDay.x;
  float path=net(projectLight(p)*.64);
  float pool=spot(p.xz+vec2(24.,48.),.055);
  float court=spot(p.xz-vec2(13.,126.),.009);
  float beam=grain(projectLight(p)*.071+vec2(.011,-.018)*tide).x;
  float sunlight=.26+1.32*beam*beam;
  float polish=1.;
  vec3 pigment=max(vColour,vec3(.002))*vTone;
  if(kind==1 || kind==9) {
    vec2 q=p.xz;
    float pave=map.b;
    vec2 c=q-vec2(13.,126.);
    if(kind==9 || max(abs(c.x),abs(c.y))<20.) pave=1.;
    q+=.053*(grit.xy-.5)+.038*(worn.xy-.5);
    q/=vec2(2.22,1.4);
    vec2 pixel=fwidth(q);
    q.x+=.5*mod(floor(q.y),2.);
    vec2 joint=abs(fract(q+.5)-.5);
    vec2 width=max(pixel*1.47,vec2(.025));
    float seam=max(1.-smoothstep(0.,width.x,joint.x),1.-smoothstep(0.,width.y,joint.y));
    float tile=textureLod(uNoise,(floor(q+.5)+.5)/128.,0.).r;
    float match=1.-smoothstep(.04,.22,max(pixel.x,pixel.y));
    float flag=.83+match*(.33*(tile-.5)-seam*.67);
    float ripple=sin(2.9*p.x+5.74*p.z+4.*worn.a);
    vec3 silt=vec3(.042,.085,.115)*(.81+.29*ripple+.46*worn.b);
    vec3 marble=vec3(.32,.37,.344)*flag;
    if(kind==1) pigment=mix(silt,marble,pave);
    else pigment*=flag;
    polish=.16+.27*pave;
    ao*=1.-.53*smoothstep(.22,.8,height);
  }
  float scales=grit.y*.46+grit.x*.54;
  pigment*=.37+.63*scales+.54*worn.r;
  pigment=mix(pigment,pigment*vec3(.31,.65,.37),smoothstep(.61,.88,.69*worn.g+.31*grit.b));
  vec3 tint=vec3(.47,.91,1.08);
  vec3 indirect=vec3(.038,.106,.15)*(.44+.56*sky)*ao*(.62+.38*up);
  vec3 lit=pigment*(indirect+tint*mask*key*(.21+.89*path)*sunlight);
  lit+=vec3(.51,.86,.95)*mask*polish*(gloss*.44+edge*key*.23)*(.28+scales);
  lit+=vec3(.21,.7,.76)*edge*sky*.047*polish;
  lit+=pigment*vec3(.37,.68,.61)*pool*(.72+path);
  float rotunda=spot(p.xz+vec2(24.,48.),.0036);
  float inner=1.-smoothstep(12.,16.,p.y);
  float radial=max(0.,dot(N.xz,(vec2(-24.,-48.)-p.xz)/14.));
  lit+=pigment*vec3(.42,.6,.52)*rotunda*inner*(.12+radial)*(.56+.63*path);
  lit+=vec3(.19,.42,.52)*key*edge*(.25+.63*up)*mask*polish;
  lit+=pigment*vec3(.074,.105,.083)*(.35+scales)*max(0.,dot(N,vec3(.64,.2,.74)));
  lit*=strength*(.042+.958*clear);
  if(kind==3) {
    float r=length(local.xy-vec2(0.,2.2));
    float pulse=.82+.18*sin(1.82*tide+floor(p.x*.37)+floor(p.z*.37));
    float glow=(1.-smoothstep(.65,.94,r))*(.42+.9*(1.-smoothstep(.45,1.53,abs(local.z))));
    lit+=vec3(.039,.42,.57)*glow*pulse;
    lit+=vec3(.006,.066,.084)*spot(local.xy-vec2(0.,2.2),.68)*pulse;
  }
  if(kind==2) lit=vec3(.42,1.43,1.09)*(.4+.6*up+.27*edge);
  if(kind==4) lit+=pigment*vec3(.18,.38,.47)*(.43+up)+vec3(.24,.39,.43)*(.1+edge)*(.4+path);
  if(kind==7) {
    float silver=.018+.85*edge+.46*gloss+.46*pow(up,6.);
    lit=vec3(.018,.056,.072)+vec3(.61,1.,1.18)*silver;
  }
  if(kind==8) lit+=vec3(.45,.86,.96)*(.24+key*key+gloss+.43*edge);
  if(kind==10) {
    float fleck=grain(m*2.42).b;
    float fault=abs(sin(4.*m.x+.58*sin(m.y*4.)+1.53*worn.a));
    float crack=(1.-smoothstep(.03,.14,fault))*smoothstep(.37,.8,worn.b);
    lit+=vec3(.106,.168,.132)*court*(.32+.39*worn.g+.47*fleck-.38*crack)*(.6+.4*abs(N.z));
  }
  if(kind==6) lit=vec3(.0004,.001,.002);
  vec3 scatter=veil(ray,eye,d);
  vec3 rgb=lit*exp(-d*vec3(.024,.016,.0145))+scatter;
  if(eye.y>34.) {
    float water=max(0.,d-(eye.y-34.)/max(.01,-ray.y));
    rgb=lit*exp(-water*vec3(.017,.009,.009))+scatter*(.12+.22*clear);
    rgb*=vec3(1.41,1.07,.77);
  }
  return rgb;
}`

export function glaze(time:{value:number},keel:{value:Vector4},light:Texture):MaterialFactory {
  return ({uniforms,chunk,object})=>{
    const name=(chunk?.name??object.name).replace(/-far$/,'')
    if(name==='drowned-colonnade') uniforms.uId.value=stableId('traveller/drowned-colonnade')
    Object.assign(uniforms,{tide:time,keel,kind:{value:kinds[name]??0},lightMap:{value:light}})
    return {vertex,surface,side:DoubleSide,discard:'bool clipped(){ return false; }'}
  }
}

export function ceiling(time:{value:number},keel:{value:Vector4}):MaterialFactory {
  return ({uniforms})=>{
    Object.assign(uniforms,{tide:time,keel})
    return {side:DoubleSide,inside:true,vertex:'void deform(inout vec3 p,inout vec3 n,inout vec3 t){}',
      discard:'bool clipped(){ return false; }',
      surface:`
        ${water}
        vec3 surface(){
          vec3 rel=vView*mat3(viewMatrix);
          float d=length(rel);
          vec3 eye=uWorldEye-origin,ray=rel/d;
          if(eye.y+rel.y<33.72) return veil(ray,eye,d);
          vec2 p=(eye+rel).xz;
          vec2 q=p+1.54*grain(p*.31+.09*tide).rg;
          vec2 r=grain(q*vec2(.93,1.74)-.27*tide).rg-.5;
          vec3 L=normalize(vec3(-.54,1.,-.27));
          vec3 dir=normalize(ray+vec3(r.x,.0,r.y)*.36);
          float light=max(0.,dot(dir,L));
          float ripple=net(q*vec2(.64,1.37));
          float glass=smoothstep(.53,.81,dir.y);
          vec3 lit=vec3(.007,.038,.068)*(.21+1.57*ripple);
          lit+=vec3(.15,.42,.49)*glass*(.49+uDay.x+ripple)*(.54+.53*r.x);
          lit+=vec3(.86,1.,.9)*(pow(light,21.)*.86+pow(light,125.)*2.3)*(.45+2.3*ripple);
          return lit*exp(-d*.019)*(1.-.96*hull(p))+veil(ray,eye,d);
        }`}
  }
}
