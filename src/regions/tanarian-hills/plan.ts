import { mapToFrame } from '../../core/coordinates.ts'
import type { TerrainPatch } from '../../core/site.ts'
import { clamp, mix, smooth } from '../../terrain/field.ts'

// The site hangs over the empty side of the ridge, so that the grass of the hills may grow along the trail.
const [x0,z0]=[1680,1880]
export const port={origin:[x0,0,z0] as [number,number,number],yaw:0}
const [px,,pz]=mapToFrame('surface',.555,.5716)
// The site's own radius clears the wild grass, so it is small. The stones of the ridge reach farther than that.
export const walls=310
export const pin:readonly [number,number,number]=[px-x0,57.125,pz-z0]
type Node=readonly [x:number,z:number,height:number]
const east=(l:readonly Node[])=>l.map(([x,z,h])=>[x-x0,z-z0,h] as const)
// Up from the road by the end of the ridge, along its crest and down to the halt on the far side.
export const trail=east([[1604,2166,16],[1600,2148,21],[1586,2132,28],[1569,2116,35],[1566,2096,43],[1578,2078,52],[1590,2058,62],[1596,2036,72],[1595,2012,81],[1592,1990,86],
  [1586,1966,90],[1580,1944,95],[1577,1920,99],[1576,1896,101],[1573,1874,102],[1571,1850,101],[1574,1828,96],[1579,1806,91],[1583,1784,87.5],[1586,1762,87],[1591,1742,88],[1594,1722,87.5],
  [1605,1704,90],[1618,1688,94],[1631,1670,99],[1641,1652,105],[1645,1632,111],[1655,1614,114],[1671,1610,107],[1687,1618,97.5],[1700,1632,88],[1713,1644,78.5],[1728,1646,69],[1744,1645,60.5],[1757.4,1650.6,57.125],
  [1774,1662,53.5],[1784,1682,45],[1793,1704,37],[1803,1726,29],[1812,1750,24.5],[1818,1776,22.5],[1826,1804,23],[1838,1828,27],[1850,1852,29],[1862,1874,25],[1874,1896,19],[1884,1914,13.5]])
// Where the frames stand. Yaw turns the face towards those who come up the trail.
export interface Gate { hour:number; x:number; y:number; z:number; yaw:number; w:number; h:number }
const heading=(i:number)=>{ const a=trail[i-1],b=trail[i+1]; return Math.atan2(a[0]-b[0],a[1]-b[1]) }
const stand=(node:number,hour:number,w=4.6,h=10):Gate=>({hour,x:trail[node][0],y:trail[node][2],z:trail[node][1],yaw:heading(node),w,h})
// Dawn, storm, night, noon. The rain has its place apart, at the end of its own short path.
export const gates=[stand(3,0,4.6,9.6),stand(11,1,5,11),stand(16,2,5,11.6),stand(21,3,4.6,10)]
export const rain:Gate={hour:4,x:1621-x0,y:94,z:1713-z0,yaw:-2.06,w:3.4,h:6.6}
export const hut={x:pin[0]-22,y:60.5,z:pin[2]-27,yaw:.7}
export const mile={x:trail[1][0]+3.4,z:trail[1][1]+3}

export function near(x:number,z:number) {
  let best=Infinity,height=0,at=0
  for(let i=1;i<trail.length;i++) {
    const [a,b,h]=trail[i-1],[c,d,k]=trail[i],u=c-a,v=d-b
    const t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v)),q=Math.hypot(x-a-u*t,z-b-v*t)
    if(q<best) { best=q; height=mix(h,k,t); at=i-1+t }
  }
  return {distance:best,height,at}
}
export const terrain:TerrainPatch={
  bounds:[-196,-362,232,310],priority:9,feather:26,
  sample(x,z,base) {
    const {distance:d,height:h}=near(x,z)
    // A worn shelf, then the hill as it was.
    const wander=1.1*Math.sin(x*.21+z*.13)+.7*Math.sin(z*.37-x*.11)
    let shelf=2.6
    for(const g of gates) shelf=Math.max(shelf,2.6+3.6*smooth((15-Math.hypot(x-g.x,z-g.z))/8))
    let height=mix(h+.10*Math.sin(x*.7)*Math.sin(z*.6),base,smooth((d-shelf)/21))
    // Level at the sills only: a wider floor would make a step of the trail beyond.
    for(const g of gates) height=mix(g.y,height,smooth((Math.hypot(x-g.x,z-g.z)-1.8)/8))
    height=mix(rain.y,height,smooth((Math.hypot(x-rain.x,z-rain.z)-6.4)/12))
    // The shepherd's own way down to the cairn.
    const u=hut.x-pin[0],v=hut.z-pin[2],t=clamp(((x-pin[0])*u+(z-pin[2])*v)/(u*u+v*v)),q=Math.hypot(x-pin[0]-u*t,z-pin[2]-v*t)
    height=mix(mix(pin[1],hut.y,t),height,Math.max(smooth((q-2)/14),1-smooth((d-2)/7)))
    height=mix(hut.y,height,smooth((Math.hypot(x-hut.x,z-hut.z)-8)/14))
    height=mix(pin[1],height,smooth((Math.hypot(x-pin[0],z-pin[2])-9)/9))
    const stony=Math.sin(x*.093+2*Math.sin(z*.041))*Math.sin(z*.081+1.6*Math.sin(x*.053))
    return {height,ground:d<1.5+.35*wander||q<.8+.2*wander&&t>.12&&t<.86?'road':stony>.55&&d>4?'stone':'meadow',wetness:.14,excluded:false}
  },
}
