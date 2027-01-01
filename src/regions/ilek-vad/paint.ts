import { DoubleSide } from 'three'
import type { MaterialFactory } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { port } from './plan.ts'

const {origin:[x,,z],yaw}=port
export const common=`
${realmGLSL}
uniform sampler2D uNoise;
uniform vec3 uWorldEye,uDay;
uniform float uTime;
const mat2 coast=mat2(${Math.cos(yaw)},${Math.sin(yaw)},${-Math.sin(yaw)},${Math.cos(yaw)});
vec3 place(){
  vec3 p=uWorldEye+vView*mat3(viewMatrix);
  p.xz=coast*(p.xz-vec2(${x}.,${z}.));
  return p;
}
vec4 dabble(vec2 p){return texture(uNoise,p/128.);}
vec3 gold=vec3(1.,.371,.077);
vec3 smoke(vec3 c,float d){
  // The violet belongs to the twilight of the town. From the open sea the world lays on its own air.
  float a=(1.-exp(-d*.00084))*(1.-smoothstep(760.,1000.,d));
  return mix(c,vec3(.214,.135,.247)+uHorizon*.084,a);
}
float seam(float v,float width) {
  float g=max(.0001,fwidth(v));
  float d=abs(fract(v+.5)-.5);
  return (1.-smoothstep(width*.24,width+g*.72,d))*(1.-smoothstep(.065,.48,g));
}
`

export const lightField=`
uniform sampler2D uLampMap;
float lamp(vec2 at,float y){
  vec2 q=clamp(at,vec2(0.),vec2(497.));
  ivec2 i=ivec2(q);
  vec4 a=texelFetch(uLampMap,i,0),b=texelFetch(uLampMap,i+ivec2(1,0),0);
  vec4 c=texelFetch(uLampMap,i+ivec2(0,1),0),d=texelFetch(uLampMap,i+1,0);
  vec4 fall=vec4(a.r,b.r,c.r,d.r)*exp(-.38*max(vec4(0.),abs(y-350.*vec4(a.g,b.g,c.g,d.g))-3.));
  return mix(mix(fall.x,fall.y,fract(q.x)),mix(fall.z,fall.w,fract(q.x)),fract(q.y));
}`

const stone=`
${common}
${lightField}
vec3 surface() {
  vec3 p=place(), n=normalize(vNormal)*(gl_FrontFacing?1.:-1.);
  vec3 normal=n*mat3(viewMatrix);
  float up=normal.y, d=length(vView);
  float rim=1.-abs(dot(n,normalize(vView)));
  vec2 q=vChart;
  float px=max(length(dFdx(q)),length(dFdy(q)));
  vec2 skew=mat2(.88,.47,-.47,.88)*q;
  vec4 grain=dabble(skew*vec2(1.67,7.9));
  vec4 pigmenta=dabble(q*vec2(.74,1.51));
  vec4 flake=dabble(q*vec2(3.7,18.)+.46*grain.ga);
  float variance=.84+.36*(grain.g-.5)+.27*(pigmenta.g-.5)+.46*(flake.a-.5);
  vec3 c=vColour*variance*vTone;
  float h=vUv.y+.001;
  int kind=int(h/32.);
  vec2 wall=vec2(vUv.x,h-32.*float(kind));
  vec2 cells=max(fwidth(wall),vec2(.0002));
  float tile=kind==2 ? .8 : 1.3;
  vec2 bond=vec2(.48,.96)*q*tile+.022*(pigmenta.rb-.5);
  float aa=.016+px*.48;
  bond.x+=floor(bond.y)*.5;
  vec2 joint=abs(fract(bond+.5)-.5);
  float line=min(joint.x,joint.y);
  float fade=1.-smoothstep(.064,.38,px);
  float light=dot(normal,normalize(vec3(-.92,.48,-.26)));
  float edge=max(0.,light);
  float shine=lamp((p.xz+vec2(305.,16.))*.8,p.y);
  if(kind>0 && kind<=3) {
    c*=1.+fade*(.42*(pigment(floor(bond)).x-.5)-.81*(1.-smoothstep(0.,aa,line))
      +.31*exp(-abs(line-aa)*63.));
  }
  if(kind==4) {
    // Broken glass seen from across the water: deep green in the mass, sky on the
    // planes that lean back, a clean rim here and there. Fires glimmer after dark.
    vec3 ray=normalize(vView)*mat3(viewMatrix), N=dot(normal,ray)>0. ? -normal : normal;
    vec3 corner=vec3(vUv.x,wall.y,1.-vUv.x-wall.y), rims=corner/max(fwidth(corner),vec3(1.e-5));
    float rim=1.-smoothstep(.3,1.6,min(rims.x,min(rims.y,rims.z)));
    vec4 slab=dabble(vec2(p.x+.7*p.z+.35*p.y,p.y*.31)*.11), vein=dabble(vec2(p.x*.9+p.z,p.y*.16)*.37);
    float turned=pigment(floor(N.xz*37.+N.y*19.)).x, height=smoothstep(-10.,215.,p.y);
    vec3 body=mix(vec3(.018,.082,.088),vec3(.062,.105,.128),height)*(.55+.9*turned)*(.6+.55*slab.r+.35*vein.g);
    float back=clamp(reflect(ray,N).y,0.,1.), glance=pow(1.-abs(dot(N,ray)),2.6);
    float sunny=max(0.,dot(N,uSun));
    vec3 light=body*(uAmbient*(.75+.5*N.y)+uDirect*1.5*sunny);
    light+=uHorizon*(.05+.34*glance)*smoothstep(0.,.55,back)*(.55+.7*vein.r);
    light+=(uAmbient*.10+uDirect*.17*sunny)*rim*smoothstep(.45,.7,slab.b);
    float bay=(fract((abs(p.x)-27.)/28.+.5)-.5)*28., fires=0.;
    for(int i=0;i<4;i++) fires+=exp(-pow((p.y-float[4](16.,67.,119.,173.)[i])/13.,2.));
    light+=vec3(.9,.36,.09)*fires*exp(-bay*bay/60.)*step(abs(p.x),292.)*mix(.20,.02,uDay.x);
    return smoke(light,d);
  }
  if(kind==7) c*=.92+.27*seam(q.y*2.3,.11);
  if(kind==2) {
    float check=seam(q.x/6.,.016)+seam(q.y/6.,.016);
    c+=vec3(.117,.073,.033)*check;
    c*=.72+.25*exp(-.16*abs(p.x))+.18*grain.r;
  }
  float shelter=(1.-smoothstep(212.,223.,p.y))*smoothstep(103.,178.,p.z);
  float front=1.-smoothstep(155.,241.,p.z);
  float height=1.-exp(-max(0.,p.y-222.)*.14);
  vec3 sky=vec3(.129,.092,.229)*(.77+.47*up)+uAmbient*.11;
  vec3 key=vec3(1.,.53,.28)*(.1+.55*height+.25*front)*pow(edge,1.6);
  vec3 rgb=c*(key+sky)*(.81+.35*grain.b+.39*rim)*(1.-.78*shelter);
  rgb+=vec3(.21,.105,.24)*pow(rim,4.)*(.32+.48*flake.b);
  rgb+=shine*gold*(.18+1.94*c)*(.43+grain.z+.59*max(0.,up));
  // The fires of the galleries fill the hollow of the cliff from the floor up.
  if(p.y<219. && p.z>150. && kind!=3) {
    float h=p.y<54. ? p.y-3. : p.y<106. ? p.y-54. : p.y<160. ? p.y-106. : p.y-160.;
    float bay=(fract((abs(p.x)-27.)/28.+.5)-.5)*28.;
    rgb+=c*vec3(1.,.42,.12)*(1.9*exp(-max(0.,h)/21.)*(.45+.55*exp(-bay*bay/90.))+.10)*(.7+.5*grain.b);
  }
  if(kind==3) {
    vec3 seed=pigment(floor(wall)+vec2(vTone*37.2,floor(p.x*.001)));
    vec2 a=fract(wall)-vec2(.5,.57);
    float w=max(cells.x,cells.y)*.6+.003;
    vec2 aperture=a+vec2(0.,max(0.,a.y)*.47);
    float arch=max(length(vec2(aperture.x,max(0.,aperture.y)))-.203,-a.y-.31);
    float glass=1.-smoothstep(-w,w,arch);
    float casing=1.-smoothstep(.029-w,.029+w,arch);
    vec2 ray=(normalize(vView)*mat3(viewMatrix)).xy;
    vec2 b=a+ray*.059;
    float trim=min(abs(b.x),abs(b.y+.13));
    float bar=smoothstep(.005,.018+w,trim)+(1.-smoothstep(.012,.065,w))*.13;
    float fire=(.36+seed.z*1.93)*smoothstep(.17,.32,seed.x);
    if(p.y>=216.) fire*=.16+.7*smoothstep(.26,.68,seed.x);
    vec3 lit=vec3(1.,.26+.34*seed.y,.11)*fire*(.45+.93*grain.r-.49*b.y)*(.22+.74*bar);
    vec3 pane=vec3(.008,.003,.011)+lit;
    rgb+=gold*exp(-7.*max(0.,arch))*fire*(.16+.23*grain.a);
    rgb=mix(rgb,vec3(.23,.112,.068)*(.7+.45*grain.r),casing);
    rgb=mix(rgb,pane,glass);
    if(p.y<216.) {
      // The high windows pick up the fires in the wells behind each arch.
      vec2 well=vec2((abs(p.x)-27.)/28.,(p.y-16.)/52.);
      vec2 r=fract(well+.5)-.5;
      float firelight=exp(-dot(r*r,vec2(9.,11.)))*(.56+.48*pigment(floor(well+.5)).r);
      rgb*=vec3(1.62,1.32,.88);
      rgb+=vec3(2.6,.92,.21)*firelight*(.43+.46*grain.g+.53*glass);
    }
  }
  if(kind==5) rgb=vec3(3.64,1.67,.43)*(.83+.32*grain.y);
  if(kind==6) {
    float flow=sin(dot(p,vec3(4.1,5.4,1.27))+4.1*pigmenta.g);
    vec3 shell=mix(vec3(.28,.76,.87),vec3(.91,.47,.79),.5+.5*flow);
    rgb+=shell*(.16+.64*rim+.41*edge)*(.46+.87*flake.z)+gold*shine*.32;
  }
  float outside=smoothstep(760.,1000.,d);
  if(outside>0.) rgb=mix(rgb,c*(uAmbient*(.62+.3*up)+uDirect*max(0.,dot(normal,uSun)))+rgb*.35*(1.-uDay.x),outside);
  return smoke(rgb,d);
}`

// A pane is clear where one looks straight into it and a mirror of the evening where one
// looks along it. Behind it older cleavages move against each other, and the fires of the
// galleries bleed through all of them. The columns and vaults themselves are real.
const glass=`
${common}
float opacity;
// One family of cleavage planes: the tone of the piece one looks at, and its bright rim.
vec2 cleft(vec3 p,vec3 way,float size,float pixel) {
  float v=dot(p,way)/size+.35*sin(dot(p,way.zxy)/size*.61), k=floor(v), f=fract(v);
  float d=min(f,1.-f)*size;
  float h=pigment(vec2(mod(k,997.),size)).x;
  return vec2(h,step(.45,fract(h*7.3))*(1.-smoothstep(.10,.34+pixel,d))*min(1.,.5/(.2+pixel)));
}
vec3 surface(){
  vec3 p=place();
  vec3 ray=normalize(vView)*mat3(viewMatrix), N=normalize(vNormal)*mat3(viewMatrix), S=uSun;
  ray.xz=coast*ray.xz; N.xz=coast*N.xz; S.xz=coast*S.xz;
  if(dot(N,ray)>0.) N=-N;
  float far=length(vView), facing=-dot(N,ray), pixel=length(fwidth(p))*.7;
  bool within=vTone>.6;
  // Rims of the broken plane, in metres and never thinner than a pixel.
  vec3 corner=vec3(vUv.x,vUv.y,1.-vUv.x-vUv.y);
  vec3 away=corner/max(fwidth(corner),vec3(1.e-5))*pixel;
  float rim=min(away.x,min(away.y,away.z));
  vec4 grain=dabble(vec2(p.x*.8+p.z*.5,p.y*.33)), slow=dabble(vec2(p.x+p.z,p.y)*.05);
  float chipped=.35+.9*grain.r;
  // Only here and there a rim is so clean that it shines.
  float line=(1.-smoothstep(.05*chipped,.10+.28*chipped+pixel*.8,rim))*min(1.,.34/(.12+pixel))*smoothstep(.42,.74,dabble(vec2(p.x+p.z*.7,p.y)*.21).b);
  float bevel=(1.-smoothstep(.4,5.5,rim))*.5;
  // Hackle marks run from the rims into the plane.
  float hackle=smoothstep(.60,.80,dabble(vec2(p.x*1.9+p.z*1.4,p.y*.14)).g)*(1.-smoothstep(1.,12.,rim))*(1.-smoothstep(.2,.9,pixel));

  vec3 bent=refract(ray,normalize(N+.03*(grain.xyz-.5)),.69);
  float dive=1./max(.3,-dot(bent,N));
  vec3 a=p+bent*6.*dive, b=p+bent*17.*dive, c=p+bent*34.*dive;
  vec2 u=cleft(a,normalize(vec3(.83,.34,-.44)),23.,pixel), v=cleft(b,normalize(vec3(-.58,.47,.66)),31.,pixel), w=cleft(c,normalize(vec3(.35,.90,.26)),44.,pixel);
  float tone=mix(.55,1.35,u.x)*mix(.6,1.3,v.x)*mix(.7,1.2,w.x);
  float height=smoothstep(-10.,215.,p.y);
  vec3 body=mix(vec3(.028,.150,.165),vec3(.165,.105,.285),height);
  body=mix(body,vec3(.33,.17,.30),.35*height*smoothstep(-.2,.9,dot(N,S)));

  // Every storey has its fires, one behind each arch.
  float fires=0.;
  float bay=(fract((abs(c.x)-27.)/28.+.5)-.5)*28.;
  for(int i=0;i<4;i++) {
    float floor_=float[4](3.,54.,106.,160.)[i], h=c.y-floor_;
    fires+=exp(-bay*bay/74.)*exp(-pow((h-15.)/(h<15. ? 11. : 17.),2.))*(.55+.75*pigment(vec2(floor((abs(c.x)-13.)/28.),float(i)+step(0.,c.x)*7.)).y);
  }
  fires*=smoothstep(11.,24.,abs(c.x))*(1.-smoothstep(276.,292.,abs(c.x)));
  vec3 ember=vec3(1.,.42,.115)*fires*mix(.6,1.25,v.x)*mix(.75,1.15,u.x);

  vec3 R=reflect(ray,N);
  vec3 level=normalize(vec3(S.x,0.,S.z));
  float west=.5+.5*dot(normalize(vec3(R.x,.0001,R.z)),level);
  vec3 sky=mix(vec3(.31,.175,.36),vec3(.135,.085,.27),smoothstep(.05,.8,R.y));
  sky=mix(sky,vec3(.86,.35,.17),exp(-6.5*abs(R.y-.04))*west*west);
  sky=mix(vec3(.045,.060,.125),sky,smoothstep(-.10,.03,R.y));
  float mirror=.05+.85*pow(1.-clamp(facing,0.,1.),2.6);
  float sun=pow(max(0.,dot(R,S)),42.);

  vec3 pale=mix(vec3(.50,.78,.80),vec3(.90,.68,.80),height);
  float lit=.35+.65*smoothstep(-.35,.75,dot(N,S));
  vec3 light=body*tone*mix(.62,.95,slow.r)*(within ? .10 : .27);
  light+=ember*(within ? .10 : .30);
  light+=pale*(.05*u.y+.035*v.y+.02*w.y)*(within ? .3 : 1.);
  light+=sky*mirror*(within ? .35 : 1.)+vec3(1.5,.66,.27)*sun*.8;
  light+=pale*lit*(line*.50+bevel*.045+hackle*.10)*(within ? .5 : 1.);
  opacity=within ? clamp(.10+.22*mirror+.30*line,.08,.6) : clamp(.17+.12*(1.-u.x)+.62*mirror+.35*line+.25*sun,.25,.94);
  return smoke(light/opacity,far);
}`

export const fixed='void deform(inout vec3 p,inout vec3 n,inout vec3 t){}'
export const all='bool clipped(){return false;}'
export const paint:MaterialFactory=({object,uniforms,textures})=>{
  uniforms.uLampMap={value:textures.get('lamplight/0/0')}
  const skin=object.name==='glass-cliffs'
  return {side:DoubleSide,vertex:fixed,discard:all,surface:skin?glass:stone,alpha:skin?'opacity':undefined}
}
