import { Float32BufferAttribute, FrontSide } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { MaterialFactory } from '../render/material.ts'
import { realmGLSL } from '../render/realms/index.ts'
import { Shapes, tau } from '../travel/shapes.ts'

const cream=0xfff4d9, oat=0xdccbae, peat=0x564039, face=0x382e2e, black=0x181318

export function sheep(grazing:boolean,far=0) {
  const body=new Shapes(), head=new Shapes(), legs=new Shapes()
  const n=far?7:22, rows=far?6:18
  body.grid(n,rows,(u,v)=>Math.cos(tau*u)<-.38 || Math.sin(68*v+2*Math.sin(49*u))<-.58 ? oat : cream,(u,v)=>{
    const a=tau*u, f=Math.PI*v
    const wave=Math.cos(a*11+Math.sin(35*v))*Math.sin(63*v)+.63*Math.cos(a*8-45*v)
    const r=Math.sin(f)**.57*(1+.048*wave)
    return [-.285*r*Math.sin(a),.64+.31*r*Math.cos(a)+.035*Math.sin(f*2),-.055-.55*Math.cos(f)]
  })
  if(!far) body.oval(oat,[0,.62,-.58],[.076,.15,.068],8)
  head.oval(oat,[0,.747,.45],[.19,.215,.235],far?6:12)
  // Poll, hollows below the eye, then the narrow bridge of the nose.
  const skull=[[.487,.87,.03,.05],[.55,.87,.112,.136],[.64,.858,.115,.14],[.70,.81,.087,.107],
    [.765,.753,.068,.078],[.82,.726,.06,.058],[.846,.726,0,0]]
  head.grid(far?6:12,skull.length-1,(_,v)=>v>.7?face:peat,(u,v)=>{
    const [z,y,w,h]=skull[Math.round(v*(skull.length-1))]
    return [-w*Math.sin(tau*u),y+h*Math.cos(tau*u),z]
  })
  if(!far) {
    head.oval(oat,[0,.958,.573],[.119,.068,.123],10)
    for(const k of [-1,0,1]) head.oval(cream,[k*.062,.982-.014*k*k,.604],[.068,.048,.079],8)
    head.oval(black,[0,.735,.839],[.036,.02,.013],8)
  }
  for(const k of [-1,1]) {
    head.grid(far?4:8,far?2:5,u=>u>.16&&u<.42?0xa0685b:peat,(u,v)=>{
      const r=Math.sin(Math.PI*v)
      return [k*(.067+.22*v),.936-.064*v*v+k*.044*r*Math.cos(tau*u),.576-.065*v+.032*r*Math.sin(tau*u)]
    })
    if(!far) {
      head.oval(black,[k*.103,.876,.674],[.02,.019,.024],8)
      head.oval(cream,[k*.119,.883,.684],[.004,.004,.004],5)
      head.oval(black,[k*.033,.741,.829],[.014,.011,.012],6)
    }
    for(const end of [-1,1]) {
      const rings=far?[[0,.038,.04],[.24,.025,.038],[.56,.06,.08]]:
        [[0,.039,.05],[.048,.036,.045],[.067,.029,.032],[.112,.026,.031],[.243,.023,.03],
          [.295,.036,.042],[.34,.035,.04],[.441,.063,.076],[.565,.099,.116]]
      legs.grid(far?4:8,rings.length-1,(_,v)=>v<.2?black:v>.75?oat:face,(u,v)=>{
        const [y,w,d]=rings[Math.round(v*(rings.length-1))]
        const bend=(end<0?-.066:.019)*Math.sin(y*6)
        return [k*.147+w*Math.sin(tau*u),y,end*.283+bend+d*Math.cos(tau*u)+Math.max(0,.085-y)*.38]
      })
    }
  }
  return mergeGeometries([body,head,legs].map((part,i)=>{
    const g=part.mesh('sheep').geometry
    const a=g.attributes
    g.setAttribute('color',a.pigment).deleteAttribute('pigment')
    g.setAttribute('strokeUv',a.uv)
    const weights=new Float32BufferAttribute(new Float32Array(a.position.count*2),2)
    for(let k=0;k<weights.count;k++) weights.setXY(k,i,+grazing)
    return g.setAttribute('uv',weights)
  }))
}

export const flock:MaterialFactory=()=>({
  side:FrontSide,discard:'bool clipped(){return false;}',
  vertex:`
    uniform float uTime;
    #ifndef PACKED
      in vec4 root,habit;
      in vec2 strokeUv;
      in vec3 color;
      uniform vec3 eyeAt;
    #endif
    mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
      #ifdef PACKED
        float size=length(instanceMatrix[0].xyz);
        float seed=dot(instanceMatrix[3].xz,vec2(7.1,3.9));
      #else
        float size=root.w;
        float seed=habit.x*17.;
        vColour=color*habit.w;
        vChart=strokeUv;
      #endif
      float sec=uTime/30.+seed;
      float cycle=mod(sec,27.);
      float halfCycle=mod(cycle,13.5);
      float stepAt=clamp(halfCycle-10.,0.,2.);
      float walk=smoothstep(0.,.25,stepAt)*(1.-smoothstep(1.75,2.,stepAt));
      float advance=.36*(stepAt-1.);
      float yaw=3.141593*(smoothstep(12.,13.5,cycle)+smoothstep(25.5,27.,cycle));
      if(uv.x==1.) {
        if(size<.8) p=vec3(0.,.84,.62)+(p-vec3(0.,.84,.62))*1.12;
        float down=smoothstep(-.45,.14,sin(sec*.94)+uv.y*.93-.34);
        float graze=down*(1.51+.04*sin(sec*5.))-.085*walk;
        mat2 dip=turn(graze);
        p.yz=vec2(.63,.29)+dip*(p.yz-vec2(.63,.29))+down*vec2(-.027,.21);
        n.yz=dip*n.yz;
        float watch=.37*sin(sec*1.5)*(1.-down);
        p.xz=turn(watch)*(p.xz-vec2(0.,.31))+vec2(0.,.31);
        n.xz=turn(watch)*n.xz;
      } else if(uv.x==2.) {
        float beat=stepAt*6.283185+3.141593*step(0.,p.x)+1.570796*sign(p.z)*.5;
        float reach=walk*(1.-smoothstep(.02,.49,p.y));
        p.z+=.093*cos(beat)*reach;
        p.y+=.064*max(0.,-sin(beat))*reach;
      }
      if(uv.x!=2.) p.y+=.006*sin(sec*2.)+.016*walk*cos(stepAt*12.566);
      p.xz=turn(yaw)*p.xz;
      p.z+=cycle<13.5?advance:-advance;
      n.xz=turn(yaw)*n.xz;
      #ifndef PACKED
        p.xz=turn(habit.x)*p.xz; n.xz=turn(habit.x)*n.xz;
        p.y+=dot(p.xz,habit.yz);
        p=root.xyz-eyeAt+p*root.w*(1.-smoothstep(720.,900.,distance(root.xyz,eyeAt)));
      #endif
      t=normalize(cross(n,abs(n.y)<.96?vec3(0,1,0):vec3(0,0,1)));
    }`,
  surface:realmGLSL+`
    vec3 surface() {
      settle();
      vec3 n=normalize(vNormal), t=normalize(vFlow);
      vec2 st=vChart*vec2(46.,29.);
      float a=fleck(st), b=fleck(st.yx*1.84);
      float curl=1.-abs(a*2.-1.);
      float wool=smoothstep(.22,.5,vColour.r);
      vec3 tint=vColour*mix(1.,.53+.26*curl+.17*b,wool);
      Matter m=Matter(tint,curl,normalize(vec3(wool*(vec2(a,b)-.5),1.)),.9,.78+.22*curl);
      return aired(lightUp(m,bumped(m,n,t),n,t,vChart));
    }`,
})
