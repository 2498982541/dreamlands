import { Vector3 } from 'three'
import type { Vec3 } from '../core/frames.ts'
import { strokePeriod } from '../core/mesh.ts'

// Measure phase before wrapping. A long stroke can span many pixels along
// its tangent and still disappear across the nib.
// The compiler of Direct3D carries out every branch that asks for a derivative, taken or
// not. Inside a branch use the forms that are handed the derivatives of the chart.
export const filterGLSL=`
float bandwidth(vec2 dx,vec2 dy) {
  float a=dot(dx,dx), b=dot(dy,dy);
  float major=.5*(a+b+length(vec2(a-b,2.*dot(dx,dy))));
  return 1.-smoothstep(.035,.25,major);
}
float bandwidth(vec2 p) { return bandwidth(dFdx(p),dFdy(p)); }
float bandwidth(float p) {
  vec2 g=vec2(dFdx(p),dFdy(p));
  return 1.-smoothstep(.035,.25,dot(g,g));
}
vec4 filteredNoise(sampler2D field,vec2 p) {
  vec4 c=texture(field,p/vec2(textureSize(field,0)));
  return mix(vec4(.5),c,bandwidth(p));
}
vec4 filteredNoise(sampler2D field,vec2 p,vec2 dx,vec2 dy) {
  vec2 side=vec2(textureSize(field,0));
  return mix(vec4(.5),textureGrad(field,p/side,dx/side,dy/side),bandwidth(dx,dy));
}
`

export const noiseSide=128
const period=strokePeriod*1024
// Each frequency repeats in its own projected chart. The snapped origin is
// exactly representable in the vertex shader, even at the edge of the map.
const ground={
  wash:[.053,.053], tufts:[.29,.29], grit:[2.36,2.36], warp:[.017,.017],
  fault:[.0063,.0063], fold:[.0091,.0091], soil:[3.7,5.3], soilGrit:[14.1,17.3],
  dune:[.016,.058], tuft:[12,5.8], wind:[.071,.034],
}
const bed={seam:[.047,.13], vein:[.14,.65], strata:[.0082,.041], crack:[.051,.029]}
const joints={joint:[.097,.031], chip:[.23,.11]}
const beam={beam:[.27,.27]}
const charts=[ground,bed,joints,beam].map(group=>Object.entries(group))
const fields=charts.flat()
export const chartGLSL=`uniform vec3 uOrigin;
uniform vec2 uPhase[${fields.length}];
uniform vec4 uLines[2];
${fields.map(([name,scale],i)=>`vec2 ${name}At(vec2 q){return q*vec2(${scale})+uPhase[${i}];}`).join('\n')}`

export function patterns() {
  return {
    uOrigin:{value:new Vector3(Infinity,0,0)},
    uPhase:{value:new Float32Array(fields.length*2)},
    uSeam:{value:new Float32Array(8)},
    uLines:{value:new Float32Array(8)},
    uBrush:{value:new Float32Array(12)},
  }
}

// Split a nested lattice into a fine phase and whole tiles. The latter
// contribute only to negative octaves, never to the near-camera derivative.
function lattice(out:Float32Array,i:number,x:number,y:number,tile:number) {
  out[i]=x%tile
  out[i+1]=y%tile
  out[i+2]=x-x%tile
  out[i+3]=y-y%tile
}

export function setPatterns(u:ReturnType<typeof patterns>,eye:Vec3) {
  const x=64*Math.floor(eye[0]/64), y=64*Math.floor(eye[1]/64), z=64*Math.floor(eye[2]/64)
  const base=u.uOrigin.value
  if (x===base.x && y===base.y && z===base.z) return
  base.set(x,y,z)
  const a=x-.61*z, b=y+.24*z+.09*x, c=x-.59*z, d=y+.28*z
  const axes=[[x,z],[a,b],[c,d],[x,z,y*.12]]
  const uPhase=u.uPhase.value
  let i=0
  for(const [projection,chart] of charts.entries()) {
    const [s,t,lift=0]=axes[projection]
    for (const [,[u,v]] of chart) {
      uPhase[i++]=(s*u+lift)%noiseSide
      uPhase[i++]=(t*v+lift)%noiseSide
    }
  }
  const seam=[.39,.39,1.7,1.7,1,1,3.7,6.1]
  for (let i=0;i<seam.length;i++) u.uSeam.value[i]=(seam[i]*(i%2 ? a*.21 : b*.042))%1024
  const lines=[b+.32*a,b,a+.13*b,a-.38*b,c-.47*d,d+.18*c,x-.18*z]
  for(let i=0;i<lines.length;i++) u.uLines.value[i]=lines[i]%period
  const paint=(i:number,x:number,y:number)=>lattice(u.uBrush.value,i,x*.37/strokePeriod,y/strokePeriod,1024)
  paint(0,a,b)
  paint(4,b,a)
  paint(8,.83*x+.56*z,.83*z-.56*x)
}
