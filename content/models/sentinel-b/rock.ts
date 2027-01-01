import { mix, sat } from './stone.ts'

// Piecewise planar noise. Interpolation within a tetrahedron leaves straight breaks.
let seed=7349
const table=Float32Array.from({length:65536},()=>{
  seed = Math.imul(1664525,seed)+1013904223|0
  return seed/2147483648
})
export function fracture(x:number,y:number,z:number) {
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z)
  const p=i+j*211+k*499
  x-=i; y-=j; z-=k
  let a=1,b=211,c=499
  if(x<y){const t=x;x=y;y=t;a=211;b=1}
  if(y<z){const t=y;y=z;z=t;c=b;b=499}
  if(x<y){const t=x;x=y;y=t;const l=a;a=b;b=l}
  return (1-x)*table[p&65535]+(x-y)*table[(p+a)&65535]+(y-z)*table[(p+a+b)&65535]+z*table[(p+a+b+c)&65535]
}

export function level(x:number,y:number,z:number){
  const a=Math.abs(x)
  const crest=Math.max(a-138,0)
  const v=Math.max(66-z-.12*x,.05*(z-71))
  const knee=76-.78*Math.abs(a-116+.1*(y-124))-.56*v
  const clavicle=.38*a-.95*crest-.47*Math.max(24-z,.7*(z-35))
  const fault=fracture((x+.13*y)/59,(y-.27*z)/76,(z-.21*x)/66)
  return y-mix(knee,clavicle+21,sat((y-183)/187))+fault*9+3*fracture(x/23,y/35,z/25)
}

export function strata(x:number,y:number,z:number){
  const h=level(x,y,z)
  const fault=fracture((x+.13*y)/59,(y-.27*z)/76,(z-.21*x)/66)
  const t=h/54-Math.floor(h/54)
  const bed=1-Math.min(1,t*2.52,(1-t)*1.65)*2
  const relief=6.3+1.55*fracture((x+30)/83,y/74,z/107)
  const split=fracture((x+.22*z)/21,(y-.23*z)/34,(z-.3*x+.3*y)/27)
  const columns=fracture((x+.15*y)/16,(z-.24*x+.2*y)/20,(y-.3*z)/48)
  const crag=fracture((x+.23*z+.16*y)/31,y/96,(z-.29*x+.36*y)/31)
  const wild=sat((132-y)/90+.55*sat(-z/83))
  const mass=1-.30*sat((x-61)/41)*sat((z-70)/53)
  return bed*relief*mass+fault*2.15+split*2.2+columns*2.8+wild*(6*crag-2*Math.abs(columns))
}

// Flutes splay from the temples towards the shoulder crests.
export function mane(x:number,y:number,z:number){
  const a=Math.abs(x)
  const lateral= Math.max(a-42,0)
  const v=a+.63*Math.max(0,78-z)+lateral*(y-555)*.0026+.10*(y-540)
  const curl=fracture(a/27,(y-2*z)/55,z/29)
  const t=(v+curl*7)/16
  return 4.7-18*Math.abs(t-Math.round(t))+curl*5
}
