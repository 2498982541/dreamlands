import { random } from '../../src/core/random.ts'
import { brink, smooth } from '../../src/terrain/field.ts'

const tau = Math.PI * 2
const rng = random('west wind over the Cerenarian Sea')
export const modes = 32, samples = 128

// Stratify log wavelength. Integer wave vectors close each tile, while the
// four periods have no common repeat within a day's sailing.
function band(span: number, shortest: number, longest: number, rms: number, spread: number) {
  const waves = Array.from({length:modes}, (_,i) => {
    const angle = -1.12 + spread * (rng()+rng()+rng()-1.5) + (i%5 ? 0 : 1.52)
    const cycles = span / (shortest * (longest/shortest)**((i+rng())/modes))
    const x = Math.round(cycles*Math.cos(angle)), z = Math.round(cycles*Math.sin(angle))
    const k = tau*Math.hypot(x,z)/span
    const dx=tau*x/samples, dz=tau*z/samples
    return { x,z, cx:Math.cos(dx)-1, sx:Math.sin(dx), cz:Math.cos(dz)-1, sz:Math.sin(dz),
      omega:Math.sqrt(9.81*k), amplitude:Math.sqrt(-Math.log(rng()))/k, phase:tau*rng() }
  })
  const scale = rms/Math.sqrt(waves.reduce((sum,w)=>sum+w.amplitude**2,0)*.5)
  for (const w of waves) w.amplitude *= scale
  return { span,waves }
}

export const bands = [
  band(251,11,54,.35,.68),
  band(47,1.7,10,.065,.97),
  band(7.3,.23,1.6,.008,1.15),
  band(1.37,.047,.28,.00125,1.23),
]

export function phase(time:number, oil:boolean) {
  return oil ? .37*time-.65-.18*Math.sin(.83*time) : time
}

function elevation(i:number,x:number,z:number,t:number) {
  const {span,waves}=bands[i]
  // Interpolate each phasor at the same four texel centres as WebGL.
  // Rotation along each axis saves three more evaluations of the spectrum.
  const a=x*samples/span-.5, b=z*samples/span-.5
  const i0=Math.floor(a), j0=Math.floor(b)
  const u=tau*(i0%samples+.5)/samples, v=tau*(j0%samples+.5)/samples
  const fx=a-i0, fz=b-j0
  let h=0
  for(const w of waves) {
    const angle=w.x*u+w.z*v+w.phase-t*w.omega
    const cx=1+w.cx*fx, sx=w.sx*fx, cz=1+w.cz*fz, sz=w.sz*fz
    h+=w.amplitude*((cx*cz-sx*sz)*Math.sin(angle)+(cx*sz+sx*cz)*Math.cos(angle))
  }
  return h
}

// The bathymetry can be more recent than the coast chart (breakwaters,
// dredged basins). A short stretch of open water cannot raise a long sea.
export function tide(areas:Uint8Array, clock:{value:number}) {
  function coast(x:number,z:number) {
    const u=(x+20480)/32-.5,v=(z+14336)/32-.5
    const i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j
    function metres(a:number,b:number) {
      const p=(Math.max(0,Math.min(895,b))*1280+Math.max(0,Math.min(1279,a)))*4
      return 32768-areas[p]-256*areas[p+1]
    }
    return (1-t)*((1-s)*metres(i,j)+s*metres(i+1,j))+t*((1-s)*metres(i,j+1)+s*metres(i+1,j+1))
  }
  return (x:number,z:number,depth:number,oil:boolean) => {
    if(depth<=0) return 0
    const t=phase(clock.value,oil)
    const fetch=oil ? .57 : smooth((coast(x,z)-18)/390)*smooth((coast(x-49,z+102)+45)/150)
    const weight=oil ? 1 : smooth((Math.hypot(x-1488,z-6433)-114)/210)*smooth((x-brink(z))/80)
    const swell=(.18+.82*fetch)*smooth(depth/11)
    const chop=(.58+.42*fetch)*smooth(depth/1.8)
    const u=x+11*Math.sin(.014*z+.009*x)
    const v=z+12*Math.sin(.012*x-.008*z)
    // Breakers shed height in confined basins. Retain small ripples at
    // the floating landings while limiting excursion at a fixed gangway.
    const h=weight*(swell*elevation(0,u,v,t)+chop*elevation(1,x,z,t))
    const sheltered=1-smooth((weight*swell-.18)/.24)
    return h+sheltered*(.135*Math.tanh(h/.135)-h)
  }
}
