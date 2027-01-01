import { DoubleSide } from 'three'
import { plain, type Description, type MaterialFactory } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { court, crown, hall, port, square } from './plan.ts'
import { long, script } from './parts.ts'

const f=(n:number)=>n.toFixed(4)
const common=`
${realmGLSL}
uniform float uTime;
vec3 turned(vec3 p) { return vec3(${f(Math.cos(port.yaw))}*p.x-${f(Math.sin(port.yaw))}*p.z,p.y,${f(Math.sin(port.yaw))}*p.x+${f(Math.cos(port.yaw))}*p.z); }
vec3 local() { return turned(worldAt()-vec3(${f(port.origin[0])},0.,${f(port.origin[2])})); }
vec3 heaven(vec3 ray) {
  float h=max(0.,ray.y), s=max(0.,dot(ray,uSolar));
  return mix(uHorizon*1.05,uAmbient*vec3(.42,.52,.80),smoothstep(0.,.62,h))+uDirect*(.5*pow(s,10.)+2.*pow(s,200.));
}`

// Rows of a script nobody can read. q runs along a row, x counts letters and y counts rows.
const hand=`
float letters(vec2 q,float wide) {
  float row=floor(q.y), v=fract(q.y);
  float x=q.x+row*7.31, cell=floor(x), u=fract(x);
  vec3 a=pigment(vec2(cell,row*3.)), b=pigment(vec2(cell+91.,row*5.+13.));
  float gap=step(.86,a.z);
  float px=max(fwidth(q.x),fwidth(q.y));
  float body=smoothstep(.20,.26,v)*smoothstep(.80,.74,v);
  float stem=1.-smoothstep(.07,.10+px,abs(u-.25-.5*a.x-.12*(v-.5)));
  float foot=1.-smoothstep(.05,.08+px,abs(v-(.3+.4*b.x)));
  float bow=1.-smoothstep(.05,.08+px,abs(length((vec2(u,v)-vec2(.3+.4*b.y,.5))*vec2(1.,1.3))-.22));
  float ink=max(max(stem*step(.18,b.z),foot*step(.35,a.y)*step(.12,u)*step(u,.9)),bow*step(.55,b.y));
  // Past reading distance a row is a grey thread, then a stain.
  ink=mix(ink,.36,smoothstep(.18,.55,px));
  body=mix(body,.55,smoothstep(.5,1.2,fwidth(q.y)));
  return (1.-gap)*ink*body*wide;
}
vec3 reedpaper(vec2 q,float k) {
  float fibre=.5*fleck(q*vec2(1.3,38.)*k)+.5*fleck(q*vec2(41.,1.1)*k);
  float age=fleck(q*k*1.7)*.6+fleck(q*k*6.)*.4;
  vec3 c=mix(vec3(.60,.395,.155),vec3(.79,.61,.31),smoothstep(.2,.75,age));
  return c*(.80+.42*fibre);
}`

const papers=(page:boolean)=>`${common}${hand}
vec3 surface() {
  settle();
  vec3 n=normalize(vNormal), t=normalize(vFlow);
  if(!gl_FrontFacing) n=-n;
  if(vMatter!=${script} && vMatter!=${long}) return impasto(n,t,vChart,vTone,vColour,1.);
  vec2 q=vChart;
  float ink, k=1., edge;
  ${page?`
  // From the far edge down to the near one: twenty rows, and where the last should be, nothing.
  float down=(60.-q.y)/2.55;
  k=.035;
  ink=letters(vec2(q.x*.62,down),1.)*step(2.,down)*step(down,21.)*step(4.,q.x)*step(q.x,62.);
  edge=min(min(q.x*.2,68.-q.x),min(q.y,59.-q.y))*.25;`:`
  if(vMatter==${long}) {
    // The same column again under each pair of hands.
    float u=mod(q.x+.55,2.1), row=(q.y-.09)/.094;
    ink=letters(vec2(u*17.,row),1.)*step(.16,u)*step(u,1.94)*step(0.,row)*step(row,10.);
    edge=min(q.y,1.22-q.y);
  } else {
    float row=(q.y-.05)/.048;
    ink=letters(vec2(q.x*34.,row),1.)*step(.03,q.x)*step(q.x,.37)*step(0.,row)*step(row,10.);
    edge=min(q.x,.4-q.x);
    k=2.;
  }`}
  vec3 c=reedpaper(q,k);
  c*=mix(.62,1.,smoothstep(0.,${page?'.5':'.045'},edge));
  c=mix(c,vec3(.075,.040,.022),.86*ink);
  Matter m=Matter(c,.5,vec3(0.,0.,1.),.7,1.);
  // The sun stands behind the sheet as often as before it.
  vec3 L=mat3(viewMatrix)*uSun;
  float behind=max(0.,-dot(n,L));
  lampLight=uDirect*vec3(1.25,.80,.36)*(${page?'1.9*pow(behind,.6)+.22':'.34*behind+.08'});
  ${page?'':`vec3 p=local();
  lampLight+=vec3(1.,.70,.36)*.85*smoothstep(${f(hall.front+3)},${f(hall.front-6)},p.z);`}
  return aired(lightUp(m,n,n,t,q));
}`

// A lamp behind thin horn. Far off the panes come out of their reveals, where the coarser walls have none.
const lights=`${common}
vec3 surface() {
  vec3 n=normalize(vNormal);
  vec3 seed=pigment(floor(vColour.rr*vec2(977.,431.))+vec2(17.,5.));
  float low=smoothstep(.0,.55,fleck(vChart*vec2(2.1,1.3)+seed.xy*9.));
  float on=max(smoothstep(.30,.36,seed.x),step(vColour.g,.5));
  vec3 ray=reflect(normalize(vView),n)*mat3(viewMatrix);
  vec3 c=vec3(.03,.022,.016)+heaven(vec3(ray.x,abs(ray.y),ray.z))*(.10+.5*pow(1.-abs(dot(n,normalize(vView))),4.))*(.4+.6*occlusion());
  c+=on*mix(vec3(.75,.24,.045),vec3(1.7,.86,.27),low)*(.55+.55*seed.y)*(.95+.05*sin(uTime*.4+seed.z*30.));
  return aired(c);
}`

const pool=`${common}
// What the front of the library looks like to the water.
vec3 mirrored(vec3 p,vec3 r) {
  float t=(${f(hall.front+2)}-p.z)/min(-.001,r.z);
  vec3 h=p+r*t;
  vec3 c=heaven(r);
  if(r.z<0.) {
    float x=abs(h.x), y=h.y-${f(crown)};
    float roof=19.+11.5*1.9*sqrt(min(1.,x/46.))*(1.-.62*min(1.,x/46.));
    float wall=step(x,33.)*step(y,17.), leaf=step(x,46.)*step(abs(y-roof-2.),3.2), arch=step(length(vec2(x,max(0.,y-7.4)*1.4)),8.);
    float shaft=step(mod(x-9.2,7.9),1.5)*step(x,36.)*step(y,roof);
    c=mix(c,vec3(.62,.36,.13)*uDirect,wall*.85);
    c=mix(c,vec3(.95,.55,.20)*.5,arch*wall);
    c=mix(c,vec3(.92,.62,.27)*uDirect,max(shaft*.8,leaf));
    c=mix(c,vec3(.45,.27,.11)*uDirect,step(x,60.)*step(y,0.)*.9);
  }
  return c;
}
vec3 surface() {
  vec3 p=local(), d=normalize(vView)*mat3(viewMatrix);
  float w=uTime*.02;
  vec2 q=p.xz;
  vec3 n=normalize(vec3(.034*(fleck(q*1.1+w)-.5)+.020*(fleck(q*4.3-w*2.)-.5),1.,.030*(fleck(q.yx*1.3-w)-.5)+.020*(fleck(q*3.7+w*2.)-.5)));
  vec3 e=turned(d);
  vec3 r=reflect(e,n);
  r.y=abs(r.y)+.001;
  float fres=.05+.95*pow(1.-max(0.,dot(n,-e)),4.);
  float shade=sunlit(vView,normalize(vNormal));
  vec3 bed=mix(vec3(.012,.085,.085),vec3(.030,.24,.21),.35+.65*shade)*(.75+.5*fleck(q*.8))*(.5+.5*occlusion());
  float web=smoothstep(.10,.0,abs(fleck(q*2.6+vec2(w*3.,-w*2.))-.5))*shade;
  bed+=vec3(.05,.13,.09)*web;
  vec3 c=mix(bed,p.y>${f(square)}?mirrored(p,r):heaven(r),clamp(fres+.05,0.,1.));
  return aired(c);
}`

const lamps=[-97,-113,-129].flatMap(z=>[[-6,z],[6,z]])
// Light in the hall: bowls overhead, and the evening itself, thrown back by a hundred thousand pages.
const inside=`${common}
const vec3 bowls[${lamps.length}]=vec3[](${lamps.map(([x,z])=>`vec3(${f(x)},${f(crown+7.2)},${f(z)})`).join()});
vec3 surface() {
  vec3 n=normalize(vNormal), t=normalize(vFlow), p=local(), N=n*mat3(viewMatrix);
  if(!gl_FrontFacing) { n=-n; N=-N; }
  float within=smoothstep(33.,31.,abs(p.x))*smoothstep(${f(hall.front+1.6)},${f(hall.front-1)},p.z)*smoothstep(${f(court.wall+3)},${f(hall.back)},p.z);
  if(within>0.) {
    for(int i=0;i<${lamps.length};i++) {
      vec3 to=bowls[i]-p;
      float r2=dot(to,to);
      lampLight+=vec3(1.,.60,.24)*8.5/(2.+.62*r2)*within;
    }
    lampLight+=vec3(.95,.60,.26)*within*(.05+.10*max(0.,-N.y)+.10*smoothstep(${f(crown+2)},${f(crown+30)},p.y))*(.3+.7*occlusion());
  }
  // One small lamp for whoever has read this far, and a line of white under the leaf.
  vec3 to=vec3(1.9,${f(crown+2.6)},${f(court.wall+3)})-p;
  lampLight+=vec3(1.,.66,.30)*7./(1.2+.42*dot(to,to))*step(p.z,${f(hall.back-.9)})*step(abs(p.x),14.5);
  if(p.z<${f(court.wall+1)}&&p.y<${f(crown+.045)}&&abs(p.x)<.6) return vec3(1.9,1.95,1.85);
  return impasto(n,t,vChart,vTone,vColour*uInks[vInk],1.);
}`
const beams=`${common}
float dust;
vec3 surface() {
  vec2 q=vChart;
  float along=fract(q.x/55.7);
  dust=.14*smoothstep(0.,.05,along)*smoothstep(1.,.5,along)*(.80+.20*sin(q.x*.31+uTime*.01)*sin(q.y*1.3+q.x*.05))*smoothstep(3.,14.,length(vView));
  return uDirect*vec3(1.5,1.1,.66);
}`

export const paint:MaterialFactory=ctx=>{
  const base:Description={...plain(ctx),side:DoubleSide}, name=ctx.object.name
  if(name==='library-page'||name==='papyrus-long') return {...base,surface:papers(name==='library-page')}
  if(name==='library-shafts') return {...base,surface:beams,alpha:'dust'}
  if(name==='water') return {...base,surface:pool}
  if(name==='lights') return {...base,surface:lights,vertex:`
    void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
      float d=length((modelViewMatrix*vec4(p,1.)).xyz);
      p+=n*.42*smoothstep(34.,52.,d);
    }`}
  return {...base,surface:inside}
}
