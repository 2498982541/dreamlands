import type { SiteRuntime } from '../../core/site.ts'
import { materials } from '../../render/material-layout.ts'
import { plain, type MaterialFactory } from '../../render/material.ts'
import { rockGLSL } from '../../render/look.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { shade } from '../_kit-west/live.ts'
import { half, type Streets } from './towns.ts'

const slabs=({z,fork}:Streets,snow:number):MaterialFactory=>ctx=>({...plain(ctx),
  vertex:'out vec3 way; void deform(inout vec3 p,inout vec3 n,inout vec3 t){way=p;vChart=p.xz;}',
  surface:realmGLSL+rockGLSL+`
    in vec3 way;
    vec3 surface(){
      settle();
      vec3 g=normalize(vNormal),lean=vec3(0.),other;
      px=dFdx(way); py=dFdy(way);
      float v=way.z-${z}., a=abs(v), broad=fleck(way.xz*.17), fine=fleck(way.xz*1.3+broad), grit=fleck(way.xz*6.7);
      float aside=${fork ? '1.-smoothstep(3.9,5.4,abs(way.x+.143*way.z))' : '0.'};
      aside*=step(${(half+.1).toFixed(1)},v);
      // Slabs lie across the way, so that no wheel follows a joint.
      vec2 q=vec2(v,way.x), size=vec2(2.05,1.14);
      bool road=a<${half.toFixed(1)}, kerb=!road && a<6.22;
      if(kerb) { q=q.yx; size=vec2(1.62,.84); }
      else if(aside>.5) { q=q.yx; size=vec2(1.9,1.1); }
      else if(!road) { q=q.yx; size=a<11.6 ? vec2(1.5,1.32) : vec2(.78,.56); }
      bool turned=!road;
      vec2 dx=turned ? px.xz : px.zx, dy=turned ? py.xz : py.zx;
      vec3 of;
      float joint=kerb ? 0. : coursed(q,dx,dy,size,of);
      if(kerb) {
        float k=q.x/size.x, id=floor(k), pixel=abs(dx.x)+abs(dy.x);
        of=pigment(vec2(mod(id,1024.),step(0.,v)*9.+3.));
        joint=(1.-smoothstep(0.,.014+pixel,(.5-abs(fract(k)-.5))*size.x))*(1.-smoothstep(.1,.5,pixel));
      }
      vec2 own=(q+block)/2.3;
      Matter m=matterAt(${materials.onyx.layer},own,dx/2.3,dy/2.3);
      float worn=road ? (1.-smoothstep(1.2,4.8,a+1.2*(broad-.5))) : .5*aside+.35*(1.-smoothstep(6.4,10.5,a));
      float rut=road ? exp(-(a-1.05)*(a-1.05)*9.) : 0., gutter=road ? smoothstep(4.95,5.35,a) : 0.;
      lean=vec3(m.normal.x,0.,-m.normal.y)*mix(1.,.34,worn);
      // No slab has kept its level. Each gives back another piece of the grey sky.
      lean.xz+=(of.xy-.5)*mix(.10,.055,worn);
      m.colour*=mix(.62,1.75,of.z*of.z)*mix(.95,1.32,worn);
      m.rough=mix(m.rough,.30,.75*worn);
      m.colour*=1.-.86*joint;
      m.cavity*=1.-.7*joint;
      if(kerb) { m.colour*=1.55; m.rough=.42; }

      // Outside the last house slab after slab is missing, and the road is only trodden earth.
      float share=vColour.r, gone=1.-smoothstep(-.025,.025,share+.22*(of.y-.5)+.12*(fine-.5)-.45);
      if(gone>.02) {
        Matter earth=laid(${materials.scree.layer},1,vec3(way.x,0.,way.z),vec3(0.,1.,0.),2.1,other);
        earth.colour*=vec3(.50,.50,.52)*mix(.75,1.1,broad);
        m=two(m,earth,gone,lean,other);
      }
      // What the wind carries in comes to rest in joints, gutters and corners.
      float corner=max(max(smoothstep(4.3,5.6,a)*step(a,${half.toFixed(1)}),smoothstep(8.6,10.6,a)*(1.-smoothstep(10.6,13.5,a))*(1.-aside)),1.-smoothstep(.45,.62,share));
      float lying=smoothstep(.50,.66,.42*corner+.34*joint+.55*broad+.20*(fine-.5)-.30*worn);
      vec3 drift=mix(vec3(.105,.098,.090),vec3(.60,.65,.73),${snow.toFixed(1)})*(.75+.45*grit);
      m.colour=mix(m.colour,drift,lying*mix(.62,.92,${snow.toFixed(1)}));
      lean=mix(lean,vec3(.25*(grit-.5),0.,.25*(fine-.5)),.8*lying);
      m.rough=mix(m.rough,.9,lying);

      float pool=smoothstep(.60,.68,.42*rut+.62*gutter+.30*of.x*worn+.62*fleck(way.xz*.31+7.)+.10*(fine-.5)-.55*lying-.35*gone);
      wetness=max(.30*smoothstep(.45,.8,broad),pool)*(1.-lying);
      m.colour*=1.-.45*pool;
      m.rough=mix(m.rough,.07,pool);
      m.cavity=mix(m.cavity,1.,pool);
      lean*=1.-.96*pool;
      vec3 n=normalize(g+mat3(viewMatrix)*lean);
      return aired(lightUp(m,n,g,normalize(vFlow),q));
    }`})

export const streets=(rt:SiteRuntime,town:Streets,snow:number)=>shade(rt,'street-slabs',slabs(town,snow))
