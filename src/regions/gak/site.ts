import { origin, relief, rim, view } from '../_kit-rim/plan.ts'
import { chartX, chartZ, smooth } from '../../terrain/field.ts'
import { channel } from '../../terrain/lines.ts'
import waters from '../../../content/world/waters.json' with { type:'json' }

const [x,y,z]=origin('gak',42)
const path=channel(waters.rivers.find(r=>r.name==='Gak')!.line)
const banks:((a:number,b:number)=>number)[]=[]
for(let i=0;i<path.length-3;i+=3) {
  const u=chartX(path[i])-x+29,v=chartZ(path[i+1])-z+29
  if(Math.hypot(u,v)>225) continue
  const dx=16*(path[i+3]-path[i]),dz=16*(path[i+4]-path[i+1])
  banks.push((a:number,b:number)=>{
    const t=Math.max(0,Math.min(1,((a-u)*dx+(b-v)*dz)/(dx*dx+dz*dz)))
    return Math.hypot(u+dx*t-a,v+dz*t-b)
  })
}

export const bowl=(x:number,z:number)=>{
  const r=Math.hypot(x,z),a=Math.atan2(x,z)
  const rim=smooth((r-51)/14)*smooth((93-r)/27)
  return 6.5*Math.min(1,Math.max(0,(r-13.6)/19))+(3.4+3*Math.sin(7*a)+2*Math.sin(5*a))*rim
}
export const site=rim('gak',42,'landing-lava',140,
  relief([-120,-120,120,120],34,'basalt',(x,z,base)=>{
    // The river passes the lip of the crater on its southeast side.
    const mask=smooth((Math.min(...banks.map(d=>d(x,z)))-10.5)/3.7)
    return base+(bowl(x,z)-base)*mask
  }),[
    view('rim',[1,8.8,36],[0,5,-10]),
    view('caldera',[-31,82,54],[0,0,0],61),
    view('singing',[3,2,10],[0,2.7,0]),
  ])
export const circle=[[-5,4,2.29],[5.4,3.62,-2.12],[6.7,-3,-1.32],[-3.5,-5,.6]]

site.origin=[x-29,y,z-29]
site.anchors={gak:{position:[29,6.5,29],landmark:'landing-lava'},spring:{position:[0,0,0]}}
