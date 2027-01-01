import { DoubleSide } from 'three'
import { plain, type Description, type MaterialFactory } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { gates, port, rain } from './plan.ts'

const all=[...gates,rain], f=(n:number)=>n.toFixed(4), n=all.length
const common=`
${realmGLSL}
uniform float uTime;
uniform vec4 uDreamer;
const vec3 sill[${n}]=vec3[](${all.map(g=>`vec3(${f(g.x+port.origin[0])},${f(g.y)},${f(g.z+port.origin[2])})`).join()});
const vec2 face[${n}]=vec2[](${all.map(g=>`vec2(${f(Math.cos(g.yaw))},${f(Math.sin(g.yaw))})`).join()});
const vec2 clear[${n}]=vec2[](${all.map(g=>`vec2(${f(g.w)},${f(g.h)})`).join()});
// The light each hour throws out of its door.
const vec3 tint[${n}]=vec3[](vec3(1.25,.50,.36),vec3(.30,.52,.30),vec3(.10,.17,.42),vec3(.95,.82,.58),vec3(.42,.27,.12));
vec3 inward(int k,vec3 p) { return vec3(face[k].x*p.x-face[k].y*p.z,p.y,-(face[k].y*p.x+face[k].x*p.z)); }
`
// Rays are counted from the sill: x across, y up, z through the door and away.
const hours=`${common}
vec3 stars(vec3 d) {
  vec2 q=vec2(atan(d.x,d.z),asin(clamp(d.y,-1.,1.)))*46.;
  vec3 s=pigment(floor(q)), t=pigment(floor(q*.5)+77.);
  float r=length(fract(q)-.2-.6*s.xy);
  float big=length(fract(q*.5)-.2-.6*t.xy);
  float w=max(fwidth(q.x),fwidth(q.y));
  return vec3(.75,.85,1.1)*(step(.62,s.z)*smoothstep(.09+w,.0,r)*(.3+1.2*s.x)+1.8*step(.80,t.z)*smoothstep(.055+w,.0,big));
}
float crest(float a,float seed,float rough) { return .6*fleck(vec2(a*rough+seed,seed*3.1))+.3*fleck(vec2(a*rough*2.7-seed,seed))+.1*fleck(vec2(a*rough*9.,seed)); }
// The same hills go on behind the frame, at another time.
vec3 country(int k,vec3 p,vec3 d) {
  float a=atan(d.x,d.z), up=d.y, t=uTime*.01;
  vec3 c, near, far, mist;
  if(k==0) {
    // The minute after sunrise.
    vec2 sun=vec2(a-.10,up-.085);
    float s=length(sun);
    c=mix(vec3(1.45,.58,.25),vec3(.86,.28,.34),smoothstep(.0,.22,up));
    c=mix(c,vec3(.30,.34,.68),smoothstep(.16,.72,up));
    float bars=smoothstep(.48,.62,fleck(vec2(a*2.2,up*19.-a)+vec2(t*.4,0.)))*smoothstep(.02,.12,up)*smoothstep(.75,.3,up);
    c=mix(c,vec3(1.8,.68,.44),bars*.7);
    c+=vec3(2.6,1.25,.45)*(exp(-s*9.)+3.*smoothstep(.062,.050,s));
    far=vec3(.72,.34,.42); near=vec3(.20,.13,.20); mist=vec3(1.45,.74,.52);
  } else if(k==1) {
    // A storm that has never come nearer.
    vec2 q=vec2(a*1.6,up*3.2);
    q+=.7*vec2(fleck(q*1.3+t),fleck(q.yx*1.7-t));
    float w=.55*fleck(q*2.1+vec2(t*1.2,0.))+.3*fleck(q*5.3-t)+.15*fleck(q*11.);
    c=mix(vec3(1.05,1.12,.50),vec3(.050,.080,.085),smoothstep(.0,.26,up+.25*(w-.5)));
    c*=.55+.95*smoothstep(.25,.8,w);
    float beat=floor(uTime*.034), hit=pigment(vec2(beat,3.)).x, age=fract(uTime*.034);
    float flash=step(.52,hit)*(exp(-age*26.)+.6*exp(-abs(age-.09)*60.));
    float path=a-(hit-.72)*1.3-.16*(fleck(vec2(up*7.,beat))-.5)-.05*(fleck(vec2(up*31.,beat))-.5);
    c+=flash*(vec3(.55,.62,.75)*(.3+w)+vec3(5.,5.4,6.)*smoothstep(.007,.0,abs(path))*step(.02,up)*smoothstep(.75,.4,up));
    far=vec3(.15,.21,.17); near=vec3(.045,.070,.050); mist=vec3(.42,.52,.33);
  } else if(k==2) {
    // Deep night, the moon risen into the middle of the door.
    c=mix(vec3(.045,.085,.22),vec3(.006,.012,.050),smoothstep(0.,.7,up));
    float band=exp(-pow((a*.8+up*.9-.42)*3.4,2.));
    c+=band*vec3(.09,.10,.20)*(.3+1.3*fleck(vec2(a,up)*7.));
    c+=stars(d);
    vec2 m=vec2(a+.09,up-.34);
    float r=length(m);
    float disc=smoothstep(.092,.088,r);
    vec3 moon=vec3(1.5,1.55,1.45)*(.55+.55*smoothstep(.25,.7,(.5*fleck(m*17.+3.)+.32*fleck(m*41.)+.18*fleck(m*97.))))*(.62+.38*sqrt(max(0.,1.-r*r/.0085)));
    c=mix(c,moon,disc);
    c+=vec3(.16,.22,.42)*exp(-r*5.5)*(1.-disc);
    far=vec3(.030,.052,.13); near=vec3(.012,.022,.052); mist=vec3(.10,.15,.32);
  } else {
    // Noon over a white sea. There is no shadow in it.
    c=mix(vec3(1.12,1.10,.96),vec3(.16,.50,.98),smoothstep(-.02,.62,up));
    vec2 q=vec2(a*1.5,up*2.6);
    float w=.6*fleck(q*2.3+vec2(t*.3,0.))+.3*fleck(q*6.1)+.1*fleck(q*15.);
    c=mix(c,vec3(1.30,1.27,1.18)*(.80+.30*fleck(q*5.+1.)),smoothstep(.50,.62,w+.24*exp(-pow((up-.24)*6.,2.)))*smoothstep(.02,.1,up));
    far=vec3(.42,.66,.72); near=vec3(.62,.53,.26); mist=vec3(1.05,1.04,.92);
  }
  float h1=.030+.13*(crest(a,1.3+float(k),2.1)-.25), h2=-.035+.15*(crest(a,5.1+float(k),3.3)-.32);
  float w=max(fwidth(up),.0015);
  c=mix(c,mix(far,mist,.35+.3*smoothstep(h1,h1-.09,up)),smoothstep(h1+w,h1-w,up));
  c=mix(c,mix(far*.55+near*.3,mist,.30*smoothstep(h2,h2-.12,up)),smoothstep(h2+w,h2-w,up));
  if(up<-.004) {
    // Their grass, and our trail running on through it.
    float s=min((p.y+.35)/-up,400.);
    vec2 g=(p+d*s).xz;
    float blades=.55*fleck(g*vec2(7.,2.6))+.45*fleck(g*1.1);
    float lie=smoothstep(1.5,.9,abs(g.x-1.4*sin(g.y*.09)*smoothstep(0.,18.,g.y)));
    vec3 turf=mix(near*(.55+1.0*blades),mix(near,mist,.42)*(.7+.5*fleck(g*3.)),lie*.8);
    if(k==3) turf=mix(turf,vec3(.95,.80,.42)*(.6+.7*blades),.5);
    turf=mix(turf,mist*.85,1.-exp(-s/70.));
    if(k==0) turf+=vec3(.9,.36,.14)*pow(max(0.,1.-abs(a-.10)*2.2),3.)*smoothstep(.4,.9,blades)*exp(-s/60.);
    if(k==2) turf+=vec3(.10,.15,.28)*pow(max(0.,1.-abs(a+.09)*2.),3.)*smoothstep(.45,.9,blades);
    c=mix(c,turf,smoothstep(420.,60.,s));
  }
  c=mix(c,mist,.34*exp(-pow((up-.005)*16.,2.)));
  return c;
}

// --- a steep street of the waking world, in rain
const float drop0=.62;
float road(float z) { return -drop0-.155*z; }
vec3 lampAt(int i) { float z=5.+9.5*float(i); return vec3(i%2==0?-2.75:2.75,road(z)+3.5,z); }
float glint(vec3 o,vec3 d,vec3 l,float sharp) {
  float t=max(0.,dot(l-o,d));
  float r=length(o+d*t-l);
  return exp(-r*sharp)+.12*exp(-r*sharp*.18);
}
vec3 gasTown(vec3 o,vec3 d,bool wet) {
  vec3 murk=mix(vec3(.085,.058,.040),vec3(.016,.020,.032),smoothstep(-.05,.5,d.y));
  float side=d.x>0.?1.:-1., tw=(side*3.9-o.x)/(abs(d.x)<1e-4?1e-4*side:d.x);
  float tg=(-drop0-o.y-.155*o.z)/min(-1e-4,d.y+.155*d.z);
  if(d.y+.155*d.z>=0.) tg=1e4;
  vec3 c=murk;
  float t=1e4;
  if(tw>0.&&tw<tg) {
    vec3 p=o+d*tw;
    // Houses six metres wide, each a step lower than the last.
    float lot=floor(p.z/6.3), u=fract(p.z/6.3), base=road((lot+.5)*6.3);
    vec3 s=pigment(vec2(lot*3.+side*17.,5.));
    float high=7.6+3.*s.x, y=p.y-base;
    if(p.z>0.&&y<high) {
      t=tw;
      float brick=mix(.8,1.,fleck(vec2(p.z*3.,p.y*9.)));
      vec3 wall=mix(vec3(.070,.036,.027),vec3(.050,.045,.043),s.y)*brick;
      vec2 g=vec2(fract(u*3.)-.5,fract((y-.5)/2.7)-.5);
      vec3 w=pigment(vec2(floor(u*3.)+lot*7.,floor((y-.5)/2.7)+side*9.));
      float px=max(fwidth(g.x),fwidth(g.y))+.004;
      float pane=smoothstep(.25+px,.25-px,abs(g.x))*smoothstep(.33+px,.33-px,abs(g.y))*step(.5,y);
      float bar=smoothstep(.0,.035,min(abs(g.x),min(abs(g.y+.0),abs(abs(g.x)-.13)+.012)));
      float on=step(.42,w.x);
      wall=mix(wall,on*vec3(1.9,.86,.24)*(.55+.6*w.y)*bar+(1.-on)*vec3(.016,.021,.028),pane);
      wall+=vec3(.15,.12,.08)*smoothstep(.31,.28,abs(g.x))*smoothstep(.36,.345,abs(g.y))*(1.-pane);
      wall*=1.-.6*step(u,.012);
      float eave=smoothstep(.35,.0,high-y);
      c=mix(wall,vec3(.012),eave);
      float l=0.;
      for(int i=0;i<4;i++) { vec3 q=lampAt(i)-p; l+=1./(1.+.9*dot(q,q)); }
      c+=vec3(1.,.55,.20)*l*(.30+.30*brick);
    }
  } else if(tg<1e3) {
    vec3 p=o+d*tg;
    if(p.z>0.) {
      t=tg;
      vec2 q=vec2(p.x*4.2,p.z*3.3); q.x+=.5*mod(floor(q.y),2.);
      vec2 g=abs(fract(q)-.5);
      float px=max(fwidth(q.x),fwidth(q.y));
      float joint=smoothstep(.40,.49,max(g.x,g.y))*smoothstep(.6,.2,px);
      float pave=smoothstep(2.35,2.45,abs(p.x));
      c=mix(vec3(.030,.031,.034)*(.7+.7*pigment(floor(q)).x),vec3(.012),joint);
      c=mix(c,vec3(.055,.052,.050),pave);
      float l=0.;
      for(int i=0;i<4;i++) { vec3 k=lampAt(i)-p; l+=1./(1.+.5*dot(k,k)); }
      c+=vec3(1.,.55,.2)*l*.30;
    }
  }
  float f=1.-exp(-min(t,300.)/62.);
  c=mix(c,murk,f);
  for(int i=0;i<4;i++) { vec3 l=lampAt(i); if(l.z-o.z>.3) c+=vec3(2.8,1.5,.52)*glint(o,d,l,wet?4.2:7.5)*(l.z<t+1.?1.:.0)*exp(-l.z/50.); }
  return c;
}
vec3 behindGlass(vec2 at,vec3 o,vec3 d) {
  // Beads stand on the pane, and some of them run.
  vec2 lens=vec2(0.);
  float rim=0.;
  for(int k=0;k<2;k++) {
    float s=k==0?5.5:12.;
    vec2 q=at*s;
    vec3 col=pigment(vec2(floor(q.x),31.+float(k)));
    q.y+=uTime*(k==0?.028:.003)*(.4+col.x)+col.y*9.;
    vec3 h=pigment(floor(q)+float(k)*53.);
    vec2 g=fract(q)-vec2(.3+.4*h.x,.3+.4*h.y);
    g.y*=.72;
    float r=.10+.15*h.z, b=smoothstep(r,r*.75,length(g))*step(k==0?.98:1.12,h.x+h.z*.5);
    lens+=b*g/r*.55;
    rim=max(rim,b*smoothstep(.55*r,r,length(g)));
  }
  vec3 e=normalize(d+vec3(-lens.x,-lens.y,0.)*.9);
  vec3 p=vec3(at,0.);
  vec3 c=gasTown(p,e,false);
  // The street shines: look once more, from the water.
  float tg=(-drop0-p.y)/min(-1e-4,e.y+.155*e.z);
  if(e.y+.155*e.z<0.) {
    vec3 g=p+e*tg;
    float side=abs(g.x);
    if(side<3.9&&g.z>0.&&g.z<60.) {
      vec3 up=normalize(vec3(.05*(fleck(g.xz*4.)-.5)+.03*sin(g.z*9.+uTime*.3),1.,.155+.10*(fleck(g.zx*6.+uTime*.1)-.5)));
      vec3 r=reflect(e,up);
      c+=gasTown(g+vec3(0.,.02,0.),r,true)*(.16+.84*pow(1.-max(0.,dot(up,-e)),3.))*(side>2.4?.45:.9);
    }
  }
  // Rain between the lamps.
  for(int k=0;k<3;k++) {
    float far=2.5+4.*float(k);
    vec2 q=(p+e*(far/max(.2,e.z))).xy*vec2(9.,.75);
    vec3 h=pigment(vec2(floor(q.x),float(k)*7.));
    q.y+=uTime*(.55+.25*h.x);
    float line=smoothstep(.5,.0,abs(fract(q.x)-.5)*(3.5+float(k)*2.))*smoothstep(.75,1.,fract(q.y*.5+h.y));
    c+=vec3(.16,.14,.115)*line*.28;
  }
  // And one who looks out: a hood, and in it the traveller's own face.
  vec3 D=inward(${n-1},uDreamer.xyz-vView*mat3(viewMatrix))+vec3(at,0.);
  float dz=max(.25,-D.z);
  vec3 h=o+d*((dz-o.z)/max(.05,d.z));
  vec2 q=vec2(h.x-D.x,h.y-D.y);
  float mask=0.;
  vec3 who=vec3(0.);
  if(uDreamer.w>0.&&dz<16.) {
    float half0=mix(.40,.185,smoothstep(0.,1.45,q.y));
    float cloak=smoothstep(half0+.02,half0-.02,abs(q.x))*step(-.05,q.y)*smoothstep(1.56,1.5,q.y);
    float hood=smoothstep(.02,-.02,length((q-vec2(0.,1.66))*vec2(1.,.80))-.168);
    mask=max(cloak,hood);
    float folds=.5+.5*sin(q.x*38.+3.*sin(q.y*3.));
    who=vec3(.030,.042,.085)*(.6+.7*folds);
    vec2 m=q-vec2(0.,1.655);
    float skin=smoothstep(.012,-.012,length(m*vec2(1.18,.86))-.100);
    vec3 pale=vec3(.62,.43,.31)*(.62+.38*smoothstep(-.09,.05,m.x))*(1.-.42*smoothstep(.03,.095,m.y));
    float eyes=smoothstep(.019,.010,length((vec2(abs(m.x)-.034,m.y-.012))*vec2(.72,1.35)));
    float mouth=smoothstep(.006,.002,abs(m.y+.050))*smoothstep(.030,.018,abs(m.x));
    float nose=smoothstep(.013,.004,abs(m.x-.004))*smoothstep(-.034,-.022,m.y)*smoothstep(.012,-.004,m.y);
    pale*=1.-.86*eyes-.40*mouth-.22*nose;
    who=mix(who,pale,skin);
  }
  float graze=pow(1.-max(0.,d.z),3.);
  c=mix(c,who+c*.10,mask*(.80-.2*graze)*smoothstep(16.,10.,dz));
  c+=uHorizon*(.012+.22*graze);
  c+=vec3(.30,.24,.17)*rim*.35;
  return c;
}
vec3 surface() {
  int k=clamp(int(floor(doorOf(vColour.g)+.5)),0,${n-1});
  vec3 w=vView*mat3(viewMatrix), p=inward(k,worldAt()-sill[k]), d=normalize(inward(k,w));
  // From behind one looks into the same hour the other way.
  bool rear=d.z<0.;
  if(rear) { d.z=-d.z; d.x=-d.x; p.x=-p.x; }
  vec3 c;
  if(k==${n-1}) {
    c=rear?vec3(.012,.014,.018)+uHorizon*.05*pow(1.-d.z,2.):behindGlass(p.xy,p,d);
    c=clamp(c,0.,2.2);
  } else {
    c=country(k,p,d);
    // The air trembles where the two hours meet.
    vec2 e=min(vec2(clear[k].x*.5-abs(p.x),1e3),vec2(clear[k].y-p.y,p.y));
    float edge=min(e.x,e.y);
    c+=tint[k]*.55*exp(-edge*3.4)*(.55+.45*fleck(vec2(p.x*3.+p.y*3.,uTime*.05)));
  }
  return mix(uHorizon,c,exp(-length(vView)/uHazeDistance));
}`
// Linear values of the greens the bake wrote down, back to the number of the door.
const key=`float doorOf(float g) {
  float s=g<=.0031308?g*12.92:1.055*pow(g,1./2.4)-.055;
  return (s*255.-20.)/40.;
}`

const spill=`${common}${key}
float lying;
vec3 surface() {
  int k=clamp(int(floor(doorOf(vColour.g)+.5)),0,${n-1});
  vec3 p=inward(k,worldAt()-sill[k]);
  float q=abs(p.z), wide=clear[k].x*.5*(1.+.075*q);
  float soft=.18+.10*q;
  float side=smoothstep(wide+soft,wide-soft,abs(p.x));
  float far=smoothstep(${f(17)},2.,q);
  lying=side*far*(k==2?.72:k==${n-1}?.30:.46)*smoothstep(170.,70.,length(vView));
  float leaf=.62+.7*fleck(p.xz*vec2(3.1,2.3));
  vec3 c=tint[k]*(k==2?.32:.62)*leaf;
  return aired(c);
}`
const frames=`${common}
vec3 surface() {
  vec3 n=normalize(vNormal), t=normalize(vFlow), N=n*mat3(viewMatrix), at=worldAt();
  for(int k=0;k<${n};k++) {
    vec3 p=inward(k,at-sill[k]);
    if(abs(p.x)>7.||abs(p.z)>7.||p.y>16.||p.y<-3.) continue;
    // Jambs, lintel and sill stand in the light of their own hour.
    vec3 m=inward(k,N), q=vec3(clamp(p.x,-clear[k].x*.4,clear[k].x*.4),clamp(p.y,.5,clear[k].y-.5),0.);
    vec3 to=q-p;
    float r=length(to);
    lampLight+=tint[k]*(k==2?2.0:1.25)*max(0.,dot(m,to/r)+.12)/(.55+r*r*.9)*(.35+.65*occlusion());
  }
  return impasto(n,t,vChart,vTone,vColour*uInks[vInk],1.);
}`
export const paint:MaterialFactory=ctx=>{
  const base:Description={...plain(ctx),side:DoubleSide},name=ctx.object.name
  if(name==='hours') return {...base,surface:key+hours}
  if(name==='spill') return {...base,surface:spill,alpha:'lying'}
  return name==='frames'?{...base,surface:frames}:{...base,surface:`${realmGLSL}
    vec3 surface(){ return impasto(normalize(vNormal)*(gl_FrontFacing?1.:-1.),normalize(vFlow),vChart,vTone,vColour*uInks[vInk],1.); }`}
}
