import { stableId } from '../../core/random.ts'
import { levels } from '../../terrain/clipmap.ts'
import { plateau } from './plan.ts'

const land=Array.from({length:levels},(_,i)=>stableId('world/clipmap/'+i))
const matches=(ids:number[])=>ids.map(id=>'id=='+id+'u').join('||')

// The shared map gives the whole far north the same black ink. Use the
// visible land and its actual normals for the local glaze of ice and air.
export const polarAir=`
  uniform vec3 uWorldEye;
  uniform highp usampler2D objects;
  uniform highp sampler2D depthMap,surfaceMap;
  uniform bool ready;
  float opacity;
  vec3 air(uint id,ivec2 pixel,vec3 dir) {
    float d=texelFetch(depthMap,pixel,0).r/max(.001,-normalize(vView).z);
    float daylight=.79+.34*uDay.x;
    vec3 at=uWorldEye+dir*d;
    // One air for everything that stands in it, thick in the valleys and thin about the
    // summits. The ranges pale behind each other towards the rim of the sky.
    float low=exp(-max(0.,at.y-180.)/420.);
    float through=exp(-max(0.,d-260.)*(.00021+.00048*low*exp(-max(0.,uWorldEye.y-300.)/900.)));
    float side=.5+.5*dot(dir,normalize(vec3(.74,.10,.53)));
    vec3 rim=mix(vec3(.205,.226,.288),vec3(.50,.55,.62),uDay.x*.76)*(.86+.26*side)+uDay.y*vec3(.10,.045,.02)*side;
    // Cloud lies in the valleys far off. Its upper side is a height, never an outline.
    vec4 slow=textureLod(uNoise,at.xz*.0000052+vec2(uTime*.0000011,0.),0.);
    vec4 heap=textureLod(uNoise,at.xz*.0000213+.05*slow.rg,0.);
    float top=250.+330.*(slow.g-.5)+170.*(heap.b-.5);
    float bank=(1.-smoothstep(top-150.,top+70.,at.y))*smoothstep(420.,1900.,d)*smoothstep(.30,.62,.6*slow.b+.4*heap.r);
    vec3 lying=rim*(1.02+.22*heap.g);
    if(!(${matches(land)})) {
      float share=max(1.-through,bank);
      opacity*=mix(.36*smoothstep(52.,610.,d),share,smoothstep(400.,900.,d));
      return mix(vec3(.31,.323,.38)*daylight,mix(rim*(.885+.24*max(0.,dot(octDecode(texelFetch(surfaceMap,pixel,0).xy)*mat3(viewMatrix),normalize(vec3(.74,.48,.53))))),lying,bank),smoothstep(400.,900.,d));
    }
    at-=vec3(${plateau.join(',')});
    vec3 n=octDecode(texelFetch(surfaceMap,pixel,0).xy)*mat3(viewMatrix);
    vec2 p=vec2(at.x-.63*at.z,at.y+.28*at.z+.066*at.x);
    // Far off a pixel holds many facets. Read the picture that already holds their mean.
    float texel=log2(d*.0009/max(.12,abs(dot(n,dir))));
    vec4 fold=textureLod(uNoise,p*vec2(.00032,.00018),max(0.,texel-4.6));
    vec4 facet=textureLod(uNoise,p*vec2(.00097,.00064)+.017*fold.gb,max(0.,texel-3.1));
    vec4 vein=textureLod(uNoise,p*vec2(.0021,.0032)+.014*facet.rg,max(0.,texel-1.5));
    vec4 tooth=textureLod(uNoise,p*.013+.007*vein.ga,max(0.,texel+.7));
    float value=.39*fold.b+.29*facet.r+.21*vein.a+.11*tooth.g;
    float light=dot(n,normalize(vec3(.74,.48,.53)));
    float snow=smoothstep(.49,.88,n.y+.57*(value-.54)+.13*facet.g);
    float bright=smoothstep(.07,.78,light+.74*(value-.51));
    float relief=.38+.78*value+.33*tooth.a;
    vec3 rock=mix(vec3(.041,.047,.085),vec3(.232,.222,.248),bright)*relief;
    vec3 frost=mix(vec3(.12,.151,.21),vec3(.546,.547,.606),bright)*relief;
    vec3 hill=mix(rock,frost,snow)*daylight;
    float band=1.-smoothstep(.0,1.,abs((at.y-36.+86.*(fold.a-.5)+31.*(facet.r-.5))/119.));
    float fog=band*smoothstep(.18,.79,value)*smoothstep(58.,257.,d)*(1.-smoothstep(900.,2200.,d));
    hill=mix(hill,vec3(.40,.42,.47)*daylight,.36*fog);
    opacity*=mix(.9,1.,smoothstep(300.,1400.,d));
    return mix(mix(rim,hill,through),lying,bank);
  }
`
