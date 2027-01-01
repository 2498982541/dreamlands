import { cuts } from '../render/realms/engraving.ts'
import { octGLSL } from '../render/shaders.ts'
import { moonlit } from './shade.ts'
import type { Name } from './programme.ts'

// The heavens are laid over the finished land in one pass of their own, so that a common
// day pays nothing. Each event brings three things:
//   shine: light that arrives along a ray from in front of something so many metres away
//   veil:  the share of the stars it hides behind it
//   touch: what its light does to land and water
const common=(depth:string)=>`
precision highp float;
precision highp int;
in vec2 vUv;
out vec4 frag;
uniform highp sampler2D image,distances,vectors;
uniform sampler2D uNoise;
uniform mat4 cameraWorld;
uniform vec2 uResolution;
uniform vec3 uWorldEye,uSolar,uMoon,uDay,uHorizon;
uniform float uSeconds,uShare,uTime,uBearing;
uniform vec3 uAxis;
${depth}
${octGLSL}
const float period=.32;
${cuts}
float veil=0.;
bool mirrored=false;
vec4 field(vec2 p) {
  vec2 i=floor(p), f=p-i;
  f=f*f*f*(f*(f*6.-15.)+10.);
  return textureLod(uNoise,(i+f+.5)/128.,0.);
}
vec3 seed(vec3 k) {
  vec3 q=fract(k*vec3(.1031,.103,.0973));
  q+=dot(q,q.yxz+33.33);
  return fract((q.xxy+q.yxx)*q.zyx);
}
// Strokes of one wrist, slanting as they do on the painted vault.
float strokes(vec3 ray) {
  vec2 q=vec2(atan(ray.z,ray.x)*20.372,ray.y*26.);
  vec2 s=vec2(q.x*2.+q.y,(q.y-q.x)*6.);
  s.y+=1.7*field(s*vec2(1.,.25)).b;
  return .6*field(s).a+.4*field(s*vec2(1.7,2.6)).r-.5;
}
vec3 nightAir(float y) { return vec3(.009,.017,.054)+vec3(.027,.051,.092)*exp(-11.*abs(y-.05)); }
`

const frame=`
void main() {
  ivec2 at=ivec2(gl_FragCoord.xy), last=textureSize(distances,0)-1;
  vec4 painted=texelFetch(image,at,0);
  float z=texelFetch(distances,at,0).r;
  bool water=z>0. && (floatBitsToUint(z)&1u)==1u;
  vec3 v=fromDepth(vUv,.5), ray=mat3(cameraWorld)*normalize(v);
  float far=z>0. ? z*length(v)/-v.z : 1.e9;
  vec3 c=painted.rgb, n=vec3(0.,1.,0.), look=ray;
  float weight=1.;
  if(z>0.) {
    n=mat3(cameraWorld)*octDecode(texelFetch(vectors,at,0).xy);
    c=touch(c,far*ray,n,ray,far,water);
  } else {
    // Half a pixel of softness, or the edge of a roof would be cut out of the light.
    vec4 beside=vec4(texelFetch(distances,min(at+ivec2(1,0),last),0).r,texelFetch(distances,max(at-ivec2(1,0),ivec2(0)),0).r,
      texelFetch(distances,min(at+ivec2(0,1),last),0).r,texelFetch(distances,max(at-ivec2(0,1),ivec2(0)),0).r);
    weight=.5+.5*dot(vec4(equal(beside,vec4(0.))),vec4(.25));
  }
  mirrored=water;
  if(water) {
    vec3 p=uWorldEye+far*ray;
    float rough=.055*exp(-far/900.)+.012;
    vec4 a=field(p.xz*.61+uTime*.021), b=field(p.xz*vec2(1.9,2.3)-uTime*.034);
    n=normalize(n+rough*vec3(a.r+.6*b.g-.8,0.,2.2*(a.b+.6*b.a-.8)));
    look=reflect(ray,n);
    look.y=max(.004,look.y);
    weight=.05+.75*pow(1.-clamp(dot(-ray,n),0.,1.),3.6);
    far=1.e9;
  }
  vec3 light=shine(look,far);
  if(z==0.) c*=1.-veil*weight;
  frag=vec4(max(c+light*weight*uShare,vec3(0.)),painted.a);
}`

const untouched=`vec3 touch(vec3 c,vec3 p,vec3 n,vec3 ray,float far,bool water) { return c; }`

// One at first, then a slow rain of them. They fall the way stones do, only up.
const rising=`
const float life=24.;
float dense(float birth) { return .86*smoothstep(60.,330.,birth)*(1.-smoothstep(520.,585.,birth)); }
vec3 shine(vec3 ray,float far) {
  float el=asin(clamp(ray.y,-1.,1.)), az=atan(ray.z,ray.x), flat_=max(.05,length(ray.xz));
  vec3 sum=vec3(0.);
  for(int i=0;i<3;i++) {
    float cells=i==0 ? 38. : i==1 ? 54. : 72., way=i==0 ? 1100. : i==1 ? 2600. : 6000.;
    if(far<way/flat_) continue;
    float at=(az-uBearing)*cells*.15915494+float(i)*.37+.5, cell=floor(at);
    cell=mod(cell,cells);
    vec3 own=seed(vec3(cell,float(i)+3.,7.));
    if(i==2 && cell==0.) own.x=.5;
    float clock=uSeconds/life-own.x, turn=floor(clock), age=fract(clock)*life, birth=uSeconds-age;
    vec3 die=seed(vec3(cell,float(i)+11.,turn+40.));
    bool first=i==2 && cell==0. && birth>9. && birth<9.+life;
    if(die.x>dense(birth) && !first) continue;
    float k=.0036*age*age*(.8+.5*die.y), tall=-uWorldEye.y/way+k, up=atan(tall);
    float x=(fract(at)-(first ? .5 : .22+.56*die.z))*6.2831853/cells*flat_, y=el-up;
    float speed=.0072*age*(.8+.5*die.y)/(1.+tall*tall), tail=.012+.34*speed;
    float wide=.00085+.0007*die.y*die.y;
    float hair=.0006*(field(vec2(el*90.+30.*own.y,cell)).r-.5);
    float shape=exp(-(x+hair)*(x+hair)/(wide*wide*.45));
    float below=y<0. ? exp(y/tail)*smoothstep(-6.*tail,-2.*tail,y) : exp(-y*y/(wide*wide));
    float drops=.55+.9*field(vec2(el*230.-uSeconds*.8,cell*3.+17.)).g;
    float r2=x*x+y*y;
    float pulse=.8+.2*sin(uSeconds*(5.+4.*own.z)+40.*own.y);
    vec3 ink=mix(vec3(.55,.74,1.),vec3(1.,.86,.60),smoothstep(.35,.75,die.z+.25*(own.z-.5)));
    float light=shape*below*.62*drops+pulse*(3.6*exp(-r2/(wide*wide*1.5))+.10*exp(-sqrt(r2)/.0052));
    // It is lost among the others, where it came from.
    sum+=ink*light*smoothstep(0.,1.6,age)*(1.-smoothstep(16.,life,age));
  }
  return sum;
}
vec3 touch(vec3 c,vec3 p,vec3 n,vec3 ray,float far,bool water) {
  return c*(1.+vec3(.10,.13,.18)*uShare*smoothstep(90.,360.,uSeconds)*(1.-smoothstep(500.,600.,uSeconds)));
}`

export const face={radius:.112}
// It surfaces out of the dark as a moon does in a month, in a quarter of a minute.
const moon=(radius:number,side:number)=>`
uniform highp sampler2DShadow uSecond;
uniform mat4 uSecondSpace;
uniform vec3 uSecondCentre;
uniform float uTurn,uLit;
uniform bool uMapped;
float ground(vec2 p) {
  vec4 wide=field(p*2.3+5.);
  vec2 w=p+.16*(wide.rg-.5);
  float h=.42*field(w*3.3+3.).r+.28*field(w*7.9).g+.18*field(p*18.).b+.12*field(p*41.).a;
  // The side that is never shown. Two seas that do not match, a dark reach under them
  // that leans, and others that belong to nobody.
  vec2 a=(w-vec2(-.33,.30))*mat2(.93,.36,-.36,.93)/vec2(.31,.19), b=(w-vec2(.40,.13))*mat2(.8,-.6,.6,.8)/vec2(.17,.25);
  vec2 m=(w-vec2(.10,-.44-.22*w.x))/vec2(.36,.085), o=(w-vec2(-.62,-.38))/vec2(.17,.24), u=(w-vec2(.16,.77))/vec2(.30,.12);
  float seas=exp(-pow(dot(a,a),2.))+.85*exp(-pow(dot(b,b),2.))+.62*exp(-pow(dot(m,m),1.5))+.5*exp(-pow(dot(o,o),1.6))+.45*exp(-pow(dot(u,u),1.6));
  // Pits with raised rims, large ones rare.
  for(int i=0;i<3;i++) {
    float size=i==0 ? 3.2 : i==1 ? 6.7 : 13.;
    vec2 g=p*size+7.*float(i), cell=floor(g);
    vec3 s=seed(vec3(cell+40.,float(i)*9.+2.));
    float r=length(g-cell-.3-.4*s.xy)/(.13+.15*s.z);
    h+=(.34*exp(-pow((r-1.)/.20,2.))-.38*(1.-smoothstep(.55,1.,r)))*step(.35,s.x)*(i==0 ? 1. : .6);
  }
  return h-.60*min(1.,seas);
}
vec3 shine(vec3 ray,float far) {
  if(far<1.e8 || dot(ray,uAxis)<.6) return vec3(0.);
  vec3 right=normalize(cross(uAxis,vec3(0.,1.,0.)));
  vec2 q=vec2(dot(ray,right),dot(ray,cross(right,uAxis)))/${face.radius};
  float r=length(q);
  vec3 tint=vec3(1.,.93,.74);
  float halo=uLit*(.075*exp(-3.2*max(0.,r-1.))+.030*exp(-.75*max(0.,r-1.)));
  if(r>1.03) return tint*halo;
  float z=sqrt(max(0.,1.-r*r)), disc=1.-smoothstep(.985,1.004,r);
  veil=disc*uShare;
  vec2 p=q/(.70+.30*z);
  float h=ground(p), e=.022;
  vec3 N=normalize(vec3(q,z+.02)-.034*vec3(ground(p+vec2(e,0.))-h,ground(p+vec2(0.,e))-h,0.)/e);
  vec3 L=normalize(vec3(sin(uTurn),.16,-cos(uTurn)));
  float sun=smoothstep(-.04,.95,dot(N,L));
  float tone=.17+.62*smoothstep(-.30,.75,h);
  // The hand of the other moon, one graver's cuts over the painted relief.
  float w=.62*p.y-.28*p.x+.24*q.x*q.x+.05*h;
  float cut=family(w,vec2(dFdx(w),dFdy(w)),clamp(.16+.95*tone*sun,.05,.97),3.5);
  vec3 lit=tint*tone*(.50+.72*cut)*sun*1.42;
  return disc*(lit+vec3(.006,.008,.016))+(1.-disc)*tint*halo;
}
float shade(vec3 p,vec3 n) {
  if(!uMapped) return 1.;
  vec3 q=(uSecondSpace*vec4(p+n*.10+uAxis*.06,1.)).xyz;
  float sum=0.;
  for(int i=0;i<9;i++) sum+=textureLod(uSecond,q+vec3(vec2(i%3-1,i/3-1)*1.1/${side}.,0.),0.);
  return mix(1.,sum/9.,1.-smoothstep(.72,.95,distance(p,uSecondCentre)/${radius}.));
}
vec3 touch(vec3 c,vec3 p,vec3 n,vec3 ray,float far,bool water) {
  float face=max(0.,dot(n,uAxis));
  // What is painted already holds the colour of the thing, so its light multiplies it.
  float open=water ? .25 : smoothstep(0.,.35,face)*(.35+.65*face)*shade(p,n);
  return c*(1.+uShare*uLit*exp(-far/9000.)*(vec3(.16,.15,.12)+vec3(3.7,3.2,2.2)*open));
}`

// Curtains between two and eight kilometres up, followed along the ray.
const aurora=`
float pillar;
float curtain(vec2 p,float t) {
  vec4 slow=field(p*.000085+vec2(.004*t,-.0025*t));
  vec2 q=p*mat2(.96,.28,-.28,.96)*vec2(.00006,.000155);
  q+=.85*(slow.rg-.5);
  float run=q.y+.55*sin(q.x*2.6+.011*t)+.21*sin(q.x*6.1-.017*t);
  float sheet=abs(fract(run)-.5);
  float along=dot(p,vec2(.00093,.00031))+1.6*slow.b;
  vec4 fine=field(vec2(along*5.3+.05*t,run*.7));
  pillar=.45+1.5*fine.a*fine.r;
  return exp(-sheet*sheet/.0042)*smoothstep(.30,.62,slow.a);
}
// Somebody, if one wants. It is only where the light is thinner.
float visage(vec3 ray,float t) {
  vec3 right=normalize(cross(uAxis,vec3(0.,1.,0.)));
  vec2 q=vec2(dot(ray,right),dot(ray,cross(right,uAxis)))/.34;
  if(dot(ray,uAxis)<.5) return 1.;
  vec4 w=field(q*1.7+vec2(.013*t,.008*t));
  q+=.17*(w.rg-.5);
  float side=abs(q.x);
  vec2 eye=(vec2(side,q.y)-vec2(.31,.17+.05*sign(q.x)))/vec2(.20,.095);
  vec2 lip=(q-vec2(.0,-.47-.10*q.x*q.x))/vec2(.27,.045);
  float hollow=exp(-pow(dot(eye,eye),1.4))+.7*exp(-pow(dot(lip,lip),1.2))+.5*exp(-pow((side-.52)/.10,2.)-pow((q.y+.22)/.28,2.));
  float ridge=exp(-pow(q.x/.055,2.)-pow((q.y+.03)/.26,2.))+.9*exp(-pow((q.y-.36+.5*(side-.3)*(side-.3))/.05,2.)-pow((side-.31)/.23,2.));
  float bounds=1.-smoothstep(.75,1.15,length(q*vec2(1.25,.92)));
  float oval=exp(-pow((length(q*vec2(1.25,.92))-.93)/.09,2.));
  return max(.06,1.+bounds*(1.15*ridge-.93*hollow)+.4*oval);
}
float knows(float t) { return smoothstep(-.1,.75,sin(t*.052-1.2)); }
vec3 shine(vec3 ray,float far) {
  if(far<1.e8 || ray.y<.02) return vec3(0.);
  const int steps=11;
  float t=uSeconds, jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec3 sum=vec3(0.);
  for(int i=0;i<steps;i++) {
    float s=(float(i)+jitter)/float(steps), h=2300.+6000.*s*s, thick=(2.*s+.04)*6000./float(steps);
    vec2 p=uWorldEye.xz+ray.xz/ray.y*(h-uWorldEye.y);
    float d=curtain(p,t), hem=(h-2300.)/7600.;
    float fall=smoothstep(0.,.035,hem)*exp(-hem*4.2);
    vec3 ink=mix(vec3(.16,1.,.56),vec3(.12,.55,.62),smoothstep(.03,.25,hem));
    ink=mix(ink,vec3(.55,.18,.62),smoothstep(.2,.75,hem));
    sum+=ink*d*pillar*fall*thick;
  }
  float path=min(3.,1./ray.y), near=max(0.,dot(ray,uAxis));
  float who=mix(1.,visage(ray,t),.58*knows(t));
  // A thin light stands behind the curtains there, or it could not be missed when it is gone.
  sum+=vec3(.10,.62,.40)*knows(t)*smoothstep(.72,.985,near)*(.35+.9*pillar)*330.;
  // Fine cuts run up through it, as everything in the dark lands is cut.
  float cut=field(vec2(atan(ray.z,ray.x)*310.,ray.y*5.)).r;
  return sum*path*who*(.8+.4*cut)*.00050*smoothstep(.02,.16,ray.y);
}
vec3 touch(vec3 c,vec3 p,vec3 n,vec3 ray,float far,bool water) {
  float breath=.75+.25*field(vec2(uSeconds*.11,5.)).r;
  return c*(1.+uShare*breath*exp(-far/12000.)*vec3(.10,.62,.36)*(.45+.55*max(0.,n.y)));
}`

// The sun is right, the sky is clear, and something lies between them.
const shadow=`
uniform vec4 uIsle; // where its middle falls on the sea, and where it is bound
float isle(vec2 p) {
  vec2 q=mat2(uIsle.z,-uIsle.w,uIsle.w,uIsle.z)*p/vec2(410.,235.);
  vec4 a=field(q*1.9+7.), b=field(q*5.3+2.), c=field(q*15.);
  float coast=length(q+vec2(.18*q.y*q.y,0.))-1.+.62*(a.r-.5)+.24*(b.g-.5)+.07*(c.b-.5);
  // A mole with a tower at its end, and one rock that follows.
  float mole=max(abs(q.y-.34-.12*q.x)-.028,abs(q.x-1.12)-.33);
  mole=min(mole,length(q-vec2(1.46,.52))-.085);
  float rock=length((q-vec2(-1.62,.24))*vec2(1.,1.5))-.16+.14*(b.r-.5);
  return min(coast,min(mole,rock));
}
vec3 shine(vec3 ray,float far) { return vec3(0.); }
vec3 touch(vec3 c,vec3 p,vec3 n,vec3 ray,float far,bool water) {
  vec3 w=uWorldEye+p;
  float d=isle(w.xz-uSolar.xz/max(.25,uSolar.y)*w.y-uIsle.xy);
  float dark=uShare*(1.-smoothstep(-.035,.035,d));
  return c*mix(vec3(1.),water ? vec3(.40,.47,.60) : vec3(.33,.41,.57),dark);
}`

// Opposite the moon, forty-two degrees from the middle, as the other one stands to the sun.
const rainbow=`
uniform float uGrown;
vec3 shine(vec3 ray,float far) {
  float a=acos(clamp(dot(ray,-uMoon),-1.,1.));
  if(a>1.05) return vec3(0.);
  vec3 side=normalize(cross(-uMoon,vec3(0.,1.,0.)));
  float turn=atan(abs(dot(ray,side)),dot(ray,cross(side,-uMoon)));
  float hand=strokes(ray);
  float x=(a-.733)/.040+.10*hand;
  // White, and where the colours should be, greys.
  float bands=.62+.38*cos(x*8.4);
  float bow=exp(-x*x*1.15)*mix(1.,bands,.62)*smoothstep(-2.4,-.4,x+1.6);
  float inner=.42*exp(-pow((a-.672)/.013,2.))+.22*exp(-pow((a-.642)/.010,2.));
  float y=(a-.90)/.055;
  float second=.20*exp(-y*y)*(.65+.35*cos(y*7.));
  float within=.10*(1.-smoothstep(.66,.735,a))*smoothstep(.25,.7,a);
  // It climbs out of the ground at both ends and closes overhead.
  float whole=smoothstep(0.,.35,turn+.35-2.1*(1.-uGrown));
  // Rain hangs in front of far hills only. Whoever walks to its foot finds the meadow.
  float rain=smoothstep(260.,1500.,far)*smoothstep(-.09,.03,ray.y);
  vec3 ink=mix(vec3(.80,.86,1.),vec3(1.,.985,.93),smoothstep(-.9,.5,x));
  return ink*(bow+inner+second+within)*whole*rain*(1.+.5*hand)*.125;
}
${untouched}`

const kadath=`
uniform vec3 uTail,uPole;
// Along the tail from the head, and across it, in radians.
vec2 way(vec3 ray) { return vec2(atan(dot(ray,uTail),dot(ray,uAxis)),asin(clamp(dot(ray,uPole),-1.,1.))); }
`
const comet=`
${kadath}
vec3 shine(vec3 ray,float far) {
  if(far<1.e8 || dot(ray,uAxis)<.2) return vec3(0.);
  vec2 q=way(ray);
  float r=length(q), s=max(0.,q.x), t=uSeconds;
  float bend=q.y-.10*s*s;
  // The dust falls behind, the gas stands straight.
  float broad=.0045+.10*s+.07*s*s, dust=(bend+.21*s*s)/broad;
  vec4 slow=field(vec2(dust*1.6,s*5.-t*.006)+3.);
  float threads=.35+1.1*field(vec2(dust*5.+slow.r,s*3.-t*.011)).g*(.6+.8*field(vec2(dust*13.+slow.g*2.,s*5.-t*.017)).b);
  float tail=exp(-dust*dust*1.1)*threads*exp(-s*3.9)*(1.-smoothstep(.40,.86,s))*smoothstep(0.,.012,q.x);
  float gas=q.y/(.0022+.017*s);
  float ion=exp(-gas*gas)*exp(-s*2.3)*(.55+.9*field(vec2(s*24.-t*.03,gas*1.3)).a)*(1.-smoothstep(.45,.95,s))*smoothstep(0.,.01,q.x);
  float hood=exp(-pow((length(q*vec2(1.,.8)+vec2(-.004,0.))-.0125)/.003,2.))*smoothstep(.008,-.012,q.x);
  float coma=.55*exp(-r/.0085)+.075*exp(-r/.036);
  vec3 c=vec3(1.,.90,.70)*(tail*.34+coma)+vec3(.46,.72,1.)*(ion*.20+.22*hood);
  c+=vec3(1.,.97,.9)*5.*exp(-r*r/(.0021*.0021));
  return c*(1.+.35*strokes(ray))*smoothstep(-.02,.06,ray.y);
}
vec3 touch(vec3 c,vec3 p,vec3 n,vec3 ray,float far,bool water) {
  return c*(1.+uShare*vec3(.20,.20,.19)*max(0.,dot(n,uAxis)));
}`

// No star where it stood, to the very edge of its light.
const absence=`
${kadath}
vec3 shine(vec3 ray,float far) {
  if(far<1.e8 || dot(ray,uAxis)<.2) return vec3(0.);
  vec2 q=way(ray);
  float s=max(0.,q.x), broad=.021+.12*s;
  float rag=.35*(field(q*vec2(16.,34.)).r-.5);
  // Round before the head, and torn towards the end.
  float reach=length(vec2(q.y+.11*s*s,min(0.,q.x)))/broad;
  float hole=(1.-smoothstep(.55,1.25,reach+rag))*(1.-smoothstep(.42,.86,s+.2*rag));
  veil=hole*uShare;
  return nightAir(ray.y)*.86*hole;
}
${untouched}`

// The ships are marched in fleet.ts. Here they take their place in the sky, and on the
// water each leaves only its glow.
const fleet=`
uniform vec4 uShips[40]; // from the eye, and half the length
uniform sampler2D uFleet;
uniform mat4 uSheet;
uniform vec3 uAway,uDrifted;
uniform vec3 uGold;
vec3 shine(vec3 ray,float far) {
  if(!mirrored) {
    if(far<1.e8) return vec3(0.);
    // The sheet was painted a moment ago, when the fleet stood a little further back.
    vec4 on=uSheet*vec4(ray*length(uAway)-uDrifted,0.);
    vec2 at=on.xy/on.w;
    if(on.w<=0. || any(greaterThan(abs(at),vec2(1.)))) return vec3(0.);
    vec4 ships=textureLod(uFleet,.5+.5*at,0.);
    veil=ships.a*uShare;
    return ships.rgb;
  }
  vec3 sum=vec3(0.);
  for(int i=0;i<40;i++) {
    vec4 s=uShips[i];
    float d=length(s.xyz), wide=s.w/d;
    vec3 off=ray-s.xyz/d;
    off.y*=.55;
    sum+=exp(-dot(off,off)/(wide*wide*.42));
  }
  return sum*uGold*.62;
}
vec3 touch(vec3 c,vec3 p,vec3 n,vec3 ray,float far,bool water) {
  return c*(1.+uShare*.30*uGold*(.5+.5*n.y));
}`

const events:Record<Name,string>={
  rising,aurora,shadow,rainbow,comet,absence,fleet,moon:moon(moonlit.radius,moonlit.side),
}

export const paint=(name:Name,depth:string)=>common(depth)+events[name]+frame
