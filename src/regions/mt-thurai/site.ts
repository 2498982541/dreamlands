import { switchback } from '../_kit-middle/switchback.ts'
import type { Vec3 } from '../../core/frames.ts'
import { drift } from '../../terrain/grain.ts'
import { trail } from '../hatheg-kla/plan.ts'
import { place, mix, smooth, view } from '../_kit-middle/plan.ts'

export const path:Vec3[]=[[-204,-173.5,242],[-174,-170,211],[-83,-155,173],[9,-123,163],[-45,-79,114],
  [47,-44,82],[0,-21,57],[0,-21,44],[0,-21,35],[0,0,6],[0,0,0]]
export const way=switchback(path.slice(0,-3),18)
const upper=trail(path.slice(-4),15)
export function snow(x:number,z:number,base:number) {
  const r=Math.hypot(x,z),a=Math.atan2(x,z),p=z<41?upper(x,z):way(x,z)
  const cliff=-Math.max(0,r-9)*(.83+.18*Math.cos(7*a)+.1*Math.sin(12*a))
  const peak=mix(base,cliff,smooth((189-r)/70))
  const terrace=Math.hypot(x,z-44)
  const grade=mix(peak,p.height,smooth((15-p.d)/10))
  return mix(grade,-21,smooth((20-terrace)/9)*smooth((z-34)/2))
}
// Snow lies in the hollows and on the ledges of the summit and runs out in patches below.
function lies(x:number,z:number,base:number) {
  const r=Math.hypot(x,z)
  if(r>84) return false
  const h=snow(x,z,base),e=snow(x+2.5,z,base),w=snow(x-2.5,z,base),s=snow(x,z+2.5,base),n=snow(x,z-2.5,base)
  const steep=Math.hypot(e-w,s-n)/5, hollow=(e+w+s+n)/4-h
  const cover=.98-r/76-.62*Math.max(0,steep-.62)+.5*hollow+.75*(drift(x,z,15)-.5)+.6*(drift(x,z,5.2)-.5)+.34*(drift(x,z,1.9)-.5)
  return cover>.03
}
// Many feet have trodden the road down to the earth. New snow has blown over it in places.
function ground(x:number,z:number,base:number) {
  const d=(z<41?upper:way)(x,z).d, white=lies(x,z,base)
  const n=.6*drift(x,z,4.4)+.4*drift(x,z,1.6)
  if(d<2.4*(.45+n) && !(white && n>.62)) return 'road'
  return white?'snow':d<3.4+5*(n-.4)?'stone':n+.6*(drift(x,z,21)-.5)>.6 && Math.hypot(x,z)>62?'meadow':'stone'
}
export const site=place('mt-thurai',225,'rain-house-granite',117,[-228,-182,181,263],26,
  (x,z,b)=>[snow(x,z,b),ground(x,z,b)],[
    {...view([0,-19,57],[0,-15.1,44]),name:'white-capped-peak',reveal:{target:'rain-house-granite',minShare:.01}},view([-78,88,104],[0,-13,16]),view([-1,-18.82,48],[1,-18.2,41]),
    view([2.7,-19,54],[-1.9,-14.7,44])])
