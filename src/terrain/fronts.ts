import regions from '../../content/world/regions.json' with { type: 'json' }
import { random } from '../core/random.ts'
import { grids, mix, smooth } from './field.ts'
import type { Place } from './places.ts'

const wind = random('cloud shadow')
const gusts = Float32Array.from({ length: 256 * 256 }, () => wind() - .5)
const gust = (x: number, z: number) => gusts[(x & 255) + 256 * (z & 255)]

function roll(x: number, z: number, span: number) {
  x /= span
  z /= span
  const i = Math.floor(x), j = Math.floor(z), t = smooth(x - i)
  return mix(mix(gust(i,j), gust(i+1,j), t), mix(gust(i,j+1), gust(i+1,j+1), t), smooth(z-j))
}

// Reshape the signed weight in place before the CPU sampler and the GPU
// share it. The front advances along the coast and breaks over the ridges.
export function fronts(map: Uint8Array, heights: Uint8Array, places: Place[]) {
  const { minX, minZ, width, height } = grids.surface
  const y = (k: number) => (heights[k] + heights[k+1]*256)/8 - 3000
  const storms = (regions.areas as [string,number,number,string][]).filter(a => a[3]==='carved')
    .map(([id,r]) => {
      const [x,,z] = places.find(p => p.id===id)!.position
      return { x,z,r,wood:id==='enchanted-wood' }
    })
  const min = Math.min(...storms.map(s => s.x-5*s.r)), max = Math.max(...storms.map(s => s.x+5*s.r))
  for (let j=0; j<height/4; j++) {
    const z = minZ + j*32 + 16
    if (z < -5490) continue
    const line = storms.filter(s => Math.abs(z-s.z)<5*s.r)
    for (let i=0; i<width/4; i++) {
      const x = minX + i*32 + 16, p = j*width + i*4
      const north = z < 0, west = x < -12600
      if (!north && !west && (!line.length || x < min || x > max)) continue
      const k = 4*((j*4+2)*width + i*4+2)
      const h = y(k)
      const coast = map[p] + 256*map[p+1] - 32768
      const ridge = h - .5*(y(k-64) + y(k+64))
      const uplift = 320*Math.tanh(h/310) + 147*Math.tanh(ridge/55) - 243*Math.tanh(coast/520)
      const curl = roll(x,z,302)*292 + roll(z,x,108)*107
      const across = x + z*.52 + curl
      const folds = 942*roll(across,z*.64,680) + 516*roll(across,z,287) + curl
      let w = Math.max(0,(map[p+3]-128)/127)
      if (west) w = smooth((-x-14500+folds+uplift)/1170)
      if (north) {
        const head = -z-2140 + 1260*roll(x,z,1430) + folds + uplift
        const cut = smooth(head/1240)
        w = w*(1-cut)-cut
      }
      for (const s of line) {
        const dx = x-s.x, dz = z-s.z
        // The wood is dark where it has a roof, and that grows on forest ground alone. One
        // steps out of it, not through a front.
        if (s.wood) {
          let roofed = 0
          for (let b=-3; b<=3; b++) for (let a=-3; a<=3; a++) {
            const kind = heights[k+4*(b*width+a)+2] & 15
            // 15 stands for a built place: here for the hollow oak, further out for Thran.
            roofed += +(kind>=6 && (kind<15 || Math.hypot(dx,dz)<150))
          }
          const cut = smooth((408-Math.hypot(dx,dz)+16*roll(x,z,90))/96)*smooth((108-h)/36)*smooth((roofed/49-.25)/.5)
          w = w*(1-cut)-cut
          continue
        }
        // A short head and a long, sheared lee. Pin the core to its landmark.
        const along = .81*dx+.59*dz, side = .81*dz-.59*dx
        const drift = smooth((Math.abs(along)+Math.abs(side))/(.69*s.r))
        const wake = side + drift*(.76*curl+210*roll(z,x,417))
        const reach = Math.abs(along)*(along<0 ? .69 : .52)
        const taper = smooth(1-Math.abs(along)/(3.6*s.r))
        const eddy = roll(side+.46*curl,along*.29,138)
        const spread = .83*s.r*eddy + .24*uplift + .14*folds
        const edge = s.r*.75-reach + drift*spread - 1.48*Math.abs(wake)
        const cut = smooth((edge+.92*s.r)/(1.45*s.r))*taper
        w = w*(1-cut)-cut
      }
      map[p+3] = 128 + Math.round(127*w)
    }
  }
}
