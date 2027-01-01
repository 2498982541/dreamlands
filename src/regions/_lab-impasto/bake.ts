import { BoxGeometry, Color, CylinderGeometry, PlaneGeometry } from 'three'
import { random } from '../../core/random.ts'
import type { Bake } from '../../core/site.ts'
import { colour, join, oval, sheet, stroke, studio, tau, turn } from '../_lab-carved/kit.ts'

export const inputs = ['src/regions/_lab-carved/kit.ts']
const { sin,cos,PI } = Math
const vertical = { axis: [0,1,0] } as const
const horizontal = { axis: [1,0,0] } as const
const strata = { strata: [0,1,0] } as const
let rand: () => number

function box(x: number, y: number, z: number, w: number, h: number, d: number) {
  return new BoxGeometry(w,h,d).translate(x,y,z)
}

function capital() {
  const petals = []
  for (let j=0; j<12; j++) {
    const a = j*tau/12
    petals.push(sheet(7,9,(u,v) => {
      const r = .52+v*v*.52+.063*sin(u*PI)
      const t = a+(u-.5)*v*.43
      return [sin(t)*r,4.43+v*.73+.12*sin(PI*u)*v,cos(t)*r]
    }))
  }
  return join(petals)
}

function garden(x: number, z: number) {
  const leaves = [], flowers = []
  for (let i=0; i<54; i++) {
    const a = rand()*tau, r = .76*rand()
    const px = x+r*cos(a), py = .91+.71*rand()-.51*r, pz = z+r*sin(a)
    const leaf = oval(0,0,0,.069,.36,.029,6).rotateZ(r*1.7).rotateY(a+PI).translate(px,py-.18,pz)
    leaves.push(colour(leaf,rand()<.3 ? 0x9bb444 : 0x396440))
    if (i%2) continue
    const col = [0xf71719,0xfff9e5,0xff6681,0xff3428][i%5%4]
    const s = .072+rand()*.06
    for (let j=0; j<5; j++) {
      const t = tau*j/5
      const petal = oval(0,s*.5,0,s*.69,s*.78,s*.34,5).rotateZ(t).rotateX(-.54).translate(px,py,pz)
      flowers.push(colour(petal,col))
    }
    flowers.push(colour(oval(px,py,pz+.05,.045,.044,.045,5),0xffb41f))
  }
  return join([...leaves,...flowers])
}

function awning(z: number) {
  const panels = []
  for (let i=0; i<12; i++) {
    const col = i%2 ? 0xffeee1 : 0xff3021
    panels.push(colour(sheet(9,10,(u,v) => {
      const droop = .39*sin(PI*v)+.063*sin(tau*u)
      return [3.08+2.29*v,3.21+2.21*v-droop,z+(i+u-6)*.48]
    }),col))
    panels.push(colour(sheet(9,2,(u,v) =>
      [3.079,3.21-(1-v)*(.45+.11*sin(PI*u))-.063*sin(tau*u),z+(i+u-6)*.48]),col))
  }
  return join(panels)
}

export const bake: Bake = async ctx => {
  rand = random('lotus court')
  const { show, profile } = studio(ctx)
  const columns = [], gilt = [], turquoise = [], petals = []
  for (let i=0; i<8; i++) {
    const z = 1-3.14*i
    columns.push(turn([[0,.83],[.45,.83],[.51,.74],[.59,.74],[.63,.59],[.74,.62],[.8,.52],[4.34,.42]],36).translate(-3.4,0,z))
    gilt.push(turn([[.57,.74],[.62,.74],[.65,.68],[.67,.54]],32).translate(-3.4,0,z))
    gilt.push(turn([[4.18,.46],[4.25,.49],[4.29,.45],[4.33,.5],[4.44,.52],[4.47,.51]],36).translate(-3.4,0,z))
    turquoise.push(turn([[4.44,.51],[4.78,.62],[5.01,.84],[5.27,1.02]],36).translate(-3.4,0,z))
    petals.push(capital().translate(-3.4,0,z))
    gilt.push(turn([[5.18,.99],[5.24,1.1],[5.33,1.1]],36).translate(-3.4,0,z))
    columns.push(box(-3.4,5.42,z,2.22,.23,2.22))
  }
  const stems = []
  for (let i=0; i<7; i++) {
    for (let j=0; j<12; j++) {
      const a = j*tau/12
      const points = Array.from({length: 6},(_,k) => {
        const v = k/5, r = .59+.53*v*v
        return [-3.4+r*sin(a),4.43+v*.74,1-3.14*i+r*cos(a)] as const
      })
      stems.push(stroke(points,.029))
      stems.push(oval(-3.4+.511*sin(a),4.25,1-3.14*i+.511*cos(a),.061,.061,.061,7))
    }
  }
  show('stems',join(stems),vertical,1,1)
  show('marble',join(columns),vertical)
  show('lotus',join(petals),'curvature',1,1)
  show('gold',join(gilt),strata,1,1)
  show('faience',join(turquoise),vertical,1,2)
  show('cornice',join([box(-3.4,5.64,-10,2.25,.079,25),box(-3.4,6.32,-10,2.19,.086,25)]),horizontal,1,1)
  show('beam',join([box(-3.4,5.98,-10,2,.92,25),box(-3.4,6.58,-10,2.34,.37,25)]),horizontal)
  show('lintels',join([box(5.17,5.03,-9,.46,.25,25),box(5.17,6.91,-9,.46,.25,25)]),horizontal)
  show('shops',join([box(6.52,3.83,-10,2.34,7.7,28),box(5.28,.21,-10,.89,.44,28)]),vertical,.87)
  const doors = [], frames = []
  for (let i=0; i<4; i++) {
    const z = 1-i*6.37
    doors.push(box(5.32,1.43,z,.17,2.86,1.9))
    for (const s of [-1,1]) {
      frames.push(box(5.16,1.66,z+s,.22,3.32,.12))
      frames.push(stroke([[5.14,2.72,z+s],[5.14,3.27,z+s*.71],[5.14,3.72,z]],.07))
    }
  }
  for (let i=0; i<4; i++) {
    const z = 1-i*6.37
    for (let j=-3; j<=3; j++) frames.push(box(5.17,1.45,z+.246*j,.085,2.9,.039))
    for (const y of [.76,1.37,2.44]) frames.push(box(5.17,y,z,.085,.039,1.96))
  }
  show('doors',join(doors),vertical,.25,2)
  show('jamb',join(frames),vertical,.57,1)
  const trims = []
  for (const z of [1,-6,-13]) {
    for (let j=0; j<12; j++) {
      const k = z+(j-6)*.48
      trims.push(stroke([[3.07,2.78,k],[3.07,2.64,k+.14],[3.07,2.73,k+.36],[3.07,2.78,k+.48]],.023))
      trims.push(oval(3.08,2.67,k,.035,.12,.035,8))
    }
  }
  show('fringe',join(trims),vertical,1,1)
  show('silk',join([awning(1),awning(-6),awning(-13)]),horizontal)
  const urns = [], beds = []
  for (const [x,z] of [[3.3,2.68],[-2.66,4.1],[-2.43,-.65],[3.3,-4],[-2.43,-7],[3.3,-12]]) {
    urns.push(turn([[0,.54],[.12,.54],[.16,.28],[.31,.21],[.42,.47],[.77,.66],[.82,.69],[.88,.69]],28).translate(x,0,z))
    beds.push(garden(x,z))
  }
  show('urns',join(urns),strata,1,1)
  show('roses',join(beds),vertical)
  const garlands = []
  for (let j=0; j<5; j++) {
    const z = 2-4.7*j
    garlands.push(colour(box(5.06,5.43,z,.75,.26,3.32),0xffeee1))
    for (let i=0; i<12; i++) {
      const x = 4.6+rand()*.33
      const pos = z+(rand()-.5)*3.3
      garlands.push(colour(oval(x,5.61+rand()*.23,pos,.18,.22,.25,8),0x377241))
      garlands.push(colour(oval(x-.11,5.67+rand()*.31,pos,.14,.13,.13,7),i%3 ? 0xeb1534 : 0xffddf2))
    }
  }
  show('balconies',join(garlands),horizontal)
  const flags = []
  for (let i=-5; i<6; i++) for (let j=-26; j<10; j++) {
    const flag = new PlaneGeometry(1,1,5,5).rotateX(-PI/2).translate(i+.5,0,j+.5)
    const base = new Color(rand()<.2 ? 0x98a3c2 : 0x5781b8)
    flags.push(colour(flag,({ x,z }) => {
      const beam = Math.cos((z-.54*x)*2+.13*(rand()-.5))
      const sun = Math.min(1,Math.max(0,2*(beam+.25))) * Math.min(1,Math.max(0,3-x))
      return base.clone().multiplyScalar(.34+.63*rand()).lerp(new Color(0xfff0c2),sun*.92)
    }))
  }
  show('onyx',join(flags),horizontal,.9)
  show('parapet',join([box(-5,.38,-7,1,.76,34),box(-5,.79,-7,1.06,.13,34)]),horizontal)
  const roofs = [], city = [], trees = []
  for (let i=0; i<10; i++) {
    const x = (rand()-.53)*100, z = -42-rand()*54
    const h = rand()*8+1
    if (x<14) continue
    city.push(box(x,h/2-4,z,5,h+8,6))
    roofs.push(turn([[0,2.44],[.48,2.34],[1.42,1.68],[1.96,.67],[2.97,.076]],14).translate(x,h,z))
    if (i%3) trees.push(oval(x+2,h,z+2,1.08,5.74,1.05,9))
  }
  for (let j=0; j<7; j++) {
    const x = -43+4.65*j, z = -46+.44*j, h = 3.4+rand()*3
    city.push(turn([[-4,1.31],[h,1.26],[h+.21,1.51],[h+.44,1.5],[h+.64,1.12],[h+3,1]],14).translate(x,0,z))
    roofs.push(turn([[h+3,1],[h+3.24,1.19],[h+4,.91],[h+5.5,.13]],16).translate(x,0,z))
  }
  city.push(box(-30,-.9,-44,38,6,8))
  const bridge = sheet(36,4,(u,v) => {
    const arc = Math.sin(Math.PI*u)
    return [-7+14*u,2+4*arc+v*(5-4*arc),-22]
  })
  city.push(bridge,box(-6,3,-22,2.5,7,2.5),box(6,3,-22,2.5,7,2.5))
  show('coping',box(0,7.13,-22,14.8,.22,1.48),horizontal,1,1)
  show('port',join(city),vertical)
  show('onion',join(roofs),vertical,1,2)
  show('cypress',colour(join(trees),0x235755),vertical)
  const sea = sheet(92,87,(u,v) => [125*(u-.5),-3,-26-98*v])
  show('lagoon',colour(sea,() => new Color(rand()>.7 ? 0xdefaff : 0x1495ec)),horizontal)
  const tower = turn([[-28,12],[0,12],[1,9],[54,7],[57,12],[62,12],[63,6],[89,5],[92,8],[95,8],[96,4],[118,3]],18)
  show('tower',tower,vertical,1,0,[33,0,-591])
  const crown = turn([[90,8],[95,8],[96,4],[117,3],[120,7],[125,4],[133,1],[145,.1]],18)
  show('spire',crown,vertical,1,1,[33,0,-591])
  show('island',oval(0,0,0,56,19,38,12),vertical,.82,0,[33,-16,-591])
  profile(join([box(-3.4,5.9,-10,2,1,25),new CylinderGeometry(5,12,115,10).translate(33,57,-591)]))
}
