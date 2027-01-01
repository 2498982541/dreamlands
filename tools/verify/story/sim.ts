// Every chapter in the simulation: the traveller stands safely at its scene, what is meant to lead on
// can be done on foot from there, and a reload in the middle goes on.
import assert from 'node:assert/strict'
import { existsSync, readdirSync } from 'node:fs'
import { Vector3 } from 'three'
import { EventBus } from '../../../src/core/events.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import { newGame } from '../../../src/core/save.ts'
import type { Passage } from '../../../src/routes/path.ts'
import { inside, landings, lanes, sill, square } from '../../../src/regions/sunset-city/plan.ts'
import { bedside, leaving, site as boston } from '../../../src/regions/old-boston/plan.ts'
import { localToFrame } from '../../../src/core/coordinates.ts'
import { Contact } from '../../../src/travel/collision.ts'
import { Controls, Simulation } from '../../../src/travel/simulation.ts'
import { chapters, type Chapter } from '../../../src/story/chapters.ts'
import { stage } from '../../../src/story/stage.ts'
import { itinerary } from '../../node/itinerary.ts'
import { find, residence, solids, terrain } from '../routes/slice.ts'

const routes:Passage[]=[]
for(const name of readdirSync('src/routes')) if(existsSync(`src/routes/${name}/route.ts`))
  routes.push((await import(`../../../src/routes/${name}/route.ts`)).route.fit(find,terrain))

function open(c:Chapter) {
  const events=new EventBus(), log:string[]=[]
  events.on('event',e=>log.push(e.site+' '+e.name))
  const {settings}=newGame(c.frame,{position:c.at,forward:[0,0,-1],up:[0,1,0]})
  const world={find,contact:new Contact(terrain,solids),residence,events,routes}
  const sim=new Simulation(world,settings,c.frame,c.at)
  return {sim,world,log,settings}
}
function run(sim:Simulation,ticks:number,input:Partial<Controls>={}) {
  for(let i=0;i<ticks;i++) sim.step(Object.assign(new Controls(),input))
}
// Straight legs on foot; until() ends the walk early.
function go(sim:Simulation,name:string,path:Vec3[],until=()=>false,near=.4) {
  const p=sim.position
  for(const [x,,z] of path) {
    for(let best=Infinity,stalled=0;!until();) {
      const d=Math.hypot(x-p.x,z-p.z)
      if(d<near) break
      if(d<best-.02) { best=d; stalled=0 }
      assert.ok(++stalled<150,name+': stuck at '+p.toArray().map(Math.round)+' before '+[x,z].map(Math.round))
      sim.yaw=Math.atan2(p.x-x,p.z-z)
      run(sim,1,{forward:1,sprint:d>1.6})
      assert.ok(until() || !sim.dark,name+": fell on the way at "+p.toArray().map(Math.round))
    }
    if(until()) return
  }
}
function ride(sim:Simulation,log:string[],route:string,input:Partial<Controls>={forward:1},limit=60*700) {
  for(let i=0;!log.includes(route+' arrival');i++) {
    assert.ok(i<limit,route+' never arrives: '+sim.position.toArray().map(Math.round))
    run(sim,1,input)
  }
}
function board(sim:Simulation,name:string,want:string) {
  run(sim,1,{act:true})
  run(sim,80)
  assert.equal(sim.vehicle?.id,want,name+': not aboard')
}

const w=itinerary()
// What leads on from each chapter that has an end of its own, done from where it begins.
const ends:Partial<Record<string,(sim:Simulation,log:string[],c:Chapter)=>void>>={
  dylath(sim) {
    const ship=sim.vehicles.find(v=>v.id==='dylath-leen/aboard')!
    go(sim,'dylath',[ship.position.toArray()],()=>sim.interaction()?.kind==='board',1)
    board(sim,'dylath',ship.id)
  },
  edge:(sim,log)=>ride(sim,log,'black-galley',{}),
  moon(sim,log) {
    const entry=routes.find(r=>r.id==='cats')!.segments[0].entry.position
    go(sim,'moon',[entry],()=>sim.interaction()?.kind==='passage',1)
    run(sim,1,{act:true,depart:true})
    ride(sim,log,'cats')
  },
  ngranek(sim,log) {
    run(sim,1,{depart:true})
    assert.equal(sim.journey?.route.id,'night-gaunts','ngranek: no night-gaunts from the ledge')
    ride(sim,log,'night-gaunts')
  },
  pnath(sim,log) {
    const entry=routes.find(r=>r.id==='ladder')!.segments[0].entry.position
    go(sim,'pnath',[entry],()=>sim.interaction()?.kind==='passage',1)
    run(sim,1,{depart:true})
    ride(sim,log,'ladder')
  },
  gugs(sim,_,c) {
    const {at}=c.end as {at:number}
    for(let i=0;sim.journey!.distance<at;i++) {
      assert.ok(i<60*600,'gugs: never up the tower')
      run(sim,1,{forward:1})
    }
  },
  sentinels(sim) {
    const bird=sim.vehicles.find(v=>v.id==='sentinels/flying')!
    go(sim,'sentinels',[bird.position.toArray()],()=>sim.interaction()?.kind==='mount',1)
    run(sim,1,{act:true})
    run(sim,80)
    assert.equal(sim.mode,'flying','sentinels: no mounting')
  },
  kadath(sim,log) {
    go(sim,'kadath',w.halls.slice(-2))
    go(sim,'kadath',w.sill,()=>sim.interaction()?.kind==='mount',1)
    run(sim,1,{act:true})
    run(sim,80)
    assert.equal(sim.mode,'flying','kadath: no mounting')
    run(sim,1,{depart:true})
    run(sim,2)
    assert.ok(log.includes('kadath departure'),'kadath: no way into the void')
  },
  void(sim,log) {
    for(let i=0;sim.journey;i++) {
      assert.ok(i<60*300,'void: still flying')
      run(sim,1)
    }
    run(sim,1,{depart:true})
    assert.equal(sim.journey!==undefined && (sim.journey as {route:Passage}).route.id,'leap','void: no leap')
    ride(sim,log,'leap',{})
  },
  sunset(sim,log) {
    const lane=(name:string)=>lanes.find(l=>l.name===name)!.path as Vec3[]
    const p=sim.position
    go(sim,'sunset',[[0,0,landings[1].to+9],[0,0,landings[2].to+9],[0,0,landings[2].to+2],[0,0,141],[4,0,120],
      [-22,0,104],[-22,0,89],[10,0,89],[38,0,100],[38,0,119],[square.x1-2,0,119],...lane('pleasant').slice(1),sill,inside],
      ()=>sim.homeward.sleep>=0)
    run(sim,500)
    assert.ok(Math.abs(p.y-bedside[1])<.1,'sunset: did not wake at home')
    const at=(u:number,v:number)=>localToFrame(boston,[u,0,v])
    go(sim,'sunset',[at(-.7,-1),at(.2,-3),at(.2,-1),at(.6,1.5),at(leaving[0],3.2)])
    go(sim,'sunset',[at(leaving[0],leaving[2])],()=>sim.mode==='waking')
    assert.ok(log.includes(boston.id+' gone'),'sunset: no leaving')
  },
}

const failed:string[]=[]
for(const c of chapters) try {
  const {sim,world,log,settings}=open(c)
  stage(sim,c)
  run(sim,90)
  const name=c.id, p=sim.position, where=()=>name+' at '+p.toArray().map(v=>+v.toFixed(1))+' '+sim.mode+' '+sim.authority
  assert.ok(['player','journey','path'].includes(sim.authority) && !sim.dark && sim.frame===c.frame,where())
  if(c.passage) assert.equal(sim.journey?.route.id,c.passage.route,where())
  else if(c.vehicle) assert.equal(sim.vehicle?.id,c.vehicle,where())
  else {
    assert.ok(world.contact.grounded,'in the air: '+where())
    assert.ok(Math.hypot(p.x-c.at[0],p.z-c.at[2])<1 && Math.abs(p.y-c.at[1])<1.5,'moved: '+where())
    // Free to walk: at least two of the four ways carry on for a few paces.
    const open=[0,1,2,3].filter(i=>{
      const other=settle(c)
      other.sim.yaw+=i*Math.PI/2
      run(other.sim,60,{forward:1})
      return !other.sim.dark && Math.hypot(other.sim.position.x-p.x,other.sim.position.z-p.z)>1.5
    }).length
    assert.ok(open>=2,'walled in: '+where()+' '+open)
  }
  // A reload half way goes on from the same spot.
  const again=new Simulation(world,structuredClone(settings),sim.frame,sim.savedPosition)
  again.restore(JSON.parse(JSON.stringify(sim.snapshot())))
  run(again,60)
  assert.ok(again.frame===sim.frame && again.mode===sim.mode && again.position.distanceTo(p)<(c.passage ? 80 : 1),'reload: '+where())
  const end=ends[name]
  assert.ok(!c.end || end,name+': no walk to its end')
  end?.(sim,log,c)
  // Whatever was done in this one, the next one stands as it should: the key may be pressed at any time.
  const following=chapters[chapters.indexOf(c)+1]
  if(following) {
    sim.settings.travel.free=true
    run(sim,90,{forward:1,rise:1})
    sim.settings.travel.free=false
    stage(sim,following)
    run(sim,90)
    assert.ok(sim.frame===following.frame && !sim.dark && ['player','journey','path'].includes(sim.authority) &&
      (following.passage ? sim.journey?.route.id===following.passage.route : sim.position.distanceTo(new Vector3(...following.at))<3),
      'after '+name+': '+following.id+' at '+sim.position.toArray().map(Math.round)+' '+sim.mode+' '+sim.authority)
  }
  console.log('chapter',name,c.frame,new Vector3(...c.at).distanceTo(p)<2 ? '' : p.toArray().map(Math.round).join(), end ? 'leads on' : '')
} catch(error) {
  failed.push(c.id+' '+(error as Error).message)
}
assert.deepEqual(failed,[])
console.log(chapters.length,'chapters stand and lead on')

function settle(c:Chapter) {
  const o=open(c)
  stage(o.sim,c)
  run(o.sim,90)
  return o
}
