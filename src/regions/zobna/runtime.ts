import { live } from '../_kit-rim/live.ts'
import { shade } from '../_kit-west/live.ts'
import { looks } from '../../render/matter.ts'
import { plain,type MaterialFactory } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { rockGLSL } from '../../render/look.ts'
import { materials } from '../../render/material-layout.ts'
import { kindle } from '../../render/extensions/fires.ts'
import { amber, fire, light, together } from '../pnath/flames.ts'
import { every, struck } from '../../audio/scene.ts'
import { smooth } from '../../terrain/field.ts'

// The land here is a woodcut and the town on it is not. The snow over the hall belongs to the land
// and is cut like it, see the snow in realms/land.ts. Any other hand leaves a pale sheet around the stair.
const cut:MaterialFactory=ctx=>{
  ctx.uniforms.uLook={value:looks.indexOf('print')}
  return {...plain(ctx),surface:realmGLSL+rockGLSL+`vec3 surface(){
    settle();
    vec3 g=normalize(vNormal), N=g*mat3(viewMatrix), p=worldAt(), lean;
    px=dFdx(p); py=dFdy(p);
    float dist=length(vView), fold=fleck(p.xz*.0113), soil=fleck(p.xz*.071);
    Matter m=laid(${materials.snow.layer},1,p,N,1.+3.*smoothstep(20.,200.,dist),lean);
    m.colour*=1.-gloom*.92*(1.-.42*smoothstep(.36,.62,.6*fold+.35*soil+.1));
    return aired(lightUp(m,normalize(g+mat3(viewMatrix)*lean*.8),g,normalize(vFlow),p.xz));
  }`}
}

export const attach=live([],async rt=>{
  const cover=await shade(rt,'cap-drift-snow',cut)
  const tables=[-39,-47]
  const flames=await light(rt,together(...tables.map(z=>fire(0,-8,z,.6,amber,'sconce'))))
  const lamps=kindle(rt.gpu,rt.site,tables.map(z=>({at:[0,-7.6,z],ink:0xffa550,power:1.6,reach:14,flicker:.7})))
  const off=struck(rt,'ice-tap',({x,z,t})=>[2,2.07,2.19,2.85,7.97].map(at=>
    ({beat:every(t,14,at),gain:.5*smooth((31-Math.hypot(x,z+45))/19)})))
  return ()=>{flames.put();lamps.put();off();cover()}
})
