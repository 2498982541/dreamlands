import { DoubleSide } from 'three'
import type { MaterialFactory } from '../../render/material.ts'
import { plain } from '../../render/material.ts'

// In the great gallery the crowd is silhouetted against the light inside.
// The central guest breaks the measure, lifts its head and watches the shore.
export const windows:MaterialFactory=ctx=>({
  ...plain(ctx), side:DoubleSide,
  vertex:`
    out vec3 stone;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t){stone=p*16.;}`,
  surface:`
    uniform float uTime;
    uniform mat4 viewMatrix;
    uniform highp sampler2D uNoise;
    in vec3 stone;
    float grain(vec2 v){return texture(uNoise,v/128.).r;}
    float body(vec2 p,vec2 centre,vec2 radius){
      float d=length((p-centre)/radius);
      return 1.-smoothstep(.83,1.17,d);
    }
    vec3 guests(vec2 uv,float seed,float t,vec3 hall){
      float stride=sin(t*.49+seed*15.);
      float pause=smoothstep(.68,.89,stride);
      float dance=mix(stride,.84,pause)*3.+.12*seed;
      float x=uv.x*3.+.33*sin(dance*1.43+seed*8.);
      float j=floor(x);
      float stare=pause*(1.-step(.45,abs(j-1.)));
      float beat=sin(3.4*j+seed*91.+dance*2.7)*(1.-stare);
      vec2 p=vec2(fract(x)-.5,uv.y-.028*beat);
      float arm=body(p,vec2(.243,.36+.05*beat),vec2(.14,.046));
      float chest=body(p,vec2(0.,.227),vec2(.30,.24));
      p.x-=.046*beat;
      vec2 a=vec2(abs(p.x),p.y-.48-.045*stare);
      float head=body(a,vec2(0.),vec2(.198,.115));
      float ear=body(a,vec2(.201,.022),vec2(.075,.074));
      float lip=body(a,vec2(0.,-.055),vec2(.145,.032));
      float eye=body(a,vec2(.101,.032-.052*stare),vec2(.071,.042));
      vec3 green=vec3(.007,.044,.026)+vec3(.02,.13,.055)*(lip+ear*.35);
      vec3 c=mix(hall,green,max(max(head,ear),max(chest,arm)));
      c+=eye*mix(vec3(.065,.127,.06),vec3(.65,1.,.55),stare);
      c+=vec3(1.,.36,.05)*body(p,vec2(.362,.42+.05*beat),vec2(.122,.026));
      c+=vec3(.69,1.,.37)*body(p,vec2(.363,.49+.05*beat),vec2(.044,.064+.023*beat));
      return c;
    }
    vec3 surface(){
      float t=mod(uTime,180000.)/30.;
      vec3 n=normalize(vNormal)*mat3(viewMatrix);
      vec2 p=stone.xy+stone.z*vec2(.61,.231);
      vec2 uv=vec2(fract(vUv.x),fract(vUv.y));
      vec2 q=vec2(abs(uv.x-.5),uv.y);
      float seed=fract(sin(floor(vUv.x)*42.72+18.)*137.);
      float w=min(.18,max(fwidth(vUv.x),fwidth(vUv.y))*.61);
      float key=max(0.,dot(n,normalize(vec3(.49,-.47,-.89))));
      float lit=.086+.69*pow(key,2.);
      float patina=grain(p*.061)+.52*grain(p*.43);
      float vein=.82+.17*sin(p.y*.57+.1*p.x+3.*patina);
      vec3 base=vColour*(lit+.082*patina)*vein;
      vec3 fire=vec3(1.4,.56,.128);
      if(vUv.y>8.){
        float forest=grain(p*.15)+.61*grain(p*.54+12.);
        float glow=1.-smoothstep(.08,1.,length((stone.xy-vec2(-16.,141.))/vec2(95.,44.)));
        vec3 c=mix(vec3(.028,.134,.085),vec3(.19,.39,.11),smoothstep(.35,.99,forest));
        c+=glow*glow*(.34+.86*forest)*vec3(.93,.81,.37);
        c+=fire*smoothstep(1.11,1.32,forest);
        c+=vec3(.48,.65,.68)*pow(max(0.,dot(n,normalize(vec3(.44,-.52,.71)))),12.);
        float mullion=smoothstep(.28,.49,q.x);
        return c*(.96-.32*mullion);
      }
      float arch=max(length(vec2(q.x,1.47*max(0.,q.y-.64)))-.38,.076-q.y);
      float surround=1.-smoothstep(.04-w,.04+w,abs(arch));
      if(vUv.y>6.){
        vec3 door=base*.64+vec3(.14,.067,.016)*patina;
        float k=length(vec2(q.x-.185,(q.y-.39)*1.5));
        float stud=1.-smoothstep(.021,.051+w,min(abs(k-.13),abs(q.x-.32)));
        float rim=1.-smoothstep(.0,.04+w,min(q.x,abs(q.y-.16)));
        return door+fire*(.21*stud+.43*surround+.33*rim);
      }
      if(vUv.y>2.){
        float feast=step(4.,vUv.y);
        float flicker=.09*sin(4.1*t+13.*seed)+.07*cos(7.7*t+73.*seed);
        float light=.067+.45*seed+.59*feast+flicker;
        float burn=exp(-9.*length((uv-vec2(.5+.24*sin(t*1.7+seed*91.),.59))*vec2(1.,1.35)));
        vec3 hall=fire*(.05+light*(.19+q.y*.64+.54*patina-1.34*q.x)+burn);
        if(feast>.5) hall=guests(uv,seed,t,hall);
        float jamb=mix(-.161,-.021,feast);
        float opening=1.-smoothstep(jamb-w,jamb+w,arch);
        if(feast<.5&&seed<.38) hall=base*.25;
        base=mix(base,vec3(.72,.48,.18)*(.21+patina*.31),surround*.52);
        base=mix(base,hall,opening);
      }
      return base;
    }`,
})
