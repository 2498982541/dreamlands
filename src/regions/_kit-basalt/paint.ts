import type { IUniform } from 'three'
import { materials } from '../../render/material-layout.ts'
import type { MaterialFactory } from '../../render/material.ts'
import { plain } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import type { Front } from '../dylath-leen/plan.ts'

const { granite,timber,oak,iron,canvas,ash }=materials

// Black basalt under a grey sky and a few lamps. The matter comes from the shared
// library, the breaks, joints and worn arrises of each column from its own faces.
const surface=(rooms:number)=>`
${realmGLSL}
uniform float uTime;
uniform vec4 uTown; // origin x, z and the turn of the town
uniform vec4 uChart; // corner x, z, 1/span, side of the light chart
uniform vec2 uFlame; // lowest flame, range
uniform vec4 uRooms[${rooms}]; // x, z and the turn of every tavern
uniform sampler2D uLamps;

vec4 chartAt(vec2 p) {
  vec2 q=(p-uChart.xy)*uChart.z*uChart.w-.5;
  if(any(lessThan(q,vec2(1.))) || any(greaterThan(q,vec2(uChart.w-3.)))) return vec4(0.,.5,.5,0.);
  ivec2 i=ivec2(q); vec2 f=fract(q);
  return mix(mix(texelFetch(uLamps,i,0),texelFetch(uLamps,i+ivec2(1,0),0),f.x),
    mix(texelFetch(uLamps,i+ivec2(0,1),0),texelFetch(uLamps,i+1,0),f.x),f.y);
}
// Every face starts at another place of the bed, which hides the repeat for a quarter of the reads.
Matter cut(int layer,vec2 metres) {
  vec2 uv=metres/uMatMetres[layer];
  Matter m=matRead(layer,uv,dFdx(uv),dFdy(uv));
  m.rough=clamp(m.rough,.12,1.);
  return m;
}
// Soot in streaks, damp and black moss at the foot. No dust and no snow lie here.
void weathered(inout Matter m,vec3 G,vec3 p,float above,bool stone) {
  float side=1.-abs(G.y), corner=smoothstep(.93,.42,occlusion());
  vec2 q=abs(G.y)>.62 ? p.xz : vec2(p.x*sign(G.z+.001)-p.z*sign(G.x+.001),p.y);
  float low=side*exp(-above*1.25), fine=fleck(q*1.73);
  float streak=side>.4 ? fleck(vec2(q.x*3.3+.4*fine,q.y*.21)) : 0.;
  float grime=uSoot*(side*smoothstep(.42,.78,streak)*(.45+.55*corner)+.55*corner*(.4+fine)+.7*low*(.4+fine));
  m.colour*=mix(vec3(1.),vec3(.40,.37,.38),min(grime,.92));
  float hollow=1.-m.cavity;
  float damp=uAge.x*smoothstep(.34,.85,.95*low*(.55+fine)+max(0.,G.y)*(.4+.75*hollow+.2*fine)-.1*side);
  wetness=.7*damp*smoothstep(.45,.85,m.cavity);
  m.colour*=mix(vec3(1.),vec3(.55,.55,.60),damp);
  if(!stone) return;
  float wants=.95*low*(.35+.9*fine)+.65*hollow*(.45+.7*max(0.,G.y))+.11*(1.-dot(G,vec3(.37,0.,.93)))+.30*fine+.08;
  float green=smoothstep(.90,1.16,wants+.42*uAge.y)*smoothstep(.0,.05,uAge.y);
  if(green<=0.) return;
  green*=smoothstep(.25,.6,m.height+.35*fine);
  m.colour=mix(m.colour,vec3(.017,.022,.009)*(.6+1.3*m.height),green*.9);
  m.rough=mix(m.rough,.95,green);
  wetness*=1.-green;
}
// lightUp for a town that knows one weather. It leaves out the brushwork of the other
// lands and asks for no shadow where the face is turned from the sun.
vec3 overcast(Matter m,vec3 n,vec3 g) {
  mat3 V=mat3(viewMatrix);
  vec3 up=V[1], L=V*uSun, eye=-normalize(vView);
  float share=occlusion(), facing=dot(g,L);
  vec3 open=ambientShare()*mix(.40,1.,smoothstep(.20,.80,share));
  float faces=smoothstep(-.10,.14,facing);
  if(faces>0.) faces*=sunlit(vView,g);
  float lit=max(0.,dot(n,L))*faces*mix(.30,1.,m.cavity)*mix(.62,1.,smoothstep(.0,.5,share));
  float sky=.5+.5*dot(n,up);
  vec3 sulphur=mix(vec3(grey(uHorizon)),uHorizon,.42), sun=uDirect*.9+sulphur*1.25;
  vec3 fill=(uAmbient*mix(.17,.44,sky)+sulphur*mix(.045,.15,sky))*open*mix(.42,1.,m.cavity);
  vec3 c=mix(m.colour,m.colour*m.colour*.9,.45*wetness)*(sun*lit+fill);
  float rough=mix(m.rough,.17,wetness), a2=rough*rough*rough*rough;
  float nh=max(0.,dot(normalize(mix(n,g,.7*wetness)),normalize(eye+L))), peak=nh*nh*(a2-1.)+1.;
  float graze=pow(1.-clamp(dot(n,eye),0.,1.),5.);
  c+=sun*lit*(.034+.6*graze)*min(5.,.30*a2/(peak*peak));
  vec3 mirror=reflect(-eye,normalize(mix(n,g,.8*wetness)));
  c+=sulphur*.7*(.03+.75*graze)*(1.-rough)*(1.-rough)*share*smoothstep(-.1,.5,dot(mirror,up));
  float catches=dot(n-g,L)*faces;
  float nick=smoothstep(.20,.42,catches+.28*(m.height-.3)*step(.0,catches))*m.cavity;
  return mix(vec3(grey(c)),c,.36)+sulphur*(nick*(.20+.55*lit)*(1.-smoothstep(30.,130.,length(vView))))*mix(.5,1.,sqrt(min(1.,grey(m.colour)*3.)));
}
float levelAt(float z) { return mix(11.,1.3,clamp((z-14.)/126.,0.,1.)); }
vec3 surface() {
  settle();
  float code=vUv.y+.002;
  int kind=int(code);
  float rim=min(fract(code),.9)/.9;
  float seed=vColour.r, wide=vColour.g*8.;
  mat3 V=mat3(viewMatrix);
  vec3 g=normalize(vNormal), N=g*V, world=worldAt();
  mat2 turn=mat2(uTown.w,uTown.z,-uTown.z,uTown.w);
  vec2 here=turn*(world.xz-uTown.xy);
  float r=length(vView);
  float hour=fract(uTime/86400.)*24.;
  float day=smoothstep(4.8,7.6,hour)*(1.-smoothstep(16.8,20.,hour));
  float foot=max(length(dFdx(vChart)),length(dFdy(vChart)));

  // Tavern light is the colour of the stones that are paid there.
  float ruby=0., indoors=0.;
  vec4 room=vec4(0.);
  float near=100.;
  for(int i=0;i<${rooms};i++) {
    vec2 d=here-uRooms[i].xy;
    float s=dot(d,d);
    if(s<near) { near=s; room=uRooms[i]; }
  }
  if(near<100.) {
    vec2 d=here-room.xy;
    ruby=1.-smoothstep(3.5,10.,sqrt(near));
    vec2 q=vec2(room.w*d.x-room.z*d.y,room.z*d.x+room.w*d.y);
    indoors=smoothstep(3.8,3.3,abs(q.x))*smoothstep(.3,-1.6,q.y)*step(-7.4,q.y)*(1.-smoothstep(4.5,6.5,world.y-levelAt(room.y)));
  }
  vec3 flame=mix(vec3(1.,.68,.40),vec3(1.,.36,.17),ruby*mix(.55,1.,indoors));

  vec3 colour;
  if(kind>=4 && kind<=7) {
    float beat=.93+.07*sin(uTime*.23+seed*40.)*sin(uTime*.117+seed*17.);
    if(kind==4) colour=mix(vec3(1.7,1.12,.55),vec3(1.8,.42,.13),ruby)*beat;
    else if(kind==5) {
      float bars=smoothstep(.012+foot,.0,abs(rim-.5)*.22);
      colour=mix(vec3(.80,.47,.18),vec3(.9,.26,.08),ruby)*beat*(1.-.85*bars*step(foot,.03))*(.95+.3*fleck(vChart*vec2(1.1,8.)+seed*91.));
    }
    else if(kind==6) colour=vec3(.0025)+uHorizon*.05*pow(1.-abs(dot(g,normalize(vView))),2.);
    else {
      // Quarrels of thick glass; the company behind them sways, drinks and leans together.
      vec2 pane=vec2(vChart.y,vChart.x)/.17;
      vec2 d=abs(fract(vec2(pane.x+pane.y,pane.x-pane.y)*.5)-.5);
      float lead=smoothstep(.055+foot*3.,.02,min(d.x,d.y))*(1.-smoothstep(.03,.09,foot));
      float warm=.62+.5*fleck(floor(vec2(pane.x+pane.y,pane.x-pane.y)*.5+.5)*.71+seed*9.);
      float x=(rim-.5)*wide, t=uTime*.033, y=vTone*1.8;
      float who=1.;
      for(int i=0;i<4;i++) {
        float k=float(i)+seed*31.;
        vec2 c=vec2(-.93+.62*float(i)+.13*sin(t*(.4+.13*fract(k*.7))+k*2.),.62+.2*fract(k*3.7)+.03*sin(t*.9+k));
        vec2 e=vec2(x,y)-c;
        float head=length(e*vec2(1.12,.92))-.115;
        float cap=length((e-vec2(0.,.09))*vec2(1.,1.9))-.135*step(.5,fract(k*5.1));
        vec2 b=e+vec2(0.,.52);
        float body=length(max(abs(b)-vec2(.1,.22),0.))-.17;
        float arm=length(max(abs(e-vec2(.24,-.18-.16*max(0.,sin(t*.7+k*4.))))-vec2(.03,.05),0.))-.035;
        who=min(who,smoothstep(-.02,.05,min(min(head,cap),min(body,arm))));
      }
      colour=mix(vec3(.62,.10,.028),vec3(1.05,.40,.13),exp(-dot(vec2(x*.8,y-1.1),vec2(x*.8,y-1.1))*1.6))*warm*beat*(.03+.97*who)*(.62+.38*smoothstep(.10,.34,min(d.x,d.y)))*(1.-.95*lead);
    }
  } else {
    // The axes of the face, up the wall or along the block.
    bool level=kind==1, stone=kind<=1;
    vec3 along=normalize(vFlow), across=cross(along,g);
    vec2 uv=vec2(-vChart.y,vChart.x)+seed*vec2(17.3,41.7);
    int layer=stone ? (fract(seed*31.7)<.72 ? ${granite.layer} : ${ash.layer}) :
      kind==2 ? ${timber.layer} : kind==3 ? ${iron.layer} : kind==10 ? ${oak.layer} : ${canvas.layer};
    Matter m=cut(layer,uv/(stone ? 1.1+.9*fract(seed*5.3) : 1.));
    vec3 mean=meanOf(layer);
    // Every column was drawn from another part of the bed.
    vec3 wanted=kind<=1 ? mix(vec3(.031,.034,.040),vec3(.066,.066,.068),fract(seed*7.7)) : kind==2 ? vec3(.034,.026,.020) :
      kind==10 ? vec3(.050,.034,.022) : kind==3 ? vec3(.030,.030,.032) : kind==8 ? vec3(.035,.032,.030)+vColour.b*.05 : vec3(.24,.18,.11);
    m.colour=dyed(m.colour,mean,wanted,1.);
    m.colour=mix(vec3(grey(wanted)),m.colour,kind<=1 ? .8 : 1.);
    m.colour*=mix(.45,1.,vTone);
    float edge=level ? rim*wide*.42 : min(rim,1.-rim)*wide;
    float shown=1.-smoothstep(.02,.09,foot);

    // From the arris inwards: worn round where it stands free, a black cleft where two columns meet.
    vec3 ax=dFdx(vView), ay=dFdy(vView), r1=cross(ay,g), r2=cross(g,ax);
    vec3 rise=(dFdx(rim)*r1+dFdy(rim)*r2)*sign(dot(ax,r1));
    rise/=max(1.e-6,length(rise));
    vec3 outward=level || rim<.5 ? -rise : rise;
    float worn=stone ? .045+.065*m.height : .012;
    vec3 n=g;
    if(vCurvature>0.) {
      float k=smoothstep(worn,worn*.15,edge)*shown;
      n=normalize(g+outward*k*.95);
      m.colour*=1.+.55*k*(stone ? 1. : .4);
    } else if(stone) {
      float cleft=smoothstep(.055+foot,.012,edge+.03*(m.height-.5));
      m.colour*=1.-.9*cleft;
      m.cavity*=1.-.85*cleft;
      n=normalize(g+outward*smoothstep(.12,.03,edge)*shown*.55);
    }
    if(kind==0 && wide>.5) {
      // Cross joints of the columns, each at its own height. No two drums lie quite in line.
      float gap=1.5+1.9*fract(seed*7.3), h=vUv.x/gap+seed*5.+.035*(fleck(vChart*vec2(.4,1.7)+seed*3.)-.5);
      float drum=floor(h), low=fract(h)*gap, high=gap-low;
      float joint=smoothstep(.028+1.2*foot,.006,min(low,high)+.02*(m.height-.5))*(1.-smoothstep(.05,.2,foot));
      vec3 askew=pigment(vec2(mod(drum,97.)+seed*61.,seed*113.))-.5;
      n=normalize(n+shown*(.16*askew.x*across+.10*askew.y*along)+along*shown*.7*(smoothstep(.07,.01,high)-smoothstep(.07,.01,low)));
      m.colour*=(1.+.45*askew.z)*(1.-.85*joint);
      m.cavity*=1.-.8*joint;
    }
    float above=stone || kind==2 ? world.y-levelAt(here.y) : 99.;
    vec3 rough=vec3(m.normal.xy*(level ? .75 : 1.25),m.normal.z);
    m.normal=normalize(rough);
    weathered(m,N,world,max(0.,above),stone);
    // Smoke comes down as rain here. The paving is never dry, and hollows hold water.
    float pool=0.;
    if(level && N.y>.8) {
      pool=smoothstep(.45,.66,fleck(world.xz*.33)*.62+fleck(world.xz*1.3+7.)*.3+.20*(.5-m.height)+.12*day)*smoothstep(.02,.09,edge)*(1.-indoors);
      wetness=max(wetness,max(.45+.4*smoothstep(.3,.75,1.-m.height*.8),pool)*(1.-indoors));
      m.normal=normalize(mix(m.normal,vec3(0.,0.,1.),.93*pool));
      n=normalize(mix(n,g,.8*pool));
    } else if(stone) wetness=max(wetness,.5*smoothstep(.45,.75,fleck(vec2(vChart.y*2.3+seed*30.,vChart.x*.17))));
    vec3 b=bumped(m,n,across);

    float under=mix(.38,1.35,day)*mix(1.,.06,indoors);
    // The graver's white cut stays with the arrises, the open face stays black.
    colour=overcast(m,b,g)*under;

    vec3 L=vec3(turn*N.xz,N.y);
    vec4 c=chartAt(here+L.xy*.55);
    if(c.r>.004) {
      float up=uFlame.x+uFlame.y*c.a-world.y;
      vec2 way=c.gb*2.-1.;
      float spread=length(way), away=min(14.,.7*spread/max(.02,1.-spread));
      vec2 to=way/max(.001,spread)*away;
      vec3 lamp=V*normalize(vec3(transpose(turn)*to,clamp(up,-9.,9.)).xzy);
      float e=c.r*c.r*1.6*exp(-max(0.,abs(up)-2.5)*.22);
      vec3 eye=-normalize(vView);
      float open=mix(.35,1.,occlusion())*mix(.3,1.,m.cavity);
      float faced=mix(max(0.,dot(b,lamp))*smoothstep(-.1,.1,dot(g,lamp)),.6,.22*smoothstep(1.2,.0,away));
      colour+=m.colour*mix(1.,.55,wetness)*flame*e*(6.6*faced+.5)*open;
      // The flame lies on wet stone as a long streak.
      float gloss=mix(m.rough,.20,wetness), a2=gloss*gloss*gloss*gloss;
      float nh=max(0.,dot(normalize(mix(b,g,.55*wetness)),normalize(eye+lamp)));
      float peak=nh*nh*(a2-1.)+1.;
      colour+=flame*e*min(7.,.28*a2/(peak*peak))*(.045+.75*pow(1.-max(0.,dot(eye,normalize(eye+lamp))),5.))*step(0.,dot(g,lamp))*open*3.2;
    }
    colour=eased(colour);
  }
  float t=exp(-r/uHazeDistance);
  float smoke=smoothstep(90.,900.,r);
  // Fog comes up from the harbour and lies in the lower streets.
  float bank=(1.-smoothstep(4.,19.,world.y))*smoothstep(70.,190.,here.y)*(1.-exp(-r/170.))*.55*(1.-indoors);
  vec3 air=vec3(grey(uHorizon))*vec3(.97,1.,1.02)*mix(.12,1.,day);
  colour=mix(colour,air*.17,bank);
  return colour*t+(1.-t)*air*(.12+.16*smoke);
}`

export interface Town { origin:readonly number[]; yaw:number }
export function basalt(town:Town,lamps:IUniform,chart:readonly number[],flame:readonly number[],rooms:readonly Front[]):MaterialFactory {
  return ctx=>{
    Object.assign(ctx.uniforms,{
      uTown:{ value:[town.origin[0],town.origin[2],Math.sin(town.yaw),Math.cos(town.yaw)] },
      uChart:{ value:chart },uFlame:{ value:flame },uLamps:lamps,
      uRooms:{ value:rooms.flatMap(({x,z,yaw})=>[x,z,Math.sin(yaw),Math.cos(yaw)]) },
    })
    return { ...plain(ctx),surface:surface(rooms.length) }
  }
}
