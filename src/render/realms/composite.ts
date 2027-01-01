import { stableId } from '../../core/random.ts'
import { weatherGLSL } from '../clouds/weather.ts'
import { octGLSL } from '../shaders.ts'
import { cuts } from './engraving.ts'
import { engraved, front } from './country.ts'
import { skyLight } from './sky.ts'

// The onyx of Celephais. The quays outside the walls are pale and dull.
const floors = ['celephais/terraces','celephais/onyx','celephais-east/terraces','celephais-orchards/terraces','celephais-gardens/terraces']
const levels = [23,35,44,65,87]

export const composite = `
uniform highp usampler2D ids;
uniform highp sampler2D distances, vectors, image;
uniform vec2 uResolution;
uniform bool singleSample;
uniform vec3 paper;
uniform float uHazeDistance,uTime;
uniform int uLayer;
uniform vec3 uWorldEye,uRealm,uHorizon,uDirect,uSun;
uniform vec4 uClimate;
uniform sampler2D uRegionMap,uNoise;
uniform vec3 uDay;
${octGLSL}
${front}
${engraved}
${skyLight}
${weatherGLSL}
uniform highp sampler2D uHeights;
const float period=.32;
${cuts}
// Apply the air once, including to sites with their own rock and sand shaders.
vec3 weather(vec3 c,float w,float d,vec3 dir,vec3 n) {
  vec3 p=uWorldEye+d*dir;
  float shadow=smoothstep(.0,.47,w)*(1.-smoothstep(.56,1.,w));
  float value=dot(c,vec3(.23,.68,.09));
  if (shadow>0.) {
    vec2 drift=vec2(p.x+.71*p.z,p.z-.44*p.x);
    vec4 rain=texture(uNoise,drift*vec2(.012,.004)/vec2(textureSize(uNoise,0)));
    float penumbra=.38+.62*smoothstep(.21,.74,rain.r+.29*rain.a-.145);
    c=mix(c,mix(c,vec3(.74,.86,1.)*value,.78)*.36,shadow*penumbra);
  }
  float reach=smoothstep(480.,2550.,d);
  float change=printShare(w)-uRealm.x;
  float amount=abs(change)*reach*(1.-.38*max(0.,-dir.y));
  // The day of the south ends at the watchers. From far off the air between
  // still turns them blue, as the wall of cloud in the sky fades too.
  if (change>0.) amount*=1.-smoothstep(6500.,7500.,-p.z)*(1.-smoothstep(3400.,8600.,d));
  if (amount==0.) return c;
  float distanceFade=exp(-d/uHazeDistance);
  float sun=max(0.,dot(n,uSun));
  float light=pow(max(0.,dot(dir,uSun)),5.);
  float high=smoothstep(150.,1280.,p.y);
  vec2 wall=vec2(p.x+.34*p.z,p.y-.13*p.z);
  vec4 layer=texture(uNoise,wall*vec2(.008,.017)/vec2(textureSize(uNoise,0)));
  vec3 south=uHorizon*vec3(.36,.58,.94)*(1.-.81*distanceFade);
  south*=.75+.28*n.y+.089*high+.12*(layer.g-.5);
  south+=uDirect*vec3(.95,.74,.44)*(.048*light+.61*sun*sun*distanceFade*(.16+.84*high)*(.48+layer.r));
  south+=uHorizon*(.042+.28*distanceFade)*min(.95,value);
  if (change>0.) {
    float stroke=family(wall.y+.39*wall.x+layer.g*48.,.29,4.4);
    south*=.79+.25*layer.r+.18*stroke;
    return mix(c,south,amount*.89);
  }
  float relief=clamp(.14+.47*max(0.,n.y)+.39*layer.b,0.,1.);
  float lines=family(wall.y+layer.g*32.,.054+.23*relief,3.92);
  vec3 glow=vec3(.71,.76,.66)*(.006+.19*min(.49,value)+.012*layer.b+
    lines*.17*relief*relief+.039*high*max(0.,dot(n,vec3(-.82,.38,.43))));
  return mix(c,glow*(1.-uClimate.x),amount);
}
// Clouds draw their shadows over the open country.
vec3 broken(vec3 c,vec3 p,float d) {
  float day=smoothstep(.03,.22,uSolar.y)*(1.-uRealm.x)*(1.-uClimate.x)*(1.-uClimate.z)*(1.-oiled(p,uLayer))*exp(-d/15000.);
  if(day<=0.) return c;
  vec2 q=p.xz-uDrift+uSolar.xz/max(uSolar.y,.22)*(1450.-p.y);
  float shade=smoothstep(.22,.80,weather(q));
  return c*mix(vec3(1.),vec3(.50,.56,.68),.72*day*shade);
}
vec2 wetland(vec2 p) {
  vec2 q=(p+vec2(20480.,14336.))/8.-.5, f=fract(q);
  ivec2 k=ivec2(floor(q));
  vec2 s=vec2(0.);
  for(int i=0;i<4;i++) {
    ivec2 o=ivec2(i&1,i>>1);
    vec4 b=round(texelFetch(uHeights,clamp(k+o,ivec2(0),ivec2(5119,3583)),0)*255.);
    vec2 w=mix(1.-f,f,vec2(o));
    s+=w.x*w.y*vec2(dot(b.xy,vec2(.125,32.))-3000.,mod(floor(b.z/16.),8.)/7.);
  }
  return s;
}
// The far ranges turn blue one behind the other. Air lies thick in the valleys, and
// before the sun has warmed them the wet meadows and the rivers smoke.
vec3 distant(vec3 c,vec3 p,vec3 dir,float d) {
  float open=(1.-uRealm.x)*(1.-uClimate.x)*(1.-uClimate.z)*(1.-.7*oiled(uWorldEye,uLayer));
  if(open<=0. || uDay.x<=.02) return c;
  float low=uDay.y*smoothstep(0.,.13,uDay.x), toSun=max(0.,dot(dir,uSolar));
  vec3 rim=skylight(normalize(vec3(dir.x,.035,dir.z)),uHorizon);
  float fall=dir.y*d/380., thick=exp(-max(0.,uWorldEye.y)/380.)*(abs(fall)<.001 ? 1. : (1.-exp(-fall))/fall);
  float tau=open*d*(thick*mix(.000105,.000165,low)+.000012);
  vec3 through=exp(-tau*vec3(.72,1.,1.42));
  vec3 air=mix(rim*mix(vec3(.60,.76,.98),vec3(.78,.76,.90),low),rim*vec3(1.12,1.02,.90),pow(toSun,3.)*.8);
  c=c*through+air*(1.-through);
  float early=smoothstep(-.14,.05,uSolar.y)*(1.-smoothstep(.30,.72,uSolar.y))*mix(.30,1.,smoothstep(-.1,.4,uSolar.x));
  if(early>0. && d>25.) {
    vec2 land=wetland(p.xz);
    float above=max(0.,p.y-max(0.,land.x)), patchy=airNoise(p.xz/170.+uTime*.00004).r*.6+airNoise(p.xz/53.-uTime*.00007).g*.4;
    float mist=early*open*smoothstep(.45,.95,land.y+.25*(patchy-.5))*exp(-above/7.)*smoothstep(25.,420.,d)*smoothstep(.15,.7,patchy+.2);
    mist*=1.-smoothstep(180.,320.,land.x);
    c=mix(c,rim*mix(vec3(.92,.94,.98),vec3(1.14,1.02,.88),toSun*toSun),.72*mist);
  }
  return c;
}
// Polished stone gives back whatever is already painted above it.
vec3 polish(vec3 c,vec3 ray,vec3 direction,float z,vec3 world,uint id) {
  if(${floors.map(name=>`id!=${stableId(name)}u`).join(' && ')}) return c;
  // Water stands in a few hollows, the rest is walked dull.
  float pool=smoothstep(.60,.70,.75*texture(uNoise,world.xz*.13/128.).r+.25*texture(uNoise,world.xz*.61/128.).g);
  if(pool==0.) return c;
  vec4 worn=texture(uNoise,world.xz*vec2(1.3,4.7)/128.);
  vec3 r=reflect(direction,normalize(vec3(.0035*(worn.r-.5),1.,.0035*(worn.g-.5))));
  vec3 way=r*mat3(cameraWorld), from=ray*(z/-ray.z);
  vec2 scale=.5/vec2(uInvProjection[0].x,uInvProjection[1].y);
  vec3 above=mix(uHorizon*.8,vec3(.035,.17,.62)*uDay.x+uHorizon*.06,smoothstep(.02,.5,r.y));
  above+=uDirect*2.2*smoothstep(.0,.1,uSun.y)*pow(max(0.,dot(r,uSun)),90.);
  float t=.35*(.85+.3*worn.b);
  for(int i=0;i<18;i++) {
    vec3 s=from+way*t;
    if(s.z>-.2) break;
    vec2 uv=.5-scale*s.xy/s.z;
    if(any(lessThan(uv,vec2(0.))) || any(greaterThan(uv,vec2(1.)))) break;
    float d=texture(distances,uv).r, behind=-s.z-d;
    if(d>0. && behind>0. && behind<.5+.42*t) {
      vec2 rim=smoothstep(vec2(0.),vec2(.06),uv)*smoothstep(vec2(0.),vec2(.06),1.-uv);
      // The polish draws a picture out downwards, the farther the longer.
      float smear=min(.05,.012+.0016*t);
      vec3 seen=vec3(0.);
      for(int k=0;k<5;k++) seen+=texture(image,uv+vec2(0.,(float(k)-2.+worn.b)*smear*.5)).rgb;
      above=mix(above,seen*.2,rim.x*rim.y);
      break;
    }
    t*=1.36;
  }
  float mirror=pool*(.10+.55*pow(1.-max(0.,-direction.y),2.4));
  return c*(1.-.45*mirror)+above*mirror*(.6+.8*worn.a);
}
void main() {
  vec3 ray = fromDepth(vUv,.5);
  float east = (mat3(cameraWorld)*ray).x;
  vec2 px = 1./uResolution;
  vec4 painted = texture(image,vUv);
  vec3 c = painted.rgb;
  uint object=texture(ids,vUv).r;
  bool water=${['ocean','rivers','oil','pools','brink'].map(name=>`object==${stableId('world/'+name)}u`).join('||')};
  // The route dome and distant lunar port are backdrops. Projecting their depth
  // onto the surface map paints the borders of lands across the stars.
  bool backdrop=object==${stableId('traveller/firmament')}u || object==${stableId('traveller/grey-port')}u;
  float z = uLayer==1 && backdrop ? 0. : texture(distances,vUv).r;
  vec4 data = texture(vectors,vUv);
  vec3 normal = octDecode(data.xy);
  float oil = style==0 ? 0. : style==3 ? border(eyeX+east*(z>0. ? z/-ray.z : 220./length(ray))) : 1.;
  vec3 direction=mat3(cameraWorld)*normalize(ray);
  float depth=z>0.? z*length(ray)/-ray.z : 60000.;
  float glaze=style==2 ? 1. : 0.;
  float carved=0.;
  float high=aerial(uWorldEye.y,uRealm.x);
  if (uLayer>0) {
    oil=1.-uRealm.x;
    glaze=uRealm.z;
    if(uLayer==1 && z>0.) {
      vec2 p=uWorldEye.xz+depth*direction.xz;
      float a=texture(uRegionMap,p/vec2(40960.,28672.)+.5).a;
      float w=clamp((255.*a-128.)/127.,-1.,1.);
      carved=max(0.,-w);
      oil=1.-printShare(carved)*(1.-high);
      glaze=max(0.,w);
    }
  }
  if (!water && oil<1. && z>0.) {
    float edge = 0.;
    uint id = texture(ids,vUv).r;
    float crease = 0.;
    // Project onto the surface normal. At grazing incidence the depth
    // gradient of a flat plain can be larger than a cliff's.
    float facing = abs(dot(normal,normalize(ray)));
    for(int i=0; i<4; ++i) {
      vec2 t = vUv + px*vec2(i==0 ? 1 : i==1 ? -1 : 0,i==2 ? 1 : i==3 ? -1 : 0);
      float d = texture(distances,t).r;
      float delta = d==0. ? 1. : (d-z)/z*facing;
      float change=texture(ids,t).r!=id ? .55*smoothstep(.002,.012,abs(delta)) : 0.;
      edge+=max(smoothstep(.006,.039,delta),change);
      crease+=smoothstep(.065,.52,1.-dot(normal,octDecode(texture(vectors,t).xy)));
    }
    // A one-pixel run receives one vote. Taper its ends and suppress
    // isolated, subpixel facets surrounded on all four sides.
    edge=smoothstep(.0,1.4,edge)*(1.-.84*smoothstep(1.7,4.,edge));
    crease=smoothstep(.1,1.65,crease)*(1.-smoothstep(2.,4.,crease));
    float face = dot(mat3(cameraWorld)*normal,vec3(.45,.81,.37));
    float cut = uRenderScale*max(edge,.29*crease);
    // An edge takes its light from the rock beside it. Black stays uncut.
    float lit = smoothstep(.0,.021,max(c.r,max(c.g,c.b)));
    vec3 rim = mix(vec3(.001),paper*.29*(.14+.86*lit),smoothstep(.12,.92,face));
    // The outline belongs to the woodcut. Real dark matter keeps a trace of it.
    float print=uLayer==0 ? 1. : engraved(uWorldEye+depth*direction,uLayer);
    c = mix(c,rim,cut*(1.-oil)*mix(.10,.83,print)*exp(-z/uHazeDistance));
  }
  if (!water && oil>0. && z>0.) {
    vec3 f = octDecode(data.zw);
    vec2 scale = vec2(uInvProjection[0].x,uInvProjection[1].y);
    vec2 dir = normalize((f.xy-f.z*ray.xy/ray.z)*uResolution/scale);
    float radius = 1.24+.56*glaze;
    vec2 stepUV = dir*px*radius*uRenderScale;
    vec3 smear = texture(image,vUv+stepUV).rgb+texture(image,vUv-stepUV).rgb;
    // Only thick paint runs along its stroke. Elsewhere the smear would cost the grain.
    float thick=uLayer==0 ? 1. : oiled(uWorldEye+depth*direction,uLayer);
    c = mix(c,.5*smear,oil*mix(.05,.24,thick));
  }
  if (singleSample || glaze>0.) {
    vec2 d = vec2(.8,.45)*px;
    vec3 soft = .5*(texture(image,vUv+d).rgb+texture(image,vUv-d).rgb);
    float farEdge = smoothstep(.12,1.,z/uHazeDistance);
    c = mix(c,soft,singleSample ? .31 : farEdge*.65*glaze);
  }
  if (z>0. && depth<340.) {
    vec3 n=mat3(cameraWorld)*normal, at=depth*direction, world=uWorldEye+at;
    float clear=exp(-depth/uHazeDistance);
    float level=world.y;
    if(n.y>.97 && (${levels.map(y=>`abs(level-${y.toFixed(1)})<.09`).join('||')}))
      c=mix(c,polish(c,ray,direction,z,world,texture(ids,vUv).r),clear);
  }
  if (!water && uLayer==1 && z>0. && uClimate.w==0.)
    c=mix(weather(c,carved,depth,direction,mat3(cameraWorld)*normal),c,high);
  if (uLayer==1 && z>0. && uClimate.w==0. && uClimate.y<1.) {
    vec3 p=uWorldEye+depth*direction;
    c=broken(c,p,depth);
    if(!water) c=mix(distant(c,p,direction,depth),c,high);
  }
  if (uLayer==1 && z>0.) {
    // Nothing of the south reaches the endless night, not even an edge.
    float away=depth*direction.z, night=smoothstep(8300.,10300.,-uWorldEye.z);
    c*=1.-night*smoothstep(900.,4100.,away)*smoothstep(-9900.,-8700.,uWorldEye.z+away);
  }
  // From high above, land and sea alike end in the air of the horizon.
  float dark=1.-smoothstep(.01,.54,uDay.x);
  vec3 rim=twilight(vec3(direction.x,0.,direction.z),uHorizon);
  vec3 air=mix(uHorizon*vec3(.386,.529,.715),rim,dark);
  float horizon=1.-smoothstep(0.,max(.025,uWorldEye.y/14900.),-direction.y);
  air=mix(air,rim,horizon*high);
  // Below the skyline the same air continues through gaps beyond the last terrain ring.
  // Behind Kadath there is no air, only stars.
  if (uLayer==1)
    c=mix(c,air,smoothstep(max(7600.,1.25*uWorldEye.y),max(14900.,2.9*uWorldEye.y),depth)*high*smoothstep(0.,.055,-direction.y)*(1.-uClimate.z)*(1.-smoothstep(8300.,10300.,-uWorldEye.z)));
  // Continue the southern and eastern sea in the sky pass's empty pixels.
  // This keeps the actual world depth and the western cascade finite.
  if (uLayer==1 && uWorldEye.y>0. && direction.y<0. && (z==0. || water)) {
    float d=uWorldEye.y/-direction.y;
    vec2 p=uWorldEye.xz+direction.xz*d;
    float edge=max(p.x-20480.,p.y-14336.);
    vec2 sector=uWorldEye.xz+direction.xz*min(d,18500.);
    if (edge> -1500. && sector.x> -19500. && sector.y> -10000.) {
      float extend=smoothstep(-1500.,-30.,edge)*smoothstep(-19500.,-16700.,sector.x)*smoothstep(-10000.,-8200.,sector.y)*
        (1.-smoothstep(8300.,10300.,-uWorldEye.z)); // no sea lies under the endless night
      vec2 drift=textureLod(uNoise,p/vec2(9200.,6350.),1.).rg;
      float wave=textureLod(uNoise,p/vec2(1390.,1960.)+.014*drift,1.).r;
      vec3 deep=vec3(.026,.114,.31)*(.84+.22*wave+.17*drift.x);
      vec3 farSea=mix(air,deep,exp(-d/uHazeDistance)*(1.-smoothstep(7600.,14900.,d))*(1.-dark));
      farSea=mix(farSea,rim,horizon*(1.-high));
      farSea=mix(farSea,vec3(.006,.012,.022),uRealm.x);
      if(z==0.) farSea=mix(painted.rgb,farSea,smoothstep(.0,.043,-direction.y));
      c=mix(c,farSea,extend);
      water=true;
    }
  }
  // Depth belongs to what stands behind a cloud, so the air must not cover the cloud.
  if (z>0. || water || high>0.) c=mix(c,painted.rgb,painted.a);
  frag = vec4(max(c,vec3(0.)),oil);
}
`
