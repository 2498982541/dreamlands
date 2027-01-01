import { random } from '../core/random.ts'
import relief from '../../content/world/relief.json' with {type: 'json'}
import below from '../../content/world/underworld.json' with {type: 'json'}
import type { Terrain } from './index.ts'
import { footprints, type Place } from './places.ts'
import { Mass } from './mass.ts'
import { chartX, chartZ } from './field.ts'

const cities = ['thran', 'inganok', 'serannian', 'celephais', 'thalarion', 'gug-city', 'sunset-city',
  'olathoe', 'ilek-vad', 'zakarion', 'moon-city', 'city-not-well', 'baharna', 'zulan-thek', 'mhor']
const ruins = ['ib', 'yath-ruins', 'sarkomand', 'gnorri', 'zin', 'caves-of-life']
const forests = ['enchanted-wood', 'kled', 'darkwood', 'parg', 'fungus-forest', 'moon-fungi']
const temples = ['yuth', 'kiran', 'sacred-fount', 'zar', 'house-of-worm', 'monastery']

export function hasObject(id: string) {
  if (id==='cavern-flame' || id==='deeper-slumber') return false
  return !footprints[id] || forests.includes(id)
}

export function proxy({ id, position: [east, height, south], frame }: Place, terrain: Pick<Terrain, 'sample'>) {
  const rng = random(id), m = new Mass()
  const floor = (x: number, z: number) => terrain.sample(frame, east + x, south + z).height - height
  if (frame!=='threshold' && frame!=='void' && id!=='serannian') m.bed=floor
  function ring(count: number, r: number, emit: (x: number, z: number, y: number, i: number) => void) {
    for (let i = 0; i < count; i++) {
      const a = 2 * Math.PI * i / count
      const x = Math.sin(a) * r, z = Math.cos(a) * r
      if (id === 'serannian' && z > 74 || id === 'moon-city' && x > -28 && Math.abs(z) < 58 ||
          id === 'inganok' && Math.abs(x - (z > 0 ? .72 : -.14)*z) < 37) continue
      emit(x, z, id === 'serannian' ? 0 : floor(x, z), i)
    }
  }
  function dome(x: number, z: number, y: number, r: number, h: number) {
    m.shape(x, z, 8, [y - 6, r, y + h, r, y + h + r * .54, r * .88, y + h + r * .91, r * .54, y + h + r * 1.25, 0])
  }
  function spire(x: number, z: number, y: number, r: number, h: number) {
    m.shape(x, z, 6, [y - h * .25, r * 1.25, y + h * .73, r, y + h * .8, r * 1.25, y + h, 0])
  }
  if (id === 'sentinels') {
    for (const [u, v] of relief.sentinels) {
      const x = chartX(u) - east, z = chartZ(v) - south, y = floor(x, z)
      const h = 655 + rng() * 180
      m.shape(x, z, 7, [y - 510, 300, y + 160, 171, y + .62 * h, 153, y + .74 * h, 90])
      for (const s of [-1, 1]) {
        m.shape(x + s * 69, z, 6, [y + .57 * h, 72, y + .78 * h, 80, y + h, 0])
        const u=x+s*130, v=z-110
        m.shape(u, v, 5, [Math.min(y - 310, floor(u,v)), 105, y + .39 * h, 75])
      }
      m.shape(x + 178, z - 39, 5, [y + .31 * h, 61, y + .89 * h, 33], .13)
    }
  } else if (id === 'basalt-pillars') {
    for (let i = -6; i <= 6; i++) {
      if (i === 0) continue
      const x = rng() * 320 - 160, z = i * 472
      m.shape(x, z, 6, [-280, 162, 625 - height + rng() * 1190, 91 + rng() * 47], .022)
    }
  } else if (id === 'dylath-leen') {
    for (let i = 0; i < 55; i++) {
      const x = (rng() - .5) * 282, z = (rng() - .5) * 136, y = floor(x, z)
      const road = z < 0 ? .62*z : -.097*z
      if (Math.abs(x-road) < 21) continue
      const h = y + 26 + rng() ** 2 * 131, r = 5 + rng()*7
      m.shape(x,z,5,[y-20,r,h-2,r*.62,h,r*.77])
    }
    for(const side of [-1,1]) for(let i=0;i<8;i++) {
      const z = i*13-45, x = side*13+(z<0?.62*z:-.097*z), y = floor(x,z)
      m.shape(x,z,4,[y-6,5,y+6,4,y+9,0],0,1.4)
    }
  } else if (cities.includes(id)) {
    const scale = id === 'gug-city' ? 1.96 : 1
    const tall = id === 'thran' || id === 'thalarion', rounded = id === 'inganok' || id === 'olathoe' || id === 'serannian'
    const r = scale * (id === 'thran' ? 87 : tall ? 155 : 111), h = scale * (id === 'thalarion' ? 431 : tall ? 344 : 165)
    if (id === 'serannian') m.shape(0, 0, 20, [-114, 0, -43, 123, -12, 166, -1, 156])
    if (id === 'baharna') for (let i = 0; i < 4; i++) m.shape(0, 0, 10, [-30, 109 - i * 20, 12 + i * 15, 109 - i * 20])
    if (id === 'inganok') {
      for(const s of [-1,1]) {
        dome(s*31, 0, floor(s*31,0), 14, 73)
        spire(s*31, 0, 84, 6, 53)
        for(let i=0;i<9;i++) {
          const z = i*14-56, x = s*14+(z>0?.72:-.14)*z, y = floor(x,z)
          m.shape(x,z,6,[y-7,3.2,y+9,2.4,y+11,3.7])
        }
      }
    } else if (rounded || id === 'celephais') dome(0, 0, 0, 35 * scale, h * .63)
    else spire(id === 'moon-city' ? -52 : 0, 0, 0, 24 * scale, h)
    if (tall || id === 'celephais' || id === 'city-not-well') m.shape(0, 0, 32, [-65, r, 34, r, 36, r - 7, 30, r - 7])
    ring(10, r * .54, (x, z, y, i) => {
      const rise = h * (.27 + rng() * .46)
      if (id === 'moon-city' || id === 'gug-city') m.shape(x, z, 8, [y - 18, 19 * scale, y + rise, 14 * scale], rng() * .28 - .14)
      else if (rounded || (i % 2 === 0 && !tall)) dome(x, z, y, (id === 'inganok' ? 23 : 16) * scale, rise)
      else spire(x, z, y, 12 * scale, rise)
    })
    ring(tall ? 28 : 16, r, (x, z, y, i) => {
      const base = tall ? 19 : y
      if (id === 'moon-city') m.shape(x, z, 7, [base - 21, 11, base + 43 + rng() * 85, 10], rng() * .45 - .22)
      else if (id === 'gug-city') m.shape(x, z, 9, [base - 75, 29, base + 110 + rng() * 210, 29])
      else m.shape(x, z, 5, [base - 37, 9 * scale, base + 29 * scale, 11 * scale, base + scale * (45 + rng() * 36 + (i % 3 ? 0 : 22)), 0])
    })
  } else if (forests.includes(id)) {
    ring(id==='enchanted-wood'?21:30, id === 'kled' ? 154 : 92, (x, z, _, i) => {
      const d = .17 + .87 * Math.sqrt(rng())
      x *= d; z *= d
      if (id==='enchanted-wood' && Math.abs(x+.82*z)<10) return
      const y = floor(x, z), h = 12 + rng() * 31
      m.shape(x, z, 4, [y - 5, 5, y + h, 3], .08)
      const r = id.includes('fung') ? 12 : 23
      m.shape(x, z, 6, [y + h * .7, r * .36, y + h * .87, r, y + h + 13, r * .72, y + h + 22 + i % 6, 0])
    })
    if (id==='enchanted-wood') {
      for (let i=0;i<12;i++) for(const s of [-1,1]) {
        const z=60+i*19+rng()*6, x=-.82*z+s*(13+rng()*22), y=floor(x,z)
        m.shape(x,z,4,[y-4,1.8,y+15,1.1])
        m.shape(x,z,5,[y+10,3,y+17,11,y+26,0])
      }
    }
  } else if (id === 'nameless-rock') {
    ring(11, 45, (x, z, y) => m.shape(x, z, 5, [y - 90, 25, y + 18, 19, y + 58 * rng() + 21, 0]))
  } else if (id === 'giant-quarry') {
    ring(17, 183, (x, z, y, i) => {
      if (i === 0 || i === 8) return
      for (let k = 0; k < 3; k++) {
        const u=x*(1+k*.2), v=z*(1+k*.2)
        m.shape(u, v, 4, [Math.min(-150, floor(u,v)), 61, y + 22 + 47 * k, 59])
      }
    })
  } else if (id === 'koth' || id === 'sarkomand-stair') {
    const h = id === 'koth' ? 2750 : below.abyssStair[2]
    m.shape(0, 0, 16, [-40, 107, h * .86, 64, h, 55])
    if (id === 'sarkomand-stair') for (let i = 0; i < 112; i++)
      m.shape(104 * Math.sin(i * .4), 104 * Math.cos(i * .4), 4, [i * 23 - 20, 45, i * 23 + 5, 45])
  } else if (id === 'bronze-gate') {
    for (const s of [-1, 1]) m.shape(s * 3, 0, 4, [-1, 1.9, 9, 1.4, 11, 0])
    m.shape(0, 0, 4, [8, 6, 10, 6], 0, .26)
  } else if (id === 'outer-void') {
    // Splinters of dead worlds, far apart above and below. Nothing to stand on.
    ring(13, 1, (x, z, _y, i) => {
      const r = 1300 + rng() * 2300, h = 60 + rng() ** 2 * 330, y = (rng() - .5) * 2700
      if (i) m.shape(x * r, z * r, 4 + i % 3, [y - h, 0, y - h * .3, h * .16, y + h * .24, h * .23, y + h, 0], rng() - .5, .6 + rng())
    })
  } else if (id === 'sunken-city') {
    dome(0, 0, 0, 10, 15)
    ring(4, 23, (x, z, y) => m.shape(x, z, 4, [y - 6, 5, y + 13, 4]))
    for (let i = 0; i < 14; i++) for (const s of [-1, 1]) {
      const z = i * 7 + 23, y = floor(s * 6, z)
      m.shape(s * 6, z, 5, [y - 3, 2, y + 6, 1.6])
    }
  } else if (id === 'akurion' || id === 'sarnath') {
    ring(7, 18, (x, z) => m.shape(x, z, 5, [-16, 14, 11 + rng() * 14, 6], .045))
  } else if (id === 'sona-nyl') {
    for (const s of [-1, 1]) m.shape(s * 54, 0, 5, [-30, 29, 76, 17, 124, 7], -s * .37)
  } else if (temples.includes(id) || ruins.includes(id)) {
    const broken = ruins.includes(id)
    ring(16, 38, (x, z, y) => m.shape(x, z, 6, [y - 8, 4, y + (broken ? 7 + rng() * 37 : 26), 4]))
    if (!broken) {
      m.shape(0, 0, 8, [-10, 29, 33, 29, 41, 18])
      if (id === 'kiran') ring(7, 27, (x, z) => spire(x, z, 30, 6, 48))
      if (id === 'monastery') dome(0, 0, 41, 16, 6)
    }
  } else if (id==='ulthar') {
    for (const side of [-1,1]) for(let i=0;i<11;i++) {
      const z=i*17-85, x=-.415*z+side*(18+4*rng()), y=floor(x,z)
      const eaves=y+5+6*rng(), yaw=Math.PI*.125
      m.shape(x,z,4,[y-9,10,eaves,10,eaves+.35,11.4,eaves+7,0],0,1,yaw)
      m.shape(x+3,z,4,[eaves,1.1,eaves+7.4,1.1],0,1,yaw)
    }
    const y=floor(-52,0)
    m.shape(-52,0,12,[y-12,10,y+46,10,y+48,12,y+52,12,y+78,0])
    ring(19,88,(x,z,y)=>{
      if(Math.abs(x+.415*z)>28) m.shape(x,z,4,[y-10,13,y+12,13,y+23,0],0,1.1)
    })
  } else {
    const size = .68 + .34 * rng()
    ring(26, 54 * size, (x, z, _y, i) => {
      const f = .46 + .75 * rng()
      x *= f; z *= f
      const y = floor(x, z)
      m.shape(x, z, 4, [y - 8, 11 * size, y + 11 * size, 11 * size, y + size * (18 + 10 * rng()), 0], 0, 1.25, i % 3)
    })
    const h = size * (46 + rng() * 33)
    if (id === 'xura') ring(7, 19, (x, z, y) => dome(x, z, y, 5, h * .31))
    else if (rng() < .3) dome(0, 0, 0, 15, h * .64)
    else m.shape(0, 0, 5 + Math.floor(6 * rng()), [-8, 12, h * .71, 10, h * .75, 12, h, 0])
  }
  if (m.positions.length > 1500 * 9) throw Error(id + ' exceeds silhouette budget')
  return m.geometry()
}
