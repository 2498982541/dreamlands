import type { Vector3 } from 'three'
import { Brush, radial, tau, v } from './brush.ts'

export const flowers = ['poppy','iris','magnolia','lavender','meadow','grass','reeds','rose','vine'] as const
export type Flower = typeof flowers[number]

export function bloom(b: Brush,p: Vector3,angle: number,size: number,kind: Flower) {
  const white=kind==='magnolia', rose=kind==='rose', iris=kind==='iris'
  const count=iris ? 6 : white ? 8 : rose ? 12 : kind==='poppy' ? 5 : 7
  const colours=white ? [0xffe5dc,0xfffbf6,0xffbbbc] : iris ? [0x6e44e8,0x969dff,0x432589] :
    rose ? [0xff4251,0xdf1043,0x91143c] : kind==='meadow' ? [0xfffce8,0xffede1,0xffccaa] :
    [0xff3922,0xff160c,0xad1126]
  const normal=radial(angle,.77,.64)
  const tangent=radial(angle+tau/4,1), up=v().crossVectors(normal,tangent)
  const layer=b.layer
  for (let i=0;i<count;i++) {
    const a=i*tau/count*(rose ? 4.6 : 1)+angle
    const dir=tangent.clone().multiplyScalar(Math.cos(a)).addScaledVector(up,Math.sin(a))
    const side=v().crossVectors(normal,dir).multiplyScalar((iris ? .26 : white ? .31 : .53)*size)
    const fold=iris ? i%2 ? .94 : -.42 : rose ? .37+.039*i : .17+.35*b.rng()
    const length=size*(rose ? 1-.065*i : 1)
    const at=(l: number,h: number,w: number)=>p.clone().addScaledVector(dir,length*l)
      .addScaledVector(normal,h*size).addScaledVector(side,w)
    const l=at(.69,fold*.7+.12,-1), r=at(.67,fold*.7+.13,1)
    const m=at(.8,fold*.62,0), tip=at(1.08,fold,-.17)
    b.layer=layer
    b.cut(p,r,m,colours[2],.88,dir)
    b.cut(p,m,l,colours[0],1,dir)
    b.cut(l,m,tip,colours[1],1.1,dir)
    b.cut(m,r,tip,colours[0],1,dir)
    b.layer=Math.max(layer,2)
    b.cut(l,tip,at(.99,fold+.17,-.85),colours[1],1.3,dir)
    b.cut(tip,r,at(1,fold+.11,.89),colours[1],1.16,dir)
    if (white || iris) b.cut(p,at(.54,.14,.08),at(.4,.16,-.16),0xffb831,1,dir)
  }
  b.layer=layer
  b.mass(p.clone().addScaledVector(normal,.13*size),size*.22,size*.19,size*.2,
    kind==='poppy' ? 0x37132c : rose ? 0xa20f2a : 0xffb019)
}

export function plant(b: Brush,kind: Flower) {
  const grass=kind==='grass', reed=kind==='reeds', vine=kind==='vine', rose=kind==='rose'
  const r=b.rng
  const count=grass ? 55 : reed ? 20 : vine ? 5 : rose ? 14 : kind==='lavender' ? 21 : 7
  for (let i=0;i<count;i++) {
    const a=i*2.4, f=r(), h=(.65+.45*r())*(vine ? 3 : rose ? 1.05 : reed ? 1.6 : grass ? .48 : .65)
    const origin=radial(a,f*(vine ? .12 : rose ? .26 : .22),-.04)
    b.layer=Math.floor(4*i/count)
    if (grass) {
      b.blade(origin,origin.clone().add(radial(a,.1+.28*r(),h)),.016+.019*r(),[0x789044,0xf5cb59,0xb8bd47,0x4a6d44][i%4])
      continue
    }
    const at=(t:number)=>origin.clone().add(v((vine ? .3 : .053)*Math.sin(4*t+a)*t,t*h,vine ? 0 : .1*t*t))
      .add(radial(a,t*(rose ? .47 : vine ? .07 : .16)))
    b.branch([origin,at(.5),at(1)],[.013,.009,.005],rose || vine ? 0x614633 : 0x76903d,3)
    for (let j=0;j<(vine ? 28 : rose ? 8 : 3);j++) {
      const t=vine ? r() : r()*.7, p=at(t)
      const pos=p.clone().add(radial(a+j*2.4,vine ? .24 : .14,vine ? -.16 : reed || kind==='iris' ? .52 : .09))
      b.blade(p,pos,vine ? .12 : rose ? .056 : .028,[0x225943,0x497334,0x879238][j%3],.65)
    }
    if (vine) continue
    if (reed) {
      if (i%3===0) b.branch([at(.84),at(1),at(1.05)],[.021,.031,.004],0x7c4823,5)
    } else if (kind==='lavender') {
      for (let j=0;j<6;j++) b.mass(at(.8+.04*j),.024,.032,.024,j%2 ? 0xb284ef : 0x7054ae,3)
    } else bloom(b,at(1),a,kind==='meadow' ? .062 : kind==='magnolia' ? .14 : .104,kind)
  }
}
