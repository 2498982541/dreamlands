import { Matrix4, Vector3, type Texture } from 'three'
import { field } from '../core/coordinates.ts'

export const cascades = [
  { radius: 25, side: 1408, height: 265, step: 2 },
  { radius: 90, side: 1152, height: 500, step: 4 },
  { radius: 350, side: 1152, height: 700, step: 8 },
]
export const shadowCalls=84, shadowTriangles=185000
export const shadowTaps=[[-.55,-.55],[.55,-.55],[-.55,.55],[.55,.55]]
export const ridgeSide = 640
export const ridgeSpan = ridgeSide * field.step
export const ridgeSteps = 32
export const aoScale = 2, aoDirections = 4, aoSteps = 4
export const aoReach = 320, aoFilter = 1
export const contactRadius = .24, ambientRadius = 3.2

export function lightUniforms() {
  return {
    uIndirect: { value: null as Texture | null },
    uNearShadow: { value: null as Texture | null },
    uMiddleShadow: { value: null as Texture | null },
    uFarShadow: { value: null as Texture | null },
    uShadowSpace: { value: cascades.map(() => new Matrix4()) },
    uShadowScale: { value: new Vector3(1,1,1) },
    uShadowCentre: { value: new Vector3() },
    uToLight: { value: new Vector3() },
    uShadowStrength: { value: new Vector3() },
    uRidge: { value: null as Texture | null },
    uHeights: { value: null as Texture | null },
    uRidgeSpace: { value: new Matrix4() },
    uSolar: { value: new Vector3() },
    uMoon: { value: new Vector3() },
  }
}

const [near, middle, far] = cascades

export const lightGLSL = `
#ifndef DREAM_LIGHT
#define DREAM_LIGHT
uniform highp sampler2D uIndirect, uRidge;
uniform highp sampler2DShadow uNearShadow, uMiddleShadow, uFarShadow;
uniform mat4 uShadowSpace[3], uRidgeSpace;
// How much farther the maps reach, how many more texels they have than the game's, and how much of them shows.
uniform vec3 uShadowScale;
uniform vec3 uShadowCentre, uToLight;
uniform vec3 uShadowStrength;

vec2 indirectLight() { return texelFetch(uIndirect,ivec2(gl_FragCoord.xy),0).rg; }
float occlusion() { return indirectLight().r; }

vec3 ambientShare() {
  vec2 a=indirectLight();
  float bounce=(a.g*2.-1.)*min(a.r,1.-a.r);
  return a.r+vec3(.19,.03,-.18)*bounce;
}

// The receiver moves just far enough along the geometric normal to clear
// the PCF footprint. A constant depth bias detaches feet at low sun.
float shadowSample(highp sampler2DShadow map,mat4 space,vec3 p,vec3 bias,float diameter,float side) {
  vec3 q=(space*vec4(p+bias*(diameter/side),1.)).xyz;
  return (${shadowTaps.map(([x,y])=>`textureLod(map,q+vec3(${x},${y},0.)/(side*uShadowScale.y),0.)`).join('+')})/${shadowTaps.length}.;
}

vec3 shadowWeights(vec3 p) {
  vec3 split=vec3(${near.radius}.,${middle.radius}.,${far.radius}.);
  vec3 r=length(p-uShadowCentre)/(split*uShadowScale.x)+1.-uShadowStrength;
  vec3 blend=smoothstep(vec3(.70),vec3(.90),r);
  return (1.-blend)*vec3(1.,blend.x,blend.x*blend.y);
}

float sunlit(vec3 viewPosition,vec3 viewNormal) {
  if(uShadowStrength==vec3(0.)) return 1.;
  vec3 face=cross(dFdx(viewPosition),dFdy(viewPosition));
  vec3 n=dot(face,face)>1.e-20 ? normalize(face) : viewNormal;
  float cosine=dot(n,uToLight);
  vec3 bias=sign(cosine)*n*(1.39*sqrt(max(0.,1.-cosine*cosine)))+.16*uToLight;
  vec3 w=shadowWeights(viewPosition);
  vec3 sampleLight=vec3(1.);
  if(w.x>0.) sampleLight.x=shadowSample(uNearShadow,uShadowSpace[0],viewPosition,bias,${2*near.radius}.,${near.side}.);
  if(w.y>0.) sampleLight.y=shadowSample(uMiddleShadow,uShadowSpace[1],viewPosition,bias,${2*middle.radius}.,${middle.side}.);
  if(w.z>0.) sampleLight.z=shadowSample(uFarShadow,uShadowSpace[2],viewPosition,bias,${2*far.radius}.,${far.side}.);
  float share=1.-dot(w,1.-sampleLight);
  vec3 ridge=(uRidgeSpace*vec4(viewPosition,1.)).xyz;
  float edge=max(abs(ridge.x-.5),abs(ridge.z-.5));
  if(edge<.5) {
    float height=textureLod(uRidge,ridge.xz,0.).r;
    float shade=smoothstep(2.,11.,height-ridge.y)*(1.-smoothstep(.38,.5,edge));
    share=min(share,1.-shade);
  }
  return mix(1.,share,uShadowScale.z);
}
#endif
`
