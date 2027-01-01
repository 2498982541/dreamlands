import { blue, brass, gilt, ivory, shade, sides, tau, Model, type P } from './model.ts'
import type { Material } from './parts.ts'

const { sin, cos, PI } = Math
const leaf = new Model('ginkgo')
leaf.patch(gilt,1,12,(u,v) => {
  const a = 2.16*(v-.5), r = u ? .69-.035*cos(v*tau*6) : .045
  return [-sin(a)*r,.19+cos(a)*r,u ? .05+.038*cos(v*tau*6) : .018]
})
leaf.quad(gilt,[-.024,0,.02],[.024,0,.02],[.04,.31,.02],[-.04,.31,.02])
export const fan = leaf.surfaces()[0]

const bud = new Model('lotus finial')
bud.turn(gilt,0,0,[[0,.185],[.08,.2],[.15,.09],[.29,.19],[.39,.18],[.55,.09],[.63,.11],[1,0]],8)
export const spike = bud.surfaces()[0]

export function band(b: Model, w: number, y: number, z: number, h: number) {
  b.box(blue,0,y+h*.5,z,w,h,.12)
  for (const t of [y,y+h]) b.box(gilt,0,t,z+.05,w,h*.11,.1)
  const n = Math.floor(w/(h*1.4))
  for (let i=0;i<n;i++) b.repeat(fan,w*((i+.5)/n-.5),y+.04*h,z+.063,h)
}

export function ring(b: Model, y: number, r: number, h: number, n: number) {
  b.turn(blue,0,0,[[y,r],[y+h,r]],n*2)
  for (const t of [y,y+h]) b.turn(gilt,0,0,[[t-h*.06,r*1.02],[t+h*.06,r*1.02]],n*2)
  for (let i=0;i<n;i++) b.at(0,y,0,i*tau/n,() => b.repeat(fan,0,h*.04,r,h))
}

export function steps(b: Model, w: number, h: number, d: number, n: number) {
  for (let j=0;j<n;j++) {
    const z = d*(.5-(j+.5)/n), y = h*(j+1)/n
    b.box(ivory,0,y/2,z,w,y,d/n)
    b.box(ivory,0,y-.036,z+d/(2*n),w,.072,.088)
  }
}

export function column(b: Model, x: number, y: number, z: number, h: number, r: number, n = 10) {
  b.turn(ivory,x,z,[[y,r*1.44],[y+.09*h,r*1.44],[y+.12*h,r],[y+.85*h,.86*r],[y+h,r*1.5]],n)
  for (const f of [.1,.86]) b.turn(gilt,x,z,[[y+h*f,r*1.16],[y+h*(f+.023),r*1.16]],n)
  b.turn(brass,x,z,[[y+h*.89,r*1.06],[y+h*.96,r*1.52],[y+h*.99,r*1.56]],n)
  b.box(ivory,x,y+h*.98,z,r*3.22,h*.045,r*3.22)
}

export function flutes(b: Model, y: number, h: number, r: number, top: number, n: number) {
  b.patch(ivory,4,n*4,(u,v) => {
    const a = v*tau, radius = (r+(top-r)*u)*(1+.025*cos(n*a))
    return [radius*sin(a),y+h*u,-radius*cos(a)]
  },undefined,.27)
}

export function rail(b: Model, w: number, y: number, z: number, h: number, count: number) {
  b.box(ivory,0,y+.07*h,z,w,h*.14,.36)
  b.box(ivory,0,y+.915*h,z,w,h*.17,.4)
  b.box(gilt,0,y+.83*h,z,w,h*.036,.405)
  for (let i=0;i<=count;i++) {
    const x = (i/count-.5)*(w-.28)
    if (i===0 || i===count) b.box(ivory,x,y+h*.5,z,.27,h,.35)
    else b.turn(ivory,x,z,[[y+.12*h,.13],[y+.27*h,.083],[y+.46*h,.119],[y+.72*h,.067],[y+.86*h,.114]],6)
  }
}

// Open barrel vault. Spandrels extend to the deck and the two faces carry raised archivolts.
export function arch(b: Model, spring: number, r: number, rise: number, top: number, depth: number,
  rim: number, n = 12, face: Material = ivory, pointed = 0) {
  const arc = (u: number, inset: number, z: number): P => {
    const a = PI*u
    return [-(r+inset)*cos(a),spring+(rise+inset)*sin(a)*(1-pointed*Math.abs(cos(a))),z]
  }
  b.patch(shade,n,1,(u,v) => arc(u,0,(v-.5)*depth))
  b.box(ivory,0,top-rim*.05,0,2*(r+rim),rim*.1,depth)
  for (const s of sides) b.at(0,0,0,s<0 ? PI : 0,() => {
    const z = depth/2
    b.patch(face,n,1,(u,v) => v ? [-r*cos(PI*u),top,z] : arc(u,0,z))
    b.patch(ivory,n,1,(u,v) => arc(u,v*rim,z+rim*.19))
    b.patch(ivory,n,1,(u,v) => arc(u,0,z+v*rim*.19))
    b.patch(gilt,n,1,(u,v) => arc(u,(.74+.11*v)*rim,z+rim*.2))
  })
}

export function dome(b: Model, y: number, r: number, h: number, m: Material, ribs: number, onion = false) {
  b.disc(gilt,0,y,0,r*1.06,.065*h,ribs*2)
  const section = (u: number) => onion ? r*(1-u*u)*(1+.08*sin(2*PI*u))**2 : r*cos(u*PI/2)
  const point = (u: number,a: number,radius: number): P =>
    [radius*sin(a),y+h*(.05+.95*(onion ? u : sin(u*1.48))),radius*cos(a)]
  b.patch(m,10,ribs*3,(u,v) => point(u,PI-tau*v,section(u)),undefined,.34)
  for (let i=0;i<ribs;i++) b.patch(gilt,9,2,(u,v) => {
    const a = tau/ribs*(i+.09-.18*v)
    return point(u*.97,a,section(u*.97)+r*(v===.5 ? .032 : .003))
  })
}
