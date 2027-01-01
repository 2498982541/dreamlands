import { materials } from './material-layout.ts'
import { matterGLSL } from './materials.ts'
import { slots } from './matter.ts'
import { hearths } from './uniforms.ts'

const { trim,granite,moss,marble,turquoise,oak,timber,polishedOnyx,bronze,canvas,iron }=materials

// One light for every land. The dreamer sees real matter close by and paint far
// away, so all departures from the plain model grow with distance or with the realm.
export const lookGLSL=`
${matterGLSL}
uniform vec3 uHere;
uniform float uMatter[${slots}], uStretch[${slots}];
uniform vec4 uAge; // damp, moss, dust, snow
uniform float uSoot;
uniform int uLook, uFireCount;
uniform vec4 uFires[${hearths}];
uniform vec3 uFireInk[${hearths}];
uniform float uForge; // 1 where fires are the only light there is

// Shares of the realm at this pixel. A site sets them once, the open country blends them.
// What a program can do costs time even where it is never done: the driver keeps room for
// all of it. OPEN is the plain daylight country without the knife and the dark.
#ifdef OPEN
const float gloom=0., graven=0., loaded=0.;
void settle() {}
#else
float gloom=0., graven=0., loaded=0.;
void settle() {
  loaded=float(uLook==1);
  gloom=float(uLook>=2);
  graven=float(uLook==3);
}
#endif
float wetness=0.;
vec3 lampLight=vec3(0.);

vec3 worldAt() { return uHere+vView*mat3(viewMatrix); }
vec3 meanOf(int layer) { return textureLod(uMatColour,vec3(.5,.5,float(layer)),12.).rgb; }
float grey(vec3 c) { return dot(c,vec3(.24,.67,.09)); }

// Marks of a dry brush, a hand wide close by and ten pixels wide far off.
vec2 touch(vec2 uv,vec2 dx,vec2 dy) {
  if((1.-loaded)*(1.-graven)<=0.) return vec2(0.);
  vec2 q=uv*vec2(.31,1.);
  dx*=vec2(.31,1.); dy*=vec2(.31,1.);
  float k=clamp(log2(1./(430.*max(1.e-6,max(length(dx),length(dy))))),-9.,-.3);
  float rate=exp2(floor(k));
  vec2 a=textureGrad(uMatColour,vec3(q*rate,${trim.layer}),dx*rate,dy*rate).ga;
  vec2 b=textureGrad(uMatColour,vec3(q*rate*2.+.37,${trim.layer}),dx*rate*2.,dy*rate*2.).ga;
  a=mix(a,b,fract(k));
  return clamp(vec2(a.x*2.7-.95,a.y*2.-1.),-1.,1.);
}

// How a surface takes the knife: the share of paint, the size of a stroke against a
// wall's, and the shift that belongs to one block, so that no stroke crosses a joint.
float brush=1., breadth=1., ridge=1., mossy=1.;
vec2 block=vec2(0.);
vec3 palette(float k) { return k<.36 ? vec3(1.15,.91,.87) : k<.7 ? vec3(1.10,1.02,.84) : vec3(.86,.92,1.13); }

// Strokes lie over each other in the order they were set. Each has its own bearing
// and bed, a lens of paint with a ridge only where the knife left it.
struct Stroke { vec2 slope; vec3 seed; float lip; };
Stroke strokeAt(vec2 p,float f) {
  vec2 cell=floor(p*vec2(1.,2.6)), best=vec2(0.);
  float top=-99., s=1.;
  vec3 seed=vec3(.5);
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++) {
    vec2 k=cell+vec2(i,j);
    vec3 h=pigment(mod(k,1024.)+7.);
    vec2 d=p-(k+.5+.8*(vec2(h.y,fract(h.z*7.3))-.5))*vec2(1.,1./2.6);
    float turn=(h.x-.5)*1.3;
    d=vec2(d.x+turn*d.y,d.y-turn*d.x)/sqrt(1.+turn*turn);
    d.y+=(fract(h.x*9.7)-.5)*.34*d.x*d.x;
    vec2 e=d/vec2(.66+.36*h.y,.19+.13*h.z);
    float edge=abs(e.y)+e.x*e.x;
    float key=fract(h.y*5.1+h.x)-12.*max(0.,edge-1.);
    if(key>top) { top=key; best=e; s=edge; seed=h; }
  }
  float lip=smoothstep(.62,.88,s)*smoothstep(1.03,.93,s)*smoothstep(.35,.75,best.x*(seed.z>.5?1.:-1.))*(1.-smoothstep(.015,.07,f))*ridge;
  return Stroke((seed.xy-.5)*vec2(.5,.8)+vec2(0.,sign(best.y))*lip*.9,seed,lip);
}
Stroke stroke(vec2 uv,vec2 x,vec2 y) {
  float f=max(1.e-5,max(sqrt(abs(x.x*y.y-x.y*y.x)),.3*max(length(x),length(y))));
  float size=.42*breadth, k=max(0.,log2(15.*f/size)), rate=exp2(-floor(k))/size, t=smoothstep(.6,1.,fract(k));
  uv+=.05*size*(fleck(uv*4.1/size,x*4.1/size,y*4.1/size)-.5);
  // Far off one stroke covers several blocks.
  Stroke a=strokeAt(uv*rate+(k<1. ? block : vec2(0.)),f*rate);
  if(t<=0.) return a;
  Stroke b=strokeAt(uv*rate*.5,f*rate*.5);
  return Stroke(mix(a.slope,b.slope,t),mix(a.seed,b.seed,t),mix(a.lip,b.lip,t));
}
Stroke stroke(vec2 uv) { return stroke(uv,dFdx(uv),dFdy(uv)); }

// Dressed blocks for walls without a bond of their own, U along the course. Gives the
// share of the joint and sets the strokes of the block. No two courses break alike.
float coursed(vec2 q,vec2 dx,vec2 dy,vec2 size,out vec3 of) {
  float pixel=dot(abs(dx)+abs(dy),vec2(1.));
  vec2 k=q/size;
  // Low and high courses take turns, and each breaks its stones at its own length.
  k.y+=.16*sin(k.y*3.14159);
  float row=floor(k.y);
  vec3 course=pigment(vec2(mod(row,1024.),7.));
  k.x=k.x*(.72+.5*course.y)+.5*mod(row,2.)+course.x;
  vec2 id=floor(k), e=(.5-abs(fract(k)-.5))*size;
  float seen=1.-smoothstep(.10,.42,pixel/size.y);
  of=mix(vec3(.5),pigment(mod(id,1024.)+3.),seen);
  block=37.*of.xy;
  float ragged=.02*fleck(q*9.,dx*9.,dy*9.);
  return seen*(1.-smoothstep(.0,.012+pixel,min(e.x,e.y)-ragged))*mix(1.,.55,smoothstep(.02,.2,pixel/size.y));
}
float coursed(vec2 q,vec2 size,out vec3 of) { return coursed(q,dFdx(q),dFdy(q),size,of); }

vec3 bumped(Matter m,vec3 g,vec3 flow) {
  vec3 t=normalize(flow-g*dot(flow,g));
  return normalize(t*m.normal.x+cross(g,t)*m.normal.y+g*m.normal.z);
}

// Age settles where rain, feet and wind bring it. above is metres over the ground
// where a place knows them. The dark of the corners stands in elsewhere.
void aged(inout Matter m,vec3 n,vec3 g,vec3 p,float above) {
  mat3 V=mat3(viewMatrix);
  vec3 N=n*V, G=g*V;
  float ao=occlusion();
  float side=1.-abs(G.y);
  vec2 q=abs(G.y)>.62 ? p.xz : vec2(p.x*sign(G.z+.001)-p.z*sign(G.x+.001),p.y);
  vec2 qx=dFdx(q), qy=dFdy(q);
  float broad=fleck(q*.41,qx*.41,qy*.41), fine=fleck(q*1.73+broad,qx*1.73,qy*1.73);
  float grain=fleck(q*7.1,qx*7.1,qy*7.1);
  float corner=smoothstep(.93,.42,ao);
  float low=side*max(exp(-max(0.,above)*1.25),.62*corner*step(90.,above));
  float hollow=1.-m.cavity;

  const vec2 run=vec2(3.3,.21), thread=vec2(9.,.5);
  float streak=fleck(q*run+vec2(.4*broad,0.),qx*run,qy*run)*.7+.3*fleck(q*thread,qx*thread,qy*thread);
  float grime=uSoot*(side*smoothstep(.42,.78,streak)*(.45+.55*corner)+.55*corner*(.4+fine)+.7*low*(.4+fine));
  m.colour*=mix(vec3(1.),vec3(.40,.37,.38),clamp(grime,0.,.92));

  float damp=uAge.x*smoothstep(.34,.85,.95*low*(.55+fine)+max(0.,G.y)*(.8*broad+.75*hollow+.2*fine)-.1*side);
  wetness=max(wetness,.7*damp)*smoothstep(.35,.0,length(m.normal.xy))*smoothstep(.45,.85,m.cavity);
  m.colour*=mix(vec3(1.),vec3(.55,.55,.60),damp);

  float dust=uAge.z*smoothstep(.55,.95,N.y)*(.25+.75*corner)*smoothstep(.25,.7,broad+.3*hollow);
  m.colour=mix(m.colour,vec3(.44,.35,.25)*(.8+.4*grain),.62*dust);
  m.rough=mix(m.rough,.95,dust);

  float north=.5+.5*dot(G,vec3(-.37,.0,-.93));
  float wantsMoss=.95*low*(.35+.9*fine)+.65*hollow*(.45+.7*max(0.,G.y))+.22*north+.3*broad+.16*grain;
  float green=smoothstep(.0,.05,uAge.y*mossy)*smoothstep(.90,1.16,wantsMoss+.42*uAge.y);
  if(green>0.) {
    // The cushion ends where its own tufts end.
    vec4 cushion=textureGrad(uMatColour,vec3(q*1.6,${moss.layer}),qx*1.6,qy*1.6);
    green=smoothstep(.46,.58,green*.8+.55*(cushion.a-.5)+.25*(cushion.g-cushion.r));
    float far=smoothstep(8.,70.,length(vView));
    vec3 tuft=mix(vec3(.045,.058,.010),vec3(.20,.215,.040),mix(grain,.5,far))*(.7+.6*fine);
    tuft=mix(tuft*(.45+1.1*cushion.a),tuft,far);
    m.colour=mix(m.colour,tuft,green*.9);
    m.normal=normalize(mix(m.normal,vec3(.7*(grain-.5),.7*(fine-.5),1.),.6*green));
    m.rough=mix(m.rough,.95,green);
    wetness*=1.-green;
  }

  float lying=uAge.w*smoothstep(.02,.20,N.y-.66+.52*(broad-.5)+.34*(fine-.5)+.42*hollow+.10*corner-.2+.2*uAge.w);
  if(lying>0.) {
    m.colour=mix(m.colour,vec3(.72,.77,.84)*(.93+.14*grain),lying);
    m.normal=normalize(mix(m.normal,vec3(.2*(grain-.5),.2*(fine-.5),1.),.75*lying));
    m.rough=mix(m.rough,.62,lying);
    m.cavity=mix(m.cavity,1.,lying);
    wetness*=1.-lying;
  }
}

// Groups of cuts under one hand: they swell in the light, break off in the dark
// and close to clean black or clean white at either end.
vec3 graver(float value,vec2 uv,vec2 dx,vec2 dy,float height,vec3 ink) {
  const vec2 a=vec2(.7,2.1), b=vec2(1.9,13.), c=vec2(.23,.31);
  float pull=fleck(uv*a,dx*a,dy*a), swell=fleck(uv*b+pull,dx*b,dy*b);
  float hand=fleck(uv*c,dx*c,dy*c);
  // Half tones fall towards the black of the block.
  float v=value*(.70+.6*pull);
  v*=1.5*v/(v+.26);
  float duty=smoothstep(.03,.72,v+.42*(swell-.5)*smoothstep(.015,.14,value));
  uv.y+=.045*(height-.5);
  vec2 u=vec2(dx.x,dy.x), w=vec2(dx.y,dy.y);
  float bold=family(uv.y+.16*uv.x,w+.16*u,duty,8.);
  float slight=family(uv.y-.22*uv.x,w-.22*u,duty*.85,4.8);
  float mark=mix(bold,slight,smoothstep(.42,.58,hand));
  // Under the cuts lies the tone of the block itself, so that no face is only lines.
  return ink*(.44*v+mark*(.10+.80*smoothstep(.02,.65,v)));
}
vec3 graver(float value,vec2 uv,float height,vec3 ink) { return graver(value,uv,dFdx(uv),dFdy(uv),height,ink); }

// What the fires of a place give to this face. plain is the same without the relief.
vec3 firelight(vec3 n,vec3 g,out vec3 plain,out float hearth) {
  vec3 sum=vec3(0.);
  plain=vec3(0.);
  hearth=uForge;
  if(uFireCount==0) return sum;
  mat3 V=mat3(viewMatrix);
  vec3 p=vView*V, N=n*V, G=g*V;
  for(int i=0;i<uFireCount;i++) {
    vec3 way=uFires[i].xyz-p;
    float d=length(way), r=d/uFires[i].w;
    hearth=max(hearth,1.-smoothstep(.9,2.,r));
    if(r>=1.) continue;
    way/=d;
    float fall=(1.-r*r)*(1.-r*r)/(1.+18.*r*r), side=dot(G,way), open=smoothstep(-.12,.16,side);
    sum+=uFireInk[i]*(fall*open*max(0.,.10+.90*dot(N,way)));
    plain+=uFireInk[i]*(fall*open*max(0.,.10+.90*side));
  }
  return sum;
}

// A block cut by firelight: black until the light bites, then fine lines that swell with it
// over the matter itself. The colour is that of the stone in its light.
vec3 struck(vec3 c,vec2 uv,vec2 dx,vec2 dy,float height,float nick) {
  float v=grey(c), t=1.08*v*v/(v+.017);
  vec3 hue=c/max(v,1.e-5);
  const vec2 a=vec2(.8,5.3), b=vec2(.29,.37);
  float swell=fleck(uv*a,dx*a,dy*a), hand=fleck(uv*b+7.,dx*b,dy*b);
  float duty=smoothstep(.0,.17,t+.05*(swell-.5)*smoothstep(.002,.02,t));
  uv+=vec2(.02,.035)*(height-.5);
  vec2 u=vec2(dx.x,dy.x), w=vec2(dx.y,dy.y);
  float along=family(uv.y+.11*uv.x+.05*swell,w+.11*u,.10+.82*duty,4.4);
  float across=family(uv.x*.86-.42*uv.y,.86*u-.42*w,.05+.62*duty,5.2);
  float mark=mix(along,max(along*.8,across),smoothstep(.52,.60,hand)*.8);
  return hue*(t*mix(.42,1.45,mark)+.16*nick*sqrt(t));
}

// White stone in the sun keeps its joints: the brightest tones bend instead of clipping.
vec3 eased(vec3 c) {
  vec3 over=max(vec3(0.),c-.42);
  return min(c,vec3(.42))+over/(1.+1.25*over);
}

// Under the earth no sky lights the horizon. There the air itself carries the knife.
float sunken() { return gloom*(1.-smoothstep(.15,.45,grey(uHorizon)/max(.004,grey(uAmbient))))*step(grey(uDirect),.001); }

// m is matter in linear light, n its relief normal, g the face it lies on.
vec3 lightUp(Matter m,vec3 n,vec3 g,vec3 flow,vec2 uv) {
  mat3 V=mat3(viewMatrix);
  vec2 dx=dFdx(uv), dy=dFdy(uv);
  vec3 up=V[1], L=V*uSun, eye=-normalize(vView);
  float d=length(vView), far=smoothstep(14.,170.,d);
  float share=occlusion();
  // Feet, treads and stones press on the ground: the last centimetres are nearly black.
  vec3 open=ambientShare()*mix(.40,1.,smoothstep(.20,.80,share));
  float shine=sunlit(vView,g);
  vec3 seed=vec3(.5);
  float lip=0.;
  float paint=loaded*brush;
  if(paint>0.) {
    Stroke k=stroke(uv,dx,dy);
    vec3 t=normalize(flow-g*dot(flow,g));
    n=normalize(n+paint*mix(.62,.44,far)*(t*k.slope.x+cross(g,t)*k.slope.y));
    seed=k.seed;
    lip=k.lip*paint;
    // Each block was mixed once, rose, cream or lilac. The strokes on it differ little.
    vec3 hue=palette(fract(block.x*.027))*mix(vec3(1.),palette(seed.x),.52);
    m.colour*=mix(vec3(1.),hue*(1.+.36*(seed.y-.5)),paint);
    m.rough=mix(m.rough,.55,.3*paint);
  }
  float faces=smoothstep(-.10,.14,dot(g,L));
  float lit=max(0.,dot(n,L))*faces*shine;
  lit*=mix(.30,1.,m.cavity)*mix(.62,1.,smoothstep(.0,.5,share));
  float sky=.5+.5*dot(n,up);
  vec3 glare=mix(uHorizon,uAmbient*1.7,sunken());
  vec3 sulphur=mix(vec3(grey(glare)),glare,.42);
  vec3 sun=mix(uDirect*2.05,uDirect*.9+sulphur*1.25,gloom);
  // Shade is a colour of its own: violet where it faces the street, blue under the sky.
  vec3 cool=uAmbient*mix(vec3(.25,.17,.24),vec3(.60,.65,.84),sky);
  vec3 warm=uDirect*vec3(.085,.036,.018)*(1.-sky*.8);
  warm*=1.+2.6*loaded;
  vec3 dim=uAmbient*mix(.17,.44,sky)+sulphur*mix(.045,.15,sky);
  // Oil has no grey: light goes to butter, shade to violet.
  sun*=mix(vec3(1.),vec3(1.02,.88,.64),loaded);
  cool*=mix(vec3(1.),vec3(.78,.70,.93),loaded);
  vec3 fill=mix(cool+warm+uShadowFloor*.4,dim,gloom)*open*mix(.42,1.,m.cavity);
  float wet=wetness;
  float hearth;
  vec3 even, fire=firelight(n,g,even,hearth)*mix(.34,1.,m.cavity)*mix(.22,1.,share);
  lampLight+=fire;
  vec3 c=mix(m.colour,m.colour*m.colour*.9,.45*wet)*(sun*lit+fill+lampLight);

  float rough=mix(m.rough,.17,wet);
  float a2=rough*rough*rough*rough;
  vec3 h=normalize(eye+L);
  float nh=max(0.,dot(normalize(mix(n,g,.7*wet)),h));
  float peak=nh*nh*(a2-1.)+1.;
  float graze=pow(1.-clamp(dot(n,eye),0.,1.),5.);
  float gloss=(.034+.6*graze)*min(5.,.30*a2/(peak*peak));
  c+=sun*lit*gloss;
  vec3 mirror=reflect(-eye,normalize(mix(n,g,.8*wet)));
  float sheen=(.03+.75*graze)*(1.-rough)*(1.-rough)*share;
  c+=mix(uHorizon,sulphur*.7,gloom)*sheen*smoothstep(-.1,.5,dot(mirror,up));
  c+=lampLight*(1.-rough)*(1.-rough)*.30*(.2+graze);

  // The brush simplifies: warm light and cool shade break against each other,
  // hardly at arm's length and openly where the eye no longer finds texture.
  vec2 b=touch(uv,dx,dy)*(1.-loaded)*(1.-graven);
  float strength=mix(.055,.20,far)*(1.-.55*gloom);
  float glow=smoothstep(.02,.5,lit);
  c*=1.+strength*b.x*mix(.8,1.25,glow);
  c*=1.+strength*.55*b.y*mix(vec3(.2,-.1,-.6),vec3(.6,.1,-.5),glow);
  if(loaded>0.) {
    c+=sun*lit*lip*.14*sqrt(m.colour);
    c+=cool*open*lip*.05;
  }

  if(gloom>0.) {
    vec3 stone=mix(vec3(grey(c)),c,.36);
    // Where an edge catches the light the graver has left one white cut.
    float catches=dot(n-g,L)*faces*shine;
    float nick=smoothstep(.20,.42,catches+.28*(b.x+.2)*step(.0,catches))*m.cavity;
    vec3 cut=sulphur*(nick*(.20+.55*lit)*(1.-smoothstep(30.,130.,d)));
    vec3 dark=stone+cut*mix(.5,1.,sqrt(clamp(grey(m.colour)*3.,0.,1.)));
    if(graven>0.) {
      float value=grey(stone)*4.+.5*nick*lit;
      vec3 own=clamp(m.colour/max(.004,grey(m.colour)),vec3(.35),vec3(2.4));
      vec3 ink=mix(sulphur/max(.02,grey(sulphur)),vec3(1.,.98,.90),.62)*mix(vec3(1.),own,.55*sunken());
      dark=mix(dark,vec3(.0018,.0019,.0017)+graver(value,uv,dx,dy,m.height,ink),graven);
      // Near a hearth the block is cut by its light.
      if(hearth>0.) dark=mix(dark,vec3(.0009,.0009,.0011)+struck(c,uv,dx,dy,m.height,smoothstep(.25,.9,grey(fire)/max(.004,grey(even))-.72)*(1.-smoothstep(25.,120.,d))*m.cavity),hearth);
    }
    c=mix(c,dark,gloom);
  }
  return eased(c);
}

// The way of a site's own colour onto its matter. Light and dark of the stone stay,
// the hue moves towards what the builder chose.
vec3 dyed(vec3 colour,vec3 mean,vec3 wanted,float share) {
  return clamp(colour*mix(vec3(1.),clamp(wanted/max(mean,vec3(.015)),vec3(.12),vec3(4.)),share),0.,.92);
}

// One face of a known material in the light of its place. wanted is a true colour,
// share says how far the material follows it.
vec3 wrought(vec3 n,vec3 flow,vec2 uv,float tone,vec3 wanted,int layer,float scale,float share) {
  Matter m;
  if(layer==${oak.layer} || layer==${timber.layer} || layer==${canvas.layer} || layer==${bronze.layer} || layer==${iron.layer}) mossy=0.;
  if(layer<0) m=Matter(wanted*tone,.5,vec3(0.,0.,1.),.72,1.);
  else {
    // Paint fills the grain of what it covers, and hides it from across a square.
    vec2 q=uv/scale, qx=dFdx(q), qy=dFdy(q);
    float bare=1.-loaded*brush*smoothstep(18.,45.,length(vView));
    if(bare>0.) {
      m=matterAt(layer,q,qx,qy);
      m.normal.xy*=1.-.6*loaded*brush;
      m=Matter(mix(meanOf(layer),m.colour,bare),mix(.5,m.height,bare),normalize(vec3(m.normal.xy*bare,m.normal.z)),mix(.75,m.rough,bare),mix(1.,m.cavity,bare));
    } else m=Matter(meanOf(layer),.5,vec3(0.,0.,1.),.75,1.);
    m.colour=dyed(m.colour,meanOf(layer),wanted,share)*mix(.55,1.,tone);
    if(vCurvature>0.) m.colour*=1.+.34*vCurvature*m.height;
    vec3 p=worldAt();
    vec2 crusty=vec2(p.x+.7*p.z,p.y*1.2+.5*p.z), cx=dFdx(crusty), cy=dFdy(crusty);
    if(layer==${granite.layer} && gloom==0. && uAge.y>0.) {
      // Lichen in crusts, orange in the sun and grey-green out of it.
      float crust=fleck(crusty*3.1,cx*3.1,cy*3.1)*.6+fleck(crusty*11.,cx*11.,cy*11.)*.4;
      float up=(n*mat3(viewMatrix)).y;
      float grown=smoothstep(.62,.72,crust+.08*up)*m.cavity;
      m.colour=mix(m.colour,mix(vec3(.17,.17,.10),vec3(.30,.165,.045),smoothstep(.5,.65,fleck(crusty*.7,cx*.7,cy*.7))),.62*grown);
    }
    if(loaded==0. || length(vView)<90.) aged(m,bumped(m,n,flow),n,p,99.);
  }
  return lightUp(m,bumped(m,n,flow),n,flow,uv);
}

vec3 worked(vec3 n,vec3 flow,vec2 uv,float tone,vec3 colour) {
  settle();
  int layer=int(uMatter[vMatter]);
  if(layer<0) return wrought(n,flow,uv,tone,colour,layer,1.,1.);
  // Oil lays its own blocks where the library would bring a second bond.
  vec2 dx=dFdx(uv), dy=dFdy(uv);
  if(loaded>0.) {
    if(layer==${marble.layer}) {
      vec3 of;
      bool upright=abs(dot(normalize(flow),viewMatrix[1].xyz))>.7;
      if(upright) { uv=uv.yx; dx=dx.yx; dy=dy.yx; }
      bool lying=abs(dot(n,viewMatrix[1].xyz))>.9;
      if(lying) breadth=1.9;
      float joint=coursed(uv,dx,dy,lying ? vec2(2.1,1.15) : vec2(1.5,.74),of);
      colour*=(.86+.28*of.z)*(1.-.50*joint)*vec3(.86,.80,.73);
      layer=${trim.layer};
    }
    else if(layer==${oak.layer} || layer==${timber.layer}) brush=.3;
    else if(layer==${turquoise.layer}) brush=.4;
    else if(layer==${bronze.layer} || layer==${canvas.layer} || layer==${iron.layer} || layer==${polishedOnyx.layer}) brush=0.;
  }
  vec3 mean=meanOf(layer);
  // A grey only shades the material, a hue dyes it.
  float high=max(colour.r,max(colour.g,colour.b)), low=min(colour.r,min(colour.g,colour.b));
  vec3 wanted=mix(mean*colour,colour,smoothstep(.10,.30,(high-low)/max(.02,high)));
  if(gloom>0.) wanted=mean*mix(vec3(1.),colour/max(.05,grey(colour)),mix(.25,.70,graven*sunken()))*mix(.22,1.1,clamp(grey(colour)*1.6,0.,1.));
  return wrought(n,flow,uv,tone,wanted,layer,uStretch[vMatter],mix(.75,1.,gloom));
}
vec3 aired(vec3 c) { return mix(mix(uHorizon,uHorizon*.06,gloom),c,exp(-length(vView)/uHazeDistance)); }
`

// Rock and ground without charts of their own. Set px and py first: the change of
// the position across a pixel, taken near the origin.
export const rockGLSL=`
// Lay a material on one of the three walls of a cube round the pixel. The
// chart runs in world metres, its derivatives come from the near origin.
vec3 px,py;
Matter laid(int layer,int wall,vec3 p,vec3 N,float scale,out vec3 tilt) {
  vec3 s=vec3(N.x<0.?-1.:1.,1.,N.z<0.?-1.:1.);
  vec2 uv,a,b;
  if(wall==0) { uv=vec2(-p.z*s.x,p.y); a=vec2(-px.z*s.x,px.y); b=vec2(-py.z*s.x,py.y); }
  else if(wall==1) { uv=vec2(p.x,-p.z); a=vec2(px.x,-px.z); b=vec2(py.x,-py.z); }
  else { uv=vec2(p.x*s.z,p.y); a=vec2(px.x*s.z,px.y); b=vec2(py.x*s.z,py.y); }
  Matter m=matterAt(layer,uv/scale,a/scale,b/scale);
  vec2 n=m.normal.xy;
  tilt=wall==0 ? vec3(0.,n.y,-n.x*s.x) : wall==1 ? vec3(n.x,0.,-n.y) : vec3(n.x*s.z,n.y,0.);
  return m;
}
Matter two(Matter a,Matter b,float share,inout vec3 tilt,vec3 other) {
  float t=smoothstep(-.17,.17,share*2.-1.+.82*(b.height-a.height));
  tilt=mix(tilt,other,t);
  return Matter(mix(a.colour,b.colour,t),mix(a.height,b.height,t),vec3(0.,0.,1.),
    mix(a.rough,b.rough,t),mix(a.cavity,b.cavity,t));
}
// A mountain side: beds at four times the size for every fourfold distance, so
// that ledges and crevices stay when the pebbles are gone. split mixes in broken rock.
Matter cragAt(int beds,int broken,vec3 p,vec3 N,float split,out vec3 tilt) {
  float far=clamp(log2(max(1.,length(vView)/55.))*.5,0.,3.);
  float broad=exp2(2.*floor(far)), mixed=smoothstep(.2,.8,fract(far));
  vec3 w=pow(abs(N),vec3(6.));
  float across=w.x/(w.x+w.z+.0001);
  int wall=across>.5 ? 0 : 2;
  vec3 other;
  Matter c=laid(beds,wall,p,N,broad,tilt);
  if(mixed>.02) {
    Matter wide=laid(beds,wall,p,N,broad*4.,other);
    c=Matter(mix(c.colour,wide.colour,mixed),mix(c.height,wide.height,mixed),c.normal,
      mix(c.rough,wide.rough,mixed),mix(c.cavity,wide.cavity,mixed));
    tilt=mix(tilt,other,mixed);
  }
  // Where two walls of the cube meet, the split rock hides the corner.
  split=max(split,1.-smoothstep(.03,.30,abs(across-.5)));
  if(split>.02) c=two(c,laid(broken,wall,p,N,broad*2.2,other),split,tilt,other);
  return c;
}
`
