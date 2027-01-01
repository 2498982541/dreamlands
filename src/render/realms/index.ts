// In a MaterialFactory include realmGLSL once in Description.surface.
// Return carved(n, flow, uv, tone, colour, weight) + impasto(..., 1.-weight)
// or sublime(n, flow, uv, tone, colour, 1.). Omit unused calls on single realms.
// n and flow are view-space vec3, uv is persistent metres (U along flow).
// tone is linear exposure [0,1], colour linear RGB. Weight multiplies radiance.
// Carved uses site inks and vInk. Use carvedWithTool(..., weight, tools.rock)
// with a vec3 uniform from tools for a specific cut. Call outside divergent flow.
// Uses standard frame and mesh uniforms, vView and vCurvature. The light maps are shared.
import { strokePeriod } from '../../core/mesh.ts'
import { lightGLSL } from '../light.ts'
import { filterGLSL } from '../patterns.ts'
import { cuts, engraving } from './engraving.ts'
import { oils } from './oils.ts'
import { lookGLSL } from '../look.ts'

export const tools = {
  rock: [3.36,.29,1.2], foliage: [3.4,.27,1.4], cloth: [3.7,.055,.4],
  architecture: [4,.03,.2], fur: [3.5,.29,1.5],
}

export const realmGLSL = `
#ifndef LAND
${filterGLSL}
#endif
uniform mat4 viewMatrix;
uniform vec3 uCameraMod, uSolar;
${lightGLSL}
uniform vec3 uInks[3], uSun, uDirect, uAmbient, uHorizon;
uniform float uShadowFloor, uHazeDistance;
const float period = ${strokePeriod};

vec3 pigment(vec2 k) {
  vec3 p = fract(k.xyx * vec3(.1031,.1030,.0973));
  p += dot(p,p.yxz + 33.33);
  return fract((p.xxy+p.yxx)*p.zyx);
}
float latticeNoise(vec2 p) {
  vec2 i = mod(floor(p),1024.), f = fract(p);
  f = f*f*(3.-2.*f);
  vec2 j = mod(i+1.,1024.);
  vec4 h = fract(vec4(i.x,j.x,i.x,j.x)*.1031 + vec4(i.y,i.y,j.y,j.y)*.11369);
  h *= h+33.33;
  h = fract(h*(h+17.));
  return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
}
float fleck(vec2 p,vec2 dx,vec2 dy) {
  float seen=bandwidth(dx,dy);
  return seen>0. ? mix(.5,latticeNoise(p),seen) : .5;
}
float fleck(vec2 p) { return fleck(p,dFdx(p),dFdy(p)); }
${cuts}
${lookGLSL}
${engraving}
${oils}
`
