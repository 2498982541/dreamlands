import type { Description, MaterialContext } from '../../render/material.ts'
import { materials } from '../../render/material-layout.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { stuff } from './shell.ts'

const { clayRoof,dryStone,limestone,oak,thatch,shingles,plasterWarm,plasterPale,brick,cobbles,flagstones,path,turf,furrows }=materials
const is=(name:keyof typeof stuff)=>'k=='+stuff[name]

// One program for the whole valley. The face says what it is made of, the shared
// library brings the matter, and here lies only what age has done to an old town:
// courses that sag, render that has fallen, streets worn pale in the middle.
export function valley(_:MaterialContext,base:Description):Description {
  return {...base,
    vertex:`
      flat out float vSeed;
      void deform(inout vec3 p,inout vec3 n,inout vec3 t){
        vSeed=0.;
        #ifdef USE_INSTANCING
          vSeed=fract(dot(instanceMatrix[3].xyz,vec3(.7131,.3917,.5373)));
        #endif
      }`,
    surface:`
    ${realmGLSL}
    flat in float vSeed;
    float px;
    // How much of a mark of this size survives the distance.
    float seen(float size) { return 1.-smoothstep(.22,.6,px/size); }
    float evening(float r) {
      // The lamps come out one by one after sunset. Past midnight they go the same way.
      return uSolar.x<0. ? smoothstep(.0,.012,mix(.085,-.24,r)-uSolar.y) : step(r*r*1.3,.16)*smoothstep(.02,-.05,uSolar.y);
    }
    // A grey only shades the stone, a hue dyes it.
    vec3 chosen(int layer,vec3 c) {
      float high=max(c.r,max(c.g,c.b)),low=min(c.r,min(c.g,c.b));
      return mix(meanOf(layer)*c*1.55,c,smoothstep(.12,.34,(high-low)/max(.02,high)));
    }
    Matter of(int layer,vec2 q,float scale,vec3 c,float share) {
      Matter m=matter(layer,q/scale);
      m.colour=dyed(m.colour,meanOf(layer),chosen(layer,c),share);
      return m;
    }
    Matter over(Matter a,Matter b,float t) {
      return Matter(mix(a.colour,b.colour,t),mix(a.height,b.height,t),normalize(mix(a.normal,b.normal,t)),mix(a.rough,b.rough,t),mix(a.cavity,b.cavity,t));
    }
    vec3 surface() {
      settle();
      vec3 n=normalize(vNormal),t=normalize(vFlow),c=vColour;
      vec2 q=vChart;
      px=max(length(dFdx(q)),length(dFdy(q)));
      int k=int(vUv.x+.5);
      float d=length(vView);
      if(${is('glass')}) {
        float r=fract(vSeed*7.3+vUv.y);
        vec2 g=vec2(q.x+q.y*.62,q.x-q.y*.62)/.17;
        vec2 e=abs(fract(g)-.5);
        float lead=smoothstep(.44-.5*px/.17,.47+.5*px/.17,max(e.x,e.y))*seen(.045);
        vec3 bent=pigment(floor(g)+vec2(5.,9.));
        float pane=bent.x*seen(.12);
        float on=evening(r);
        // Every pane was set a little askew and holds its own piece of the sky.
        vec3 ray=normalize(vView), own=normalize(n+.07*seen(.12)*vec3(bent.xy-.5,0.));
        vec3 back=reflect(ray,own);
        float up=dot(back,viewMatrix[1].xyz), graze=pow(1.-abs(dot(ray,own)),3.);
        vec3 room=vec3(.020,.022,.024)*(.6+.8*pane);
        vec3 sky=room+mix(uHorizon*.55,uAmbient*.62,smoothstep(-.05,.6,up))*(.16+.7*graze)*smoothstep(-.35,.15,up);
        vec3 glow=mix(vec3(1.5,.62,.13),vec3(2.1,1.12,.36),.5+.5*pane)*(.75+.5*fract(r*5.7));
        return aired(mix(sky,glow,on)*(1.-.78*lead));
      }
      if(${is('lamp')}) {
        float on=evening(fract(vSeed*3.1)*.35);
        if(on>0.) return mix(c*uAmbient,vec3(5.2,2.6,.72),on);
      }
      if(${is('leaf')}) return aired(wrought(n,t,q,vTone,c*(.72+.5*fleck(q*9.)),-1,1.,1.));
      Matter m;
      if(${is('tile')}) {
        // No course has stayed level since the roof was laid.
        q.y+=.045*sin(q.x*1.1+vUv.y*40.)+.022*sin(q.x*3.1+q.y*.7);
        m=of(${clayRoof.layer},q,.86,c*mix(vec3(.62,.70,.80),vec3(1.12,1.14,1.06),.55*fleck(q*vec2(.55,.31)+vUv.y*9.)+.45*fract(vUv.y*17.)),.58);
        // Lichen on the old courses.
        m.colour=mix(m.colour,vec3(.30,.27,.19)*(.6+.8*m.height),.42*smoothstep(.50,.88,fleck(q*1.7+vUv.y*23.)*.6+fleck(q*vec2(.21,.13)+vUv.y*31.)*.5));
      } else if(${is('ashlar')}) m=of(${limestone.layer},q+vUv.y*vec2(3.7,0.),1.,c,.55);
      else if(${is('rubble')}) m=of(${dryStone.layer},q+vUv.y*vec2(3.7,0.),.9,c*.92,.94);
      else if(${is('shingle')}) m=of(${shingles.layer},q,1.,c,.5);
      else if(${is('timber')}) {
        // The first edge runs with the grain.
        mossy=0.;
        t=cross(n,t);
        q=vec2(q.y,-q.x)+vUv.y*vec2(1.3,5.1);
        m=of(${oak.layer},q,1.25,c,.72);
      } else if(${is('thatch')}) m=of(${thatch.layer},q,1.5,c*(.80+.32*fleck(q*vec2(.35,.6))),.55);
      else if(${is('field')}) m=of(${furrows.layer},q.yx,1.1,c,.45);
      else if(${is('paving')}) {
        float D=vUv.y+.30*(fleck(q*1.9)-.5);
        float worn=fleck(q*.33);
        vec2 g=q.yx;
        m=of(${cobbles.layer},g,1.45,vec3(1.),0.);
        // Pale where the carts and feet go, dark along the gutters.
        float trodden=smoothstep(-.4,-2.2,vUv.y)*(.55+.45*worn);
        m.colour*=mix(vec3(.60,.57,.60),vec3(1.10,1.02,.93),trodden);
        m.rough=mix(m.rough,m.rough*.82,trodden);
        // A strip of flat stones before the doors, and earth where nobody walks.
        float kerb=smoothstep(-1.02,-.94,D)*(1.-smoothstep(-.06,.02,D));
        if(kerb>.02) { Matter f=of(${flagstones.layer},g,1.15,vec3(1.),0.); f.colour*=vec3(.92,.88,.82); m=over(m,f,kerb); }
        float soft=smoothstep(-.12,.10,vUv.y+.5*(m.height-.5)*.5+.25*(fleck(q*2.7)-.5));
        if(soft>.02) {
          float lush=smoothstep(.36,.60,fleck(q*.6)*.6+fleck(q*2.3)*.4+.12*smoothstep(0.,1.5,vUv.y));
          Matter s=matter(${path.layer},q/2.);
          s.colour*=vec3(.62,.56,.48);
          if(lush>.02) { Matter l=matter(${turf.layer},q/1.55); l.colour=dyed(l.colour,meanOf(${turf.layer}),vec3(.185,.172,.052),.75); s=over(s,l,lush); }
          m=over(m,s,soft);
          mossy=1.-soft;
        }
        lampLight+=vec3(1.7,.76,.20)*vCurvature*evening(.12)*1.3;
      } else {
        // Lime wash over render. Where it has come off, the wall looks out.
        bool pale=min(c.r,c.b)>.42;
        m=of(pale ? ${plasterPale.layer} : ${plasterWarm.layer},q+vUv.y*7.,1.3,c,.86);
        float gone=.52*fleck(q*.37+vUv.y*61.)+.30*fleck(q*1.25+vUv.y*13.)+.24*m.height;
        float bare=smoothstep(.735,.765,gone)*step(.001,vUv.y);
        if(bare>0.) {
          Matter under;
          if(vUv.y>.5) under=of(${brick.layer},q,1.,vec3(.42,.25,.19),.35);
          else under=of(${dryStone.layer},q,.8,vec3(.36,.32,.27),.9);
          under.cavity*=1.-.55*(1.-smoothstep(.765,.80,gone));
          m=over(m,under,bare);
        }
      }
      m.colour*=mix(.62,1.,vTone);
      aged(m,bumped(m,n,t),n,worldAt(),99.);
      return aired(lightUp(m,bumped(m,n,t),n,t,q));
    }`}
}
