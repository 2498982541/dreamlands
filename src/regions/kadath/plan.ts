import { Matrix4 } from 'three'
import { mapToFrame } from '../../core/coordinates.ts'
import type { Vec3 } from '../../core/frames.ts'
import { random } from '../../core/random.ts'
import type { Mason } from './towers.ts'

const { sin, cos, PI, abs, max, min, exp, hypot, floor }=Math
const tau=2*PI

export const origin=mapToFrame('surface',.5875,.0209,5010)
// Y of the court and its forecourt, of the halls, and of the polished round.
export const court=2, hall=22.54, round=22
export const inner=97, dais=56, outer=126
// The hall begins behind the portal with a vestibule before the stairs.
export const porch=320
export const nave={half:26,from:104,to:252,top:86}
export const stair={foot:304,head:252,risers:110,tread:.4,landing:2.6,west:13,east:23}
export const gate={near:430,far:454,width:24,height:50}
export const prow={half:62,end:612}
export const sill={half:24,from:outer+2,to:205}
// The shantak he gives stands under the open night.
export const perch:Vec3=[0,hall,-168]
// The one window: third bay west of the south door, high up.
export const eye={angle:-PI/6,y:262,width:27,height:64}
export const seats=Array.from({length:12},(_,i)=>PI/12+i*PI/6)
export const averted=7
export function seatAt(i:number) {
  const a=seats[i], turn=a+(i===averted ? 0 : PI)
  return new Matrix4().makeRotationY(turn).setPosition(sin(a)*76,hall,cos(a)*76)
}
export const lane=Array.from({length:14},(_,i):Vec3=>[(i%2 ? 1 : -1)*7.2,round,-52+floor(i/2)*6.6])

// Joints of the herald in metres, see sculpt/body.py. His right side has x below zero.
export const shoulder:Vec3=[-.238,2.095,-.030], elbow:Vec3=[-.312,1.655,-.050], throat:Vec3=[0,2.25,-.010]
export const brow=2.41

export function flight(z:number) {
  // Nosing line of the narrow stair, the landings after every quarter.
  const {foot,risers,tread,landing}=stair
  const run=(risers*tread+3*landing)/4+landing/4, d=max(0,foot-z), k=min(3,floor(d/run))
  const climbed=min((run-landing),d-k*run)
  return court+(hall-court)*min(1,(k*(run-landing)+climbed)/(risers*tread))
}

export interface Tier { y:number; corners:[angle:number,radius:number][] }
function tier(name:string,y:number,base:number,half:number,reach:number,n:number):Tier {
  const rng=random(name)
  return {y,corners:Array.from({length:n},(_,i)=>{
    const a=tau*i/n-PI+(rng()-.5)*.05, s=abs(sin(a))
    const lobe=cos(a)>0 ? min(reach/cos(a),half/max(s,.01)) : 0
    const own=base*(1+.09*sin(3*a+y)+.06*sin(5*a+2)+.13*(rng()-.5))
    return [a,max(own,lobe)]
  })}
}
export const tiers=[tier('foundation',-130,430,150,655,58),tier('terrace',-58,318,112,470,50),tier('summit',court,214,82,458,42)]
export function edge({corners}:Tier,a:number) {
  a=((a+PI)%tau+tau)%tau-PI
  const n=corners.length
  let i=corners.findIndex(c=>c[0]>a)
  if(i<0) i=0
  const [p,r]=corners[(i+n-1)%n], [q,s]=corners[i]
  const x0=sin(p)*r, z0=cos(p)*r, x1=sin(q)*s, z1=cos(q)*s
  // Where the ray at a meets the straight wall between two corners.
  const dx=x1-x0, dz=z1-z0, d=sin(a)*dz-cos(a)*dx
  return (x0*dz-z0*dx)/d
}

export function noise(x:number,y:number,period=0) {
  const i=floor(x), j=floor(y), u=x-i, v=y-j, f=u*u*(3-2*u), g=v*v*(3-2*v)
  const at=(a:number,b:number)=>{
    const h=sin((period ? ((a%period)+period)%period : a)*127.1+b*311.7)*43758.5453
    return h-floor(h)
  }
  return (at(i,j)*(1-f)+at(i+1,j)*f)*(1-g)+(at(i,j+1)*(1-f)+at(i+1,j+1)*f)*g
}
// The upper cliff, drawn out over the native rock like a horn. h is metres below
// the lowest terrace. Ribs run together downwards.
export const cliff=7000
export function rib(a:number,h:number) {
  const turns=a/tau
  const wander=1.1*noise(turns*14,h/620,14)+.5*noise(turns*40,h/210,40)
  const f=turns*23+wander, g=turns*61+2.2*wander+h/900
  const sharp=(x:number)=>(1-abs(2*(x-floor(x))-1))
  return {main:sharp(f)**1.25,small:sharp(g)}
}
export function rock(a:number,h:number) {
  const {main,small}=rib(a,h)
  const grow=min(1,h/90), spread=.13*h+470*(1-exp(-h/2300))
  const amp=grow*(34+min(230,.13*h))
  const ledge=6*noise(a*3,h/17)+9*noise(a*7,h/46)
  return edge(tiers[0],a)+5+spread-amp*(1-main)-.3*amp*(1-small)-grow*ledge
}

// The floor of the deepest gully at every height. Whatever lies behind the cliff stays inside it.
export function core(a:number,h:number) {
  const amp=min(1,h/90)*(34+min(230,.13*h))
  return edge(tiers[0],a)+5+.13*h+470*(1-exp(-h/2300))-1.3*amp-15*min(1,h/90)-90*min(1,h/400) // the land is laid in wide cells and cuts corners
}

export interface Tower { kind:Mason; x:number; y:number; z:number; k:number; tall:number; turn:number }
export const towers:Tower[]=[]
{
  const rng=random('unknown Kadath')
  const kinds:Mason[]=['great','brood','reed','stepped','keep','claws','lantern','comb','needles','bulb','broken']
  // Way in, flight out, and the line on which the window is seen from afar.
  const clear=(x:number,z:number,r:number)=>z>0 && abs(x)<78+r || z<0 && abs(x)<44+r
  function put(kind:Mason,a:number,d:number,y:number,k:number,tall=1,turn=a) {
    const x=sin(a)*d, z=cos(a)*d
    towers.push({kind,x,y,z,k,tall,turn})
  }
  // The great ones lean against the tower of the window, none like another.
  put('brood',.98,176,court,5.1,.94,.4)
  put('lantern',2.35,172,court,4.3,.92,1)
  put('stepped',-2.42,178,court,4.6,.95,.2)
  put('reed',-1.47,170,court,5.4,1,.7)
  put('great',1.66,186,court,3.5,.82)
  put('broken',-1.98,168,court,3.6,.9,2)
  put('claws',2.02,214,court,3.1,1.1,2.6)
  put('bulb',-.98,196,court,3.9,.8)
  put('comb',1.33,262,-58,3.7,1.12,1.5)
  put('keep',-1.24,268,-58,3.3,1.12,-1.2)
  put('keep',2.62,252,-58,2.8,1.2,2.7)
  put('brood',-2.75,262,-58,3.4,1,.9)
  put('great',-.62,286,-58,2.5,.86)
  put('great',.62,292,-58,2.9,.95)
  let last=''
  function crowd(t:Tier,count:number,inset:number,low:number,high:number) {
    for(let i=0;i<count;i++) {
      const a=tau*(i+.35*(rng()-.5))/count, d=edge(t,a)-inset-14*rng(), k=low+(high-low)*rng()**1.7
      const x=sin(a)*d, z=cos(a)*d
      if(clear(x,z,9*k)) continue
      if(towers.some(q=>q.y===t.y && hypot(q.x-x,q.z-z)<11*(q.k+k))) continue
      const seen=abs(a-tau-eye.angle)<.36 || abs(a-eye.angle)<.36
      let kind=kinds[floor(rng()*kinds.length)]
      while(kind===last || kind==='broken' || seen && (kind==='reed' || kind==='needles')) kind=kinds[floor(rng()*kinds.length)]
      last=kind
      put(kind,a,d,t.y,k,(seen ? .7 : .85)+.5*rng()*(seen ? .3 : 1),a+rng()*.8)
    }
  }
  crowd(tiers[2],22,26,1.1,2.1)
  crowd(tiers[1],34,24,1,2.5)
  crowd(tiers[1],24,78,.9,1.8)
  crowd(tiers[0],42,24,1,2.6)
  crowd(tiers[0],30,82,.9,1.9)
  // Farther down the ribs themselves turn into spires.
  for(let i=0;i<78;i++) {
    const h=50+1350*rng()**1.6, a0=tau*(i+rng())/78
    let a=a0, best=-1
    for(let j=-12;j<=12;j++) {
      const m=rib(a0+j*.012,h).main
      if(m>best) { best=m; a=a0+j*.012 }
    }
    const kind=(['needles','reed','needles','claws','comb','brood','needles','lantern'] as const)[floor(rng()*8)]
    const k=.7+1.5*rng()*(h>500 ? 1.3 : 1), d=rock(a,h)-5*k
    if(cos(a)>.94 && h<260) continue
    put(kind,a,d,-130-h+18*k,k,.9+.6*rng(),a+(kind==='comb' ? PI/2 : rng()))
  }
}
