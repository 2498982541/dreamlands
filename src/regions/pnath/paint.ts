import { DoubleSide } from 'three'
import { rockGLSL } from '../../render/look.ts'
import { materials } from '../../render/material-layout.ts'
import { plain, type MaterialFactory } from '../../render/material.ts'
import { hearthTime } from '../../render/extensions/fires.ts'
import { realmGLSL } from '../../render/realms/index.ts'

export const under=new Set(['thok','pnath','ghoul-crag','gug-city','koth','zin','fungus-forest','sterile-lake','underground-sea','flaunth'])

const id=(name:keyof typeof materials)=>materials[name].layer
const face=`
vec3 facing() { vec3 n=normalize(vNormal); return dot(n,vView)>0. ? -n : n; }`

// Living rock. beds and broken are its two matters, tint its own colour, deep the metres
// below the eye at which a wall is lost in the dark, veil the share of wet flowstone.
const rock=(beds:number,broken:number,wet:number)=>`
${realmGLSL}
${rockGLSL}
${face}
uniform vec3 tint;
uniform float deep;
vec3 surface() {
  settle();
  vec3 g=facing(), plate=cross(dFdx(vView),dFdy(vView));
  if(dot(plate,vView)>0.) plate=-plate;
  // Where a fold ends between two pixels the derivatives say nothing, and a plate turned at random
  // shines white. A real break never turns this far from the normals of its corners.
  float flat_=length(plate), agrees=flat_>0. ? dot(plate,g)/flat_ : 0.;
  if(agrees>.3) g=normalize(mix(plate/flat_,g,smoothstep(.80,.96,agrees)));
  mat3 V=mat3(viewMatrix);
  vec3 N=g*V, near=vView*V, p=uHere+near, lean;
  px=dFdx(near); py=dFdy(near);
  float dist=length(vView);
  // Beds dip a little, and no two cliffs in the same way.
  vec3 q=vec3(p.x,p.y+.09*p.x-.06*p.z,p.z);
  float broad=fleck(vec2(p.x+p.z*.7,p.y*1.7)*.021), wide=fleck(vec2(p.x-p.z*.8,p.y*.6)*.0053+3.);
  Matter m;
  if(abs(N.y)>.62) m=laid(${broken},1,p,N,1.+3.*smoothstep(40.,300.,dist),lean);
  else m=cragAt(${beds},${broken},q,N,.75*smoothstep(.45,.62,broad),lean);
  m.colour=mix(vec3(grey(m.colour)),m.colour,.55)*tint*(.62+.5*broad+.35*wide)*mix(.45,1.,vTone);
  // Clefts and overhangs run through the whole wall, long after its pebbles are gone.
  float along=abs(N.x)>abs(N.z) ? p.z : p.x;
  float far=smoothstep(60.,500.,dist);
  float cleft=fleck(vec2(along*.047+1.6*broad+.011*p.y,p.y*.011)), ledge=fleck(vec2(along*.013+broad,(p.y+17.*broad+.22*along)*.037));
  m.cavity*=mix(1.,mix(.30,1.,smoothstep(.22,.46,cleft))*mix(.55,1.,smoothstep(.25,.5,ledge+.25*(cleft-.5))),(1.-smoothstep(.55,.8,N.y))*mix(.55,.95,far));
  float edge=fleck(vec2(along*.11,p.y*.013)+broad)-.5;
  vec3 across=normalize(cross(abs(N.y)<.95 ? vec3(0.,1.,0.) : vec3(1.,0.,0.),N));
  lean+=mix(.5,1.7,far)*(across*edge+vec3(0.,1.,0.)*(ledge-.5)*.8);
  ${wet ? `wetness=${wet.toFixed(2)}*smoothstep(.35,.7,cleft+.2*(.5-m.height));` : ''}
  vec3 n=normalize(g+V*lean*1.15);
  vec3 cam=uCameraMod+near;
  vec2 cut=abs(N.y)>.62 ? cam.xz : vec2(cam.y,abs(N.x)>abs(N.z) ? cam.z : cam.x);
  vec3 c=lightUp(m,n,g,normalize(vFlow),cut);
  return aired(c)*(deep>0. ? exp(min(0.,near.y+.25*deep)/deep) : 1.);
}`

// Cut stone, bone and cloth keep the charts of their makers.
export const made=`
${realmGLSL}
${face}
vec3 surface() { return carved(facing(),normalize(vFlow),vChart,vTone,vColour,1.); }`

// Flesh of fungi: caps with drops on them, gills that carry the light of the ground upwards.
const flesh=(gills:boolean,stalk:boolean)=>`
${realmGLSL}
${face}
uniform vec3 tint;
vec3 surface() {
  settle();
  vec3 g=facing(), flow=normalize(vFlow);
  Matter m=matter(${id('fungus')},vChart/1.4);
  float age=fleck(vChart*.7), spots=smoothstep(.60,.67,.62*fleck(vChart*2.1+.3)+.38*fleck(vChart.yx*vec2(5.3,4.1))+.12*(m.height-.5));
  m.colour=mix(vec3(grey(m.colour)),m.colour,.45)*tint*vTone;
  ${stalk ? `
  float fibre=fleck(vec2(vChart.x*9.,vChart.y*.9)), bruise=fleck(vChart*vec2(.9,.5));
  m.colour*=.55+.6*fibre;
  m.colour=mix(m.colour,m.colour*vec3(.55,.42,.34),smoothstep(.5,.75,bruise+.2*(fibre-.5)));
  m.normal.xy+=vec2(fibre-.5,0.)*.7;` : gills ? `
  // Thin lamellae let the light through where they are thinnest.
  float leaf=abs(fract(vChart.x*3.4+.12*fleck(vChart*vec2(.4,1.7)))-.5)*2., soft=bandwidth(vChart.x*3.4);
  m.colour*=mix(.8,.62+.45*leaf,soft);
  m.cavity*=mix(.85,.55+.45*leaf,soft);` : `
  m.colour=mix(m.colour,vec3(.62,.60,.50),.75*spots)*(.7+.5*age);
  m.rough=mix(m.rough,.16,.7*(1.-spots)*smoothstep(.35,.65,age));
  wetness=.75*smoothstep(.42,.70,age)*(1.-spots);`}
  vec3 n=bumped(m,g,flow);
  // What stands on the lit ground glows from below as skin does before a lamp.
  float near;
  vec3 other, through=firelight(-g,-g,other,near);
  lampLight+=.34*through*${gills ? '1.6' : '.5'};
  return aired(lightUp(m,n,g,flow,vChart));
}`

// Salt in slender crystals: the light goes in at one face and out at the other.
const crystal=`
${realmGLSL}
${face}
uniform vec3 tint;
vec3 surface() {
  settle();
  vec3 g=normalize(cross(dFdx(vView),dFdy(vView))), flow=normalize(vFlow);
  if(dot(g,vView)>0.) g=-g;
  flow=normalize(flow-g*dot(flow,g));
  Matter m=matter(${id('ice')},vChart/1.6);
  // Banked years of brine: clear glass and milk by turns.
  float milk=fleck(vec2(vChart.x*.35,vChart.y*.55)), band=fleck(vec2(vChart.x*.1,vChart.y*2.3));
  m.colour=(.10+.55*m.height*m.height+.30*smoothstep(.45,.75,milk))*vec3(.62,.62,.58)*tint*mix(.55,1.,vTone)*(.84+.26*band);
  float near;
  vec3 other, through=firelight(-g,-g,other,near);
  float growth=fleck(vec2(vChart.x*.8,vChart.y*3.1));
  lampLight+=through*.62*growth*growth*(1.6-milk);
  m.rough=mix(.14,.6,smoothstep(.4,.7,growth));
  return aired(lightUp(m,bumped(m,g,flow),g,flow,vChart));
}`

// Rock that is still liquid: a black crust with the heat in its cracks.
const molten=`
${realmGLSL}
${face}
uniform float hearthTime;
uniform vec3 uInk;
vec3 surface() {
  settle();
  vec3 g=facing(), flow=normalize(vFlow);
  vec2 q=vChart*vec2(.31,.24)-vec2(0.,hearthTime*.035);
  float warp=fleck(q*.7), a=fleck(q+1.7*warp), b=fleck(q*2.7+a*2.), c=fleck(q*6.3+b);
  float vein=1.-smoothstep(.0,.13,abs(a-.5)+.35*abs(b-.5)), heat=clamp(vTone*1.3-.62+.7*(1.-a),0.,1.);
  float bright=max(vein*(.35+.65*vTone),smoothstep(.50,.95,heat+.35*(b-.5)))*(.55+.6*c);
  Matter m=matter(${id('lava')},vChart);
  m.colour*=.30;
  vec3 crust=lightUp(m,bumped(m,g,flow),g,flow,vChart);
  vec3 glow=mix(vec3(.55,.018,.004),mix(vec3(1.7,.26,.025),vec3(2.9,1.1,.22),smoothstep(.72,1.15,bright)),smoothstep(.12,.8,bright));
  return aired(mix(crust,glow,smoothstep(.10,.42,bright)*smoothstep(.02,.35,vTone)));
}`

// Phosphorescence that clings to stone, brightest in its folds, never quite still.
const ghostly=`
${realmGLSL}
${face}
uniform float hearthTime;
uniform vec3 uInk;
vec3 surface() {
  vec2 q=vChart*uScaleFire;
  float a=fleck(q+vec2(0.,-hearthTime*.11)), b=fleck(q*vec2(2.7,3.4)+a-vec2(0.,hearthTime*.23));
  float t=smoothstep(.30,.85,a*.7+b*.45)*vTone;
  return aired(uInk*(.05+1.5*t*t)+vec3(.8,.95,1.)*pow(t,6.));
}`.replace('uniform vec3 uInk;','uniform vec3 uInk; uniform float uScaleFire;')

const eyes='uniform vec3 uInk; vec3 surface(){ float d=max(0.,dot(normalize(vNormal),-normalize(vView))); return uInk*(.35+2.4*d*d); }'

const cliffs=/^(granite-|crag-root|crag-slate|burrows|boulder|cliff-|vault-limestone|flowstone|shore-rock|sea-arch|sea-stacks|scoria|basalt-breaks|cinders-|scree(?!-)|broken-|stair-scree|shaft-basalt|vault-basalt|worn-rubble|rubble-ramp|ground-|floor-silt|lichened|grave-|thok-skyline)/
// Each place has one stone of its own.
const stone:Record<string,{tint:[number,number,number];beds:number;broken:number;wet?:number;deep?:number}>={
  thok:{tint:[1.02,1.05,1.12],beds:id('strata'),broken:id('granite'),deep:900},
  pnath:{tint:[.72,.74,.80],beds:id('strata'),broken:id('granite')},
  'ghoul-crag':{tint:[.80,.80,.78],beds:id('strata'),broken:id('granite')},
  'gug-city':{tint:[.95,.92,.88],beds:id('granite'),broken:id('lichenMarble')},
  koth:{tint:[.72,.69,.66],beds:id('monastery'),broken:id('scree')},
  zin:{tint:[1.05,1.0,.90],beds:id('strata'),broken:id('granite'),wet:.7},
  'fungus-forest':{tint:[.62,.60,.58],beds:id('blackMud'),broken:id('forestFloor'),wet:.4},
  'sterile-lake':{tint:[.85,.86,.90],beds:id('strata'),broken:id('scree'),wet:.3},
  'underground-sea':{tint:[.80,.86,.92],beds:id('strata'),broken:id('granite'),wet:.8},
  flaunth:{tint:[.40,.36,.36],beds:id('lava'),broken:id('ash')},
}

export const beneath:MaterialFactory=ctx=>{
  const {site,object:{name},uniforms}=ctx
  const base={...plain(ctx),side:DoubleSide}
  const {tint,beds,broken,wet=0,deep=0}=stone[site.id]
  uniforms.hearthTime=hearthTime
  uniforms.tint={value:tint}
  uniforms.deep={value:deep}
  if(/^ghast-eyes/.test(name)) { uniforms.uInk={value:[3.4,1.1,.12]}; return {...base,surface:eyes} }
  if(/^death-fire/.test(name)) { uniforms.uInk={value:[.42,.80,1.15]}; uniforms.uScaleFire={value:site.id==='thok' ? .021 : .9}; return {...base,surface:ghostly} }
  if(/^(lava|fountain)/.test(name)) return {...base,surface:molten}
  if(/^(stipe|milk-caps|cap-|gills|fruiting)/.test(name)) {
    uniforms.tint={value:/^gills/.test(name) ? [3.0,2.75,2.2] : /^stipe/.test(name) ? [2.1,2.0,1.75] : /^fruiting/.test(name) ? [2.2,2.3,2.0] : name==='cap-1' ? [1.45,.66,.48] : name==='cap-2' ? [.72,.78,1.05] : [1.9,1.7,1.35]}
    return {...base,surface:flesh(/^gills/.test(name),/^stipe/.test(name))}
  }
  if(/^(salt-spines|halite)/.test(name)) return {...base,surface:crystal}
  return {...base,surface:cliffs.test(name) ? rock(beds,broken,wet) : made}
}
