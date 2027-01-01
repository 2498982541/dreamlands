import assert from 'node:assert/strict'
import { DreamClock } from '../../src/core/clock.ts'
import { localToFrame } from '../../src/core/coordinates.ts'
import type { FrameId, Vec3 } from '../../src/core/frames.ts'
import { newGame } from '../../src/core/save.ts'
import { seat } from '../../src/creatures/shantak/clip.ts'
import { port } from '../../src/regions/celephais/plan.ts'
import { court, hall, origin as kadath, perch, round, stair as steps } from '../../src/regions/kadath/plan.ts'
import { origin as cairn } from '../../src/regions/sentinels/range.ts'
import { plus } from '../../src/routes/path.ts'
import { onPath, open, origin } from '../../src/regions/enchanted-wood/plan.ts'
import { offset, seam, stair } from '../../src/routes/threshold/way.ts'
import { mappedPlace } from '../../src/routes/places.ts'
import { cloud, docks, terrace } from '../../src/terrain/decks.ts'
import { road } from '../../src/terrain/lines.ts'
import type { TravelSave } from '../../src/travel/simulation.ts'
import { fleet } from '../../src/travel/vehicles.ts'
import { gangway } from '../../src/vehicles/galley.ts'
import { ledge, desert } from '../verify/routes/ledge.ts'
import paths from '../../content/world/roads.json' with { type:'json' }

function line(numbers:number[]) {
  const points=road(numbers), out:Vec3[]=[]
  for(let i=0;i<points.length;i+=2) out.push([(points[i]-1000)*16,0,(points[i+1]-719)*16])
  return out
}

// Local destination and departure time in seconds on the uninterrupted trip.
// The temple, gate and palace all have walkable floors above the terrain.
const town:[number,number,number,number][]=[
  [0,5,-6,963],[0,23,-60,973],[0,23,-128,983],[0,23,-60,995],
  [10,23,-53,1006],[60,23,-53,1009],[60,44,-123,1017],[60,47.15,-154,1030],
  [60,23,-53,1036],[10,23,-53,1052],[0,23,-60,1061],[0,23,-73.65,1063],
  [-94,23,-73.65,1066],[-94,35.46,-46.5,1082],[-88,35.46,-46.5,1088],
  [-94,35.46,-46.5,1090],[-94,23,-73.65,1091],[-105,23,-74,1096],
  [-105,23,-86,1099],[-280,23,-86,1101],[-105,23,-86,1129],[-105,23,-74,1157],
  [0,23,-74,1160],[0,23,-168,1177],[0,44,-242,1192],[-59,44,-242,1206],
  [-59,65,-299,1216],[-65,65,-300,1227],[-65,68.72,-320,1229],
  [-65,65,-300,1233],[-59,65,-299,1237],[-59,44,-242,1239],
  [0,44,-242,1248],[0,23,-168,1258],[0,23,-60,1270],[0,5,-6,1288],
]
const flight=(steps.west+steps.east)/2
const onKadath=(list:Vec3[])=>list.map(q=>plus(kadath,...q))
const quay=docks.get('celephais')!, pier=docks.get('dylath-leen')!
const down=Array.from({length:Math.floor(stair.length/2)},(_,i)=>stair.along(2+i*2).p.toArray())
const waypoints={
  down,offset:offset.toArray(),seam:stair.along(seam).p.z,
  trail:Array.from({length:Math.floor(open/4)},(_,i):Vec3=>{
    const {x,z}=onPath(2+i*4)
    return [x+origin[0],0,z+origin[2]]
  }),
  wood:line(paths['Old bridge']).reverse(),skai:line(paths['Skai road'].slice(2)),
  pier:pier.point(4.2),wharf:quay.point(4.2),
  town:town.map(([x,y,z])=>localToFrame(port,[x,y,z])),
  stairs:[[0,3.21],[-6,3.21],[-6,-32],[0,-32],[0,-105],[-41,-105],[0,-105],[0,-32],[-6,-32],[-6,3.21],[0,3.21]]
    .map(([x,z])=>plus(cloud,x,0,z)),
  ashore:quay.visitor!.via,terrace,
  // Where the sky ship's gangway lies at the quay.
  gangway:plus(cloud,0,0,-gangway('galley').offset),
  castle:onKadath([[-560,120,1150],[0,60,640]]),forecourt:plus(kadath,0,court+seat,560),
  halls:onKadath([[0,court,445],[0,court,400],[4,court,336],[4,court,311],[flight,court,307],
    [flight,hall,steps.head-3],[0,hall,235],[0,hall,97],[0,round,8]]),
  sill:onKadath([[0,round,-54],[0,hall,-70],[0,hall,-126],[perch[0]+3,hall,perch[2]+1]]),
  north:docks.get('inganok')!.point(68),ledge,desert,
}

type Start = [seconds:number, position:Vec3, vehicle?:string, frame?:FrameId]
const ulthar=plus(mappedPlace('ulthar'),0,51.1,0)
const bird='sentinels/flying', gift='kadath/flying', ship='celephais/aboard'
const sky=plus(cloud,0,0,-gangway('galley').offset)
const starts:Record<string,Start>={
  Gate:[0,mappedPlace('deeper-slumber'),undefined,'threshold'],
  Wood:[40.25,stair.along(stair.length-4).p.add(offset).toArray()],
  ulthar:[229.67,ulthar],Skai:[229.67,ulthar],
  'dylath-leen':[548.87,plus(mappedPlace('dylath-leen'),0,11,0)],
  celephais:[586.62,pier.point(0,0,1.24),'dylath-leen/aboard'],
  ...Object.fromEntries(town.map((q,i)=>['city-'+i,[q[3],i ? waypoints.town[i-1] : waypoints.ashore.at(-1)!]])),
  ascent:[1308.93,quay.point(0,0,.5),ship],
  Serannian:[1534.2,plus(sky,.68,0,1.5)],
  descent:[1595.1,waypoints.stairs.at(-1)!],
  inganok:[1820.38,quay.point(0,0,.5),ship],
  onyx:[2155.23,plus(mappedPlace('inganok'),0,18.83,0),'inganok/mounted'],
  desert:[2525.37,[-98.15,75.05,-6401.08]],
  sentinels:[2739.65,plus(cairn,0,seat,0),bird],
  Kadath:[2786.17,[-240,2464.81,-8189.5],bird],
  night:[3056.2,plus(kadath,perch[0],perch[1]+seat,perch[2]),gift],
  void:[3162.4,plus(kadath,perch[0],perch[1]+seat,perch[2]),gift],
  leap:[3356.2,plus(mappedPlace('outer-void'),0,seat,0),gift,'void'],
  terrace:[3421.7,terrace,undefined,'sunset'],
  wake:[3426.7,terrace,undefined,'sunset'],
}

export function departure(name:string) {
  const [seconds,position,id,frame='surface']=starts[name]
  const state=newGame(frame,{position,forward:[0,0,-1],up:[0,1,0]})
  const clock=new DreamClock(state.hours)
  clock.step(seconds)
  state.hours=clock.hours
  const v=fleet().find(v=>v.id===id)
  if(id) assert.ok(v,'Unknown vehicle '+id)
  const yaw=v?.yaw ?? 0
  const moved:NonNullable<TravelSave['fleet']>=[]
  state.travel={mode:v?.mode ?? (name==='desert'?'run':'walk'),vehicle:v?.id ?? -1,
    yaw,facing:yaw,pitch:-.08,harbour:'',fleet:moved}
  if(v) moved.push({id:v.id,frame,position:plus(position,0,-v.seat,0),yaw})
  // The return crossing checks the ship's actual position beside the sky quay.
  if(name==='Serannian' || name==='descent')
    moved.push({id:ship,frame,position:plus(sky,0,-.5,0),yaw:0})
  return JSON.stringify(state,(_,value)=>value instanceof Set ? [...value] : value)
}

export function itinerary(from='Gate',to='wake') {
  const names=Object.keys(starts)
  const index=(name:string)=>names.findIndex(s=>s.toLowerCase()===name.toLowerCase())
  const first=index(from),last=index(to)
  assert.ok(first>=0 && last>=first,'Choose an ordered range from '+names.join(', '))
  return {...waypoints,labels:names.slice(first,last+1)}
}
