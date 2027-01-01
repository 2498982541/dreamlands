import { FrontSide } from 'three'
import { edge } from '../../render/extensions/water.ts'
import { stableId } from '../../core/random.ts'
import type { MaterialFactory } from '../../render/material.ts'

export const basalt:MaterialFactory=({object,uniforms})=>{
  // The smaller outer stacks also belong to the ship's passage.
  const index=Number(object.name.split('-')[1])
  uniforms.uId.value=stableId(index===4 || index>=9 ? 'traveller/basalt-pillars' : 'basalt-pillars/colonnade')
  return {
    side:FrontSide,
    objectId:`length(vView)<1040. ? uId : ${stableId('basalt-pillars/veiled')}u`,
    vertex:'void deform(inout vec3 p,inout vec3 n,inout vec3 t){}',
    discard:`
      uniform mat4 viewMatrix;
      uniform vec3 uWorldEye;
      ${edge}
      vec3 world;
      bool clipped(){
        world=uWorldEye+vView*mat3(viewMatrix);
        return world.y>517. || (world.y< -3. && uWorldEye.y>0. && world.x>brink(world.z)+2.);
      }`,
    surface:`
      uniform sampler2D uNoise;
      vec4 soft(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return textureLod(uNoise,(i+f+.5)/128.,0.); }
      // Prism beside prism, none as wide as the next. Gives the place inside one (-1 to 1),
      // its number, and how far the nearest joint is, in metres.
      vec4 prism(float at,float wide) {
        float q=at/wide, i=floor(q), f=q-i, l=0., r=1., k=i;
        float a=.32*(soft(vec2(i*7.3,4.)).r-.5), b=1.+.32*(soft(vec2(i*7.3+7.3,4.)).r-.5);
        if(f<a) { k=i-1.; r=a; l=.32*(soft(vec2(i*7.3-7.3,4.)).r-.5)-1.; }
        else if(f>b) { k=i+1.; l=b; r=2.+.32*(soft(vec2(i*7.3+14.6,4.)).r-.5); }
        else { l=a; r=b; }
        return vec4((f-l)/(r-l)*2.-1.,k,min(f-l,r-f)*wide,wide*(r-l));
      }
      vec3 surface(){
        mat3 V=mat3(viewMatrix);
        vec3 n=normalize(vNormal)*V, seen=normalize(vView)*V;
        float d=length(vView), salt=fract(vUv.y), high=smoothstep(.38,.95,n.y);
        float px=max(length(dFdx(world)),length(dFdy(world)));
        vec3 side=normalize(vec3(n.z,.0001,-n.x));
        // Along the face, and slowly wandering as it goes up.
        float u=dot(world,side)+2.6*(soft(vec2(world.y*.012,9.)).r-.5)+.4*(soft(vec2(world.y*.09,31.)).g-.5);
        float upright=1.-smoothstep(.25,.6,abs(n.y));
        vec4 great=prism(u,46.), small=prism(u+.6*great.y,10.5);
        float fine=(1.-smoothstep(.55,2.,px))*upright, coarse=(1.-smoothstep(5.,14.,px))*upright;
        // A prism shows three flat faces, a bundle of them swells as a whole.
        float facet=small.x<-.42 ? -1. : small.x>.42 ? 1. : 0.;
        vec3 m=normalize(n+side*(1.05*facet*fine+(1.05*great.x+.75*great.x*great.x*great.x)*coarse));
        vec4 own=soft(vec2(small.y*3.7,great.y*5.1)), bundle=soft(vec2(great.y*9.7,2.5));
        // Cross joints: each prism has broken at its own heights.
        float tall=16.+34.*own.g, s=world.y/tall+own.r*7., g=(s-floor(s))*tall;
        vec4 course=soft(vec2(small.y*5.3,floor(s)*3.1));
        float proud=(course.r-.5)*fine;
        m=normalize(m+side*.45*(course.g-.5)*fine);
        vec4 grain=soft(vec2(u,world.y)*vec2(.71,.23)), grit=soft(vec2(u,world.y)*vec2(2.9,1.7)+grain.xy*2.);
        float wear=soft(vec2(u*.017,world.y*.009)+bundle.xy*3.).b;
        // Cold light from the open gulf in the west, a last ember of the storm, and the sky.
        float gulf=max(0.,dot(m,normalize(vec3(-.80,.28,.53)))), ember=max(0.,dot(m,normalize(vec3(.35,.18,-.92))));
        float ahead=max(0.,dot(m,normalize(vec3(.72,.34,.60))));
        float low=exp(-max(0.,world.y)*.0068);
        vec3 light=vec3(.42,.58,.78)*(1.25*gulf+.34*ahead)+vec3(.62,.38,.20)*.55*ember+vec3(.16,.20,.29)*(.35+.65*m.y);
        vec3 stone=mix(vec3(.034,.040,.050),vec3(.090,.094,.100),.55*own.b+.45*wear)*(.78+.5*(grain.g-.5)+.5*(grit.r-.5));
        stone*=1.+.8*proud;
        vec3 c=stone*light*(.30+.95*low)*mix(.55,1.,vTone);
        // Joints hold the dark, arrises and broken courses catch the light.
        float gap=(1.-smoothstep(.10,.10+max(.42,1.4*px),small.z))*fine, cleft=(1.-smoothstep(.3,.3+max(2.6,2.*px),great.z))*coarse;
        c*=(1.-.86*gap)*(1.-.80*cleft)*(1.-.55*(1.-smoothstep(.0,.9,g))*fine);
        float arris=(1.-smoothstep(0.,max(.055,1.1*px/small.w),abs(abs(small.x)-.42)))*fine;
        float ledge=(1.-smoothstep(.05,.05+max(.35,1.2*px),abs(g-1.)))*fine*step(.45,course.b);
        float lit=(1.4*gulf+.5*ahead+.6*ember+.10)*low*smoothstep(.30,.72,.6*grain.b+.4*grit.a);
        c+=vec3(.40,.53,.70)*lit*(.17*arris+.24*ledge+.30*salt+.10*high);
        // Rain runs down it and the sea wets its foot.
        float rim=pow(1.-abs(dot(seen,m)),4.);
        c+=vec3(.10,.15,.22)*rim*(.25+.75*low)*(.4+.6*grain.r);
        float wet=exp(-max(0.,world.y-3.*grain.g)*.16);
        c=mix(c,c*.45+vec3(.05,.075,.10)*(rim+.35*gulf),wet);
        return c;
      }`,
  }
}
