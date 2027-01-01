import { readFileSync } from 'node:fs'
import { localToFrame } from '../../../src/core/coordinates.ts'
import type { SiteDef } from '../../../src/core/site.ts'
import { chartX, chartZ } from '../../../src/terrain/field.ts'
import { road } from '../../../src/terrain/lines.ts'

export type XY=[x:number,z:number]
const roads:Record<string,number[]>=JSON.parse(readFileSync('content/world/roads.json','utf8'))
const lanes=Object.values(roads).filter(Array.isArray).map(line=>road(line).map((n,i)=>i%2?chartZ(n):chartX(n)))
export function offRoad(site:SiteDef) {
  const [x,,z]=site.origin,[u,,v]=localToFrame(site,[0,0,20])
  let distance=Infinity,entry=Infinity
  for(const line of lanes)for(let i=0;i<line.length-2;i+=2){
    const a=line[i],b=line[i+1],dx=line[i+2]-a,dz=line[i+3]-b
    const to=(x:number,z:number)=>{
      const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
      return Math.hypot(x-a-t*dx,z-b-t*dz)
    }
    distance=Math.min(distance,to(x,z))
    entry=Math.min(entry,to(u,v))
  }
  return {distance,entry}
}

const roadTrips:Record<string,XY[][]>={
  milk:[[[0,5],[0,1],[1.56,.7],[1.56,-1.78],[-1.51,-1.78],[-1.51,0],[-5,0]]],
  mill:[[[0,4],[0,3.25],[-3,4],[-5,2],[-5,-6],[4.8,-6],[5,2],[4,4]]],
  inn:[[[0,2.21],[-3.39,1.34],[-3.39,-2.57],[3.86,-2.57],[3.86,2.31],[0,2.21]]],
  paper:[[[0,2],[0,.12],[2.53,.12],[2.53,-.91],[.16,-1.99],[0,-5.17]]],
  stairs:[[[0,5],[0,1],[0,-3.69]],[[3,6],[3,-6],[-3,-6],[-3,5]]],
  orrery:[[[0,4],[2.66,2],[2.66,-2.12],[0,-3.4],[-2.72,-2],[-2.72,2],[0,3.4]]],
  wings:[[[0,4],[0,0],[0,-8.2]]],
  censer:[[[0,5],[0,2.41],[-2,1.74],[-2,-1.74],[0,-2.45],[0,-5]],
    [[5,5],[5,0],[2,0],[2,-1.75],[0,-2.48]]],
  knockers:[[[0,6],[0,.04],[0,-1.96]],[[0,0],[-1.56,0],[-5.41,-.33],[-7.64,-.58]]],
  well:[[[0,5],[3.06,3.28],[4.02,0],[3.11,-3.38],[0,-4],[-3.08,-3.24],[-4,0],[-3,3.5],[0,5]]],
  camp:[[[0,4],[-1.68,1],[-3.52,-1.22],[-4.88,-3.66],[-5.5,-4.57]],
    [[0,4],[1.44,1.03],[3.86,-1.78],[4.88,-3.66],[5.47,-4.54]]],
  scales:[[[0,5],[4.66,2],[4.66,-1.84],[0,-2.36],[-4.66,-2],[-4.66,2],[0,5]]],
  potter:[[[0,6],[-3.77,1.63],[-.49,1.23],[-.38,-2.58],[2.32,-3.21],[3.46,-1.33],[3.1,2]]],
}
const shoreTrips:Record<string,XY[][]>={
  galley:[[[0,7],[5.85,4],[6.79,2.16],[8.62,1.67],[8.78,-2.24],[6,-5],[0,-7]]],
  kites:[[[0,6],[0,0],[0,-5],[5,-4],[7,-2],[7,.57],[4.78,2]]],
  bower:[[[0,4.4],[0,0],[0,-5],[4,-5],[4,4.21],[-4,4.21],[-4,-3.74]]],
  watchers:[[[0,5],[0,-.4],[-2.65,-.45],[-5.4,-.64],[-7.27,-1.69]]],
  saddle:[[[0,6],[0,.59],[-2,.52],[-3.46,.51],[-6.54,.5],[-6.54,-2],[0,-2.34]]],
  bells:[[[0,4],[0,-2],[0,-5]],[[4,3],[4,-2],[0,-2],[-4,-2]]],
  globe:[[[0,5.23],[4,4],[5.32,0],[4,-4],[0,-5.49],[-4,-4],[-5.39,0],[-4,4],[0,5.23]]],
  beacon:[[[0,5.49],[-2,5.13],[-2,1.73],[0,1.43],[3.21,.56],[4.1,-2],[3.71,-5.4],[0,-6.21]]],
  harp:[[[0,5.7],[0,1.24],[-4.93,1.39],[-6.12,1.36],[-6.12,-1.36],[4,-1.36],[6,-1.44],[6,2.31]]],
  shoal:[[[0,6],[0,1.24],[0,-3.72],[-4.1,-3.4],[-4.1,1.62]]],
  chairs:[[[0,7],[0,1],[0,-7.51],[6.3,-7.5],[8,-5.24],[8,4],[4.31,3.72]]],
}
export function paths(site:SiteDef) {
  const name=site.id.slice(8)
  const [x,,z]=site.anchors.near.position
  const main:XY=[site.anchors.road.position[0],20]
  const trips:XY[][]=[[[-18,20],main,[18,20]],[main,[x,z]]]
  for(const trip of roadTrips[name]??shoreTrips[name])trips.push([main,...trip])
  return {trips,inland:name in roadTrips}
}
