import type { Attach } from '../../core/site.ts'
import { kindle } from '../../render/extensions/fires.ts'
import { plain, type MaterialFactory } from '../../render/material.ts'
import { rockGLSL } from '../../render/look.ts'
import { materials } from '../../render/material-layout.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { reach } from '../hatheg-kla/display.ts'
import { glimmer } from './plan.ts'

// Black split rock at every size. The stars over Kadath stand in the north and graze
// whatever is turned to them, the arrises and the snow on the ledges most of all.
const rock:MaterialFactory=ctx=>({...plain(ctx),
  surface:`${realmGLSL}
    ${rockGLSL}
    vec3 surface() {
      settle();
      mat3 V=mat3(viewMatrix);
      vec3 g=normalize(vNormal), near=vView*V, p=uHere+near, lean;
      vec3 N=g*V;
      px=dFdx(near); py=dFdy(near);
      float fold=fleck(vec2(p.x+.7*p.z,p.y*.6)*.021), broad=fleck(vec2(p.x-p.z,p.y*1.4)*.057+7.);
      vec3 q=vec3(p.x+.22*p.y,p.y+.24*p.x-.13*p.z+5.*fold,p.z);
      Matter m=cragAt(${materials.strata.layer},${materials.granite.layer},q,N,.9*smoothstep(.38,.62,broad),lean);
      m.colour=mix(vec3(grey(m.colour)),m.colour,.3)*vec3(.60,.63,.70)*(.45+.8*fold);
      vec3 n=normalize(g+V*lean*1.5), W=n*V;
      // Hard snow holds on what lies flat, and in the cracks of what does not.
      float ledge=smoothstep(.50,.74,W.y+.34*(broad-.5)+.22*(.6-m.cavity));
      m.colour=mix(m.colour,vec3(.66,.72,.82),ledge);
      m.cavity=mix(m.cavity,1.,ledge);
      if(W.y<0.) ledge=0.;
      // The light lies along the lane and in the north sky. Between the two the rock is black.
      const vec3 north=vec3(-.521,.501,-.691), moon=vec3(.60,.52,.61);
      float high=smoothstep(-4.,85.,p.y-829.);
      vec3 even; float near_;
      vec3 full=firelight(n,g,even,near_)*.62+vec3(.55,.63,.86)*(
        pow(max(0.,dot(W,north)),1.7)*smoothstep(-.02,.30,dot(N,north))*mix(.26,1.05,high)
        +pow(max(0.,dot(W,moon)),1.7)*smoothstep(-.02,.30,dot(N,moon))*mix(.10,.52,high)+.07*max(0.,W.y)+.024);
      full+=vec3(.55,.63,.86)*smoothstep(.10,.60,vCurvature)*(.25+.75*broad)*.13*mix(.4,1.,high);
      vec2 uv=vec2(p.x-.62*p.z,q.y), dx=vec2(px.x-.62*px.z,px.y), dy=vec2(py.x-.62*py.z,py.y);
      float v=grey(full)*mix(.18,1.,m.cavity)*mix(.25,1.,occlusion()), t=v*v/(v+.13);
      vec3 seed=pigment(mod(floor(uv/vec2(6.1,4.3)+1.3*broad),997.));
      float turn=seed.x<.5 ? .16+.5*(seed.y-.5) : seed.x<.8 ? 1.05 : -.80;
      vec2 way=vec2(-sin(turn),cos(turn));
      float swell=fleck(uv*vec2(.5,1.7)+7.,dx*vec2(.5,1.7),dy*vec2(.5,1.7)), hand=fleck(uv*.13,dx*.13,dy*.13);
      float struck_=family(dot(uv,way)+.14*swell+.07*m.height,vec2(dot(dx,way),dot(dy,way)),clamp(.08+1.1*t,0.,.82),6.);
      float cuts=struck_*smoothstep(.36,.60,hand+.5*t)*smoothstep(.03,.18,t)*(1.-ledge);
      vec3 hue=full/max(1.e-4,grey(full));
      vec3 c=hue*(grey(m.colour)*t*(1.15+1.5*cuts)+.10*cuts*t)+vec3(.0012,.0013,.0018);
      return aired(eased(c));
    }`,
})

export const attach:Attach=async rt=>{
  const gone={value:0}
  const [drift,...rocks]=await Promise.all([rt.use('drift',ctx=>{
    ctx.uniforms.gone=gone
    return {...plain(ctx),side:2,alpha:'cover',
      surface:`uniform float gone;
        uniform mat4 viewMatrix;
        uniform vec3 uHere;
        uniform highp sampler2D uNoise;
        float cover;
        float soft(vec2 p) { vec2 i=floor(p),f=p-i; return textureLod(uNoise,(i+f*f*(3.-2.*f)+.5)/128.,0.).r; }
        vec3 surface() {
          vec3 p=vView*mat3(viewMatrix)+uHere;
          float layer=floor(vUv.y+.5), d=length(vView);
          // A wind that is not of earth: everything loose goes north, and nothing comes back.
          float run=gone*(5.+2.*layer);
          vec2 q=vec2(p.x+.9*sin(p.z*.09+layer),p.z+run);
          float snake=soft(q*vec2(1.15,.13)+layer*17.), fine=soft(q*vec2(4.7,.42)+snake*2.), grain=soft(q*vec2(13.,1.9));
          float mass=snake*.55+fine*.31+grain*.14;
          cover=smoothstep(.50,.74,mass)*mix(.46,.18,layer*.5)*smoothstep(0.,.24,vUv.x)*smoothstep(1.,.76,vUv.x)
            *smoothstep(2.,9.,d)*(1.-smoothstep(70.,120.,d));
          return mix(vec3(.10,.12,.17),vec3(.30,.34,.43),smoothstep(.55,.8,mass));
        }`}
  }),...['flank','crags'].map(name=>rt.use(name,rock))])
  for(const part of rocks) part.scale.setScalar(4)
  rt.root.add(drift,...rocks)
  const light=kindle(rt.gpu,rt.site,glimmer)
  reach(rt,{'fall-pebble':30,'fall-stone':70})
  const off=rt.events.on('tick',({seconds})=>{ gone.value+=seconds })
  return ()=>{ off(); light.put(); drift.removeFromParent(); for(const part of rocks) part.removeFromParent() }
}
