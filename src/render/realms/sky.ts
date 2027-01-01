import { cloudWind } from '../clouds/wind.ts'
import { filterGLSL } from '../patterns.ts'
import { night } from './night.ts'
import { engraved } from './country.ts'
import { cuts } from './engraving.ts'
import { wood } from '../../routes/threshold/way.ts'
import { domeGLSL } from '../clouds/dome.ts'

export const skyLight = `uniform vec3 uSolar,uMoon;
float grey3(vec3 c) { return dot(c,vec3(.24,.67,.09)); }
// Rose at the rim, violet overhead, gold only where the sun went down.
vec3 evening(vec3 ray) {
  float h=max(0.,ray.y);
  vec3 c=mix(vec3(1.02,.52,.36),vec3(.62,.27,.40),smoothstep(0.,.2,h));
  c=mix(c,vec3(.16,.125,.36),smoothstep(.1,.62,h));
  return c+vec3(.62,.31,.08)*exp(-4.2*length((ray-uSolar)*vec3(1.,2.2,1.)));
}
// The blue is deep and a little dull overhead and thins out to a warm rim. Low sun
// gilds its own side and leaves a band of rose over the grey shadow of the earth.
vec3 skylight(vec3 ray,vec3 horizon) {
  float h=max(0.,ray.y), day=uDay.x, low=uDay.y*smoothstep(0.,.13,day);
  vec3 rim=mix(horizon,vec3(grey3(horizon))*vec3(1.12,1.02,.90),.62)*1.04;
  vec3 c=mix(rim,vec3(.225,.42,.74),1.-exp(-7.5*h));
  c=mix(c,vec3(.040,.142,.43),smoothstep(.04,.80,h));
  c=mix(c,vec3(.008,.016,.069),1.-day);
  if(low>0.) {
    vec2 to=normalize(ray.xz+1.e-5), sun=normalize(uSolar.xz);
    float side=.5+.5*dot(to,sun), away=1.-side;
    vec3 warm=mix(vec3(1.10,.50,.20),vec3(.98,.68,.42),smoothstep(-.02,.26,uSolar.y));
    vec3 gold=mix(warm,vec3(.72,.49,.41),smoothstep(0.,.22,h));
    gold=mix(gold,vec3(.19,.28,.50),smoothstep(.10,.42,h));
    vec3 rose=mix(vec3(.26,.27,.43),vec3(.55,.42,.47),smoothstep(.0,.10,h));
    rose=mix(rose,vec3(.21,.26,.50),smoothstep(.10,.38,h));
    vec3 e=mix(rose,gold,smoothstep(.22,.92,side));
    e=mix(e,vec3(.050,.082,.25),smoothstep(.22,.85,h));
    e+=vec3(.75,.30,.07)*exp(-7.*length((ray-uSolar)*vec3(1.,1.7,1.)));
    c=mix(c,e,low*.94);
  }
  return c;
}
vec3 nightAir(float y) {
  return vec3(.009,.017,.054)+vec3(.027,.051,.092)*exp(-11.*abs(y-.05));
}
vec3 twilight(vec3 ray,vec3 horizon) {
  return mix(nightAir(ray.y),skylight(ray,horizon),smoothstep(0.,.20,uDay.x));
}
`

export const sky = `
${filterGLSL}
const float period = .32;
${cuts}
uniform sampler2D cloud;
uniform float uTime;
uniform vec3 uHorizon, uAmbient, uSun, uDay, uDirect, uWorldEye, uRealm;
uniform vec4 uClimate;
uniform int uLayer;
vec4 noise4(vec2 p) { return filteredNoise(cloud,p); }
float storm(vec2 p) {
  return .48*noise4(p).r+.27*noise4(p*2.19).g+.15*noise4(p*4.6).b+
    .07*noise4(p*10.).r+.03*noise4(p*23.).g;
}
${cloudWind}
// graven 0 leaves the bare clouds, 1 cuts them in wood.
vec3 engravedSky(vec3 ray,vec3 ink,float graven) {
  ray=cloudRay(ray,uTime);
  ink=mix(ink,dot(ink,vec3(.24,.67,.09))*vec3(1.05,1.,.90),.34*graven);
  // Rows converge at the low northern bank. Compress their spacing in
  // elevation, keeping the same ragged lower edge as the wind carries it.
  float height=.5*(ray.y+sqrt(ray.y*ray.y+.014));
  vec2 plane=ray.xz/(height+.19);
  float along=dot(plane,vec2(.92,.39))+.76*ray.x+.14*ray.z;
  float row=log2(height+.19)*4.69+.54*plane.y;
  vec2 q=vec2(along*2.38,row);
  vec4 mass=noise4(q*vec2(.67,.58));
  q.y+=1.21*(mass.b-.5)+.42*sin(q.x*1.24+row*.74);
  vec4 curl=noise4(q*vec2(1.69,1.73)+mass.gb*.92);
  q+=.68*(curl.rg-.5);
  vec4 tear=noise4(q*vec2(4.1,4.6)+curl.rg*1.29);
  q+=.19*(tear.ba-.5);
  vec4 fray=noise4(q*vec2(11.,9.)+tear.gb);
  vec4 vapour=noise4(q*vec2(22.,17.)+fray.ar*.78);
  float edge=q.y+.31*curl.w+.138*tear.r+.094*fray.b+.046*vapour.g;
  vec2 path=vec2(q.x*.89,edge*1.51);
  vec4 bank=noise4(path);
  float billow=.57*bank.g+.24*curl.a+.12*tear.g+.07*fray.a;
  float lip=1.-smoothstep(.01,.185,abs(billow-.52));
  float under=smoothstep(-.11,.39,noise4(path-vec2(0.,.48)).g-bank.g);
  float low=exp(-4.9*abs(ray.y-.22));
  float opening=smoothstep(.26,.75,.7*mass.a+.3*curl.g);
  float veins=lip*(.126+.94*under)*(.17+.89*opening);
  float hole=smoothstep(.39,.83,billow)*(.12+.88*opening);
  float light=low*(.015+.59*hole)+veins*(.14+.94*low);
  light*=.46+.62*tear.g+.47*vapour.b;
  vec4 grain=noise4(vec2(q.x*32.,edge*81.));
  float fibres=family(edge+.017*(grain.r-.5),.32,3.22);
  float bright=smoothstep(.026,.173,light);
  float etch=mix(1.,(.53+fibres*1.41)*(.24+grain.a*1.38),bright);
  etch=mix(.62+.75*fray.a,etch,graven);
  return vec3(.0029,.0036,.0021)+ink*(.005+light*etch*(.51+fray.a));
}
// One long slanting stroke beside the other, all from the same wrist. The
// bearing wraps on the noise's own period, the strokes die out at the zenith.
vec2 slant(vec3 ray) {
  float turn=atan(ray.z,ray.x)*${(128/(2*Math.PI)).toFixed(5)};
  float rise=ray.y*26.;
  return vec2(turn,rise);
}
float strokes(vec2 q) {
  q.y+=.5*(noise4(q*vec2(1.,.5)).g-.5);
  vec2 s=vec2(q.x+q.y*.5,q.y-q.x);
  vec2 broad=vec2(s.x*2.,s.y*6.), fine=vec2(s.x*3.,s.y*16.);
  broad.y+=1.7*noise4(broad*vec2(1.,.25)).b;
  fine.y+=1.3*noise4(fine*vec2(1.,.25)).r;
  return .58*noise4(broad).a+.42*noise4(fine).r-.5;
}
${skyLight}
${engraved}
${domeGLSL}
vec3 oilLight(vec3 ray,vec3 horizon) {
  vec3 blue = mix(horizon,vec3(.048,.33,.97),smoothstep(-.05,.46,ray.y));
  blue+=vec3(.36,.30,.19)*exp(-13.*abs(ray.y))*uDay.x;
  blue=mix(blue,vec3(.008,.016,.069),1.-uDay.x);
  blue=mix(blue,evening(ray),uDay.y*smoothstep(-.02,.5,uDay.x));
  return blue;
}
vec3 oilSky(vec2 p, vec3 ray) {
  vec2 q = slant(ray);
  float paint = strokes(q)*(.05+.09*smoothstep(.0,.35,ray.y))*(1.-smoothstep(.72,.93,ray.y));
  vec2 drift=vec2(q.x+uTime*.0002,q.y*1.9);
  drift+=.9*(noise4(drift*vec2(1.,.5)).rg-.5);
  float fog=.46*noise4(drift).r+.29*noise4(drift*2.).g+.16*noise4(drift*5.).b+.09*noise4(drift*11.).r;
  fog=(fog-.07+.12*paint+.16*(noise4(q*vec2(1.,.6)).b-.5))*smoothstep(.0,.12,ray.y)*(1.-smoothstep(.45,.8,ray.y));
  vec3 blue=oilLight(ray,style==3 ? vec3(.59,.81,1.) : uHorizon);
  vec3 white = mix(vec3(.49,.47,.76),vec3(1.24,.96,.77),smoothstep(.58,.79,fog));
  white*=uAmbient*.61+vec3(.07,.06,.087)+uDay.x*.82;
  // Seen from above, the air below the rim has the colour of the distant sea.
  blue=mix(blue,uHorizon*vec3(.54,.74,1.),1.-smoothstep(-.06,-.005,ray.y));
  return mix(blue,white,.85*smoothstep(.57,.74,fog))*(1.+paint);
}
// High ice, combed by a wind of its own. It comes in sheaves with clear sky between.
float cirrus(vec3 ray) {
  float up=max(0.,ray.y);
  vec2 p=(uWorldEye.xz*.00004+ray.xz/(up+.34)*1.15)*mat2(.86,.51,-.51,.86);
  p.x+=uTime*.0000035;
  vec4 wide=airNoise(p*.9);
  p+=vec2(.7,1.1)*(wide.gb-.5);
  vec4 swirl=airNoise(p*vec2(1.3,1.9)+17.);
  p+=vec2(.18,.34)*(swirl.rg-.5);
  float sheaf=smoothstep(.50,.86,.6*wide.r+.4*swirl.b);
  float comb=.44*airNoise(p*vec2(1.9,4.3)).g+.28*airNoise(p*vec2(4.1,9.7)+swirl.rg).r+
    .18*airNoise(p*vec2(8.3,18.)+3.).b+.10*airNoise(p*vec2(17.,34.)+9.).a;
  return smoothstep(.36,.80,comb)*sheaf*smoothstep(.08,.42,up);
}
vec3 daySky(vec2 p, vec3 ray) {
  float hours=uDay.x, low=uDay.y*smoothstep(0.,.13,hours);
  vec3 c=skylight(ray,style==3 ? vec3(.59,.81,1.) : uHorizon);
  // The hand of the painter: broad, hardly mixed, never a line.
  vec2 hand=vec2(atan(ray.z,ray.x)*20.372,ray.y*17.);
  float dab=airNoise(hand*vec2(1.,3.1)+airNoise(hand*.5).rg*2.).b-.5;
  c*=1.+.045*dab*(1.-smoothstep(.7,.95,ray.y));
  float toSun=max(0.,dot(ray,uSolar));
  vec3 beam=mix(vec3(1.22,1.13,1.),vec3(1.42,.80,.40),low)*smoothstep(-.12,.10,uSolar.y);
  beam=mix(beam,vec3(1.05,.36,.27),smoothstep(.10,-.05,uSolar.y)*low);
  vec3 dome=skylight(vec3(0.,1.,0.),uHorizon), rim=skylight(normalize(vec3(ray.x,.03,ray.z)),uHorizon);

  float ice=cirrus(ray);
  vec3 iced=mix(rim,beam*.94,.62)*(.92+.5*pow(toSun,9.))+dome*.18;
  c=mix(c,iced,ice*mix(.62,.50,low));

  vec3 seen=normalize(ray+vec3(1.,.55,1.)*.0042*(airNoise(hand*vec2(9.,21.)).rgb-.5));
  vec4 heap=cumulus(seen,vec3(uWorldEye.x-uDrift.x,uWorldEye.y,uWorldEye.z-uDrift.y));
  float above=1.-smoothstep(1150.,1900.,uWorldEye.y);
  heap.a*=above*smoothstep(-.012,.012,ray.y);
  if(heap.a>.003) {
    float lit=heap.r, way=heap.b*heap.b*60000.;
    lit*=1.+.24*dab;
    vec3 shade=mix(dome*1.05+rim*.17,rim*.54+dome*.42,heap.g)*mix(vec3(.92,.92,1.02),vec3(1.04,.92,1.02),low);
    // Edges before the sun burn, the thick of the cloud stands dark against it.
    float silver=pow(toSun,14.)*(1.-heap.a*.85)*2.4+pow(toSun,3.)*.25;
    vec3 cloud=shade+beam*(1.05*smoothstep(.02,.85,lit)*(.85+silver));
    cloud=min(cloud,vec3(1.22))+.12*max(vec3(0.),cloud-1.22);
    cloud=mix(rim,cloud,exp(-way/mix(33000.,24000.,low)));
    c=mix(c,cloud,heap.a);
  }
  // Seen from above, the air below the rim has the colour of the distant sea.
  return mix(c,mix(uHorizon,rim,.5)*vec3(.62,.78,.98),1.-smoothstep(-.06,-.005,ray.y));
}
float oilShare(vec3 p) {
  float city=1.-smoothstep(700.,1900.,distance(p.xz,vec2(1090.,1560.)));
  return max(city,smoothstep(2600.,6000.,p.y));
}
vec3 lastLight(vec2 p, vec3 ray) {
  vec2 q = vec2(p.x,(ray.y-.065)*11.)*vec2(4.,1.6);
  q.x += .00013*uTime;
  q.y -= .08*q.x+noise4(q*.39).r*.62;
  q += .42*(noise4(q*1.4).rg-.5)+.13*(noise4(q*3.91).ba-.5);
  float paint = noise4(vec2(q.x,q.y-q.x*1.5)*vec2(15.,7.)).b;
  float clouds = storm(q)+.146*(paint-.5);
  vec3 sun = uLayer==0 ? normalize(vec3(.48,.061,-1.)) : uSolar;
  float d = length(ray-sun);
  float rim = exp(-abs(ray.y-.043)*18.);
  vec3 upper = mix(vec3(.009,.006,.018),uAmbient*.48,smoothstep(.22,.77,clouds));
  upper+=vec3(.31,.067,.028)*smoothstep(.34,.75,1.-clouds)*exp(-2.7*abs(ray.y));
  vec3 light = vec3(1.51,.23,.061)*rim + vec3(1.95,.62,.087)*exp(-8.*d);
  float opening = smoothstep(.41,.79,.88-clouds+rim*.28);
  return upper + light*(opening*opening+.12*rim) + vec3(3.,1.24,.27)*exp(-length((ray-sun)*vec3(2.,18.,2.))*9.);
}
${night}
vec3 beyond(vec3 ray,float west) {
  vec3 sky=constellations(ray,0.,1.);
  float w=storm(ray.xy*5.3+ray.z*vec2(-3.,4.));
  float band=exp(-7.*abs(ray.y+.24*ray.z+.51*w-.16));
  sky+=vec3(.082,.128,.29)*w*band;
  sky+=vec3(.13,.077,.088)*w*w*w*band;
  float h=exp(-5.*abs(ray.y));
  return sky+west*h*(.36+.64*w)*vec3(.093,.128,.198);
}

// The share of dark country under the clouds that a ray meets. They hang over it while the
// ground there is still ahead. The roof of the wood is no weather.
uniform sampler2D uRegionMap;
float gathering(vec3 ray) {
  vec2 over=uWorldEye.xz+normalize(ray.xz+1.e-5)*min(3400.,450./max(.04,ray.y)*length(ray.xz));
  float sum=0.;
  for(int i=0;i<8;i++) {
    float turn=2.4*float(i);
    vec2 at=over+520.*sqrt((float(i)+.5)*.125)*vec2(cos(turn),sin(turn));
    float w=clamp((128.-255.*textureLod(uRegionMap,at/vec2(40960.,28672.)+.5,0.).a)/127.,0.,1.);
    sum+=w*smoothstep(420.,520.,distance(at,vec2(${wood[0]},${wood[2]})));
  }
  return sum*.125*(1.-smoothstep(390.,1750.,uWorldEye.y));
}
// Whole turns of the noise, so that the bank closes in the west as well.
float heaped(float turn,float up) {
  vec2 q=vec2(turn*20.372,up*24.);
  q+=.8*(airNoise(q).gb-.5);
  float wide=.5+.28*sin(3.*turn+1.+up*5.)+.22*sin(8.*turn+2.-up*7.);
  return .30*wide+.36*airNoise(q).r+.22*airNoise(q*2.).b+.12*airNoise(q*4.).g;
}
// A weather front from outside: heaped at the lip, combed by falling rain below, and
// the farther it stands the more of the bright air lies before it.
vec3 squall(vec3 ray) {
  float turn=atan(ray.z,ray.x), up=max(0.,ray.y);
  float heaps=heaped(turn,up), rain=airNoise(vec2(turn*40.744+up*9.,up*3.)).g;
  float value=mix(.52+.62*(rain-.5),.30+1.05*heaps,smoothstep(.02,.16,up));
  vec3 rim=twilight(vec3(ray.x,.03,ray.z),uHorizon);
  vec3 cloud=mix(vec3(grey3(rim)),rim,.35)*vec3(.245,.275,.335)*(.42+value);
  float way=min(3400.,450./max(.04,up));
  return mix(rim*vec3(.62,.74,.90),cloud,exp(-way/7600.));
}
vec3 worldSky(vec2 p,vec3 ray) {
  if (uLayer==2) return vec3(.0012,.0014,.0014);
  if (uLayer==3) return vec3(.001,.002,.004)*exp(-1.2*abs(ray.y));
  if (uLayer==5) return beyond(ray,0.);
  float sun=max(0.,dot(ray,uSolar));
  if (uLayer==4) return vec3(.002,.001,.003)+vec3(1.,.77,.47)*(smoothstep(.999,.9994,sun)+.085*pow(sun,32.));
  if (uClimate.w>0.) return uHorizon;
  float polar=uClimate.x, west=uClimate.z;
  // No star shines through the clouds of the sentinels. Behind the range the
  // deck stays back in the south and the night opens over it.
  float past=uLayer==1 ? smoothstep(7800.,9300.,-uWorldEye.z) : 0.;
  float deck=smoothstep(-.35,.45,ray.z)*(1.-smoothstep(-.05,.36,ray.y))*(1.-smoothstep(8900.,10700.,-uWorldEye.z));
  // The deck tears. Stars stand only in the rents, never on the cloud.
  float rent=past*(1.-deck)*1.24-.12-storm(ray.xy*3.1+ray.z*vec2(2.3,-1.9));
  float north=max(smoothstep(0.,.95,polar),smoothstep(-.035,.035,rent));
  float carved=uRealm.x;
  float grim=0.,front=0.;
  if(uLayer==1 && carved<1.) {
    // First the summer clouds lose their colour, then the banks close over them.
    float gathered=gathering(ray), near=max(carved,gathered);
    grim=smoothstep(0.,.45,near);
    // The knife cuts only the clouds overhead. From the bright side they are a wall of rain.
    float own=smoothstep(.35,.95,carved);
    front=smoothstep(.06,.62,gathered+.42*smoothstep(0.,.3,gathered)*(heaped(atan(ray.z,ray.x),max(0.,ray.y))-.5))*(1.-own);
    carved=max(smoothstep(.6,1.,carved),own*smoothstep(-.24,.24,1.6*near-.38*(1.-near)-storm(p*1.7+uTime*.0000043)));
  }
  // Seen from the night the lands of men sink into black below their stars.
  float sunk=uLayer==1 ? smoothstep(8300.,10300.,-uWorldEye.z)*smoothstep(-.12,.42,ray.z)*
    (1.-smoothstep(-.05,.13,ray.y)) : 0.;
  if (north>=1.) {
    vec3 sky=constellations(ray,1.,0.);
    return moonFace(sky,ray,normalize(vec3(-.39,.215,-1.)),.151,2.21,1.)*(1.-sunk);
  }
  vec3 c=vec3(0.);
  if (carved<1.) {
    float hours=uDay.x;
    // The knife keeps its own sky over the oil lands and hands over along the coast.
    float knife=oilShare(uWorldEye);
    c=knife<1. ? daySky(p,ray) : vec3(0.);
    if(knife>0.) c=mix(c,oilSky(p,ray),knife);
    float overcast=uRealm.z;
    if(overcast>0.) c=mix(c,lastLight(p,ray),overcast*(.36+.64*uDay.y)*smoothstep(.1,.64,hours));
    c+=uDirect*(mix(.30,.54,knife)*pow(sun,12.)+mix(.34,.71,knife)*pow(sun,mix(420.,212.,knife))+smoothstep(.9993,.9997,sun)*1.52);
    if(hours<1.) {
      vec3 axis=uMoon;
      vec3 night=constellations(ray,0.,0.)+nightAir(ray.y);
      night=moonFace(night,ray,axis,.049,6.2831853*uDay.z,0.);
      c=mix(night,c,smoothstep(.0,mix(.20,.85,knife),hours));
    }
    if (west>0.) c=mix(c,beyond(ray,1.),west);
    c=mix(c,grey3(c)*vec3(.37,.41,.47),.92*grim);
    if(front>0.) c=mix(c,squall(ray),front);
  }
  if (carved>0.) {
    float lime=smoothstep(4720.,6350.,-uWorldEye.z);
    // The green reaches farther south than the brooding, but not to Leng.
    float green=max(lime,smoothstep(5200.,5450.,-uWorldEye.z)*(1.-smoothstep(1500.,2600.,uWorldEye.x)));
    vec3 ink=mix(vec3(.51,.6,.62),vec3(.47,.88,.18),green*.93);
    vec3 cloud=engravedSky(ray,ink,.12+.88*engraved(uWorldEye,uLayer));
    // The clouds over the watchers brood until they kindle.
    float flare=smoothstep(.07,.33,uHorizon.g-uHorizon.r);
    cloud*=mix(1.,.3+1.15*flare,lime);
    cloud*=mix(1.,.16,smoothstep(7700.,9900.,-uWorldEye.z));
    c=mix(c,cloud,carved);
  }
  if (north>0.) {
    vec3 sky=constellations(ray,north,0.);
    c=mix(c,moonFace(sky,ray,normalize(vec3(-.39,.215,-1.)),.151,2.21,1.),north);
  }
  c*=1.-sunk;
  // From the south the border stands up as a wall of cloud and dark.
  if (uLayer==1 && ray.z<-.001 && uWorldEye.z> -8100. && carved<1.) {
    float t=(-8100.-uWorldEye.z)/ray.z;
    float wall=(1.-smoothstep(1900.,6900.,uWorldEye.y+t*ray.y+900.*storm(vec2(ray.x/ray.z*3.1,ray.y/ray.z*7.))))*
      (1.-smoothstep(3400.,8600.,t));
    c=mix(c,vec3(.0018,.0024,.0052),wall);
  }
  // Three real seconds once every third evening. The city has no parallax.
  float mirage=1.-smoothstep(18.,45.,abs(mod(uTime,259200.)-63810.));
  if (mirage>0. && uWorldEye.y>900. && ray.x<-.9 && uLayer==1 && north<.1) {
    float tower=starSeed(vec3(floor(ray.z*280.),2.,1.)).x;
    float skyline=.011+.012*(1.-abs(ray.z)*5.)+.045*pow(tower,5.);
    c+=vec3(1.,.42,.12)*mirage*smoothstep(0.,.017,ray.y)*step(ray.y,skyline)*step(abs(ray.z),.19);
  }
  return mix(c,vec3(.001,.004,.002),uClimate.y);
}
uniform highp sampler2D uSeen;
uniform vec3 uDim;
void main() {
  // Land behind a wall is cut away. A crack in that wall would let the bright sky through.
  ivec2 at=ivec2(gl_FragCoord.xy), last=textureSize(uSeen,0)-1;
  if(texelFetch(uSeen,at,0).r>0. &&
     texelFetch(uSeen,max(at-ivec2(1,0),ivec2(0)),0).r>0. && texelFetch(uSeen,min(at+ivec2(1,0),last),0).r>0. &&
     texelFetch(uSeen,max(at-ivec2(0,1),ivec2(0)),0).r>0. && texelFetch(uSeen,min(at+ivec2(0,1),last),0).r>0.) {
    frag=vec4(.12*uDim,0.);
    return;
  }
  vec3 ray = worldRay();
  vec2 p = ray.xz/(1. + .86*ray.y);
  vec3 c;
  if (uLayer!=0) c=worldSky(p,ray);
  else if (style==0) c=engravedSky(ray,uHorizon,1.);
  else if (style==1) c=mix(daySky(p,ray),oilSky(p,ray),oilShare(uWorldEye));
  else if (style==2) c=lastLight(p,ray);
  else c=mix(engravedSky(ray,uHorizon,1.),daySky(p,ray),border(eyeX+ray.x*220.));
  // Background contributes no foreground coverage under a transparent bank.
  frag=vec4(c,0.);
}
`
