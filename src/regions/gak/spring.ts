import { plain, type MaterialFactory } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'

// One looks through moving water down a fluted shaft of glass, and the light stands at its foot.
export const spring:MaterialFactory=ctx=>({...plain(ctx),
  vertex:'out vec3 lid; void deform(inout vec3 p,inout vec3 n,inout vec3 t){ lid=p; }',
  surface:realmGLSL+`
    uniform float uTime;
    in vec3 lid;
    const float R=2.8, DEEP=7.;
    float swell(vec2 q,float t) {
      return .5*fleck(q*.33+vec2(t,-.7*t))+.3*fleck(q*.81+vec2(-1.3*t,t))+.2*fleck(q*1.9+vec2(1.9*t,1.1*t));
    }
    vec3 surface() {
      vec3 d=normalize(vView*mat3(viewMatrix));
      float t=mod(uTime*.013,128.), e=.05, h=swell(lid.xz,t);
      vec3 n=normalize(vec3(h-swell(lid.xz+vec2(e,0.),t),.42*e/.09,h-swell(lid.xz+vec2(0.,e),t)));
      vec3 r=refract(d,n,1./1.33);
      float a=dot(r.xz,r.xz), b=dot(lid.xz,r.xz), far=(-b+sqrt(max(0.,b*b-a*(dot(lid.xz,lid.xz)-R*R))))/max(a,1e-5);
      float fall=min(far,DEEP/max(.05,-r.y));
      vec3 p=lid+r*fall;
      float depth=lid.y-p.y, foot=smoothstep(DEEP-.05,DEEP,depth);
      float turn=atan(p.x,p.z)*24./6.2832, flute=abs(fract(turn)-.5)*2.;
      float ring=smoothstep(.86,.97,fract(depth/1.5+.1));
      float up=exp((depth-DEEP)/3.2);
      // Bands of light climb the shaft, slowly and never quite evenly.
      float climb=pow(.5+.5*sin(depth*1.35+uTime*.021+2.*fleck(vec2(turn*.21,3.))),5.);
      vec3 wall=vec3(.010,.050,.085)*(.35+.9*flute)+vec3(.03,.66,.95)*(up*(.55+.9*flute)+.16*climb*(.4+up*2.))*(1.-.55*ring);
      vec3 fire=mix(vec3(.03,.62,.95),vec3(.85,1.75,1.8),smoothstep(.35,.72,swell(p.xz*1.6,-2.3*t)));
      vec3 c=mix(wall,fire,foot);
      // The water itself scatters a little of it.
      c=mix(c,vec3(.02,.27,.38),1.-exp(-fall*.05));
      c+=vec3(.02,.20,.26)*smoothstep(.55,.80,h);
      float away=1.-max(0.,dot(-d,n)), mirror=.03+.50*pow(away,5.);
      vec3 back=reflect(d,n), L=uSun;
      c=mix(c,mix(uHorizon,uAmbient,smoothstep(.0,.8,back.y))*.8,mirror);
      c+=uDirect*pow(max(0.,dot(back,L)),260.)*1.4;
      // A wet dark line where the water meets the glass.
      c*=.45+.55*smoothstep(R,R-.16,length(lid.xz)+.05*h);
      return aired(c);
    }`})
