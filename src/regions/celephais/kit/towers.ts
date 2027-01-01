import { Model, blue, brass, gilt, ivory, shade, sides, tau } from './model.ts'
import { arch, column, dome, flutes, ring, spike } from './ornament.ts'
import { windowBay } from './houses.ts'
import { sizes, type PartName } from './parts.ts'

const { PI, sin, cos } = Math

export function arcade(b: Model, y: number, r: number, h: number, n: number) {
  const span = 2*r*sin(PI/n), z = r*cos(PI/n), rise = Math.min(.34*h,.56*span)
  const shaft = h-rise-.15, thick = Math.min(span*.083,shaft*.068)
  for (let i=0;i<n;i++) b.at(0,y,0,i*tau/n,() => {
    column(b,-span/2,0,z,shaft,thick,7)
    b.at(0,0,z,0,() => arch(b,shaft,span*.5,rise,h,3*thick,thick*.68,5,ivory,.29))
  })
  b.disc(ivory,0,y+h-.11,0,r*1.15,.23,n*2)
}

function gallery(b: Model, y: number, r: number, n: number) {
  b.turn(ivory,0,0,[[y-.53*r,r*.55],[y-.3*r,r*.69],[y-.11*r,r],[y,r],[y,0]],n*3)
  b.turn(gilt,0,0,[[y-.124*r,1.01*r],[y-.066*r,r*1.01]],n*3)
  const h = Math.min(1.28,r*.41)
  b.turn(ivory,0,0,[[y+h*.83,.96*r],[y+h,.99*r],[y+h,.87*r]],n*2)
  const w = r*.93*sin(PI/n), z = r*.93*cos(PI/n)
  for (let i=0;i<n;i++) b.at(0,y,0,i*tau/n,() => {
    b.rod(brass,[-w*.68,-.47*r,z*.61],[-w,-.107*r,z],.055*r,5,r*.027)
    b.box(ivory,-w,.43*h,z,.15,.9*h,.16)
    b.rod(ivory,[-w,.05*h,z],[w,.85*h,z],.052,4)
    b.rod(gilt,[w,.05*h,z],[-w,.85*h,z],.049,4)
    b.repeat(spike,-w,h,z,h*.63)
  })
}

function pagoda(b: Model, y: number, r: number, h: number) {
  for (let i=0;i<8;i++) b.at(0,y,0,i*PI/4,() => {
    const profile = (u: number,v: number) => {
      const t = (1-u)**2, edge = (1-v*2)
      const radius = r*(.061+.84*t)
      return [radius*Math.tan(PI/8)*edge,h*(u+.18*t*edge**4),radius] as const
    }
    b.patch(blue,8,6,profile)
    b.patch(gilt,8,1,(u,v) => profile(u,v*.092))
    b.patch(gilt,6,1,(u,v) => {
      const [x,y,z] = profile(0,1-u)
      return [x,y+.094*v,z]
    })
    b.repeat(spike,r*.371,.16*h,r*.897,.2*h)
  })
}

export function tower(b: Model, name: PartName) {
  const [width,,h] = sizes[name], r = width*.5
  const light = name==='lighthouse', thin = h===28, curled = h===40 || h===52, double = h>=52
  const shaft = r*(light ? .66 : thin ? .44 : .58), base = h*.148
  const top = h*(double ? .527 : .661), outer = light ? .97*r : r*.92, rise = double ? h*.119 : h*.146
  b.turn(ivory,0,0,[[0,r],[.34,r],[.37,.91*r],[.76,.91*r],[.8,r*.78],[1,r*.78],[1,0]],24)
  if (!thin) arcade(b,.99,.735*r,base-1,light ? 10 : 7)
  b.turn(shade,0,0,[[.93,shaft*.86],[base,shaft*.86]],24)
  b.at(0,.92,shaft*.86,0,() => windowBay(b,1.48,2.62,true))
  b.disc(ivory,0,base,0,.83*r,.4,32)
  flutes(b,base+.28,top-base-.2,shaft,shaft*.89,light ? 28 : 20)
  for (const y of [base+.74,top-.98*r]) ring(b,y,shaft*1.035,shaft*.34,14)
  if (thin || light) ring(b,h*.382,shaft,.3*shaft,14)
  if (light) {
    for (let i=0;i<10;i++) b.at(0,base+4,0,tau*i/10,() => {
      for (const s of sides) b.box(gilt,s*1.18,9,6.36,.14,18,.22)
      b.at(0,0,6.36,0,() => arch(b,18,1.24,1.95,20.3,.25,.18,8,ivory,.22))
    })
    gallery(b,base+.6,r*.94,12)
  }
  gallery(b,top,outer,10)
  arcade(b,top,outer*.72,rise,light ? 10 : 7)
  let roof = top+rise
  if (double) {
    gallery(b,roof+.38,outer*.9,9)
    arcade(b,roof+.38,outer*.61,rise*.95,8)
    if (light) {
      b.disc('glass',0,roof+.42,0,4.12,rise*.87,24)
      b.turn('glass',0,0,[[roof+.48,4.18],[roof+rise*.92,4.18]],32,0xffefa1)
      for (let i=1;i<=5;i++) b.disc(gilt,0,roof+i*rise/6,0,4.27,.17,24)
    }
    roof += rise*.95+.38
  }
  ring(b,roof,.74*outer,.27*outer,12)
  roof += .27*outer
  const height = (h-roof)*(light ? .69 : .51)
  if (curled) pagoda(b,roof,r,height)
  else dome(b,roof,r*(thin ? .54 : .72),height,gilt,light ? 24 : 16,!light)
  const finial = h-roof-height
  b.turn(gilt,0,0,[[roof+height-.34,r*.091],[roof+height+.14,r*.112],
    [roof+height+.24*finial,r*.079],[h-.63*finial,r*.105],[h,0]],16)
  b.oval(gilt,0,h-.69*finial,0,r*.14,.135*finial,r*.14,10)
}
