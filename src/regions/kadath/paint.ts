import { Color, DoubleSide, FrontSide, Vector2, Vector3, Vector4 } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { plain, type MaterialFactory } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { paneGLSL } from '../../terrain/kadath.ts'
import { rockGLSL } from '../../render/look.ts'
import { materials } from '../../render/material-layout.ts'
import { hearthTime } from '../../render/extensions/fires.ts'
import { person, robes } from './herald.ts'
import { ringInk } from './halls.ts'
import { eye, hall, inner, nave, porch, round, stair } from './plan.ts'

const f=(x:number)=>x.toFixed(4)
const sunk=[Math.sin(eye.angle),Math.cos(eye.angle)]
const glass=[sunk[0]*(inner+5),eye.y,sunk[1]*(inner+5)]

// Window, arches and dawn. Torches and the glow upon his head are fires, see runtime.ts.
const lights=`
uniform vec3 uWorldEye,base;
uniform float mirror,blast;
uniform vec4 dawn;
const vec3 pallid=vec3(1.,.98,.80), gloaming=vec3(.50,.60,1.);
vec3 lamps(vec3 p,vec3 n) {
  vec3 light=gloaming*(.002+.007*(.5+.5*n.y));
  // The room of the window.
  vec3 w=vec3(${f(glass[0])},${f(glass[1]+eye.height/2)},${f(glass[2])})-p;
  float d=length(w);
  bool lane=p.z>${f(nave.from-3)};
  if(!lane) {
    float reach=1./(1.+pow(d/84.,2.));
    light+=pallid*(1.-.55*blast)*reach*(.006+4.6*pow(max(0.,dot(n,w/d)),2.2));
    // The figure of the window lies on the floor, long and leaning.
    vec3 away=normalize(vec3(${f(glass[0]+5)},${f(glass[1]+eye.height/2-round)},${f(glass[2]+2)}));
    vec3 face=vec3(${f(sunk[0])},0.,${f(sunk[1])});
    float falls=dot(n,away);
    if(falls>0.) {
    float s=dot(vec3(${f(glass[0])},${f(glass[1])},${f(glass[2])})-p,face)/dot(away,face);
    vec3 q=p+away*s-vec3(${f(glass[0])},${f(glass[1])},${f(glass[2])});
    vec2 at=vec2(dot(q,vec3(${f(-sunk[1])},0.,${f(sunk[0])}))/${f(eye.width)},q.y/${f(eye.height)});
    float inside=smoothstep(-.012,.05,within(at));
    if(inside>0.) light+=pane(at)*inside*falls*1.05*(1.-.6*blast);
    }
    // Beyond the north arch there are only stars.
    vec3 o=vec3(0.,${f(hall+26)},${f(-inner-2)})-p;
    float e=length(o);
    light+=gloaming*.95/(1.+pow(e/30.,2.))*max(0.,.12+dot(n,o/e));
  } else {
    // What comes through the door, and at the other end through the portal.
    vec3 o=vec3(0.,${f(hall+20)},${f(nave.from-6)})-p;
    float e=length(o), spread=max(0.,-o.z/e);
    light+=pallid*(1.-.5*blast)*(.012+2.6*spread*spread/(1.+pow(e/30.,2.)))*max(0.,.22+dot(n,o/e));
    vec3 g=vec3(4.,24.,${f(porch+4)})-p;
    float k=length(g);
    light+=gloaming*.32/(1.+pow(k/30.,2.))*max(0.,.3+dot(n,g/k));
    vec3 h=vec3(4.,${f(hall+30)},${f(stair.head-4)})-p;
    light+=pallid*.34*smoothstep(${f(stair.head-8)},${f(stair.head+6)},p.z)/(1.+pow(length(h)/26.,2.))*max(0.,.35+dot(n,normalize(h)));
  }
  // The dawn overhead, in colours that belong to no earthly spectrum.
  light+=dawn.rgb*dawn.w*(.35+.65*max(0.,n.y))*(.5+.5*smoothstep(20.,260.,p.y));
  return light;
}
vec3 here() { return uWorldEye-base+vView*mat3(viewMatrix); }
`

// In the mirror the world stands on its head, its fires do not.
const from='vec3 p=vView*V, N=n*V, G=g*V;', call='vec3 firelight('
if(![from,call].every(t=>realmGLSL.includes(t))) throw new Error('The shared firelight has changed')
const mirrored=(glsl:string)=>glsl.replace(from,
  'vec3 p=vView*V, N=n*V, G=g*V; if(mirror>0.) { p.y=2.*(mirror+base.y-uWorldEye.y)-p.y; N.y=-N.y; G.y=-G.y; }')
  .replace(call,'uniform float mirror; uniform vec3 base,uWorldEye;\n'+call)
const shared=mirrored(realmGLSL)
const dark=lights.replace('uniform vec3 uWorldEye,base;\nuniform float mirror,blast;','uniform float blast;')
const clip=`uniform mat4 viewMatrix;
  uniform vec3 uWorldEye,base;`
// The names that the clipping has already declared.
const less=(glsl:string)=>glsl.replace('uniform mat4 viewMatrix;','').replace('uniform vec3 base,uWorldEye;','')

// A thread is never drawn thinner than a pixel. It pales instead.
const thread=`
uniform vec3 uWorldEye,base;
uniform float mirror;
out float thin;
void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
  vec3 eye=uWorldEye-base;
  if(mirror>0.) eye.y=2.*mirror-eye.y;
  vec3 way=p-eye;
  float wide=.006+.016*vTone*vTone, seen=length(way)*.00062;
  p+=vChart.x*normalize(cross(t,way)+vec3(1.e-4))*max(wide,seen);
  thin=min(1.,wide/seen);
  n=-normalize(way);
}`
export const strength=5.2
// The walls of the halls are the block itself, black. Light only shows where the dressing
// of the stone stands in its way: there it leaves a few short cuts, each stone under a hand
// of its own. On what lies in the dark nothing is drawn at all.
const hewn=`
vec3 hewn(vec3 n,vec3 p,vec3 up,vec3 light) {
  settle();
  vec2 uv=vChart, dx=dFdx(uv), dy=dFdy(uv);
  int layer=int(uMatter[vMatter]);
  Matter m=matterAt(layer,uv/2.1,dx/2.1,dy/2.1), w=matterAt(${materials.onyx.layer},uv.yx/8.7+3.,dx.yx/8.7,dy.yx/8.7);
  bool lying=abs(up.y)>.8;
  float rough=lying ? .35 : vInk==0 && vCurvature==0. ? 1. : .55;
  m.normal=normalize(vec3((m.normal.xy*1.15+w.normal.yx*.85)*rough,m.normal.z));
  vec3 N=bumped(m,n,normalize(vFlow)), W=N*mat3(viewMatrix);
  if(mirror>0.) W.y=-W.y;
  vec3 even; float near;
  vec3 fire=firelight(N,n,even,near);
  vec3 full=lamps(p,W)*${strength}+fire, bare=light*${strength}+even;
  float hollow=mix(.22,1.,m.cavity)*mix(.45,1.,w.cavity)*mix(.25,1.,occlusion())*(.25+.75*vTone);
  vec3 stone=mix(vec3(grey(m.colour)),m.colour,.35)*vec3(.92,.96,1.05)*(.40+.5*w.height);
  // Dust has lain here since before men were dreamed.
  if(lying) stone=mix(stone,vec3(.085,.080,.076),.62*smoothstep(.35,.75,fleck(p.xz*.23)*.6+.4*fleck(p.xz*1.7)));
  float v=grey(full)*hollow, t=v*v/(v+.62);
  vec3 hue=mix(vec3(1.),full/max(1.e-4,grey(full)),.8);
  // One bearing for each stone of the wall, never the same twice.
  vec2 cell=floor(uv/vec2(3.7,2.3)+.5*(w.normal.xy));
  vec3 seed=pigment(mod(cell,997.));
  float turn=seed.x<.55 ? .10+.35*(seed.y-.5) : seed.x<.8 ? .95 : -.85;
  vec2 way=vec2(-sin(turn),cos(turn));
  float swell=fleck(uv*vec2(.9,2.7)+7.,dx*vec2(.9,2.7),dy*vec2(.9,2.7)), hand=fleck(uv*.23+seed.xy*.2,dx*.23,dy*.23);
  float h=dot(uv,way)+.10*swell+.05*(m.height-.5);
  float struck_=family(h,vec2(dot(dx,way),dot(dy,way)),clamp(.06+1.05*t,0.,.80),6.5);
  float cuts=struck_*smoothstep(.40,.62,hand+.55*t)*smoothstep(.035,.20,t);
  // An arris or a chip that stands up into the light is left white.
  float over=max(0.,grey(full)-1.18*grey(bare))*hollow;
  float edge=smoothstep(.12,.7,vCurvature)*(.4+.6*swell)*v;
  vec3 c=stone*hue*(t*.66+.010)+hue*(grey(stone)*1.9*cuts*t+.045*smoothstep(.10,.75,over)+.050*edge/(1.+edge));
  return aired(eased(c)+vec3(.0005,.0005,.0008));
}`
export function painter(rt:SiteRuntime) {
  const dawn=new Vector4(), blast={value:0}, gait=new Vector3(), pose=new Vector4(), gaze=new Vector4()
  const shade=new Vector4(), odd=new Vector2()
  const black={value:new Color(0)}, night={value:new Color(.012,.014,.022)}
  function factory(plane=0):MaterialFactory {
    return ctx=>{
      const base=plain(ctx), name=ctx.object.name, floor=name==='floor-polish', web=name.startsWith('web')
      const he=name.startsWith('herald'), giant=name.startsWith('bearer')
      Object.assign(ctx.uniforms,{base:{value:new Vector3(...rt.site.origin)},mirror:{value:plane},blast,
        dawn:{value:dawn},gait:{value:gait},pose:{value:pose},gaze:{value:gaze},shade:{value:shade},odd:{value:odd},
        // No moon shines through these walls. All light comes from lamps() and the fires.
        uForge:{value:1},uDirect:black,uAmbient:night,hearth:hearthTime})
      return {...base,
        vertex:he ? person : web ? thread : base.vertex,
        side:web || plane || he || giant ? DoubleSide : FrontSide,
        // Nothing of the reflection belongs above the mirror.
        discard:plane ? `${clip}
          bool clipped(){ return (uWorldEye-base+vView*mat3(viewMatrix)).y>${f(plane-(he || giant ? .03 : .004))}; }` : base.discard,
        ...floor || web ? {alpha:'cover'} : {},
        surface:`${plane ? less(shared) : shared}
          ${floor ? rockGLSL : ''}
          ${paneGLSL}
          ${dark}
          float cover;
          ${web ? 'in float thin;' : ''}
          ${he ? robes : ''}
          ${floor ? figure : ''}
          ${/^(hall|throne|floor-dais)/.test(name) ? hewn : ''}
          vec3 surface() {
            vec3 n=normalize(vNormal)*(gl_FrontFacing ? 1. : -1.), p=here();
            if(mirror>0.) p.y=2.*mirror-p.y;
            vec3 up=n*mat3(viewMatrix);
            if(mirror>0.) up.y=-up.y;
            ${name==='pane-within' ? `return 1.25*pane(vec2(vChart.x/${f(eye.width)},(p.y-${f(eye.y)})/${f(eye.height)}));` : ''}
            vec3 light=lamps(p,up);
            ${he ? 'return dressed(n,p,up,light);' : ''}
            ${floor ? `
              // Black polish, walked by nobody. Dust lies on it in drifts, thick towards the walls.
              settle();
              px=dFdx(p); py=dFdy(p);
              bool ring=vInk==${ringInk};
              vec3 lean;
              Matter m=laid(ring ? ${materials.inlaidOnyx.layer} : ${materials.polishedOnyx.layer},1,p,vec3(0.,1.,0.),ring ? 1. : 1.8,lean);
              float graze=pow(1.-max(0.,dot(n,-normalize(vView))),3.);
              float far=length(p.xz), broad=fleck(p.xz*.19)*.62+.38*fleck(p.xz*.83+3.);
              float dust=smoothstep(.52,.90,broad+.18*smoothstep(24.,56.,far))*(.72+.28*fleck(p.xz*9.));
              // Where he has walked the drift is broken.
              m.colour=mix(m.colour*1.25,vec3(.105,.100,.094)*(.7+.6*fleck(p.xz*23.)),(ring ? .5 : .75)*dust);
              vec3 even; float near;
              vec3 fire=firelight(n,n,even,near);
              float shadow=thrown(p);
              light=light*${f(strength)}*.85+fire*.30;
              vec3 c=m.colour*light*mix(.40,1.,occlusion())*(1.-.93*shadow);
              cover=1.-mix(.62,.95,graze)*(1.-.45*dust)*(ring ? .75 : 1.)*(1.-.90*shadow);
              return c/max(.2,cover)*(ring ? .17 : .26)+vec3(.0006,.0006,.0009);` : ''}
            ${web ? `
              // Threads, some of them heavy with dust.
              vec3 even; float near;
              vec3 fire=firelight(n,n,even,near)+firelight(-n,-n,even,near);
              float dusty=fleck(vec2(vChart.y*.9,vTone*37.));
              cover=thin*(.35+.65*dusty)*mix(.55,1.,vTone);
              return ((light+lamps(p,-up))*4.2+fire*.8)*vec3(.50,.49,.47)*(.5+.8*dusty)+vec3(.004,.004,.005);` : ''}
            lampLight+=light*${f(strength)};
            ${giant ? `
              if(vInk==3) return vec3(.0004,.0004,.0006);
              // Heavy cloth holds what little the fold lets in.
              float open=.22+.78*vTone*vTone;
              vec3 even; float near;
              if(vInk==1) {
                vec3 eye=-normalize(vView), fire=firelight(n,n,even,near)+lampLight*.6;
                vec3 r=reflect(-eye,n);
                vec3 gleam=firelight(r,n,even,near);
                float worn=fleck(vChart*vec2(7.,3.));
                return eased((fire*vec3(.21,.115,.045)*(.55+.45*worn)+gleam*vec3(.62,.36,.14)*(.35+.4*worn)+vec3(.0015))*open);
              }
              // Undyed wool, black in the folds. The knife only touches it where the fire does.
              vec3 t=normalize(vFlow);
              Matter m=matter(${materials.wool.layer},vChart*(vInk==0 ? 1. : .3));
              float worn=fleck(vChart*vec2(.7,.35))*.6+.4*fleck(vChart*vec2(3.1,1.3));
              vec3 N=normalize(mix(n,bumped(m,n,t),.8)), tint=mix(vec3(.085,.074,.066),vec3(.150,.132,.115),worn)*(.55+.9*m.height);
              if(vInk==2) tint=vec3(.095,.075,.062);
              vec3 fire=firelight(N,n,even,near), across=firelight(-n,-n,even,near);
              float rim=pow(1.-max(0.,dot(n,-normalize(vView))),3.);
              vec3 c=tint*(fire*open+lampLight*.9*open+across*.10)*mix(.35,1.,m.cavity)*mix(.35,1.,occlusion());
              c+=tint*(fire+lampLight)*rim*.9*open;
              return eased(.62*c+vec3(.0008,.0008,.0011));` : ''}
            ${/^(hall|throne|floor-dais)/.test(name) ? 'return hewn(n,p,up,light);' : ''}
            return aired(worked(n,normalize(vFlow),vChart,vTone,vec3(1.)));
          }`}
    }
  }
  return {factory,dawn,blast,gait,pose,gaze,shade,odd}
}

// His shadow lies before him, thrown by the torches at his back. shade: where he stands,
// the way it falls. odd: how little anybody looks at it, and how much of it there is.
const figure=`
uniform vec4 shade;
uniform vec2 odd;
uniform float hearth;
float thrown(vec3 p) {
  if(odd.y<=0.) return 0.;
  vec2 q=p.xz-shade.xy, way=shade.zw;
  float along=dot(q,way), side=dot(q,vec2(-way.y,way.x));
  if(along<-.9 || along>9.5 || abs(side)>5.5) return 0.;
  // A man: feet at his feet, the crown at five and a half metres.
  float v=along/5.4, w=.27+.05*sin(v*9.);
  w=v<.03 ? .30 : v<.62 ? mix(.46,.27,smoothstep(0.,.52,v)) : v<.72 ? .42 : v<.77 ? .11 : v<.86 ? .155 : v<1. ? mix(.15,.06,smoothstep(.86,1.,v)) : 0.;
  float man=smoothstep(.06+.05*v,-.04,abs(side)-w)*smoothstep(-.35,-.05,along)*(1.-smoothstep(5.2,5.5,along));
  // And what else he is: without a head, with too many limbs, and none of them at rest.
  float t=hearth, other=0.;
  float trunk=.62+.16*sin(along*1.9-t*.7)+.10*sin(along*4.3+t*1.1);
  other=smoothstep(.10,-.06,abs(side+.22*sin(along*.8-t*.45))-trunk*(1.-smoothstep(3.6,8.6,along)))*smoothstep(-.5,0.,along);
  for(int i=0;i<9;i++) {
    float k=float(i), s=mod(k,2.)*2.-1., a=.35+k*.43, l=2.1+1.5*fract(k*.618);
    vec2 r=vec2(along-a,side*s);
    float x=r.y, bend=1.15*sin(x*.95-t*(.5+.13*k)+k*2.1)*x*.42+.55*x*(k*.13-.35);
    float thick=.20*(1.-x/l);
    other=max(other,smoothstep(.07,-.05,abs(r.x-bend)-thick)*step(0.,x)*step(x,l));
  }
  return mix(man,other,odd.x)*odd.y;
}`
