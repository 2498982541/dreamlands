import type { BakeContext } from '../../core/site.ts'
import { Body, Pearl, copies, floor, granite, gilt, sun, rose, jade, milk, pearl, pose, fixed, sides, polar, tau, range, type P } from '../_kit-pearl/stone.ts'
import { gate, grades } from './plan.ts'

// Full treads meet a smoothly climbable collision slope. On the level
// the same local east/north chart continues through every curved street.
function stair(m:Pearl,r:number,y:number,s:number,h:number) {
  const count=Math.round((y-h)/.186),run=(s-r)/count,step=(y-h)/count
  const edge=(u:number,d:number,b:number):P=>[d*Math.sin((2*u-1)*gate),b-h,d*Math.cos((2*u-1)*gate)-s]
  if(m.level>=2) {
    m.patch(floor,4,1,(u,v)=>edge(u,v?r:s,v?y:h))
    return
  }
  for(let i=0;i<count;i++) {
    const d=s-i*run,b=h+i*step
    m.patch(i%5===0?granite:rose,4,1,(u,v)=>edge(u,d,b+step*v-.019*v))
    m.patch(i%5===0?gilt:milk,4,1,(u,v)=>edge(u,d-v*.024,b+step-.019*(1-v)),.81)
    m.patch(floor,4,1,(u,v)=>edge(u,d-.024-(run-.024)*v,b+step))
  }
}

function hoop(m:Pearl,r:number,y:number,w:number,c:number,n:number) {
  m.patch(c,n,1,(u,v)=>polar(r-v*w,u*tau,y))
}

export function mosaic(m:Pearl) {
  for(const r of [4.81,6.33,6.59]) hoop(m,r,.024,.147,gilt,60)
  hoop(m,6.17,.011,1.13,granite,60)
  m.around(24,5.61,.023,i=>{
    const tile=(x:number,z:number):P=>[x,0,z]
    m.face(i%3?milk:jade,tile(0,.46),tile(.58,0),tile(0,-.46),tile(-.58,0))
    m.face(sun,[0,.006,.24],[.24,.006,0],[0,.006,-.24],[-.24,.006,0])
  })
  m.band(gilt,.75,3.79,.12,32)
  m.band(gilt,2.87,1.9,.1,32)
  m.around(12,3.769,.24,()=>m.petal(gilt,0,0,0,.51,.53,.12))
}

export function paving(ctx:BakeContext,body:Body) {
  const m=new Pearl(),ground=new Pearl(),inlay=new Pearl()
  const n=200
  for(let i=1;i<grades.length;i++) {
    const [r,y]=grades[i-1],[s,h]=grades[i]
    // Ease the last rise from the forest road over the lip of the pavement.
    const edge=s===213 ? s-1:s
    ground.patch(floor,n,1,(u,v)=>polar(v?r:edge,u*tau,v?y:h))
    if(y!==h) {
      const tiles=range(50,j=>pose(...polar(s,j*2*gate,h),j*2*gate))
      copies(ctx,'stair-'+s,tiles,p=>stair(p,r,y,s,h),[0,2])
    } else {
      m.patch(floor,n,1,(u,v)=>polar(v?r:edge,u*tau,y))
      if(edge<s) for(const g of [m,ground]) g.patch(floor,n,1,(u,v)=>polar(s-v,u*tau,h-.17*(1-v)))
      for(const side of sides) {
        const at=side>0?edge-.13:r+.75
        if(!r&&side<0) continue
        hoop(inlay,at,y+.012,.61,granite,n)
        hoop(inlay,at-.08,y+.026,.089,gilt,n)
        hoop(inlay,at-.49,y+.026,.073,gilt,n)
      }
    }
  }
  body.add(ground.geometry())
  const geometry=m.geometry()
  const {position:p,strokeUv,flow,inkTone}=geometry.attributes
  for(let i=0;i<p.count;i++) {
    inkTone.setX(i,0)
    strokeUv.setXY(i,p.getX(i),-p.getZ(i))
    flow.setXYZ(i,1,0,0)
  }
  ctx.mesh({name:'streets-marble',geometry,position:[0,0,0],ink:0,tone:1})
  fixed(ctx,'street-inlay',inlay.geometry(),[0,35,0])
  const quay=new Pearl()
  quay.slab(floor,0,10,217,112,10.05,17,.15)
  for(const s of sides) {
    quay.slab(floor,s*40,9,233,11,11,15,.14)
    for(const z of [224.6,209.6]) {
      quay.box(granite,28*s,19.83,z,55.89,.236,.63)
      quay.box(gilt,28*s,20.05,z,55.8,.03,.116)
    }
    for(let i=0;i<5;i++) {
      const x=s*(10+10*i)
      quay.at(pose(x,20.05,224),()=>{
        quay.turn(pearl,0,0,[[0,.54],[.12,.49],[.32,.28],[.85,.34],[.9,.45],[1.08,.44],[1.14,0]],12)
        quay.band(gilt,.89,.47,.15,12)
      })
      body.post(x,20.05,224,.4,1.05)
    }
  }
  // Leave the common wooden pier at its specified waterline.
  quay.patch(floor,1,1,(u,v)=>[(u-.5)*11,18.345+1.705*v,237-v*11.6])
  for(const s of sides) quay.patch(pearl,1,1,(u,v)=>{
    const q=s>0?u:1-u
    return [5.5*s,v?18.345+1.705*q:12,237-11.6*q]
  })
  quay.face(pearl,[-5.5,12,237],[5.5,12,237],[5.5,18.345,237],[-5.5,18.345,237])
  body.add(quay.geometry())
  fixed(ctx,'quay-marble',quay.geometry(),[0,20,220])
}
