import { crops } from '../../flora/fields.ts'
import { swardGLSL } from '../../flora/sward.ts'
import { floor } from '../../regions/enchanted-wood/ink.ts'
import { materials } from '../material-layout.ts'
import { rockGLSL } from '../look.ts'
import { country } from './country.ts'
import { realmGLSL } from './index.ts'

const id = (name: keyof typeof materials) => materials[name].layer

export const land = `
#define LAND
// Three programs: DEEP for the grounds under and behind this world, OPEN for the bright
// country, and the full one for all that is dark or oil or under water.
#ifdef DEEP
const bool above=false;
#else
const bool above=true;
#endif
${realmGLSL}
${country}
${rockGLSL}
#if !defined(OPEN) && !defined(DEEP)
#define WOODED
${floor}
#endif
${swardGLSL}
// A wider print of the same matter keeps the normal of the first.
Matter mixture(Matter a,Matter b,float t) {
  return Matter(mix(a.colour,b.colour,t),mix(a.height,b.height,t),a.normal,mix(a.rough,b.rough,t),mix(a.cavity,b.cavity,t));
}
// Whether two() can show the second matter at all, however high it stands.
bool shows(float share,float height) { return share*2.-1.+.82*(1.-height)>-.17; }
// How far snow covers a stone: how high it stands against the drifts and against the frost, and its hollows.
float lying(vec2 stone,float hollow,vec4 fault,vec4 fold,vec4 soil,float gully,float slope,float height,float aran) {
  float frost=smoothstep(560.,900.,vHeight+(fault.r-.5)*230.+(stone.y-.5)*190.)*height;
  frost=max(frost*(1.-aran),aran*smoothstep(400.,560.,vHeight-330.*(gully-.5)+120.*(fold.b-.5)));
  float cover=max(snowy,frost);
  return cover>.01 ? smoothstep(.12,.34,cover*1.15-.9*slope-.34*stone.x+.10*(soil.g-.5)+.16*hollow) : 0.;
}
vec3 surface() {
  px=dFdx(vec3(vChart.x,vHeight,vChart.y));
  py=dFdy(vec3(vChart.x,vHeight,vChart.y));
#if !defined(OPEN) && !defined(DEEP)
  // Only the filtered light from the sand and stones passes through the harbour.
  if (seabed) {
    vec2 s=grainAt(tuftsAt(vChart),.29*px.xz,.29*py.xz).rg;
    vec3 sand=mix(vec3(.081,.15,.14),vec3(.43,.38,.26),s.g);
    return sand*(uAmbient*ambientShare()+uDirect*sunlit(vView,normalize(vNormal))*(.36+.53*s.r));
  }
#endif
  settle();
  vec3 p=vec3(vUv.x,vHeight,vUv.y);
  mat3 V=mat3(viewMatrix);
  vec3 g=normalize(vNormal), N=g*V;
  float dist=length(vView);
  vec2 q=vChart;
  vec4 fault=grainAt(faultAt(q)), fold=grainAt(foldAt(q)+fault.ba*.37);
  vec4 soil=grainAt(tuftsAt(q)), grit=grainAt(gritAt(q)+soil.xy*.5);
#ifndef OPEN
  float carved=printShare(vRealm.x);
#ifndef DEEP
  if(carved>0.) carved*=1.-woodDay(vUv);
#endif
  float high=above ? aerial(uWorldEye.y,uRealm.x) : 0.;
  gloom=carved*(1.-high);
  graven=gloom*engraved(p,uLayer);
  loaded=oiled(p,uLayer)*smoothstep(-.5,4.,vHeight);
#endif
  float slope=1.-N.y;
  // Steepness of what the feet would feel, roughened by the rock itself.
  float cliff=smoothstep(.17,.36,slope+.16*(fold.r-.5)+.12*(soil.r-.5));
  float rocky=clamp(biome.y*1.1+cliff,0.,1.);

  // The summit of Aran: ribs run down from it, with gullies that branch below.
#ifdef OPEN
  const float aran=0.;
#else
  float aran=above ? 1.-smoothstep(410.,715.,length(vUv-vec2(1200.,895.))) : 0.;
#endif
  vec2 fall=vUv-vec2(1200.,895.);
  float gully=.5;
  if(aran>0.) {
    float bearing=atan(fall.y,fall.x)/6.2831853, run=length(fall);
    vec2 rib=vec2(bearing*24.+.9*(fault.r-.5),run*.0035);
    mat2 round=mat2(-fall.y/run*3.82,.0035*fall.x,fall.x/run*3.82,.0035*fall.y);
    vec2 a=round*px.xz/run, b=round*py.xz/run;
    gully=.62*grainAt(rib*vec2(16./3.,1.),a*vec2(16./3.,1.),b*vec2(16./3.,1.)).r+.38*grainAt(rib*vec2(16.,3.)+.21*fold.gb,a*vec2(16.,3.),b*vec2(16.,3.)).g;
  }

  // Snow lies on what faces up, deeper the higher and in the lee of the ribs.
  float height=(1.-smoothstep(2050.,2780.,vHeight));
  // No snow falls under the earth.
  if(!above) height=0.;
  bool white=snowy>.01 || height>0. && vHeight+(fault.r-.5)*230.>465. || aran>0.;
  // Snow that lies here even on the highest, barest stone hides all of it. Nothing below is read.
  bool buried=white && lying(vec2(1.,0.),0.,fault,fold,soil,gully,slope,height,aran)>=1.;

  // What lies here, first and second. The trail wins over all of them.
  int first=${id('turf')}, second=${id('scree')};
  float share=0., scale=1., scale2=1.;
  if(gloom>.5) {
    first=uLayer==4 ? ${id('lunarCrust')} : uLayer==3 ? ${id('ash')} : ${id('frozenEarth')};
    if(above && graven>.5) first=${id('blackSand')};
    if(biome.z>.5) first=${id('blackSand')};
    if(biome.w>.5) first=${id('forestFloor')};
    share=clamp(.75*biome.y+.55*smoothstep(.45,.75,fold.g)-.25*track,0.,1.);
  } else {
    float wood=biome.w, sand=biome.z;
    float green=smoothstep(-.02,.05,vColour.g-vColour.r);
    first=wood>.5 ? ${id('forestFloor')} : sand>.5 ? ${id('dune')} : muddy>.5 ? ${id('wetSand')} :
      green>.5 && vHeight<330. ? ${id('meadow')} : ${id('turf')};
    share=clamp(.95*biome.y*(1.-.45*black)+.5*smoothstep(.54,.8,fold.g+.3*(soil.g-.5))*(1.-sand),0.,1.);
  }
  // What grows here gives the ground its colour, near and far alike.
  float grassy=0.; vec3 sward=vec3(0.); vec4 plot=vec4(-1.,0.,0.,0.);
  if(above && gloom<1. && !buried) {
    grassy=clamp(1.-biome.y-biome.z-snowy-muddy-black,0.,1.)*(1.-smoothstep(330.,600.,vHeight));
    if(grassy>0.) {
      if(vRealm.x<.02 && patchAt(vUv).z<0. && slope<.06) plot=parcelAt(vUv);
      float tall;
      sward=swardAt(uNoise,vUv,tint((vUv-edgeMin)/extent,0),vLand.y,plot,tall);
      // Under trees there is more leaf than grass.
      sward=mix(sward,vec3(.105,.085,.030)*(.8+.4*soil.g),.45*biome.w);
      if(plot.x>=0.) {
        if(plot.x>=${crops.stubble} && plot.x<${crops.plough}) { first=${id('furrows')}; share=0.; }
        // Weeds and stones keep to the borders, where no plough comes.
        share=max(share*.4,.42*(1.-smoothstep(.4,1.5,plot.y))*soil.b);
      }
    }
  }
  // Loose stones gather along both edges of a trail.
  float verge=smoothstep(.02,.3,track)*(1.-smoothstep(.45,.92,track));
  share=max(share,verge*(.55+.5*soil.b));

  // From afar the same ground at four times its size keeps some of its pattern.
  float reach=clamp(log2(max(1.,dist/70.))*.5,0.,3.);
  float size=exp2(2.*floor(reach)), next=fract(reach);
  bool wider=next>.02 && size<16.;
  int way=gloom>.5 ? ${id('blackMud')} : ${id('path')};
  int rock=gloom>.5 && !above ? ${id('basalt')} : ${id('strata')};
  // Beds of rock grow with the distance in the same way.
  float remote=clamp(log2(max(1.,dist/55.))*.5,0.,3.);
  float broad=exp2(2.*floor(remote)), mixed=smoothstep(.2,.8,fract(remote));
  vec3 wall=pow(abs(N),vec3(6.));
  float across=wall.x/(wall.x+wall.z+.0001);
  int upright=across>.5 ? 0 : 2;
  float split=max(.9*smoothstep(.40,.60,fold.b+.25*(soil.a-.5)),1.-smoothstep(.03,.30,abs(across-.5)));

  vec3 mean=meanOf(first);
  vec3 bed=vec3(p.x,p.y+.17*p.x-.11*p.z+7.*(fault.r-.5),p.z);
  float ledge=grainAt(strataAt(vec2(bed.x-.6*bed.z,bed.y)-vec2(uOrigin.x-.6*uOrigin.z,uOrigin.y))).g;
  Matter m=Matter(vec3(0.),.5,vec3(0.,0.,1.),1.,1.),steep;
  vec3 tilt=vec3(0.),ledges=vec3(0.);
  float lies=0.;
  // Under the roof of the wood nothing of the open ground shows.
  bool roofed=false;
  int turns=0;
#ifdef WOODED
  float wooded=gloom>0. ? inWood(p) : 0., path=0., tufts=0.;
  vec4 glow=vec4(.5,.5,0.,0.);
  Matter leaves=Matter(vec3(0.),.5,vec3(0.,0.,1.),1.,1.);
  vec3 roots=vec3(0.);
  if(wooded>0.) {
    glow=glowAt(p.xz,0.);
    path=smoothstep(.30,.70,glow.a+.55*(soil.r-.5)+.2*(grit.g-.5));
    tufts=max(path,smoothstep(.55,.72,fold.g*.6+soil.b*.5));
    roofed=wooded>=1. && gloom>=1.;
    turns=9;
  }
#endif
  // One reading of the library in a loop. Written out eight times it kept the compiler of
  // the driver busy for ten seconds. The last turn is not a constant and nothing is kept in
  // arrays, otherwise that compiler writes it out again by itself.
  // 0 ground, 1 the same wider, 2 stones, 3 trail, 4 beds, 5 the same wider, 6 broken rock, 7 snow,
  // 8 the leaves of the wood, 9 its moss or its path
  int last=white ? 7 : cliff>.01 ? 6 : track>.01 ? 3 : 2;
  float worn=clamp(track+.22*(soil.r-.5)+.12*(grit.g-.5),0.,1.);
  bool sheer=cliff>=1., crag=false;
  turns=max(turns,last);
  for(int i=roofed ? 8 : buried ? 7 : 0;i<=turns;i++) {
    bool stony=i>=4 && i<=6;
    if(i==4) crag=cliff>.01 && shows(cliff,m.height);
    bool wanted=!sheer && (i==0 || i==1 && wider || i==2 && share>.01 && shows(share,m.height) || i==3 && track>.01 && shows(worn,m.height)) ||
      crag && (i==4 || i==5 && mixed>.02 || i==6 && split>.02 && shows(split,steep.height));
    if(i==7 && white) {
      lies=lying(vec2(m.height),1.-m.cavity,fault,fold,soil,gully,slope,height,aran);
      wanted=lies>0.;
    }
    float scaled=i==0 ? scale*size : i==1 ? scale*size*4. : i==2 ? size : i==3 ? 1. : i==4 ? broad : i==5 ? broad*4. : i==6 ? broad*2.2 : 1.+3.*smoothstep(20.,200.,dist);
#ifdef WOODED
    if(i>=8) {
      wanted=i==8 || tufts>.02;
      scaled=i==8 ? 1.15 : 1.;
    }
#endif
    if(wanted) {
      int layer=i<2 ? first : i==2 ? second : i==3 ? way : i==6 ? ${id('granite')} : stony ? rock : ${id('snow')};
#ifdef WOODED
      if(i>=8) layer=i==8 ? ${id('forestFloor')} : path>.35 ? ${id('blackMud')} : ${id('moss')};
#endif
      vec3 lean;
      Matter x=laid(layer,stony ? upright : 1,stony ? bed : p,N,scaled,lean);
#ifdef WOODED
      if(i==8) {
        leaves=x; roots=lean;
        leaves.colour=mix(vec3(grey(x.colour)),x.colour,.66)*vec3(.62,.55,.50);
      } else if(i==9) {
        x.colour*=path>.35 ? vec3(1.15,1.05,.95)+.5*x.height : vec3(.40,.44,.36);
        leaves=two(leaves,x,path>.35 ? .92*path : .85*tufts,roots,lean);
      } else
#endif
      if(i==0) { m=x; tilt=lean; }
      else if(i==1) { m=mixture(m,x,next); tilt=mix(tilt,lean,next); }
      else if(i==4) { steep=x; ledges=lean; }
      else if(i==5) { steep=mixture(steep,x,mixed); ledges=mix(ledges,lean,mixed); }
      else if(i==6) steep=two(steep,x,split,ledges,lean);
      else {
        float part=share;
        if(i==3) {
          part=worn;
          if(gloom<.5) x.colour=dyed(x.colour,meanOf(way),vec3(.285,.212,.150),.8);
          // Many feet have worn the black earth grey. One must find the road there at noon.
          else if(above) x.colour=mix(vec3(grey(x.colour)),x.colour,.5)*2.8;
          x.colour*=.82+.34*fold.b;
        }
        if(i==7) {
          // In the woodcut snow is paper, but the mountain under it stays a mountain.
          if(gloom>0.) x.colour*=1.-gloom*.92*(1.-.42*smoothstep(.36,.62,.5*fold.r+.3*gully+.2*soil.r+.25*(smoothstep(-.42,.18,vCurvature)-.5)));
          part=lies;
          lean*=.8;
          wetness*=1.-lies;
        }
        m=two(m,x,part,tilt,lean);
      }
    }
    if(i==1 && gloom<.5) {
      m.colour=dyed(m.colour,mean,vColour,.42);
      // Meadows are never one green: dry crowns, damp hollows, whole fields of them.
      m.colour*=mix(vec3(.80,.90,.96),vec3(1.24,1.08,.80),clamp(.6*fold.r+.5*fault.g+.25*(soil.g-.5),0.,1.));
      if(grassy>0.) m.colour=mix(m.colour,sward*mix(1.,clamp(grey(m.colour)/grey(mean),.35,1.9),mix(.85,.5,smoothstep(30.,140.,dist)))*.95,grassy*.96);
    }
    if(i==min(last,3)) {
      wetness=smoothstep(.62,.95,vLand.y+.55*(.5-m.height)+.35*(fold.g-.5))*(1.-smoothstep(.02,.12,slope));
      m.colour*=1.-.30*smoothstep(.2,.8,vLand.y);
    }
    if(i==6) wetness*=1.-cliff;
    if(i==6 && crag) {
      if(gloom<.5) steep.colour=dyed(steep.colour,meanOf(rock),mix(vColour,vec3(grey(vColour))*vec3(1.05,1.,.94),.35),.5);
      else steep.colour*=vec3(.42,.42,.43);
      // Beds stand out against each other, wide ones from far away.
      steep.colour*=.72+.56*ledge;
      m=two(m,steep,cliff,tilt,ledges*1.35);
    }
  }
  if(aran>0.) {
    // Fallen leaves under the ginkgos.
    float gold=aran*(1.-smoothstep(290.,400.,vHeight-330.*(gully-.5)))*smoothstep(34.,52.,vHeight)*.85;
    m.colour=mix(m.colour,vec3(.86,.45,.012)*(.45+.35*fold.g+.6*soil.r),gold);
    tilt+=aran*vec3(-fall.y,0.,fall.x)/max(1.,length(fall))*(gully-.5)*1.6;
  }
  // Broken basalt is dark grey under the sun too, whatever the country round it is coloured.
  // The cliffs have the colour of their rock already.
  if(gloom<.5) m.colour=mix(m.colour,vec3(.36*grey(m.colour)),black*(1.-cliff));
  // Everything that lies under the earth is ash and slag, darker than any soil of the day.
  if(uLayer==3) m.colour=mix(vec3(grey(m.colour)),m.colour,.30)*.46;
  vec3 n=normalize(g+V*tilt);
  // Folds of the land shade themselves long after its ledges are gone.
  float crease=smoothstep(-.42,.18,vCurvature);
  m.cavity*=mix(1.,mix(.62,1.,crease),smoothstep(30.,300.,dist));
  if(above) m.colour*=mix(vec3(1.),vec3(.8,.9,1.12),.25*(1.-crease));

  breadth=mix(5.,9.,smoothstep(60.,500.,dist));
  brush=.7;
  vec3 c=vec3(0.);
  if(!roofed) c=lightUp(m,n,g,normalize(vFlow),slope>.3 ? vec2(p.x-.61*p.z,p.y) : vUv);

#ifndef OPEN
  if (uClimate.w>0.) {
    float beams = grainAt(beamAt(q)+(vHeight-uOrigin.y)*.12,.27*px.xz+.12*px.y,.27*py.xz+.12*py.y).g;
    return mix(uHorizon,m.colour*vec3(.34,.93,1.16)*(.58+beams),exp(-dist/uHazeDistance));
  }
#endif
  vec3 day=airlight(p,c,vRealm.z,fold.g);
#ifdef OPEN
  return day;
#else
  if(gloom==0.) return day;
  float polar=max(nightfall(vUv),smoothstep(8140.,10100.,-vUv.y));
  vec3 night=c*mix(vec3(1.),vec3(.16,.25,.62),polar);
  // The high plateau without a sun goes black before its sky begins, snow and all.
  night*=1.-.93*smoothstep(30.,240.,dist)*(1.-smoothstep(.1,.4,slope))*smoothstep(300.,500.,vHeight);
  if(uLayer==3) {
    // The hearths of the places light their ground. Between them shards shine at the feet.
    float shards=smoothstep(.68,.89,soil.g*.69+grit.a*.31);
    night+=darkInk(p,0.)*(.012+shards*.12)*m.cavity*exp(-dist*.085);
  }
  vec3 air=darkInk(p,polar)*mix(uLayer==3 ? .0035 : .030,.012,polar);
  night=mix(air,night,exp(-dist/uHazeDistance));
#ifdef WOODED
  if(wooded>0.) night=mix(night,forestFloor(leaves,roots,path,glow,p,N,fold),wooded);
#endif
  return mix(day,night,gloom);
#endif
}`
