import { FrontSide, type IUniform, type Texture } from 'three'
import type { MaterialFactory } from '../../render/material.ts'
import { plain } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { rockGLSL } from '../../render/look.ts'
import { materials } from '../../render/material-layout.ts'
import { face } from './plan.ts'
import { shrink } from './shrink.ts'

// Old lava in dipping beds. Vertex colour carries occlusion, curvature and the wear of the path,
// on the likeness its polish. The shadow maps end before the god does. There every point knows the
// hours at which the sun reaches and leaves it.
export const rock=(last: IUniform,likeness: boolean): MaterialFactory => ctx => {
  ctx.uniforms.uLast=last
  if (likeness) for (const k of ['00','10','01','11'])
    ctx.uniforms['uFace'+k]={value:ctx.textures.get('elevation-'+k+'/0/0') as Texture}
  if (likeness) ctx.uniforms.uHours={value:ctx.textures.get('hours/0/0') as Texture}
  return {
    side:FrontSide, discard:plain(ctx).discard,
    vertex:`out vec3 rock;
      void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
        rock=p*${shrink}.;
        vec3 level=vec3(n.z,0.,-n.x);
        t=normalize(dot(level,level)>.02 ? level+vec3(0.,.13*n.z+.09*n.x,0.) : cross(n,vec3(.3,0.,1.)));
      }`,
    surface:realmGLSL+rockGLSL+`
      in vec3 rock;
      uniform float uLast;
      uniform vec3 uDay;
      uniform float uStarlit;
      ${likeness ? `uniform sampler2D uFace00,uFace10,uFace01,uFace11,uHours;
      uniform float uTime;
      uniform vec3 uMoon;
      vec4 elevation(vec2 p) {
        vec2 q=p*999., k=step(499.,q), uv=(q-499.*k+.5)/500.;
        vec2 dx=dFdx(p)*.8, dy=dFdy(p)*.8;
        return k.y<.5 ? k.x<.5 ? textureGrad(uFace00,uv,dx,dy) : textureGrad(uFace10,uv,dx,dy)
                      : k.x<.5 ? textureGrad(uFace01,uv,dx,dy) : textureGrad(uFace11,uv,dx,dy);
      }
      vec2 span(ivec2 k) {
        vec4 b=texelFetch(uHours,clamp(k,ivec2(0),ivec2(499)),0)*255.;
        return vec2(b.x*256.+b.y,b.z*256.+b.w)*(24./65535.);
      }
      float day(vec2 h,float now) { return smoothstep(-.02,.05,now-h.x)*smoothstep(-.02,.05,h.y-now); }
      // Between the wide corners of the rock an hour says little. It darkens there, it does not cut.
      float coarse(vec2 h,float now) { return mix(.3,1.,smoothstep(-1.4,1.2,now-h.x)*smoothstep(-.5,.7,h.y-now)); }
      float reached(vec2 p,float now) {
        vec2 q=p*500.-.5, f=fract(q);
        ivec2 k=ivec2(floor(q));
        return mix(mix(day(span(k),now),day(span(k+ivec2(1,0)),now),f.x),
          mix(day(span(k+ivec2(0,1)),now),day(span(k+ivec2(1,1)),now),f.x),f.y);
      }` : ''}
      // The air of the open land, see airlight in realms/country.ts. Where the rock has become
      // land it must also fade like it, or it stands in the pale slope as a dark patch.
      vec3 veiled(vec3 c,float high) {
        vec3 ray=normalize(vView*mat3(viewMatrix));
        float d=length(vView), mist=fleck(rock.xz*.0021+rock.y*.0013), shaft=pow(max(0.,dot(ray,uSun)),6.);
        vec3 cloud=uAmbient*.54+uHorizon*.26+uDirect*vec3(.67,.44,.37)*(.14+.82*shaft+.18*mist);
        cloud=mix(min(cloud,vec3(.022,.042,.095)),cloud,smoothstep(0.,.2,uDay.x));
        cloud=mix(cloud,uHorizon*.8,uStarlit);
        float bank=(1.-smoothstep(180.,1300.,high+mist*250.))*smoothstep(8.,1800.,d);
        return mix(cloud,c,exp(-d/uHazeDistance*1.45)*(1.-bank*(.04+.22*mist)));
      }
      vec3 surface() {
        settle();
        px=dFdx(rock); py=dFdy(rock);
        mat3 view=mat3(viewMatrix);
        vec3 n=normalize(vNormal), N=n*view;
        float ao=vColour.r, bend=vColour.g*2.-1., used=max(0.,vColour.b*2.-1.), worn=${likeness?'0.':'used'}, god=${likeness?'used':'0.'}, sun=1.;
        ${likeness ? `
        float now=mod(uTime/3600.,24.), early=mix(coarse(vUv,now),day(vUv,now),god);
        vec3 q=rock-vec3(${face.x}.,${face.chin}.,${face.z}.);
        const vec2 F=vec2(${face.fx},${face.fz});
        vec3 up=vec3(dot(q.xz,vec2(F.y,-F.x)),q.y,dot(q.xz,F));
        vec3 own=vec3(dot(N.xz,vec2(F.y,-F.x)),N.y,dot(N.xz,F));
        vec2 at=(up.xy+vec2(128.,30.))/vec2(256.,360.);
        if(all(greaterThan(at,vec2(.002))) && all(lessThan(at,vec2(.998))) && up.z>-62.) {
          vec4 e=elevation(at);
          float use=smoothstep(.50,.62,e.a)*smoothstep(.14,.36,own.z);
          vec3 carved=vec3(e.rg*2.-1.,0.);
          carved.z=sqrt(max(.01,1.-dot(carved.xy,carved.xy)));
          own=normalize(mix(own,carved,use));
          N=vec3(own.x*F.y+own.z*F.x,own.y,-own.x*F.x+own.z*F.y);
          n=view*N;
          ao=mix(ao,e.b,use);
          god=mix(god,clamp(e.a*2.-1.,0.,1.),use);
          sun=use>.001 ? mix(early,reached(at,now),use) : early;
        } else sun=early;
        // The moon stands over the other side of the mountain.
        if(uSun.y<=0. || dot(uSun,uMoon)>.999) sun=1.;` : ''}
        ${likeness ? '' : `float hand=worn*(1.-smoothstep(.38,.62,N.y));
        worn-=hand;`}
        vec3 lean;
        float fault=fleck(rock.xz*.017+.007*rock.y);
        vec3 bed=vec3(rock.x,rock.y+.13*rock.x-.09*rock.z+5.*fault,rock.z);
        // Towards its border the lava becomes the rock and the snow of the open land.
        float land=smoothstep(.12,.88,max(0.,1.-vColour.b*2.)*1.3-.15+.55*(fault-.5)+.3*(fleck(rock.xz*.061+rock.y*.04)-.5));
        // From the harbours the mountain is one body. The black of the lava belongs to those who climb it.
        land=max(land,smoothstep(670.,800.,length(vView)));
        vec3 pale=vec3(.2);
        float shelf=smoothstep(.67,.91,N.y+.16*worn)*(1.-god);
        float split=smoothstep(.42,.84,fault-.14*bend);
        Matter stone;
        float cloud=fleck(rock.xy*.019+fleck(rock.zy*.043)), wear=fleck(vec2(rock.x-rock.z,rock.y*.34)*.13+cloud);
        if(shelf<1.) {
          if(god<.99) {
            stone=cragAt(${materials.strata.layer},${materials.granite.layer},bed,N,split,lean);
            // Seen from below a ceiling lies on the third wall of the cube.
            float roof=smoothstep(.58,.80,-N.y);
            if(roof>.06) {
              vec3 other;
              stone=two(stone,laid(${materials.granite.layer},1,rock,N,4.,other),roof,lean,other);
            }
            pale=dyed(stone.colour,meanOf(${materials.strata.layer}),vec3(.335,.255,.235),.6);
            stone.colour=vec3(1.04,.95,.90)*(.008+.17*pow(grey(stone.colour)*1.9,1.35));
          } else { stone=Matter(vec3(0.),.5,vec3(0.,0.,1.),.5,1.); lean=vec3(0.); }
          // Glass of the volcano: nearly black, with clouds of ash that only a low light finds.
          float keen=smoothstep(.25,.75,god+.7*(stone.height-.5)*(1.-god));
          stone.colour=mix(stone.colour,mix(vec3(.014,.012,.014),vec3(.050,.041,.040),cloud*wear*1.6),keen);
          stone.rough=mix(stone.rough,.62,keen);
          stone.cavity=mix(stone.cavity,1.,keen);
          lean*=1.-keen;
          god=keen;
          lean*=.87;
        }
        if(shelf>0.) {
          vec3 grit;
          Matter dust=laid(${materials.ash.layer},1,rock,N,1.7,grit);
          dust.colour*=mix(vec3(.62,.50,.42),vec3(1.22),worn);
          if(shelf==1.) { stone=dust; lean=grit; }
          else stone=two(stone,dust,shelf,lean,grit);
        }
        stone.colour=mix(stone.colour,pale,land);
        float ice=smoothstep(38.,227.,rock.y+48.*(fault-.5))*smoothstep(.55,.80,N.y+.12*bend-.24*worn+.34*(fleck(rock.xz*.33+rock.y*.05)-.5)+.16*(fleck(rock.xz*1.9)-.5))*(1.-god);
        // Old snow keeps on the last ledges, and as a white line on lid, lip and brow.
        ice=max(ice,.9*smoothstep(-90.,-8.,rock.y)*smoothstep(.50,.72,.5*fleck(rock.xz*.21)+.3*fleck(rock.xz*.83)+.2*fleck(rock.xz*3.1))*shelf*(1.-.8*worn));
        ice=max(ice,god*smoothstep(70.,95.,rock.y)*smoothstep(.70,.93,N.y+.22*(wear-.5))*smoothstep(.3,.6,wear+.25*cloud));
        float fallen=smoothstep(80.,420.,rock.y+(fault-.5)*230.+(stone.height-.5)*190.);
        ice=max(ice*(1.-land),land*smoothstep(.12,.34,fallen*1.15-.9*(1.-N.y)-.34*stone.height+.16*(1.-stone.cavity)));
        if(ice>.06) {
          vec3 frost;
          Matter white=laid(${materials.snow.layer},1,rock,N,3.,frost);
          white.colour*=mix(vec3(.62,.68,.76),vec3(1.),land);
          stone=two(stone,white,ice,lean,frost);
        }
        float open=mix(mix(.22,1.,smoothstep(.04,.93,ao)),1.,land);
        stone.colour*=open*mix(clamp(.94+(.62-.5*god)*bend,.48,1.35),1.,land);
        ${likeness ? '' : `// The lava-gatherers have cut the way. Low steps cross the tread where it climbs, and on
        // the wall are pockets for the fingers, their lower lips rubbed bright.
        if(worn>.05) {
          float rise=(rock.y+.05*(fleck(rock.xz*1.3)-.5))/.27, wide=fwidth(rise), at=fract(rise);
          float cut=worn*smoothstep(.985,.90,N.y)*(1.-smoothstep(.10,.34,wide))*smoothstep(.40,.58,fleck(rock.xz*.27+vec2(3.7,8.3)*mod(floor(rise),64.)));
          float drop=1.-smoothstep(.05,.13+wide,at), nose=smoothstep(.80-wide,.93,at);
          stone.colour*=1.-.72*cut*drop;
          stone.colour=mix(stone.colour,vec3(.21,.17,.145),.62*cut*nose);
          stone.cavity*=1.-.6*cut*drop;
          lean*=1.-.5*cut*nose;
        }
        if(hand>.05) {
          vec2 wall=vec2(abs(N.x)>abs(N.z) ? rock.z : rock.x,rock.y)/vec2(.74,.50);
          float row=floor(wall.y);
          wall.x+=.5*mod(row,2.);
          vec2 cell=vec2(floor(wall.x),row);
          vec3 h=pigment(mod(cell,1024.)+11.);
          vec2 e=(fract(wall)-.5-(h.xy-.5)*vec2(.36,.30))*vec2(.74,.50);
          float soft=length(fwidth(rock)), here=hand*step(.38,h.z)*(1.-smoothstep(.05,.14,soft));
          float hole=length(e/vec2(.125+.04*h.x,.052+.018*h.y));
          float pocket=here*(1.-smoothstep(.72,1.02+4.*soft,hole));
          float lip=here*(1.-smoothstep(.9,1.75,hole))*smoothstep(.012,-.035,e.y)*(1.-pocket);
          stone.colour=mix(stone.colour*(1.-.93*pocket),vec3(.27,.215,.18),.75*lip);
          stone.cavity*=1.-.8*pocket;
          lean=mix(lean,vec3(0.,.55,0.),.8*lip);
          stone.rough=mix(stone.rough,.38,lip);
        }`}
        vec3 grain=normalize(n+view*lean);
        gloom=(1.-land)*${likeness?'1.':'smoothstep(-150.,-12.,rock.y)'};
        sun=mix(sun,1.,land);
        vec3 L=view*uSun, eye=-normalize(vView);
        // Where the hour says shadow the stone turns its face from the sun.
        grain-=L*max(0.,dot(grain,L))*(1.-sun);
        // The vein in the abyss, seen from the under side of brow, nose and chin.
        float below=max(0.,-N.y);
        lampLight+=vec3(.62,.085,.012)*below*below*open*smoothstep(170.,-110.,rock.y)*(.25+.75*god);
        vec3 lit=lightUp(stone,grain,n,normalize(vFlow),vec2(rock.x-.47*rock.z,bed.y));
        float shine=max(0.,dot(grain,L))*sun*sunlit(vView,n);
        lit=mix(lit,lit*vec3(1.55,.38,.17),uLast*smoothstep(.02,.4,shine)*(.35+.65*god));
        // Raw lava has no rose in it. It burns like a coal where the sun is and is ash beside it.
        float ember=uLast*(1.-god);
        lit=mix(lit,grey(lit)*mix(vec3(.98,.97,1.06),vec3(1.92,.80,.34),smoothstep(.0,.35,shine)),.85*ember);
        ${likeness?`if(god>.01) {
          // The hand of the polisher went up and down: the sun is drawn out into one long glow.
          vec3 half_=normalize(L+eye)*view;
          // No plane of that size is quite true. The light lies on it in long pools.
          vec3 m=normalize(grain*view+.035*(vec3(fleck(rock.yz*.045),fleck(rock.xz*.05+rock.y*.03),fleck(rock.xy*.045))-.5)+.018*(vec3(wear,cloud,fleck(rock.xy*.31))-.5));
          vec2 off=vec2(dot(half_-m,normalize(vec3(m.z,0.,-m.x))),half_.y-m.y);
          float glow=exp(-dot(off*off,vec2(26.,5.)))*.17+exp(-dot(off*off,vec2(420.,46.)))*2.6;
          float graze=pow(1.-clamp(dot(grain,eye),0.,1.),4.);
          vec3 fire=mix(vec3(grey(uDirect)),vec3(1.65,.21,.04),uLast);
          lit+=god*fire*glow*(.16+.9*graze)*smoothstep(.0,.16,shine)*ao*(1.25-.75*smoothstep(.4,.8,wear))*(1.-ice);
          // Before noon it stands in the blue of the snows.
          lit*=mix(vec3(1.),vec3(.66,.92,1.42),smoothstep(11.5,8.5,now)*smoothstep(4.,6.,now));
          // It mirrors the sky, most of all where one looks along it.
          vec3 back=reflect(-eye,grain)*view;
          lit+=god*mix(uHorizon,uAmbient,smoothstep(.0,.8,back.y))*smoothstep(-.12,.25,back.y)*(.035+.27*graze)*ao*ao*smoothstep(-.25,.45,dot(back,vec3(F.x,.25,F.y)))*(1.-ice);
          // The stars and the last green of the west are enough for lid, ridge and lip.
          lit+=god*(1.-uDay.x)*vec3(.030,.045,.080)*(.10+graze)*smoothstep(.05,.75,N.y+.35*back.y)*ao*(1.-ice);
          // Starlight thrown back by the snows across the valley. It comes from beside the brow and
          // rakes the likeness: forehead, ridge of the nose, lids and lips stand out of the black.
          vec3 g=grain*view, turned=vec3(dot(g.xz,vec2(F.y,-F.x)),g.y,dot(g.xz,F));
          float rake=max(0.,dot(turned,normalize(vec3(-.66,.50,.56)))), rim=max(0.,dot(turned,normalize(vec3(.86,.42,.10))));
          float deep=smoothstep(.15,.85,ao)*clamp(1.+.9*bend,.35,1.7);
          lit+=god*(1.-uDay.x)*(1.-.8*uDay.y)*deep*(1.-ice)*(vec3(.050,.076,.122)*rake*rake*rake*(.6+.8*wear)+vec3(.013,.018,.032)*rim*rim);
        }`:''}
        return mix(aired(lit),veiled(lit,rock.y+480.),land);
      }`,
  }
}

// Ice as tall as trees. The low sun goes through it.
export const hanging: MaterialFactory = ctx => ({
  ...plain(ctx),
  surface:realmGLSL+`
    vec3 surface() {
      settle();
      gloom=0.;
      vec3 n=normalize(vNormal), L=mat3(viewMatrix)*uSun, ray=normalize(vView);
      float white=fleck(vec2(vColour.g*31.,vColour.b*9.));
      Matter m=Matter(mix(vec3(.16,.27,.34),vec3(.62,.70,.76),smoothstep(.35,.75,white+.4*vColour.r)),.5,vec3(0.,0.,1.),.24,1.);
      vec3 c=lightUp(m,n,n,normalize(vFlow),vec2(0.));
      float through=pow(max(0.,dot(ray,L)),5.)+.22*max(0.,-dot(n,L));
      return aired(c+uDirect*through*vec3(.30,.40,.47)*(1.-.5*white)*sunlit(vView,n));
    }`,
})

export const lava: MaterialFactory = ctx => ({
  ...plain(ctx),
  surface:realmGLSL+`
    uniform float uTime;
    uniform vec3 uDay;
    vec3 surface() {
      vec2 q=vec2((vUv.x-.5)*17.,vUv.y);
      float drift=mod(uTime*.0009,1024.);
      float a=fleck(vec2(q.x*.21,q.y*.055-drift)), b=fleck(vec2(q.x*.7+3.*a,q.y*.21-drift*2.3));
      float crust=smoothstep(.34,.66,.56*a+.44*b+.55*abs(vUv.x-.5));
      float crack=1.-smoothstep(.0,.13,abs(fleck(q*vec2(.55,.24)+2.*b)-.5));
      float heat=mix(1.,.16*crack+.02,crust);
      vec3 glow=mix(vec3(.42,.012,.004),vec3(1.7,.32,.035),heat*heat)*heat*(.75+.25*sin(uTime*.013+q.y*.05));
      vec3 skin=vec3(.018,.012,.014)*(uAmbient+uDirect*.6);
      return mix(uHorizon*.5,skin+glow*1.35,exp(-length(vView)/uHazeDistance*.8));
    }`,
})

export const coals: MaterialFactory = ctx => ({
  ...plain(ctx),
  surface:realmGLSL+`
    uniform float uTime;
    vec3 surface() {
      float breath=fleck(vChart*7.+mod(uTime*.004,64.));
      return mix(vec3(.05,.012,.008),vec3(2.2,.42,.05),smoothstep(.25,.8,breath));
    }`,
})
