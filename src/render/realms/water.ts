import { bands } from '../../../content/world/waves.ts'
import { lightGLSL } from '../light.ts'
import { wake } from '../../vehicles/water.ts'
import { front } from './country.ts'
import { skyLight } from './sky.ts'

export const fall=`
  uniform float uTide;
  uniform highp sampler2D uNoise;
  vec3 surface(){
    vec2 q=vec2(vUv.y,sqrt(max(0.,-vLevel)*.205)-uTide);
    vec4 plume=texture(uNoise,q*vec2(.00034,.0017));
    vec4 jet=texture(uNoise,q*vec2(.004,.009)+.031*plume.rg);
    vec4 spray=texture(uNoise,q*vec2(.032,.016)+jet.bg*.013);
    float mist=smoothstep(.29,.77,.54*jet.g+.46*plume.a);
    float air=.18+.44*plume.r+.26*jet.a+.25*spray.b;
    vec3 water=mix(vec3(.018,.052,.115),vec3(.46,.69,.88),smoothstep(.28,1.,air));
    water+=vec3(.43,.61,.92)*(mist+.27*spray.r)*exp(vLevel*.004);
    return mix(vec3(.007,.013,.039),water,exp(vLevel*.0012)*(.71+.36*plume.g));
  }`

// Parameterise the reflected ray in projected metres, so the same samples
// span the near quay and the last ridge before the sky.
const reflection=`
  vec4 mirror(vec2 screen,vec3 dir,float roughness,float night) {
    vec3 r=mat3(viewMatrix)*dir;
    vec2 scale=.5/vec2(uInvProjection[0].x,uInvProjection[1].y);
    vec2 delta=scale*(r.xy+r.z*vView.xy/(-vView.z));
    float t=.015;
    for(int i=0;i<13;i++){
      float s=t/(1.+t);
      float inv=1.-(1.+r.z)*s;
      vec2 uv=screen+delta*s/inv;
      // Along the sides the picture goes on as it ends. Behind it stands the black of the unknown.
      uv.x=clamp(uv.x,.001,.999);
      if(inv<.01 || abs(uv.y-.5)>.5) break;
      float d=textureLod(uBehind,uv,0.).a;
      float gap=-vView.z*inv-d*(1.-s);
      if(d>-.97*vView.z && gap>0. && d<48000.) {
        float hit=(1.+vView.z/d)/max(.04,-r.z);
        uv=screen+delta*clamp(hit,0.,s/inv);
        float astray=max(0.,abs(uv.x-.5)-.5), edge=max(abs(uv.y-.5),.43+astray);
        uv.x=clamp(uv.x,.001,.999);
        float confidence=(1.-smoothstep(.43,.5,edge))*(1.-smoothstep(.024,.24,abs(uv.y-screen.y)*roughness));
        vec2 spread=vec2(0.,.001+roughness*min(.012,.024*s));
        vec3 c=textureLod(uBehind,uv,0.).rgb*.46;
        c+=.27*(textureLod(uBehind,uv+spread,0.).rgb+textureLod(uBehind,uv-spread,0.).rgb);
        if(night>0.){
          // Sparse peaks lengthen window reflections and keep the gaps between strokes.
          vec3 trail=textureLod(uBehind,uv+vec2(0.,.011),0.).rgb;
          trail=max(trail,.72*textureLod(uBehind,uv+vec2(0.,.026),0.).rgb);
          trail=max(trail,.49*textureLod(uBehind,uv+vec2(0.,.043),0.).rgb);
          c=mix(c,max(c,.48*trail),night);
        }
        return vec4(c,confidence);
      }
      t*=1.83;
    }
    return vec4(0.);
  }`

export const surface=`
  uniform highp sampler2D uNoise,uBehind;
  uniform vec3 uHorizon,uSun,uDirect,uAmbient,uDay,uRealm;
  uniform vec4 uClimate;
  uniform float uHazeDistance,uTide;
  uniform mat4 viewMatrix,uInvProjection;
  ${lightGLSL}
  ${front}
  ${skyLight}
  ${reflection}
  ${wake}
  vec3 surface(){
    vec3 eye=-normalize(vView)*mat3(viewMatrix);
    float dist=length(vView);
    vec2 p=vChart;
    vec2 screen=gl_FragCoord.xy/uResolution;
    vec4 region=textureLod(uAreas,(vUv-edgeMin)/extent,0.);
    float coast=32768.-dot(region.rg,vec2(255.,65280.));
    float carved=printShare(clamp((128.-region.a*255.)/127.,0.,1.))*(1.-.95*aerial(uWorldEye.y,uRealm.x));
    // From a bright shore the black sea is only air and distance.
    carved*=1.-(1.-uRealm.x)*smoothstep(1800.,5200.,dist);
    // Whoever stands under the clouds of a dark land sees no blue sea beyond its border.
    float engraved=carved;
    carved=max(carved,smoothstep(.34,.60,uRealm.x)*(1.-.95*aerial(uWorldEye.y,uRealm.x)));
    float borrowed=carved-engraved;
    // The carved coast raises uDay even when the sun is far below the horizon.
    float night=1.-smoothstep(.01,.54,uDay.x*smoothstep(-.95,-.19,uSolar.y));
    float moon=.5-.5*cos(6.2831853*uDay.z);
    float clear=0.;
    vec2 energy=vFetch;
    #ifdef SEA
      clear=(1.-smoothstep(90.,310.,distance(vUv,vec2(1488.,6433.))))*night*smoothstep(.73,.99,moon);
    #elif defined(RIVER)
      vec2 flow=(vFlow*mat3(viewMatrix)).xz;
      // Alternating parcels keep the phase continuous around bends without
      // stretching a wave train for the entire course of the river.
      float a=fract(uTide*.125);
      p-=flow*(a-.5)*6.;
      energy=vec2(.04,.35);
    #elif defined(LAKE)
      energy=vec2(.035,.21);
      carved=1.;
      borrowed=0.;
    #else
      carved=1.;
      borrowed=0.;
    #endif
    vec4 longWave=texture(uSwell,swellAt(vUv));
    vec2 chop=(p+mod(uOrigin.xz,${bands[1].span}.))/${bands[1].span}.;
    vec2 ripple=(p+mod(uOrigin.xz,${bands[2].span}))/${bands[2].span};
    vec4 shortWave=texture(uChop,chop);
    vec4 ripples=texture(uRipple,ripple);
    vec2 small=(p+mod(uOrigin.xz,${bands[3].span}))/${bands[3].span};
    vec4 detail=texture(uCapillary,small);
    #ifdef RIVER
      vec2 drift=flow*(a<.5?-3.:3.);
      float crossfade=abs(2.*a-1.);
      shortWave=mix(shortWave,texture(uChop,chop+drift/47.),crossfade);
      ripples=mix(ripples,texture(uRipple,ripple+drift/7.3),crossfade);
      detail=mix(detail,texture(uCapillary,small+drift/1.37),crossfade);
    #endif
    vec4 fine=ripples+detail*.69;
    float wind=smoothstep(.05,.98,energy.x);
    float calm=1.-clear*.94;
    #ifdef OIL
      fine*=.19;
    #endif
    float dark=max(carved,night);
    float nearSea=1.-smoothstep(65.,440.,dist);
    vec4 wave=(longWave*energy.x+shortWave*energy.y)*nearSea;
    vec2 slope=wave.yz+fine.yz*(.67+.32*wind)*(1.-.78*dark);
    // Restore the intermediate ripples on the painted sea alone.
    slope+=ripples.yz*(.41+.22*wind)*night*(1.-carved)*nearSea*(1.-uClimate.w);
    slope*=calm*(1.-mist.x*.81);
    vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
    vec3 r=reflect(-eye,n);
    float face=clamp(dot(eye,n),0.,1.);
    float crest=wave.w;
    if(uClimate.w>0.){
      float window=smoothstep(.63,.72,abs(dot(n,eye)));
      vec3 air=mix(vec3(.025,.078,.15),vec3(.43,.79,.96),uDay.x);
      float caustic=exp(-24.*abs(crest+fine.a*.3-.11));
      vec3 rgb=mix(vec3(.008,.068,.098),air,window)*(.89+.37*caustic);
      return mix(uHorizon,rgb,exp(-dist/uHazeDistance));
    }

    vec4 bottom=textureLod(uBehind,screen,0.);
    float path=max(0.,(bottom.a+vView.z)*dist/(-vView.z));
    float thickness=min(path,depth/max(.23,eye.y));
    vec2 refractUV=screen-(mat3(viewMatrix)*vec3(slope.x,0.,slope.y)).xy*min(.21,.34*thickness/dist);
    vec4 through=textureLod(uBehind,refractUV,0.);
    if(through.a < -vView.z) through=bottom;
    vec3 bed=through.rgb;
    float wet=1.-smoothstep(0.,.26,depth);
    float shore=1.-smoothstep(.01,.55,path);
    float waterDepth=min(depth,thickness*(.64+.36*face));
    vec4 shoal=texture(uNoise,vUv/vec2(1390.,1960.)+.002*longWave.yz);
    vec4 current=texture(uNoise,vUv/vec2(9200.,6350.)+.017*shoal.rg);
    float shelf=exp(-.17*waterDepth);
    float basinDepth=smoothstep(14.,145.,waterDepth+29.*(current.r-.5));
    vec3 deep=mix(vec3(.021,.156,.352),vec3(.028,.097,.259),basinDepth);
    vec3 sea=mix(deep,vec3(.023,.425,.415),shelf);
    float sunShare=sunlit(vView,mat3(viewMatrix)*n);
    vec3 direct=uDirect*sunShare;
    vec3 light=uAmbient*.62+direct*.59;
    float lift=clamp((crest*2.1+1.5*dot(slope,eye.xz))*(1.38-.38*wind),-.55,.7);
    float basin=texture(uNoise,mat2(.81,.58,-.58,.81)*vUv/42700.+.016*current.rg).b;
    sea*=light*(.93+.23*shoal.r+.32*(current.b-.5)+.38*(basin-.5)+lift);
    sea+=vec3(.002,.033,.045)*smoothstep(29.,105.,coast)*light;
    sea+=vec3(.008,.171,.105)*light*smoothstep(.035,.31,crest+.47*wave.x);
    sea+=vec3(.018,-.041,.043)*light*smoothstep(.028,.129,-wave.x-crest)*shelf;
    vec3 absorb=exp(-vec3(.69,.275,.205)*thickness);
    float caustic=exp(-28.*abs(shortWave.a+fine.a*.52-.052));
    bed=bed*vec3(.67,1.,.93)+vec3(.017,.183,.144)*(.56+.62*shoal.g+.43*caustic)*light;
    vec3 rgb=mix(sea,bed,absorb);

    vec3 sky=skylight(vec3(r.x,max(.018,r.y),r.z),uHorizon);
    vec3 ink=vec3(.53,.75,.94);
    #ifdef OIL
      ink=vec3(.76,.38,.24);
    #endif
    sky=mix(sky,ink*(.008+.103*smoothstep(.03,.38,r.y)),carved);
    vec4 reflected=vec4(0.);
    if(dist<2600. && eye.y<.84) {
      vec3 direction=reflect(-eye,normalize(vec3(-slope.x*.58,1.,-slope.y*.58)));
      direction.y=max(.012,direction.y);
      reflected=mirror(screen,direction,.67+wind,night);
    }
    float known=reflected.a*(1.-smoothstep(1100.,2600.,dist));
    float f=.055+.54*pow(1.-face,4.6);
    float mirrorWeight=min(.85,f+.31*known*(1.-face));
    vec3 reflection=mix(sky*vec3(.43,.57,.78),reflected.rgb,known);
    rgb=mix(rgb,reflection,mirrorWeight);
    vec3 rim=twilight(vec3(-eye.x,0.,-eye.z),uHorizon);
    if(night>0.){
      // Accentuate the change in Fresnel across the ridge without flattening the trough.
      float ridge=crest+.36*ripples.w;
      float turn=dot(slope,eye.xz);
      float facing=clamp(face-turn*.60-.38*ridge,0.,1.);
      float fresnel=.018+.982*pow(1.-facing,4.5);
      vec3 trough=mix(vec3(.0008,.003,.017),vec3(.012,.005,.034),uDay.y);
      trough*=1.+clamp(3.1*(ripples.w+turn)+.38*wave.x,-.36,1.6);
      vec3 air=twilight(vec3(r.x,max(.025,r.y),r.z),uHorizon);
      vec3 azure=air*vec3(.73,.89,1.34)+vec3(.001,.018,.146);
      float tilt=smoothstep(-.11,.14,ridge+turn+.18*fine.w);
      vec3 blue=mix(trough,azure,fresnel*(.29+.71*tilt)+.18*tilt*tilt);
      blue*=.73+.20*moon+.15*uDay.y;
      float lip=smoothstep(.045,.102,ridge+.32*detail.a)*smoothstep(.035,.079,turn+.55*fine.a);
      blue+=mix(vec3(.071,.133,.245),vec3(.54,.209,.067),uDay.y)*lip*(.32+fresnel);
      blue=mix(blue,reflected.rgb,known*mirrorWeight);

      vec3 lunar=uMoon;
      vec2 axis=normalize(lunar.xz);
      vec2 across=vec2(axis.y,-axis.x);
      float bearing=-dot(eye.xz,axis);
      // A finite lunar disc in slope space. Narrow it towards the viewer,
      // keeping a pixel of radius on each side until the facet fades.
      vec2 facet=slope+detail.yz*.26;
      float side=dot(r.xz-.31*detail.yz,across);
      float height=dot(facet,axis)-.22*(lunar.y-eye.y);
      vec2 offset=vec2(.46*side,height);
      float px=max(.0005,length(fwidth(offset)));
      float radius=max(.040-.037*eye.y,1.45*px);
      float glint=1.-smoothstep(radius-.58*px,radius+.58*px,length(offset));
      glint*=1.-smoothstep(.021,.042,px);
      glint*=smoothstep(-.034,.105,ridge+.35*detail.a);
      float road=1.-smoothstep(.04,.16+.12*eye.y,abs(dot(eye.xz,across)));
      blue+=vec3(.91,1.12,1.54)*sunShare*moon*road*smoothstep(.55,.83,bearing)*glint*(1.-known)*calm;
      if(nearSea<1.){
        // Unresolved facets merge into the sheen seen from the air.
        vec3 farSea=vec3(.0015,.008,.078)+vec3(.0008,.016,.044)*(1.-wind);
        farSea+=vec3(.060,.042,.070)*uDay.y;
        farSea*=.91+.15*moon+.49*lift+.13*wave.x;
        farSea=mix(farSea,air*vec3(.62,.78,1.),f);
        farSea=mix(farSea,reflected.rgb,known*mirrorWeight*.85);
        float azimuth=dot(mix(-eye.xz,r.xz,.37),across);
        float width=.065+.19*max(0.,eye.y);
        float column=exp(-azimuth*azimuth/(width*width))*smoothstep(.36,.83,bearing);
        float gleam=smoothstep(-.09,.11,dot(slope,axis)+.23*crest);
        farSea+=vec3(.39,.61,1.)*sunShare*column*moon*(.034+.15*gleam*gleam)*(1.-known);
        blue=mix(farSea,blue,nearSea);
      }
      blue=mix(rim,blue,.25+.75*smoothstep(.0,.055,eye.y));
      rgb=mix(rgb,blue,night);
    }
    // Cut a contour in the swell, never in the capillary ripples. The
    // projected half width stays above one pixel until the line fades.
    float level=longWave.w*.45+shortWave.x-.062;
    float pixel=max(.0001,fwidth(level));
    float radius=max(.002,1.25*pixel);
    float cut=1.-smoothstep(radius-.5*pixel,radius+.5*pixel,abs(level));
    cut*=smoothstep(.025,.09,-shortWave.z)*(1.-smoothstep(.005,.024,pixel))*exp(-dist/132.);
    vec3 black=vec3(.0009,.0015,.0022)+ink*(.002+.003*(1.-face)+cut*.105);
    black+=mix(vec3(dot(reflection,vec3(.24,.67,.09))),reflection,.4)*mirrorWeight*(.37+.5*known);
    // That border water is no engraving. Where it reflects nothing it is slate, the bed still in it.
    black+=borrowed*vec3(.13,.16,.185)*light*(.75+.5*shoal.r+lift)*max(shelf,1.-smoothstep(60.,700.,coast));
    rgb=mix(rgb,black,carved);
    vec3 moonlit=through.rgb*vec3(.93,1.72,2.34)+vec3(.002,.021,.042)*(.8+.72*caustic);
    rgb=mix(rgb,moonlit,clear*(1.-f)*exp(-.007*thickness));
    float lamp=max(0.,reflected.r-reflected.b*1.4-.04);
    rgb+=vec3(1.,.51,.16)*lamp*known*(1.-uDay.x)*1.46;

    float sun=pow(max(0.,dot(r,uSun)),670.);
    float glitter=1.-smoothstep(125.,920.,dist);
    rgb+=(1.-known)*glitter*direct*sun*.94;
    vec4 bubbles=texture(uNoise,vUv/16.+.021*shortWave.yz+vec2(.014,-.017)*uTide);
    float lace=smoothstep(.36,.75,bubbles.r+.31*fine.a);
    float lip=max(shore,wet)*(.19+.61*lace);
    float ridge=dot(wave.yz,vec2(.44,-.9))+.24*fine.a;
    float comb=smoothstep(.097+.042*wind,.175+.055*wind,crest+.34*fine.a)*exp(-48.*abs(ridge));
    float fringe=exp(-43.*abs(depth-.35-.23*fine.y-.16*shortWave.w))*(.38+lace);
    lip+=fringe*(1.-smoothstep(0.,.65,depth));
    float foam=max(lip,comb*(.72+.77*lace));
    #ifdef SEA
      foam+=wakeAt(vUv,uTide,crest*3.,lace);
      float edge=vUv.x-brink(vUv.y);
      float rapids=texture(uNoise,vUv/vec2(490.,310.)+vec2(.035*uTide,0.)).r;
      float veil=exp(-max(0.,edge)*.009)*(.53+.66*rapids);
      rgb=mix(rgb,vec3(.57,.74,.92),min(1.,veil)*uClimate.z);
      foam+=veil*lace;
    #endif
    vec3 white=mix(.63*uAmbient+.71*direct,ink*vec3(.07,.115,.19),dark);
    rgb=mix(rgb,white,min(.94,foam)*exp(-.0031*dist)*calm*(1.-.73*dark));
    vec3 haze=mix(mix(uHorizon*vec3(.47,.69,.93),rim,night),ink*.036,carved);
    #ifdef SEA
      rgb=mix(rgb,sky,mist.x*.89);
      rgb=mix(rgb,uHorizon,mist.x*smoothstep(14.,132.,dist+2.*mist.y));
      haze=mix(haze,vec3(.062,.103,.18),uClimate.z);
    #endif
    return mix(haze,rgb,exp(-dist/uHazeDistance));
  }`
