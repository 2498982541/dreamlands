import { EventBus } from '../../../src/core/events.ts'
import type { FrameId, Vec3 } from '../../../src/core/frames.ts'
import { newGame } from '../../../src/core/save.ts'
import { landmarks } from '../../../src/routes/places.ts'
import { route as crossing } from '../../../src/routes/celephais-serannian/route.ts'
import { route as black } from '../../../src/routes/black-galley/route.ts'
import { route as dive } from '../../../src/routes/sunken-city/route.ts'
import { route as ladder } from '../../../src/routes/ladder/route.ts'
import { Contact } from '../../../src/travel/collision.ts'
import { Controls, Simulation } from '../../../src/travel/simulation.ts'
import { readSite, siteIds } from '../../bake/sites.ts'
import { bakedTerrain } from '../../world/runtime.ts'
import { places } from '../world/fields.ts'
import { solid } from '../world/solid.ts'

const sites=await Promise.all(siteIds.filter(id=>!id.startsWith('_')).map(readSite))
export const solids=sites.map(site=>solid(site))
export const terrain=bakedTerrain('build/assets/world',sites.filter(s=>s.terrain).map(s=>s.id))
export const find=landmarks(sites,{},places)
const routes=[crossing,dive,black,ladder].map(r=>r.fit(find,terrain))
export const residence={pin:()=>()=>{},collisionReady:()=>true}

export function start(position:Vec3,frame:FrameId='surface') {
  const {settings}=newGame(frame,{position,forward:[0,0,-1],up:[0,1,0]})
  return new Simulation({find,contact:new Contact(terrain,solids),residence,events:new EventBus(),routes},settings,frame,position)
}

export function reload(sim:Simulation) {
  const resumed=start(sim.savedPosition,sim.frame)
  resumed.settings=structuredClone(sim.settings)
  resumed.restore(JSON.parse(JSON.stringify(sim.snapshot())))
  return resumed
}

export function step(sim:Simulation,input:Partial<Controls>={},ticks=1) {
  const c=Object.assign(new Controls(),input)
  for(let i=0;i<ticks;i++) sim.step(c)
}
