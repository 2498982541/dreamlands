import { FrontSide, DoubleSide, Vector2, type IUniform } from 'three'
import { materials } from '../../render/material-layout.ts'
import type { MaterialFactory } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { heart, onPath, open, origin, span } from './plan.ts'

// Metres of the two flights that are gone behind whoever walks down.
export const gone={ value:new Vector2(-99,-99) }

const { moss,granite }=materials
const f=(x: number)=>x.toFixed(3)
const brink=onPath(heart+175), mouth=onPath(open)
const run=Math.hypot(mouth.x-brink.x,mouth.z-brink.z)

// The light map of the fungi. Coarser levels serve what hangs high above the floor.
const glow=`
uniform highp sampler2D uGlow;
vec4 glowAt(vec2 p,float high) {
  vec2 uv=(p-vec2(${origin[0]},${origin[2]}))/${span}.+.5;
  if (any(lessThan(uv,vec2(.002))) || any(greaterThan(uv,vec2(.998)))) return vec4(.5,.5,0.,0.);
  vec4 g=textureLod(uGlow,uv,log2(1.+max(0.,high)*.8));
  g.b=-1.8*log(max(.004,1.-g.b));
  // Bright pools, and night between them.
  g.b*=1.75*g.b/(g.b+1.5);
  return g;
}
// The day of the plain comes in between the outermost trunks and up the straight road.
float dayAt(vec2 p) {
  vec2 a=p-vec2(${origin[0]},${origin[2]}), d=a-vec2(${f(brink.x)},${f(brink.z)});
  const vec2 way=vec2(${f((mouth.x-brink.x)/run)},${f((mouth.z-brink.z)/run)});
  float s=dot(d,way), off=abs(d.x*way.y-d.y*way.x);
  float road=smoothstep(${f(run*.42)},${f(run)},s)*smoothstep(80.,20.,off);
  return max(road,smoothstep(300.,385.,length(a)));
}
// The same for the open ground round the wood, which belongs to the plain.
float woodDay(vec2 p) { return dayAt(p)*(1.-smoothstep(600.,780.,length(p-vec2(${origin[0]},${origin[2]})))); }`

// Nothing shines under the roof but the fungi, and a breath of grey from above that
// keeps the trunks apart. e is the light that arrives, L where it comes from.
const lit=`
const vec3 pale=vec3(.60,1.,.74);
// One reading without the hidden repeat. Few steps away the dark hides it as well.
Matter once(int layer,vec2 metres,vec2 a,vec2 b) {
  float size=uMatMetres[layer];
  Matter m=matRead(layer,metres/size,a/size,b/size);
  m.rough=clamp(m.rough,.12,1.);
  return m;
}
Matter nearby(int layer,vec2 metres,vec2 a,vec2 b) {
  float t=smoothstep(8.,12.,length(vView));
  if (t>=1.) return once(layer,metres,a,b);
  Matter m=matterAt(layer,metres,a,b);
  if (t<=0.) return m;
  Matter o=once(layer,metres,a,b);
  return Matter(mix(m.colour,o.colour,t),mix(m.height,o.height,t),normalize(mix(m.normal,o.normal,t)),mix(m.rough,o.rough,t),mix(m.cavity,o.cavity,t));
}
vec3 grown(Matter m,vec3 b,vec3 g,vec3 L,vec3 e,float fill) {
  vec3 eye=-normalize(vView), up=viewMatrix[1].xyz;
  float share=occlusion(), open=mix(.22,1.,share)*mix(.22,1.,m.cavity);
  float faced=max(0.,dot(b,L))*smoothstep(-.30,.25,dot(g,L));
  float graze=pow(1.-clamp(dot(b,eye),0.,1.),4.);
  vec3 c=m.colour*(e*(1.15*faced+.10)*open+vec3(.80,.90,1.)*fill*(.30+.70*max(0.,.4+.6*dot(b,up))+1.6*graze)*open);
  float rough=mix(m.rough,.24,wetness), a2=rough*rough*rough*rough;
  float nh=max(0.,dot(b,normalize(eye+L))), peak=nh*nh*(a2-1.)+1.;
  c+=e*min(3.,.24*a2/(peak*peak))*(.035+.4*graze)*step(0.,dot(g,L))*open;
  // One white cut where an arris turns to the light.
  float nick=smoothstep(.30,.62,dot(b-g,L)+.10*(m.height-.5))*m.cavity*(1.-smoothstep(14.,45.,length(vView)));
  return c+e*nick*.055;
}
// Moss lies where rain comes through and climbs the shaded side of whatever stands.
void cushioned(inout Matter m,vec3 N,vec3 p,float share) {
  vec2 q=p.xz+vec2(p.y*.6,p.y*.8);
  float broad=fleck(q*.7), fine=fleck(q*3.1+broad);
  float green=smoothstep(.62,.86,share*(.55+.42*broad+.38*fine)+.34*smoothstep(.1,.9,N.y)+.22*(.5-m.height)+.12*dot(N,vec3(-.37,0.,-.93)));
  vec2 r=1.7*(abs(N.y)>.55 ? p.xz : vec2(p.x*sign(N.z+.001)-p.z*sign(N.x+.001),p.y)), a=dFdx(r), b=dFdy(r);
  if (green<.02) return;
  // The cushion ends where its own tufts end, and it is brown where it dries.
  Matter tuft=once(${moss.layer},r,a,b);
  green=smoothstep(.30,.62,green*(.55+.9*tuft.height));
  vec3 colour=mix(vec3(grey(tuft.colour)),tuft.colour,.72)*mix(vec3(.62,.50,.30),vec3(.34,.40,.26),smoothstep(.3,.7,fine))*(.35+1.1*tuft.height);
  m.colour=mix(m.colour,colour,green);
  m.normal=normalize(mix(m.normal,vec3(tuft.normal.xy*1.6,tuft.normal.z),green));
  m.rough=mix(m.rough,.95,green);
  m.cavity=mix(m.cavity,tuft.cavity,green);
}
// Air under trees that never dries. It carries the light of the beds below it.
vec3 damped(vec3 c,vec3 p,float day) {
  float d=length(vView);
  vec4 near=glowAt(p.xz,46.);
  vec3 mist=vec3(.0036,.0046,.0044)+pale*vec3(.8,.9,1.)*.0085*near.b;
  return mix(c,mist,(1.-day)*(1.-exp(-max(0.,d-5.)/62.)));
}
// By day the same matter in the common light.
vec3 plainDay(Matter m,vec3 b,vec3 g,vec3 flow,vec2 uv) {
  float was=gloom, print=graven;
  gloom=0.; graven=0.;
  m.colour=mix(vec3(grey(m.colour)),m.colour,.6)*2.5;
  vec3 c=lightUp(m,b,g,flow,uv);
  // The bright fields throw their light in under the boughs.
  c+=m.colour*(uDirect*vec3(.74,.62,.38)+grey(uAmbient)*vec3(.34,.33,.28)+.014)*(.5+.5*m.height)*mix(.3,1.,occlusion())*m.cavity;
  gloom=was; graven=print;
  return c;
}`

export const floor=`${glow}
${lit}
// Leaves of many years, moss over the roots, and a way trodden into black earth. The loop of
// the land reads their matter with its own, a second reader made every dark ground dearer.
float inWood(vec3 p) { return 1.-smoothstep(395.,470.,length(p.xz-vec2(${origin[0]},${origin[2]}))); }
vec3 forestFloor(Matter m,vec3 tilt,float path,vec4 g,vec3 p,vec3 N,vec4 seam) {
  mat3 V=mat3(viewMatrix);
  vec2 way=(g.rg-.5)*2.;
  m.colour*=.62+.7*seam.r;
  vec3 face=V*N, b=normalize(face+V*tilt*1.15);
  vec3 L=V*normalize(vec3(way.x*1.35,.48,way.y*1.35));
  wetness=.75*path*smoothstep(.52,.2,m.height)+.25*smoothstep(.6,.8,seam.b);
  return damped(grown(m,b,face,L,pale*g.b*1.05,.050+.045*path),p,0.);
}`

// The matter of a limb or a stone. Limbs carry their grain along U, the library wants it upright.
const grain=`
Matter grained(vec3 colour,out vec3 across) {
  vec3 g=normalize(vNormal), along=normalize(vFlow);
  across=cross(along,g);
  int layer=int(uMatter[vMatter]);
  if (layer<0) return Matter(colour,.5,vec3(0.,0.,1.),.8,1.);
  vec2 q=vec2(-vChart.y,vChart.x)/uStretch[vMatter];
  Matter m=nearby(layer,q,dFdx(q),dFdy(q));
  float groove=smoothstep(-.55,.25,vCurvature);
  m.cavity*=mix(.25,1.,groove);
  m.colour*=mix(.42,1.12,groove)*mix(.55,1.,vTone);
  m.normal=normalize(vec3(m.normal.xy*1.35,m.normal.z));
  return m;
}`

// Flesh that shines by itself, and the amber of hearths and eyes.
const flesh=`
uniform float uPale;
vec3 shine(float g) {
  float d=length(vView), k=abs(g);
  vec3 hue=g<0. ? vec3(1.,.47,.10) : mix(vec3(.16,.62,.36),vec3(.80,1.,.80),smoothstep(.12,.95,k));
  if (uPale>0.) hue=vec3(.74,.93,1.);
  float edge=pow(1.-clamp(dot(normalize(vNormal),-normalize(vView)),0.,1.),2.);
  // Gills are thin walls with the light between them. They run along the flow, whichever way the chart lies.
  vec3 x=dFdx(vView), y=dFdy(vView), face=normalize(vNormal);
  vec3 u=dFdx(vChart.x)*cross(y,face)+dFdy(vChart.x)*cross(face,x);
  float q=abs(dot(u,normalize(vFlow)))>.7*length(u) ? vChart.y : vChart.x;
  float gill=vMatter==2 ? mix(1.,.70+.38*sin(q*230.),1.-smoothstep(.004,.012,max(length(dFdx(vChart)),length(dFdy(vChart))))) : 1.;
  float mottled=mix(1.,.55+.9*fleck(vChart*17.)*(.6+.8*fleck(vChart*61.)),vMatter==2 ? .25 : .8);
  return hue*k*sqrt(k)*(.62*gill*mottled+.38*edge)*1.9*exp(-d/240.);
}`

const deep=(site: string)=>site!=='enchanted-wood'
// Where the light of a place comes from: the pillar in its axis, or the gap of the gate.
const source=(site: string)=>site==='cavern-flame' ? 'vec3(-p.x,clamp(9.-p.y,-2.,4.),-p.z)' : 'vec3(-p.x,clamp(-66.-p.y,-4.,9.),mix(-1.,1.,step(p.z,314.5))*max(1.,abs(315.5-p.z)))'

const cut=new Set(['steps','last-steps','terrace','gate','temple','rock','seventy','nasht','kaman-thah'])

// Everything that does not repeat carries its light in the vertices, e/(1+e).
export const woodcut: MaterialFactory=({object,uniforms,site})=> {
  uniforms.uPale={value:Number(object.name==='moon-tree')}
  uniforms.uGone=gone
  const flight=object.name==='steps' ? 'x' : object.name==='last-steps' ? 'y' : ''
  if (object.name==='lightfall') return {
    side:FrontSide,vertex:'void deform(inout vec3 p,inout vec3 n,inout vec3 t){}',discard:'bool clipped(){return false;}',
    alpha:'.72*vTone*(.35+.65*vUv.x)*smoothstep(2.,13.,length(vView))',
    surface:`${realmGLSL}
      uniform float uTime;
      vec3 surface() {
        // Motes and veils sink through the gap, slower than breath.
        float slow=uTime/30.;
        float veil=fleck(vec2(vChart.y*1.1+3.,vChart.x*.22+slow*.21))*.6+fleck(vec2(vChart.y*3.7,vChart.x*.7+slow*.5))*.4;
        return vec3(.42,.80,.60)*(.35+.9*veil)*(.30+.8*vUv.x);
      }`,
  }
  const flame=object.name==='flame' || object.name==='far-flame', roof=object.name==='canopy', under=deep(site.id)
  const printed=under && cut.has(object.name)
  return {
    side:FrontSide,
    vertex:'void deform(inout vec3 p,inout vec3 n,inout vec3 t){}',
    discard:flight ? `
      uniform vec2 uGone;
      bool clipped() {
        vec2 k=floor(vChart*vec2(7.,7.));
        float h=fract(sin(dot(k,vec2(12.9898,78.233)))*43758.5453);
        return vUv.y+3.4*h<uGone.${flight};
      }` : 'bool clipped(){return false;}',
    surface:`${realmGLSL}
      ${glow}
      ${lit}
      ${grain}
      ${flesh}
      uniform float uTime;
      vec3 surface() {
        settle();
        vec3 g=normalize(vNormal), p=worldAt();
        mat3 V=mat3(viewMatrix);
        ${flame ? `
          // It climbs without a sound, tongue over tongue, white where it is deep.
          vec2 q=vChart;
          float climb=uTime/30.;
          float a=fleck(vec2(q.x*1.3,q.y*.34-climb*1.5)), b=fleck(vec2(q.x*3.1+a*2.4,q.y*.8-climb*2.9)), c=fleck(vec2(q.x*8.+b*3.,q.y*1.9-climb*4.6));
          float body=pow(clamp(dot(g,-normalize(vView)),0.,1.),.9);
          float heat=clamp(body*(.45+.55*a+.45*b)+.22*(c-.5),0.,1.);
          heat*=.72+.55*fleck(vec2(q.x*2.2+c,q.y*.55-climb*2.2));
          return mix(mix(vec3(.42,.035,.003),vec3(1.05,.30,.025),smoothstep(.10,.42,heat)),vec3(1.7,1.12,.42),smoothstep(.42,1.02,heat));` : roof ? `
          float leaf=fleck(p.xz*.21)*.6+fleck(p.xz*.77)*.4;
          vec3 c=mix(vec3(.012,.022,.006),vec3(.050,.066,.014),leaf*max(0.,(g*V).y));
          return aired(c*(uAmbient*.7+uDirect*1.6*max(0.,dot(g,V*uSun))));` : `
        vec3 c0=min(vColour,vec3(.985)), e=c0/(1.-c0), across;
        vec3 plainInk=vMatter==3 ? vec3(.40,.26,.17) : vMatter==4 ? vec3(.085,.014,.012) : vMatter==5 ? vec3(.40,.39,.37) : vec3(.23,.215,.185);
        Matter m=grained(plainInk*mix(.6,1.,vTone),across);
        ${under ? `
          vec3 L=V*normalize(${source(site.id)});
          ${site.id==='cavern-flame' ? 'e*=.86+.16*fleck(vec2(uTime*.16,p.y*.22+3.))+.10*fleck(vec2(uTime*.41,atan(p.x,p.z)*1.7+9.));' : ''}` : `
          vec4 at=glowAt(p.xz,2.);
          vec2 way=(at.rg-.5)*2.;
          vec3 L=V*normalize(${object.name==='moon-tree' ? 'vec3(0.,1.,0.)*.7+vec3(way.x,.0,way.y)' : 'vec3(way.x*1.3,.25,way.y*1.3)'});
          vec3 tint=max(max(e.r,e.g),max(e.b,1.e-4))*vec3(1.);
          // Phosphor falls on brown bark. It must not turn it into jade.
          e=e.r>e.g ? e : mix(e,pale*tint,.72);
          if (int(uMatter[vMatter])==${granite.layer}) m.colour*=vec3(.50,.46,.40);
          ${/hollow-inside|iron-ring$|moon-tree|last-steps/.test(object.name) ? '' : object.name==='iron-ring-slab' ? 'cushioned(m,g*V,p,vMatter==1 ? .62 : .22);' : 'cushioned(m,g*V,p,vMatter==1 ? 1.1 : .5);'}`}
        vec3 b=bumped(m,normalize(g),across);
        // The bake has weighed the face already. Relief turns it to and from the light.
        float faced=max(.22,dot(g,L));
        ${printed ? `
          float share=occlusion();
          ${/nasht|kaman/.test(object.name) ? '' : 'm.colour=mix(vec3(grey(m.colour)),m.colour,.30)*.85;'}
          float raking=max(0.,dot(b,L)+.12)/(faced+.12);
          float power=dot(e,vec3(.30,.55,.25));
          float value=power*raking*mix(.25,1.,m.cavity)*mix(.35,1.,share)*(.5+.9*m.height)*sqrt(grey(m.colour)*4.);
          value=value/(1.+.62*value);
          vec3 hue=e/max(1.e-4,max(e.r,max(e.g,e.b)));
          hue=mix(hue,sqrt(hue),.55);
          float plainFace=${/nasht|kaman/.test(object.name) ? '1.' : '0.'};
          vec3 stone=m.colour*e*raking*mix(.3,1.,m.cavity)*mix(.4,1.,share);
          float weight=grey(stone);
          stone*=1.25*weight/(weight+.045*(1.-plainFace)+1.e-5);
          stone/=1.+.55*stone;
          // Rock keeps a breath of its own grey, or nobody would find the stairs.
          float rim=pow(1.-clamp(dot(b,-normalize(vView)),0.,1.),3.);
          vec3 rest=m.colour*vec3(.70,.84,1.)*(.040+.075*max(0.,(b*V).y)+.10*rim)*mix(.3,1.,share)*mix(.3,1.,m.cavity);
          float cuts=smoothstep(.10,.55,dot(b-g,L)+.35*smoothstep(.1,.6,vCurvature)+.12*(m.height-.5));
          vec3 mark=graver(value*(.55+cuts),vec2(vChart.x+.3*vChart.y,vChart.y-.3*vChart.x),m.height,hue);
          return vec3(.0018,.0019,.0018)+rest+mix(stone*1.05+mark*.5*cuts,stone*1.5,plainFace)+hue*cuts*min(1.,power*raking)*.10;` : `
          wetness=.25;
          float day=${under ? '0.' : 'dayAt(p.xz)'};
          vec3 c=vec3(0.);
          if (day<1.) c=grown(m,b,g,normalize(L+.6*g),e*1.05,${under ? '.05' : '.075'});
          ${under ? '' : 'if (day>0.) c=mix(c,plainDay(m,b,g,across,vec2(-vChart.y,vChart.x)),day);'}
          if (vUv.x!=0.) c=mix(c,vec3(0.),min(1.,abs(vUv.x)*.8))+shine(vUv.x);
          return ${under ? 'c' : 'damped(c,p,day)'};`}`}
      }`,
  }
}

export interface Foliage { leaves: IUniform; spray: number }

// Which pixels one of two forms of a plant leaves to the other: 0 to 1 the share of the coming form,
// -2 to -1 the rest, which the going one keeps.
const shared=`bool thinned() {
  float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  return vSprout.z<-.5 ? n<vSprout.z+2. : n>=vSprout.z;
}`

// One plant among thousands. sprout: metres above its ground, seed, a third number, reach. The third is how far
// the eyes are open, or for what changes its form since when it does (negative: the form it leaves).
export const sprouting=(kind: string,foliage: Foliage): MaterialFactory=>({uniforms})=> {
  uniforms.uPale={value:0}
  const leaves=kind.startsWith('crown'), small=kind==='fern' || kind==='moss', beast=kind==='zoog'
  const bark=/^(arch|bough|dead|log|rootwork|burrow)/.test(kind), fungal=!leaves && !small && !beast && !bark
  if (leaves) uniforms.leaves=foliage.leaves
  return {
    side:small || leaves ? DoubleSide : FrontSide,
    discard:`in vec3 vSprout;
      ${bark || leaves ? shared : ''}
      ${leaves ? `
      uniform highp sampler2DArray leaves;
      vec4 drawn=vec4(.5,.5,.5,1.);
      bool clipped() {
        if (thinned()) return true;
        if (vMatter!=3) return false;
        drawn=texture(leaves,vec3(vUv,${foliage.spray}.));
        return drawn.a<.5;
      }` : `bool clipped(){return ${bark ? 'thinned()' : 'false'};}`}`,
    vertex:`
      in vec4 sprout;
      out vec3 vSprout;
      uniform float uTime;
      void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
        #ifdef USE_INSTANCING
        vec3 root=(modelViewMatrix*instanceMatrix[3]).xyz;
        float d=length(root);
        ${small ? 'p*=1.-smoothstep(.7,.98,d/sprout.w);' : ''}
        ${beast ? `
          if (uv.x<-.5) { p+=n*(.0021*d); p.y=mix(.302,p.y,max(.04,sprout.z)); }
          else { float s=uTime/30.*9.+sprout.y*50.; p.x+=.006*sin(s+p.z*20.)*smoothstep(.2,.1,p.y); }` : ''}
        float third=sprout.z;
        ${bark || leaves ? `
        float w=clamp((uTime-abs(third))/12.,0.,1.);
        third=third>0. ? w : w-2.;` : ''}
        vSprout=vec3((instanceMatrix*vec4(p,1.)).y-instanceMatrix[3].y+sprout.x,sprout.y,third);
        #else
        vSprout=vec3(0.,0.,1.);
        #endif
      }`,
    surface:`${realmGLSL}
      ${glow}
      ${lit}
      ${grain}
      ${flesh}
      uniform float uTime;
      uniform vec4 uClimate;
      vec3 surface() {
        settle();
        graven=0.;
        vec3 g=normalize(vNormal), p=worldAt(), across;
        mat3 V=mat3(viewMatrix);
        ${small || leaves ? 'if (dot(g,vView)>0.) g=-g;' : ''}
        vec3 N=g*V;
        float high=vSprout.x, day=dayAt(p.xz);
        vec4 at=glowAt(p.xz,high);
        vec2 way=(at.rg-.5)*2.;
        vec3 L=V*normalize(vec3(way.x*1.3,.42-1.25*smoothstep(0.,2.6,high),way.y*1.3));
        vec3 e=pale*at.b*exp(-max(0.,high)*.115)*${small ? '.6' : leaves ? '.35' : '1.05'};
        ${leaves ? `
          across=normalize(cross(g,vec3(.01,1.,.02)));
          day=max(day,smoothstep(.9,.4,uClimate.y));
          float hue=clamp(.55*drawn.g+.45*vTone+.35*(vSprout.y-.5),0.,1.);
          Matter m=Matter(mix(vec3(.020,.034,.007),vec3(.165,.165,.026),hue)*drawn.r*1.5,.5,vec3(0.,0.,1.),.6,vMatter==3 ? 1. : .25);
          if (vMatter!=3) m.colour*=.35;` : `
          vec3 ink=${beast ? 'mix(vec3(.050,.028,.015),vec3(.19,.115,.062),vTone*fleck(vChart*vec2(31.,140.)))' :
            kind==='fern' ? 'mix(vec3(.022,.040,.010),vec3(.085,.125,.030),vTone)' : 'mix(vec3(.060,.030,.012),vec3(.21,.115,.045),vTone*fract(vSprout.y*7.+vChart.x*3.))'};
          Matter m=grained(ink,across);
          ${kind==='fern' ? 'm.colour*=.7+.6*vSprout.y;' : ''}
          ${kind==='moss' ? 'if (vMatter==1) m.colour*=vec3(.55,.62,.50);' : ''}
          ${bark ? 'cushioned(m,N,p,kindred());' : ''}
          ${fungal ? 'm.colour*=mix(vec3(.75,.62,.50),vec3(.95,.86,.70),fract(vSprout.y*5.3));' : ''}`}
        vec3 b=bumped(m,g,across);
        wetness=${bark ? '.30*smoothstep(.6,.2,m.height)' : fungal ? '.5' : '0.'};
        vec3 c=vec3(0.);
        if (day<1.) c=grown(m,b,g,L,e,${leaves ? '.03' : '.075'});
        if (day>0.) {
          ${leaves ? `
          // Under the pad of a crown there is only its shadow.
          vec3 S=V*uSun;
          float shine=sunlit(vView,g), key=smoothstep(-.35,1.,dot(g,S))*shine, sky=.5+.5*N.y;
          vec3 sun=m.colour*(uDirect*2.05*key*mix(.35,1.1,vTone)+uAmbient*vec3(.50,.56,.52)*mix(.6,1.7,sky*vTone)*ambientShare().g+uDirect*vec3(.20,.19,.07)*(.4+vTone));
          sun+=m.colour*vec3(1.35,1.25,.45)*uDirect*pow(max(0.,dot(normalize(vView),S)),2.5)*shine*1.2;` : 'vec3 sun=plainDay(m,b,g,across,vec2(-vChart.y,vChart.x));'}
          c=mix(c,sun,day);
        }
        float glow=vUv.x;
        if (${leaves ? 'false' : 'glow!=0.'}) {
          ${beast ? 'glow*=step(.2,vSprout.z);' : 'glow*=(.86+.14*sin(uTime*.02+vSprout.y*40.))*(glow>0. ? 1. : .8+.2*sin(uTime*.21+vSprout.y*31.));'}
          c=mix(c,vec3(0.),min(1.,abs(glow)*${fungal ? '.35' : '.8'}))+shine(glow)*(1.-.55*day);
        }
        return damped(c,p,day);
      }`.replace('kindred()',kind==='log' || kind==='rootwork' ? '.60' : kind==='burrow' ? '1.05' : '.50'),
  }
}
