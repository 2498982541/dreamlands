import type { Vec3 } from '../../core/frames.ts'
import type { LightProfile, RealmStyle } from '../../core/site.ts'
import { chartX, chartZ, clamp, mix, smooth } from '../../terrain/field.ts'
import { road } from '../../terrain/lines.ts'
import paths from '../../../content/world/roads.json' with { type:'json' }

export const origin:Vec3=[-2800,0,1983.2896]
export const inks:RealmStyle={id:'impasto',inks:[0xfff8f4,0xfff2de,0xe2efff],paper:0xffedd5,shadowFloor:.075}
export const sun:LightProfile={name:'Skai',sky:true,sun:true,direct:0xffe2b8,ambient:0xabbedf,
  horizon:0xf0d5bd,hazeDistance:4800,time:{mode:'clock'}}
export const high:LightProfile={...sun,name:'Granite',direct:0xffe5ca,ambient:0xb6caff,horizon:0xb9c9e1,hazeDistance:5100}

// Project onto a finite stretch of road. Only segments in the same 32 m square
// can affect a ledge, even where a spur folds back alongside the climb.
export function trail(points:Vec3[],reach:number) {
  const segments=points.slice(1).map(([x,y,z],i)=>{
    const [a,b,c]=points[i],u=x-a,v=z-c
    return {a,b,c,u,v,rise:y-b,inv:1/(u*u+v*v)}
  })
  const cells=new Map<number,typeof segments>()
  const cell=(x:number)=>Math.floor(x/32)
  for(const s of segments) {
    const {a,c,u,v}=s
    for(let i=cell(Math.min(a,a+u)-reach);i<=cell(Math.max(a,a+u)+reach);i++)
      for(let j=cell(Math.min(c,c+v)-reach);j<=cell(Math.max(c,c+v)+reach);j++) {
        const k=i+j*1024
        if(!cells.has(k)) cells.set(k,[])
        cells.get(k)!.push(s)
      }
  }
  return (x:number,z:number)=>{
    let d2=reach*reach,height=0,cross=0
    for(const {a,b,c,u,v,rise,inv} of cells.get(cell(x)+cell(z)*1024)??[]) {
      const dx=x-a,dz=z-c,t=clamp((dx*u+dz*v)*inv)
      const d=(dx-t*u)**2+(dz-t*v)**2
      if(d<d2) {d2=d;height=b+t*rise;cross=dz*u-dx*v}
    }
    const d=Math.sqrt(d2)
    return {d,height,side:cross<0?-d:d}
  }
}

const line=road(paths['Hatheg-Kla'])
const points:Vec3[]=[]
export const distances=[0]
for(let i=0;i<line.length;i+=2) {
  const x=chartX(line[i])-origin[0],z=chartZ(line[i+1])-origin[2]
  if(i) {
    const [a,,b]=points.at(-1)!
    distances.push(distances.at(-1)!+Math.hypot(x-a,z-b))
  }
  points.push([x,0,z])
}
export const length=distances.at(-1)!
export const foot=distances[11]
export function roadPoint(m:number):Vec3 {
  let i=1
  while(m>distances[i]) i++
  const [x,,z]=points[i-1],[a,,b]=points[i]
  const t=(m-distances[i-1])/(distances[i]-distances[i-1])
  const lower=clamp((m-180)/(foot-180))
  const upper=clamp((m-foot)/(length-foot-27))
  // Shorter strides round the inside of the bend must stay below the slide grade.
  const bend=m-distances[18]
  const y=72-30*smooth((m-50)/97)+250*(lower-.064*Math.sin(6.28*lower))+648*upper
    +3.4*Math.sin(m*.029)*Math.sin(upper*Math.PI)*smooth((Math.abs(bend)-46)/87)
    -.21*bend*Math.exp(-((bend/46)**2))
  return [mix(x,a,t),y,mix(z,b,t)]
}
export const route=distances.flatMap((end,i)=>{
  if(!i) return [roadPoint(0)]
  const start=distances[i-1],n=Math.ceil((end-start)/9)
  return Array.from({length:n},(_,j)=>roadPoint(start+(end-start)*(j+1)/n))
})
export const ledge=trail(route,212)
export const desertPin:Vec3=[-400,142,-414.144]

export function relief(x:number,z:number,base:number) {
  const r=Math.hypot(x,z)
  const a=Math.atan2(z,x)+.00044*r
  const crests=Math.sin(a*5+1.7)+.64*Math.sin(a*11)+.39*Math.cos(a*17-.019*r)
  const edge=1+.137*crests+.047*Math.sin(a*30+.042*r)
  const gully=Math.abs(Math.sin(a*7+.71*Math.cos(r*.008)))
  const u=Math.max(0,(r-26)/edge)
  const rib=smooth(u/120)*(1-smooth((u-320)/330))
  const tooth=12*Math.sin(x*.069-z*.023)+7*Math.sin(x*.13+z*.19)+3*Math.sin(x*.39-z*.21)
  const cliff=940-1.24*u-110*smooth(u/75)-63*smooth((u-130)/45)
    +rib*(tooth+51*crests-107*(1-gully)**3+35*Math.sin(.043*u+crests))
  const toe=base+smooth((694-r)/300)*(13+tooth*.6)
  let y=mix(toe,Math.max(toe,cliff),smooth((710-r)/140))
  const {height,d,side}=ledge(x,z)
  // The south shoulder masks the foot, so the distant summit hangs at nearly
  // the same elevation while its ravines open out into individual valleys.
  const buttress=height-42-.67*d+rib*(tooth+23*crests)
  y=mix(y,Math.max(y,buttress),smooth((116-d)/77))
  const desert=smooth((z-623)/145)
  const margin=d-3.3-.63*Math.sin(x*.21-z*.15)-.3*Math.cos(.63*x+.12*z)
  const drift=1.9*Math.cos(x*.083+z*.15)+2.1*Math.sin(x*.019-z*.039)
  const ridge=side>0?16+drift*2.7:-19-drift*1.31
  const shelf=side>0?drift-.81:drift*1.6-1.1
  const slope=mix(ridge,shelf,desert)
  const ripple=desert*smooth((d-13)/51)*(.47*tooth+8*Math.sin(x*.028+z*.018))
  const crown=height+slope*smooth((d-4.8)/20)+ripple
  const cut=mix(crown,y,smooth((d-6)/(38+164*desert)))
  y=mix(y,cut,smooth((r-23)/19))
  if(r<92){
    const cap=940-.31*Math.max(0,r-24)-smooth((r-29)/46)*17
    y=mix(940,Math.min(y,cap),smooth((r-23)/16))
    y=mix(height,y,smooth((d-5)/12))
  }
  const pin=Math.hypot(x-desertPin[0],z-desertPin[2])
  y=mix(y,142,smooth((137-pin)/90))
  // Turf holds in the hollows as far up as the bend.
  const sod=Math.sin(x*.19+z*.11)+Math.sin(z*.23-x*.07)+.7*Math.sin(x*.53-z*.41)
  const ground=margin<0 && r>29?'road':y+tooth*2>790?'snow':tooth+drift>14?'stone':
    desert>.4 || pin<330 ? 'stone' : sod>(y-430)*.006-.45?'meadow':'basalt'
  return {height:y,ground,wetness:ground==='road'?.77:.36,excluded:r<15.5}
}
