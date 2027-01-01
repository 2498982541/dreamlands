export const front = `
// The first tenth stays clear, or the borders of the dark would cost as much as the dark.
float printShare(float w) {
  return .19*max(0.,w-.1)/.9+.81*smoothstep(.23,.94,w);
}
float aerial(float height,float carved) {
  return smoothstep(390.,1750.,height)*(1.-carved);
}
`

// Where the wood engraving stays: the giants' quarry, everything north of the
// watchers' waste, and all lands under, behind and above this one.
export const engraved = `
float engraved(vec3 p,int layer) {
  if(layer!=1) return float(layer>1 && layer<6);
  float quarry=1.-smoothstep(1050.,1500.,distance(p.xz,vec2(352.,-5500.)));
  return max(quarry,1.-smoothstep(-6500.,-5900.,p.z));
}
// Celephais and the slope of Aran are laid on with the knife, and Serannian above them.
float oiled(vec3 p,int layer) {
  if(layer!=1) return 0.;
  float city=1.-smoothstep(420.,760.,distance(p.xz,vec2(1090.,1560.)));
  float aran=1.-smoothstep(560.,800.,distance(p.xz,vec2(1200.,895.)));
  return max(max(city,aran),smoothstep(7000.,7400.,p.y));
}
`

export const country = `
${front}
${engraved}
#if defined(LAND) && !defined(DEEP)
const int uLayer=1;
#else
uniform int uLayer;
#endif
uniform vec3 uWorldEye, uRealm, uDay;
uniform float uStarlit;
uniform vec4 uClimate;
uniform highp sampler2D uRegionMap;

vec3 realmAt(vec2 p) {
  if (uLayer!=1) return uRealm;
  float a = texture(uRegionMap,p/vec2(40960.,28672.)+.5).a;
  float w = clamp((255.*a-128.)/127.,-1.,1.);
  return vec3(max(0.,-w),1.-abs(w),max(0.,w));
}

vec3 darkInk(vec3 p, float cold) {
  if (uLayer==3) return vec3(.38,.63,.94);
  if (uLayer==4) return vec3(.97,.88,.77);
  if (uLayer==2) return vec3(1.,.41,.14);
  vec3 bone = mix(vec3(.94,.82,.61),vec3(.69,.76,.73),smoothstep(1800.,3060.,p.x));
  float wood = 1.-smoothstep(335.,555.,length(p.xz-vec2(-688.,2703.)));
  return mix(mix(bone,vec3(.26,.94,.51),wood),vec3(.30,.36,.52),cold);
}

vec3 airlight(vec3 p, vec3 painted, float glaze, float mist) {
  vec3 ray = normalize(p-uWorldEye);
  float d = length(vView);
  float r = d/uHazeDistance;
  float base = exp(-r);
  float depth = smoothstep(0.,900.,d)*exp(-max(0.,p.y)*.0017);
  float shaft = pow(max(0.,dot(ray,uSun)),6.);
  vec3 veiling = mix(uHorizon*vec3(.52,.68,.97),uHorizon,.48*shaft+.32*depth);
  // Under a closed sky the distance is darker than the light behind it.
  veiling *= 1.-.78*gloom;
  float low = (.17+.34*mist)*depth;
  float west = uClimate.z;
  vec3 cloud = uAmbient*.54+uHorizon*.26;
  // The ground keeps the glow long after sunset but the sky does not. Far off,
  // a mountain stands a shade under the night behind it.
  if(uLayer==1) cloud = mix(min(cloud,vec3(.022,.042,.095)),cloud,smoothstep(0.,.2,uDay.x));
  cloud = mix(cloud,vec3(.26,.31,.45),west);
  cloud += uDirect*vec3(.67,.44,.37)*(.14+.82*shaft+.18*mist);
  cloud = mix(cloud,uHorizon*.8,uStarlit*(1.-west));
  float bank = (1.-smoothstep(180.,1300.,p.y+mist*250.))*smoothstep(8.,1800.,d);
  float trans = mix(base*(1.-low*.32),exp(-r*1.45)*(1.-bank*(.04+.22*mist)),glaze);
  return mix(mix(veiling,cloud,glaze),painted,trans);
}
`
