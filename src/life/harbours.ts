import { voonith } from './voonith.ts'
import { heights } from './heights.ts'
import { harts } from '../creatures/deer/hart.ts'
import { shallows } from '../creatures/heron/bank.ts'
import { wheeling } from './wheeling.ts'
import { ford } from '../creatures/buopoth/ford.ts'
import { flock } from '../creatures/magah/flock.ts'
import { ridges } from './ridges.ts'
import { sea } from './sea.ts'
import { procession } from './procession.ts'
import type { SiteDef } from '../core/site.ts'
import type { Resources } from '../render/resources.ts'
import { docks } from '../terrain/decks.ts'
import type { Simulation } from '../travel/simulation.ts'
import type { Group } from './data.ts'
import { attachLife } from './index.ts'

export async function harbourLife(gpu:Resources,site:SiteDef,sim:Simulation) {
  const groups:Group[]=[]
  for(const {id,point} of docks.values()) {
    const north=id==='inganok'
    groups.push({
      kind:north ? 'raven' : 'gull',action:'glide',count:north ? 8 : 4,
      path:[point(-12,19,17),point(9,35,21),point(6,-19,23),point(-35,-44,15),point(-56,8,9)],
    })
    if(north) groups.push({kind:'raven',action:'flap',count:6,
      path:[point(-21,92,12),point(5,132,17),point(-36,165,14),point(-48,128,19)]})
  }
  const {x,z}=sim.vehicles.find(v=>v.kind==='zebra')!.station
  for(const [kind,dx,dz,yaw] of [['merchant',.9,2.4,-2.1],['sailor',1.6,3.25,-2.6]] as const) {
    const y=sim.world.contact.terrain.sample('surface',x+dx,z+dz).height
    groups.push({kind,action:kind==='merchant' ? 'talk' : 'stand',path:[[x+dx,y,z+dz]],yaw})
  }
  const remove=await Promise.all([
    attachLife({gpu,site},groups),procession(gpu,site,sim),sea(gpu,site,sim),ridges(gpu,site),
    flock(gpu,site),ford(gpu,site,sim),shallows(gpu,site,sim),wheeling(gpu,site,sim),
    harts(gpu,site,sim),heights(gpu,site),voonith(gpu),
  ])
  return ()=>{for(const dispose of remove) dispose()}
}

if(typeof window!=='undefined' && new URLSearchParams(location.search).has('moving')) {
  const name=new URLSearchParams(location.search).get('moving')
  void import('./visits.ts').then(async ({visits,arrive})=>{
    while(!window.__READY__) await new Promise(requestAnimationFrame)
    arrive(visits.find(v=>v.name===name)!)
  })
}
