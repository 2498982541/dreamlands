import { gilt, ivory, sides, tau, Model, type P } from './model.ts'
import { arch, column, fan, rail, spike, steps } from './ornament.ts'

const { PI, cos, sin } = Math
const rose = 'rose-crystal'
const faces = [0xff5281,0xffcdca,0xff7fa0,0xfa447c,0xffacbc,0xffdded,0xe55294,0xff7796]
const inner = [0x73186a,0xff6689,0xffebe8,0xef3359,0x73378c,0xf771ae,0xff955a,0x891351]

// Intergrown prisms share a growth direction. Tip, girdle and cloudy inclusion
// have different cuts, so they reflect at different angles as the eye moves.
function crystal(b: Model, r: number, h: number, lean: number, large: boolean) {
  const cut = b.rand()*.21+.57, phase = b.rand()*PI
  for (const core of large ? [true,false] : [false]) {
    const scale = core ? .73 : 1, height = h*(core ? .92 : 1)
    const n = large ? 8 : 6
    const point = (i: number,t: number,span: number): P => {
      const a = i*tau/n+phase+(core ? .42 : 0)
      return [r*span*scale*sin(a),t*height,r*span*scale*cos(a)+lean*t]
    }
    const m = core || !large ? 'glass' : rose
    for (let i=0;i<n;i++) {
      const tint = (core ? inner : faces)[i%8]
      const a = point(i,0,.78), d = point(i+1,0,.78)
      const p = point(i,cut+.08*(i%2),1), q = point(i+1,cut+.08*((i+1)%2),1)
      const e = point(i,.84,.69), f = point(i+1,.84,.69)
      const tip = point(0,1,0)
      b.quad(m,d,q,p,a,tint)
      b.quad(m,q,f,e,p,faces[(i+2)%8])
      b.quad(m,f,tip,tip,e,faces[(i+5)%8])
      if (!core && large && r>2.5) {
        b.rod(rose,a,p,r*.018,4)
        b.rod(rose,p,e,r*.018,4)
        b.rod(rose,e,tip,r*.018,4,.009)
      }
    }
  }
}

function crown(b: Model, y: number, r: number, h: number, n: number) {
  b.turn(rose,0,0,[[y,r],[y+.48,r*1.1],[y+.96,r],[y+1.64,r*.92],[y+2,0]],n*2)
  for (let i=0;i<n;i++) b.at(0,y,0,tau*i/n,() => {
    if(i%2===0) b.at(0,.84,r*.79,0,() => crystal(b,r*2.56/n,h*(.52+.22*(i%2)),.37*r,true))
    b.repeat(fan,0,.19,r*1.08,.12*r)
  })
  b.at(0,y,0,0,() => crystal(b,.48*r,h,0,true))
}

function gallery(b: Model, y: number, r: number, h: number, n: number) {
  const pitch = 2*r*sin(PI/n), z = r*cos(PI/n)
  b.disc(ivory,0,y-.74,0,r+1.76,.74,n*2)
  b.disc(gilt,0,y-.32,0,r+1.78,.13,n*2)
  for (let i=0;i<n;i++) b.at(0,y,0,i*tau/n,() => {
    column(b,-pitch/2,0,z,h*.67,.48,10)
    b.at(0,0,z,0,() => arch(b,.67*h,pitch*.5,.29*h,h,1.27,.42,8,rose,.49))
    for (const s of sides) b.at(s*(pitch*.5-.44),0,z+.35,0,() => crystal(b,.32,h*.87,.36,false))
    if (i!==0) b.at(0,0,z+1.12,0,() => rail(b,pitch+.37,0,0,1.19,4))
    b.repeat(spike,-pitch*.5,h,z,2.32)
  })
}

export function palace(b: Model) {
  for (let j=0;j<4;j++) b.disc(ivory,0,j*.93,0,28-.87*j,.93,56)
  b.at(0,0,28,0,() => steps(b,13,3.72,10,21))
  gallery(b,3.72,22,10.8,18)
  gallery(b,14.52,15.74,8.72,16)
  crown(b,23.24,14,34.76,18)
  for (let j=0;j<14;j++) b.at(0,14.1,0,(j+.5)*tau/14,() => {
    b.at(0,0,21.42,0,() => crystal(b,1.86,10.23+3.44*cos(j*PI),2.26,true))
  })
  for (const s of sides) {
    b.at(s*27,0,0,0,() => {
      b.disc(ivory,0,0,0,11.94,3.72,32)
      gallery(b,3.72,9.45,8.79,10)
      crown(b,12.51,7.29,23.63,10)
    })
    for (const t of sides) b.at(s*16,0,t*22.2,0,() => {
      b.disc(ivory,0,0,0,8.49,3.79,32)
      gallery(b,3.79,6.6,7.15,8)
      crown(b,10.94,5.73,t>0 ? 16.68 : 29.56,8)
    })
    for (let j=0;j<7;j++) b.at(s*(7.38+j*4.11),0,25.68-.017*j**4,.54*s,() => {
      crystal(b,1.48,7.4+3.11*sin(j),1.78,true)
      b.at(1,0,1,0,() => crystal(b,.82,4.94,2,false))
    })
  }
  for (let i=0;i<10;i++) b.at(0,3.72,0,i*tau/10,() => {
    b.at(0,0,10,0,() => crystal(b,.91,10.82,0,false))
  })
  b.disc(rose,0,3.76,0,8,.33,48)
  crystal(b,2.1,13.7,0,true)
}
