import { cuts } from '../../render/realms/engraving.ts'
import { night } from '../../render/realms/night.ts'
import { banks, origin, west } from './range.ts'

export const heavens=`
  const float period=.32;
  ${cuts}
  vec4 noise4(vec2 p){return texture(uNoise,p/128.);}
  float storm(vec2 p){
    return .45*noise4(p).r+.27*noise4(p*2.15).g+.16*noise4(p*4.6).b+
      .08*noise4(p*10.).r+.04*noise4(p*23.).g;
  }
  ${night}
  // One grain of the noise is as wide as a hand held out. Read straight it has a crease
  // at every grain, and what is bent by it folds there.
  vec4 calm(vec2 p){
    vec2 i=floor(p),f=p-i;
    f=f*f*f*(f*(f*6.-15.)+10.);
    return textureLod(uNoise,(i+f+.5)/128.,0.);
  }
  float smoke(vec2 p){
    return .45*calm(p).r+.27*calm(p*2.15).g+.16*calm(p*4.6).b+
      .08*noise4(p*10.).r+.04*noise4(p*23.).g;
  }
  vec3 aether(vec3 ray) {
    vec4 seed=calm(ray.xy*4.5+ray.z*2.4);
    vec2 q=ray.zy*vec2(8.,13.)+ray.x*vec2(2.,-.8)+seed.xy*1.15;
    float dust=smoke(q+.85*calm(q*1.7).ga);
    float mist=smoke(q*3.13+calm(ray.xy*10.).ba);
    float arm=exp(-12.*abs(.74*ray.y-.51*ray.z+.28*ray.x+.38+.46*(dust-.5)));
    float spur=exp(-9.*abs(.16*ray.z+.46*ray.y+.78*ray.x+.44*(mist-.5)));
    float cloud=arm+.4*spur;
    float light=cloud*(.052+pow(dust,3.)*4.)*(.29+mist*mist*2.);
    vec3 gas=mix(vec3(.037,.086,.245),vec3(.29,.215,.3),smoothstep(.49,.84,dust));
    vec3 sky=vec3(.0004,.0008,.003)+gas*light;
    float density=.039+.39*cloud+.105*mist*mist;
    float small=stars(ray*271.,density,.14)+stars(ray*148.,density,.119);
    float big=stars(ray*58.,.064+.21*cloud,.081);
    vec3 white=mix(vec3(.59,.76,1.),vec3(1.,.86,.67),seed.a);
    return sky+white*(.87*small+4.6*big);
  }
`

export const torrent=`
  // Metres in the direction of flow. At constant horizontal speed the
  // accelerating vertical component stretches the same filament downhill.
  vec3 pour(float run,float across,float t,float depth,vec3 ray){
    vec2 q=vec2(across,run-t*29.);
    vec4 streak=noise4(q/vec2(41.,104.));
    vec4 fold=noise4(q/vec2(8.1,34.)+streak.rg*2.3);
    vec2 thread=q+vec2(2.*streak.r+.92*fold.r+.9*sin(.043*run+streak.b),8.*fold.g);
    vec4 strand=noise4(thread/vec2(1.55,12.)+fold.xy*.68);
    vec4 drop=noise4(thread/vec2(.42,2.35)+strand.ga*.89);
    vec4 fleck=noise4(thread/vec2(.15,.41)+drop.ba*1.38);
    float clots=smoothstep(.55,.81,.32*strand.b+.29*fold.r+.24*drop.b+.15*fleck.b);
    float jet=.45*fold.g+.24*streak.b+.31*strand.g;
    float lacy=smoothstep(.46,.78,jet+.33*(drop.r-.5)+.27*(fleck.g-.5));
    float bite=family(thread.x+.13*strand.r+.068*drop.r,.06+.31*lacy,5.8);
    float edge=smoothstep(.37,.8,jet)*(.24+1.13*fold.b)+clots*.79;
    float rush=smoothstep(-25.,56.,run);
    vec3 deep=vec3(.002,.006,.014), pale=vec3(.76,.875,1.);
    float glass=.039+smoothstep(.31,.87,jet)*.43+.41*clots;
    vec3 foam=(.32*lacy+.79*clots+.17*bite)*pale;
    vec3 fall=mix(deep,vec3(.15,.29,.43),edge)*(.35+glass)+foam*(.19+.92*edge);
    vec3 lip=vec3(.13,.21,.25)*glass+foam*(.24+.81*glass);
    vec3 water=mix(lip,fall,rush);
    water+=pale*.26*smoothstep(.26,.88,jet)*exp(-.045*abs(run-12.));
    // The roller breaks as it goes over: a crest of foam that swells and thins along the
    // brink and is torn into the threads of the fall.
    float swell=noise4(vec2(across*.011,t*.05)).r+.5*noise4(vec2(across*.043+3.,t*.09)).g;
    float crest=smoothstep(-34.-26.*swell,2.,run)*(1.-smoothstep(4.,30.+70.*swell*fold.g,run));
    float torn=smoothstep(.86-.42*crest*swell,1.02-.30*crest*swell,.42*strand.b+.36*drop.r+.30*fold.a+.22*fleck.g);
    water=mix(water,pale*(.42+.5*drop.g+.25*fleck.b),crest*torn*.82);
    if(depth<1.) return water;
    float fade=smoothstep(0.,1.,depth/(88.+650.*jet*jet+1400.*clots+510.*streak.g));
    return mix(water,aether(ray),fade);
  }

  float race(vec2 p,float t,float d){
    float x=p.x- ${west};
    vec2 q=vec2(x*(1.+.00031*x)+t*21.,p.y);
    vec4 roll=noise4(q/vec2(42.,12.));
    vec4 curl=noise4(q/vec2(9.,2.84)+1.65*roll.rg);
    vec4 eddy=noise4(q/vec2(2.3,.71)+2.34*curl.ba);
    vec4 drips=noise4(q/vec2(.61,.23)+eddy.rg*1.4);
    vec4 dust=noise4(q/vec2(.21,.091)+drips.ag*1.4);
    float film=roll.b*.3+curl.r*.25+eddy.g*.21+drips.b*.24;
    float froth=smoothstep(.61,.82,film+.18*(dust.g-.5))*(.19+.85*drips.g);
    vec2 nearFoot=vec2(300.);
    float whirl=300.;
    ${banks.map(([x,z,r])=>`{
      vec2 v=p-vec2(${x}.,${z}.);
      float dist=length(v)-${(r*3.45).toFixed(2)};
      if(dist<whirl){ whirl=dist; nearFoot=v; }
    }`).join('\n')}
    float ring=whirl+9.*roll.r+3.*curl.b+1.7*eddy.b;
    float line=sin(.54*ring+t*3.+atan(nearFoot.x,nearFoot.y)*4.);
    float surge=exp(-abs(ring)*.037)*(.13+.38*eddy.r+.25*line)*(.52+.98*drips.g);
    return (surge+froth)*(1.-smoothstep(630.,1540.,d));
  }

  vec4 banksOfMist(vec3 ray,float d,float y,float approach,float t,bool stone){
    vec2 drift=uWorldEye.xz*.00124+vec2(.023,.007)*t;
    vec2 q=ray.zy*vec2(7.,11.)+ray.x*vec2(1.2,1.1)+drift;
    vec4 n=noise4(q)+noise4(ray.xy*6.+drift.yx)*.5;
    float fluff=storm(q*1.65+1.15*n.ar);
    float chop=storm(q*6.5+1.7*n.bg);
    float dark=smoothstep(.18,.64,ray.y+.39*fluff);
    float glow=pow(max(.0,dot(ray,normalize(vec3(-.86,.12,.49)))),15.);
    vec3 cloud=mix(vec3(.154,.19,.25),vec3(.017,.022,.044),dark)*(.12+1.39*fluff);
    cloud+=vec3(.52,.28,.14)*glow*smoothstep(.24,.89,fluff);
    float sea=exp(-abs(ray.y+.013)*15.);
    cloud+=vec3(.15,.176,.21)*sea*(.14+fluff);
    float stria=family(q.y+.48*q.x+.63*fluff+.17*chop,.14,5.8);
    cloud*=.62+.38*chop+.21*stria;

    // Follow the line of sight through the cloud deck. Even from above
    // the last visible ledges disappear inside the same moving cloud.
    vec3 span=vec3(2320.,318.,1660.);
    vec3 o=(uWorldEye-vec3(${origin[0]}.,527.,${origin[2]}))/span;
    vec3 v=ray/span;
    vec3 h=abs(o+v*clamp(-dot(o,v)/dot(v,v),0.,d));
    h*=h; h*=h;
    float shell=pow(dot(h,h),.125);
    float roof=1.-smoothstep(.8,1.17,shell+.32*(fluff-.5)+.18*(chop-.5));
    vec2 along=ray.xz/span.xz;
    float nearest=clamp(-dot(o.xz,along)/max(dot(along,along),1.e-11),min(1060.,d),d);
    vec2 ground=abs(o.xz+along*nearest);
    float breadth=1.-smoothstep(.57,.94,max(ground.x,ground.y));
    breadth*=1.-smoothstep(55.,330.,abs(uWorldEye.y+ray.y*nearest));
    breadth*=1.-smoothstep(470.,1480.,uWorldEye.y);
    float layer=1.-smoothstep(-4.,64.,y+87.*(fluff-.5));
    // From high above it is a torn deck over the pillars, thick where they stand.
    float high=smoothstep(700.,2400.,uWorldEye.y);
    if(high>0.) {
      vec2 g=(uWorldEye.xz+ray.xz*((uWorldEye.y-320.)/max(.05,-ray.y)))+vec2(-9.,3.)*t;
      vec4 wide=calm(g/730.), mid=calm(g/260.+1.4*wide.rg), fine=calm(g/87.+mid.ba);
      float deck=.44*wide.b+.30*mid.r+.18*fine.g+.08*calm(g/31.).r;
      roof=mix(roof,smoothstep(.36,.80,deck+.42*(roof-.62))*.52*roof,high);
      cloud=mix(cloud,mix(vec3(.042,.056,.094),vec3(.20,.245,.32),smoothstep(.36,.68,deck+.4*(mid.g-.5)))*(.7+.5*fine.r),high);
    }
    // Stone is no cloud. It goes pale at the foot, dark above, and at last is the cloud itself.
    if(stone) {
      vec3 air=mix(vec3(.012,.016,.028),vec3(.115,.143,.185),exp(-max(0.,y)*.011))*(.62+.76*fluff);
      float gone=max(smoothstep(170.,455.,y+150.*(fluff-.5)),high);
      float veil=1.-exp(-max(0.,d-70.)/1150.);
      // From above the deck is thin, and the stone under it is no lighter than the sea.
      cloud=mix(cloud,mix(vec3(.02,.06,.16),cloud,roof),high);
      return vec4(mix(air,cloud,gone),max(max(veil*(1.-high),gone),roof*smoothstep(8.,132.,d)*smoothstep(90.,360.,y)));
    }
    float range=d*(.65+.73*fluff+.27*layer);
    float bank=smoothstep(90.,1420.,range)+(.17+.21*layer)*smoothstep(42.,560.,range);
    return vec4(cloud,max(roof*smoothstep(8.,132.,d),max(approach,breadth)*min(bank,1.)));
  }
`
