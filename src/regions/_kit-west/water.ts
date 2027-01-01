import { realmGLSL } from '../../render/realms/index.ts'
import { DoubleSide } from 'three'
import { plain, type MaterialFactory } from '../../render/material.ts'

// Water in the air, rising with a positive speed and falling with a negative one. Streaks
// travel along it and it thins where its body turns away, so that it has no hard edge.
// reach is the half width in x beyond which a broad sheet frays out.
export const water=(speed:number,density:number,reach=1e4):MaterialFactory=>ctx=>({...plain(ctx),side:DoubleSide,
  vertex:`
    uniform float uTime;
    out vec3 body;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t){
      // The clock runs to the hundred thousands: wrap it before it swallows the height.
      p.x+=.16*sin(p.y*.62-mod(uTime*${(speed*.62).toFixed(3)},6.2831853)+1.7*p.z);
      p.z+=.16*cos(p.y*.812-mod(uTime*${(speed*.812).toFixed(3)},6.2831853)+1.3*p.x);
      body=p;
    }`,
  surface:`
    uniform highp sampler2D uNoise;
    uniform float uTime;
    uniform vec3 uDay;
    in vec3 body;
    float cover;
    // Eased between the texels, or the sharpened streaks show the noise's squares.
    float soft(vec2 p){ vec2 i=floor(p),f=p-i; return textureLod(uNoise,(i+f*f*(3.-2.*f)+.5)/128.,0.).r; }
    vec3 surface(){
      // The noise repeats over this run at every scale used below.
      vec2 q=vec2(body.x+.83*body.z,body.y-mod(uTime*${speed.toFixed(3)},12800.));
      float broad=soft(q*vec2(2.1,.16)), fine=soft(q*vec2(7.3,.55)+broad*2.), bead=soft(q*vec2(11.,3.1));
      float mass=broad*.5+fine*.34+bead*.16;
      float facing=abs(dot(normalize(vNormal),normalize(vView)));
      float white=smoothstep(.50,.72,mass);
      cover=${density.toFixed(3)}*smoothstep(0.,.62,facing)*smoothstep(.27,.66,mass)
        *(1.-smoothstep(.62,1.,(abs(body.x)+9.*(broad-.5))/${reach.toFixed(1)}));
      return mix(vColour*.86,vec3(.93,.98,1.),white)*(.2+.8*uDay.x);
    }`,
  alpha:'clamp(cover,0.,1.)',
})

// Water that runs in a bed. The colour of a vertex says how deep it is there, 0 to 1, and in
// green and blue which way it goes, longer where it falls faster.
export const stream:MaterialFactory=ctx=>({...plain(ctx),
  vertex:'out vec2 brook; void deform(inout vec3 p,inout vec3 n,inout vec3 t){brook=p.xz;}',
  surface:realmGLSL+`
    uniform float uTime;
    uniform vec3 uDay;
    in vec2 brook;
    float cover;
    // Two runs of the same water, each fading out before it has gone too far.
    vec3 run(vec2 way,float k) {
      vec3 sum=vec3(0.);
      for(int i=0;i<2;i++) {
        float t=fract(uTime*.021+.5*float(i));
        vec2 p=(brook-way*(t-.5)*k)*1.;
        vec2 q=vec2(dot(p,way),dot(p,vec2(-way.y,way.x)))/max(length(way),.2);
        float a=fleck(q*vec2(.33,1.15)+17.*float(i)), b=fleck(mat2(.8,.6,-.6,.8)*q*vec2(1.1,2.7)+3.*a), c=fleck(q*vec2(2.3,6.)+5.*b);
        sum+=(1.-abs(2.*t-1.))*vec3(.5*a+.32*b+.18*c,b-.5,c-.5);
      }
      return sum;
    }
    vec3 surface() {
      vec2 way=(vColour.gb*255.-127.5)/127.5;
      float fast=smoothstep(.3,.95,length(way)), deep=vColour.r;
      vec3 w=run(way*4.,1.6);
      vec3 up=normalize(vNormal);
      vec3 n=normalize(up+mat3(viewMatrix)*vec3(w.y,0.,w.z)*(.35+.5*fast));
      vec3 eye=normalize(vView);
      float rim=pow(1.-abs(dot(n,eye)),4.);
      vec3 light=uAmbient*.62+uDirect*.55*sunlit(vView,n);
      vec3 body=mix(vec3(.075,.21,.17),vec3(.016,.15,.17),deep)*(.8+.5*w.x)*light*1.25;
      vec3 c=mix(body,uHorizon*.8,.05+.55*rim);
      c+=uDirect*sunlit(vView,n)*pow(max(0.,dot(reflect(eye,n),mat3(viewMatrix)*uSun)),160.)*.8;
      float lace=w.x+.22*(1.-smoothstep(.0,.35,deep));
      float foam=max(smoothstep(.62,.80,lace)*(.30+.35*(1.-smoothstep(.1,.5,deep))),fast*smoothstep(.34,.62,w.x));
      c=mix(c,vec3(.86,.93,.93)*light,foam);
      cover=clamp(max(smoothstep(0.,.42,deep)*(.62+.34*deep),foam*smoothstep(0.,.10,deep)),0.,1.);
      return aired(c);
    }`,
  alpha:'cover',
})
