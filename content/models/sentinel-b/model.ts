import { MeshoptSimplifier } from 'meshoptimizer'
import { hands } from './hands.ts'
import { heads } from './faces.ts'
import { mitres } from './mitres.ts'
import { strata, mane, fracture, level } from './rock.ts'
import { carve, save, join, sat, limb, oval } from './stone.ts'

const thigh=limb([132,182,-95,86],[145,203,-59,69],[127,249,65,51])
const shin=limb([123,249,71,59],[116,142,104,54],[113,20,148,62])
const up=limb([-147,415,-24,56],[-187,338,-64,59],[-198,323,-51,53])
const fore=limb([-199,324,-42,53],[-195,367,52,58],[-181,443,99,45])
const down=limb([137,411,26,54],[135,330,80,41],[139,251,146,49],[115,183,164,43],[96,91,176,40])

const ridge=limb([30,472,-80,46],[36,288,-195,42],[76,147,-226,31],[108,28,-231,38])
const spur=limb([118,410,-82,39],[149,238,-147,41],[172,95,-166,42],[202,27,-138,33])

function mountain(x:number,y:number,z:number){
  const a=Math.abs(x)
  const base=oval(x,y+138,z+36,310,244,226)
  const back=oval(x,y-210,z+107-.24*(y-210),157,278,129)
  let d=join(base,back,38)
  const bentZ=z+66*sat(x/85)
  if(z<0) {
    d=join(d,ridge(a,y,z),18)
    d=join(d,spur(a,y,z),20)
  }
  d=join(d,thigh(a,y,bentZ),18)
  d=join(d,shin(a,y,bentZ),23)
  d=join(d,oval(a-112,y+30,bentZ-108,121,132,106),31)
  d=join(d,oval(a-115,y+26,bentZ-146+.41*y,66,183,89),13)
  d=join(d,oval(a-108,y-68,z-26,92,151,115),24)
  d=join(d,oval(x,y-38,z-44+.21*y,135,141,115),28)
  d=join(d,oval(x,y-273,z+27,110,181,103),23)
  const fan=154+.57*a-.48*y
  const spurFront=235-.9*Math.abs(a-116+.12*y)-.49*y
  const ledge=Math.max(fan-.4*Math.max(0,a-112),spurFront)
  const talus=Math.max(z-ledge+68*sat(x/90),y-224+.46*Math.abs(a-111),a-205+.24*y,67-z)
  d=join(d,talus,19)
  d=join(d,oval(x,y-173,z+62,133,148,99),22)
  const rise=44*sat(a/144)-.18*Math.max(0,a-144)
  d=join(d,oval(x,y-393-rise,z-12,199,61,127),15)
  d=join(d,oval(x,y-435-rise*.76,z-1,180,51,121),8)
  d=join(d,oval(x,y-452,z+35-.46*(y-452),132,114,105),26)
  const collar=y-433-.37*a
  const bevel=Math.max(Math.abs(collar)-14,z-130+.00185*x*x+.5*collar,a-154,56-z)
  d=join(d,bevel,9)
  const neck=oval(a-45,y-508,z-10,60,93,79)
  d=join(d,neck,19)
  d=join(d,oval(x,y-349-rise,z-2,154,72,114),14)
  d=join(d,oval(x,y-281-rise,z+17,119,101,108),14)
  if(x<0){
    d=join(d,up(x,y,z),20)
    d=join(d,fore(x,y,z),7)
  }else d=join(d,down(x,y,z),6)
  return d
}

function field(x:number,y:number,z:number){
  let d=y>596 ? 32 : mountain(x,y,z)
  if(y<588 && Math.abs(d)<22){
    const hair=sat((y-427-.3*Math.abs(x))/20)*sat((z+99)/72)*sat((593-y)/20)
    d-=strata(x,y,z)*(1-hair)*sat((583-y)/39)+mane(x,y,z)*hair
  }
  if(y>456 && Math.abs(x)<111) d=join(d,heads(x,y,z),8*sat((592-y)/53)+.3)
  if((x< -60 && y>364 && z>31)||(x>0 && y<136 && z>93))
    d=join(d,hands(x,y,z),6)
  return d
}

await MeshoptSimplifier.ready
const rock=carve(field,1.46,680,231000)
mitres(rock)
for(const p of rock.vertices){
  const {x,y,z}=p, a=Math.abs(x)
  const band=sat((y-562)/32)*sat((693-y)/72)*sat((106-a)/13)
  p.y+=band*(z-23)*.13
  if(y>597 && a<100)continue
  const wild=sat((177-y)/131+.5*sat(-z/106))
  const texture=1-.72*sat((y-409)/81)-.72*sat((125-y)/57)*sat((z-134)/42)*sat(x/53)
  const l=level(x,y,z)/54,t=l-Math.floor(l)
  const plane=1-2*Math.min(t/.39,(1-t)/.61)
  const exposure=sat((z+146)/178)
  const terrace=1.9+2.65*exposure+fracture(x/76,y/68,z/69)
  p.y+=plane*terrace*sat((514-y)/92)*sat(y/34)*texture
  const scale=22
  const u=(x+.14*y+.22*z)/scale
  const v=(y-.37*z-.27*a)/(scale*1.24)
  const w=(z-.24*x+.22*y)/scale
  const f=fracture(u,v,w),g=fracture(v,w,u),h=fracture(w,u,v)
  const intensity=texture*(2.65+wild*1.45)*sat(y/14)
  const cut=fracture((x+.21*y)/14,(y-.41*z)/27,(z-.2*x+.14*y)/14)
  const chips=Math.abs(cut)-.34
  p.x+=intensity*(f+.39*chips)
  p.z+=intensity*(g-.36*chips)
  p.y+=intensity*(h+.32*chips)
}
await save(rock)
