import { ShaderChunk } from 'three'
import { lightGLSL } from './light.ts'
import { short, step } from '../core/mesh.ts'

export const octGLSL = `
vec2 signs(vec2 v) { return mix(vec2(-1.),vec2(1.),greaterThanEqual(v,vec2(0))); }
vec2 octEncode(vec3 v) {
  v /= abs(v.x) + abs(v.y) + abs(v.z);
  return v.z >= 0. ? v.xy : (1.-abs(v.yx))*signs(v.xy);
}
vec3 octDecode(vec2 v) {
  vec3 n = vec3(v, 1.-abs(v.x)-abs(v.y));
  if (n.z < 0.) n.xy = (1.-abs(n.yx))*signs(n.xy);
  return normalize(n);
}`

export const varyings = `
in vec3 vNormal, vFlow, vView;
// A subpixel plank can miss the pixel centre. Extrapolating its pigment
// there gives negative radiance even when every vertex is in gamut.
centroid in vec3 vColour;
in vec2 vChart, vUv;
in vec4 vTangent;
in float vTone, vCurvature;
flat in int vInk, vMatter; // the ink varies between copies, the matter never does
`

export const deformShip=`
  void deform(inout vec3 p,inout vec3 n,inout vec3 t){
    #ifdef RIGID
      vec3 a=p,b=n,c=t;
      pose(a,b,c,previous);
    #endif
    pose(p,n,t,time);
    #ifdef RIGID
      velocity=a-p;
      #ifdef USE_INSTANCING
        velocity=mat3(instanceMatrix)*velocity;
      #endif
      velocity=mat3(previousModel)*velocity;
    #endif
  }`

export function vertexShader(vertex: string, movement='') {
  return `
precision highp float;
precision highp int;
${octGLSL}
uniform mat4 projectionMatrix, modelViewMatrix, modelMatrix, viewMatrix;
uniform mat3 normalMatrix;
uniform vec3 uOffset, uTint;
uniform int uInkCount;
in vec3 position;
in vec2 uv;
#ifdef PACKED
  in vec2 normalOct, inkTone, strokeUv;
  in vec3 flow, color;
  in vec4 tangent;
  #define position (position*${short}.)
  #define inkTone floor(inkTone*255.+.5)
#else
  in vec3 normal;
#endif
#ifdef USE_INSTANCING
  in mat4 instanceMatrix;
#endif
#ifdef VARIATION
  in vec2 instanceColor;
#endif
#ifdef USE_SKINNING
  in vec4 skinIndex, skinWeight;
  ${ShaderChunk.skinning_pars_vertex.replaceAll('boneTexture','uBones')}
#endif
#ifdef MOTION_PASS
  out vec3 velocity;
  uniform float uPreviousTime;
  #ifdef CURRENT_TIME
    uniform float uTime;
  #endif
  uniform vec3 uEyeDelta;
  #ifdef RIGID
    uniform mat4 previousModel;
  #endif
#endif
${varyings.replaceAll('in ', 'out ')}
${vertex}
void main() {
  vUv = uv;
  #ifdef PACKED
    vec3 p = uOffset + position * ${step};
    vec3 n = octDecode(normalOct);
    vec3 t = octDecode(flow.xy);
    vCurvature = flow.z;
    vInk = int(inkTone.x);
    vTone = inkTone.y / 255.;
    vColour = color;
    vChart = strokeUv;
    vTangent = tangent;
  #else
    vec3 p = position, n = normal;
    vec3 t = normalize(cross(abs(n.y)<.95 ? vec3(0,1,0) : vec3(0,0,1), n));
    vCurvature = 0.;
    vInk = 0;
    vTone = 1.;
    vColour = uTint;
    vChart = uv;
    vTangent = vec4(t,1.);
  #endif
  vMatter = vInk;
  #ifdef VARIATION
    vInk = (vInk + int(instanceColor.x)) % uInkCount;
    vTone *= instanceColor.y;
    // A stone set at three times its size has not three times the grain.
    vChart *= pow(abs(determinant(mat3(instanceMatrix))),1./3.);
  #endif
  #ifdef MOTION_PASS
    velocity=vec3(0.);
  #endif
  deform(p,n,t);
  mat4 m = mat4(1.);
  #ifdef USE_SKINNING
    mat4 skin = getBoneMatrix(skinIndex.x)*skinWeight.x + getBoneMatrix(skinIndex.y)*skinWeight.y
              + getBoneMatrix(skinIndex.z)*skinWeight.z + getBoneMatrix(skinIndex.w)*skinWeight.w;
    m = bindMatrixInverse * skin * bindMatrix;
  #endif
  #ifdef USE_INSTANCING
    m = instanceMatrix;
  #endif
  #ifdef MOTION_PASS
    ${movement}
    #ifdef RIGID
      vec4 local=m*vec4(p,1.);
      velocity+=(previousModel*local-modelMatrix*local).xyz-uEyeDelta;
    #endif
  #endif
  mat3 basis = mat3(modelViewMatrix) * mat3(m);
  vNormal = normalMatrix * (transpose(inverse(mat3(m))) * n);
  vFlow = basis * t;
  vTangent.xyz = basis * vTangent.xyz;
  vView = (modelViewMatrix * m * vec4(p,1.)).xyz;
  gl_Position = projectionMatrix * vec4(vView,1.);
}`
}

export const visibility = (id='uId', veil=false) => `
uniform uint uId;
layout(location=0) out uint objectId;
layout(location=1) out float metres;
layout(location=2) out vec4 vectors;
layout(location=3) out vec4 motionVector;
#ifdef MOTION_PASS
  in vec3 velocity;
#endif
void outputSurface() {
  objectId = ${id};
  // The last bit of the distance says whether one sees through: water does not hide its bed.
  metres = uintBitsToFloat(floatBitsToUint(-vView.z)&~1u|${veil ? 1 : 0}u);
  #ifdef MOTION_PASS
    motionVector = vec4(velocity,1.);
  #else
    motionVector = vec4(0.);
  #endif
  // A signed pigment temperature for the first diffuse bounce. Reprojection uses XYZ.
  #ifndef vColour
    motionVector.w=clamp((vColour.r-vColour.b)/(.08+vColour.r+vColour.b),-1.,1.);
  #endif
  vectors = vec4(octEncode(vNormal), octEncode(vFlow));
}`

export const plainLit = `
${lightGLSL}
uniform mat4 viewMatrix;
uniform vec3 uInks[3], uSun, uDirect, uAmbient, uHorizon;
uniform float uShadowFloor, uHazeDistance;
vec3 surface() {
  vec3 n = normalize(vNormal);
  vec3 l = mat3(viewMatrix)*uSun;
  float diffuse = max(0., dot(n,l));
  float shine = pow(max(0., dot(n, normalize(l-normalize(vView)))),32.);
  vec3 albedo = uInks[vInk]*vColour*vTone;
  vec3 direct=uDirect*sunlit(vView,n);
  vec3 light = (vec3(uShadowFloor) + uAmbient*.55)*ambientShare() + direct*diffuse;
  vec3 lit = albedo*light + .35*direct*shine;
  return mix(uHorizon,lit,exp(-length(vView)/uHazeDistance));
}`

export const screenVertex = `
in vec3 position;
out vec2 vUv;
void main() {
  vUv = position.xy*.5+.5;
  gl_Position = vec4(position,1.);
}`

export const present = `
precision highp float;
uniform highp sampler2D uColour,uPaper;
uniform vec2 uResolution;
uniform float trust;
in vec2 vUv;
out vec4 frag;
void main() {
  vec3 c = texture(uColour,vUv).rgb;
  if(trust>0.) {
    vec2 stepUV=.83/uResolution;
    vec3 soft=.25*(texture(uColour,vUv+stepUV).rgb+texture(uColour,vUv-stepUV).rgb+
                   texture(uColour,vUv+vec2(stepUV.x,-stepUV.y)).rgb+texture(uColour,vUv+vec2(-stepUV.x,stepUV.y)).rgb);
    c+=clamp(.24*(c-soft),-.13*c,.21*c);
  }
  float oil=texture(uPaper,vUv).a;
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  c*=1.+grain*mix(.13,.065,oil);
  frag = vec4(mix(12.92*c, 1.055*pow(c, vec3(1./2.4))-.055, step(.0031308,c)), 1.);
}`
