import { circles } from './wheeling.ts'
import { bank } from '../creatures/buopoth/ford.ts'
import { docks } from '../terrain/decks.ts'
import { sailings } from './sailing.ts'
import { roadsides, trains } from './roads.ts'

export interface Visit {
  name:string
  afloat?:boolean
  quay?:boolean
  x:number
  z:number
  hour:number
  yaw:number
  pitch:number
}

export const visits:Visit[]=[]
for(const [name,,,,marker,hour] of trains) {
  const lane=roadsides[name]
  const {x,z,yaw}=lane.at(marker-8), dx=Math.sin(yaw),dz=Math.cos(yaw)
  for(const [tag,along,across,bias] of [['near,',6.7,-3.15,.265],['',14,-4,.16],['far,',43,-4,.085]] as const) {
    const feet=lane.at(marker-8+(name==='urg'?tag==='far,'?-51:-along:along))
    const a=feet.x+dz*across,b=feet.z-dx*across
    const slope=name==='hatheg'?-.14:name==='urg'?.235:name==='tanarian'?-.14:0
    visits.push({name:tag+name,x:a,z:b,hour,yaw:Math.atan2(a-x,b-z)+bias,pitch:slope-(tag==='near,'?.068:0)})
  }
}

export function arrive({x,z,yaw,pitch,hour,afloat,quay}:Visit) {
  const {game,events}=window.dreamlands
  const {sim,terrain,chase}=game!
  sim.frame='surface'
  sim.restore({mode:afloat?'aboard':'walk',vehicle:afloat?'celephais/aboard':-1,yaw,facing:yaw,pitch,harbour:''})
  sim.position.set(x,quay?1.15:terrain.sample('surface',x,z).height,z)
  if(sim.vehicle){
    sim.vehicle.position.set(x,terrain.water('surface',x,z)!.level,z)
    sim.vehicle.yaw=yaw+.68
    sim.position.copy(sim.vehicle.position).y+=sim.vehicle.seat
  }
  sim.velocity.setScalar(0)
  sim.yaw=yaw
  sim.facing=yaw+(afloat?.68:0)
  sim.pitch=pitch
  game!.reset()
  for(let i=0;i<100;i++) chase.step(sim,true)
  const off=events.on('tick',e=>{
    e.clock.hours=hour
    off()
  })
}

const turn=20*roadsides.skai.leg
for(const [i,along] of [1,13,54].entries()) {
  const p=roadsides.skai.at(turn-136+along), side=i===0?-4.1:-8
  const a=roadsides.skai.at(turn-135)
  const x=p.x+side*Math.cos(p.yaw),z=p.z-side*Math.sin(p.yaw)
  visits.push({name:['near,','', 'far,'][i]+'wagons',hour:10.65+(turn-120-530)/156,x,z,
    yaw:Math.atan2(x-a.x,z-a.z)+[.47,.29,.117][i],pitch:-.085})
}

for(const [name,course] of Object.entries(sailings)) {
  const m=name==='rinar'?1230:name==='nets'?625:name==='south'?1700:1530
  const {p,tangent:t}=course.pose(m)
  for(const [tag,d] of [['near,',45],['',105],['far,',name==='south'?470:249]] as const) {
    const a=(name==='rinar'||name==='xura'?-1:1)*d
    const x=p.x+t.z*a,z=p.z-t.x*a
    visits.push({name:tag+name,x,z,hour:course.hour+m/course.speed/120,afloat:true,
      yaw:Math.atan2(x-p.x,z-p.z)-.79+(d<80?.68:d<120?.49:.39),pitch:d<80?.085:.111})
  }
}

for(const [port,route,m] of [['dylath-leen','baharna',0],['celephais','rinar',0],['zar','nets',40]] as const) {
  const {hour,speed,at}=sailings[route], p=at(m)
  const dock=docks.get(port)!
  const [x,,z]=port==='zar'?[-2992,1,9090]:port==='celephais'?dock.point(14,-27):dock.point(6.1,27)
  visits.push({name:'shore,'+route,x,z,hour:hour+m/speed/120,quay:port!=='zar',yaw:Math.atan2(x-p.x,z-p.z)+.12,pitch:.16})
}

for(const [name,at,x,z,positions] of [
  ['tiles',20.9,-1490,3523,[[-1481.33,3506.57,.34],[-1492.09,3504.42,.34],[-1493.01,3496.68,.31]]],
  ['thatch',22.1,-1595,3372,[[-1605.24,3377.97,.34],[-1613.47,3378.69,.3],[-1611.1,3391.78,.28]]],
] as const) {
  for(const [i,[a,b,pitch]] of positions.entries()) visits.push({
    name:['near,','','far,'][i]+name,x:a,z:b,yaw:Math.atan2(a-x,b-z)+(name==='tiles'&&i===0?.41:name==='thatch'?.17:-.32),pitch,
    hour:24*13+at+[-.75,2.26,5.26][i]/120,
  })
}

for(const [i,head] of ['cat','hawk','ram','lion'].entries()) {
  const p=roadsides.skai.at(turn-120-7.06-i*7.95)
  const x=p.x-2.95*Math.cos(p.yaw),z=p.z+2.95*Math.sin(p.yaw)
  visits.push({name:head+',wagons',hour:10.65+(turn-120-530)/156,x,z,
    yaw:Math.atan2(x-p.x,z-p.z)+.31,pitch:.101})
}

// From the road, where no crop stands between the traveller and the orange trees.
// The flock rises every 72 seconds. By nine the sun is high enough to show its colours.
for(const [name,x,z,at,a,b,pitch] of [
  ['near,magah',1725,8213.5,1.4,1732,8219,.17],
  ['magah',1718.5,8210.5,2.2,1733,8221,.14],
  ['far,magah',1708,8206,3,1736,8219,.14],
] as const) visits.push({name,x,z,hour:9+at/120,yaw:Math.atan2(x-a,z-b)+.22,pitch})

for(const [name,along,d,hour,bias] of [
  ['near,buopoth',5.9,.94,17.57,.36],['buopoth',-11.5,.93,17.37,-.21],['far,buopoth',23,-1,17.64,.121],
] as const) {
  const {x,z}=bank(d,along), p=bank(2.29)
  visits.push({name,x,z,hour,yaw:Math.atan2(x-p.x,z-p.z)+bias,pitch:.073})
}

for(const [tag,d] of [['near,',3.4],['',8.2],['far,',23]] as const) {
  const {x,z}=bank(.85,-4.5+d), target=bank(-2.61,-4.5)
  visits.push({name:tag+'heron',x,z,hour:16.88,yaw:Math.atan2(x-target.x,z-target.z)+2.42/(d+2),pitch:-.075})
  for(const place of circles) {
    const {kind,hour,yaw}=place
    const sign=kind==='raven'?1:-1
    const x=place.x+Math.sin(yaw)*d*sign,z=place.z+Math.cos(yaw)*d*sign
    visits.push({name:tag+kind,x,z,hour,yaw:yaw+(sign===1?0:Math.PI)+.15,pitch:.196})
  }
}

for(const [tag,d,side,bias] of [['near,',5.2,-2,.16],['',11,4,.16],['far,',25,-6,.3]] as const)
  visits.push({name:tag+'deer',x:-1855+side,z:2590+d,hour:8.26,yaw:Math.atan2(side+1,d)+bias,pitch:.044})

for(const [tag,x,z,pitch] of [['near,',1844,-5600,.367],['',1910,-5595,.333],['far,',2015,-5590,.27]] as const)
  visits.push({name:tag+'shantaks',x,z,hour:13.45,yaw:Math.atan2(x-1672,z+5580)+.12,pitch})
// The row is too far off to approach: three moments of its crossing from the same stones.
for(const [tag,s] of [['near,',-5],['',0],['far,',16]] as const)
  visits.push({name:tag+'gaunts',x:2136,z:8388,hour:24*13+21.7+s/120,yaw:-.39,pitch:.24})

visits.push({name:'voonith',x:1840,z:8771,hour:21,yaw:2.35,pitch:.18})
