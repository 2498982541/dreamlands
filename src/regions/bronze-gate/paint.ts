import type { Description, MaterialContext } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { leafy } from '../sunset-city/paint.ts'
import { origin } from './plan.ts'

export const ajar={value:.3}
const [x,y,z]=origin
// From beyond the leaf a glow falls on the trunks and on the tops of the temples.
export function glowing(ctx:MaterialContext,base:Description):Description {
  ctx.uniforms.uAjar=ajar
  if(ctx.object.name==='beyond') return {...base,surface:'vec3 surface(){ return vec3(1.7,1.72,1.66); }'}
  const fall=`
      vec3 to=vec3(${x.toFixed(1)},${(y+1.5).toFixed(1)},${(z-.7).toFixed(1)})-worldAt();
      float r=length(to), cone=smoothstep(-.25,.65,to.z/r);
      lampLight+=vec3(.92,.98,.88)*uAjar*cone*(.2+.8*max(0.,dot(n*mat3(viewMatrix),to/r)))*4.2/(1.+.012*r*r)*(.25+.75*occlusion());`
  if(ctx.object.name.startsWith('tree-')) return leafy(ctx,base,fall)
  return {...base,surface:`${realmGLSL}
    uniform float uAjar;
    vec3 surface() {
      vec3 n=normalize(vNormal);${fall}
      return impasto(n,normalize(vFlow),vChart,vTone,vColour*uInks[vInk],1.);
    }`}
}
