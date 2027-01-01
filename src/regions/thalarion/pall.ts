import { DoubleSide } from 'three'
import type { Description, MaterialContext } from '../../render/material.ts'
import { plain } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'

export const ceiling=212, spread=1500
// The lid of cloud over the city sinks to the land all round, so it has no edge in the sky.
export const sag=(r:number)=>{ const t=Math.min(1,Math.max(0,(r-380)/(spread-380))); return 236*t*t }

const cloud=`
  uniform sampler2D uNoise;
  uniform float uTime;
  vec4 easy(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return textureLod(uNoise,(i+f+.5)/128.,0.); }
  // Metres from the middle of the city. The last value is how thick it hangs there.
  vec4 pall(vec2 at){
    vec2 p=at/22.+vec2(uTime*.00036,0.);
    vec4 wide=easy(.11*p), a=easy(.25*p+wide.rg), b=easy(p*.72+a.gb*2.), c=easy(p*1.9+b.rg);
    float curl=easy(p*4.6+c.rg*1.3).r*.69+easy(p*11.+c.ba).g*.31;
    float depth=.30*a.r+.27*b.g+.22*c.b+.21*curl;
    float under=smoothstep(.30,.74,depth);
    vec3 light=(uAmbient*.63+uDirect*.41)*mix(vec3(.80,.86,1.),vec3(1.05,1.,.94),under);
    return vec4(light*(.115+.34*under*under+.15*curl*under+.12*wide.b),depth);
  }`

export const lid=(ctx:MaterialContext):Description=>({
  ...plain(ctx),side:DoubleSide,alpha:'density',
  vertex:`
    out vec3 mass;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t) { mass=p; }`,
  surface:realmGLSL+cloud+`
    in vec3 mass;
    float density;
    vec3 surface(){
      vec2 at=mass.xz*22.;
      vec4 c=pall(at);
      float r=length(at);
      density=1.-smoothstep(${(spread*.45).toFixed(1)},${(spread*.93).toFixed(1)},r+520.*(c.a-.5));
      // Far down the slope it is only rain in the air.
      vec3 air=(uAmbient*.63+uDirect*.41)*.42;
      return mix(c.rgb,air,smoothstep(420.,${(spread*.8).toFixed(1)},r));
    }`,
})

// The towers go up into it. Before a head is gone the cloud behind it already shows.
export function lost(ctx:MaterialContext,base:Description):Description {
  const [x,,z]=ctx.site.origin,c=Math.cos(ctx.site.yaw),s=Math.sin(ctx.site.yaw)
  return {...base,surface:realmGLSL+cloud+`
    vec3 surface(){
      vec3 p=worldAt(), ray=normalize(vView)*mat3(viewMatrix);
      vec3 stone=sublime(normalize(vNormal),normalize(vFlow),vChart,vTone,vColour*uInks[vInk],1.);
      float torn=easy(vec2(p.x+p.z,p.y*.7-uTime*.003)*.045).r+.5*easy(vec2(p.x-p.z,p.y)*.13).g;
      float gone=smoothstep(146.,${ceiling-5}.,p.y+34.*(torn-.75));
      // What is left of it is a shadow in the vapour, not a pane of glass.
      stone=mix(stone,vec3(dot(stone,vec3(.24,.67,.09)))*.8,smoothstep(90.,190.,p.y));
      if(gone<=0.) return stone;
      vec3 up=ray*(max(0.,${ceiling}.-p.y)/max(.08,ray.y));
      vec2 at=p.xz+min(1.,700./max(1.,length(up.xz)))*up.xz-vec2(${x.toFixed(2)},${z.toFixed(2)});
      return mix(stone,pall(at*mat2(${[c,-s,s,c].map(v=>v.toFixed(5)).join()})).rgb,gone);
    }`}
}
