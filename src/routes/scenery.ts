import { crossing } from './celephais-serannian/weather.ts'
import { Group, Mesh, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import type { Vec3 } from '../core/frames.ts'
import { random } from '../core/random.ts'
import { Shapes, tau } from '../travel/shapes.ts'
import type { Curve, Passage } from './path.ts'

const treadCount = (length: number) => Math.ceil(length/.44)

function section(part: Curve,vertical=false) {
  const p = new Vector3(), f = new Vector3(), side = new Vector3(), up = new Vector3()
  return (t: number,x: number,y: number): Vec3 => {
    part.at(part.length*t,p,f)
    if (vertical) side.set(1,0,0)
    else side.set(-f.z,0,f.x).normalize()
    up.crossVectors(side,f)
    return p.add(part.offset).addScaledVector(side,x).addScaledVector(up,y).toArray()
  }
}

function enclosure(root: Group,part: Curve,id: string) {
  const at = section(part,id==='leng-well')
  const steps = id==='koth' || id==='sarkomand'
  const spiral = id==='sarkomand'
  const n = id==='koth' ? Math.ceil(part.length/1.26) : treadCount(part.length)
  if (steps) {
    const s = new Shapes()
    const giants = id==='koth'
    if (giants) {
      // Rubble worn into a ramp alongside the yard-high steps. The curve is its centreline.
      const cuts = Math.ceil(part.length/.21)
      s.grid(2,cuts,(_,v) => Math.round(v*cuts)%5 ? 0x736969 : 0x80736b,
        (u,v) => at(v,2.6*u-1.3,0))
    }
    for (let i=0; i<n; i++) {
      const a = at(i/n,0,0), b = at((i+1)/n,0,0)
      const tread = (a[1]+b[1])*.5-.06
      const rise = i+1<n ? (b[1]+at((i+2)/n,0,0)[1])*.5-.06 : b[1]-.06
      s.grid(1,2,(_,v) => v===1 ? 0x151426 : i%3 ? 0x777e8f : 0x9f9085,(u,v) => {
        const [x,,z] = at((i+Math.min(1,v*2))/n,giants ? -8+6.7*u : (u-.5)*(spiral ? 4 : 6),0)
        return [x,v===1 ? rise : tread,z]
      })
      if (i%(13)===0) {
        const p = at(i/n,1.82,.37)
        s.oval(0xffbb52,p,[.11,.24,.11],6)
        s.rod(0x493539,p,at(i/n,1.82,-.5),.066)
      }
    }
    root.add(s.mesh('treads'))
  }
  const s = new Shapes()
  const count = Math.ceil(part.length/3)
  if (spiral) {
    const [x,y,z] = at(0,0,0)
    const top = y+(part.start ? 0 : 5), bottom = at(1,0,0)[1]-(part.start ? 5 : 0)
    s.grid(36,45,0x464556,(u,v) => {
      const a = u*tau, h = top+v*(bottom-top)
      const r = 10.8+.45*Math.sin(9*a+h*.7)
      return [x-7+r*Math.sin(a),h,z+r*Math.cos(a)]
    })
  } else {
    const radius = id==='night-gaunts' ? 25 : id==='koth' ? 14 : 8
    s.grid(24,count,(u,v) => (.5+.5*Math.cos(36*u+v*37))>.92 ? 0x665263 : 0x37364a,(u,v) => {
      const d = part.start+part.length*v
      const r = radius*(1+.2*Math.sin(7*tau*u+d*.17)+.06*Math.sin(15*tau*u-d*.29))
      return at(v,r*Math.sin(u*tau),r*Math.cos(u*tau)+1)
    })
  }
  root.add(s.mesh('shaft'))
}

const tunnels = new WeakMap<Passage,{ meshes:Mesh[]; colliders:MeshBVH[] }>()

export function tunnel(route: Passage) {
  const cached = tunnels.get(route)
  if (cached) return cached
  const root = new Group()
  if ((route.mode==='walk' && route.id!=='ladder') || route.id.startsWith('leng-') || route.id==='night-gaunts') {
    for (const part of route.segments) {
      if (route.id!=='night-gaunts' || part.start===0) enclosure(root,part,route.id)
    }
  }
  const meshes = root.children.slice() as Mesh[]
  const result = { meshes,colliders:meshes.map(m => new MeshBVH(m.geometry)) }
  tunnels.set(route,result)
  return result
}

function cliff(root: Group,part: Curve) {
  const s = new Shapes(), at = section(part)
  const rng = random('thok')
  for (let i=0; i<125; i++) {
    const f = .32+.67*rng(), x = (rng()>.5 ? 1 : -1)*(170+rng()*310)
    const [a,b,c] = at(f,x,(rng()-.5)*220)
    s.rod(i%3 ? 0x445272 : 0x778298,[a,b-1270,c],[a,b,c],72+rng()*94,.73,7)
    if (i%4===0) s.oval(0x94daec,[a,b-9,c],[2,16,2],6)
  }
  const [x,y,z] = at(1,0,0)
  s.oval(0x586171,[x,y-21,z],[540,21,540],28)
  for (let i=0; i<325; i++) {
    const a = x+(rng()-.5)*48, c = z+(rng()-.5)*48
    s.rod(0xc2bba7,[a,y,c],[a+rng(),y+.32*rng(),c+rng()],.09,.05,4)
  }
  root.add(s.mesh('thok-and-bones'))
}

function sea(root: Group,route: Passage) {
  if (route.id==='black-galley') {
    const moon = route.segments.at(-1)!
    const [x,y,c] = section(moon)(1,0,0)
    const lunar = new Shapes()
    const rng = random('far-side')
    lunar.oval(0x423953,[x,y-571,c],[1850,550,1850],54)
    for (let i=0; i<86; i++) {
      const a = x-52-rng()*180, b = c+(rng()-.5)*490, h = 12+rng()*92
      lunar.rod(i%4 ? 0x9b979b : 0x695b76,[a,y-22,b],[a+rng()*16,y+h,b],14,8,9)
      lunar.oval(0xfe3710,[a+13,y+6,b],[1,5,1],6)
    }
    root.add(lunar.mesh('grey-port'))
    return
  }
  root.add(crossing(route))
}

function leap(root: Group,part: Curve) {
  const s = new Shapes()
  const at = section(part)
  const [x,y,z] = at(.7,1100,1040)
  s.grid(46,32,(u,v) => Math.sin(49*u+22*v)+Math.sin(38*v)>1.02 ? 0x9bd4b1 : 0x3878bb,(u,v) => {
    const r = 930*Math.sin(Math.PI*v)
    return [x+r*Math.cos(tau*u),y+930*Math.cos(v*Math.PI),z+r*Math.sin(tau*u)]
  })
  root.add(s.mesh('earthrise'))
}

export function scenery(route: Passage) {
  const root = new Group()
  switch (route.id) {
    case 'black-galley':
    case 'celephais-serannian':
      sea(root,route)
      break
    case 'cats':
      leap(root,route.segments[1])
      break
    case 'night-gaunts':
      cliff(root,route.segments[1])
      break
    case 'kadath':
      break
  }
  for (const mesh of tunnel(route).meshes) root.add(mesh)
  return root
}
